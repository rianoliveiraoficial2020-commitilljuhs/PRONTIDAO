'use strict';

// App da PM-SP, parte 2: Mais, Tutor IA, explicação de erro com IA, caderno de erros, desempenho,
// plano até a prova e redação. Mesma estrutura do app da Polícia Penal, com dados só da PM-SP.
const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const ai = require('../services/ai');
const { config } = require('../config');
const { html, json, redirect } = require('../http');
const { pmspPage, h, icon, flash, csrfField, brDate, topbar } = require('../views/layout');
const { guardPmsp } = require('./common');
const contests = require('../contests');
const trial = require('../services/trial');
const { dayKey, startOfDay } = require('../services/stats');

const { PMSP_SUBJECTS } = contests;
const DAY = 86400000;
const COLORS = { portugues: '#2846B8', matematica: '#1E8E5A', gerais: '#B25E00', informatica: '#7A3FB8', administracao: '#A93226' };
const ESSAY_WEEK_LIMIT = 2;
const THEMES = [
  'O papel da polícia comunitária na prevenção da violência urbana',
  'Os desafios da segurança pública nas grandes cidades brasileiras',
  'Tecnologia e câmeras corporais: transparência e confiança na atuação policial',
  'A violência contra a mulher e a resposta do Estado',
  'Os impactos das redes sociais na disseminação de notícias falsas',
  'Juventude, educação e prevenção da criminalidade',
];
const EXAMPLE = require('../content/pmsp-essay-example');
const TURBO = 'pmsp_redacao_turbo';
const hasTurbo = async (uid) => Boolean(await db.get("SELECT id FROM entitlements WHERE user_id = ? AND plan = ? AND status = 'active' AND (ends_at IS NULL OR ends_at > ?) LIMIT 1", [uid, TURBO, Date.now()]));
const subjName = (id) => (PMSP_SUBJECTS.find((s) => s.id === id) || { name: id }).name;
const pct = (ok, n) => (n ? Math.round((ok / n) * 100) : 0);
const bar = (p, c) => `<div class="pbar"><i data-pct="${p}" style="--c:${c}"></i></div>`;

async function render(ctx, opts) {
  const both = ctx.user.isAdmin || (await auth.contestsOf(ctx.user.id)).length > 1;
  html(ctx.res, pmspPage({ csrf: ctx.csrf, user: ctx.user, both, ...opts }));
}

async function info() {
  const c = await contests.info('pmsp');
  const days = Math.max(0, Math.ceil((Date.parse(`${c.prova}T12:00:00Z`) - Date.now()) / DAY));
  return { c, days };
}

async function perSubject(uid) {
  const rows = await db.all('SELECT q.subject_id AS s, COUNT(*) AS n, SUM(a.correct) AS ok FROM pmsp_answers a JOIN pmsp_questions q ON q.id = a.question_id WHERE a.user_id = ? GROUP BY q.subject_id', [uid]);
  return Object.fromEntries(rows.map((r) => [r.s, { n: Number(r.n), ok: Number(r.ok) || 0 }]));
}

// Plano até a prova: fases por data e horas da semana divididas pelo peso de cada disciplina na prova
// e pelo desempenho do aluno (quem erra mais numa matéria recebe mais tempo nela).
function buildPlan(user, per, days) {
  const hours = Number(user.hours_per_day) || 2;
  const week = Number(user.days_per_week) || 6;
  const phase = days > 49 ? { id: 'base', name: 'Base', desc: 'Passar por todo o conteúdo do edital, com questões em cada assunto.' } : days > 14 ? { id: 'aprofundar', name: 'Aprofundar', desc: 'Mais questões e um simulado por semana, reforçando o que você mais erra.' } : { id: 'reta', name: 'Reta final', desc: 'Simulados completos, revisão do caderno de erros e redação.' };
  const weights = PMSP_SUBJECTS.map((s) => {
    const r = per[s.id];
    const acc = r && r.n >= 5 ? r.ok / r.n : 0.5;
    return { s, w: s.n * (1.5 - acc) };
  });
  const sum = weights.reduce((a, b) => a + b.w, 0);
  const weekMin = hours * week * 60 - (phase.id === 'base' ? 0 : 180);
  const dist = weights.map(({ s, w }) => ({ s, min: Math.max(30, Math.round(((weekMin * w) / sum) / 15) * 15) }));
  return { hours, week, phase, dist, mockPerWeek: phase.id === 'base' ? 0 : phase.id === 'aprofundar' ? 1 : 2, essayPerWeek: phase.id === 'reta' ? 2 : 1 };
}

module.exports = function (route) {
  // ---------- Mais ----------
  route('GET', '/pmsp/mais', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const items = [
      ['/pmsp/resumos', 'book', 'Resumos', '34 resumos de todas as disciplinas'],
      ['/pmsp/plano', 'plan', 'Meu plano', 'Fases e horas por matéria até a prova'],
      ['/pmsp/desempenho', 'chart', 'Meu desempenho', 'Acerto por disciplina e simulados'],
      ['/pmsp/caderno', 'errors', 'Caderno de erros', 'Tudo o que você errou, para refazer'],
      ['/pmsp/tutor', 'chat', 'Tutor IA', 'Tire dúvidas e ajuste seu estudo'],
      ['/pmsp/redacao', 'pen', 'Redação', 'Correção com nota estimada de 0 a 40'],
      ['/pmsp/taf', 'run', 'TAF', 'Treinos e índices mínimos do edital'],
      ['/pmsp/disciplinas', 'doc', 'Conteúdo do edital', 'Assuntos cobrados em cada disciplina'],
      ['/pmsp/edital', 'doc', 'Edital', 'Edital oficial, datas e retificações'],
    ];
    if (ctx.user.isAdmin) items.push(['/admin/concursos', 'chart', 'Administração', 'Concursos e questões']);
    await render(ctx, {
      title: 'Mais',
      active: 'mais',
      header: topbar('Mais'),
      body: `<div class="menu-grid">${items.map(([href, ic, t, s], i) => `<a class="menu-tile rise" style="animation-delay:${i * 0.03}s" href="${h(href)}">${icon(ic, 24)}<strong>${t}</strong><span>${s}</span></a>`).join('')}</div>
        <form method="post" action="/sair" class="center">${csrfField(ctx.csrf)}<button class="btn btn-ghost" type="submit">Sair da conta</button></form>`,
    });
  });

  // ---------- Explicação do erro com IA ----------
  route('POST', '/api/pmsp/explicar', async (ctx) => {
    const ent = ctx.user ? await auth.activeEntitlement(ctx.user.id, 'pmsp') : null;
    if (!ctx.user || !(ctx.user.isAdmin || ent)) return json(ctx.res, { error: 'Acesso necessário' }, 401);
    const q = await db.get("SELECT * FROM pmsp_questions WHERE id = ? AND status = 'published'", [ctx.body.id]);
    const chosen = Number(ctx.body.chosen);
    if (!q || !(chosen >= 0 && chosen <= 4) || chosen === q.correct) return json(ctx.res, { error: 'Pedido inválido' }, 400);
    const isTrial = ent && ent.plan === trial.PLAN && !ctx.user.isAdmin;
    if (isTrial && !(await trial.useCredit(ctx.user.id, 'explain'))) return json(ctx.res, { error: `Você usou as ${trial.trialLimits.explain} explicações do teste.`, locked: true });
    const r = await ai.explainErrorPmsp(ctx.user.id, q, chosen);
    if (isTrial && !r.text) await trial.refundCredit(ctx.user.id, 'explain');
    json(ctx.res, r);
  });

  // ---------- Tutor IA ----------
  route('GET', '/pmsp/tutor', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const msgs = (await db.all('SELECT * FROM pmsp_tutor WHERE user_id = ? ORDER BY created_at DESC LIMIT 30', [ctx.user.id])).reverse();
    const used = await ai.usageToday(ctx.user.id);
    const { days } = await info();
    const chips = ['O que devo estudar hoje?', 'Me explica regra de três', 'Como melhorar na redação?', 'Dicas para o teste de barra'];
    const welcome = `Olá, ${h(String(ctx.user.name).split(' ')[0])}! Eu conheço seu desempenho na PM-SP. Pergunte sobre a matéria, a redação, o TAF ou como organizar o estudo até a prova.`;
    await render(ctx, {
      title: 'Tutor IA',
      active: 'tutor',
      header: `<header class="topbar tutor-top"><a href="/pmsp/mais" class="icon-btn" aria-label="Voltar">${icon('back')}</a><span class="tutor-avatar">${icon('star', 20)}</span><span class="tutor-title"><h1>Tutor da Operação</h1><span class="tiny muted">PM-SP · ${days} dias até a prova</span></span></header>`,
      body: `${ai.enabled() ? '' : flash('O tutor com IA será ativado em breve. Você já pode usar todo o resto do app.', 'info')}${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
        <div class="chat" id="chat">
          <div class="bubble ai">${welcome}</div>
          ${msgs.map((m) => `<div class="bubble ${m.role === 'user' ? 'me' : 'ai'}">${h(m.content)}</div>`).join('')}
        </div>
        <form method="post" action="/pmsp/tutor" class="chat-form" data-chat>${csrfField(ctx.csrf)}
          <div class="chips">${chips.map((c) => `<button class="chip-btn" type="submit" name="msg" value="${h(c)}" ${ai.enabled() ? '' : 'disabled'}>${h(c)}</button>`).join('')}</div>
          <div class="chat-input"><label class="sr" for="msg">Mensagem</label><input id="msg" name="texto" maxlength="600" placeholder="Pergunte sobre a matéria ou seu plano" ${ai.enabled() ? '' : 'disabled'} autocomplete="off">
          <button class="btn btn-primary" type="submit" ${ai.enabled() ? '' : 'disabled'} aria-label="Enviar">${icon('arrow', 20)}</button></div>
          <p class="tiny muted center">Respostas geradas por IA a partir dos seus dados. ${ctx.trial ? `Teste grátis: ${ctx.trial.tutor_used} de ${trial.trialLimits.tutor} perguntas usadas.` : `Hoje: ${used} de ${config.ai.dailyLimit} interações.`}</p>
        </form>`,
    });
  });

  route('POST', '/pmsp/tutor', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const msg = String(ctx.body.msg || ctx.body.texto || '').trim().slice(0, 600);
    if (!msg) return redirect(ctx.res, '/pmsp/tutor');
    const { c, days } = await info();
    const per = await perSubject(ctx.user.id);
    const plan = buildPlan(ctx.user, per, days);
    const tot = Object.values(per).reduce((a, r) => ({ n: a.n + r.n, ok: a.ok + r.ok }), { n: 0, ok: 0 });
    const mocks = await db.all('SELECT score, total FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 3', [ctx.user.id]);
    const context = [
      `Nome: ${String(ctx.user.name).split(' ')[0]}`,
      `Prova em ${days} dias (${brDate(c.prova)})`,
      `Fase do plano: ${plan.phase.name} (${plan.phase.desc})`,
      `Rotina: ${plan.hours}h por dia, ${plan.week} dias por semana`,
      `Acerto geral: ${tot.n ? pct(tot.ok, tot.n) + '%' : 'sem dados'} em ${tot.n} questões`,
      `Por disciplina: ${PMSP_SUBJECTS.filter((s) => per[s.id]).map((s) => `${s.name}: ${pct(per[s.id].ok, per[s.id].n)}% em ${per[s.id].n}`).join('; ') || 'sem dados ainda'}`,
      `Últimos simulados: ${mocks.map((m) => `${m.score}/${m.total}`).join(', ') || 'nenhum'}`,
    ].join('\n');
    const hist = (await db.all('SELECT role, content FROM pmsp_tutor WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [ctx.user.id])).reverse();
    if (ctx.trial && !(await trial.useCredit(ctx.user.id, 'tutor'))) return redirect(ctx.res, '/pmsp/tutor?oferta=tutor');
    const r = await ai.tutorReplyPmsp(ctx.user.id, context, hist.concat({ role: 'user', content: msg }));
    if (r.error) {
      if (ctx.trial) await trial.refundCredit(ctx.user.id, 'tutor');
      return redirect(ctx.res, '/pmsp/tutor?erro=' + encodeURIComponent(r.error));
    }
    const now = Date.now();
    await db.insert('pmsp_tutor', { id: crypto.randomUUID(), user_id: ctx.user.id, role: 'user', content: msg, created_at: now });
    await db.insert('pmsp_tutor', { id: crypto.randomUUID(), user_id: ctx.user.id, role: 'assistant', content: r.text, created_at: now + 1 });
    redirect(ctx.res, '/pmsp/tutor#fim');
  });

  // ---------- Caderno de erros (questões cuja última resposta foi errada) ----------
  route('GET', '/pmsp/caderno', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const rows = await db.all(
      `SELECT q.id, q.subject_id, q.topic, q.statement, a.created_at FROM pmsp_answers a JOIN pmsp_questions q ON q.id = a.question_id
        WHERE a.user_id = ? AND a.correct = 0 AND q.status = 'published'
          AND a.created_at = (SELECT MAX(b.created_at) FROM pmsp_answers b WHERE b.user_id = a.user_id AND b.question_id = a.question_id)
        ORDER BY a.created_at DESC LIMIT 300`,
      [ctx.user.id]
    );
    const groups = {};
    for (const r of rows) (groups[r.subject_id] = groups[r.subject_id] || []).push(r);
    const body = rows.length
      ? PMSP_SUBJECTS.filter((s) => groups[s.id])
          .map(
            (s) => `<section class="card"><div class="card-head"><h2>${h(s.name)}</h2><span class="tag red">${groups[s.id].length} ${groups[s.id].length === 1 ? 'erro' : 'erros'}</span></div>
            <ul class="err-list">${groups[s.id].map((q) => `<li><a href="/pmsp/questoes/q/${h(q.id)}"><span class="tiny muted">${h(q.topic)}</span><span>${h(String(q.statement).slice(0, 110))}${q.statement.length > 110 ? '…' : ''}</span></a></li>`).join('')}</ul></section>`
          )
          .join('')
      : `<section class="card empty"><h2>Nenhum erro pendente</h2><p class="muted">Quando você errar uma questão, ela aparece aqui para você refazer. Acertou na segunda vez? Ela sai da lista.</p><a class="btn btn-primary" href="/pmsp/questoes">Resolver questões</a></section>`;
    await render(ctx, { title: 'Caderno de erros', active: 'caderno', header: topbar('Caderno de erros', { back: '/pmsp/mais' }), body: `<p class="muted">Refazer o que errou é o jeito mais rápido de subir a nota.</p>${body}` });
  });

  // ---------- Desempenho ----------
  route('GET', '/pmsp/desempenho', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const uid = ctx.user.id;
    const per = await perSubject(uid);
    const tot = Object.values(per).reduce((a, r) => ({ n: a.n + r.n, ok: a.ok + r.ok }), { n: 0, ok: 0 });
    const since = startOfDay() - 6 * DAY;
    const week = await db.get('SELECT COUNT(*) AS n, SUM(correct) AS ok FROM pmsp_answers WHERE user_id = ? AND created_at >= ?', [uid, since]);
    const mocks = (await db.all('SELECT score, total, finished_at FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 8', [uid])).reverse();
    // Estimativa de pontos na objetiva: acerto de cada disciplina × número de questões dela na prova.
    const est = PMSP_SUBJECTS.every((s) => per[s.id] && per[s.id].n >= 5) ? Math.round(PMSP_SUBJECTS.reduce((a, s) => a + (per[s.id].ok / per[s.id].n) * s.n, 0)) : null;
    await render(ctx, {
      title: 'Desempenho',
      active: 'desempenho',
      header: topbar('Meu desempenho', { back: '/pmsp/mais' }),
      body: `<section class="card stats-card"><div class="kpis">
          <div><strong>${tot.n}</strong><span>questões feitas</span></div>
          <div><strong>${tot.n ? pct(tot.ok, tot.n) + '%' : '–'}</strong><span>acerto geral</span></div>
          <div><strong>${Number(week.n) || 0}</strong><span>nos últimos 7 dias</span></div>
        </div></section>
        <section class="card"><h2>Projeção na prova objetiva</h2>${
          ctx.trial
            ? `<button type="button" class="kind-card locked" data-lock><span><strong>Sua nota projetada</strong><span class="tiny muted">Disponível no acesso completo</span></span>${icon('lock', 18)}</button>`
            : est === null
            ? '<p class="muted tiny">Resolva pelo menos 5 questões de cada disciplina para ver sua projeção.</p>'
            : `<p><strong style="font-size:28px">${est} de 60</strong> <span class="tag ${est >= 30 ? 'green' : 'red'}">${est >= 30 ? 'acima do mínimo de 30' : 'abaixo do mínimo de 30'}</span></p><p class="tiny muted">Estimativa pelo seu acerto em cada disciplina e o número de questões dela na prova. Não é previsão de nota.</p>`
        }</section>
        <section class="card"><h2>Por disciplina</h2>${PMSP_SUBJECTS.map((s) => {
          const r = per[s.id];
          const p = r ? pct(r.ok, r.n) : 0;
          return `<div style="margin:10px 0"><span style="display:flex;justify-content:space-between;gap:8px"><strong style="font-size:14px">${h(s.name)}</strong><span class="tiny muted">${r ? `${p}% · ${r.n} feitas` : 'sem treino'} · ${s.n} na prova</span></span>${bar(p, COLORS[s.id])}</div>`;
        }).join('')}</section>
        <section class="card"><h2>Simulados</h2>${
          mocks.length
            ? `<div style="display:flex;align-items:flex-end;gap:8px;height:140px;padding-top:10px">${mocks
                .map((m) => {
                  const p = pct(m.score, m.total);
                  return `<div style="flex:1;text-align:center"><div class="tiny"><strong>${p}%</strong></div><div style="height:${Math.max(6, p)}px;background:${p >= 50 ? '#1E8E5A' : '#C0392B'};border-radius:6px 6px 0 0"></div><div class="tiny muted">${brDate(dayKey(Number(m.finished_at))).slice(0, 5)}</div></div>`;
                })
                .join('')}</div><p class="tiny muted">Verde: acima de 50%, o mínimo da objetiva.</p>`
            : '<p class="muted tiny">Faça seu primeiro simulado para acompanhar a evolução.</p>'
        }</section>`,
    });
  });

  // ---------- Meu plano ----------
  route('GET', '/pmsp/plano', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const { c, days } = await info();
    const per = await perSubject(ctx.user.id);
    const plan = buildPlan(ctx.user, per, days);
    const fmt = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
    const phases = [
      ['base', 'Base', 'até 7 semanas antes'],
      ['aprofundar', 'Aprofundar', 'de 7 a 2 semanas antes'],
      ['reta', 'Reta final', 'últimas 2 semanas'],
    ];
    await render(ctx, {
      title: 'Meu plano',
      active: 'plano',
      header: topbar('Meu plano até a prova', { back: '/pmsp/mais' }),
      body: `${ctx.query.ok ? flash('Rotina atualizada. O plano foi refeito.', 'success') : ''}
        <section class="card"><span class="eyebrow dark">FASE ATUAL · ${days} DIAS ATÉ ${brDate(c.prova)}</span><h2>${plan.phase.name}</h2><p class="muted">${plan.phase.desc}</p>
          <div style="display:flex;gap:6px;margin-top:10px">${phases.map(([id, n, d]) => `<div style="flex:1;padding:8px;border-radius:10px;background:${id === plan.phase.id ? '#13213D' : '#EEF1F6'};color:${id === plan.phase.id ? '#fff' : '#5A6478'}"><strong style="font-size:13px">${n}</strong><div style="font-size:11px">${d}</div></div>`).join('')}</div></section>
        <section class="card"><div class="card-head"><h2>${ctx.trial ? 'Semana 1' : 'Sua semana'}</h2><span class="tiny muted">${plan.hours}h por dia · ${plan.week} dias</span></div>
          <p class="tiny muted">O tempo de cada matéria segue o peso dela na prova e aumenta onde você mais erra.</p>
          ${plan.dist.map((d) => `<div style="margin:10px 0"><span style="display:flex;justify-content:space-between"><strong style="font-size:14px">${h(d.s.name)}</strong><span class="tiny">${fmt(d.min)} por semana</span></span>${bar(Math.min(100, Math.round((d.min / plan.dist.reduce((a, x) => Math.max(a, x.min), 0)) * 100)), COLORS[d.s.id])}</div>`).join('')}
          <ul class="tiny" style="padding-left:18px;margin:12px 0 0">
            ${plan.mockPerWeek ? `<li>${plan.mockPerWeek} simulado${plan.mockPerWeek > 1 ? 's' : ''} completo${plan.mockPerWeek > 1 ? 's' : ''} por semana</li>` : '<li>Simulado completo: comece na fase Aprofundar</li>'}
            <li>${plan.essayPerWeek} redação${plan.essayPerWeek > 1 ? 'ões' : ''} por semana, escrita à mão</li>
            <li>TAF: 3 treinos por semana, alternando corrida, barra e abdominal</li>
          </ul></section>
        ${
          ctx.trial
            ? `<div class="kind-list">${Array.from({ length: Math.max(0, Math.min(12, Math.ceil(days / 7)) - trial.trialLimits.planWeeks) }, (_, i) => `<button type="button" class="kind-card locked" data-lock><span><strong>Semana ${i + 1 + trial.trialLimits.planWeeks}</strong><span class="tiny muted">Disponível no acesso completo</span></span>${icon('lock', 18)}</button>`).join('')}</div>`
            : ''
        }
        <section class="card"><h2>Ajustar minha rotina</h2>
          <form method="post" action="/pmsp/plano" class="form">${csrfField(ctx.csrf)}
            <label class="field"><span>Horas de estudo por dia</span><select name="hours">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}"${n === plan.hours ? ' selected' : ''}>${n}h</option>`).join('')}</select></label>
            <label class="field"><span>Dias por semana</span><select name="days">${[3, 4, 5, 6, 7].map((n) => `<option value="${n}"${n === plan.week ? ' selected' : ''}>${n} dias</option>`).join('')}</select></label>
            <button class="btn btn-primary">Salvar e refazer o plano</button></form></section>`,
    });
  });

  route('POST', '/pmsp/plano', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const hours = Math.min(6, Math.max(1, Number(ctx.body.hours) || 2));
    const days = Math.min(7, Math.max(3, Number(ctx.body.days) || 6));
    await db.run('UPDATE users SET hours_per_day = ?, days_per_week = ? WHERE id = ?', [hours, days, ctx.user.id]);
    redirect(ctx.res, '/pmsp/plano?ok=1');
  });

  // ---------- Redação ----------
  async function tryCorrect(id) {
    if (!ai.enabled()) return false;
    const now = Date.now();
    const lock = await db.run(
      "UPDATE pmsp_essays SET status = 'corrigindo', corrected_at = ? WHERE id = ? AND result IS NULL AND (status = 'aguardando' OR (status = 'corrigindo' AND corrected_at < ?))",
      [now, id, now - 3 * 60 * 1000]
    );
    if (!lock.changes) return false;
    const e = await db.get('SELECT theme, text, photo FROM pmsp_essays WHERE id = ?', [id]);
    let photo = null;
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(e.photo || '');
    if (m) photo = { mime: m[1], data: m[2] };
    try {
      const r = await ai.correctEssayPmsp(e.theme, e.text, photo);
      if (r.ilegivel) {
        await db.run("UPDATE pmsp_essays SET status = 'ilegivel', photo = NULL, corrected_at = ? WHERE id = ?", [Date.now(), id]);
        return true;
      }
      const text = r.transcricao || e.text;
      await db.run("UPDATE pmsp_essays SET status = 'corrigida', text = ?, result = ?, photo = NULL, corrected_at = ? WHERE id = ?", [text, JSON.stringify(r), Date.now(), id]);
      return true;
    } catch (err) {
      console.error('Redação PM-SP falhou:', err.message);
      await db.run("UPDATE pmsp_essays SET status = 'aguardando' WHERE id = ?", [id]);
      return false;
    }
  }
  const total = (r) => r.tema + r.estrutura + r.coesao + r.lingua;

  route('GET', '/pmsp/redacao', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const list = await db.all('SELECT id, theme, status, result, created_at FROM pmsp_essays WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [ctx.user.id]);
    const weekTheme = THEMES[Math.floor(Date.now() / (7 * DAY)) % THEMES.length];
    const turbo = await hasTurbo(ctx.user.id);
    const used = turbo ? 0 : list.filter((e) => Number(e.created_at) > Date.now() - 7 * DAY && e.status !== 'ilegivel').length;
    if (ctx.trial) {
      return render(ctx, {
        title: 'Redação',
        active: 'redacao',
        header: topbar('Redação', { back: '/pmsp/mais' }),
        body: `<section class="card rise"><span class="eyebrow dark">TEMA DA SEMANA</span><h2>${h(weekTheme)}</h2>
            <p class="muted tiny">Na prova da PM-SP, a redação vale 40 pontos (mínimo de 20), com até 30 linhas.</p>
            <button type="button" class="btn btn-gold block" data-lock>${icon('lock', 18)} Enviar minha redação para correção</button></section>
          ${EXAMPLE.html(h)}`,
      });
    }
    const hist = list
      .map((e) => {
        const nota = e.result ? total(JSON.parse(e.result)).toFixed(1).replace('.', ',').replace(',0', '') : '';
        return `<li><a href="/pmsp/redacao/${h(e.id)}"><span><strong>${h(e.theme)}</strong><span class="tiny muted">${brDate(dayKey(Number(e.created_at)))} · ${e.status === 'corrigida' ? 'corrigida' : e.status === 'ilegivel' ? 'foto ilegível' : 'aguardando correção'}</span></span><strong>${nota ? nota + '/40' : '–'}</strong></a></li>`;
      })
      .join('');
    await render(ctx, {
      title: 'Redação',
      active: 'redacao',
      header: topbar('Redação', { back: '/pmsp/mais' }),
      body: `${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
        <section class="card rise"><span class="eyebrow dark">TEMA DA SEMANA</span><h2>${h(weekTheme)}</h2>
          <p class="muted tiny">Na prova da PM-SP, a redação vale 40 pontos (mínimo de 20), com até 30 linhas. Treine escrevendo à mão, como na prova, e envie a foto da folha.</p>
          <form method="post" action="/pmsp/redacao" class="form" data-essay>${csrfField(ctx.csrf)}
            <label class="field"><span>Tema</span><select name="theme">${THEMES.map((t) => `<option${t === weekTheme ? ' selected' : ''}>${h(t)}</option>`).join('')}</select></label>
            ${ai.enabled() ? `<div class="essay-mode" role="radiogroup" aria-label="Como enviar a redação">
              <label class="essay-opt"><input type="radio" name="mode" value="foto" checked><span><strong>${icon('camera', 18)} Foto da folha</strong><small>Recomendado · igual à prova</small></span></label>
              <label class="essay-opt"><input type="radio" name="mode" value="texto"><span><strong>${icon('pen', 18)} Digitar</strong><small>Se preferir colar o texto</small></span></label>
            </div>
            <div class="essay-photo" data-mode-panel="foto">
              <label class="photo-drop"><input type="file" accept="image/*" capture="environment" data-essay-photo hidden>
                <span data-photo-empty>${icon('camera', 28)}<strong>Tirar foto ou escolher da galeria</strong><small>Folha inteira, reta, com boa luz e sem sombra.</small></span>
                <img alt="Prévia da foto da redação" data-photo-preview hidden>
              </label>
              <input type="hidden" name="photo" data-photo-data>
              <p class="tiny muted">Escreva à mão como na prova, com letra legível. A IA lê a sua letra, transcreve o texto e corrige.</p>
            </div>` : '<input type="hidden" name="mode" value="texto">'}
            <div data-mode-panel="texto"${ai.enabled() ? ' hidden' : ''}>
              <label class="field"><span>Seu texto</span><textarea name="text" rows="16" maxlength="4000" data-lines></textarea></label>
              <p class="tiny muted" data-line-count>Cerca de 0 de 30 linhas</p>
            </div>
            <button class="btn btn-primary block" type="submit" ${used >= ESSAY_WEEK_LIMIT ? 'disabled' : ''}>Enviar para correção</button>
            <p class="tiny muted">${turbo ? 'Redação Turbo ativa: correções ilimitadas. A nota é uma estimativa da IA, não a nota oficial da banca.' : used >= ESSAY_WEEK_LIMIT ? `Você já enviou ${ESSAY_WEEK_LIMIT} redações nos últimos 7 dias. Use esse tempo para reescrever a última com as correções.` : `Até ${ESSAY_WEEK_LIMIT} correções por semana. A nota é uma estimativa da IA, não a nota oficial da banca.`}</p>
          </form></section>
        <section class="card"><h2>Minhas redações</h2>${hist ? `<ul class="hist">${hist}</ul>` : '<p class="muted">Suas redações corrigidas aparecem aqui.</p>'}</section>`,
    });
  });

  route('POST', '/pmsp/redacao', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    if (ctx.trial) return redirect(ctx.res, '/pmsp/redacao?oferta=redacao');
    const back = (msg) => redirect(ctx.res, '/pmsp/redacao?erro=' + encodeURIComponent(msg));
    const theme = THEMES.includes(ctx.body.theme) ? ctx.body.theme : THEMES[0];
    const recent = await db.get("SELECT COUNT(*) AS n FROM pmsp_essays WHERE user_id = ? AND created_at > ? AND status <> 'ilegivel'", [ctx.user.id, Date.now() - 7 * DAY]);
    if (Number(recent.n) >= ESSAY_WEEK_LIMIT && !(await hasTurbo(ctx.user.id))) return back(`Limite de ${ESSAY_WEEK_LIMIT} correções por semana atingido.`);
    let photo = null;
    let text = String(ctx.body.text || '').trim().slice(0, 4000);
    if (ctx.body.mode === 'foto') {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(ctx.body.photo || ''));
      if (!m) return back('Tire ou escolha a foto da redação antes de enviar.');
      if (!ai.enabled()) return back('A leitura de foto ainda não está ativa. Digite o texto, por favor.');
      if (m[2].length > 3.5 * 1024 * 1024) return back('A foto ficou grande demais. Tente de novo com a câmera do celular.');
      photo = String(ctx.body.photo);
      text = '';
    } else if (text.split(/\s+/).filter(Boolean).length < 60) {
      return back('Escreva um texto mais completo (pelo menos umas 8 linhas) para a correção fazer sentido.');
    }
    const id = crypto.randomUUID();
    await db.insert('pmsp_essays', { id, user_id: ctx.user.id, theme, text, photo, status: 'aguardando', result: null, created_at: Date.now(), corrected_at: null });
    await tryCorrect(id);
    redirect(ctx.res, `/pmsp/redacao/${id}`);
  });

  route('GET', '/pmsp/redacao/:id', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    let e = await db.get('SELECT * FROM pmsp_essays WHERE id = ? AND user_id = ?', [ctx.params.id, ctx.user.id]);
    if (!e) return redirect(ctx.res, '/pmsp/redacao');
    if (!e.result && e.status !== 'ilegivel' && (await tryCorrect(e.id))) e = await db.get('SELECT * FROM pmsp_essays WHERE id = ?', [e.id]);
    let body;
    if (e.status === 'ilegivel') {
      body = `<section class="card">${flash('A IA não conseguiu ler a sua foto. Tire outra com a folha inteira, reta, com boa luz e letra bem legível. Esta tentativa não conta no seu limite da semana.', 'error')}<h2>${h(e.theme)}</h2><a class="btn btn-primary block" href="/pmsp/redacao">Enviar outra foto</a></section>`;
    } else if (!e.result) {
      body = `<section class="card">${flash(ai.enabled() ? 'A correção não ficou pronta agora. Recarregue a página em alguns minutos.' : 'Sua redação foi salva. A correção por IA será feita assim que for ativada.', 'info')}<h2>${h(e.theme)}</h2>${e.text ? `<div class="essay-text">${h(e.text)}</div>` : '<p class="muted">Foto recebida. A IA vai ler a sua letra e corrigir.</p>'}</section>`;
    } else {
      const r = JSON.parse(e.result);
      const t = total(r);
      let marked = h(e.text);
      r.erros.forEach((er, i) => {
        const tr = h(er.trecho);
        if (tr && marked.includes(tr)) marked = marked.replace(tr, `<mark class="err" data-err="${i}" tabindex="0">${tr}</mark>`);
      });
      const crit = [
        ['Tema e proposta', r.tema],
        ['Estrutura dissertativa', r.estrutura],
        ['Coesão e coerência', r.coesao],
        ['Domínio da língua', r.lingua],
      ];
      const n = (v) => v.toFixed(1).replace('.', ',').replace(',0', '');
      body = `
        <section class="card rise essay-score"><div class="count gold-ring"><strong>${n(t)}</strong><span>de 40</span></div>
          <div><span class="eyebrow dark">NOTA ESTIMADA PELA IA</span><h2>${h(e.theme)}</h2><p class="muted tiny">${h(r.resumo)}</p><span class="tag ${t >= 20 ? 'green' : 'red'}">${t >= 20 ? 'acima do mínimo de 20' : 'abaixo do mínimo de 20'}</span></div></section>
        <section class="card rise">${crit.map(([nm, v]) => `<div class="sbar"><span class="sbar-top"><span>${nm}</span><strong>${n(v)} / 10</strong></span><span class="bar"><span class="${v / 10 >= 0.75 ? 'ok' : v / 10 >= 0.6 ? 'mid' : 'warn'}" style="width:${Math.round(v * 10)}%"></span></span></div>`).join('')}</section>
        <section class="card"><h2>Correção (${r.erros.length})</h2><p class="tiny muted">${r.fromPhoto ? 'Este é o texto que a IA leu da sua foto. Se alguma palavra saiu diferente do que você escreveu, é dúvida de leitura da letra, não erro seu. ' : ''}Toque nos trechos marcados para ver a correção.</p>
          <div class="essay-text">${marked}</div>
          <div class="err-list-box">${r.erros.map((er, i) => `<div class="err-item" data-err-item="${i}"><span class="tag red">${h(er.tipo)}</span><p><s>${h(er.trecho)}</s> → <strong class="ok-text">${h(er.correcao)}</strong></p><p class="tiny">${h(er.explicacao)}</p></div>`).join('')}</div></section>
        <section class="card dark"><h2>${r.melhorias.length} ajustes para a próxima</h2><ol class="tips">${r.melhorias.map((m) => `<li>${h(m)}</li>`).join('')}</ol></section>
        <p class="tiny muted">Nota estimada pela IA com base nos critérios de correção do edital. Não é a nota oficial da banca.</p>`;
    }
    await render(ctx, { title: 'Redação', active: 'redacao', header: topbar('Correção da redação', { back: '/pmsp/redacao' }), body });
  });
};
