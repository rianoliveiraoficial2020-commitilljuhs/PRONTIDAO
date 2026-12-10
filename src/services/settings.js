'use strict';

// Configurações guardadas no banco (editáveis pelo painel de administração).
const crypto = require('node:crypto');
const db = require('../db');

const DEFAULTS = {
  community_url: '',
  // Oferta exibida na página: preço do produto principal (igual ao da oferta do link de checkout)
  // e adicionais do checkout no formato "Nome|19,90" (só aparecem se o link tiver b_offer).
  offer_price: '37',
  // PM-SP: preço exibido na página /pm-sp (igual ao da oferta na Greenn).
  pmsp_offer_price: '37',
  // Produto "Operação Aprovação PM de SP" na Greenn (id do produto e hash da oferta) e link do checkout.
  greenn_ids_pmsp_vitalicio: '211438, ssFBWQ',
  // Order bump "Redação Turbo": preencher depois de criar o produto na Greenn (o nome do produto também vale).
  greenn_ids_pmsp_redacao_turbo: '',
  greenn_checkout_pmsp_vitalicio: 'https://payfast.greenn.com.br/211438/offer/ssFBWQ?ch_id=146230',
  offer_bump1: 'Mapas Mentais da Aprovação|19,90',
  offer_bump2: 'Banco adicional de 300 questões|24,90',
  // WhatsApp de atendimento (só números, com DDI e DDD). Vazio: o botão não aparece.
  support_whatsapp: '5555992188685',
  meta_pixel_id: '2163809127866001',
  utmify_pixel_id: '6b1071cb7fb402290400d865',
  // Produtos na Greenn: id público, id da oferta e hash da oferta.
  // Vitalício: "Operação aprovação Vit". 30 dias: "Operação aprovação 30D" (assinatura mensal).
  greenn_ids_vitalicio: 'a65amjd, 502313, 5V5gFg',
  greenn_ids_mensal: 'z4at92r, 502316, G4IMP4',
  // Links com os order bumps (Simulado 300 questões e Mapas Mentais) já incluídos.
  // Vitalício sem order bumps: Simulado e Mapas agora são bônus inclusos.
  greenn_checkout_vitalicio: 'https://payfast.greenn.com.br/210137/offer/z7U5tL?b_id_1=5uagts6&b_offer_1=ctGA2f&b_id_2=hvz92c5&b_offer_2=XBBQs5',
  greenn_checkout_mensal: 'https://payfast.greenn.com.br/210140/offer/G4IMP4?b_id_1=hvz92c5&b_offer_1=yeOVIB&b_id_2=5uagts6&b_offer_2=WN4161',
};

// Valores antigos que apontavam para o produto de 30 dias desativado (ymvygec):
// se ainda estiverem salvos no banco, passam a valer os atuais.
const LEGACY = {
  greenn_ids_mensal: ['ymvygec, 502314, tYgFTV'],
  greenn_checkout_mensal: ['https://payfast.greenn.com.br/ymvygec', 'https://payfast.greenn.com.br/z4at92r'],
  greenn_checkout_vitalicio: ['https://payfast.greenn.com.br/a65amjd', 'https://payfast.greenn.com.br/210137/offer/5V5gFg?b_id_1=hvz92c5&b_offer_1=yeOVIB&b_id_2=5uagts6&b_offer_2=WN4161'],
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
