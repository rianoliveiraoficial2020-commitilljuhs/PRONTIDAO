'use strict';

// Configurações guardadas no banco (editáveis pelo painel de administração).
const crypto = require('node:crypto');
const db = require('../db');

const DEFAULTS = {
  // Produto "Operação aprovação Vit" na Greenn: id público, id da oferta e hash da oferta.
  greenn_ids_vitalicio: 'a65amjd, 502313, 5V5gFg',
  greenn_ids_mensal: '',
  greenn_checkout_vitalicio: '',
  greenn_checkout_mensal: '',
};

const cache = new Map();

async function get(k) {
  if (cache.has(k)) return cache.get(k);
  const r = await db.get('SELECT v FROM settings WHERE k = ?', [k]);
  const v = r ? r.v : DEFAULTS[k] !== undefined ? DEFAULTS[k] : '';
  cache.set(k, v);
  return v;
}

async function set(k, v) {
  await db.run('DELETE FROM settings WHERE k = ?', [k]);
  await db.insert('settings', { k, v: String(v) });
  cache.set(k, String(v));
}

async function greennToken() {
  let t = await get('greenn_token');
  if (!t) {
    t = crypto.randomBytes(18).toString('base64url');
    await set('greenn_token', t);
  }
  return t;
}

module.exports = { get, set, greennToken };
