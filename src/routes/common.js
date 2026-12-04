'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const { html, redirect } = require('../http');
const { appPage, h, icon } = require('../views/layout');
const progress = require('../services/progress');

async function guard(ctx, { allowNoOnboarding = false } = {}) {
  if (!ctx.user) {
    redirect(ctx.res, '/entrar');
    return false;
  }
  const ent = await auth.activeEntitlement(ctx.user.id);
  if (!ent && !ctx.user.isAdmin) {
    const had = await db.get('SELECT id FROM entitlements WHERE user_id = ? LIMIT 1', [ctx.user.id]);
    redirect(ctx.res, had ? '/planos?expirou=1' : '/planos');
    return false;
  }
  ctx.entitlement = ent;
  if (!ctx.user.onboarded && !allowNoOnboarding) {
    redirect(ctx.res, '/app/boas-vindas');
    return false;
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


// Avisos de conquistas recém-desbloqueadas (aparecem uma vez e somem).
async function celebrate(ctx, summary) {
  const { fresh } = await progress.badges(ctx.user.id, summary);
  if (!fresh.length) return '';
  await progress.markSeen(ctx.user.id);
  return `<div class="toasts" data-confetti="1">${fresh
    .map((b) => `<div class="toast" role="status"><span class="toast-ic">${icon(b.icon, 22)}</span><span><small>Conquista desbloqueada</small><strong>${h(b.title)}</strong></span></div>`)
    .join('')}</div>`;
}

module.exports = { guard, page, recordAnswer, subjectsAll, celebrate };
