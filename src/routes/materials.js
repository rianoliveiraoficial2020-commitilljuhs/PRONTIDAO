'use strict';

// Materiais de estudo (resumos por disciplina) e página de conquistas.
const db = require('../db');
const { redirect } = require('../http');
const { topbar, h, icon, csrfField, flash } = require('../views/layout');
const { renderRich } = require('../views/rich');
const { guard, page, subjectsAll, celebrate } = require('./common');
const progress = require('../services/progress');

const COLORS = {
  portugues: '#4F7CFF',
  etica: '#9B6BFF',
  leg_estadual: '#2BB3A3',
  informatica: '#00A3D9',
  administrativo: '#F28C38',
  constitucional: '#E85D75',
  penal: '#D64545',
  processo_penal: '#C47A2C',
  leg_especial: '#7A8B2C',
  execucao_penal: '#E8B530',
  direitos_humanos: '#3FA866',
  estrategia: '#F2C94C',
};
const STRATEGY = { id: 'estrategia', name: 'Estratégia de prova' };
async function subjectInfo(id) {
  if (id === 'estrategia') return STRATEGY;
  return db.get('SELECT * FROM subjects WHERE id = ?', [id]);
}
const color = (id) => COLORS[id] || '#E8B530';

async function readsOf(userId) {
  const rows = await db.all('SELECT material_id FROM material_reads WHERE user_id = ?', [userId]);
  return new Set(rows.map((r) => r.material_id));
}

function bar(pct, c) {
  return `<div class="pbar"><i data-pct="${pct}" style="--c:${c}"></i></div>`;
}

module.exports = (route) => {
  route('GET', '/app/materiais', async (ctx) => {
    if (!(await guard(ctx))) return;
    const subjects = [STRATEGY, ...(await subjectsAll())];
    const mats = await db.all("SELECT id, subject_id, title, minutes FROM materials WHERE status = 'published' ORDER BY sort", []);
    const read = await readsOf(ctx.user.id);
    const done = mats.filter((m) => read.has(m.id)).length;
    const pct = mats.length ? Math.round((done / mats.length) * 100) : 0;
    const next = mats.find((m) => !read.has(m.id));
    const nextSub = next && subjects.find((s) => s.id === next.subject_id);
    const cards = subjects
      .map((s, i) => {
        const list = mats.filter((m) => m.subject_id === s.id);
        if (!list.length) return '';
        const r = list.filter((m) => read.has(m.id)).length;
        const p = Math.round((r / list.length) * 100);
        const mins = list.reduce((a, m) => a + Number(m.minutes || 0), 0);
        return `<a class="subj-card rise" style="--c:${color(s.id)};animation-delay:${i * 0.04}s" href="/app/materiais/d/${h(s.id)}">
          <span class="subj-ic">${icon('book', 22)}</span>
          <span class="subj-body"><strong>${h(s.name)}</strong><span class="muted tiny">${list.length} ${list.length === 1 ? 'resumo' : 'resumos'} · ${mins} min</span>${bar(p, color(s.id))}</span>
          <span class="subj-count${r === list.length ? ' full' : ''}">${r === list.length ? icon('check', 16) : `${r}/${list.length}`}</span>
        </a>`;
      })
      .join('');
    page(ctx, {
      title: 'Materiais',
      active: 'materiais',
      header: `<header class="hero-app hero-mat">
        <span class="pill">Materiais de estudo</span>
        <h1>Resumos direto ao ponto</h1>
        <p class="hero-sub">${done} de ${mats.length} estudados</p>
        <div class="xpbar big"><i data-pct="${pct}"></i></div>
      </header>`,
      body: `${
        next
          ? `<a class="card continue-card rise" href="/app/materiais/ler/${h(next.id)}" style="--c:${color(next.subject_id)}">
              <span class="play">${icon('play', 20)}</span>
              <span><small>${done ? 'Continue de onde parou' : 'Comece por aqui'}</small><strong>${h(next.title)}</strong><span class="muted tiny">${h(nextSub ? nextSub.name : '')} · ${next.minutes} min de leitura</span></span>
            </a>`
          : `<div class="card success-banner pop">${icon('trophy', 20)} Você estudou todos os materiais. Agora é revisar e treinar questões!</div>`
      }
      <div class="subj-grid">${cards}</div>
      <p class="tiny muted center">Resumos de apoio. Sempre confira a letra da lei atualizada e o edital.</p>`,
    });
  });

  route('GET', '/app/materiais/d/:subject', async (ctx) => {
    if (!(await guard(ctx))) return;
    const s = await subjectInfo(ctx.params.subject);
    if (!s) return redirect(ctx.res, '/app/materiais');
    const mats = await db.all("SELECT id, title, minutes FROM materials WHERE status = 'published' AND subject_id = ? ORDER BY sort", [s.id]);
    const read = await readsOf(ctx.user.id);
    const r = mats.filter((m) => read.has(m.id)).length;
    const items = mats
      .map(
        (m, i) => `<a class="topic rise${read.has(m.id) ? ' done' : ''}" style="animation-delay:${i * 0.05}s" href="/app/materiais/ler/${h(m.id)}">
          <span class="topic-n">${read.has(m.id) ? icon('check', 16) : i + 1}</span>
          <span class="topic-body"><strong>${h(m.title)}</strong><span class="muted tiny">${m.minutes} min</span></span>
          ${icon('arrow', 18)}
        </a>`
      )
      .join('');
    page(ctx, {
      title: s.name,
      active: 'materiais',
      header: topbar(s.name, { back: '/app/materiais' }),
      body: `<section class="card subj-head" style="--c:${color(s.id)}">
          <span class="subj-ic big">${icon('book', 26)}</span>
          <div><strong>${r} de ${mats.length} estudados</strong>${bar(mats.length ? Math.round((r / mats.length) * 100) : 0, color(s.id))}</div>
        </section>
        <div class="topics">${items || '<div class="card empty">Ainda não há resumos nesta disciplina.</div>'}</div>
        ${s.id === 'estrategia' ? '' : `<a class="btn btn-primary block" href="/app/questoes?disciplina=${h(s.id)}">${icon('target', 18)} Treinar questões de ${h(s.name)}</a>`}`,
    });
  });

  route('GET', '/app/materiais/ler/:id', async (ctx) => {
    if (!(await guard(ctx))) return;
    const m = await db.get("SELECT * FROM materials WHERE id = ? AND status = 'published'", [ctx.params.id]);
    if (!m) return redirect(ctx.res, '/app/materiais');
    const s = await subjectInfo(m.subject_id);
    const sib = await db.all("SELECT id, title FROM materials WHERE status = 'published' AND subject_id = ? ORDER BY sort", [m.subject_id]);
    const idx = sib.findIndex((x) => x.id === m.id);
    const next = sib[idx + 1];
    const prev = sib[idx - 1];
    const isRead = Boolean(await db.get('SELECT 1 AS x FROM material_reads WHERE user_id = ? AND material_id = ?', [ctx.user.id, m.id]));
    const justDone = ctx.query.ok === '1';
    const toasts = justDone ? await celebrate(ctx) : '';
    page(ctx, {
      title: m.title,
      active: 'materiais',
      header: `<div class="read-progress"><i></i></div>${topbar(s ? s.name : 'Material', { back: `/app/materiais/d/${encodeURIComponent(m.subject_id)}` })}`,
      body: `${toasts}
      ${justDone ? `<div class="xp-pop" data-confetti="1">${icon('bolt', 18)} +${progress.XP.material} XP · material estudado</div>` : ''}
      <article class="reader" style="--c:${color(m.subject_id)}">
        <div class="reader-meta"><span class="tag" style="background:${color(m.subject_id)}22;color:${color(m.subject_id)}">${h(s ? s.name : '')}</span><span class="muted tiny">${icon('timer', 14)} ${m.minutes} min · parte ${idx + 1} de ${sib.length}</span></div>
        <h1 class="reader-title">${h(m.title)}</h1>
        <div class="rich">${renderRich(m.body)}</div>
      </article>
      <section class="card reader-end">
        <form method="post" action="/app/materiais/lido">${csrfField(ctx.csrf)}<input type="hidden" name="id" value="${h(m.id)}">
          <button class="btn ${isRead ? 'btn-ghost' : 'btn-primary'} block" type="submit">${icon('check', 18)} ${isRead ? 'Estudado · desmarcar' : `Marcar como estudado · +${progress.XP.material} XP`}</button>
        </form>
        ${m.subject_id === 'estrategia' ? '' : `<a class="btn btn-dark block" href="/app/questoes?disciplina=${h(m.subject_id)}">${icon('target', 18)} Treinar questões deste assunto</a>`}
        <div class="reader-nav">
          ${prev ? `<a href="/app/materiais/ler/${h(prev.id)}" class="btn btn-ghost btn-sm">${icon('back', 16)} Anterior</a>` : '<span></span>'}
          ${next ? `<a href="/app/materiais/ler/${h(next.id)}" class="btn btn-ghost btn-sm">Próximo ${icon('arrow', 16)}</a>` : `<a href="/app/materiais" class="btn btn-ghost btn-sm">Outras disciplinas ${icon('arrow', 16)}</a>`}
        </div>
      </section>`,
    });
  });

  route('POST', '/app/materiais/lido', async (ctx) => {
    if (!(await guard(ctx))) return;
    const id = String(ctx.body.id || '').slice(0, 60);
    const m = await db.get('SELECT id FROM materials WHERE id = ?', [id]);
    if (!m) return redirect(ctx.res, '/app/materiais');
    const r = await db.run('DELETE FROM material_reads WHERE user_id = ? AND material_id = ?', [ctx.user.id, id]);
    if (!r.changes) {
      await db.insertIgnore('material_reads', { user_id: ctx.user.id, material_id: id, created_at: Date.now() });
      return redirect(ctx.res, `/app/materiais/ler/${encodeURIComponent(id)}?ok=1`);
    }
    redirect(ctx.res, `/app/materiais/ler/${encodeURIComponent(id)}`);
  });

  // ---------- Conquistas ----------
  route('GET', '/app/conquistas', async (ctx) => {
    if (!(await guard(ctx))) return;
    const s = await progress.summary(ctx.user.id);
    const toasts = await celebrate(ctx, s);
    const { list } = await progress.badges(ctx.user.id, s);
    const got = list.filter((b) => b.owned).length;
    const ladder = progress.RANKS.map(([min, name], i) => {
      const state = s.xp >= min ? (s.rank.level === i + 1 ? 'now' : 'past') : 'next';
      return `<li class="${state}"><span class="rk">${i + 1}</span><span>${h(name)}</span><span class="muted tiny">${min.toLocaleString('pt-BR')} XP</span></li>`;
    }).join('');
    page(ctx, {
      title: 'Conquistas',
      active: 'conquistas',
      header: topbar('Conquistas', { back: '/app/mais' }),
      body: `${toasts}
      <section class="card rank-card rise">
        <div class="rank-emblem"><span>${s.rank.level}</span></div>
        <div class="rank-info">
          <small>Sua patente</small><strong>${h(s.rank.name)}</strong>
          <div class="xpbar"><i data-pct="${s.rank.pct}"></i></div>
          <span class="tiny">${s.rank.next ? `<b data-count="${s.xp}">${s.xp}</b> XP · faltam ${s.rank.toNext.toLocaleString('pt-BR')} para ${h(s.rank.next.name)}` : `<b data-count="${s.xp}">${s.xp}</b> XP · patente máxima`}</span>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><h2>Como ganhar XP</h2></div>
        <div class="xp-rules">
          <span>${icon('check', 16)} Acerto: <b>+${progress.XP.hit}</b></span><span>${icon('questions', 16)} Erro (você tentou!): <b>+${progress.XP.miss}</b></span>
          <span>${icon('book', 16)} Material estudado: <b>+${progress.XP.material}</b></span><span>${icon('timer', 16)} Simulado: <b>+${progress.XP.mock}</b></span>
          <span>${icon('pen', 16)} Redação: <b>+${progress.XP.essay}</b></span><span>${icon('review', 16)} Flashcard: <b>+${progress.XP.card}</b></span>
          <span>${icon('run', 16)} Treino TAF: <b>+${progress.XP.taf}</b></span>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><h2>Medalhas</h2><span class="muted tiny">${got} de ${list.length}</span></div>
        <div class="badges">${list
          .map(
            (b, i) => `<div class="badge${b.owned ? ' on' : ''} rise" style="animation-delay:${i * 0.03}s" title="${h(b.desc)}">
              <span class="badge-ic">${icon(b.owned ? b.icon : 'lock', 24)}</span><strong>${h(b.title)}</strong><span>${h(b.desc)}</span></div>`
          )
          .join('')}</div>
      </section>
      <section class="card">
        <div class="card-head"><h2>Patentes</h2></div>
        <ol class="ladder">${ladder}</ol>
      </section>`,
    });
  });
};

module.exports.color = color;
