'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const { html, redirect } = require('../http');
const { appPage, h, icon } = require('../views/layout');
const progress = require('../services/progress');
const trial = require('../services/trial');

async function guard(ctx, { allowNoOnboarding = false } = {}) {
  if (!ctx.user) {
    redirect(ctx.res, '/entrar');
    return false;
  }
  const ent = await auth.activeEntitlement(ctx.user.id, 'pppe');
  if (!ent && !ctx.user.isAdmin) {
    // Quem comprou só a PM-SP não entra no app da Polícia Penal: vai direto para o seu concurso.
    if (await auth.activeEntitlement(ctx.user.id, 'pmsp')) {
      redirect(ctx.res, '/pmsp');
      return false;
    }
    // Só quem fez o teste e nunca comprou nada vai para a oferta; ex-alunos da PP seguem para os planos.
    if ((await trial.isExpired(ctx.user.id)) && !(await db.get("SELECT id FROM entitlements WHERE user_id = ? AND plan NOT IN ('pmsp_trial', 'pmsp_redacao_turbo') LIMIT 1", [ctx.user.id]))) {
      redirect(ctx.res, '/pmsp/oferta');
      return false;
    }
    const had = await db.get('SELECT id FROM entitlements WHERE user_id = ? LIMIT 1', [ctx.user.id]);
    redirect(ctx.res, had ? '/planos?expirou=1' : '/planos');
    return false;
  }
  ctx.entitlement = ent;
  // Plano Completo: ao abrir o início sem ter escolhido o concurso nesta sessão, mostra a escolha.
  if (ctx.req.method === 'GET' && ctx.url.pathname === '/app' && !ctx.cookies.oa_concurso && !ctx.user.isAdmin && (await auth.activeEntitlement(ctx.user.id, 'pmsp'))) {
    redirect(ctx.res, '/escolher');
    return false;
  }
  if (!ctx.user.onboarded && !allowNoOnboarding) {
    redirect(ctx.res, '/app/boas-vindas');
    return false;
  }
  return true;
}

// Área da PM-SP: só para quem tem acesso à PM-SP (ou admin). Quem tem só a Polícia Penal volta para o app dele.
async function guardPmsp(ctx) {
  if (!ctx.user) {
    redirect(ctx.res, '/entrar');
    return false;
  }
  const ent = await auth.activeEntitlement(ctx.user.id, 'pmsp');
  if (!ent && !ctx.user.isAdmin) {
    if (await trial.isExpired(ctx.user.id)) redirect(ctx.res, '/pmsp/oferta');
    else if (await auth.activeEntitlement(ctx.user.id, 'pppe')) redirect(ctx.res, '/app');
    else {
      const had = await db.get('SELECT id FROM entitlements WHERE user_id = ? LIMIT 1', [ctx.user.id]);
      redirect(ctx.res, had ? '/planos?expirou=1' : '/planos');
    }
    return false;
  }
  ctx.entitlement = ent;
  ctx.trial = null;
  if (ent && ent.plan === trial.PLAN && !ctx.user.isAdmin) {
    ctx.trial = await trial.get(ctx.user.id);
    if (ctx.trial) {
      // O layout usa estes dados para a barra do teste e a janela de oferta.
      ctx.user.trial = {
        left: Math.max(0, Math.floor((Number(ctx.trial.ends_at) - Date.now()) / 1000)),
        events: [],
        checkout: await trial.checkoutUrl(ctx.user, ctx.trial.utm),
        price: await trial.price(),
        pixelId: await trial.pixelId(),
      };
      // Evento "Lead" do Meta: uma única vez, na primeira tela depois do cadastro.
      if (ctx.req.method === 'GET' && ctx.query.novo === '1' && !Number(ctx.trial.lead_sent)) {
        const r = await db.run('UPDATE pmsp_trials SET lead_sent = 1 WHERE user_id = ? AND lead_sent = 0', [ctx.user.id]);
        if (r.changes) ctx.user.trial.events = ['Lead'];
      }
    }
  }
  return true;
}

function page(ctx, opts) {
  html(ctx.res, appPage({ csrf: ctx.csrf, user: ctx.user, ...opts }));
}

async function recordAnswer(user, q, chosen, context, confidence) {
  const correct = chosen === q.correct ? 1 : 0;
  await db.insert('answers', {
    id: crypto.randomUUID(),
    user_id: user.id,
    question_id: q.id,
    chosen,
    correct,
    confidence: confidence === undefined ? null : confidence,
    context,
    created_at: Date.now(),
  });
  if (!correct) {
    const r = await db.run('UPDATE error_notebook SET resolved = 0, updated_at = ? WHERE user_id = ? AND question_id = ?', [Date.now(), user.id, q.id]);
    if (!r.changes) await db.insertIgnore('error_notebook', { user_id: user.id, question_id: q.id, note: null, resolved: 0, updated_at: Date.now() });
  } else {
    await db.run('UPDATE error_notebook SET resolved = 1, updated_at = ? WHERE user_id = ? AND question_id = ?', [Date.now(), user.id, q.id]);
  }
  return correct;
}

async function subjectsAll() {
  return db.all('SELECT * FROM subjects ORDER BY sort');
}


// Avisos de conquistas recém-desbloqueadas e de promoção de patente (aparecem uma vez).
async function celebrate(ctx, summary) {
  const s = summary || (await progress.summary(ctx.user.id));
  const { fresh } = await progress.badges(ctx.user.id, s);
  let promo = '';
  if (s.rank.level >= 2) {
    const key = `rank-${s.rank.level}`;
    const had = await db.get('SELECT seen FROM user_badges WHERE user_id = ? AND badge = ?', [ctx.user.id, key]);
    if (!had) {
      await db.insertIgnore('user_badges', { user_id: ctx.user.id, badge: key, seen: 1, created_at: Date.now() });
      promo = `<div class="promo" role="dialog" aria-label="Promoção de patente" data-confetti="1" data-buzz="1">
        <div class="promo-card">
          <small>PROMOÇÃO</small>
          <div class="promo-badge"><span>${s.rank.level}</span></div>
          <h2>Você agora é ${h(s.rank.name)}!</h2>
          <p>${s.rank.next ? `Próxima patente: <b>${h(s.rank.next.name)}</b>, faltam ${s.rank.toNext.toLocaleString('pt-BR')} XP.` : 'Patente máxima. Lenda da Operação!'}</p>
          <button type="button" class="btn btn-gold block" data-close-promo>Continuar a missão</button>
        </div></div>`;
    }
  }
  if (fresh.length) await progress.markSeen(ctx.user.id);
  const toasts = fresh.length
    ? `<div class="toasts" data-confetti="1">${fresh
        .map((b) => `<div class="toast" role="status"><span class="toast-ic">${icon(b.icon, 22)}</span><span><small>Conquista desbloqueada</small><strong>${h(b.title)}</strong></span></div>`)
        .join('')}</div>`
    : '';
  return promo + toasts;
}


// Aviso do banco novo de questões: aparece uma única vez por aluno (fica registrado em user_badges).
async function newsQuestoes(ctx) {
  const key = 'news-questoes-lote3';
  const had = await db.get('SELECT seen FROM user_badges WHERE user_id = ? AND badge = ?', [ctx.user.id, key]);
  if (had) return '';
  await db.insertIgnore('user_badges', { user_id: ctx.user.id, badge: key, seen: 1, created_at: Date.now() });
  const total = Number((await db.get("SELECT COUNT(*) AS n FROM questions WHERE status = 'published'")).n) || 0;
  const totalTxt = total >= 300 ? `mais de ${Math.floor(total / 10) * 10}` : 'centenas de';
  const ic = '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>';
  return `<div class="promo news" role="dialog" aria-label="Novidade no app" data-confetti="1">
    <div class="promo-card">
      <small>NOVIDADE NA OPERAÇÃO</small>
      <div class="news-ic">${ic}</div>
      <h2>+256 questões novas liberadas!</h2>
      <p>Seu banco de questões ficou <b>quase 5 vezes maior</b>: agora são <b>${totalTxt} questões comentadas</b> no padrão Cebraspe, com reforço em Execução Penal, Direito Penal e Constitucional, já atualizadas com as leis de 2024.</p>
      <p class="news-by">Quanto mais você resolve, mais o app entende onde você erra e ajusta o seu plano.</p>
      <a href="/app/questoes" class="btn btn-gold block">Resolver as questões novas</a>
      <button type="button" class="link-btn news-close" data-close-promo>Depois</button>
    </div></div>`;
}

// Aviso de que a IA foi liberada (redação por foto, tutor e explicação de erros): uma única vez por aluno.
async function newsIA(ctx) {
  if (!require('../services/ai').enabled()) return '';
  const key = 'news-ia-liberada';
  const had = await db.get('SELECT seen FROM user_badges WHERE user_id = ? AND badge = ?', [ctx.user.id, key]);
  if (had) return '';
  await db.insertIgnore('user_badges', { user_id: ctx.user.id, badge: key, seen: 1, created_at: Date.now() });
  const ic = '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>';
  return `<div class="promo news" role="dialog" aria-label="Novidade no app" data-confetti="1">
    <div class="promo-card">
      <small>NOVIDADE NA OPERAÇÃO</small>
      <div class="news-ic">${ic}</div>
      <h2>A IA chegou na sua preparação!</h2>
      <p><b>Redação corrigida em minutos:</b> escreva à mão, como na prova, tire uma foto da folha e receba nota, erros marcados e dicas.</p>
      <p>Errou uma questão? A IA explica onde você se confundiu. E o <b>Tutor IA</b> tira suas dúvidas da matéria a qualquer hora.</p>
      <a href="/app/redacao" class="btn btn-gold block">Corrigir minha redação</a>
      <button type="button" class="link-btn news-close" data-close-promo>Depois</button>
    </div></div>`;
}

// Aviso de novidade (aparece uma vez, só para quem já tinha conta antes do lançamento).
const NEWS_TESOURA_CUTOFF = Date.parse('2026-12-07T01:00:00Z'); // 06/12/2026 22h (Brasília)
async function newsNotice(ctx) {
  if (!ctx.user) return '';
  // Um aviso por vez: primeiro o das questões novas; o da tesoura fica para a próxima entrada.
  // A novidade da IA vem primeiro; o aviso das questões novas aparece na entrada seguinte.
  const ia = await newsIA(ctx);
  if (ia) return ia;
  const q = await newsQuestoes(ctx);
  if (q) return q;
  if (!(Number(ctx.user.created_at) < NEWS_TESOURA_CUTOFF)) return '';
  const key = 'news-tesoura';
  const had = await db.get('SELECT seen FROM user_badges WHERE user_id = ? AND badge = ?', [ctx.user.id, key]);
  if (had) return '';
  await db.insertIgnore('user_badges', { user_id: ctx.user.id, badge: key, seen: 1, created_at: Date.now() });
  const sc = '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/></svg>';
  return `<div class="promo news" role="dialog" aria-label="Novidade no app">
    <div class="promo-card">
      <small>NOVIDADE</small>
      <div class="news-ic">${sc}</div>
      <h2>Chegou a tesoura!</h2>
      <p>Agora você pode <b>eliminar as alternativas</b> que já descartou, do jeito que faz na prova. É só tocar na tesoura ao lado de cada alternativa.</p>
      <p class="news-by">Ideia sugerida por uma aluna. Obrigado! 💛</p>
      <a href="/app/questoes" class="btn btn-gold block">Testar agora</a>
      <button type="button" class="link-btn news-close" data-close-promo>Agora não</button>
    </div></div>`;
}

module.exports = { guard, guardPmsp, page, recordAnswer, subjectsAll, celebrate, newsNotice };
