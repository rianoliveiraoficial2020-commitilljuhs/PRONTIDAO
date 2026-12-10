'use strict';

// Resumos da PM-SP: lista por disciplina, leitura e "marcar como lido". Mesmo visual dos resumos da Polícia Penal.
// O conteúdo fica no código (src/content/pmsp-materials-*.js); as leituras ficam em material_reads (ids "pmsp-...").
const db = require('../db');
const auth = require('../auth');
const { html, redirect } = require('../http');
const { pmspPage, h, icon, csrfField, topbar } = require('../views/layout');
const { renderRich } = require('../views/rich');
const { guardPmsp } = require('./common');
const { PMSP_SUBJECTS } = require('../contests');

const MATS = [...require('../content/pmsp-materials-1'), ...require('../content/pmsp-materials-2')];
const SUBJECTS = [{ id: 'estrategia', name: 'Estratégia de prova' }, ...PMSP_SUBJECTS];
const COLORS = { estrategia: '#E8B530', portugues: '#2846B8', matematica: '#1E8E5A', gerais: '#B25E00', informatica: '#7A3FB8', administracao: '#A93226' };
const color = (id) => COLORS[id] || '#E8B530';
const bar = (p, c) => `<div class="pbar"><i data-pct="${p}" style="--c:${c}"></i></div>`;

async function readsOf(uid) {
  const rows = await db.all("SELECT material_id FROM material_reads WHERE user_id = ? AND material_id LIKE 'pmsp-%'", [uid]);
  return new Set(rows.map((r) => r.material_id));
}

async function render(ctx, opts) {
  const both = ctx.user.isAdmin || (await auth.contestsOf(ctx.user.id)).length > 1;
  html(ctx.res, pmspPage({ csrf: ctx.csrf, user: ctx.user, both, active: 'resumos', ...opts }));
}

const trial = require('../services/trial');

module.exports = function (route) {
  route('GET', '/pmsp/resumos', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const read = await readsOf(ctx.user.id);
    const done = MATS.filter((m) => read.has(m.id)).length;
    const pct = Math.round((done / MATS.length) * 100);
    const next = MATS.find((m) => !read.has(m.id) && (!ctx.trial || trial.materialOpen(m, MATS)));
    const nextSub = next && SUBJECTS.find((s) => s.id === next.subject);
    const cards = SUBJECTS.map((s, i) => {
      const list = MATS.filter((m) => m.subject === s.id);
      if (!list.length) return '';
      const r = list.filter((m) => read.has(m.id)).length;
      const mins = list.reduce((a, m) => a + m.minutes, 0);
      return `<a class="subj-card rise" style="--c:${color(s.id)};animation-delay:${i * 0.04}s" href="/pmsp/resumos/d/${h(s.id)}">
          <span class="subj-ic">${icon('book', 22)}</span>
          <span class="subj-body"><strong>${h(s.name)}</strong><span class="muted tiny">${list.length} ${list.length === 1 ? 'resumo' : 'resumos'} · ${mins} min${s.n ? ` · ${s.n} questões na prova` : ''}</span>${bar(Math.round((r / list.length) * 100), color(s.id))}</span>
          <span class="subj-count${r === list.length ? ' full' : ''}">${r === list.length ? icon('check', 16) : `${r}/${list.length}`}</span>
        </a>`;
    }).join('');
    await render(ctx, {
      title: 'Resumos',
      header: `<header class="hero-app hero-mat">
        <span class="pill">Resumos · PM-SP</span>
        <h1>Resumos direto ao ponto</h1>
        <p class="hero-sub">${done} de ${MATS.length} estudados</p>
        <div class="xpbar big"><i data-pct="${pct}"></i></div>
      </header>`,
      body: `${
        next
          ? `<a class="card continue-card rise" href="/pmsp/resumos/ler/${h(next.id)}" style="--c:${color(next.subject)}">
              <span class="play">${icon('play', 20)}</span>
              <span><small>${done ? 'Continue de onde parou' : 'Comece por aqui'}</small><strong>${h(next.title)}</strong><span class="muted tiny">${h(nextSub ? nextSub.name : '')} · ${next.minutes} min de leitura</span></span>
            </a>`
          : ctx.trial
            ? ''
            : `<div class="card success-banner pop">${icon('trophy', 20)} Você estudou todos os resumos. Agora é treinar questões e simulados!</div>`
      }
      <div class="subj-grid">${cards}</div>
      <p class="tiny muted center">Resumos de apoio feitos a partir do edital DP-4/321/26. Confira sempre o texto da lei e o edital.</p>`,
    });
  });

  route('GET', '/pmsp/resumos/d/:subject', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const s = SUBJECTS.find((x) => x.id === ctx.params.subject);
    if (!s) return redirect(ctx.res, '/pmsp/resumos');
    const list = MATS.filter((m) => m.subject === s.id);
    const read = await readsOf(ctx.user.id);
    const r = list.filter((m) => read.has(m.id)).length;
    const items = list
      .map(
        (m, i) => ctx.trial && !trial.materialOpen(m, MATS)
          ? `<button type="button" class="topic locked" data-lock style="width:100%;text-align:left"><span class="topic-n">${icon('lock', 16)}</span><span class="topic-body"><strong>${h(m.title)}</strong><span class="muted tiny">Disponível no acesso completo</span></span></button>`
          : `<a class="topic rise${read.has(m.id) ? ' done' : ''}" style="animation-delay:${i * 0.05}s" href="/pmsp/resumos/ler/${h(m.id)}">
          <span class="topic-n">${read.has(m.id) ? icon('check', 16) : i + 1}</span>
          <span class="topic-body"><strong>${h(m.title)}</strong><span class="muted tiny">${m.minutes} min</span></span>
          ${icon('arrow', 18)}
        </a>`
      )
      .join('');
    await render(ctx, {
      title: s.name,
      header: topbar(s.name, { back: '/pmsp/resumos' }),
      body: `<section class="card subj-head" style="--c:${color(s.id)}">
          <span class="subj-ic big">${icon('book', 26)}</span>
          <div><strong>${r} de ${list.length} estudados</strong>${bar(list.length ? Math.round((r / list.length) * 100) : 0, color(s.id))}</div>
        </section>
        <div class="topics">${items}</div>
        ${s.id === 'estrategia' ? '' : `<a class="btn btn-primary block" href="/pmsp/questoes?d=${h(s.id)}">${icon('target', 18)} Treinar questões de ${h(s.name)}</a>`}`,
    });
  });

  route('GET', '/pmsp/resumos/ler/:id', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const m = MATS.find((x) => x.id === ctx.params.id);
    if (!m) return redirect(ctx.res, '/pmsp/resumos');
    if (ctx.trial && !trial.materialOpen(m, MATS)) return redirect(ctx.res, `/pmsp/resumos/d/${encodeURIComponent(m.subject)}?oferta=resumo`);
    const s = SUBJECTS.find((x) => x.id === m.subject);
    const sib = MATS.filter((x) => x.subject === m.subject);
    const idx = sib.indexOf(m);
    const next = sib[idx + 1];
    const prev = sib[idx - 1];
    const isRead = Boolean(await db.get('SELECT 1 AS x FROM material_reads WHERE user_id = ? AND material_id = ?', [ctx.user.id, m.id]));
    const justDone = ctx.query.ok === '1';
    await render(ctx, {
      title: m.title,
      header: `<div class="read-progress"><i></i></div>${topbar(s.name, { back: `/pmsp/resumos/d/${encodeURIComponent(m.subject)}` })}`,
      body: `${justDone ? `<div class="xp-pop" data-confetti="1">${icon('check', 18)} Resumo estudado</div>` : ''}
      <article class="reader" style="--c:${color(m.subject)}">
        <div class="reader-meta"><span class="tag" style="background:${color(m.subject)}22;color:${color(m.subject)}">${h(s.name)}</span><span class="muted tiny">${icon('timer', 14)} ${m.minutes} min · parte ${idx + 1} de ${sib.length}</span></div>
        <h1 class="reader-title">${h(m.title)}</h1>
        <div class="rich">${renderRich(m.body)}</div>
      </article>
      <section class="card reader-end">
        ${
          isRead
            ? `<p class="center"><strong>${icon('check', 18)} Você já estudou este resumo.</strong></p>`
            : `<form method="post" action="/pmsp/resumos/lido">${csrfField(ctx.csrf)}<input type="hidden" name="id" value="${h(m.id)}"><button class="btn btn-gold block" type="submit">${icon('check', 18)} Marcar como estudado</button></form>`
        }
        <div style="display:flex;gap:8px;margin-top:10px">
          ${prev ? `<a class="btn btn-ghost" style="flex:1" href="/pmsp/resumos/ler/${h(prev.id)}">← Anterior</a>` : ''}
          ${next ? `<a class="btn btn-primary" style="flex:1" href="/pmsp/resumos/ler/${h(next.id)}">Próximo →</a>` : m.subject === 'estrategia' ? '' : `<a class="btn btn-primary" style="flex:1" href="/pmsp/questoes?d=${h(m.subject)}">Treinar questões</a>`}
        </div>
      </section>`,
    });
  });

  route('POST', '/pmsp/resumos/lido', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const m = MATS.find((x) => x.id === ctx.body.id);
    if (!m || (ctx.trial && !trial.materialOpen(m, MATS))) return redirect(ctx.res, '/pmsp/resumos');
    await db.insertIgnore('material_reads', { user_id: ctx.user.id, material_id: m.id, created_at: Date.now() });
    redirect(ctx.res, `/pmsp/resumos/ler/${encodeURIComponent(m.id)}?ok=1`);
  });
};

module.exports.MATS = MATS;
