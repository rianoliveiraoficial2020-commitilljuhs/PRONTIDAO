'use strict';

// Configurações guardadas no banco (editáveis pelo painel de administração).
const crypto = require('node:crypto');
const db = require('../db');

const DEFAULTS = {
  meta_pixel_id: '2163809127866001',
  utmify_pixel_id: '6b1071cb7fb402290400d865',
  // Produtos na Greenn: id público, id da oferta e hash da oferta.
  // Vitalício: "Operação aprovação Vit". 30 dias: "Operação aprovação 30D" (assinatura mensal).
  greenn_ids_vitalicio: 'a65amjd, 502313, 5V5gFg',
  greenn_ids_mensal: 'z4at92r, 502316, G4IMP4',
  greenn_checkout_vitalicio: 'https://payfast.greenn.com.br/a65amjd',
  greenn_checkout_mensal: 'https://payfast.greenn.com.br/z4at92r',
};

// Valores antigos que apontavam para o produto de 30 dias desativado (ymvygec):
// se ainda estiverem salvos no banco, passam a valer os atuais.
const LEGACY = {
  greenn_ids_mensal: ['ymvygec, 502314, tYgFTV'],
  greenn_checkout_mensal: ['https://payfast.greenn.com.br/ymvygec'],
};

const cache = new Map();

async function get(k) {
  if (cache.has(k)) return cache.get(k);
  const r = await db.get('SELECT v FROM settings WHERE k = ?', [k]);
  let v = r ? r.v : DEFAULTS[k] !== undefined ? DEFAULTS[k] : '';
  if (LEGACY[k] && LEGACY[k].includes(String(v).trim())) v = DEFAULTS[k];
  cache.set(k, v);
  return v;
}

async function set(k, v) {
  await db.run('DELETE FROM settings WHERE k = ?', [k]);
  await db.insert('settings', { k, v: String(v) });
  cache.set(k, String(v));
}

// Token da URL do webhook: derivado do segredo do servidor (assim pode ser configurado
// na Greenn de fora do painel). "Gerar nova URL" troca o contador e invalida a anterior.
async function greennToken() {
  const { config } = require('../config');
  const rot = (await get('greenn_token_rot')) || '0';
  return crypto.createHmac('sha256', config.sessionSecret).update(`greenn-webhook:${rot}`).digest('base64url').slice(0, 32);
}

module.exports = { get, set, greennToken };
