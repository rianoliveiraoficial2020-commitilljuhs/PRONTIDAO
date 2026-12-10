'use strict';

// Mercado Pago (Checkout Pro) e liberação de acesso.
const crypto = require('node:crypto');
const db = require('../db');
const { config, plans } = require('../config');
const { sendMail } = require('./mail');
const { DAY } = require('./stats');

const MP_API = 'https://api.mercadopago.com';

function mpEnabled() {
  return Boolean(config.mp.accessToken);
}

async function mp(method, path, body) {
  const res = await fetch(MP_API + path, {
    method,
    headers: {
      Authorization: `Bearer ${config.mp.accessToken}`,
      'Content-Type': 'application/json',
      ...(method === 'POST' ? { 'X-Idempotency-Key': crypto.randomUUID() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Mercado Pago ${res.status}: ${data.message || 'erro'}`);
  return data;
}

async function createOrder(user, planId) {
  const plan = plans[planId];
  if (!plan) throw new Error('Plano inválido');
  const now = Date.now();
  const order = {
    id: crypto.randomUUID(),
    user_id: user.id,
    plan: plan.id,
    amount_cents: Math.round(plan.price * 100),
    status: 'pending',
    mp_preference_id: null,
    mp_payment_id: null,
    created_at: now,
    updated_at: now,
  };
  await db.insert('orders', order);
  return { order, plan };
}

// Cria a preferência de pagamento e devolve a URL do checkout.
async function checkoutUrl(user, order, plan) {
  const back = `${config.baseUrl}/pagamento/retorno?pedido=${order.id}`;
  const pref = await mp('POST', '/checkout/preferences', {
    items: [{ id: plan.id, title: `Operação Aprovação · ${plan.name}`, quantity: 1, unit_price: plan.price, currency_id: 'BRL' }],
    payer: { email: user.email, name: user.name },
    external_reference: order.id,
    back_urls: { success: back, pending: back, failure: back },
    auto_return: 'approved',
    notification_url: `${config.baseUrl}/webhooks/mercadopago?source_news=webhooks`,
    payment_methods: { installments: plan.installments },
    statement_descriptor: 'OPAPROVACAO',
  });
  await db.run('UPDATE orders SET mp_preference_id = ?, updated_at = ? WHERE id = ?', [pref.id, Date.now(), order.id]);
  return pref.init_point;
}

// Assinatura do webhook: HMAC-SHA256 de "id:{data.id};request-id:{x-request-id};ts:{ts};".
function validSignature(headers, dataId) {
  if (!config.mp.webhookSecret) return true; // sem segredo: a consulta à API abaixo é a garantia
  const sig = String(headers['x-signature'] || '');
  const reqId = String(headers['x-request-id'] || '');
  const parts = Object.fromEntries(sig.split(',').map((p) => p.trim().split('=')));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${reqId};ts:${parts.ts};`;
  const expected = crypto.createHmac('sha256', config.mp.webhookSecret).update(manifest).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function grantAccess(order, note) {
  const plan = plans[order.plan];
  const now = Date.now();
  const existing = await db.get('SELECT id FROM entitlements WHERE order_id = ?', [order.id]);
  if (existing) return false;
  let endsAt = null;
  if (plan.days) {
    const cur = await db.get(
      "SELECT MAX(ends_at) AS m FROM entitlements WHERE user_id = ? AND status = 'active' AND ends_at IS NOT NULL AND plan <> 'pmsp_trial'",
      [order.user_id]
    );
    const base = Math.max(now, Number(cur && cur.m ? cur.m : 0));
    endsAt = base + plan.days * DAY;
  }
  await db.insert('entitlements', {
    id: crypto.randomUUID(),
    user_id: order.user_id,
    plan: plan.id,
    order_id: order.id,
    starts_at: now,
    ends_at: endsAt,
    status: 'active',
    note: note || null,
    created_at: now,
  });
  return true;
}

async function applyPaymentStatus(order, status, paymentId) {
  const now = Date.now();
  if (status === 'approved') {
    await db.run("UPDATE orders SET status = 'approved', mp_payment_id = ?, updated_at = ? WHERE id = ?", [paymentId, now, order.id]);
    const granted = await grantAccess(order, 'Mercado Pago');
    if (granted) {
      const user = await db.get('SELECT email, name FROM users WHERE id = ?', [order.user_id]);
      if (user) {
        await sendMail(
          user.email,
          'Seu acesso à Operação Aprovação está liberado',
          `Olá, ${user.name}!\n\nSeu pagamento foi confirmado e o acesso (${plans[order.plan].name}) já está liberado.\n\n` +
            `Entre com seu e-mail e senha em: ${config.baseUrl}/entrar\n\nBons estudos!\nEquipe Operação Aprovação`
        );
      }
    }
  } else if (['refunded', 'charged_back', 'cancelled'].includes(status)) {
    await db.run('UPDATE orders SET status = ?, mp_payment_id = ?, updated_at = ? WHERE id = ?', [status, paymentId, now, order.id]);
    await db.run("UPDATE entitlements SET status = 'revoked', note = ? WHERE order_id = ?", [`Pagamento ${status}`, order.id]);
  } else {
    await db.run('UPDATE orders SET mp_payment_id = ?, updated_at = ? WHERE id = ?', [paymentId, now, order.id]);
  }
}

// Processa um aviso do Mercado Pago. Sempre consulta o pagamento na API antes de liberar.
async function handleWebhook(headers, query, body) {
  const type = body.type || body.topic || query.type || query.topic;
  const dataId = (body.data && body.data.id) || query['data.id'] || query.id;
  if (!dataId || (type && type !== 'payment')) return { ignored: true };
  if (!validSignature(headers, dataId)) return { error: 'assinatura inválida', status: 401 };
  if (!mpEnabled()) return { error: 'Mercado Pago não configurado', status: 503 };

  const payment = await mp('GET', `/v1/payments/${encodeURIComponent(dataId)}`);
  const eventId = `mp:${payment.id}:${payment.status}`;
  const seen = await db.get('SELECT id FROM webhook_events WHERE id = ?', [eventId]);
  if (seen) return { duplicate: true };

  const order = await db.get('SELECT * FROM orders WHERE id = ?', [payment.external_reference]);
  if (!order) return { ignored: true, reason: 'pedido não encontrado' };
  const paid = Math.round(Number(payment.transaction_amount) * 100);
  if (payment.status === 'approved' && (paid < order.amount_cents || payment.currency_id !== 'BRL')) {
    console.error('Valor divergente no pagamento', payment.id);
    return { error: 'valor divergente', status: 200 };
  }
  await applyPaymentStatus(order, payment.status, String(payment.id));
  await db.insertIgnore('webhook_events', { id: eventId, provider: 'mercadopago', payload: JSON.stringify({ status: payment.status, order: order.id }), created_at: Date.now() });
  return { ok: true };
}

module.exports = { mpEnabled, createOrder, checkoutUrl, handleWebhook, grantAccess, applyPaymentStatus };
