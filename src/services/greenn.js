'use strict';

// Integração com a Greenn: cada venda paga libera o acesso ao app automaticamente.
// A Greenn envia um JSON (event "saleUpdated", currentStatus paid/refunded/chargedback...)
// para a URL secreta configurada no produto. O token na URL é o que autentica o aviso.
const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const { config, plans } = require('../config');
const settings = require('./settings');
const { grantAccess } = require('./payments');
const { sendMail } = require('./mail');

const NO_PASSWORD = '!greenn'; // conta criada pela venda, aluno ainda não definiu senha

function ids(str) {
  return String(str || '')
    .split(/[\s,;]+/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
}

function candidates(body) {
  const p = body.product || {};
  const s = body.sale || {};
  const o = body.offer || s.offer || {};
  return [p.id, p.nano_id, p.hash, p.code, s.offer_id, s.product_id, o.id, o.hash, o.code, body.offer_id, body.product_id]
    .filter((x) => x !== undefined && x !== null && x !== '')
    .map((x) => String(x).toLowerCase());
}

// Identificadores conhecidos dos produtos na Greenn (id público, id da oferta e hash da oferta).
const KNOWN = {
  pmsp_vitalicio: ['211438', 'ssfbwq'],
  vitalicio: ['a65amjd', '210137', '502313', '5v5gfg'],
  mensal: ['z4at92r', '210140', '502316', 'g4imp4', 'ymvygec', '502314', 'tygftv'],
};

async function planFor(body) {
  const c = candidates(body);
  for (const plan of ['pmsp_vitalicio', 'vitalicio', 'mensal']) if (c.some((x) => KNOWN[plan].includes(x))) return { plan, how: 'id' };
  for (const plan of ['completo', 'pmsp_vitalicio', 'vitalicio', 'mensal']) {
    const list = ids(await settings.get(`greenn_ids_${plan}`));
    if (c.some((x) => list.includes(x))) return { plan, how: 'id' };
  }
  // Sem id configurado: decide pelo nome do produto. PM-SP e Plano Completo são conferidos antes,
  // para uma venda da PM-SP nunca liberar o app da Polícia Penal (e vice-versa).
  const name = String((body.product && body.product.name) || '');
  if (/complet|combo|2 concursos|dois concursos/i.test(name) && /opera[cç][aã]o\s*aprova/i.test(name)) return { plan: 'completo', how: 'nome' };
  if (/\bpm[\s-]*(de\s+)?(sp|s[aã]o\s*paulo)\b|pol[ií]cia militar|soldado/i.test(name)) return { plan: 'pmsp_vitalicio', how: 'nome' };
  if (/opera[cç][aã]o\s*aprova/i.test(name)) {
    const amount = Number((body.sale && (body.sale.total || body.sale.amount)) || 0);
    return { plan: amount >= 60 ? 'vitalicio' : 'mensal', how: 'nome+valor' };
  }
  return null;
}

// Order bump "Redação Turbo": reconhecido pelo nome do produto ou pelos ids cadastrados em Admin > Concursos.
async function isTurbo(body) {
  if (/reda[cç][aã]o\s*turbo/i.test(String((body.product && body.product.name) || ''))) return true;
  const list = ids(await settings.get('greenn_ids_pmsp_redacao_turbo'));
  const c = candidates(body);
  // A venda do produto principal nunca é tratada como adicional, mesmo com id cadastrado errado.
  return !c.some((x) => KNOWN.pmsp_vitalicio.includes(x)) && c.some((x) => list.includes(x));
}

async function log(id, payload) {
  await db.insertIgnore('webhook_events', { id: id.slice(0, 160), provider: 'greenn', payload: JSON.stringify(payload).slice(0, 4000), created_at: Date.now() });
}

// CPF e celular do comprador viram chaves de primeiro acesso (só o hash é guardado).
function digits(v) {
  return String(v || '').replace(/\D/g, '');
}
function keyHash(kind, value) {
  return crypto.createHmac('sha256', config.sessionSecret).update(`${kind}:${value}`).digest('hex');
}
function phoneKey(v) {
  const d = digits(v);
  return d.length >= 10 ? d.slice(-11).replace(/^0/, '') : '';
}
function docKey(v) {
  const d = digits(v);
  return d.length === 11 || d.length === 14 ? d : '';
}
async function saveBuyerKeys(userId, client) {
  const doc = docKey(client.document || client.cpf || client.cpf_cnpj || client.doc || client.document_number);
  const phone = phoneKey(client.cellphone || client.phone || client.cell_phone || client.telephone || client.mobile);
  if (!doc && !phone) return;
  const row = { user_id: userId, doc_hash: doc ? keyHash('doc', doc) : null, phone_hash: phone ? keyHash('phone', phone) : null, created_at: Date.now() };
  const cur = await db.get('SELECT user_id FROM buyer_keys WHERE user_id = ?', [userId]);
  if (cur) await db.run('UPDATE buyer_keys SET doc_hash = COALESCE(?, doc_hash), phone_hash = COALESCE(?, phone_hash) WHERE user_id = ?', [row.doc_hash, row.phone_hash, userId]);
  else await db.insert('buyer_keys', row);
}

// Confere a chave digitada no primeiro acesso: CPF, celular ou número do pedido.
async function matchesKey(userId, typed) {
  const d = digits(typed);
  if (!d) return false;
  const order = await db.get("SELECT id FROM orders WHERE id = ? AND user_id = ? AND status = 'approved'", [`greenn-${String(typed).replace(/[^0-9a-zA-Z-]/g, '')}`.slice(0, 36), userId]);
  if (order) return true;
  const keys = await db.get('SELECT doc_hash, phone_hash FROM buyer_keys WHERE user_id = ?', [userId]);
  if (!keys) return false;
  const doc = docKey(d);
  const phone = phoneKey(d);
  return Boolean((doc && keys.doc_hash === keyHash('doc', doc)) || (phone && keys.phone_hash === keyHash('phone', phone)));
}

async function findOrCreateUser(client) {
  const email = String(client.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) return null;
  let user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
  if (user) return { user, created: false };
  const name = String(client.name || email.split('@')[0]).trim().slice(0, 120) || 'Aluno';
  user = { id: crypto.randomUUID(), email, name, password_hash: NO_PASSWORD, is_admin: 0, onboarded: 0, created_at: Date.now() };
  await db.insert('users', user);
  return { user, created: true };
}

async function handle(body) {
  const type = body.type || '';
  const status = String(body.currentStatus || (body.sale && body.sale.status) || '').toLowerCase();
  const sale = body.sale || {};
  const saleId = String(sale.id || body.sale_id || '').trim();
  const summary = { event: body.event, type, status, sale: saleId, email: body.client && body.client.email, product: body.product && (body.product.name || body.product.id) };

  if (type && type !== 'sale') {
    await log(`greenn:${type}:${Date.now()}`, { ...summary, result: 'ignorado (não é venda)' });
    return { ignored: true };
  }
  if (!saleId) {
    await log(`greenn:sem-id:${Date.now()}`, { ...summary, result: 'ignorado (sem id da venda)' });
    return { ignored: true };
  }
  // O adicional tem pedido e evento próprios, mesmo se a Greenn repetir o id da venda principal.
  const turbo = await isTurbo(body);
  const orderId = `greenn-${turbo ? 'rt-' : ''}${saleId}`.slice(0, 36);
  const eventId = `greenn:${saleId}:${status}${turbo ? ':turbo' : ''}`;
  if (await db.get('SELECT id FROM webhook_events WHERE id = ?', [eventId])) return { duplicate: true };

  if (status === 'paid') {
    const p = turbo ? { plan: 'pmsp_redacao_turbo', how: 'adicional' } : await planFor(body);
    if (!p) {
      await log(`greenn:produto:${saleId}:${Date.now()}`, { ...summary, result: 'produto não reconhecido: configure os ids em Admin > Greenn' });
      return { ignored: true, reason: 'produto não reconhecido' };
    }
    const r = await findOrCreateUser(body.client || {});
    if (!r) {
      await log(`greenn:email:${saleId}:${Date.now()}`, { ...summary, result: 'venda sem e-mail do cliente' });
      return { ignored: true, reason: 'sem e-mail' };
    }
    await saveBuyerKeys(r.user.id, body.client || {}).catch((e) => console.error('Chaves do comprador:', e.message));
    const now = Date.now();
    const amount = Math.round(Number(sale.total || sale.amount || plans[p.plan].price || 0) * 100);
    const existing = await db.get('SELECT id FROM orders WHERE id = ?', [orderId]);
    if (existing) await db.run("UPDATE orders SET status = 'approved', updated_at = ? WHERE id = ?", [now, orderId]);
    else await db.insert('orders', { id: orderId, user_id: r.user.id, plan: p.plan, amount_cents: amount, status: 'approved', mp_preference_id: null, mp_payment_id: `greenn:${saleId}`, created_at: now, updated_at: now });
    await db.run("UPDATE entitlements SET status = 'active', note = 'Greenn' WHERE order_id = ? AND status = 'revoked'", [orderId]);
    const granted = await grantAccess({ id: orderId, user_id: r.user.id, plan: p.plan }, 'Greenn');
    if (granted && !turbo) await welcome(r.user, r.created || r.user.password_hash === NO_PASSWORD, p.plan, saleId);
    await log(eventId, { ...summary, plan: p.plan, by: p.how, result: granted ? (r.created ? 'conta criada e acesso liberado' : 'acesso liberado') : 'acesso já existia' });
    return { ok: true };
  }

  if (['refunded', 'chargedback', 'charged_back', 'canceled', 'cancelled'].includes(status)) {
    await db.run('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?', [status, Date.now(), orderId]);
    const r = await db.run("UPDATE entitlements SET status = 'revoked', note = ? WHERE order_id = ?", [`Greenn: ${status}`, orderId]);
    await log(eventId, { ...summary, result: r.changes ? 'acesso removido' : 'nenhum acesso para remover' });
    return { ok: true };
  }

  await log(eventId, { ...summary, result: 'status registrado, nada a fazer' });
  return { ok: true };
}

async function welcome(user, needsPassword, plan, saleId) {
  const planName = plans[plan].name;
  const c = plan === 'pmsp_vitalicio' ? '?c=pmsp' : '';
  if (needsPassword) {
    const { token, hash } = auth.newToken();
    await db.run('UPDATE users SET reset_token_hash = ?, reset_expires = ? WHERE id = ?', [hash, Date.now() + 7 * 86400000, user.id]);
    await sendMail(
      user.email,
      'Seu acesso à Operação Aprovação está liberado',
      `Olá, ${user.name}!\n\nSua compra (${planName}) foi confirmada e seu acesso está liberado.\n\n` +
        `Crie sua senha neste link (vale por 7 dias):\n${config.baseUrl}/redefinir?token=${token}\n\n` +
        `Se o link vencer, acesse ${config.baseUrl}/primeiro-acesso${c} e use o número do pedido da Greenn (${saleId}).\n\nBons estudos!\nEquipe Operação Aprovação`
    );
  } else {
    await sendMail(
      user.email,
      'Seu acesso à Operação Aprovação está liberado',
      `Olá, ${user.name}!\n\nSua compra (${planName}) foi confirmada e o acesso já está na sua conta.\n\nEntre com seu e-mail e senha em: ${config.baseUrl}/entrar${c}\n\nBons estudos!\nEquipe Operação Aprovação`
    );
  }
}

module.exports = { handle, matchesKey, NO_PASSWORD };
