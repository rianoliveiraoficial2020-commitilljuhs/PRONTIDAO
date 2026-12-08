'use strict';

// Senhas com scrypt, sessão em cookie assinado (HMAC) e proteção CSRF.
const crypto = require('node:crypto');
const { config } = require('./config');
const db = require('./db');
const { setCookie } = require('./http');

const SESSION_COOKIE = 'pr_sess';
const SESSION_DAYS = 30;

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [alg, saltHex, hashHex] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const hash = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64, { N: 16384, r: 8, p: 1 });
  const expected = Buffer.from(hashHex, 'hex');
  return expected.length === hash.length && crypto.timingSafeEqual(expected, hash);
}

function sign(value) {
  return crypto.createHmac('sha256', config.sessionSecret).update(value).digest('base64url');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function createSession(res, userId) {
  const exp = Date.now() + SESSION_DAYS * 86400000;
  const nonce = crypto.randomBytes(8).toString('hex');
  const payload = `${userId}.${exp}.${nonce}`;
  setCookie(res, SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    maxAge: SESSION_DAYS * 86400,
    secure: config.isProd,
  });
}

function clearSession(res) {
  setCookie(res, SESSION_COOKIE, '', { maxAge: 0, secure: config.isProd });
}

function readSession(cookies) {
  const raw = cookies[SESSION_COOKIE];
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 4) return null;
  const [userId, exp, nonce, sig] = parts;
  const payload = `${userId}.${exp}.${nonce}`;
  if (!safeEqual(sig, sign(payload))) return null;
  if (Number(exp) < Date.now()) return null;
  return { userId, token: raw };
}

// Token CSRF derivado do cookie de sessão (ou de um cookie anônimo).
function csrfFor(seed) {
  return sign(`csrf:${seed || 'anon'}`).slice(0, 32);
}

function ensureAnonCookie(req, res, cookies) {
  if (cookies.pr_anon) return cookies.pr_anon;
  const v = crypto.randomBytes(12).toString('hex');
  setCookie(res, 'pr_anon', v, { maxAge: 86400 * 30, secure: config.isProd });
  cookies.pr_anon = v;
  return v;
}

async function loadUser(userId) {
  if (!userId) return null;
  const user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) return null;
  user.isAdmin = Boolean(user.is_admin) || config.adminEmails.includes(String(user.email).toLowerCase());
  return user;
}

// Acesso ativo a um concurso. Sem concurso informado vale a Polícia Penal PE (o app original).
async function activeEntitlement(userId, contest = 'pppe') {
  const { plansFor } = require('./config');
  const list = plansFor(contest);
  const now = Date.now();
  return db.get(
    `SELECT * FROM entitlements WHERE user_id = ? AND status = 'active' AND starts_at <= ? AND (ends_at IS NULL OR ends_at > ?) AND plan IN (${list.map(() => '?').join(', ')}) ORDER BY ends_at IS NULL DESC, ends_at DESC LIMIT 1`,
    [userId, now, now, ...list]
  );
}

// Concursos que o aluno pode acessar agora (ex.: ['pppe'], ['pmsp'] ou os dois).
async function contestsOf(userId) {
  const out = [];
  for (const c of ['pppe', 'pmsp']) if (await activeEntitlement(userId, c)) out.push(c);
  return out;
}

function newToken() {
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

// Limite simples de tentativas por IP (em memória).
const attempts = new Map();
function tooManyAttempts(key, max = 10, windowMs = 15 * 60000) {
  const now = Date.now();
  const rec = attempts.get(key) || { n: 0, t: now };
  if (now - rec.t > windowMs) {
    rec.n = 0;
    rec.t = now;
  }
  rec.n += 1;
  attempts.set(key, rec);
  return rec.n > max;
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  clearSession,
  readSession,
  csrfFor,
  ensureAnonCookie,
  loadUser,
  activeEntitlement,
  contestsOf,
  newToken,
  hashToken,
  tooManyAttempts,
  safeEqual,
  sign,
};
