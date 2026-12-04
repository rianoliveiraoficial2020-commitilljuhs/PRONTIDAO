'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const { plans } = require('../config');
const { html, redirect } = require('../http');
const { appPage, topbar, h, flash, csrfField, brDate } = require('../views/layout');
const { grantAccess } = require('../services/payments');
const ai = require('../services/ai');
const { dayKey } = require('../services/stats');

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
  const nav = `<nav class="admin-nav"><a href="/admin">Painel</a><a href="/admin/questoes">Questões</a><a href="/admin/questoes/nova">Nova</a><a href="/admin/importar">Importar CSV</a><a href="/admin/gerar">Gerar com IA</a><a href="/admin/usuarios">Alunos</a><a href="/admin/pedidos">Pedidos</a><a href="/app">Ver app</a></nav>`;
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
      ['Acessos ativos', await n("SELECT COUNT(DISTINCT user_id) AS n FROM entitlements WHERE status = 'active' AND (ends_at IS NULL OR ends_at > ?)", [now])],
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
    page(
      ctx,
      'Questões',
      `<p><a href="?">Todas</a> · <a href="?status=draft">Rascunhos</a> · <a href="?status=published">Publicadas</a></p>
      <div class="table-wrap"><table class="table"><thead><tr><th>Disciplina</th><th>Assunto</th><th>Situação</th><th>Origem</th><th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${h(r.subject)}</td><td>${h(r.topic)}</td><td><span class="tag ${r.status === 'published' ? 'green' : 'gold'}">${r.status === 'published' ? 'Publicada' : 'Rascunho'}</span></td><td class="tiny">${h(r.source)}</td><td><a href="/admin/questoes/${h(r.id)}">Editar</a></td></tr>`).join('')}
      </tbody></table></div>`
    );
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
      `${ai.enabled() ? '' : flash('Configure a chave da IA (ANTHROPIC_API_KEY) na Hostinger para usar o gerador.', 'error')}${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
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
    for (const e of ents) map[e.user_id] = e;
    page(
      ctx,
      'Alunos',
      `${ctx.query.ok ? flash('Acesso liberado.', 'success') : ''}<div class="table-wrap"><table class="table"><thead><tr><th>Nome</th><th>E-mail</th><th>Cadastro</th><th>Acesso</th><th>Liberar manualmente</th></tr></thead><tbody>
      ${rows
        .map((u) => {
          const e = map[u.id];
          return `<tr><td>${h(u.name)}</td><td>${h(u.email)}</td><td>${brDate(dayKey(Number(u.created_at)))}</td>
          <td>${e ? `<span class="tag green">${h(plans[e.plan] ? plans[e.plan].name : e.plan)}${e.ends_at ? ` até ${brDate(dayKey(Number(e.ends_at)))}` : ''}</span>` : '<span class="tag">sem acesso</span>'}</td>
          <td><form method="post" action="/admin/liberar" class="inline-form">${csrfField(ctx.csrf)}<input type="hidden" name="user_id" value="${h(u.id)}">
            <select name="plan"><option value="mensal">30 dias</option><option value="vitalicio">Vitalício</option></select><button class="btn btn-sm">Liberar</button></form></td></tr>`;
        })
        .join('')}</tbody></table></div>`
    );
  });

  route('POST', '/admin/liberar', async (ctx) => {
    if (!guard(ctx)) return;
    const user = await db.get('SELECT id FROM users WHERE id = ?', [ctx.body.user_id]);
    const plan = plans[ctx.body.plan];
    if (!user || !plan) return redirect(ctx.res, '/admin/usuarios');
    const now = Date.now();
    const order = { id: crypto.randomUUID(), user_id: user.id, plan: plan.id, amount_cents: 0, status: 'approved', mp_preference_id: null, mp_payment_id: 'manual', created_at: now, updated_at: now };
    await db.insert('orders', order);
    await grantAccess(order, `Liberado manualmente por ${ctx.user.email}`);
    redirect(ctx.res, '/admin/usuarios?ok=1');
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
