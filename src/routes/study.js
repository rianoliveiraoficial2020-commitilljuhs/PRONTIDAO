'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const { json, redirect } = require('../http');
const { topbar, h, icon, flash, csrfField, brDate } = require('../views/layout');
const { guard, page, recordAnswer, subjectsAll } = require('./common');
const stats = require('../services/stats');
const { LETTERS } = require('../services/ai');

const MIN_PER_Q = 3;
const STEPS = [1, 3, 7, 15, 30, 60]; // dias da revisão espaçada

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fmtMin(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`;
}

async function finishMock(user, mock, submitted) {
  const ids = JSON.parse(mock.question_ids);
  const saved = JSON.parse(mock.answers || '{}');
  const answers = { ...saved, ...submitted };
  const qs = await db.all(`SELECT * FROM questions WHERE id IN (${ids.map(() => '?').join(',')})`, ids);
  let score = 0;
  for (const q of qs) {
    const c = answers[q.id];
    if (c === undefined || c === null || c === '') continue;
    const chosen = Number(c);
    if (!(chosen >= 0 && chosen <= 4)) continue;
    score += await recordAnswer(user, q, chosen, 'simulado');
  }
  await db.run('UPDATE mock_exams SET answers = ?, finished_at = ?, score = ? WHERE id = ? AND finished_at IS NULL', [JSON.stringify(answers), Date.now(), score, mock.id]);
}

// ---------- Revisão espaçada ----------
async function dueCards(userId, limitNew = 15) {
  const now = Date.now();
  const due = await db.all(
    `SELECT f.*, r.step, r.reps FROM flashcards f JOIN card_reviews r ON r.card_id = f.id AND r.user_id = ?
      WHERE r.due_at <= ? AND (f.owner_id IS NULL OR f.owner_id = ?) ORDER BY r.due_at LIMIT 50`,
    [userId, now, userId]
  );
  const fresh = await db.all(
    `SELECT f.* FROM flashcards f WHERE (f.owner_id IS NULL OR f.owner_id = ?)
       AND f.id NOT IN (SELECT card_id FROM card_reviews WHERE user_id = ?) ORDER BY f.created_at LIMIT ?`,
    [userId, userId, limitNew]
  );
  return { due, fresh };
}

module.exports = function (route) {
  // ---------- Simulados ----------
  route('GET', '/app/simulados', async (ctx) => {
    if (!(await guard(ctx))) return;
    const subjects = await subjectsAll();
    const counts = await db.all("SELECT subject_id, COUNT(*) AS n FROM questions WHERE status = 'published' GROUP BY subject_id");
    const avail = {};
    for (const c of counts) avail[c.subject_id] = Number(c.n);
    const totalAvail = Object.values(avail).reduce((a, b) => a + b, 0);
    const running = await db.get('SELECT * FROM mock_exams WHERE user_id = ? AND finished_at IS NULL ORDER BY started_at DESC LIMIT 1', [ctx.user.id]);
    const hist = await db.all('SELECT * FROM mock_exams WHERE user_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 20', [ctx.user.id]);
    const full = Math.min(60, totalAvail);
    page(ctx, {
      title: 'Simulados',
      active: 'simulados',
      header: topbar('Simulados'),
      body: `
        ${running ? `<a class="card cta-card" href="/app/simulados/${h(running.id)}"><strong>Continuar simulado em andamento</strong><span>${h(running.title)}</span>${icon('arrow')}</a>` : ''}
        <section class="card rise"><h2>Simulado no formato da prova</h2>
          <p class="muted">${full} questões de todas as disciplinas, 5 alternativas cada, com cronômetro de ${full * MIN_PER_Q} minutos.${full < 60 ? ' A prova tem 60 questões; o simulado completo cresce conforme novas questões entram no banco.' : ''}</p>
          <form method="post" action="/app/simulados/novo">${csrfField(ctx.csrf)}<input type="hidden" name="tipo" value="completo">
            <button class="btn btn-primary block" ${full ? '' : 'disabled'}>Começar simulado completo</button></form></section>
        <section class="card rise" style="animation-delay:.06s"><h2>Simulado por disciplina</h2>
          <form method="post" action="/app/simulados/novo" class="form">${csrfField(ctx.csrf)}<input type="hidden" name="tipo" value="disciplina">
            <label class="field"><span>Disciplina</span><select name="disciplina">${subjects
              .filter((s) => avail[s.id])
              .map((s) => `<option value="${h(s.id)}">${h(s.name)} (${avail[s.id]} questões)</option>`)
              .join('')}</select></label>
            <label class="field"><span>Quantidade</span><select name="qtd"><option value="5">5 questões</option><option value="10" selected>10 questões</option><option value="20">20 questões</option></select></label>
            <button class="btn btn-ghost block">Começar</button></form></section>
        <section class="card rise" style="animation-delay:.12s"><h2>Histórico</h2>
          ${
            hist.length
              ? `<ul class="hist">${hist
                  .map((m) => `<li><a href="/app/simulados/${h(m.id)}/resultado"><span><strong>${h(m.title)}</strong><span class="tiny muted">${brDate(stats.dayKey(Number(m.finished_at)))}</span></span><strong class="${m.score / m.total >= 0.6 ? 'ok-text' : 'bad-text'}">${m.score}/${m.total}</strong></a></li>`)
                  .join('')}</ul>`
              : '<p class="muted">Seus simulados finalizados aparecem aqui, com comparação entre eles.</p>'
          }</section>`,
    });
  });

  route('POST', '/app/simulados/novo', async (ctx) => {
    if (!(await guard(ctx))) return;
    let rows;
    let title;
    if (ctx.body.tipo === 'disciplina') {
      const subject = await db.get('SELECT * FROM subjects WHERE id = ?', [ctx.body.disciplina]);
      if (!subject) return redirect(ctx.res, '/app/simulados');
      const n = [5, 10, 20].includes(Number(ctx.body.qtd)) ? Number(ctx.body.qtd) : 10;
      rows = shuffle(await db.all("SELECT id FROM questions WHERE status = 'published' AND subject_id = ?", [subject.id])).slice(0, n);
      title = `${subject.name} · ${rows.length} questões`;
    } else {
      const all = await db.all("SELECT q.id, s.area FROM questions q JOIN subjects s ON s.id = q.subject_id WHERE q.status = 'published'");
      const gerais = shuffle(all.filter((r) => r.area === 'gerais')).slice(0, 20);
      const esp = shuffle(all.filter((r) => r.area !== 'gerais')).slice(0, 60 - gerais.length);
      rows = gerais.concat(esp);
      title = `Simulado completo · ${rows.length} questões`;
    }
    if (!rows.length) return redirect(ctx.res, '/app/simulados');
    await db.run('UPDATE mock_exams SET finished_at = ?, score = 0 WHERE user_id = ? AND finished_at IS NULL AND answers IS NULL', [Date.now(), ctx.user.id]);
    const id = crypto.randomUUID();
    await db.insert('mock_exams', {
      id,
      user_id: ctx.user.id,
      title,
      subject_id: ctx.body.tipo === 'disciplina' ? ctx.body.disciplina : null,
      question_ids: JSON.stringify(rows.map((r) => r.id)),
      answers: null,
      flags: null,
      duration_min: rows.length * MIN_PER_Q,
      started_at: Date.now(),
      finished_at: null,
      score: null,
      total: rows.length,
    });
    redirect(ctx.res, `/app/simulados/${id}`);
  });

  route('GET', '/app/simulados/:id', async (ctx) => {
    if (!(await guard(ctx))) return;
    const mock = await db.get('SELECT * FROM mock_exams WHERE id = ? AND user_id = ?', [ctx.params.id, ctx.user.id]);
    if (!mock) return redirect(ctx.res, '/app/simulados');
    if (mock.finished_at) return redirect(ctx.res, `/app/simulados/${mock.id}/resultado`);
    const ends = Number(mock.started_at) + mock.duration_min * 60000;
    if (Date.now() > ends + 60000) {
      await finishMock(ctx.user, mock, {});
      return redirect(ctx.res, `/app/simulados/${mock.id}/resultado`);
    }
    const ids = JSON.parse(mock.question_ids);
    const saved = JSON.parse(mock.answers || '{}');
    const flags = JSON.parse(mock.flags || '{}');
    const qs = await db.all(`SELECT q.*, s.name AS subject FROM questions q JOIN subjects s ON s.id = q.subject_id WHERE q.id IN (${ids.map(() => '?').join(',')})`, ids);
    const byId = Object.fromEntries(qs.map((q) => [q.id, q]));
    const items = ids
      .filter((id) => byId[id])
      .map((id, n) => {
        const q = byId[id];
        const opts = JSON.parse(q.options);
        return `<article class="q-card mock-q" id="q${n + 1}" data-qid="${h(q.id)}">
          <div class="q-meta"><span class="tag">${n + 1}. ${h(q.subject)}</span>
            <label class="flag"><input type="checkbox" data-flag ${flags[q.id] ? 'checked' : ''}> Marcar para revisar</label></div>
          <p class="q-statement">${h(q.statement)}</p>
          <fieldset class="options"><legend class="sr">Questão ${n + 1}</legend>
          ${opts
            .map(
              (o, i) =>
                `<label class="option radio"><input type="radio" name="q_${h(q.id)}" value="${i}" ${String(saved[q.id]) === String(i) ? 'checked' : ''}><span class="letter">${LETTERS[i]}</span><span>${h(o)}</span></label>`
            )
            .join('')}</fieldset></article>`;
      })
      .join('');
    const grid = ids.map((id, n) => `<a href="#q${n + 1}" class="qnav${saved[id] !== undefined ? ' done' : ''}${flags[id] ? ' flagged' : ''}" data-nav="${h(id)}">${n + 1}</a>`).join('');
    page(ctx, {
      title: 'Simulado',
      active: 'simulados',
      header: `<header class="mock-bar" data-mock="${h(mock.id)}" data-ends="${ends}">
        <div><strong>${h(mock.title)}</strong><span class="tiny" data-progress>${Object.keys(saved).length} de ${ids.length} respondidas</span></div>
        <span class="timer" data-timer>--:--</span></header>`,
      body: `<form method="post" action="/app/simulados/${h(mock.id)}/finalizar" data-mock-form>${csrfField(ctx.csrf)}
        <details class="card qnav-card"><summary><strong>Mapa das questões</strong></summary><div class="qnav-grid">${grid}</div></details>
        ${items}
        <div class="card"><p class="muted">Confira as questões marcadas antes de entregar. Depois de finalizar não dá para mudar as respostas.</p>
        <button class="btn btn-gold block" type="submit" data-confirm="Entregar o simulado agora?">Finalizar e ver resultado</button></div></form>`,
    });
  });

  route('POST', '/api/simulados/:id/salvar', async (ctx) => {
    if (!ctx.user) return json(ctx.res, { error: 'login' }, 401);
    const mock = await db.get('SELECT * FROM mock_exams WHERE id = ? AND user_id = ? AND finished_at IS NULL', [ctx.params.id, ctx.user.id]);
    if (!mock) return json(ctx.res, { error: 'Simulado encerrado' }, 409);
    const ids = JSON.parse(mock.question_ids);
    const qid = String(ctx.body.qid || '');
    if (!ids.includes(qid)) return json(ctx.res, { error: 'Questão inválida' }, 400);
    if (ctx.body.chosen !== undefined) {
      const answers = JSON.parse(mock.answers || '{}');
      const c = Number(ctx.body.chosen);
      if (c >= 0 && c <= 4) answers[qid] = c;
      await db.run('UPDATE mock_exams SET answers = ? WHERE id = ?', [JSON.stringify(answers), mock.id]);
    }
    if (ctx.body.flag !== undefined) {
      const flags = JSON.parse(mock.flags || '{}');
      if (ctx.body.flag) flags[qid] = 1;
      else delete flags[qid];
      await db.run('UPDATE mock_exams SET flags = ? WHERE id = ?', [JSON.stringify(flags), mock.id]);
    }
    json(ctx.res, { ok: true });
  });

  route('POST', '/app/simulados/:id/finalizar', async (ctx) => {
    if (!(await guard(ctx))) return;
    const mock = await db.get('SELECT * FROM mock_exams WHERE id = ? AND user_id = ?', [ctx.params.id, ctx.user.id]);
    if (!mock) return redirect(ctx.res, '/app/simulados');
    if (!mock.finished_at) {
      const submitted = {};
      for (const [k, v] of Object.entries(ctx.body)) if (k.startsWith('q_')) submitted[k.slice(2)] = Number(v);
      await finishMock(ctx.user, mock, submitted);
    }
    redirect(ctx.res, `/app/simulados/${mock.id}/resultado`);
  });

  route('GET', '/app/simulados/:id/resultado', async (ctx) => {
    if (!(await guard(ctx))) return;
    const mock = await db.get('SELECT * FROM mock_exams WHERE id = ? AND user_id = ? AND finished_at IS NOT NULL', [ctx.params.id, ctx.user.id]);
    if (!mock) return redirect(ctx.res, '/app/simulados');
    const ids = JSON.parse(mock.question_ids);
    const answers = JSON.parse(mock.answers || '{}');
    const qs = await db.all(`SELECT q.*, s.name AS subject FROM questions q JOIN subjects s ON s.id = q.subject_id WHERE q.id IN (${ids.map(() => '?').join(',')})`, ids);
    const per = {};
    let blank = 0;
    for (const q of qs) {
      const p = (per[q.subject] = per[q.subject] || { total: 0, hits: 0 });
      p.total++;
      if (answers[q.id] === undefined) blank++;
      else if (Number(answers[q.id]) === q.correct) p.hits++;
    }
    const score = Number(mock.score || 0);
    const total = mock.total;
    const pct = Math.round((score / Math.max(1, total)) * 100);
    const prev = await db.get('SELECT score, total FROM mock_exams WHERE user_id = ? AND finished_at IS NOT NULL AND finished_at < ? ORDER BY finished_at DESC LIMIT 1', [ctx.user.id, mock.finished_at]);
    const prevPct = prev ? Math.round((prev.score / Math.max(1, prev.total)) * 100) : null;
    const wrong = qs.filter((q) => answers[q.id] !== undefined && Number(answers[q.id]) !== q.correct);
    const c = 251.3;
    page(ctx, {
      title: 'Resultado do simulado',
      active: 'simulados',
      header: `<header class="hero-app result-hero">
        <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label="${score} acertos de ${total}" class="pop">
          <circle cx="48" cy="48" r="40" fill="none" stroke="#2E3D5E" stroke-width="10"/>
          <circle class="ring" cx="48" cy="48" r="40" fill="none" stroke="#E8C766" stroke-width="10" stroke-linecap="round" stroke-dasharray="${((c * score) / Math.max(1, total)).toFixed(1)} ${c}" transform="rotate(-90 48 48)"/>
          <text x="48" y="52" text-anchor="middle" class="ring-big">${pct}%</text><text x="48" y="68" text-anchor="middle" class="ring-small">${score}/${total}</text></svg>
        <div><span class="eyebrow">RESULTADO</span><h1>${h(mock.title)}</h1><p>${prevPct === null ? 'Primeiro simulado registrado.' : pct >= prevPct ? `+${pct - prevPct} pontos em relação ao anterior.` : `${pct - prevPct} pontos em relação ao anterior.`}</p></div></header>`,
      body: `
        <section class="card rise"><div class="kpis four">
          <div><strong class="ok-text">${score}</strong><span>acertos</span></div>
          <div><strong class="bad-text">${total - score - blank}</strong><span>erros</span></div>
          <div><strong>${blank}</strong><span>em branco</span></div>
          <div><strong>${fmtMin(Number(mock.finished_at) - Number(mock.started_at))}</strong><span>tempo usado</span></div></div></section>
        <section class="card rise" style="animation-delay:.06s"><h2>Desempenho por disciplina</h2>
          ${Object.entries(per)
            .map(([name, p]) => {
              const a = Math.round((p.hits / p.total) * 100);
              return `<div class="sbar"><span class="sbar-top"><span>${h(name)}</span><strong>${p.hits}/${p.total}</strong></span><span class="bar"><span class="${a >= 65 ? 'ok' : a >= 55 ? 'mid' : 'warn'}" style="width:${a}%"></span></span></div>`;
            })
            .join('')}</section>
        ${
          wrong.length
            ? `<details class="card"><summary><strong>Revisar os ${wrong.length} erros</strong></summary>${wrong
                .map((q) => {
                  const o = JSON.parse(q.options);
                  return `<div class="gab-item"><p class="tiny muted">${h(q.subject)} · ${h(q.topic)}</p><p>${h(q.statement)}</p><p class="bad-text">Você marcou ${LETTERS[answers[q.id]]}. Gabarito: ${LETTERS[q.correct]}) ${h(o[q.correct])}</p><p class="tiny">${h(q.explanation)}</p></div>`;
                })
                .join('')}</details>`
            : ''
        }
        <p class="muted tiny">Os erros já foram para o seu caderno de erros.</p>
        <a class="btn btn-primary block" href="/app/simulados">Voltar aos simulados</a>`,
    });
  });

  // ---------- Revisar (flashcards + erros) ----------
  route('GET', '/app/revisar', async (ctx) => {
    if (!(await guard(ctx))) return;
    const { due, fresh } = await dueCards(ctx.user.id);
    const queue = due.concat(fresh);
    const errors = await db.get('SELECT COUNT(*) AS n FROM error_notebook WHERE user_id = ? AND resolved = 0', [ctx.user.id]);
    const subjects = await subjectsAll();
    const card = queue[0];
    const subject = card ? subjects.find((s) => s.id === card.subject_id) : null;
    page(ctx, {
      title: 'Revisar',
      active: 'revisar',
      header: topbar('Suas revisões de hoje'),
      body: `
        <section class="card rise review-head">
          <div><strong>${due.length}</strong><span>cartões para revisar</span></div>
          <div><strong>${fresh.length}</strong><span>cartões novos</span></div>
          <div><a href="/app/questoes?filtro=erradas"><strong>${errors.n}</strong><span>questões erradas</span></a></div>
        </section>
        ${
          card
            ? `<section class="flashcard rise" data-flip>
                <div class="fc-inner">
                  <div class="fc-face fc-front"><span class="tag">${h(subject ? subject.name : '')}</span><p>${h(card.front)}</p><span class="tiny muted">Pense na resposta e toque para virar</span></div>
                  <div class="fc-face fc-back"><span class="tag gold">Resposta</span><p>${h(card.back)}</p></div>
                </div>
              </section>
              <form method="post" action="/app/revisar" class="grade" data-grade hidden>${csrfField(ctx.csrf)}<input type="hidden" name="card" value="${h(card.id)}">
                <button class="btn grade-bad" name="r" value="0">Esqueci</button>
                <button class="btn grade-mid" name="r" value="1">Difícil</button>
                <button class="btn grade-ok" name="r" value="2">Lembrei</button>
              </form>
              <noscript><p class="muted">Ative o JavaScript para virar o cartão.</p></noscript>`
            : `<div class="card empty success-banner">${icon('check', 18)} Revisões de hoje concluídas! Os próximos cartões voltam nos dias certos.</div>`
        }
        <section class="card"><div class="card-head"><h2>Seus cartões</h2></div>
          <p class="muted tiny">Crie cartões com o que você mais esquece. Eles entram na revisão espaçada (1, 3, 7, 15, 30 e 60 dias).</p>
          <form method="post" action="/app/revisar/novo" class="form">${csrfField(ctx.csrf)}
            <label class="field"><span>Disciplina</span><select name="subject_id">${subjects.map((s) => `<option value="${h(s.id)}">${h(s.name)}</option>`).join('')}</select></label>
            <label class="field"><span>Frente (pergunta)</span><textarea name="front" rows="2" required maxlength="400"></textarea></label>
            <label class="field"><span>Verso (resposta)</span><textarea name="back" rows="2" required maxlength="600"></textarea></label>
            <button class="btn btn-ghost">Criar cartão</button></form></section>`,
    });
  });

  route('POST', '/app/revisar', async (ctx) => {
    if (!(await guard(ctx))) return;
    const card = await db.get('SELECT * FROM flashcards WHERE id = ? AND (owner_id IS NULL OR owner_id = ?)', [ctx.body.card, ctx.user.id]);
    if (!card) return redirect(ctx.res, '/app/revisar');
    const r = Number(ctx.body.r);
    const cur = await db.get('SELECT * FROM card_reviews WHERE user_id = ? AND card_id = ?', [ctx.user.id, card.id]);
    let step = cur ? Number(cur.step) : -1;
    let dueAt;
    const now = Date.now();
    if (r === 0) {
      step = 0;
      dueAt = now + 10 * 60000; // volta ainda hoje
    } else if (r === 1) {
      step = Math.max(0, step);
      dueAt = now + STEPS[step] * stats.DAY;
    } else {
      step = Math.min(STEPS.length - 1, step + 1);
      dueAt = now + STEPS[step] * stats.DAY;
    }
    if (cur) {
      await db.run('UPDATE card_reviews SET step = ?, due_at = ?, reps = reps + 1, lapses = lapses + ?, updated_at = ? WHERE user_id = ? AND card_id = ?', [step, dueAt, r === 0 ? 1 : 0, now, ctx.user.id, card.id]);
    } else {
      await db.insert('card_reviews', { user_id: ctx.user.id, card_id: card.id, step, due_at: dueAt, reps: 1, lapses: r === 0 ? 1 : 0, updated_at: now });
    }
    redirect(ctx.res, '/app/revisar');
  });

  route('POST', '/app/revisar/novo', async (ctx) => {
    if (!(await guard(ctx))) return;
    const front = String(ctx.body.front || '').trim().slice(0, 400);
    const back = String(ctx.body.back || '').trim().slice(0, 600);
    const subject = await db.get('SELECT id FROM subjects WHERE id = ?', [ctx.body.subject_id]);
    if (front && back && subject) {
      await db.insert('flashcards', { id: crypto.randomUUID(), owner_id: ctx.user.id, subject_id: subject.id, front, back, created_at: Date.now() });
    }
    redirect(ctx.res, '/app/revisar');
  });
};

module.exports.dueCards = dueCards;
