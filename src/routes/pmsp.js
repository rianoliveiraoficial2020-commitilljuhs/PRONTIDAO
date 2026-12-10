'use strict';

// Área da PM-SP (Soldado PM de 2ª Classe) e telas comuns aos concursos: escolha (Plano Completo) e edital.
// A PM-SP usa tabelas próprias (pmsp_*): nada daqui aparece no app da Polícia Penal PE, e vice-versa.
const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const { html, redirect } = require('../http');
const { publicPage, pmspPage, h, icon, flash, csrfField, brDate, topbar } = require('../views/layout');
const { guard, guardPmsp, page } = require('./common');
const contests = require('../contests');
const trial = require('../services/trial');
const mocksvc = require('../services/mock');
const { dayKey, startOfDay } = require('../services/stats');

const { PMSP_SUBJECTS, PMSP_TAF } = contests;
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const DAY = 86400000;
const COLORS = { portugues: '#2846B8', matematica: '#1E8E5A', gerais: '#B25E00', informatica: '#7A3FB8', administracao: '#A93226' };
const subjName = (id) => (PMSP_SUBJECTS.find((s) => s.id === id) || { name: id }).name;
const { LEVELS, KINDS } = mocksvc;

function daysUntil(key) {
  const t = Date.parse(`${key}T12:00:00Z`);
  return Number.isFinite(t) ? Math.max(0, Math.ceil((t - Date.now()) / DAY)) : 0;
}

function bar(pct, c) {
  return `<div class="pbar"><i data-pct="${pct}" style="--c:${c}"></i></div>`;
}

async function hasBoth(ctx) {
  if (ctx.user.isAdmin) return true;
  return (await auth.contestsOf(ctx.user.id)).length > 1;
}

async function render(ctx, opts) {
  html(ctx.res, pmspPage({ csrf: ctx.csrf, user: ctx.user, both: await hasBoth(ctx), ...opts }));
}

const disclaimer = '<p class="tiny muted center" style="margin-top:18px">Preparação independente. Não temos vínculo com a Polícia Militar do Estado de São Paulo, com a VUNESP nem com o governo do estado.</p>';

// ---------- Edital (mesma tela nos dois concursos) ----------
function editalBody(c, extra) {
  const safe = (u) => (/^https:\/\//.test(u) ? u : '');
  const editalUrl = safe(c.edital_url);
  const bancaUrl = safe(c.banca_url);
  const retif = c.retif.length
    ? c.retif
        .map(
          (r) => `<li class="mini-item" style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #F1F3F8">
            <span style="flex:1"><strong>${h(r.titulo || 'Retificação')}</strong>${r.data ? `<br><span class="tiny muted">${h(brDate(r.data))}</span>` : ''}</span>
            ${safe(r.url) ? `<a class="btn btn-ghost btn-sm" href="${h(r.url)}" target="_blank" rel="noopener">Abrir</a>` : ''}</li>`
        )
        .join('')
    : '<li class="tiny muted" style="list-style:none">Nenhuma retificação publicada até agora. Quando sair, ela aparece aqui.</li>';
  return `
    <section class="card rise">
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">
        <span class="subj-ic" style="--c:#A93226">${icon('doc', 24)}</span>
        <div><strong style="color:var(--navy)">${h(c.edital_nome)}</strong><br><span class="tiny muted">${h(c.name)} · ${h(c.cargo)} · banca ${h(c.banca)}</span></div>
      </div>
      ${editalUrl ? `<a class="btn btn-primary block" href="${h(editalUrl)}" target="_blank" rel="noopener">${icon('doc', 18)} Abrir edital oficial</a>` : '<p class="tiny muted">O link oficial do edital está sendo cadastrado.</p>'}
      ${bancaUrl ? `<a class="btn btn-ghost block" style="margin-top:8px" href="${h(bancaUrl)}" target="_blank" rel="noopener">Página do concurso na banca</a>` : ''}
    </section>
    <section class="card rise" style="animation-delay:.05s">
      <h2>Datas importantes</h2>
      <ul class="checks" style="list-style:none;padding:0;margin:0;display:grid;gap:8px">
        <li style="display:flex;justify-content:space-between;gap:8px"><span>Inscrições</span><strong>${brDate(c.insc_inicio)} a ${brDate(c.insc_fim)}</strong></li>
        <li style="display:flex;justify-content:space-between;gap:8px"><span>Prova objetiva${c.id === 'pmsp' ? ' e redação' : ''}</span><strong>${brDate(c.prova)}</strong></li>
        <li style="display:flex;justify-content:space-between;gap:8px" class="muted"><span>Demais etapas</span><span>conforme o edital</span></li>
      </ul>
    </section>
    <section class="card rise" style="animation-delay:.1s">
      <h2>Retificações</h2>
      <ul style="padding:0;margin:0">${retif}</ul>
    </section>
    ${extra || ''}
    <p class="tiny muted center">Os botões abrem os documentos no site oficial. Se houver diferença, vale sempre o edital publicado e suas retificações.</p>`;
}

module.exports = function (route) {
  // ---------- Escolha do concurso (só Plano Completo) ----------
  route('GET', '/escolher', async (ctx) => {
    if (!ctx.user) return redirect(ctx.res, '/entrar');
    const list = ctx.user.isAdmin ? ['pppe', 'pmsp'] : await auth.contestsOf(ctx.user.id);
    if (list.length === 0) return redirect(ctx.res, '/planos');
    if (list.length === 1) return redirect(ctx.res, list[0] === 'pmsp' ? '/pmsp' : '/app');
    const pp = await contests.info('pppe');
    const pm = await contests.info('pmsp');
    const card = (c, ic) => `<a class="subj-card rise" style="--c:${c.id === 'pmsp' ? '#B25E00' : '#2846B8'}" href="/escolher/${c.id}">
        <span class="subj-ic big">${icon(ic, 26)}</span>
        <span class="subj-body"><strong>${h(c.short)}</strong><span class="muted tiny">${h(c.cargo)} · ${h(c.banca)}</span><span class="tiny">Prova em ${brDate(c.prova)} · faltam ${daysUntil(c.prova)} dias</span></span>
        <span class="subj-count">${icon('arrow', 18)}</span></a>`;
    html(
      ctx.res,
      publicPage({
        title: 'Escolha o concurso',
        csrf: ctx.csrf,
        body: `<main class="wrap narrow section"><p class="eyebrow">PLANO COMPLETO</p><h1 class="section-title" style="text-align:left">Qual concurso você vai estudar agora?</h1>
          <p class="muted">Seu plano inclui os dois. Cada um tem plano, questões, simulados e desempenho separados.</p>
          <div class="subj-grid">${card(pp, 'target')}${card(pm, 'medal')}</div></main>`,
      })
    );
  });

  route('GET', '/escolher/:c', async (ctx) => {
    if (!ctx.user) return redirect(ctx.res, '/entrar');
    const c = ctx.params.c === 'pmsp' ? 'pmsp' : 'pppe';
    if (!ctx.user.isAdmin && !(await auth.activeEntitlement(ctx.user.id, c))) return redirect(ctx.res, '/escolher');
    ctx.res.setHeader('Set-Cookie', `oa_concurso=${c}; Path=/; Max-Age=43200; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
    redirect(ctx.res, c === 'pmsp' ? '/pmsp' : '/app');
  });

  // ---------- Edital da Polícia Penal PE ----------
  route('GET', '/app/edital', async (ctx) => {
    if (!(await guard(ctx))) return;
    const c = await contests.info('pppe');
    page(ctx, {
      title: 'Edital',
      active: 'edital',
      header: topbar('Edital do concurso', { back: '/app' }),
      body: editalBody(c, `<a class="subj-card rise" style="--c:#2846B8" href="/app/materiais"><span class="subj-ic">${icon('book', 22)}</span><span class="subj-body"><strong>Conteúdo por disciplina</strong><span class="muted tiny">Resumos organizados conforme o edital</span></span><span class="subj-count">${icon('arrow', 18)}</span></a>`),
    });
  });

  // ---------- PM-SP: início ----------
  route('GET', '/pmsp', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const c = await contests.info('pmsp');
    const days = daysUntil(c.prova);
    const uid = ctx.user.id;
    const published = Number((await db.get("SELECT COUNT(*) AS n FROM pmsp_questions WHERE status = 'published'")).n) || 0;
    const tot = await db.get('SELECT COUNT(*) AS n, SUM(correct) AS ok FROM pmsp_answers WHERE user_id = ?', [uid]);
    const today = Number((await db.get('SELECT COUNT(*) AS n FROM pmsp_answers WHERE user_id = ? AND created_at >= ?', [uid, startOfDay()])).n) || 0;
    const mocks = Number((await db.get('SELECT COUNT(*) AS n FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NOT NULL AND COALESCE(kind, \'\') <> \'diagnostico\'', [uid])).n) || 0;
    const tafToday = await db.get('SELECT id FROM pmsp_taf WHERE user_id = ? AND day = ? LIMIT 1', [uid, dayKey()]);
    const per = Object.fromEntries((await db.all('SELECT q.subject_id AS s, COUNT(*) AS n, SUM(a.correct) AS ok FROM pmsp_answers a JOIN pmsp_questions q ON q.id = a.question_id WHERE a.user_id = ? GROUP BY q.subject_id', [uid])).map((r) => [r.s, r]));
    const n = Number(tot.n) || 0;
    const acc = n ? Math.round((Number(tot.ok) / n) * 100) : null;
    const goal = ctx.trial ? trial.trialLimits.questions : 20;
    const diagnosed = await db.get("SELECT id FROM pmsp_mocks WHERE user_id = ? AND kind = 'diagnostico' AND finished_at IS NOT NULL LIMIT 1", [uid]);
    // Disciplina que mais pede atenção: menor acerto com pelo menos 5 respostas, ou a de maior peso ainda sem treino.
    const weak = PMSP_SUBJECTS.map((s) => ({ s, r: per[s.id] })).sort((a, b) => {
      const pa = a.r && a.r.n >= 5 ? a.r.ok / a.r.n : -1 + a.s.n / 100;
      const pb = b.r && b.r.n >= 5 ? b.r.ok / b.r.n : -1 + b.s.n / 100;
      return pa - pb;
    })[0].s;
    const readMats = new Set((await db.all("SELECT material_id FROM material_reads WHERE user_id = ? AND material_id LIKE 'pmsp-%'", [uid])).map((r) => r.material_id));
    const allMats = require('./pmsp-resumos').MATS;
    const nextMat = allMats.find((m) => !readMats.has(m.id) && m.subject !== 'estrategia' && (!ctx.trial || trial.materialOpen(m, allMats)));
    const tasks = [
      { t: `Resolver ${goal} questões`, sub: `${Math.min(today, goal)} de ${goal} hoje`, href: '/pmsp/questoes', done: today >= goal },
      { t: `Reforçar ${weak.name}`, sub: `${weak.n} questões na prova`, href: `/pmsp/questoes?d=${weak.id}`, done: false },
      { t: 'Registrar um treino do TAF', sub: 'Corrida, barra ou abdominal', href: '/pmsp/taf', done: Boolean(tafToday) },
      nextMat ? { t: `Ler: ${nextMat.title}`, sub: `Resumo · ${nextMat.minutes} min`, href: `/pmsp/resumos/ler/${nextMat.id}`, done: false } : { t: 'Revisar um resumo', sub: 'Você já leu todos', href: '/pmsp/resumos', done: true },
      { t: 'Refazer o caderno de erros', sub: 'Revise o que você errou', href: '/pmsp/caderno', done: false },
    ];
    const inscOpen = daysUntil(c.insc_fim) > 0 || dayKey() === c.insc_fim;
    await render(ctx, {
      title: 'PM-SP',
      active: 'inicio',
      header: `<header class="hero-app hero-home">
        <div class="hero-row"><img src="/static/logo.png" alt="Operação Aprovação" width="120" height="45" class="hero-logo">
          <span class="countdown"><b data-count="${days}">${days}</b><small>${days === 1 ? 'dia' : 'dias'} até a prova</small></span></div>
        <span class="briefing">${icon('medal', 14)} PM-SP · ${h(c.cargo)}</span>
        <h1>Olá, ${h(String(ctx.user.name || '').split(' ')[0])}</h1>
        <p class="order">Prova objetiva e redação em ${brDate(c.prova)}. Foco no que mais pesa: Português e Matemática.</p>
        <a class="btn btn-gold btn-sm" href="/pmsp/edital" style="align-self:flex-start">${icon('doc', 16)} Edital</a>
      </header>`,
      body: `${inscOpen ? flash(`Inscrições abertas até ${brDate(c.insc_fim)} no site da VUNESP. Já fez a sua?`, 'info') : ''}
        ${published ? '' : `<section class="card"><h2>Banco de questões em preparação</h2><p class="muted">As questões inéditas da PM-SP estão sendo cadastradas por disciplina. Enquanto isso, veja o conteúdo do edital e comece o TAF.</p></section>`}
        ${diagnosed ? '' : `<a class="subj-card rise" style="--c:#8A5A00" href="/pmsp/diagnostico"><span class="subj-ic">${icon('star', 22)}</span><span class="subj-body"><strong>Comece pelo diagnóstico</strong><span class="muted tiny">20 questões para saber onde focar primeiro</span></span><span class="subj-count">${icon('arrow', 18)}</span></a>`}
        <div class="quick">
          <a class="quick-tile q-blue rise" href="/pmsp/resumos"><span class="qi">${icon('book', 24)}</span><strong>Resumos</strong><span>34 resumos do edital</span></a>
          <a class="quick-tile q-gold rise" href="/pmsp/questoes"><span class="qi">${icon('target', 24)}</span><strong>Questões</strong><span>${today} hoje</span></a>
          <a class="quick-tile q-red rise" href="/pmsp/simulado"><span class="qi">${icon('timer', 24)}</span><strong>Simulado</strong><span>Por nível e completo</span></a>
          <a class="quick-tile q-green rise" href="/pmsp/taf"><span class="qi">${icon('run', 24)}</span><strong>TAF</strong><span>Índices do edital</span></a>
        </div>
        <a class="subj-card rise" style="--c:#13213D" href="/pmsp/tutor"><span class="subj-ic">${icon('chat', 22)}</span><span class="subj-body"><strong>Tutor IA</strong><span class="muted tiny">Tire dúvidas da matéria, da redação e do TAF</span></span><span class="subj-count">${icon('arrow', 18)}</span></a>
        <section class="card stats-card rise"><div class="kpis">
          <div><strong data-count="${n}">${n}</strong><span>questões feitas</span></div>
          <div><strong>${acc === null ? '–' : acc + '%'}</strong><span>acerto geral</span></div>
          <div><strong data-count="${mocks}">${mocks}</strong><span>simulados</span></div>
        </div></section>
        <section class="card rise"><div class="card-head"><h2>Missão de hoje</h2></div>
          <ul class="tasks">${tasks.map((t) => `<li class="task${t.done ? ' done' : ''}"><span class="tick" aria-hidden="true">${t.done ? icon('check', 16) : ''}</span><a href="${h(t.href)}" class="task-body"><span class="task-title">${h(t.t)}</span><span class="task-sub">${h(t.sub)}</span></a></li>`).join('')}</ul></section>
        <section class="card rise"><div class="card-head"><h2>Desempenho por disciplina</h2><span class="tiny muted">questões na prova</span></div>
          ${PMSP_SUBJECTS.map((s) => {
            const r = per[s.id];
            const p = r && r.n ? Math.round((r.ok / r.n) * 100) : 0;
            return `<a href="/pmsp/questoes?d=${s.id}" style="display:block;text-decoration:none;color:inherit;margin:10px 0">
              <span style="display:flex;justify-content:space-between;gap:8px"><strong style="font-size:14px">${h(s.name)}</strong><span class="tiny muted">${r ? `${p}% · ${r.n} feitas` : 'sem treino'} · ${s.n} na prova</span></span>${bar(p, COLORS[s.id])}</a>`;
          }).join('')}
        </section>${disclaimer}`,
    });
  });

  route('GET', '/pmsp/edital', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const c = await contests.info('pmsp');
    const estrutura = `<section class="card rise" style="animation-delay:.15s"><h2>Como é a prova</h2>
      <p class="muted tiny">Parte I · prova objetiva: 60 questões de 5 alternativas, 1 ponto cada. Parte II · redação dissertativo-argumentativa, nota de 0 a 40 (até 30 linhas). As duas partes no mesmo dia, 5 horas no total.</p>
      ${PMSP_SUBJECTS.map((s) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #F1F3F8"><span>${h(s.name)}</span><strong>${s.n}</strong></div>`).join('')}
      <p class="tiny" style="margin-top:10px"><b>Para seguir no concurso:</b> pelo menos 30 de 60 na objetiva e 20 de 40 na redação. A redação só é corrigida para quem atinge o mínimo da objetiva.</p>
      <a class="btn btn-ghost block" href="/pmsp/disciplinas">Conteúdo programático por disciplina</a></section>`;
    await render(ctx, { title: 'Edital PM-SP', active: 'edital', header: topbar('Edital do concurso', { back: '/pmsp' }), body: editalBody(c, estrutura) + disclaimer });
  });

  route('GET', '/pmsp/disciplinas', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const uid = ctx.user.id;
    const per = Object.fromEntries((await db.all('SELECT q.subject_id AS s, COUNT(*) AS n, SUM(a.correct) AS ok FROM pmsp_answers a JOIN pmsp_questions q ON q.id = a.question_id WHERE a.user_id = ? GROUP BY q.subject_id', [uid])).map((r) => [r.s, r]));
    const bank = Object.fromEntries((await db.all("SELECT subject_id AS s, COUNT(*) AS n FROM pmsp_questions WHERE status = 'published' GROUP BY subject_id")).map((r) => [r.s, Number(r.n)]));
    await render(ctx, {
      title: 'Disciplinas',
      active: 'disciplinas',
      header: topbar('Disciplinas do edital', { right: `<a class="btn btn-gold btn-sm" href="/pmsp/edital">${icon('doc', 16)} Edital</a>` }),
      body: `<p class="muted">Conteúdo da prova objetiva conforme o Anexo do edital DP-4/321/26.</p>
        ${PMSP_SUBJECTS.map((s, i) => {
          const r = per[s.id];
          const p = r && r.n ? Math.round((r.ok / r.n) * 100) : 0;
          return `<section class="card rise" style="animation-delay:${i * 0.04}s;border-left:4px solid ${COLORS[s.id]}">
            <div class="card-head"><h2>${h(s.name)}</h2><span class="tag">${s.n} questões</span></div>
            <p class="tiny muted">${r ? `Seu acerto: ${p}% em ${r.n} questões` : 'Você ainda não treinou esta disciplina'} · ${bank[s.id] || 0} questões no banco</p>${bar(p, COLORS[s.id])}
            <details style="margin:10px 0"><summary class="tiny" style="cursor:pointer;font-weight:600">Ver os ${s.topics.length} assuntos do edital</summary><ul class="tiny" style="margin:8px 0 0;padding-left:18px">${s.topics.map((t) => `<li>${h(t)}</li>`).join('')}</ul></details>
            <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-ghost btn-sm" href="/pmsp/resumos/d/${s.id}">${icon('book', 16)} Ler resumos</a><a class="btn btn-primary btn-sm" href="/pmsp/questoes?d=${s.id}">Praticar ${h(s.name)} ${icon('arrow', 16)}</a></div></section>`;
        }).join('')}
        <section class="card"><h2>Redação</h2><p class="muted tiny">Texto dissertativo-argumentativo a partir de textos de apoio, até 30 linhas. Critérios: tema, estrutura, língua e coesão. Nota zero em fuga ao tema, menos de 8 linhas autorais ou cópia dos textos de apoio.</p></section>${disclaimer}`,
    });
  });

  // ---------- PM-SP: questões ----------
  const qsOf = (d, n) => {
    const s = new URLSearchParams();
    if (d) s.set('d', d);
    if (n) s.set('n', String(n));
    return s.toString() ? `?${s}` : '';
  };
  const validSubject = (v) => (PMSP_SUBJECTS.some((s) => s.id === v) ? v : '');
  const validLevel = (v) => (LEVELS[Number(v)] ? Number(v) : 0);

  function questionHtml(ctx, q, opts = {}) {
    const options = JSON.parse(q.options);
    const answered = opts.chosen !== undefined;
    const right = answered && opts.chosen === q.correct;
    const optHtml = options
      .map((o, i) => {
        if (!answered) return `<button class="option" type="submit" name="chosen" value="${i}"><span class="letter">${LETTERS[i]}</span><span>${h(o)}</span></button>`;
        let cls = 'option';
        let tag = '';
        if (i === q.correct) {
          cls += ' right';
          tag = `<strong class="opt-tag ok">${i === opts.chosen ? 'Sua resposta · correta' : 'Correta'}</strong>`;
        } else if (i === opts.chosen) {
          cls += ' wrong';
          tag = '<strong class="opt-tag bad">Sua resposta</strong>';
        } else cls += ' dim';
        return `<div class="${cls}"><span class="letter">${LETTERS[i]}</span><span>${h(o)} ${tag}</span></div>`;
      })
      .join('');
    const d = qsOf(opts.d, opts.n);
    return `<article class="q-card">
      <div class="q-meta"><span class="tag">${h(subjName(q.subject_id))}</span><span class="tag">${h(LEVELS[q.level] || '')}</span><span class="muted">${h(q.topic)}</span></div>
      <p class="tiny muted" style="margin:0 0 6px">Questão inédita · elaborada para treino</p>
      <p class="q-statement pm-statement">${h(q.statement)}</p>
      ${answered ? `<div class="options">${optHtml}</div>` : `<form method="post" action="/pmsp/questoes/responder${d}" class="options">${csrfField(ctx.csrf)}<input type="hidden" name="qid" value="${h(q.id)}">${optHtml}</form>`}
      ${
        answered
          ? `<section class="card feedback ${right ? 'ok' : 'bad shake'} reveal"><div class="fb-top"><h2>${right ? 'Isso aí, você acertou!' : 'Não foi dessa vez'}</h2></div><p class="pm-statement">${h(q.explanation)}</p>
             ${right ? '' : `<div class="ai-box" data-ai-explain="${h(q.id)}" data-chosen="${opts.chosen}" data-endpoint="/api/pmsp/explicar"><button type="button" class="btn btn-dark btn-sm" data-ai-btn>${icon('star', 18)} Explicar meu erro com IA</button><div class="ai-text" hidden></div></div>`}</section>
             <div class="q-actions"><a class="btn btn-primary" href="/pmsp/questoes${d}">Próxima questão ${icon('arrow', 18)}</a></div>`
          : ''
      }
    </article>`;
  }

  function subjectFilter(cur, level) {
    return `<form method="get" class="inline-form filters"><label class="sr" for="d">Disciplina</label>
      <select id="d" name="d" data-autosubmit><option value="">Todas as disciplinas</option>${PMSP_SUBJECTS.map((s) => `<option value="${s.id}"${s.id === cur ? ' selected' : ''}>${h(s.name)}</option>`).join('')}</select>
      <label class="sr" for="n">Nível</label>
      <select id="n" name="n" data-autosubmit><option value="">Todos os níveis</option>${Object.entries(LEVELS).map(([v, name]) => `<option value="${v}"${Number(v) === level ? ' selected' : ''}>${name}</option>`).join('')}</select>
      <noscript><button class="btn btn-sm">Filtrar</button></noscript></form>`;
  }

  const lockedQuestions = () => `<section class="card empty"><div class="offer-lock">${icon('lock', 32)}</div><h2>Você usou as ${trial.trialLimits.questions} questões do teste</h2>
      <p class="muted">As demais questões comentadas fazem parte do acesso completo. Seu progresso continua salvo.</p><button type="button" class="btn btn-gold block" data-lock>Liberar todas as questões</button></section>`;

  route('GET', '/pmsp/questoes', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const d = validSubject(ctx.query.d);
    const n = validLevel(ctx.query.n);
    const used = ctx.trial ? await trial.questionsUsed(ctx.user.id) : 0;
    if (ctx.trial && used >= trial.trialLimits.questions) {
      return render(ctx, { title: 'Questões PM-SP', active: 'questoes', header: topbar('Questões PM-SP'), body: lockedQuestions() });
    }
    const where = "q.status = 'published'" + (d ? ' AND q.subject_id = ?' : '') + (n ? ' AND q.level = ?' : '');
    const params = [...(d ? [d] : []), ...(n ? [n] : [])];
    let q = await db.get(`SELECT q.* FROM pmsp_questions q WHERE ${where} AND q.id NOT IN (SELECT question_id FROM pmsp_answers WHERE user_id = ?) ORDER BY q.created_at LIMIT 1`, [...params, ctx.user.id]);
    let again = false;
    if (!q) {
      // Já respondeu todas: volta nas que errou por último.
      q = await db.get(`SELECT q.* FROM pmsp_questions q JOIN pmsp_answers a ON a.question_id = q.id AND a.user_id = ? WHERE ${where} AND a.correct = 0 ORDER BY a.created_at LIMIT 1`, [ctx.user.id, ...params]);
      again = Boolean(q);
    }
    await render(ctx, {
      title: 'Questões PM-SP',
      active: 'questoes',
      header: topbar('Questões PM-SP'),
      body: `${subjectFilter(d, n)}${ctx.trial ? `<p class="tiny muted">Teste grátis: ${used} de ${trial.trialLimits.questions} questões usadas.</p>` : ''}${again ? flash('Você já resolveu todas desta seleção. Agora são as que você errou.', 'info') : ''}
        ${q ? questionHtml(ctx, q, { d, n }) : `<section class="card empty"><h2>Sem questões aqui por enquanto</h2><p class="muted">Não há questão pendente nesta seleção. Troque a disciplina ou o nível.</p><a class="btn btn-ghost" href="/pmsp/disciplinas">Ver conteúdo do edital</a></section>`}`,
    });
  });

  route('GET', '/pmsp/questoes/q/:id', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const q = await db.get("SELECT * FROM pmsp_questions WHERE id = ? AND status = 'published'", [ctx.params.id]);
    if (!q) return redirect(ctx.res, '/pmsp/caderno');
    const blocked = ctx.trial && (await trial.questionsUsed(ctx.user.id)) >= trial.trialLimits.questions;
    await render(ctx, { title: 'Refazer questão', active: 'questoes', header: topbar('Refazer questão', { back: '/pmsp/caderno' }), body: blocked ? lockedQuestions() : questionHtml(ctx, q, {}) });
  });

  route('POST', '/pmsp/questoes/responder', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const q = await db.get("SELECT * FROM pmsp_questions WHERE id = ? AND status = 'published'", [ctx.body.qid]);
    const chosen = Number(ctx.body.chosen);
    const d = validSubject(ctx.query.d);
    const n = validLevel(ctx.query.n);
    if (!q || !(chosen >= 0 && chosen <= 4)) return redirect(ctx.res, '/pmsp/questoes');
    if (ctx.trial && (await trial.questionsUsed(ctx.user.id)) >= trial.trialLimits.questions) return redirect(ctx.res, '/pmsp/questoes?oferta=questoes');
    await db.insert('pmsp_answers', { id: crypto.randomUUID(), user_id: ctx.user.id, question_id: q.id, chosen, correct: chosen === q.correct ? 1 : 0, context: 'practice', created_at: Date.now() });
    await render(ctx, { title: 'Questões PM-SP', active: 'questoes', header: topbar('Questões PM-SP'), body: questionHtml(ctx, q, { chosen, d, n }) });
  });

  // ---------- PM-SP: diagnóstico e simulados ----------
  const openMock = (uid) => db.get('SELECT * FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NULL ORDER BY started_at DESC LIMIT 1', [uid]);
  const mockName = (m) => (m.kind === 'disciplina' ? `Simulado de ${subjName(m.subject_id)}` : (KINDS[m.kind] || KINDS.completo).name);

  async function questionsByIds(ids) {
    const rows = ids.length ? await db.all(`SELECT * FROM pmsp_questions WHERE id IN (${ids.map(() => '?').join(', ')})`, ids) : [];
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    return ids.map((id) => byId[id] || null);
  }

  async function renderOpenMock(ctx, m) {
    const qs = (await questionsByIds(JSON.parse(m.question_ids)));
    const left = m.duration_min ? Math.max(0, Math.floor((Number(m.started_at) + m.duration_min * 60000 - Date.now()) / 1000)) : null;
    return render(ctx, {
      title: mockName(m),
      active: m.kind === 'diagnostico' ? 'diagnostico' : 'simulado',
      header: topbar(mockName(m)),
      body: `${left === null ? '<p class="muted tiny">Sem limite de tempo. Responda sem consultar, para o resultado mostrar onde você está de verdade.</p>' : `<div class="mock-timer"><span>${qs.length} questões</span><span>Tempo: <b data-mock-left="${left}">${Math.floor(left / 3600)}:${String(Math.floor((left % 3600) / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}</b></span></div>${left ? '' : flash('O tempo acabou. Entregue o simulado.', 'info')}`}
        <form method="post" action="/pmsp/simulado/${h(m.id)}/finalizar" class="form" data-pm-mock>${csrfField(ctx.csrf)}
        ${qs
          .map((q, i) =>
            q
              ? `<fieldset class="q-card" style="border:0;margin:0 0 14px"><legend class="q-meta"><span class="tag">${i + 1}. ${h(subjName(q.subject_id))}</span></legend>
            <p class="q-statement pm-statement">${h(q.statement)}</p>
            <div class="options">${JSON.parse(q.options).map((o, k) => `<label class="option" style="cursor:pointer"><input type="radio" name="r_${i}" value="${k}" style="margin-right:8px"><span class="letter">${LETTERS[k]}</span><span>${h(o)}</span></label>`).join('')}</div></fieldset>`
              : ''
          )
          .join('')}
        <button class="btn btn-gold block" type="submit">Entregar</button></form>
        ${ctx.trial ? '' : `<form method="post" action="/pmsp/simulado/${h(m.id)}/descartar" class="center">${csrfField(ctx.csrf)}<button class="btn btn-ghost btn-sm" type="submit">Descartar e voltar</button></form>`}`,
    });
  }

  async function startMock(ctx, kind, subjectId, back) {
    if (await openMock(ctx.user.id)) return redirect(ctx.res, '/pmsp/simulado');
    if (ctx.trial) {
      if (kind !== trial.trialLimits.mockKind && kind !== 'diagnostico') return redirect(ctx.res, '/pmsp/simulado?oferta=simulado');
      const done = Number((await db.get('SELECT COUNT(*) AS n FROM pmsp_mocks WHERE user_id = ? AND kind = ?', [ctx.user.id, kind])).n);
      if (done >= trial.trialLimits.mocks) return redirect(ctx.res, `${back}?oferta=simulado`);
    }
    const ids = await mocksvc.pick(ctx.user.id, kind, subjectId);
    if (ids.length < 5) return redirect(ctx.res, '/pmsp/simulado?erro=' + encodeURIComponent('Ainda não há questões suficientes para este simulado.'));
    await db.insert('pmsp_mocks', { id: crypto.randomUUID(), user_id: ctx.user.id, question_ids: JSON.stringify(ids), answers: null, started_at: Date.now(), finished_at: null, score: null, total: ids.length, kind, duration_min: KINDS[kind].minutes, subject_id: subjectId || null });
    redirect(ctx.res, back);
  }

  route('GET', '/pmsp/diagnostico', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const open = await openMock(ctx.user.id);
    if (open && open.kind === 'diagnostico') return renderOpenMock(ctx, open);
    const done = await db.get("SELECT id FROM pmsp_mocks WHERE user_id = ? AND kind = 'diagnostico' AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 1", [ctx.user.id]);
    await render(ctx, {
      title: 'Diagnóstico',
      active: 'diagnostico',
      header: topbar('Diagnóstico', { back: '/pmsp' }),
      body: `<section class="card rise"><span class="eyebrow dark">COMECE POR AQUI</span><h2>Descubra onde focar primeiro</h2>
          <p class="muted">20 questões das 5 disciplinas, na proporção da prova. Sem cronômetro. No final você vê seu acerto por matéria e o que revisar.</p>
          ${
            done
              ? `<a class="btn btn-primary block" href="/pmsp/simulado/${h(done.id)}/resultado">Ver meu resultado</a>`
              : open
                ? '<a class="btn btn-primary block" href="/pmsp/simulado">Termine o simulado aberto primeiro</a>'
                : `<form method="post" action="/pmsp/simulado/iniciar">${csrfField(ctx.csrf)}<input type="hidden" name="kind" value="diagnostico"><button class="btn btn-gold block" type="submit">Começar diagnóstico</button></form>`
          }
          <a class="btn btn-ghost block" style="margin-top:8px" href="/pmsp">Ir para o início</a></section>`,
    });
  });

  route('GET', '/pmsp/simulado', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const open = await openMock(ctx.user.id);
    if (open) return renderOpenMock(ctx, open);
    const hist = await db.all('SELECT * FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 15', [ctx.user.id]);
    const start = (kind, title, sub) => `<form method="post" action="/pmsp/simulado/iniciar">${csrfField(ctx.csrf)}<input type="hidden" name="kind" value="${kind}">
        <button class="kind-card" type="submit"><span><strong>${title}</strong><span class="tiny muted">${sub}</span></span>${icon('arrow', 18)}</button></form>`;
    const locked = (title, sub) => `<button type="button" class="kind-card locked" data-lock><span><strong>${title}</strong><span class="tiny muted">${sub}</span></span>${icon('lock', 18)}</button>`;
    const list = [
      ['nivel1', 'Nível 1 · Básico', '20 questões fáceis · 50 min'],
      ['nivel2', 'Nível 2 · Intermediário', '30 questões fáceis e médias · 1h15'],
      ['nivel3', 'Nível 3 · Avançado', '30 questões médias e difíceis · 1h15'],
      ['completo', 'Simulado completo VUNESP', '60 questões na proporção do edital · 3h'],
    ];
    const cards = ctx.trial
      ? start(trial.trialLimits.mockKind, 'Nível 1 · Básico (teste grátis)', '10 questões fáceis · 25 min') + list.slice(1).map(([, t, s]) => locked(t, s)).join('')
      : list.map(([k, t, s]) => start(k, t, s)).join('');
    const bySubject = ctx.trial
      ? locked('Simulado por disciplina', '20 questões de uma matéria · 1h')
      : `<form method="post" action="/pmsp/simulado/iniciar" class="form card">${csrfField(ctx.csrf)}<input type="hidden" name="kind" value="disciplina">
          <label class="field"><span>Simulado por disciplina · 20 questões · 1h</span><select name="subject">${PMSP_SUBJECTS.map((s) => `<option value="${s.id}">${h(s.name)}</option>`).join('')}</select></label>
          <button class="btn btn-primary block" type="submit">Começar</button></form>`;
    await render(ctx, {
      title: 'Simulados PM-SP',
      active: 'simulado',
      header: topbar('Simulados PM-SP'),
      body: `${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
        <div class="kind-list">${cards}${bySubject}</div>
        <p class="tiny muted">Para seguir no concurso é preciso fazer pelo menos 30 de 60 pontos na objetiva.</p>
        <section class="card"><h2>Seus resultados</h2>${
          hist.length
            ? hist.map((m) => `<a href="/pmsp/simulado/${h(m.id)}/resultado" style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #F1F3F8;color:inherit;text-decoration:none"><span>${h(mockName(m))}<br><span class="tiny muted">${brDate(dayKey(Number(m.finished_at)))}</span></span><strong>${m.score}/${m.total} · ${Math.round((m.score / m.total) * 100)}%</strong></a>`).join('')
            : '<p class="muted tiny">Nenhum simulado feito ainda.</p>'
        }</section>`,
    });
  });

  route('POST', '/pmsp/simulado/iniciar', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const kind = KINDS[ctx.body.kind] ? ctx.body.kind : 'completo';
    const subject = kind === 'disciplina' ? validSubject(ctx.body.subject) : '';
    if (kind === 'disciplina' && !subject) return redirect(ctx.res, '/pmsp/simulado');
    return startMock(ctx, kind, subject, kind === 'diagnostico' ? '/pmsp/diagnostico' : '/pmsp/simulado');
  });

  route('POST', '/pmsp/simulado/:id/descartar', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    // No teste grátis não dá para descartar e sortear outro.
    if (!ctx.trial) await db.run('DELETE FROM pmsp_mocks WHERE id = ? AND user_id = ? AND finished_at IS NULL', [ctx.params.id, ctx.user.id]);
    redirect(ctx.res, '/pmsp/simulado');
  });

  route('POST', '/pmsp/simulado/:id/finalizar', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const m = await db.get('SELECT * FROM pmsp_mocks WHERE id = ? AND user_id = ? AND finished_at IS NULL', [ctx.params.id, ctx.user.id]);
    if (!m) return redirect(ctx.res, '/pmsp/simulado');
    const qs = await questionsByIds(JSON.parse(m.question_ids));
    const now = Date.now();
    const answers = qs.map((q, i) => {
      const v = ctx.body[`r_${i}`];
      const chosen = v === undefined || v === '' ? null : Number(v);
      return q && chosen !== null && chosen >= 0 && chosen <= 4 ? chosen : null;
    });
    const score = qs.filter((q, i) => q && answers[i] === q.correct).length;
    // Fecha antes de gravar as respostas: um segundo envio do mesmo formulário não conta duas vezes.
    const closed = await db.run('UPDATE pmsp_mocks SET answers = ?, finished_at = ?, score = ? WHERE id = ? AND finished_at IS NULL', [JSON.stringify(answers), now, score, m.id]);
    if (closed.changes) {
      for (let i = 0; i < qs.length; i++) {
        if (!qs[i] || answers[i] === null) continue;
        await db.insert('pmsp_answers', { id: crypto.randomUUID(), user_id: ctx.user.id, question_id: qs[i].id, chosen: answers[i], correct: answers[i] === qs[i].correct ? 1 : 0, context: 'mock', created_at: now + i });
      }
    }
    redirect(ctx.res, `/pmsp/simulado/${m.id}/resultado`);
  });

  route('GET', '/pmsp/simulado/:id/resultado', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const m = await db.get('SELECT * FROM pmsp_mocks WHERE id = ? AND user_id = ? AND finished_at IS NOT NULL', [ctx.params.id, ctx.user.id]);
    if (!m) return redirect(ctx.res, '/pmsp/simulado');
    const qs = await questionsByIds(JSON.parse(m.question_ids));
    const answers = JSON.parse(m.answers || '[]');
    const per = {};
    const wrong = [];
    qs.forEach((q, i) => {
      if (!q) return;
      per[q.subject_id] = per[q.subject_id] || { n: 0, ok: 0, topics: new Set() };
      per[q.subject_id].n++;
      if (answers[i] === q.correct) per[q.subject_id].ok++;
      else {
        per[q.subject_id].topics.add(q.topic);
        wrong.push({ q, i, chosen: answers[i] });
      }
    });
    const pct = Math.round((m.score / m.total) * 100);
    const weak = PMSP_SUBJECTS.filter((s) => per[s.id] && per[s.id].ok < per[s.id].n).sort((a, b) => per[a.id].ok / per[a.id].n - per[b.id].ok / per[b.id].n);
    const diag = m.kind === 'diagnostico';
    await render(ctx, {
      title: diag ? 'Resultado do diagnóstico' : 'Resultado do simulado',
      active: diag ? 'diagnostico' : 'simulado',
      header: topbar(diag ? 'Seu diagnóstico' : mockName(m), { back: diag ? '/pmsp' : '/pmsp/simulado' }),
      body: `<section class="card result-hero"><h2>${m.score} de ${m.total} · ${pct}%</h2>
          <p class="muted">${pct >= 50 ? 'Acima dos 50% exigidos na prova objetiva. Agora é subir a margem.' : 'Abaixo dos 50% exigidos na prova objetiva. Comece pelas disciplinas com menor acerto.'}</p></section>
        <section class="card"><h2>Acertos por disciplina</h2>${PMSP_SUBJECTS.filter((s) => per[s.id])
          .map((s) => `<div style="margin:10px 0"><span style="display:flex;justify-content:space-between"><strong style="font-size:14px">${h(s.name)}</strong><span class="tiny">${per[s.id].ok}/${per[s.id].n}</span></span>${bar(Math.round((per[s.id].ok / per[s.id].n) * 100), COLORS[s.id])}</div>`)
          .join('')}</section>
        ${
          weak.length
            ? `<section class="card"><h2>O que revisar</h2>${weak
                .slice(0, 3)
                .map((s, k) => `<p style="margin:10px 0"><strong>${k + 1}. ${h(s.name)}</strong><br><span class="tiny muted">${h([...per[s.id].topics].join(' · '))}</span><br><a class="tiny" href="/pmsp/resumos/d/${s.id}">Ler resumos</a> · <a class="tiny" href="/pmsp/questoes?d=${s.id}">Treinar</a></p>`)
                .join('')}</section>
              <section class="card"><h2>Questões que você errou ou pulou (${wrong.length})</h2>${wrong
                .map(({ q, i, chosen }) => {
                  const o = JSON.parse(q.options);
                  return `<details style="margin:8px 0;border-bottom:1px solid #F1F3F8;padding-bottom:8px"><summary style="cursor:pointer">${i + 1}. ${h(subjName(q.subject_id))} · ${h(q.topic)}</summary>
                    <p class="pm-statement">${h(q.statement)}</p>
                    <p class="tiny">${chosen === null || chosen === undefined ? 'Você não respondeu.' : `Sua resposta: ${LETTERS[chosen]}) ${h(o[chosen])}`}<br><strong>Correta: ${LETTERS[q.correct]}) ${h(o[q.correct])}</strong></p>
                    <p class="tiny pm-statement">${h(q.explanation)}</p></details>`;
                })
                .join('')}</section>`
            : '<section class="card success-banner">Você acertou tudo. Suba de nível.</section>'
        }
        ${diag ? '<a class="btn btn-gold block" href="/pmsp">Ir para o meu início</a>' : '<a class="btn btn-primary block" href="/pmsp/simulado">Voltar aos simulados</a>'}`,
    });
  });

  // ---------- PM-SP: TAF com os índices do edital ----------
  const fmt = (ex, v) => {
    if (v === null || v === undefined) return '–';
    if (ex.id === 'c2400') return `${Math.floor(v / 60)}min${String(Math.round(v % 60)).padStart(2, '0')}s`;
    if (ex.time) return `${String(Number(v).toFixed(2)).replace('.', ',').replace(/,00$/, '')} s`;
    return `${v} rep.`;
  };

  route('GET', '/pmsp/taf', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const prof = await db.get('SELECT sex FROM pmsp_profile WHERE user_id = ?', [ctx.user.id]);
    const sex = prof && prof.sex === 'F' ? 'F' : 'M';
    const recs = await db.all('SELECT * FROM pmsp_taf WHERE user_id = ? ORDER BY created_at DESC LIMIT 200', [ctx.user.id]);
    const cards = [];
    for (const ex of PMSP_TAF) {
      const unit = ex.id === 'barra' ? ex.unit[sex] : ex.unit[sex];
      const isTime = ex.time || (ex.id === 'barra' && sex === 'F');
      const lower = ex.lower;
      const idx = await contests.tafIndex(ex, sex);
      const mine = recs.filter((r) => r.exercise === `${ex.id}_${sex}`);
      const last = mine[0] ? Number(mine[0].value) : null;
      const best = mine.length ? mine.map((r) => Number(r.value)).reduce((a, b) => (lower ? Math.min(a, b) : Math.max(a, b))) : null;
      const ok = best !== null && (lower ? best <= idx : best >= idx);
      const exv = { ...ex, time: isTime };
      const input =
        ex.id === 'c2400'
          ? `<input name="min" type="number" min="5" max="40" placeholder="min" required style="width:80px"> <input name="seg" type="number" min="0" max="59" placeholder="seg" required style="width:80px">`
          : `<input name="valor" type="number" min="0" max="${isTime ? 120 : 300}" step="${isTime ? '0.01' : '1'}" placeholder="${h(unit)}" required style="width:120px">`;
      cards.push(`<section class="card taf-card rise"><div class="card-head"><h2>${h(ex.name[sex])}</h2><span class="tag ${ok ? 'green' : 'gold'}">${ok ? 'Índice atingido' : 'Ainda não'}</span></div>
        <p class="tiny"><b>Índice mínimo do edital:</b> ${fmt(exv, idx)} ${lower ? '(ou menos)' : '(ou mais)'}</p>
        <p class="tiny muted">Último: ${fmt(exv, last)} · Melhor: ${fmt(exv, best)} · ${mine.length} registros</p>
        <form method="post" action="/pmsp/taf" class="inline-form">${csrfField(ctx.csrf)}<input type="hidden" name="ex" value="${ex.id}">${input}<button class="btn btn-primary btn-sm" type="submit">Registrar</button></form></section>`);
    }
    await render(ctx, {
      title: 'TAF PM-SP',
      active: 'taf',
      header: topbar('TAF · Aptidão física'),
      body: `${ctx.query.ok ? flash('Treino registrado.', 'success') : ''}
        <div class="seg" style="grid-template-columns:1fr 1fr;margin-bottom:12px">
          <form method="post" action="/pmsp/taf/sexo">${csrfField(ctx.csrf)}<button name="sex" value="M" class="seg-item${sex === 'M' ? ' on' : ''}" style="width:100%;border:0;background:${sex === 'M' ? '#fff' : 'transparent'}">Masculino</button></form>
          <form method="post" action="/pmsp/taf/sexo">${csrfField(ctx.csrf)}<button name="sex" value="F" class="seg-item${sex === 'F' ? ' on' : ''}" style="width:100%;border:0;background:${sex === 'F' ? '#fff' : 'transparent'}">Feminino</button></form>
        </div>
        <p class="muted tiny">Para ser considerado apto é preciso atingir o índice mínimo em cada teste. Altura mínima: 1,60 m (homens) e 1,55 m (mulheres).</p>
        ${cards.join('')}
        ${
          ctx.trial
            ? `<button type="button" class="kind-card locked" data-lock style="margin-bottom:14px"><span><strong>Plano de treino do TAF</strong><span class="tiny muted">Semana a semana para barra, abdominal e corridas</span></span>${icon('lock', 18)}</button>`
            : `<section class="card"><h2>Plano de treino do TAF</h2><p class="tiny muted">Três treinos por semana, em dias alternados. Faça exame médico antes de começar e pare se sentir dor ou tontura.</p>
              <ul class="tiny" style="padding-left:18px;display:grid;gap:6px">
                <li><b>Treino A (barra e abdominal):</b> 4 séries com cerca de 60% do seu máximo, descanso de 90 s. Sem conseguir barra, faça descidas lentas ou sustentação.</li>
                <li><b>Treino B (velocidade):</b> aquecimento de 10 min e 6 tiros de 50 m, com caminhada na volta.</li>
                <li><b>Treino C (resistência):</b> 20 a 30 min de corrida leve; a cada duas semanas, teste os 2.400 m e registre aqui.</li>
                <li>A cada semana, some uma repetição por série ou alguns minutos de corrida. Na 4ª semana, reduza o volume para recuperar.</li>
              </ul></section>`
        }
        <p class="tiny muted center">Índices do Anexo D do edital DP-4/321/26. Confira sempre no edital oficial.</p>${disclaimer}`,
    });
  });

  route('POST', '/pmsp/taf/sexo', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const sex = ctx.body.sex === 'F' ? 'F' : 'M';
    await db.run('DELETE FROM pmsp_profile WHERE user_id = ?', [ctx.user.id]);
    await db.insert('pmsp_profile', { user_id: ctx.user.id, sex, updated_at: Date.now() });
    redirect(ctx.res, '/pmsp/taf');
  });

  route('POST', '/pmsp/taf', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const ex = PMSP_TAF.find((e) => e.id === ctx.body.ex);
    if (!ex) return redirect(ctx.res, '/pmsp/taf');
    const prof = await db.get('SELECT sex FROM pmsp_profile WHERE user_id = ?', [ctx.user.id]);
    const sex = prof && prof.sex === 'F' ? 'F' : 'M';
    let v = ex.id === 'c2400' ? Number(ctx.body.min) * 60 + Number(ctx.body.seg) : Number(String(ctx.body.valor || '').replace(',', '.'));
    if (!Number.isFinite(v) || v <= 0 || v > 3000) return redirect(ctx.res, '/pmsp/taf');
    v = Math.round(v * 100) / 100;
    await db.insert('pmsp_taf', { id: crypto.randomUUID(), user_id: ctx.user.id, exercise: `${ex.id}_${sex}`, value: v, day: dayKey(), created_at: Date.now() });
    redirect(ctx.res, '/pmsp/taf?ok=1');
  });
};
