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
const { dayKey, startOfDay } = require('../services/stats');

const { PMSP_SUBJECTS, PMSP_TAF } = contests;
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const DAY = 86400000;
const COLORS = { portugues: '#2846B8', matematica: '#1E8E5A', gerais: '#B25E00', informatica: '#7A3FB8', administracao: '#A93226' };
const subjName = (id) => (PMSP_SUBJECTS.find((s) => s.id === id) || { name: id }).name;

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
    const mocks = Number((await db.get('SELECT COUNT(*) AS n FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NOT NULL', [uid])).n) || 0;
    const tafToday = await db.get('SELECT id FROM pmsp_taf WHERE user_id = ? AND day = ? LIMIT 1', [uid, dayKey()]);
    const per = Object.fromEntries((await db.all('SELECT q.subject_id AS s, COUNT(*) AS n, SUM(a.correct) AS ok FROM pmsp_answers a JOIN pmsp_questions q ON q.id = a.question_id WHERE a.user_id = ? GROUP BY q.subject_id', [uid])).map((r) => [r.s, r]));
    const n = Number(tot.n) || 0;
    const acc = n ? Math.round((Number(tot.ok) / n) * 100) : null;
    const goal = 20;
    // Disciplina que mais pede atenção: menor acerto com pelo menos 5 respostas, ou a de maior peso ainda sem treino.
    const weak = PMSP_SUBJECTS.map((s) => ({ s, r: per[s.id] })).sort((a, b) => {
      const pa = a.r && a.r.n >= 5 ? a.r.ok / a.r.n : -1 + a.s.n / 100;
      const pb = b.r && b.r.n >= 5 ? b.r.ok / b.r.n : -1 + b.s.n / 100;
      return pa - pb;
    })[0].s;
    const readMats = new Set((await db.all("SELECT material_id FROM material_reads WHERE user_id = ? AND material_id LIKE 'pmsp-%'", [uid])).map((r) => r.material_id));
    const nextMat = require('./pmsp-resumos').MATS.find((m) => !readMats.has(m.id) && m.subject !== 'estrategia');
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
        <div class="quick">
          <a class="quick-tile q-blue rise" href="/pmsp/resumos"><span class="qi">${icon('book', 24)}</span><strong>Resumos</strong><span>34 resumos do edital</span></a>
          <a class="quick-tile q-gold rise" href="/pmsp/questoes"><span class="qi">${icon('target', 24)}</span><strong>Questões</strong><span>${today} hoje</span></a>
          <a class="quick-tile q-red rise" href="/pmsp/simulado"><span class="qi">${icon('timer', 24)}</span><strong>Simulado</strong><span>60 questões</span></a>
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
    const d = opts.d ? `?d=${encodeURIComponent(opts.d)}` : '';
    return `<article class="q-card">
      <div class="q-meta"><span class="tag">${h(subjName(q.subject_id))}</span><span class="muted">${h(q.topic)}</span></div>
      <p class="tiny muted" style="margin:0 0 6px">Questão inédita · elaborada para treino</p>
      <p class="q-statement">${h(q.statement)}</p>
      ${answered ? `<div class="options">${optHtml}</div>` : `<form method="post" action="/pmsp/questoes/responder${d}" class="options">${csrfField(ctx.csrf)}<input type="hidden" name="qid" value="${h(q.id)}">${optHtml}</form>`}
      ${
        answered
          ? `<section class="card feedback ${right ? 'ok' : 'bad shake'} reveal"><div class="fb-top"><h2>${right ? 'Isso aí, você acertou!' : 'Não foi dessa vez'}</h2></div><p>${h(q.explanation)}</p>
             ${right ? '' : `<div class="ai-box" data-ai-explain="${h(q.id)}" data-chosen="${opts.chosen}" data-endpoint="/api/pmsp/explicar"><button type="button" class="btn btn-dark btn-sm" data-ai-btn>${icon('star', 18)} Explicar meu erro com IA</button><div class="ai-text" hidden></div></div>`}</section>
             <div class="q-actions"><a class="btn btn-primary" href="/pmsp/questoes${d}">Próxima questão ${icon('arrow', 18)}</a></div>`
          : ''
      }
    </article>`;
  }

  function subjectFilter(cur) {
    return `<form method="get" class="inline-form filters"><label class="sr" for="d">Disciplina</label>
      <select id="d" name="d" data-autosubmit><option value="">Todas as disciplinas</option>${PMSP_SUBJECTS.map((s) => `<option value="${s.id}"${s.id === cur ? ' selected' : ''}>${h(s.name)}</option>`).join('')}</select>
      <noscript><button class="btn btn-sm">Filtrar</button></noscript></form>`;
  }

  route('GET', '/pmsp/questoes', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const d = PMSP_SUBJECTS.some((s) => s.id === ctx.query.d) ? ctx.query.d : '';
    const where = "q.status = 'published'" + (d ? ' AND q.subject_id = ?' : '');
    const params = d ? [d] : [];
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
      body: `${subjectFilter(d)}${again ? flash('Você já resolveu todas desta seleção. Agora são as que você errou.', 'info') : ''}
        ${q ? questionHtml(ctx, q, { d }) : `<section class="card empty"><h2>Sem questões aqui por enquanto</h2><p class="muted">${d ? 'Esta disciplina ainda não tem questões publicadas.' : 'O banco de questões da PM-SP está sendo cadastrado.'} Volte em breve.</p><a class="btn btn-ghost" href="/pmsp/disciplinas">Ver conteúdo do edital</a></section>`}`,
    });
  });

  route('GET', '/pmsp/questoes/q/:id', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const q = await db.get("SELECT * FROM pmsp_questions WHERE id = ? AND status = 'published'", [ctx.params.id]);
    if (!q) return redirect(ctx.res, '/pmsp/caderno');
    await render(ctx, { title: 'Refazer questão', active: 'questoes', header: topbar('Refazer questão', { back: '/pmsp/caderno' }), body: questionHtml(ctx, q, {}) });
  });

  route('POST', '/pmsp/questoes/responder', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const q = await db.get("SELECT * FROM pmsp_questions WHERE id = ? AND status = 'published'", [ctx.body.qid]);
    const chosen = Number(ctx.body.chosen);
    const d = PMSP_SUBJECTS.some((s) => s.id === ctx.query.d) ? ctx.query.d : '';
    if (!q || !(chosen >= 0 && chosen <= 4)) return redirect(ctx.res, '/pmsp/questoes');
    await db.insert('pmsp_answers', { id: crypto.randomUUID(), user_id: ctx.user.id, question_id: q.id, chosen, correct: chosen === q.correct ? 1 : 0, context: 'practice', created_at: Date.now() });
    await render(ctx, { title: 'Questões PM-SP', active: 'questoes', header: topbar('Questões PM-SP'), body: questionHtml(ctx, q, { chosen, d }) });
  });

  // ---------- PM-SP: simulado no formato da prova ----------
  route('GET', '/pmsp/simulado', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const open = await db.get('SELECT * FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NULL ORDER BY started_at DESC LIMIT 1', [ctx.user.id]);
    if (open) {
      const ids = JSON.parse(open.question_ids);
      const rows = ids.length ? await db.all(`SELECT * FROM pmsp_questions WHERE id IN (${ids.map(() => '?').join(', ')})`, ids) : [];
      const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
      const qs = ids.map((id) => byId[id]).filter(Boolean);
      return render(ctx, {
        title: 'Simulado PM-SP',
        active: 'simulado',
        header: topbar(`Simulado · ${qs.length} questões`),
        body: `<p class="muted tiny">Na prova real são 5 horas para as 60 questões e a redação. Marque uma alternativa por questão e envie no final.</p>
          <form method="post" action="/pmsp/simulado/${h(open.id)}/finalizar" class="form">${csrfField(ctx.csrf)}
          ${qs
            .map(
              (q, i) => `<fieldset class="q-card" style="border:0;margin:0 0 14px"><legend class="q-meta"><span class="tag">${i + 1}. ${h(subjName(q.subject_id))}</span></legend>
              <p class="q-statement">${h(q.statement)}</p>
              <div class="options">${JSON.parse(q.options).map((o, k) => `<label class="option" style="cursor:pointer"><input type="radio" name="r_${i}" value="${k}" style="margin-right:8px"><span class="letter">${LETTERS[k]}</span><span>${h(o)}</span></label>`).join('')}</div></fieldset>`
            )
            .join('')}
          <button class="btn btn-gold block" type="submit">Entregar simulado</button></form>`,
      });
    }
    const counts = Object.fromEntries((await db.all("SELECT subject_id AS s, COUNT(*) AS n FROM pmsp_questions WHERE status = 'published' GROUP BY subject_id")).map((r) => [r.s, Number(r.n)]));
    const avail = PMSP_SUBJECTS.reduce((a, s) => a + Math.min(s.n, counts[s.id] || 0), 0);
    const hist = await db.all('SELECT * FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 10', [ctx.user.id]);
    await render(ctx, {
      title: 'Simulado PM-SP',
      active: 'simulado',
      header: topbar('Simulado PM-SP'),
      body: `${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
        <section class="card"><h2>Simulado no formato da prova</h2>
          <p class="muted">60 questões na mesma divisão do edital: ${PMSP_SUBJECTS.map((s) => `${s.n} de ${s.name}`).join(', ')}.</p>
          <p class="tiny muted">Para seguir no concurso é preciso fazer pelo menos 30 de 60 pontos na objetiva.</p>
          ${avail >= 20 ? `<form method="post" action="/pmsp/simulado/iniciar">${csrfField(ctx.csrf)}<button class="btn btn-gold block" type="submit">Começar simulado${avail < 60 ? ` (${avail} questões disponíveis)` : ''}</button></form>` : `<p class="tiny"><b>O simulado libera quando o banco tiver pelo menos 20 questões.</b> Hoje: ${avail}.</p>`}
        </section>
        <section class="card"><h2>Seus simulados</h2>${
          hist.length
            ? hist.map((m) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #F1F3F8"><span>${brDate(dayKey(Number(m.finished_at)))}</span><strong>${m.score}/${m.total} · ${Math.round((m.score / m.total) * 100)}%</strong></div>`).join('')
            : '<p class="muted tiny">Nenhum simulado feito ainda.</p>'
        }</section>`,
    });
  });

  route('POST', '/pmsp/simulado/iniciar', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const open = await db.get('SELECT id FROM pmsp_mocks WHERE user_id = ? AND finished_at IS NULL LIMIT 1', [ctx.user.id]);
    if (open) return redirect(ctx.res, '/pmsp/simulado');
    let ids = [];
    for (const s of PMSP_SUBJECTS) {
      const rows = await db.all("SELECT id FROM pmsp_questions WHERE status = 'published' AND subject_id = ?", [s.id]);
      ids = ids.concat(rows.map((r) => r.id).sort(() => Math.random() - 0.5).slice(0, s.n));
    }
    if (ids.length < 20) return redirect(ctx.res, '/pmsp/simulado?erro=' + encodeURIComponent('Ainda não há questões suficientes para o simulado.'));
    await db.insert('pmsp_mocks', { id: crypto.randomUUID(), user_id: ctx.user.id, question_ids: JSON.stringify(ids), answers: null, started_at: Date.now(), finished_at: null, score: null, total: ids.length });
    redirect(ctx.res, '/pmsp/simulado');
  });

  route('POST', '/pmsp/simulado/:id/finalizar', async (ctx) => {
    if (!(await guardPmsp(ctx))) return;
    const m = await db.get('SELECT * FROM pmsp_mocks WHERE id = ? AND user_id = ? AND finished_at IS NULL', [ctx.params.id, ctx.user.id]);
    if (!m) return redirect(ctx.res, '/pmsp/simulado');
    const ids = JSON.parse(m.question_ids);
    const rows = await db.all(`SELECT * FROM pmsp_questions WHERE id IN (${ids.map(() => '?').join(', ')})`, ids);
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    const answers = [];
    const per = {};
    let score = 0;
    const now = Date.now();
    for (let i = 0; i < ids.length; i++) {
      const q = byId[ids[i]];
      if (!q) continue;
      const v = ctx.body[`r_${i}`];
      const chosen = v === undefined || v === '' ? null : Number(v);
      const ok = chosen !== null && chosen === q.correct ? 1 : 0;
      score += ok;
      answers.push(chosen);
      per[q.subject_id] = per[q.subject_id] || { n: 0, ok: 0 };
      per[q.subject_id].n++;
      per[q.subject_id].ok += ok;
      if (chosen !== null && chosen >= 0 && chosen <= 4) await db.insert('pmsp_answers', { id: crypto.randomUUID(), user_id: ctx.user.id, question_id: q.id, chosen, correct: ok, context: 'mock', created_at: now + i });
    }
    await db.run('UPDATE pmsp_mocks SET answers = ?, finished_at = ?, score = ? WHERE id = ?', [JSON.stringify(answers), now, score, m.id]);
    const total = ids.length;
    const pct = Math.round((score / total) * 100);
    await render(ctx, {
      title: 'Resultado do simulado',
      active: 'simulado',
      header: topbar('Resultado do simulado', { back: '/pmsp/simulado' }),
      body: `<section class="card result-hero"><h2>${score} de ${total} · ${pct}%</h2>
          <p class="muted">${pct >= 50 ? 'Acima do mínimo de 50% exigido na objetiva. Agora é subir a margem.' : 'Abaixo do mínimo de 50% exigido na objetiva. Reforce as disciplinas com menor acerto.'}</p></section>
        <section class="card"><h2>Por disciplina</h2>${PMSP_SUBJECTS.filter((s) => per[s.id])
          .map((s) => {
            const p = Math.round((per[s.id].ok / per[s.id].n) * 100);
            return `<div style="margin:10px 0"><span style="display:flex;justify-content:space-between"><strong style="font-size:14px">${h(s.name)}</strong><span class="tiny">${per[s.id].ok}/${per[s.id].n}</span></span>${bar(p, COLORS[s.id])}</div>`;
          })
          .join('')}</section>
        <a class="btn btn-primary block" href="/pmsp/questoes">Treinar questões</a>`,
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
