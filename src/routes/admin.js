'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const { plans } = require('../config');
const { html, redirect } = require('../http');
const { appPage, topbar, h, flash, csrfField, brDate } = require('../views/layout');
const { grantAccess } = require('../services/payments');
const ai = require('../services/ai');
const { dayKey } = require('../services/stats');
const settings = require('../services/settings');
const { config } = require('../config');

const { LETTERS } = ai;

function guard(ctx) {
  if (!ctx.user) {
    redirect(ctx.res, '/entrar');
    return false;
  }
  if (!ctx.user.isAdmin) {
    redirect(ctx.res, '/app');
    return false;
  }
  return true;
}

function page(ctx, title, body) {
  const nav = `<nav class="admin-nav"><a href="/admin">Painel</a><a href="/admin/questoes">Questões</a><a href="/admin/questoes/nova">Nova</a><a href="/admin/importar">Importar CSV</a><a href="/admin/gerar">Gerar com IA</a><a href="/admin/materiais">Materiais</a><a href="/admin/depoimentos">Depoimentos</a><a href="/admin/greenn">Greenn</a><a href="/admin/concursos">Concursos</a><a href="/admin/pmsp/questoes">Questões PM-SP</a><a href="/admin/testes">Testes 24h</a><a href="/admin/usuarios">Alunos</a><a href="/admin/pedidos">Pedidos</a><a href="/app">Ver app</a></nav>`;
  html(ctx.res, appPage({ title, csrf: ctx.csrf, user: ctx.user, active: '', header: topbar(title), body: nav + body }));
}

// CSV separado por ponto e vírgula, com suporte a aspas.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ';') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

function questionForm(ctx, q, subjects, action, msg) {
  const opts = q ? JSON.parse(q.options) : ['', '', '', '', ''];
  return `${msg ? flash(msg, 'error') : ''}<form method="post" action="${action}" class="card form wide">${csrfField(ctx.csrf)}
    <label class="field"><span>Disciplina</span><select name="subject_id" required>${subjects.map((s) => `<option value="${h(s.id)}"${q && q.subject_id === s.id ? ' selected' : ''}>${h(s.name)}</option>`).join('')}</select></label>
    <label class="field"><span>Assunto</span><input name="topic" value="${h(q ? q.topic : '')}" required maxlength="160"></label>
    <label class="field"><span>Enunciado</span><textarea name="statement" rows="4" required>${h(q ? q.statement : '')}</textarea></label>
    ${LETTERS.map((L, i) => `<label class="field"><span>Alternativa ${L}</span><textarea name="opt${i}" rows="2" required>${h(opts[i] || '')}</textarea></label>`).join('')}
    <label class="field"><span>Alternativa correta</span><select name="correct">${LETTERS.map((L, i) => `<option value="${i}"${q && Number(q.correct) === i ? ' selected' : ''}>${L}</option>`).join('')}</select></label>
    <label class="field"><span>Comentário (explicação)</span><textarea name="explanation" rows="4" required>${h(q ? q.explanation : '')}</textarea></label>
    <label class="field"><span>Origem (obrigatória)</span><input name="source" value="${h(q ? q.source : 'Inédita Operação Aprovação')}" required maxlength="200"></label>
    <div class="grid2"><label class="field"><span>Banca</span><input name="board" value="${h(q ? q.board || '' : '')}"></label>
    <label class="field"><span>Ano</span><input name="year" type="number" value="${h(q && q.year ? q.year : '')}"></label></div>
    <label class="field"><span>Situação</span><select name="status"><option value="draft"${!q || q.status === 'draft' ? ' selected' : ''}>Rascunho (não aparece para alunos)</option><option value="published"${q && q.status === 'published' ? ' selected' : ''}>Publicada (gabarito revisado)</option></select></label>
    <button class="btn btn-primary block" type="submit">Salvar questão</button></form>`;
}

function readQuestionBody(b) {
  const options = [0, 1, 2, 3, 4].map((i) => String(b[`opt${i}`] || '').trim());
  const correct = Number(b.correct);
  const data = {
    subject_id: String(b.subject_id || ''),
    topic: String(b.topic || '').trim().slice(0, 160),
    statement: String(b.statement || '').trim(),
    options: JSON.stringify(options),
    correct,
    explanation: String(b.explanation || '').trim(),
    source: String(b.source || '').trim().slice(0, 200),
    board: String(b.board || '').trim().slice(0, 60) || null,
    year: Number(b.year) || null,
    status: b.status === 'published' ? 'published' : 'draft',
  };
  const ok = data.subject_id && data.topic && data.statement && options.every(Boolean) && correct >= 0 && correct <= 4 && data.explanation && data.source;
  return { data, ok };
}

module.exports = function (route) {
  route('GET', '/admin', async (ctx) => {
    if (!guard(ctx)) return;
    const n = async (sql, p) => Number((await db.get(sql, p || [])).n || 0);
    const now = Date.now();
    const cards = [
      ['Alunos cadastrados', await n('SELECT COUNT(*) AS n FROM users')],
      ['Acessos ativos', await n("SELECT COUNT(DISTINCT user_id) AS n FROM entitlements WHERE status = 'active' AND (ends_at IS NULL OR ends_at > ?) AND plan <> 'pmsp_trial'", [now])],
      ['Pedidos aprovados', await n("SELECT COUNT(*) AS n FROM orders WHERE status = 'approved'")],
      ['Receita aprovada (R$)', ((await n("SELECT SUM(amount_cents) AS n FROM orders WHERE status = 'approved'")) / 100).toFixed(2).replace('.', ',')],
      ['Questões publicadas', await n("SELECT COUNT(*) AS n FROM questions WHERE status = 'published'")],
      ['Rascunhos para revisar', await n("SELECT COUNT(*) AS n FROM questions WHERE status = 'draft'")],
      ['Respostas hoje', await n('SELECT COUNT(*) AS n FROM answers WHERE created_at >= ?', [now - 86400000])],
    ];
    page(ctx, 'Administração', `<div class="admin-cards">${cards.map(([l, v]) => `<div class="card kpi"><strong>${h(v)}</strong><span>${h(l)}</span></div>`).join('')}</div>
      <section class="card"><h2>Próximos passos</h2><ul><li>Revise as questões iniciais marcadas "revisar" antes de abrir as vendas.</li><li>Use "Importar CSV" ou "Gerar com IA": tudo entra como rascunho até você publicar.</li></ul></section>`);
  });

  route('GET', '/admin/questoes', async (ctx) => {
    if (!guard(ctx)) return;
    const st = ctx.query.status === 'draft' ? 'draft' : ctx.query.status === 'published' ? 'published' : null;
    const rows = await db.all(
      `SELECT q.id, q.topic, q.status, q.source, s.name AS subject FROM questions q JOIN subjects s ON s.id = q.subject_id ${st ? 'WHERE q.status = ?' : ''} ORDER BY s.sort, q.created_at LIMIT 500`,
      st ? [st] : []
    );
    const drafts = (await db.get("SELECT COUNT(*) AS n FROM questions WHERE status = 'draft'")).n;
    const okMsg = ctx.query.publicadas ? flash(`${ctx.query.publicadas} questões publicadas. Os alunos já podem respondê-las.`, 'success') : '';
    page(
      ctx,
      'Questões',
      `${okMsg}<p><a href="?">Todas</a> · <a href="?status=draft">Rascunhos (${Number(drafts)})</a> · <a href="?status=published">Publicadas</a></p>
      <form method="post" action="/admin/questoes/publicar" onsubmit="this.idlist.value=Array.prototype.map.call(this.querySelectorAll('input[name=ids]:checked'),function(c){return c.value}).join(',')">${csrfField(ctx.csrf)}<input type="hidden" name="idlist" value="">
      <div class="bulk-bar" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:10px 0">
        <button class="btn btn-primary" type="submit" name="modo" value="selecionadas">Publicar selecionadas</button>
        ${Number(drafts) ? `<button class="btn btn-gold" type="submit" name="modo" value="todas" onclick="return confirm('Publicar todos os ${Number(drafts)} rascunhos?')">Publicar todos os rascunhos (${Number(drafts)})</button>` : ''}
      </div>
      <div class="table-wrap"><table class="table"><thead><tr><th><input type="checkbox" aria-label="Selecionar todas" onclick="document.querySelectorAll('input[name=ids]').forEach(function(c){c.checked=event.target.checked})"></th><th>Disciplina</th><th>Assunto</th><th>Situação</th><th>Origem</th><th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${r.status === 'draft' ? `<input type="checkbox" name="ids" value="${h(r.id)}" aria-label="Selecionar">` : ''}</td><td>${h(r.subject)}</td><td>${h(r.topic)}</td><td><span class="tag ${r.status === 'published' ? 'green' : 'gold'}">${r.status === 'published' ? 'Publicada' : 'Rascunho'}</span></td><td class="tiny">${h(r.source)}</td><td><a href="/admin/questoes/${h(r.id)}">Editar</a></td></tr>`).join('')}
      </tbody></table></div></form>`
    );
  });

  // Publicação em lote: selecionadas ou todos os rascunhos.
  route('POST', '/admin/questoes/publicar', async (ctx) => {
    if (!guard(ctx)) return;
    let n = 0;
    const now = Date.now();
    if (ctx.body.modo === 'todas') {
      const r = await db.run("UPDATE questions SET status = 'published', updated_at = ? WHERE status = 'draft'", [now]);
      n = r.changes || 0;
    } else {
      // os ids marcados chegam juntos em "idlist" (o leitor de formulário guarda só um valor por campo)
      const ids = String(ctx.body.idlist || ctx.body.ids || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 500);
      for (const id of ids) {
        const r = await db.run("UPDATE questions SET status = 'published', updated_at = ? WHERE id = ? AND status = 'draft'", [now, id]);
        n += r.changes || 0;
      }
    }
    redirect(ctx.res, '/admin/questoes?status=published&publicadas=' + n);
  });

  route('GET', '/admin/questoes/nova', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    page(ctx, 'Nova questão', questionForm(ctx, null, subjects, '/admin/questoes/nova'));
  });

  route('POST', '/admin/questoes/nova', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    const { data, ok } = readQuestionBody(ctx.body);
    if (!ok) return page(ctx, 'Nova questão', questionForm(ctx, data, subjects, '/admin/questoes/nova', 'Preencha todos os campos, incluindo as 5 alternativas e a origem.'));
    const now = Date.now();
    await db.insert('questions', { id: crypto.randomUUID(), ...data, difficulty: 2, created_at: now, updated_at: now });
    redirect(ctx.res, '/admin/questoes?status=' + data.status);
  });

  route('GET', '/admin/questoes/:id', async (ctx) => {
    if (!guard(ctx)) return;
    const q = await db.get('SELECT * FROM questions WHERE id = ?', [ctx.params.id]);
    if (!q) return redirect(ctx.res, '/admin/questoes');
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    page(ctx, 'Editar questão', questionForm(ctx, q, subjects, `/admin/questoes/${h(q.id)}`));
  });

  route('POST', '/admin/questoes/:id', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    const { data, ok } = readQuestionBody(ctx.body);
    if (!ok) return page(ctx, 'Editar questão', questionForm(ctx, { id: ctx.params.id, ...data }, subjects, `/admin/questoes/${h(ctx.params.id)}`, 'Preencha todos os campos.'));
    await db.run(
      'UPDATE questions SET subject_id = ?, topic = ?, statement = ?, options = ?, correct = ?, explanation = ?, source = ?, board = ?, year = ?, status = ?, updated_at = ? WHERE id = ?',
      [data.subject_id, data.topic, data.statement, data.options, data.correct, data.explanation, data.source, data.board, data.year, data.status, Date.now(), ctx.params.id]
    );
    await db.run('DELETE FROM ai_explanations WHERE question_id = ?', [ctx.params.id]); // explicações antigas podem ter ficado erradas
    redirect(ctx.res, '/admin/questoes');
  });

  route('GET', '/admin/importar', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT id, name FROM subjects ORDER BY sort');
    page(
      ctx,
      'Importar questões (CSV)',
      `${ctx.query.ok ? flash(`${ctx.query.ok} questões importadas como rascunho. Revise e publique.`, 'success') : ''}${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
      <section class="card"><p>Cole o CSV separado por <strong>ponto e vírgula</strong>, com cabeçalho, nesta ordem:</p>
      <pre class="code">disciplina;assunto;enunciado;A;B;C;D;E;correta;comentario;origem;banca;ano</pre>
      <p class="tiny muted">"correta" é a letra (A a E). Códigos de disciplina: ${subjects.map((s) => `<code>${h(s.id)}</code>`).join(', ')}. Tudo entra como rascunho.</p>
      <form method="post" action="/admin/importar" class="form">${csrfField(ctx.csrf)}<textarea name="csv" rows="12" required></textarea><button class="btn btn-primary">Importar</button></form></section>`
    );
  });

  route('POST', '/admin/importar', async (ctx) => {
    if (!guard(ctx)) return;
    const rows = parseCsv(String(ctx.body.csv || ''));
    const subjects = new Set((await db.all('SELECT id FROM subjects')).map((s) => s.id));
    if (rows.length < 2) return redirect(ctx.res, '/admin/importar?erro=' + encodeURIComponent('CSV vazio ou sem cabeçalho.'));
    let n = 0;
    const errors = [];
    const now = Date.now();
    for (let i = 1; i < rows.length; i++) {
      const [disc, topic, statement, a, b, c, d, e, correta, comment, source, board, year] = rows[i].map((x) => String(x || '').trim());
      const correct = LETTERS.indexOf(String(correta).toUpperCase());
      if (!subjects.has(disc) || !topic || !statement || ![a, b, c, d, e].every(Boolean) || correct < 0 || !comment || !source) {
        errors.push(i + 1);
        continue;
      }
      await db.insert('questions', {
        id: crypto.randomUUID(),
        subject_id: disc,
        topic: topic.slice(0, 160),
        statement,
        options: JSON.stringify([a, b, c, d, e]),
        correct,
        explanation: comment,
        source: source.slice(0, 200),
        board: board || null,
        year: Number(year) || null,
        difficulty: 2,
        status: 'draft',
        created_at: now + i,
        updated_at: now + i,
      });
      n++;
    }
    const q = `ok=${n}` + (errors.length ? `&erro=${encodeURIComponent(`Linhas ignoradas por dados incompletos: ${errors.slice(0, 20).join(', ')}`)}` : '');
    redirect(ctx.res, '/admin/importar?' + q);
  });

  route('GET', '/admin/gerar', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    page(
      ctx,
      'Gerar questão com IA',
      `${ai.enabled() ? '' : flash('Configure a chave da IA (GEMINI_API_KEY) na Hostinger para usar o gerador.', 'error')}${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
      <form method="post" action="/admin/gerar" class="card form wide">${csrfField(ctx.csrf)}
      <p>Cole o trecho de lei ou o material autorizado. A IA cria um rascunho no formato da prova; você revisa e publica.</p>
      <label class="field"><span>Disciplina</span><select name="subject_id">${subjects.map((s) => `<option value="${h(s.id)}">${h(s.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Assunto</span><input name="topic" required maxlength="160" placeholder="Ex.: LEP, art. 41 · direitos do preso"></label>
      <label class="field"><span>Texto-base</span><textarea name="base" rows="8" required></textarea></label>
      <button class="btn btn-primary block" type="submit">Gerar rascunho</button></form>`
    );
  });

  route('POST', '/admin/gerar', async (ctx) => {
    if (!guard(ctx)) return;
    const subject = await db.get('SELECT * FROM subjects WHERE id = ?', [ctx.body.subject_id]);
    const topic = String(ctx.body.topic || '').trim().slice(0, 160);
    if (!subject || !topic) return redirect(ctx.res, '/admin/gerar');
    try {
      const d = await ai.draftQuestion(subject.name, topic, String(ctx.body.base || '').slice(0, 8000));
      const now = Date.now();
      const id = crypto.randomUUID();
      await db.insert('questions', {
        id,
        subject_id: subject.id,
        topic,
        statement: String(d.statement),
        options: JSON.stringify(d.options.map(String)),
        correct: Number(d.correct),
        explanation: String(d.explanation || ''),
        source: 'Inédita Operação Aprovação · gerada com IA (revisar)',
        board: 'Formato Cebraspe PPPE',
        year: null,
        difficulty: 2,
        status: 'draft',
        created_at: now,
        updated_at: now,
      });
      redirect(ctx.res, `/admin/questoes/${id}`);
    } catch (e) {
      redirect(ctx.res, '/admin/gerar?erro=' + encodeURIComponent(e.message));
    }
  });

  route('GET', '/admin/usuarios', async (ctx) => {
    if (!guard(ctx)) return;
    const now = Date.now();
    const rows = await db.all('SELECT id, name, email, created_at, onboarded FROM users ORDER BY created_at DESC LIMIT 300');
    const ents = await db.all("SELECT user_id, plan, ends_at FROM entitlements WHERE status = 'active' AND (ends_at IS NULL OR ends_at > ?)", [now]);
    const map = {};
    for (const e of ents) (map[e.user_id] = map[e.user_id] || []).push(e);
    page(
      ctx,
      'Alunos',
      `${ctx.query.ok ? flash('Acesso liberado.', 'success') : ''}<div class="table-wrap"><table class="table"><thead><tr><th>Nome</th><th>E-mail</th><th>Cadastro</th><th>Acesso</th><th>Liberar manualmente</th></tr></thead><tbody>
      ${rows
        .map((u) => {
          const list = map[u.id] || [];
          return `<tr><td>${h(u.name)}</td><td>${h(u.email)}</td><td>${brDate(dayKey(Number(u.created_at)))}</td>
          <td>${list.length ? list.map((e) => `<span class="tag green">${h(plans[e.plan] ? plans[e.plan].name : e.plan)}${e.ends_at ? ` até ${brDate(dayKey(Number(e.ends_at)))}` : ''}</span>`).join(' ') : '<span class="tag">sem acesso</span>'}</td>
          <td><form method="post" action="/admin/liberar" class="inline-form">${csrfField(ctx.csrf)}<input type="hidden" name="user_id" value="${h(u.id)}">
            <select name="plan"><option value="mensal">PP-PE 30 dias</option><option value="vitalicio">PP-PE vitalício</option><option value="pmsp_vitalicio">PM-SP vitalício</option><option value="completo">Completo (os dois)</option></select><button class="btn btn-sm">Liberar</button></form></td></tr>`;
        })
        .join('')}</tbody></table></div>`
    );
  });

  route('POST', '/admin/liberar', async (ctx) => {
    if (!guard(ctx)) return;
    const user = await db.get('SELECT id FROM users WHERE id = ?', [ctx.body.user_id]);
    const plan = plans[ctx.body.plan];
    if (!user || !plan || plan.trial) return redirect(ctx.res, '/admin/usuarios');
    const now = Date.now();
    const order = { id: crypto.randomUUID(), user_id: user.id, plan: plan.id, amount_cents: 0, status: 'approved', mp_preference_id: null, mp_payment_id: 'manual', created_at: now, updated_at: now };
    await db.insert('orders', order);
    await grantAccess(order, `Liberado manualmente por ${ctx.user.email}`);
    redirect(ctx.res, '/admin/usuarios?ok=1');
  });

  // ---------- Testes grátis de 24h da PM-SP (remarketing e conversão) ----------
  route('GET', '/admin/testes', async (ctx) => {
    if (!guard(ctx)) return;
    const now = Date.now();
    const rows = await db.all(
      `SELECT t.user_id, t.whatsapp, t.started_at, t.ends_at, t.utm, u.name, u.email,
         (SELECT COUNT(*) FROM pmsp_answers a WHERE a.user_id = t.user_id) AS n,
         (SELECT SUM(a.correct) FROM pmsp_answers a WHERE a.user_id = t.user_id) AS ok,
         (SELECT COUNT(*) FROM entitlements e WHERE e.user_id = t.user_id AND e.status = 'active' AND e.plan IN ('pmsp_vitalicio', 'completo')) AS paid
       FROM pmsp_trials t JOIN users u ON u.id = t.user_id ORDER BY t.started_at DESC LIMIT 1000`
    );
    const total = await db.get("SELECT COUNT(*) AS n, SUM(CASE WHEN EXISTS (SELECT 1 FROM entitlements e WHERE e.user_id = t.user_id AND e.status = 'active' AND e.plan IN ('pmsp_vitalicio', 'completo')) THEN 1 ELSE 0 END) AS paid FROM pmsp_trials t");
    const n = Number(total.n) || 0;
    const paid = Number(total.paid) || 0;
    const when = (ms) => new Date(Number(ms)).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const site = `${config.baseUrl}/pmsp/oferta`;
    const message = (r, status) => {
      const first = String(r.name).split(' ')[0];
      if (status === 'ativo') return `Oi, ${first}! Aqui é o Rian, da Operação Aprovação. Vi que você começou o teste da PM-SP. Conseguiu fazer o diagnóstico? Se tiver qualquer dúvida, me chama.`;
      if (status === 'comprou') return `Oi, ${first}! Aqui é o Rian, da Operação Aprovação. Obrigado pela compra! Precisa de ajuda para começar?`;
      return `Oi, ${first}! Aqui é o Rian, da Operação Aprovação. Seu teste da PM-SP terminou, mas seu progresso está salvo. Para liberar tudo: ${site}`;
    };
    const list = rows
      .map((r) => {
        const status = Number(r.paid) ? 'comprou' : Number(r.ends_at) > now ? 'ativo' : 'expirado';
        const done = Number(r.n) || 0;
        const campaign = new URLSearchParams(r.utm || '').get('utm_campaign');
        return `<tr><td>${h(r.name)}</td><td>${h(r.email)}</td><td>${h(r.whatsapp)}${campaign ? `<br><span class="tiny muted">${h(campaign)}</span>` : ''}</td><td>${when(r.started_at)}</td><td>${when(r.ends_at)}</td>
          <td><span class="tag ${status === 'comprou' ? 'green' : status === 'ativo' ? 'gold' : 'red'}">${status}</span></td><td>${done}</td><td>${done ? Math.round((Number(r.ok) / done) * 100) + '%' : '–'}</td>
          <td><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/55${h(r.whatsapp)}?text=${encodeURIComponent(message(r, status))}">WhatsApp</a></td></tr>`;
      })
      .join('');
    page(
      ctx,
      'Testes grátis 24h · PM-SP',
      `<section class="card stats-card"><div class="kpis">
          <div><strong>${n}</strong><span>testes criados</span></div>
          <div><strong>${paid}</strong><span>compraram</span></div>
          <div><strong>${n ? ((paid / n) * 100).toFixed(1).replace('.', ',') : '0'}%</strong><span>conversão teste → compra</span></div>
        </div></section>
        <section class="card" style="overflow-x:auto">${
          rows.length
            ? `<table class="table"><thead><tr><th>Nome</th><th>E-mail</th><th>WhatsApp</th><th>Início</th><th>Expira</th><th>Status</th><th>Questões</th><th>Acerto</th><th></th></tr></thead><tbody>${list}</tbody></table>`
            : '<p class="muted">Ninguém começou o teste ainda. O endereço é /pm-sp/teste.</p>'
        }</section>`
    );
  });

  // ---------- Concursos: edital, retificações, TAF da PM-SP e produtos da Greenn ----------
  const contests = require('../contests');
  route('GET', '/admin/concursos', async (ctx) => {
    if (!guard(ctx)) return;
    const now = Date.now();
    const count = async (c) => {
      const { plansFor } = require('../config');
      const list = plansFor(c);
      return (await db.get(`SELECT COUNT(DISTINCT user_id) AS n FROM entitlements WHERE status = 'active' AND (ends_at IS NULL OR ends_at > ?) AND plan <> 'pmsp_trial' AND plan IN (${list.map(() => '?').join(', ')})`, [now, ...list])).n;
    };
    const labels = { edital_nome: 'Nome do edital', edital_url: 'Link do edital oficial (https)', banca_url: 'Página do concurso na banca (https)', insc_inicio: 'Início das inscrições', insc_fim: 'Fim das inscrições', prova: 'Data da prova' };
    let body = ctx.query.ok ? flash('Salvo.', 'success') : '';
    body += `<section class="card"><h2>Acesso por concurso</h2><p class="muted">Cada produto libera só o seu concurso. Quem comprou a Polícia Penal não vê a PM-SP e vice-versa. O Plano Completo libera os dois e mostra a tela de escolha.</p>
      <p><span class="tag">Polícia Penal PE: ${await count('pppe')} alunos</span> <span class="tag">PM-SP: ${await count('pmsp')} alunos</span></p></section>`;
    for (const id of ['pppe', 'pmsp']) {
      const c = await contests.info(id);
      body += `<section class="card"><h2>${h(c.short)} · ${h(c.cargo)}</h2>
        <form method="post" action="/admin/concursos/${id}" class="form">${csrfField(ctx.csrf)}
        ${contests.FIELDS.map((f) => `<label class="field"><span>${labels[f]}</span><input name="${f}" ${/insc|prova/.test(f) ? 'type="date"' : ''} value="${h(c[f])}"></label>`).join('')}
        <button class="btn btn-primary">Salvar dados do edital</button></form>
        <h3 style="margin-top:18px">Retificações</h3>
        ${c.retif.length ? c.retif.map((r, i) => `<form method="post" action="/admin/concursos/${id}/retif-remover" class="inline-form" style="padding:6px 0;border-bottom:1px solid #eee">${csrfField(ctx.csrf)}<input type="hidden" name="i" value="${i}"><span style="flex:1">${h(r.titulo)} ${r.data ? `· ${brDate(r.data)}` : ''} ${r.url ? `· <a href="${h(r.url)}" target="_blank" rel="noopener">link</a>` : ''}</span><button class="btn btn-ghost btn-sm">Remover</button></form>`).join('') : '<p class="tiny muted">Nenhuma cadastrada.</p>'}
        <form method="post" action="/admin/concursos/${id}/retif" class="form" style="margin-top:8px">${csrfField(ctx.csrf)}
          <label class="field"><span>Título</span><input name="titulo" required maxlength="120" placeholder="Ex.: Retificação nº 1"></label>
          <label class="field"><span>Data</span><input name="data" type="date"></label>
          <label class="field"><span>Link oficial (https)</span><input name="url" placeholder="https://..."></label>
          <button class="btn btn-ghost">+ Adicionar retificação</button></form></section>`;
    }
    const taf = [];
    for (const ex of contests.PMSP_TAF) for (const sx of ['M', 'F']) taf.push(`<label class="field"><span>${h(ex.name[sx])} · ${sx === 'M' ? 'masc.' : 'fem.'} (${ex.id === 'c2400' ? 'segundos totais' : ex.id === 'barra' && sx === 'F' ? 'segundos' : ex.time ? 'segundos' : 'repetições'})</span><input name="${ex.id}_${sx}" value="${h(await contests.tafIndex(ex, sx))}"></label>`);
    body += `<section class="card"><h2>TAF da PM-SP · índices mínimos</h2><p class="tiny muted">Preenchido com o Anexo D do edital DP-4/321/26. Confira no edital e corrija se houver retificação. 2.400 m em segundos (13min = 780).</p>
      <form method="post" action="/admin/concursos/taf" class="form">${csrfField(ctx.csrf)}${taf.join('')}<button class="btn btn-primary">Salvar índices</button></form></section>`;
    body += `<section class="card"><h2>Produtos na Greenn</h2><p class="tiny muted">Ids do produto ou da oferta, separados por vírgula. Sem id, a venda é reconhecida pelo nome: produto com "PM-SP" no nome libera só a PM-SP; "Operação Aprovação Completo" libera os dois.</p>
      <form method="post" action="/admin/concursos/greenn" class="form">${csrfField(ctx.csrf)}
        <label class="field"><span>PM-SP (vitalício)</span><input name="greenn_ids_pmsp_vitalicio" value="${h(await settings.get('greenn_ids_pmsp_vitalicio'))}"></label>
        <label class="field"><span>Plano Completo (os dois concursos)</span><input name="greenn_ids_completo" value="${h(await settings.get('greenn_ids_completo'))}"></label>
        <label class="field"><span>Order bump Redação Turbo (PM-SP) · o nome "Redação Turbo" também é reconhecido</span><input name="greenn_ids_pmsp_redacao_turbo" value="${h(await settings.get('greenn_ids_pmsp_redacao_turbo'))}"></label>
        <button class="btn btn-primary">Salvar</button></form></section>`;
    body += `<section class="card"><h2>Página de vendas da PM-SP</h2><p class="tiny muted">Endereço: <a href="/pm-sp" target="_blank">/pm-sp</a>. Sem link de checkout, o botão de compra leva para o WhatsApp.</p>
      <form method="post" action="/admin/concursos/vendas-pmsp" class="form">${csrfField(ctx.csrf)}
        <label class="field"><span>Preço exibido (igual ao da oferta na Greenn)</span><input name="pmsp_offer_price" value="${h(await settings.get('pmsp_offer_price'))}"></label>
        <label class="field"><span>Link do checkout Greenn da PM-SP (https)</span><input name="greenn_checkout_pmsp_vitalicio" value="${h(await settings.get('greenn_checkout_pmsp_vitalicio'))}"></label>
        <label class="field"><span>Vídeo de apresentação (link do YouTube ou arquivo .mp4)</span><input name="pmsp_video_url" value="${h(await settings.get('pmsp_video_url'))}"></label>
        <label class="field"><span>Pixel do Meta só da PM-SP (vazio = usa o pixel atual)</span><input name="pmsp_meta_pixel_id" value="${h(await settings.get('pmsp_meta_pixel_id'))}"></label>
        <button class="btn btn-primary">Salvar</button></form></section>`;
    page(ctx, 'Concursos', body);
  });

  route('POST', '/admin/concursos/taf', async (ctx) => {
    if (!guard(ctx)) return;
    for (const ex of contests.PMSP_TAF)
      for (const sx of ['M', 'F']) {
        const v = String(ctx.body[`${ex.id}_${sx}`] || '').trim().replace(',', '.');
        if (v && Number.isFinite(Number(v))) await settings.set(`pmsp_taf_${ex.id}_${sx}`, v);
      }
    redirect(ctx.res, '/admin/concursos?ok=1');
  });

  route('POST', '/admin/concursos/greenn', async (ctx) => {
    if (!guard(ctx)) return;
    for (const k of ['greenn_ids_pmsp_vitalicio', 'greenn_ids_completo', 'greenn_ids_pmsp_redacao_turbo']) await settings.set(k, String(ctx.body[k] || '').trim().slice(0, 300));
    redirect(ctx.res, '/admin/concursos?ok=1');
  });

  route('POST', '/admin/concursos/vendas-pmsp', async (ctx) => {
    if (!guard(ctx)) return;
    const price = String(ctx.body.pmsp_offer_price || '').trim().replace(',', '.');
    if (Number(price) > 0) await settings.set('pmsp_offer_price', price);
    const ck = String(ctx.body.greenn_checkout_pmsp_vitalicio || '').trim();
    await settings.set('greenn_checkout_pmsp_vitalicio', /^https:\/\//.test(ck) ? ck.slice(0, 400) : '');
    const vid = String(ctx.body.pmsp_video_url || '').trim();
    await settings.set('pmsp_video_url', /^https:\/\//.test(vid) ? vid.slice(0, 400) : '');
    await settings.set('pmsp_meta_pixel_id', String(ctx.body.pmsp_meta_pixel_id || '').replace(/\D/g, '').slice(0, 30));
    redirect(ctx.res, '/admin/concursos?ok=1');
  });

  route('POST', '/admin/concursos/:c', async (ctx) => {
    if (!guard(ctx)) return;
    const id = ctx.params.c;
    if (!contests.CONTESTS[id]) return redirect(ctx.res, '/admin/concursos');
    for (const f of contests.FIELDS) {
      let v = String(ctx.body[f] || '').trim().slice(0, 300);
      if (/url$/.test(f) && v && !/^https:\/\//.test(v)) continue;
      if (/insc|prova/.test(f) && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) continue;
      await settings.set(`c_${id}_${f}`, v);
    }
    redirect(ctx.res, '/admin/concursos?ok=1');
  });

  route('POST', '/admin/concursos/:c/retif', async (ctx) => {
    if (!guard(ctx)) return;
    const id = ctx.params.c;
    if (!contests.CONTESTS[id]) return redirect(ctx.res, '/admin/concursos');
    const c = await contests.info(id);
    const url = String(ctx.body.url || '').trim();
    const data = String(ctx.body.data || '').trim();
    c.retif.push({ titulo: String(ctx.body.titulo || 'Retificação').trim().slice(0, 120), data: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : '', url: /^https:\/\//.test(url) ? url.slice(0, 400) : '' });
    await settings.set(`c_${id}_retif`, JSON.stringify(c.retif));
    redirect(ctx.res, '/admin/concursos?ok=1');
  });

  route('POST', '/admin/concursos/:c/retif-remover', async (ctx) => {
    if (!guard(ctx)) return;
    const id = ctx.params.c;
    if (!contests.CONTESTS[id]) return redirect(ctx.res, '/admin/concursos');
    const c = await contests.info(id);
    c.retif.splice(Number(ctx.body.i), 1);
    await settings.set(`c_${id}_retif`, JSON.stringify(c.retif));
    redirect(ctx.res, '/admin/concursos?ok=1');
  });

  // ---------- Questões da PM-SP (tabela própria) ----------
  route('GET', '/admin/pmsp/questoes', async (ctx) => {
    if (!guard(ctx)) return;
    const st = ['draft', 'published'].includes(ctx.query.status) ? ctx.query.status : '';
    const rows = await db.all(`SELECT id, subject_id, topic, status FROM pmsp_questions ${st ? 'WHERE status = ?' : ''} ORDER BY subject_id, created_at LIMIT 500`, st ? [st] : []);
    const cnt = await db.all('SELECT subject_id AS s, status, COUNT(*) AS n FROM pmsp_questions GROUP BY subject_id, status');
    const c = (s, stt) => Number((cnt.find((r) => r.s === s && r.status === stt) || { n: 0 }).n);
    const name = (id) => (contests.PMSP_SUBJECTS.find((x) => x.id === id) || { name: id }).name;
    page(
      ctx,
      'Questões PM-SP',
      `${ctx.query.ok ? flash(`${ctx.query.ok} questões importadas como rascunho.`, 'success') : ''}${ctx.query.publicadas ? flash(`${ctx.query.publicadas} questões publicadas.`, 'success') : ''}${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
      <section class="card"><h2>Banco da PM-SP</h2><p class="tiny muted">Estas questões ficam numa tabela separada e só aparecem para alunos da PM-SP. Cadastre apenas questões inéditas, elaboradas para treino.</p>
        <div class="table-wrap"><table class="table"><thead><tr><th>Disciplina</th><th>Na prova</th><th>Publicadas</th><th>Rascunhos</th></tr></thead><tbody>
        ${contests.PMSP_SUBJECTS.map((s) => `<tr><td>${h(s.name)}</td><td>${s.n}</td><td>${c(s.id, 'published')}</td><td>${c(s.id, 'draft')}</td></tr>`).join('')}</tbody></table></div>
        <form method="post" action="/admin/pmsp/publicar" style="margin-top:10px">${csrfField(ctx.csrf)}<button class="btn btn-gold">Publicar todos os rascunhos</button></form></section>
      <section class="card"><h2>Importar CSV</h2><pre class="code">disciplina;assunto;enunciado;A;B;C;D;E;correta;comentario;origem</pre>
        <p class="tiny muted">Separado por ponto e vírgula, com cabeçalho. Códigos: ${contests.PMSP_SUBJECTS.map((s) => `<code>${s.id}</code>`).join(', ')}. "correta" é a letra. Tudo entra como rascunho.</p>
        <form method="post" action="/admin/pmsp/importar" class="form">${csrfField(ctx.csrf)}<textarea name="csv" rows="10" required></textarea><button class="btn btn-primary">Importar</button></form></section>
      <div class="filters"><a class="btn btn-ghost btn-sm" href="/admin/pmsp/questoes">Todas</a> <a class="btn btn-ghost btn-sm" href="?status=draft">Rascunhos</a> <a class="btn btn-ghost btn-sm" href="?status=published">Publicadas</a></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Disciplina</th><th>Assunto</th><th>Situação</th><th></th></tr></thead><tbody>
      ${rows.map((q) => `<tr><td>${h(name(q.subject_id))}</td><td>${h(q.topic)}</td><td><span class="tag ${q.status === 'published' ? 'green' : ''}">${q.status === 'published' ? 'publicada' : 'rascunho'}</span></td>
        <td><form method="post" action="/admin/pmsp/questoes/${h(q.id)}/excluir">${csrfField(ctx.csrf)}<button class="btn btn-ghost btn-sm">Excluir</button></form></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Nenhuma questão.</td></tr>'}
      </tbody></table></div>`
    );
  });

  route('POST', '/admin/pmsp/importar', async (ctx) => {
    if (!guard(ctx)) return;
    const rows = parseCsv(String(ctx.body.csv || ''));
    const subj = new Set(contests.PMSP_SUBJECTS.map((s) => s.id));
    if (rows.length < 2) return redirect(ctx.res, '/admin/pmsp/questoes?erro=' + encodeURIComponent('CSV vazio ou sem cabeçalho.'));
    let n = 0;
    const errors = [];
    const now = Date.now();
    for (let i = 1; i < rows.length; i++) {
      const [disc, topic, statement, a, b, c, d, e, correta, comment, source] = rows[i].map((x) => String(x || '').trim());
      const correct = LETTERS.indexOf(String(correta).toUpperCase());
      if (!subj.has(disc) || !topic || !statement || ![a, b, c, d, e].every(Boolean) || correct < 0 || !comment) {
        errors.push(i + 1);
        continue;
      }
      await db.insert('pmsp_questions', { id: crypto.randomUUID(), subject_id: disc, topic: topic.slice(0, 160), statement, options: JSON.stringify([a, b, c, d, e]), correct, explanation: comment, source: (source || 'Questão inédita').slice(0, 200), status: 'draft', created_at: now + i, updated_at: now + i });
      n++;
    }
    redirect(ctx.res, `/admin/pmsp/questoes?ok=${n}` + (errors.length ? `&erro=${encodeURIComponent(`Linhas ignoradas: ${errors.slice(0, 20).join(', ')}`)}` : ''));
  });

  route('POST', '/admin/pmsp/publicar', async (ctx) => {
    if (!guard(ctx)) return;
    const r = await db.run("UPDATE pmsp_questions SET status = 'published', updated_at = ? WHERE status = 'draft'", [Date.now()]);
    redirect(ctx.res, `/admin/pmsp/questoes?publicadas=${r.changes}`);
  });

  route('POST', '/admin/pmsp/questoes/:id/excluir', async (ctx) => {
    if (!guard(ctx)) return;
    await db.run('DELETE FROM pmsp_questions WHERE id = ?', [ctx.params.id]);
    redirect(ctx.res, '/admin/pmsp/questoes');
  });

  // ---------- Materiais ----------
  function materialForm(ctx, m, subjects, action, err) {
    return `${err ? flash(err, 'error') : ''}<form method="post" action="${action}" class="card form">${csrfField(ctx.csrf)}
      <label>Disciplina<select name="subject_id">${subjects.map((x) => `<option value="${h(x.id)}"${x.id === m.subject_id ? ' selected' : ''}>${h(x.name)}</option>`).join('')}</select></label>
      <label>Título<input name="title" maxlength="200" required value="${h(m.title || '')}"></label>
      <label>Tempo de leitura (min)<input name="minutes" type="number" min="1" max="120" value="${h(m.minutes || 5)}"></label>
      <label>Ordem<input name="sort" type="number" value="${h(m.sort || 0)}"></label>
      <label>Texto<textarea name="body" rows="22" required>${h(m.body || '')}</textarea></label>
      <p class="tiny muted">Formato: <b>## Subtítulo</b> · <b>- item de lista</b> · <b>! destaque "cai muito"</b> · <b>? dica</b> · <b>**negrito**</b>. Linha em branco separa parágrafos.</p>
      <label>Situação<select name="status"><option value="published"${m.status !== 'draft' ? ' selected' : ''}>Publicado</option><option value="draft"${m.status === 'draft' ? ' selected' : ''}>Rascunho</option></select></label>
      <button class="btn btn-primary" type="submit">Salvar</button></form>`;
  }
  function readMaterial(b) {
    const d = {
      subject_id: String(b.subject_id || ''),
      title: String(b.title || '').trim().slice(0, 200),
      body: String(b.body || '').slice(0, 60000),
      minutes: Math.max(1, Math.min(120, Number(b.minutes) || 5)),
      sort: Number(b.sort) || 0,
      status: b.status === 'draft' ? 'draft' : 'published',
    };
    return { d, ok: d.subject_id && d.title && d.body.trim() };
  }

  route('GET', '/admin/materiais', async (ctx) => {
    if (!guard(ctx)) return;
    const rows = await db.all('SELECT m.id, m.title, m.status, m.sort, s.name AS subject FROM materials m LEFT JOIN subjects s ON s.id = m.subject_id ORDER BY s.sort, m.sort');
    const reads = await db.all('SELECT material_id, COUNT(*) AS n FROM material_reads GROUP BY material_id');
    const rm = new Map(reads.map((r) => [r.material_id, Number(r.n)]));
    page(ctx, 'Materiais', `<p><a class="btn btn-primary" href="/admin/materiais/novo">Novo material</a></p>
      <div class="card"><table class="table"><thead><tr><th>Disciplina</th><th>Título</th><th>Situação</th><th>Leituras</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${h(r.subject || '')}</td><td><a href="/admin/materiais/${h(r.id)}">${h(r.title)}</a></td><td>${r.status === 'draft' ? 'Rascunho' : 'Publicado'}</td><td>${rm.get(r.id) || 0}</td></tr>`).join('')}
      </tbody></table></div>`);
  });

  route('GET', '/admin/materiais/novo', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    page(ctx, 'Novo material', materialForm(ctx, { sort: 100 }, subjects, '/admin/materiais/novo'));
  });

  route('POST', '/admin/materiais/novo', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    const { d, ok } = readMaterial(ctx.body);
    if (!ok) return page(ctx, 'Novo material', materialForm(ctx, d, subjects, '/admin/materiais/novo', 'Preencha disciplina, título e texto.'));
    await db.insert('materials', { id: 'm-' + crypto.randomUUID().slice(0, 18), ...d, updated_at: Date.now() });
    redirect(ctx.res, '/admin/materiais');
  });

  route('GET', '/admin/materiais/:id', async (ctx) => {
    if (!guard(ctx)) return;
    const m = await db.get('SELECT * FROM materials WHERE id = ?', [ctx.params.id]);
    if (!m) return redirect(ctx.res, '/admin/materiais');
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    page(ctx, 'Editar material', materialForm(ctx, m, subjects, `/admin/materiais/${encodeURIComponent(m.id)}`) + `<p><a href="/app/materiais/ler/${h(m.id)}">Ver como aluno</a></p>`);
  });

  route('POST', '/admin/materiais/:id', async (ctx) => {
    if (!guard(ctx)) return;
    const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
    const { d, ok } = readMaterial(ctx.body);
    if (!ok) return page(ctx, 'Editar material', materialForm(ctx, { id: ctx.params.id, ...d }, subjects, `/admin/materiais/${encodeURIComponent(ctx.params.id)}`, 'Preencha disciplina, título e texto.'));
    await db.run('UPDATE materials SET subject_id = ?, title = ?, body = ?, minutes = ?, sort = ?, status = ?, updated_at = ? WHERE id = ?', [d.subject_id, d.title, d.body, d.minutes, d.sort, d.status, Date.now(), ctx.params.id]);
    redirect(ctx.res, '/admin/materiais');
  });

  // ---------- Greenn ----------
  route('GET', '/admin/greenn', async (ctx) => {
    if (!guard(ctx)) return;
    const token = await settings.greennToken();
    const url = `${config.baseUrl}/webhooks/greenn/${token}`;
    const v = {};
    for (const k of ['greenn_ids_vitalicio', 'greenn_ids_mensal', 'greenn_checkout_vitalicio', 'greenn_checkout_mensal']) v[k] = await settings.get(k);
    const events = await db.all("SELECT id, payload, created_at FROM webhook_events WHERE provider = 'greenn' ORDER BY created_at DESC LIMIT 30");
    const rows = events
      .map((e) => {
        let p = {};
        try { p = JSON.parse(e.payload); } catch (_) {}
        const d = new Date(Number(e.created_at) - 3 * 3600000).toISOString().replace('T', ' ').slice(0, 16);
        return `<tr><td>${h(d)}</td><td>${h(p.status || '')}</td><td>${h(p.email || '')}</td><td>${h(p.sale || '')}</td><td>${h(p.plan || '')}</td><td>${h(p.result || '')}</td></tr>`;
      })
      .join('');
    page(ctx, 'Integração Greenn', `${ctx.query.ok ? flash('Configurações salvas.', 'success') : ''}
      <section class="card"><h2>1. URL do webhook</h2>
        <p>Na Greenn, abra o produto, vá em <b>Integrações &gt; Webhook</b>, cole esta URL e marque os eventos de <b>venda</b> (paga, reembolsada e chargeback).</p>
        <input readonly value="${h(url)}" onclick="this.select()">
        <p class="tiny muted">Essa URL é secreta: quem tiver ela consegue liberar acessos. Se vazar, gere outra.</p>
        <form method="post" action="/admin/greenn/novo-token">${csrfField(ctx.csrf)}<button class="btn btn-ghost btn-sm" type="submit">Gerar nova URL</button></form>
      </section>
      <section class="card"><h2>2. Página de obrigado</h2>
        <p>No produto da Greenn, use como página de obrigado:</p>
        <input readonly value="${h(config.baseUrl)}/acesso-liberado" onclick="this.select()">
      </section>
      <form method="post" action="/admin/greenn" class="card form">${csrfField(ctx.csrf)}
        <h2>3. Produtos e checkout</h2>
        <p class="tiny muted">Identificadores do produto ou da oferta na Greenn (id, id público ou hash da oferta), separados por vírgula.</p>
        <label>Vitalício: identificadores<input name="greenn_ids_vitalicio" value="${h(v.greenn_ids_vitalicio)}"></label>
        <label>Produto principal: link do checkout Greenn (com os adicionais: ...&b_id_1=...&b_offer_1=...)<input name="greenn_checkout_vitalicio" placeholder="https://..." value="${h(v.greenn_checkout_vitalicio)}"></label>
        <label>Preço do produto principal exibido na página (tem que ser IGUAL ao da oferta do link acima)<input name="offer_price" inputmode="decimal" value="${h(await settings.get('offer_price'))}"></label>
        <label>Adicional 1 do checkout (Nome|preço), na mesma ordem do b_offer_1<input name="offer_bump1" value="${h(await settings.get('offer_bump1'))}"></label>
        <label>Adicional 2 do checkout (Nome|preço), na mesma ordem do b_offer_2<input name="offer_bump2" value="${h(await settings.get('offer_bump2'))}"></label>
        <label>30 dias: identificadores<input name="greenn_ids_mensal" value="${h(v.greenn_ids_mensal)}"></label>
        <label>30 dias: link do checkout Greenn<input name="greenn_checkout_mensal" placeholder="https://..." value="${h(v.greenn_checkout_mensal)}"></label>
        <p class="tiny muted">Com o link preenchido, os botões de compra do site levam direto ao checkout da Greenn. Vazio, continua no Mercado Pago.</p>
        <button class="btn btn-primary" type="submit">Salvar</button>
      </form>
      <form method="post" action="/admin/pixel" class="card form">${csrfField(ctx.csrf)}
        <h2>4. Pixel do Meta</h2>
        <p class="tiny muted">ID do Pixel (só números), no Gerenciador de Eventos. A página de vendas envia PageView, ViewContent (quando a oferta aparece) e InitiateCheckout (clique no botão de compra). A compra (Purchase) é registrada pela Greenn: configure o mesmo Pixel no produto, na Greenn.</p>
        <label>ID do Pixel<input name="meta_pixel_id" inputmode="numeric" value="${h(await settings.get('meta_pixel_id'))}"></label>
        <label>WhatsApp de atendimento (com DDI e DDD, só números, ex.: 5581999998888). Preenchido, aparece o botão "Tirar dúvida no WhatsApp" na página de vendas<input name="support_whatsapp" inputmode="numeric" value="${h(await settings.get('support_whatsapp'))}"></label>
        <label>ID do pixel na UTMify (se preenchido, a página carrega o script de UTMs da UTMify; o Pixel do Meta acima continua sendo usado direto)<input name="utmify_pixel_id" value="${h(await settings.get('utmify_pixel_id'))}"></label>
        <button class="btn btn-primary" type="submit">Salvar pixel</button>
      </form>
      <section class="card"><h2>Últimos avisos recebidos</h2>
        ${rows ? `<div class="table-wrap"><table class="table"><thead><tr><th>Quando</th><th>Status</th><th>E-mail</th><th>Pedido</th><th>Plano</th><th>Resultado</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted">Nenhum aviso ainda. Use o botão de teste do webhook na Greenn para conferir.</p>'}
      </section>`);
  });

  route('POST', '/admin/greenn', async (ctx) => {
    if (!guard(ctx)) return;
    for (const k of ['greenn_ids_vitalicio', 'greenn_ids_mensal']) await settings.set(k, String(ctx.body[k] || '').slice(0, 500));
    const price = String(ctx.body.offer_price || '').replace(/[^\d,.]/g, '').replace(',', '.');
    if (Number(price) > 0) await settings.set('offer_price', price);
    for (const k of ['offer_bump1', 'offer_bump2']) if (ctx.body[k] !== undefined) await settings.set(k, String(ctx.body[k]).slice(0, 120));
    for (const k of ['greenn_checkout_vitalicio', 'greenn_checkout_mensal']) {
      const u = String(ctx.body[k] || '').trim().slice(0, 500);
      await settings.set(k, /^https:\/\//.test(u) ? u : '');
    }
    redirect(ctx.res, '/admin/greenn?ok=1');
  });

  route('POST', '/admin/pixel', async (ctx) => {
    if (!guard(ctx)) return;
    await settings.set('meta_pixel_id', String(ctx.body.meta_pixel_id || '').replace(/\D/g, '').slice(0, 20));
    const cu = String(ctx.body.community_url || '').trim().slice(0, 300);
    await settings.set('community_url', /^https:\/\//.test(cu) ? cu : '');
    await settings.set('support_whatsapp', String(ctx.body.support_whatsapp || '').replace(/\D/g, '').slice(0, 15));
    await settings.set('utmify_pixel_id', String(ctx.body.utmify_pixel_id || '').replace(/[^a-f0-9]/gi, '').slice(0, 40));
    redirect(ctx.res, '/admin/greenn?ok=1');
  });

  route('POST', '/admin/greenn/novo-token', async (ctx) => {
    if (!guard(ctx)) return;
    await settings.set('greenn_token_rot', String(Number((await settings.get('greenn_token_rot')) || 0) + 1));
    redirect(ctx.res, '/admin/greenn');
  });

  route('GET', '/admin/pedidos', async (ctx) => {
    if (!guard(ctx)) return;
    const rows = await db.all('SELECT o.*, u.email FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 300');
    const label = { pending: 'Aguardando', approved: 'Aprovado', refunded: 'Reembolsado', charged_back: 'Estornado', cancelled: 'Cancelado' };
    page(
      ctx,
      'Pedidos',
      `<div class="table-wrap"><table class="table"><thead><tr><th>Data</th><th>Aluno</th><th>Plano</th><th>Valor</th><th>Situação</th><th>Pagamento MP</th></tr></thead><tbody>
      ${rows
        .map(
          (o) => `<tr><td>${brDate(dayKey(Number(o.created_at)))}</td><td>${h(o.email)}</td><td>${h(plans[o.plan] ? plans[o.plan].name : o.plan)}</td><td>R$ ${(o.amount_cents / 100).toFixed(2).replace('.', ',')}</td>
          <td><span class="tag ${o.status === 'approved' ? 'green' : o.status === 'pending' ? 'gold' : 'red'}">${h(label[o.status] || o.status)}</span></td><td class="tiny">${h(o.mp_payment_id || '–')}</td></tr>`
        )
        .join('')}</tbody></table></div>`
    );
  });
};
