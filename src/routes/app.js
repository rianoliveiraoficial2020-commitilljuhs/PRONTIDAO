'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const { config, plans } = require('../config');
const { html, json, redirect } = require('../http');
const { appPage, topbar, h, icon, flash, csrfField, brDate } = require('../views/layout');
const { buildPlan, parseDay } = require('../services/plan');
const stats = require('../services/stats');
const ai = require('../services/ai');
const { guard, page, recordAnswer, subjectsAll, celebrate, newsNotice } = require('./common');
const progress = require('../services/progress');

const { LETTERS } = ai;
const DAY = stats.DAY;

// Frases originais para a "ordem do dia" (uma por dia, em rodízio).
const ORDERS = [
  'Missão dada é missão cumprida. Hoje a missão é a sua lista abaixo.',
  'Não precisa ser perfeito. Precisa ser feito, todos os dias.',
  'Cada questão errada hoje é uma questão certa no dia da prova.',
  'A farda começa no caderno. Abra o app e execute.',
  'Disciplina é fazer o plano mesmo quando a vontade não aparece.',
  'Quem revisa a lei seca não é pego de surpresa pela banca.',
  'Uma hora por dia vence oito horas na véspera.',
  'Seu concorrente está estudando agora. E você?',
  'Constância transforma Recruta em Comandante.',
  'O edital não muda com a sua motivação. A sua rotina, sim.',
  'Pequenas vitórias diárias constroem a aprovação.',
  'Foco no próximo passo: uma missão de cada vez.',
];

function daysToExam(user) {
  return Math.max(0, Math.ceil((parseDay(user.exam_date || config.examDate) - Date.now()) / DAY));
}

function firstName(user) {
  return String(user.name || '').split(' ')[0];
}

function weakList(user) {
  try {
    return JSON.parse(user.weak_subjects || '[]');
  } catch {
    return [];
  }
}

// ---------- Missão de hoje ----------
async function missionFor(user) {
  const plan = await buildPlan(user);
  const today = plan.dayPlan(Date.now());
  const ov = await stats.overview(user.id);
  const pending = await db.get('SELECT COUNT(*) AS n FROM error_notebook WHERE user_id = ? AND resolved = 0', [user.id]);
  const done = new Set((await db.all('SELECT item_key FROM mission_done WHERE user_id = ? AND day = ?', [user.id, stats.dayKey()])).map((r) => r.item_key));
  const items = [];
  const target = 10;
  items.push({ key: 'questoes', title: `Resolver ${target} questões`, sub: `${Math.min(ov.todayTotal, target)} de ${target} feitas hoje`, href: '/app/questoes', done: ov.todayTotal >= target, auto: true });
  if (Number(pending.n) > 0) items.push({ key: 'erros', title: `Refazer ${Math.min(5, Number(pending.n))} questões do caderno de erros`, sub: `${pending.n} pendentes no total`, href: '/app/questoes?filtro=erradas', done: done.has('erros') });
  const { dueCards } = require('./study');
  const cards = await dueCards(user.id);
  const nCards = cards.due.length + cards.fresh.length;
  if (nCards > 0) items.push({ key: 'revisar', title: `Revisar ${nCards} cartões de lei seca`, sub: `${cards.due.length} agendados + ${cards.fresh.length} novos`, href: '/app/revisar', done: done.has('revisar') });
  const nextMat = await db.get(
    "SELECT m.id, m.title FROM materials m LEFT JOIN material_reads r ON r.material_id = m.id AND r.user_id = ? WHERE m.status = 'published' AND r.material_id IS NULL ORDER BY m.sort LIMIT 1",
    [user.id]
  );
  const readToday = await db.get('SELECT COUNT(*) AS n FROM material_reads WHERE user_id = ? AND created_at >= ?', [user.id, stats.startOfDay()]);
  if (nextMat || Number(readToday.n) > 0)
    items.push({ key: 'material', title: 'Estudar 1 resumo', sub: Number(readToday.n) > 0 ? 'Feito hoje' : nextMat.title, href: nextMat ? `/app/materiais/ler/${encodeURIComponent(nextMat.id)}` : '/app/materiais', done: Number(readToday.n) > 0, auto: true });
  today.blocks.forEach((b, i) =>
    items.push({ key: `bloco${i}`, title: `${b.title} · ${b.minutes} min`, sub: b.sub, href: b.subject ? `/app/questoes?disciplina=${b.subject}` : '/app/questoes', done: done.has(`bloco${i}`) })
  );
  return { items, today, ov, plan, nCards, nextMat };
}

// ---------- Questões ----------
async function nextQuestion(user, { disciplina, filtro }) {
  const params = [user.id];
  let where = "q.status = 'published'";
  if (disciplina) {
    where += ' AND q.subject_id = ?';
    params.push(disciplina);
  }
  let sql;
  if (filtro === 'erradas') {
    sql = `SELECT q.* FROM questions q JOIN error_notebook e ON e.question_id = q.id AND e.user_id = ? AND e.resolved = 0 WHERE ${where} ORDER BY e.updated_at LIMIT 1`;
  } else if (filtro === 'favoritas') {
    sql = `SELECT q.* FROM questions q JOIN favorites f ON f.question_id = q.id AND f.user_id = ? WHERE ${where} ORDER BY f.created_at LIMIT 1`;
  } else {
    sql = `SELECT q.* FROM questions q WHERE ${where} AND q.id NOT IN (SELECT question_id FROM answers WHERE user_id = ? AND context = 'practice') ORDER BY q.created_at LIMIT 1`;
    params.push(params.shift());
  }
  return db.get(sql, params);
}

function questionView(ctx, q, subject, opts = {}) {
  const options = JSON.parse(q.options);
  const answered = opts.chosen !== undefined;
  const right = answered && opts.chosen === q.correct;
  const qsKeep = new URLSearchParams({ ...(ctx.query.disciplina ? { disciplina: ctx.query.disciplina } : {}), ...(ctx.query.filtro ? { filtro: ctx.query.filtro } : {}) }).toString();
  const optHtml = options
    .map((o, i) => {
      let cls = 'option';
      let tag = '';
      if (answered) {
        if (i === q.correct) {
          cls += ' right';
          tag = i === opts.chosen ? '<strong class="opt-tag ok">Sua resposta · correta</strong>' : '<strong class="opt-tag ok">Correta</strong>';
        } else if (i === opts.chosen) {
          cls += ' wrong';
          tag = '<strong class="opt-tag bad">Sua resposta</strong>';
        } else cls += ' dim';
      }
      return answered
        ? `<div class="${cls}"><span class="letter">${LETTERS[i]}</span><span>${h(o)} ${tag}</span></div>`
        : `<button class="${cls}" type="submit" name="chosen" value="${i}"><span class="letter">${LETTERS[i]}</span><span>${h(o)}</span></button>`;
    })
    .join('');
  const feedback = !answered
    ? ''
    : `${opts.toasts || ''}<section class="card feedback ${right ? 'ok' : 'bad shake'} reveal"${right && opts.combo >= 3 ? ' data-confetti="1"' : ''}>
        <div class="fb-top"><h2>${right ? 'Isso aí, você acertou!' : 'Não foi dessa vez'}</h2>
          <span class="xp-chip">+${right ? progress.XP.hit : progress.XP.miss} XP</span></div>
        ${right && opts.combo >= 2 ? `<p class="combo">${icon('flame', 18)} <b>${opts.combo}</b> acertos seguidos${opts.combo >= 5 ? ' · você está on fire!' : ''}</p>` : ''}
        <p>${h(q.explanation)}</p>
        ${
          right
            ? ''
            : `<div class="ai-box" data-ai-explain="${h(q.id)}" data-chosen="${opts.chosen}">
                <button type="button" class="btn btn-dark btn-sm" data-ai-btn>${icon('star', 18)} Explicar meu erro com IA</button>
                <div class="ai-text" hidden></div>
              </div>`
        }
        <p class="tiny muted">Origem: ${h(q.source)}. Achou um erro? <a href="mailto:?subject=Erro na questão ${h(q.id)}">Reportar</a></p>
      </section>`;
  return `
    <article class="q-card">
      <div class="q-meta"><span class="tag">${h(subject ? subject.name : '')}</span><span class="muted">${h(q.topic)}</span></div>
      <p class="q-statement">${h(q.statement)}</p>
      ${
        answered
          ? `<div class="options">${optHtml}</div>`
          : `<form method="post" action="/app/questoes/responder?${qsKeep}" class="options">${csrfField(ctx.csrf)}<input type="hidden" name="qid" value="${h(q.id)}">${optHtml}</form>`
      }
      ${feedback}
      <div class="q-actions">
        <form method="post" action="/app/favoritar?volta=${encodeURIComponent(ctx.url.pathname + ctx.url.search)}">${csrfField(ctx.csrf)}<input type="hidden" name="qid" value="${h(q.id)}">
          <button class="btn btn-ghost btn-sm${opts.fav ? ' active' : ''}" type="submit">${icon('bookmark', 18)} ${opts.fav ? 'Favorita' : 'Favoritar'}</button></form>
        ${answered ? `<a class="btn btn-primary" href="/app/questoes?${qsKeep}">Próxima questão ${icon('arrow', 18)}</a>` : ''}
      </div>
    </article>`;
}

function filterBar(ctx, subjects) {
  const cur = ctx.query.disciplina || '';
  const f = ctx.query.filtro || 'novas';
  const opt = subjects.map((s) => `<option value="${h(s.id)}"${s.id === cur ? ' selected' : ''}>${h(s.name)}</option>`).join('');
  const tab = (k, label) => `<a class="seg-item${f === k ? ' on' : ''}" href="?${new URLSearchParams({ ...(cur ? { disciplina: cur } : {}), filtro: k })}">${label}</a>`;
  return `<div class="filters">
    <div class="seg">${tab('novas', 'Não respondidas')}${tab('erradas', 'Erradas')}${tab('favoritas', 'Favoritas')}</div>
    <form method="get" class="inline-form"><input type="hidden" name="filtro" value="${h(f)}">
      <label class="sr" for="disc">Disciplina</label>
      <select id="disc" name="disciplina" data-autosubmit><option value="">Todas as disciplinas</option>${opt}</select>
      <noscript><button class="btn btn-sm">Filtrar</button></noscript>
    </form>
  </div>`;
}

module.exports = function (route) {
  // ---------- Onboarding ----------
  route('GET', '/app/boas-vindas', async (ctx) => {
    if (!(await guard(ctx, { allowNoOnboarding: true }))) return;
    const subjects = await subjectsAll();
    const weak = weakList(ctx.user);
    page(ctx, {
      title: 'Boas-vindas',
      active: 'perfil',
      header: topbar('Vamos montar seu plano'),
      body: `<form method="post" action="/app/boas-vindas" class="card form wide">
        ${csrfField(ctx.csrf)}
        <p>Responda rápido. Com isso, o plano até a prova fica do seu tamanho.</p>
        <label class="field"><span>Como quer ser chamado?</span><input name="name" value="${h(ctx.user.name)}" required maxlength="120"></label>
        <fieldset class="field"><legend>Quantas horas por dia você consegue estudar?</legend>
          <div class="chips">${[1, 2, 3, 4, 5].map((n) => `<label class="chip-radio"><input type="radio" name="hours" value="${n}"${Number(ctx.user.hours_per_day || 2) === n ? ' checked' : ''}><span>${n}h</span></label>`).join('')}</div></fieldset>
        <fieldset class="field"><legend>Quantos dias por semana?</legend>
          <div class="chips">${[5, 6, 7].map((n) => `<label class="chip-radio"><input type="radio" name="days" value="${n}"${Number(ctx.user.days_per_week || 6) === n ? ' checked' : ''}><span>${n} dias</span></label>`).join('')}</div></fieldset>
        <fieldset class="field"><legend>Como está sua preparação?</legend>
          <div class="chips">${[['iniciante', 'Começando agora'], ['intermediario', 'Já estudo há um tempo'], ['avancado', 'Já fiz outros concursos']].map(([v, l]) => `<label class="chip-radio"><input type="radio" name="level" value="${v}"${(ctx.user.level || 'iniciante') === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
        <fieldset class="field"><legend>Em quais disciplinas você sente mais dificuldade? (opcional)</legend>
          <div class="chips">${subjects.map((s) => `<label class="chip-check"><input type="checkbox" name="weak_${h(s.id)}" value="1"${weak.includes(s.id) ? ' checked' : ''}><span>${h(s.name)}</span></label>`).join('')}</div></fieldset>
        <label class="field"><span>Data da prova</span><input type="date" name="exam_date" value="${h(ctx.user.exam_date || config.examDate)}" required></label>
        <button class="btn btn-primary block" type="submit">Salvar e fazer o diagnóstico</button>
      </form>`,
    });
  });

  route('POST', '/app/boas-vindas', async (ctx) => {
    if (!(await guard(ctx, { allowNoOnboarding: true }))) return;
    const subjects = await subjectsAll();
    const weak = subjects.filter((s) => ctx.body[`weak_${s.id}`]).map((s) => s.id);
    const hours = Math.min(8, Math.max(1, Number(ctx.body.hours) || 2));
    const days = [5, 6, 7].includes(Number(ctx.body.days)) ? Number(ctx.body.days) : 6;
    const level = ['iniciante', 'intermediario', 'avancado'].includes(ctx.body.level) ? ctx.body.level : 'iniciante';
    const exam = /^\d{4}-\d{2}-\d{2}$/.test(ctx.body.exam_date || '') ? ctx.body.exam_date : config.examDate;
    const name = String(ctx.body.name || ctx.user.name).trim().slice(0, 120) || ctx.user.name;
    const first = !ctx.user.onboarded;
    await db.run('UPDATE users SET name = ?, hours_per_day = ?, days_per_week = ?, level = ?, weak_subjects = ?, exam_date = ?, onboarded = 1 WHERE id = ?', [
      name,
      hours,
      days,
      level,
      JSON.stringify(weak),
      exam,
      ctx.user.id,
    ]);
    redirect(ctx.res, first ? '/app/diagnostico' : '/app/perfil?ok=1');
  });

  // ---------- Início ----------
  route('GET', '/app', async (ctx) => {
    if (!(await guard(ctx))) return;
    const { items, ov, today, nCards, nextMat } = await missionFor(ctx.user);
    const diag = await db.get("SELECT id FROM diagnostics WHERE user_id = ? AND status = 'done' LIMIT 1", [ctx.user.id]);
    const sum = await progress.summary(ctx.user.id);
    const cel = await celebrate(ctx, sum);
    // Se já houver promoção de patente na tela, o aviso de novidade espera a próxima entrada.
    const toasts = cel + (cel.includes('class="promo"') ? '' : await newsNotice(ctx));
    const { list: badgeList } = await progress.badges(ctx.user.id, sum);
    const feedbackCard = await require('./feedback').homeCard(ctx.user);
    const recent = badgeList.filter((b) => b.owned).sort((x, y) => y.at - x.at).slice(0, 4);
    const doneCount = items.filter((i) => i.done).length;
    const allDone = doneCount === items.length && items.length > 0;
    const c = 188.5;
    const dash = items.length ? ((c * doneCount) / items.length).toFixed(1) : 0;
    const days = daysToExam(ctx.user);
    const ent = ctx.entitlement;
    const expiring = ent && ent.ends_at && Number(ent.ends_at) - Date.now() < 5 * DAY;
    const list = items
      .map(
        (it, i) => `<li class="task${it.done ? ' done' : ''} rise" style="animation-delay:${0.1 + i * 0.05}s">
          ${
            it.auto
              ? `<span class="tick" aria-hidden="true">${it.done ? icon('check', 16) : ''}</span>`
              : `<form method="post" action="/app/missao">${csrfField(ctx.csrf)}<input type="hidden" name="key" value="${h(it.key)}"><button class="tick" type="submit" aria-label="${it.done ? 'Desmarcar' : 'Marcar como feita'}: ${h(it.title)}">${it.done ? icon('check', 16) : ''}</button></form>`
          }
          <a href="${h(it.href)}" class="task-body"><span class="task-title">${h(it.title)}</span><span class="task-sub">${h(it.sub)}</span></a>
        </li>`
      )
      .join('');
    const quick = [
      [nextMat ? `/app/materiais/ler/${encodeURIComponent(nextMat.id)}` : '/app/materiais', 'book', 'Estudar', nextMat ? 'Próximo resumo' : 'Materiais', 'q-blue'],
      ['/app/questoes', 'target', 'Questões', `${ov.todayTotal} hoje`, 'q-gold'],
      ['/app/revisar', 'review', 'Revisar', nCards ? `${nCards} cartões` : 'Em dia', 'q-green'],
      ['/app/simulados', 'timer', 'Simulado', 'Treine o tempo', 'q-red'],
    ];
    page(ctx, {
      title: 'Início',
      active: 'inicio',
      header: `<header class="hero-app hero-home"><span class="radar" aria-hidden="true"><i></i></span>
        <div class="hero-row"><img src="/static/logo.png" alt="Operação Aprovação" width="120" height="45" class="hero-logo">
          <span class="countdown"><b data-count="${days}">${days}</b><small>${days === 1 ? 'dia' : 'dias'} até a prova</small></span></div>
        <span class="briefing">${icon('target', 14)} BRIEFING · ${h(stats.dayKey().split('-').reverse().join('/'))}</span>
        <h1>Olá, ${h(firstName(ctx.user))}</h1>
        <p class="order">${h(ORDERS[Math.floor(Date.now() / DAY) % ORDERS.length])}</p>
        <a class="rank-chip" href="/app/conquistas">
          <span class="rank-badge">${sum.rank.level}</span>
          <span class="rank-text"><strong>${h(sum.rank.name)}</strong><span><b data-count="${sum.xp}">${sum.xp}</b> XP${sum.rank.next ? ` · ${sum.rank.toNext} para ${h(sum.rank.next.name)}` : ''}</span>
            <span class="xpbar"><i data-pct="${sum.rank.pct}"></i></span></span>
          ${ov.streak ? `<span class="streak">${icon('flame', 16)} ${ov.streak}</span>` : ''}
        </a>
      </header>`,
      body: `${toasts}
      ${expiring ? flash(`Seu acesso termina em ${brDate(stats.dayKey(Number(ent.ends_at)))}. Renove em Planos para não perder o ritmo.`, 'info') : ''}
      ${!diag ? `<a class="card cta-card rise" href="/app/diagnostico"><strong>Faça seu diagnóstico</strong><span>30 questões para descobrir seus pontos fracos e ajustar o plano.</span>${icon('arrow')}</a>` : ''}
      ${feedbackCard}
      <div class="quick">${quick.map(([href, ic, t, sub, cls], i) => `<a class="quick-tile ${cls} rise" style="animation-delay:${i * 0.05}s" href="${href}"><span class="qi">${icon(ic, 24)}</span><strong>${t}</strong><span>${h(sub)}</span></a>`).join('')}</div>
      <section class="card stats-card rise">
        <svg width="76" height="76" viewBox="0 0 76 76" role="img" aria-label="${doneCount} de ${items.length} missões concluídas">
          <circle cx="38" cy="38" r="30" fill="none" stroke="#E6EAF2" stroke-width="9"/>
          <circle class="ring" cx="38" cy="38" r="30" fill="none" stroke="${allDone ? '#E8C766' : '#1E8E5A'}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${dash} ${c}" transform="rotate(-90 38 38)"/>
          <text x="38" y="44" text-anchor="middle" class="ring-text">${doneCount}/${items.length}</text>
        </svg>
        <div class="kpis">
          <div><strong data-count="${ov.todayTotal}">${ov.todayTotal}</strong><span>questões hoje</span></div>
          <div><strong${ov.acc === null ? '' : ` data-count="${ov.acc}" data-suffix="%"`}>${ov.acc === null ? '–' : ov.acc + '%'}</strong><span>acerto geral</span></div>
          <div><strong data-count="${sum.bestCombo}">${sum.bestCombo}</strong><span>melhor sequência</span></div>
        </div>
      </section>
      <section class="card rise" style="animation-delay:.06s">
        <div class="card-head"><h2>Minha missão de hoje</h2><span class="muted tiny">${today.rest ? 'dia de descanso no plano' : today.phase ? `fase ${h(today.phase.name)}` : ''}</span></div>
        <ul class="tasks">${list}</ul>
        ${allDone ? `<div class="success-banner pop" data-confetti="1">${icon('trophy', 18)} Missão cumprida! Amanhã tem mais.</div>` : ''}
      </section>
      <section class="card rise" style="animation-delay:.1s">
        <div class="card-head"><h2>Medalhas</h2><a class="tiny" href="/app/conquistas">Ver todas</a></div>
        ${
          recent.length
            ? `<div class="badge-strip">${recent.map((b) => `<span class="mini-badge" title="${h(b.desc)}">${icon(b.icon, 20)}<small>${h(b.title)}</small></span>`).join('')}</div>`
            : `<p class="muted">Responda sua primeira questão para ganhar a primeira medalha.</p>`
        }
      </section>`,
    });
  });

  route('POST', '/app/missao', async (ctx) => {
    if (!(await guard(ctx))) return;
    const key = String(ctx.body.key || '').slice(0, 60);
    const day = stats.dayKey();
    const r = await db.run('DELETE FROM mission_done WHERE user_id = ? AND day = ? AND item_key = ?', [ctx.user.id, day, key]);
    if (!r.changes) await db.insertIgnore('mission_done', { user_id: ctx.user.id, day, item_key: key });
    redirect(ctx.res, '/app');
  });

  // ---------- Questões ----------
  route('GET', '/app/questoes', async (ctx) => {
    if (!(await guard(ctx))) return;
    const subjects = await subjectsAll();
    const q = await nextQuestion(ctx.user, { disciplina: ctx.query.disciplina, filtro: ctx.query.filtro });
    let body;
    if (!q) {
      const msg =
        ctx.query.filtro === 'erradas'
          ? 'Nenhum erro pendente aqui. Muito bem!'
          : ctx.query.filtro === 'favoritas'
            ? 'Você ainda não favoritou questões.'
            : 'Você já respondeu todas as questões disponíveis com esse filtro. Novas questões entram toda semana.';
      body = `<div class="card empty">${h(msg)}<a class="btn btn-ghost" href="/app/questoes?filtro=erradas">Refazer erradas</a></div>`;
    } else {
      const subject = subjects.find((s) => s.id === q.subject_id);
      const fav = await db.get('SELECT 1 AS x FROM favorites WHERE user_id = ? AND question_id = ?', [ctx.user.id, q.id]);
      body = questionView(ctx, q, subject, { fav: Boolean(fav) });
    }
    page(ctx, { title: 'Questões', active: 'questoes', header: topbar('Questões'), body: filterBar(ctx, subjects) + body });
  });

  route('GET', '/app/questoes/q/:id', async (ctx) => {
    if (!(await guard(ctx))) return;
    const q = await db.get("SELECT * FROM questions WHERE id = ? AND status = 'published'", [ctx.params.id]);
    if (!q) return redirect(ctx.res, '/app/questoes');
    const subject = await db.get('SELECT * FROM subjects WHERE id = ?', [q.subject_id]);
    const fav = await db.get('SELECT 1 AS x FROM favorites WHERE user_id = ? AND question_id = ?', [ctx.user.id, q.id]);
    page(ctx, { title: 'Questão', active: 'questoes', header: topbar('Refazer questão', { back: '/app/caderno' }), body: questionView(ctx, q, subject, { fav: Boolean(fav) }) });
  });

  route('POST', '/app/questoes/responder', async (ctx) => {
    if (!(await guard(ctx))) return;
    const q = await db.get("SELECT * FROM questions WHERE id = ? AND status = 'published'", [ctx.body.qid]);
    const chosen = Number(ctx.body.chosen);
    if (!q || !(chosen >= 0 && chosen <= 4)) return redirect(ctx.res, '/app/questoes');
    await recordAnswer(ctx.user, q, chosen, 'practice');
    const combo = (await progress.bestCombo(ctx.user.id)).current;
    const toasts = await celebrate(ctx);
    const subject = await db.get('SELECT * FROM subjects WHERE id = ?', [q.subject_id]);
    const fav = await db.get('SELECT 1 AS x FROM favorites WHERE user_id = ? AND question_id = ?', [ctx.user.id, q.id]);
    const subjects = await subjectsAll();
    page(ctx, { title: 'Questões', active: 'questoes', header: topbar('Questões'), body: filterBar(ctx, subjects) + questionView(ctx, q, subject, { chosen, fav: Boolean(fav), combo, toasts }) });
  });

  route('POST', '/app/favoritar', async (ctx) => {
    if (!(await guard(ctx))) return;
    const qid = String(ctx.body.qid || '');
    const r = await db.run('DELETE FROM favorites WHERE user_id = ? AND question_id = ?', [ctx.user.id, qid]);
    if (!r.changes) await db.insertIgnore('favorites', { user_id: ctx.user.id, question_id: qid, created_at: Date.now() });
    const back = String(ctx.query.volta || '/app/questoes');
    redirect(ctx.res, back.startsWith('/app/') ? back.replace('/app/questoes/responder', '/app/questoes/q/' + encodeURIComponent(qid)) : '/app/questoes');
  });

  route('POST', '/api/explicar', async (ctx) => {
    if (!ctx.user || !(await auth.activeEntitlement(ctx.user.id) || ctx.user.isAdmin)) return json(ctx.res, { error: 'Acesso necessário' }, 401);
    const q = await db.get("SELECT * FROM questions WHERE id = ? AND status = 'published'", [ctx.body.id]);
    const chosen = Number(ctx.body.chosen);
    if (!q || !(chosen >= 0 && chosen <= 4) || chosen === q.correct) return json(ctx.res, { error: 'Pedido inválido' }, 400);
    const r = await ai.explainError(ctx.user.id, q, chosen);
    json(ctx.res, r, r.error ? 200 : 200);
  });

  // ---------- Caderno de erros ----------
  route('GET', '/app/caderno', async (ctx) => {
    if (!(await guard(ctx))) return;
    const rows = await db.all(
      `SELECT q.id, q.topic, q.statement, s.name AS subject, s.id AS sid, e.updated_at
         FROM error_notebook e JOIN questions q ON q.id = e.question_id JOIN subjects s ON s.id = q.subject_id
        WHERE e.user_id = ? AND e.resolved = 0 ORDER BY s.sort, e.updated_at DESC`,
      [ctx.user.id]
    );
    const groups = {};
    for (const r of rows) (groups[r.subject] = groups[r.subject] || { sid: r.sid, list: [] }).list.push(r);
    const body = rows.length
      ? Object.entries(groups)
          .map(
            ([name, g]) => `<section class="card">
              <div class="card-head"><h2>${h(name)}</h2><span class="tag red">${g.list.length} ${g.list.length === 1 ? 'erro' : 'erros'}</span></div>
              <ul class="err-list">${g.list
                .map((r) => `<li><a href="/app/questoes/q/${h(r.id)}"><strong>${h(r.topic)}</strong><span>${h(r.statement.slice(0, 110))}${r.statement.length > 110 ? '…' : ''}</span></a></li>`)
                .join('')}</ul>
              <a class="btn btn-ghost btn-sm" href="/app/questoes?filtro=erradas&disciplina=${h(g.sid)}">Refazer em sequência</a>
            </section>`
          )
          .join('')
      : `<div class="card empty">Seu caderno de erros está vazio. Toda questão que você errar aparece aqui automaticamente.<a class="btn btn-primary" href="/app/questoes">Resolver questões</a></div>`;
    page(ctx, {
      title: 'Caderno de erros',
      active: 'caderno',
      header: topbar('Caderno de erros'),
      body: `<p class="muted">Acertou ao refazer? A questão sai daqui sozinha.</p>${body}`,
    });
  });

  // ---------- Diagnóstico ----------
  route('GET', '/app/diagnostico', async (ctx) => {
    if (!(await guard(ctx))) return;
    const diag = await db.get("SELECT * FROM diagnostics WHERE user_id = ? AND status = 'running' ORDER BY created_at DESC LIMIT 1", [ctx.user.id]);
    if (!diag) {
      const last = await db.get("SELECT * FROM diagnostics WHERE user_id = ? AND status = 'done' ORDER BY finished_at DESC LIMIT 1", [ctx.user.id]);
      return page(ctx, {
        title: 'Diagnóstico',
        active: 'diagnostico',
        header: topbar('Teste de diagnóstico'),
        body: `<section class="card">
          <h2>Descubra onde você está</h2>
          <p>São até 30 questões de todas as disciplinas, cerca de 25 minutos. Depois de cada resposta, diga quão seguro você está. Um acerto no chute não conta como assunto dominado.</p>
          <p class="muted">O gabarito aparece só no final, para não influenciar o teste.</p>
          ${last ? `<p><a href="/app/diagnostico/resultado">Ver o resultado do último diagnóstico</a></p>` : ''}
          <form method="post" action="/app/diagnostico/iniciar">${csrfField(ctx.csrf)}<button class="btn btn-primary block">${last ? 'Refazer diagnóstico' : 'Começar diagnóstico'}</button></form>
        </section>`,
      });
    }
    const ids = JSON.parse(diag.question_ids);
    const answered = await db.all("SELECT question_id FROM answers WHERE user_id = ? AND context = 'diagnostic' AND created_at >= ?", [ctx.user.id, diag.created_at]);
    const done = new Set(answered.map((a) => a.question_id));
    const nextId = ids.find((id) => !done.has(id));
    if (!nextId) {
      await db.run("UPDATE diagnostics SET status = 'done', finished_at = ? WHERE id = ?", [Date.now(), diag.id]);
      return redirect(ctx.res, '/app/diagnostico/resultado');
    }
    const q = await db.get('SELECT * FROM questions WHERE id = ?', [nextId]);
    const subject = await db.get('SELECT * FROM subjects WHERE id = ?', [q.subject_id]);
    const n = ids.indexOf(nextId) + 1;
    const opts = JSON.parse(q.options);
    page(ctx, {
      title: 'Diagnóstico',
      active: 'diagnostico',
      header: `<header class="topbar"><h1>Teste de diagnóstico</h1><span class="muted">${n} de ${ids.length}</span></header><div class="progress"><span style="width:${Math.round(((n - 1) / ids.length) * 100)}%"></span></div>`,
      body: `<form method="post" action="/app/diagnostico/responder" class="q-card diag-form" data-diag>
        ${csrfField(ctx.csrf)}<input type="hidden" name="qid" value="${h(q.id)}">
        <div class="q-meta"><span class="tag">${h(subject.name)}</span></div>
        <p class="q-statement">${h(q.statement)}</p>
        <fieldset class="options"><legend class="sr">Alternativas</legend>
          ${opts.map((o, i) => `<label class="option radio"><input type="radio" name="chosen" value="${i}" required><span class="letter">${LETTERS[i]}</span><span>${h(o)}</span></label>`).join('')}
        </fieldset>
        <fieldset class="confidence"><legend>Quão seguro você está?</legend>
          <div class="chips three">
            <label class="chip-radio"><input type="radio" name="confidence" value="0" required><span>Chutei</span></label>
            <label class="chip-radio"><input type="radio" name="confidence" value="1"><span>Em dúvida</span></label>
            <label class="chip-radio"><input type="radio" name="confidence" value="2"><span>Tenho certeza</span></label>
          </div>
        </fieldset>
        <div class="row-actions">
          <button class="btn btn-ghost" type="submit" name="skip" value="1" formnovalidate>Não sei</button>
          <button class="btn btn-primary grow" type="submit">Confirmar e seguir ${icon('arrow', 18)}</button>
        </div>
      </form>`,
    });
  });

  route('POST', '/app/diagnostico/iniciar', async (ctx) => {
    if (!(await guard(ctx))) return;
    await db.run("UPDATE diagnostics SET status = 'cancelled' WHERE user_id = ? AND status = 'running'", [ctx.user.id]);
    const rows = await db.all("SELECT q.id, q.subject_id FROM questions q JOIN subjects s ON s.id = q.subject_id WHERE q.status = 'published' ORDER BY s.sort, q.created_at");
    const by = {};
    for (const r of rows) (by[r.subject_id] = by[r.subject_id] || []).push(r.id);
    const ids = [];
    const lists = Object.values(by).map((l) => l.sort(() => Math.random() - 0.5));
    for (let i = 0; ids.length < 30 && lists.some((l) => l[i]); i++) for (const l of lists) if (l[i] && ids.length < 30) ids.push(l[i]);
    await db.insert('diagnostics', { id: crypto.randomUUID(), user_id: ctx.user.id, status: 'running', question_ids: JSON.stringify(ids), created_at: Date.now(), finished_at: null });
    redirect(ctx.res, '/app/diagnostico');
  });

  route('POST', '/app/diagnostico/responder', async (ctx) => {
    if (!(await guard(ctx))) return;
    const diag = await db.get("SELECT * FROM diagnostics WHERE user_id = ? AND status = 'running' ORDER BY created_at DESC LIMIT 1", [ctx.user.id]);
    const q = await db.get('SELECT * FROM questions WHERE id = ?', [ctx.body.qid]);
    if (!diag || !q || !JSON.parse(diag.question_ids).includes(q.id)) return redirect(ctx.res, '/app/diagnostico');
    const already = await db.get("SELECT id FROM answers WHERE user_id = ? AND question_id = ? AND context = 'diagnostic' AND created_at >= ?", [ctx.user.id, q.id, diag.created_at]);
    if (!already) {
      if (ctx.body.skip) {
        await db.insert('answers', { id: crypto.randomUUID(), user_id: ctx.user.id, question_id: q.id, chosen: -1, correct: 0, confidence: 0, context: 'diagnostic', created_at: Date.now() });
      } else {
        const chosen = Number(ctx.body.chosen);
        const conf = Number(ctx.body.confidence);
        if (chosen >= 0 && chosen <= 4) await recordAnswer(ctx.user, q, chosen, 'diagnostic', [0, 1, 2].includes(conf) ? conf : 1);
      }
    }
    redirect(ctx.res, '/app/diagnostico');
  });

  route('GET', '/app/diagnostico/resultado', async (ctx) => {
    if (!(await guard(ctx))) return;
    const diag = await db.get("SELECT * FROM diagnostics WHERE user_id = ? AND status = 'done' ORDER BY finished_at DESC LIMIT 1", [ctx.user.id]);
    if (!diag) return redirect(ctx.res, '/app/diagnostico');
    const ans = await db.all(
      `SELECT a.*, q.subject_id, q.topic, q.statement, q.options, q.correct AS gab, q.explanation, s.name AS subject, s.sort
         FROM answers a JOIN questions q ON q.id = a.question_id JOIN subjects s ON s.id = q.subject_id
        WHERE a.user_id = ? AND a.context = 'diagnostic' AND a.created_at >= ? AND a.created_at <= ?
        ORDER BY s.sort`,
      [ctx.user.id, diag.created_at, diag.finished_at]
    );
    const total = ans.length;
    const hits = ans.filter((a) => a.correct).length;
    const guesses = ans.filter((a) => a.correct && Number(a.confidence) === 0).length;
    const subj = {};
    for (const a of ans) {
      const s = (subj[a.subject_id] = subj[a.subject_id] || { name: a.subject, total: 0, real: 0, over: 0 });
      s.total += 1;
      if (a.correct && Number(a.confidence) > 0) s.real += 1;
      if (!a.correct && Number(a.confidence) === 2) s.over += 1;
    }
    const tiles = Object.values(subj).map((s) => {
      const pct = Math.round((s.real / s.total) * 100);
      const lvl = pct >= 70 ? ['FORTE', 'ok'] : pct >= 45 ? ['MÉDIO', 'mid'] : ['ATENÇÃO', 'warn'];
      return { ...s, pct, lvl };
    });
    const weakest = tiles.filter((t) => t.lvl[1] === 'warn').map((t) => t.name);
    const over = tiles.filter((t) => t.over > 0);
    const level = hits / Math.max(1, total) >= 0.7 ? 'avançado' : hits / Math.max(1, total) >= 0.45 ? 'intermediário' : 'inicial';
    const c = 251.3;
    page(ctx, {
      title: 'Resultado do diagnóstico',
      active: 'diagnostico',
      header: `<header class="hero-app result-hero">
        <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label="${hits} acertos de ${total}" class="pop">
          <circle cx="48" cy="48" r="40" fill="none" stroke="#2E3D5E" stroke-width="10"/>
          <circle class="ring" cx="48" cy="48" r="40" fill="none" stroke="#E8C766" stroke-width="10" stroke-linecap="round" stroke-dasharray="${((c * hits) / Math.max(1, total)).toFixed(1)} ${c}" transform="rotate(-90 48 48)"/>
          <text x="48" y="52" text-anchor="middle" class="ring-big">${hits}</text><text x="48" y="68" text-anchor="middle" class="ring-small">de ${total}</text>
        </svg>
        <div><span class="eyebrow">SEU DIAGNÓSTICO</span><h1>Nível ${level}</h1><p>${guesses ? `${guesses} ${guesses === 1 ? 'acerto foi chute' : 'acertos foram chutes'}: a IA conta ${hits - guesses} como dominados.` : 'Nenhum acerto no chute.'}</p></div>
      </header>`,
      body: `
        <section class="card rise"><h2>Seu mapa por disciplina</h2>
          <div class="tiles">${tiles
            .map((t) => `<div class="tile ${t.lvl[1]}"><span class="tile-lvl">${t.lvl[0]}</span><strong>${h(t.name)}</strong><span class="bar"><span style="width:${t.pct}%"></span></span><span class="tiny">${t.real} de ${t.total} com segurança</span></div>`)
            .join('')}</div></section>
        <section class="card rise" style="animation-delay:.06s"><div class="card-head"><h2>O que percebemos</h2></div>
          <ul class="insights">
            ${weakest.length ? `<li><span class="dot warn"></span><span><strong>Prioridade:</strong> ${h(weakest.join(', '))}. Essas disciplinas ganham mais tempo no seu plano.</span></li>` : ''}
            ${over.length ? `<li><span class="dot bad"></span><span><strong>Excesso de confiança:</strong> você marcou "tenho certeza" e errou em ${h(over.map((o) => o.name).join(', '))}. Vale revisar com calma.</span></li>` : ''}
            ${guesses ? `<li><span class="dot mid"></span><span><strong>Chutes certos:</strong> ${guesses} acertos vieram no chute. Eles voltam nas revisões até virarem domínio.</span></li>` : ''}
            ${!weakest.length && !over.length && !guesses ? '<li><span class="dot ok"></span><span>Ótima base. O plano vai priorizar volume de questões e revisão.</span></li>' : ''}
          </ul></section>
        <section class="card dark rise" style="animation-delay:.12s"><h2>O que fazer agora</h2><p>Seu plano até a prova já foi ajustado com este resultado. As disciplinas em atenção recebem mais blocos de estudo.</p>
          <a class="btn btn-gold block" href="/app/plano">Ver meu plano ${icon('arrow', 18)}</a></section>
        <details class="card"><summary><strong>Ver gabarito comentado</strong></summary>
          ${ans
            .map((a) => {
              const o = JSON.parse(a.options);
              return `<div class="gab-item"><p class="tiny muted">${h(a.subject)} · ${h(a.topic)}</p><p>${h(a.statement)}</p>
              <p class="${a.correct ? 'ok-text' : 'bad-text'}">${a.chosen < 0 ? 'Você marcou "não sei".' : `Você marcou ${LETTERS[a.chosen]}.`} Gabarito: ${LETTERS[a.gab]}) ${h(o[a.gab])}</p>
              <p class="tiny">${h(a.explanation)}</p></div>`;
            })
            .join('')}
        </details>`,
    });
  });

  // ---------- Plano ----------
  route('GET', '/app/plano', async (ctx) => {
    if (!(await guard(ctx))) return;
    const plan = await buildPlan(ctx.user);
    const todayKey = stats.dayKey();
    const sel = /^\d{4}-\d{2}-\d{2}$/.test(ctx.query.dia || '') ? ctx.query.dia : todayKey;
    const selTs = parseDay(sel);
    const days = daysToExam(ctx.user);
    // semana de segunda a domingo contendo o dia selecionado
    const wd = (new Date(selTs - 3 * 3600000).getUTCDay() + 6) % 7;
    const monday = selTs - wd * DAY;
    const names = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
    const week = names
      .map((n, i) => {
        const ts = monday + i * DAY;
        const key = stats.dayKey(ts);
        const dp = plan.dayPlan(ts);
        return `<a href="?dia=${key}" class="day${key === sel ? ' on' : ''}${key === todayKey ? ' today' : ''}" aria-label="${n} ${key.slice(8)}"><span>${n}</span><strong>${key.slice(8)}</strong><i class="${dp.rest ? 'rest' : ''}"></i></a>`;
      })
      .join('');
    const dp = plan.dayPlan(selTs);
    const blocks = dp.rest
      ? '<div class="rest-day">Dia de descanso. Descansar também faz parte do plano.</div>'
      : dp.blocks
          .map((b) => `<a class="pblock" href="${b.subject ? `/app/questoes?disciplina=${h(b.subject)}` : '/app/questoes'}"><span class="block-bar"></span><span class="block-body"><strong>${h(b.title)}</strong><span>${h(b.sub)} · ${b.minutes} min</span></span>${icon('arrow', 18)}</a>`)
          .join('');
    const cur = plan.phases.findIndex((p) => selTs <= p.to + DAY);
    const phases = plan.phases
      .map((p, i) => `<div class="phase${i === cur ? ' on' : ''}"><span class="tiny">FASE ${i + 1}</span><strong>${h(p.name)}</strong><span class="tiny">${brDate(p.fromKey).slice(0, 5)} a ${brDate(p.toKey).slice(0, 5)}</span></div>`)
      .join('');
    const prio = plan.weights
      .slice()
      .sort((a, b) => b.w - a.w)
      .slice(0, 4)
      .map((s) => `<li><span>${h(s.name)}</span><span class="muted">${s.acc === null ? 'sem dados ainda' : `${s.acc}% de acerto`}</span></li>`)
      .join('');
    page(ctx, {
      title: 'Meu plano',
      active: 'plano',
      header: `<header class="hero-app plan-hero"><div class="count"><strong>${days}</strong><span>dias</span></div><div><h1>Seu plano até ${brDate(ctx.user.exam_date || config.examDate)}</h1><p>${ctx.user.hours_per_day || 2}h por dia, ${ctx.user.days_per_week || 6} dias por semana. <a href="/app/perfil" class="link-light">Ajustar</a></p></div></header>`,
      body: `
        <section class="card rise"><h2>As 3 fases até a prova</h2><div class="phases">${phases}</div>
          <p class="muted">${h(plan.phases[Math.max(0, cur)].text)}</p></section>
        <section class="card rise" style="animation-delay:.06s"><div class="card-head"><h2>Semana</h2>
          <span class="week-nav"><a href="?dia=${stats.dayKey(monday - 7 * DAY)}" aria-label="Semana anterior">‹</a><a href="?dia=${stats.dayKey(monday + 7 * DAY)}" aria-label="Próxima semana">›</a></span></div>
          <div class="week">${week}</div><div class="blocks">${blocks}</div></section>
        <section class="card rise" style="animation-delay:.12s"><h2>Prioridades agora</h2><p class="muted tiny">Calculadas pelo peso no edital e pelo seu desempenho. Mudam conforme você resolve questões.</p><ul class="prio">${prio}</ul></section>`,
    });
  });

  // ---------- Desempenho ----------
  route('GET', '/app/desempenho', async (ctx) => {
    if (!(await guard(ctx))) return;
    const ov = await stats.overview(ctx.user.id);
    const per = await stats.subjectStats(ctx.user.id);
    const subjects = await subjectsAll();
    const weeks = await stats.weekly(ctx.user.id, 8);
    const rows = subjects
      .filter((s) => per[s.id])
      .map((s) => ({ name: s.name, id: s.id, total: per[s.id].total, acc: Math.round((per[s.id].hits / per[s.id].total) * 100) }))
      .sort((a, b) => b.acc - a.acc);
    const bars = rows.length
      ? rows
          .map(
            (r, i) => `<a class="sbar" href="/app/questoes?disciplina=${h(r.id)}"><span class="sbar-top"><span>${h(r.name)}</span><strong>${r.acc}%</strong></span><span class="bar"><span class="${r.acc >= 65 ? 'ok' : r.acc >= 55 ? 'mid' : 'warn'}" style="width:${r.acc}%;animation-delay:${i * 0.06}s"></span></span><span class="tiny muted">${r.total} questões</span></a>`
          )
          .join('')
      : '<p class="muted">Resolva algumas questões para ver seu desempenho por disciplina.</p>';
    const pts = weeks.map((w, i) => ({ x: 12 + i * 43, y: w.acc === null ? null : 100 - w.acc * 0.9, w }));
    const valid = pts.filter((p) => p.y !== null);
    const path = valid.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y.toFixed(1)}`).join(' ');
    const chart = valid.length
      ? `<svg viewBox="0 0 326 128" width="100%" role="img" aria-label="Acerto por semana nas últimas 8 semanas">
          <line x1="0" x2="326" y1="10" y2="10" class="grid"/><line x1="0" x2="326" y1="55" y2="55" class="grid"/><line x1="0" x2="326" y1="100" y2="100" class="grid"/>
          <text x="326" y="8" text-anchor="end" class="axis">100%</text><text x="326" y="53" text-anchor="end" class="axis">50%</text>
          ${valid.length > 1 ? `<path class="line" d="${path}" fill="none" stroke="#1E8E5A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
          ${valid.map((p) => `<circle cx="${p.x}" cy="${p.y.toFixed(1)}" r="4" fill="#fff" stroke="#1E8E5A" stroke-width="2.5"><title>${p.w.label}: ${p.w.acc}% (${p.w.total} questões)</title></circle>`).join('')}
          ${pts.map((p) => `<text x="${p.x}" y="122" text-anchor="middle" class="axis">${p.w.label}</text>`).join('')}
        </svg>`
      : '<p class="muted">O gráfico aparece depois da sua primeira semana de questões.</p>';
    page(ctx, {
      title: 'Desempenho',
      active: 'desempenho',
      header: `<header class="hero-app"><h1>Meu desempenho</h1><div class="kpi-dark">
        <div><strong class="gold">${ov.acc === null ? '–' : ov.acc + '%'}</strong><span>acerto geral</span></div>
        <div><strong>${ov.total}</strong><span>questões</span></div>
        <div><strong>${ov.streak}</strong><span>dias seguidos</span></div></div></header>`,
      body: `<section class="card rise"><h2>Evolução por semana</h2>${chart}</section>
        <section class="card rise" style="animation-delay:.06s"><h2>Acerto por disciplina</h2><p class="muted tiny">Toque numa disciplina para treinar.</p>${bars}</section>`,
    });
  });

  // ---------- Perfil ----------
  route('GET', '/app/perfil', async (ctx) => {
    if (!(await guard(ctx, { allowNoOnboarding: true }))) return;
    const ent = ctx.entitlement;
    const planInfo = ent
      ? `${h(plans[ent.plan] ? plans[ent.plan].name : ent.plan)} · ${ent.ends_at ? `até ${brDate(stats.dayKey(Number(ent.ends_at)))}` : 'sem prazo'}`
      : ctx.user.isAdmin
        ? 'Administrador'
        : 'Sem plano ativo';
    page(ctx, {
      title: 'Meu perfil',
      active: 'perfil',
      header: topbar('Meu perfil'),
      body: `${ctx.query.ok ? flash('Dados salvos. O plano foi recalculado.', 'success') : ''}${ctx.query.senha ? flash(ctx.query.senha === 'ok' ? 'Senha alterada.' : 'Senha atual incorreta ou nova senha curta.', ctx.query.senha === 'ok' ? 'success' : 'error') : ''}
        <section class="card"><h2>${h(ctx.user.name)}</h2><p class="muted">${h(ctx.user.email)}</p><p><strong>Plano:</strong> ${planInfo}</p>
          ${ent && ent.ends_at ? '<a class="btn btn-ghost btn-sm" href="/planos">Renovar ou mudar para vitalício</a>' : ''}</section>
        <section class="card"><h2>Rotina e prova</h2><p class="muted">Mudou sua disponibilidade? Atualize e o plano se ajusta.</p><a class="btn btn-primary" href="/app/boas-vindas">Editar rotina, dificuldades e data da prova</a></section>
        <section class="card"><h2>Trocar senha</h2>
          <form method="post" action="/app/senha" class="form">${csrfField(ctx.csrf)}
            <label class="field"><span>Senha atual</span><input type="password" name="current" required autocomplete="current-password"></label>
            <label class="field"><span>Nova senha (mínimo 8 caracteres)</span><input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
            <button class="btn btn-ghost" type="submit">Salvar nova senha</button></form></section>
        <form method="post" action="/sair" class="center">${csrfField(ctx.csrf)}<button class="btn btn-ghost" type="submit">Sair da conta</button></form>`,
    });
  });

  route('POST', '/app/senha', async (ctx) => {
    if (!ctx.user) return redirect(ctx.res, '/entrar');
    const okCur = auth.verifyPassword(String(ctx.body.current || ''), ctx.user.password_hash);
    const pw = String(ctx.body.password || '');
    if (!okCur || pw.length < 8) return redirect(ctx.res, '/app/perfil?senha=erro');
    await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [auth.hashPassword(pw), ctx.user.id]);
    redirect(ctx.res, '/app/perfil?senha=ok');
  });
};
