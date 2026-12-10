'use strict';

// Teste grátis de 24h da PM-SP: limites, créditos de IA, oferta e link de compra.
const crypto = require('node:crypto');
const db = require('../db');
const settings = require('./settings');

const PLAN = 'pmsp_trial';
const PAID = ['pmsp_vitalicio', 'completo'];
const DURATION = 24 * 3600000;
// Tudo o que o teste libera fica aqui.
const trialLimits = { questions: 15, explain: 3, tutor: 3, mockKind: 'teste', mocks: 1, materialsPerSubject: 1, planWeeks: 1 };

const get = (userId) => db.get('SELECT * FROM pmsp_trials WHERE user_id = ?', [userId]);

async function hasPaid(userId) {
  const now = Date.now();
  return Boolean(await db.get(
    `SELECT id FROM entitlements WHERE user_id = ? AND status = 'active' AND (ends_at IS NULL OR ends_at > ?) AND plan IN (${PAID.map(() => '?').join(', ')}) LIMIT 1`,
    [userId, now, ...PAID]
  ));
}

// Fez o teste, ele acabou e não há compra ativa.
async function isExpired(userId) {
  const t = await get(userId);
  return Boolean(t && Number(t.ends_at) <= Date.now() && !(await hasPaid(userId)));
}

async function questionsUsed(userId) {
  const r = await db.get("SELECT COUNT(*) AS n FROM pmsp_answers WHERE user_id = ? AND context = 'practice'", [userId]);
  return Number(r.n) || 0;
}

// Consome um crédito (explicação ou tutor). Atômico: devolve false quando o limite acabou.
async function useCredit(userId, kind) {
  const col = kind === 'tutor' ? 'tutor_used' : 'explain_used';
  const r = await db.run(`UPDATE pmsp_trials SET ${col} = ${col} + 1 WHERE user_id = ? AND ${col} < ?`, [userId, trialLimits[kind]]);
  return r.changes > 0;
}

async function refundCredit(userId, kind) {
  const col = kind === 'tutor' ? 'tutor_used' : 'explain_used';
  await db.run(`UPDATE pmsp_trials SET ${col} = ${col} - 1 WHERE user_id = ? AND ${col} > 0`, [userId]);
}

// No teste, só o primeiro resumo de cada disciplina.
function materialOpen(m, all) {
  return all.filter((x) => x.subject === m.subject).indexOf(m) < trialLimits.materialsPerSubject;
}

async function price() {
  return Number(String(await settings.get('pmsp_offer_price')).replace(',', '.')) || 37;
}

function priceText(p) {
  const v = p.toFixed(2).replace('.', ',').replace(',00', '');
  return p === 37 ? `R$ ${v} à vista ou 12x de R$ 3,80` : `R$ ${v} em pagamento único`;
}

async function checkoutUrl(user, utm) {
  const base = String(await settings.get('greenn_checkout_pmsp_vitalicio')).trim();
  if (!/^https:\/\//.test(base)) return '/pm-sp#planos';
  const u = new URL(base);
  for (const [k, v] of new URLSearchParams(utm || '')) u.searchParams.set(k, v);
  if (user) {
    u.searchParams.set('email', user.email);
    u.searchParams.set('name', user.name);
  }
  return u.toString();
}

// Só parâmetros de campanha são guardados.
function utmFrom(searchParams) {
  const keep = new URLSearchParams();
  for (const [k, v] of searchParams) if (/^(utm_[a-z_]+|src|sck|fbclid|gclid)$/i.test(k)) keep.set(k, String(v).slice(0, 150));
  return keep.toString().slice(0, 500);
}

async function pixelId() {
  return String((await settings.get('pmsp_meta_pixel_id')) || (await settings.get('meta_pixel_id'))).replace(/\D/g, '');
}

const DDDS = new Set('11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '));
// Celular brasileiro com DDD (11 dígitos). Aceita o +55 na frente.
function whatsappDigits(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 13 && d.startsWith('55')) d = d.slice(2);
  return d.length === 11 && DDDS.has(d.slice(0, 2)) && d[2] === '9' && !/^(\d)\1+$/.test(d.slice(2)) ? d : '';
}

const ipHash = (ip) => crypto.createHash('sha256').update(`trial:${ip}`).digest('hex');

// existing: conta que já existia e está ativando o teste.
async function create({ user, whatsapp, ip, utm, existing }) {
  const now = Date.now();
  // O WhatsApp é único na tabela: se já houve teste com ele, nada é criado.
  const r = await db.insertIgnore('pmsp_trials', { user_id: user.id, whatsapp, ip_hash: ipHash(ip), utm: utm || '', started_at: now, ends_at: now + DURATION, explain_used: 0, tutor_used: 0, lead_sent: 0 });
  if (!r.changes) return false;
  if (!existing) await db.insert('users', user);
  await db.insert('entitlements', { id: crypto.randomUUID(), user_id: user.id, plan: PLAN, order_id: null, starts_at: now, ends_at: now + DURATION, status: 'active', note: 'Teste grátis 24h', created_at: now });
  return true;
}

module.exports = { PLAN, PAID, trialLimits, get, hasPaid, isExpired, questionsUsed, useCredit, refundCredit, materialOpen, price, priceText, checkoutUrl, utmFrom, pixelId, whatsappDigits, ipHash, create };
