'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const { config } = require('../config');
const { redirect } = require('../http');
const { topbar, h, icon, flash, csrfField, brDate } = require('../views/layout');
const { guard, page, subjectsAll } = require('./common');
const stats = require('../services/stats');
const ai = require('../services/ai');
const { buildPlan, parseDay } = require('../services/plan');
const settings = require('../services/settings');

const THEMES = [
  'Desafios da ressocialização no sistema prisional brasileiro',
  'Superlotação carcerária e seus impactos na segurança pública',
  'O papel da educação e do trabalho na redução da reincidência criminal',
  'Tecnologia e inteligência na segurança das unidades prisionais',
  'Saúde mental dos profissionais de segurança pública',
  'Violência contra a mulher e a resposta do Estado',
];

const TAF = [
  { id: 'barra', name: 'Barra fixa (dinâmica) ou suspensão', unit: 'repetições ou segundos', short: 'rep/s' },
  { id: 'impulsao', name: 'Impulsão horizontal', unit: 'centímetros', short: 'cm' },
  { id: 'abdominal', name: 'Flexão abdominal', unit: 'repetições', short: 'rep' },
  { id: 'corrida', name: 'Corrida de 12 minutos', unit: 'metros', short: 'm' },
];

const ESSAY_WEEK_LIMIT = 2;

module.exports = function (route) {
  // ---------- Mais ----------
  route('GET', '/app/mais', async (ctx) => {
    if (!(await guard(ctx))) return;
    const items = [
      ['/app/materiais', 'book', 'Materiais', 'Resumos de todas as disciplinas'],
      ['/app/revisar', 'review', 'Revisar', 'Flashcards de lei seca'],
      ['/app/conquistas', 'trophy', 'Conquistas', 'Patente, XP e medalhas'],
      ['/app/plano', 'plan', 'Meu plano', 'Fases e blocos de estudo até a prova'],
      ['/app/desempenho', 'chart', 'Meu desempenho', 'Acerto por disciplina e evolução'],
      ['/app/caderno', 'errors', 'Caderno de erros', 'Tudo o que você errou, para refazer'],
      ['/app/diagnostico', 'star', 'Diagnóstico', 'Descubra seus pontos fracos'],
      ['/app/tutor', 'chat', 'Tutor IA', 'Tire dúvidas e ajuste seu estudo'],
      ['/app/redacao', 'pen', 'Redação', 'Correção com nota estimada e dicas'],
      ['/app/taf', 'run', 'Preparação TAF', 'Registre treinos e acompanhe metas'],
      ['/app/edital', 'doc', 'Edital', 'Edital oficial, datas e retificações'],
      ['/app/perfil', 'user', 'Meu perfil', 'Rotina, data da prova e senha'],
    ];
    // Bônus do vitalício: comunidade de alunos (link configurado no admin).
    const community = await settings.get('community_url');
    const isLifetime = ctx.user.isAdmin || (ctx.entitlement && ['vitalicio', 'completo'].includes(ctx.entitlement.plan));
    if (isLifetime && /^https:\/\//.test(community)) items.unshift([community, 'chat', 'Comunidade de alunos', 'Bônus do vitalício: entre no grupo']);
    if (ctx.user.isAdmin) items.push(['/admin', 'chart', 'Administração', 'Questões, alunos e pedidos']);
    page(ctx, {
      title: 'Mais',
      active: 'mais',
      header: topbar('Mais'),
      body: `<div class="menu-grid">${items.map(([href, ic, t, s], i) => `<a class="menu-tile rise" style="animation-delay:${i * 0.03}s" href="${h(href)}"${/^https:/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${icon(ic, 24)}<strong>${t}</strong><span>${s}</span></a>`).join('')}</div>
        <form method="post" action="/sair" class="center">${csrfField(ctx.csrf)}<button class="btn btn-ghost" type="submit">Sair da conta</button></form>`,
    });
  });

  // ---------- Tutor ----------
  route('GET', '/app/tutor', async (ctx) => {
    if (!(await guard(ctx))) return;
    const msgs = await db.all('SELECT * FROM tutor_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 30', [ctx.user.id]);
    msgs.reverse();
    const used = await ai.usageToday(ctx.user.id);
    const days = Math.max(0, Math.ceil((parseDay(ctx.user.exam_date || config.examDate) - Date.now()) / stats.DAY));
    const chips = ['Como está meu ritmo para a prova?', 'Me explica a remição de pena da LEP', 'O que devo estudar hoje?', 'Estou desanimado hoje'];
    const welcome = `Olá, ${h(String(ctx.user.name).split(' ')[0])}! Eu conheço seu desempenho e seu plano. Pergunte sobre a matéria ou sobre como organizar o estudo até a prova.`;
    page(ctx, {
      title: 'Tutor IA',
      active: 'mais',
      header: `<header class="topbar tutor-top"><a href="/app/mais" class="icon-btn" aria-label="Voltar">${icon('back')}</a><span class="tutor-avatar">${icon('star', 20)}</span><span class="tutor-title"><h1>Tutor da Operação</h1><span class="tiny muted">${days} dias até a prova</span></span></header>`,
      body: `${ai.enabled() ? '' : flash('O tutor com IA será ativado em breve. Você já pode usar todo o resto do app.', 'info')}${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
        <div class="chat" id="chat">
          <div class="bubble ai">${welcome}</div>
          ${msgs.map((m) => `<div class="bubble ${m.role === 'user' ? 'me' : 'ai'}">${h(m.content)}</div>`).join('')}
        </div>
        <form method="post" action="/app/tutor" class="chat-form" data-chat>${csrfField(ctx.csrf)}
          <div class="chips">${chips.map((c) => `<button class="chip-btn" type="submit" name="msg" value="${h(c)}" ${ai.enabled() ? '' : 'disabled'}>${h(c)}</button>`).join('')}</div>
          <div class="chat-input"><label class="sr" for="msg">Mensagem</label><input id="msg" name="texto" maxlength="600" placeholder="Pergunte sobre a matéria ou seu plano" ${ai.enabled() ? '' : 'disabled'} autocomplete="off">
          <button class="btn btn-primary" type="submit" ${ai.enabled() ? '' : 'disabled'} aria-label="Enviar">${icon('arrow', 20)}</button></div>
          <p class="tiny muted center">Respostas geradas por IA a partir dos seus dados. Hoje: ${used} de ${config.ai.dailyLimit} interações.</p>
        </form>`,
    });
  });

  route('POST', '/app/tutor', async (ctx) => {
    if (!(await guard(ctx))) return;
    const msg = String(ctx.body.msg || ctx.body.texto || '').trim().slice(0, 600);
    if (!msg) return redirect(ctx.res, '/app/tutor');
    // contexto do aluno
    const ov = await stats.overview(ctx.user.id);
    const per = await stats.subjectStats(ctx.user.id);
    const subjects = await subjectsAll();
    const plan = await buildPlan(ctx.user);
    const today = plan.dayPlan(Date.now());
    const days = Math.max(0, Math.ceil((parseDay(ctx.user.exam_date || config.examDate) - Date.now()) / stats.DAY));
    const subjLines = subjects
      .filter((s) => per[s.id])
      .map((s) => `${s.name}: ${Math.round((per[s.id].hits / per[s.id].total) * 100)}% em ${per[s.id].total} questões`)
      .join('; ');
    const context = [
      `Nome: ${String(ctx.user.name).split(' ')[0]}`,
      `Concurso: ${config.examName}, prova em ${days} dias (${ctx.user.exam_date || config.examDate})`,
      `Rotina: ${ctx.user.hours_per_day || 2}h por dia, ${ctx.user.days_per_week || 6} dias por semana`,
      `Fase atual do plano: ${today.phase ? today.phase.name : 'descanso hoje'}`,
      `Blocos de hoje: ${today.rest ? 'descanso' : today.blocks.map((b) => b.title).join(', ')}`,
      `Acerto geral: ${ov.acc === null ? 'sem dados' : ov.acc + '%'} em ${ov.total} questões; sequência de ${ov.streak} dias`,
      `Por disciplina: ${subjLines || 'sem dados ainda'}`,
    ].join('\n');
    const hist = (await db.all('SELECT role, content FROM tutor_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [ctx.user.id])).reverse();
    const r = await ai.tutorReply(ctx.user.id, context, hist.concat({ role: 'user', content: msg }));
    if (r.error) return redirect(ctx.res, '/app/tutor?erro=' + encodeURIComponent(r.error));
    const now = Date.now();
    await db.insert('tutor_messages', { id: crypto.randomUUID(), user_id: ctx.user.id, role: 'user', content: msg, created_at: now });
    await db.insert('tutor_messages', { id: crypto.randomUUID(), user_id: ctx.user.id, role: 'assistant', content: r.text, created_at: now + 1 });
    redirect(ctx.res, '/app/tutor#fim');
  });

  // ---------- Redação ----------
  // Corrige uma redação pendente. Usa o status 'corrigindo' como trava para não chamar a IA duas vezes;
  // se a tentativa anterior travou há mais de 3 minutos, tenta de novo. Retorna true se corrigiu.
  async function tryCorrectEssay(id) {
    if (!ai.enabled()) return false;
    const now = Date.now();
    const lock = await db.run(
      "UPDATE essays SET status = 'corrigindo', corrected_at = ? WHERE id = ? AND result IS NULL AND (status = 'aguardando' OR (status = 'corrigindo' AND corrected_at < ?))",
      [now, id, now - 3 * 60 * 1000]
    );
    if (!lock.changes) return false;
    const e = await db.get('SELECT theme, text FROM essays WHERE id = ?', [id]);
    const photo = await db.get('SELECT mime, data FROM essay_photos WHERE essay_id = ?', [id]);
    try {
      const result = await ai.correctEssay(e.theme, e.text, photo ? { mime: photo.mime, data: photo.data } : null);
      if (result.ilegivel) {
        await db.run("UPDATE essays SET status = 'ilegivel', corrected_at = ? WHERE id = ?", [Date.now(), id]);
        await db.run('DELETE FROM essay_photos WHERE essay_id = ?', [id]);
        return true;
      }
      const text = result.transcricao || e.text;
      delete result.transcricao;
      await db.run("UPDATE essays SET status = 'corrigida', text = ?, result = ?, corrected_at = ? WHERE id = ?", [text, JSON.stringify(result), Date.now(), id]);
      await db.run('DELETE FROM essay_photos WHERE essay_id = ?', [id]);
      return true;
    } catch (err) {
      console.error('Correção falhou:', err.message);
      await db.run("UPDATE essays SET status = 'aguardando', corrected_at = NULL WHERE id = ?", [id]);
      return false;
    }
  }

  route('GET', '/app/redacao', async (ctx) => {
    if (!(await guard(ctx))) return;
    const list = await db.all('SELECT id, theme, status, result, created_at FROM essays WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [ctx.user.id]);
    const weekIdx = Math.floor(Date.now() / (7 * stats.DAY)) % THEMES.length;
    const weekTheme = THEMES[weekIdx];
    const used = list.filter((e) => Number(e.created_at) > Date.now() - 7 * stats.DAY && e.status !== 'ilegivel').length;
    const hist = list
      .map((e) => {
        let nota = '';
        if (e.result) {
          const r = JSON.parse(e.result);
          nota = `${(r.conteudo + r.estrutura + r.lingua).toFixed(1).replace('.', ',')}`;
        }
        return `<li><a href="/app/redacao/${h(e.id)}"><span><strong>${h(e.theme)}</strong><span class="tiny muted">${brDate(stats.dayKey(Number(e.created_at)))} · ${e.status === 'corrigida' ? 'corrigida' : e.status === 'ilegivel' ? 'foto ilegível' : 'aguardando correção'}</span></span><strong>${nota ? nota + '/10' : '–'}</strong></a></li>`;
      })
      .join('');
    page(ctx, {
      title: 'Redação',
      active: 'mais',
      header: topbar('Redação', { back: '/app/mais' }),
      body: `${ctx.query.erro ? flash(ctx.query.erro, 'error') : ''}
        <section class="card rise"><span class="eyebrow dark">TEMA DA SEMANA</span><h2>${h(weekTheme)}</h2>
          <p class="muted tiny">Na prova da PPPE, a redação vale 10 pontos, com até 30 linhas sobre um tema de atualidade. Treine escrevendo à mão, como na prova, e envie a foto da folha.</p>
          <form method="post" action="/app/redacao" class="form" data-essay>${csrfField(ctx.csrf)}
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
              <p class="tiny muted">Escreva à mão como na prova, com letra legível. A IA lê a sua letra, transcreve o texto e corrige. Confira a transcrição na correção.</p>
            </div>` : '<input type="hidden" name="mode" value="texto">'}
            <div data-mode-panel="texto"${ai.enabled() ? ' hidden' : ''}>
              <label class="field"><span>Seu texto</span><textarea name="text" rows="16" maxlength="4000" data-lines></textarea></label>
              <p class="tiny muted" data-line-count>Cerca de 0 de 30 linhas</p>
            </div>
            <button class="btn btn-primary block" type="submit" ${used >= ESSAY_WEEK_LIMIT ? 'disabled' : ''}>Enviar para correção</button>
            <p class="tiny muted">${used >= ESSAY_WEEK_LIMIT ? `Você já enviou ${ESSAY_WEEK_LIMIT} redações nos últimos 7 dias. Use esse tempo para reescrever a última com as correções.` : `Até ${ESSAY_WEEK_LIMIT} correções por semana. A nota é uma estimativa da IA, não a nota oficial da banca.`}</p>
          </form></section>
        <section class="card"><h2>Minhas redações</h2>${hist ? `<ul class="hist">${hist}</ul>` : '<p class="muted">Suas redações corrigidas aparecem aqui.</p>'}</section>`,
    });
  });

  route('POST', '/app/redacao', async (ctx) => {
    if (!(await guard(ctx))) return;
    const theme = THEMES.includes(ctx.body.theme) ? ctx.body.theme : THEMES[0];
    const back = (msg) => redirect(ctx.res, '/app/redacao?erro=' + encodeURIComponent(msg));
    let photo = null;
    let text = String(ctx.body.text || '').trim().slice(0, 4000);
    if (ctx.body.mode === 'foto') {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(ctx.body.photo || ''));
      if (!m) return back('Tire ou escolha a foto da redação antes de enviar.');
      if (!ai.enabled()) return back('A leitura de foto ainda não está ativa. Digite o texto, por favor.');
      if (m[2].length > 3.5 * 1024 * 1024) return back('A foto ficou grande demais. Tente de novo com a câmera do celular.');
      photo = { mime: m[1], data: m[2] };
      text = '';
    } else if (text.length < 400) {
      return back('O texto está curto demais. Escreva pelo menos uns 7 a 8 parágrafos curtos.');
    }
    const recent = await db.get("SELECT COUNT(*) AS n FROM essays WHERE user_id = ? AND created_at > ? AND status <> 'ilegivel'", [ctx.user.id, Date.now() - 7 * stats.DAY]);
    if (Number(recent.n) >= ESSAY_WEEK_LIMIT) return back('Limite de correções da semana atingido.');
    const id = crypto.randomUUID();
    await db.insert('essays', { id, user_id: ctx.user.id, theme, text, status: 'aguardando', result: null, created_at: Date.now(), corrected_at: null });
    if (photo) await db.insert('essay_photos', { essay_id: id, mime: photo.mime, data: photo.data, created_at: Date.now() });
    await tryCorrectEssay(id);
    redirect(ctx.res, `/app/redacao/${id}`);
  });

  route('GET', '/app/redacao/:id', async (ctx) => {
    if (!(await guard(ctx))) return;
    let e = await db.get('SELECT * FROM essays WHERE id = ? AND user_id = ?', [ctx.params.id, ctx.user.id]);
    if (!e) return redirect(ctx.res, '/app/redacao');
    // Redação salva antes da IA ser ativada (ou cuja correção falhou): corrige ao abrir.
    if (!e.result && (await tryCorrectEssay(e.id))) e = await db.get('SELECT * FROM essays WHERE id = ?', [e.id]);
    let body;
    if (e.status === 'ilegivel') {
      body = `<section class="card">${flash('A IA não conseguiu ler a sua foto. Tire outra com a folha inteira, reta, com boa luz e letra bem legível. Esta tentativa não conta no seu limite da semana.', 'error')}
        <h2>${h(e.theme)}</h2><a class="btn btn-primary block" href="/app/redacao">Enviar outra foto</a></section>`;
    } else if (!e.result) {
      body = `<section class="card">${flash(ai.enabled() ? 'A correção não ficou pronta agora. Recarregue a página em alguns minutos.' : 'Sua redação foi salva. A correção por IA será feita assim que for ativada.', 'info')}
        <h2>${h(e.theme)}</h2>${e.text ? `<div class="essay-text">${h(e.text)}</div>` : '<p class="muted">Foto recebida. A IA vai ler a sua letra e corrigir.</p>'}</section>`;
    } else {
      const r = JSON.parse(e.result);
      const total = r.conteudo + r.estrutura + r.lingua;
      let marked = h(e.text);
      r.erros.forEach((er, i) => {
        const t = h(er.trecho);
        if (t && marked.includes(t)) marked = marked.replace(t, `<mark class="err" data-err="${i}" tabindex="0">${t}</mark>`);
      });
      const crit = [
        ['Conteúdo e tema', r.conteudo, 4],
        ['Estrutura e argumentação', r.estrutura, 3],
        ['Domínio da língua', r.lingua, 3],
      ];
      body = `
        <section class="card rise essay-score"><div class="count gold-ring"><strong>${total.toFixed(1).replace('.', ',')}</strong><span>de 10</span></div>
          <div><span class="eyebrow dark">NOTA ESTIMADA PELA IA</span><h2>${h(e.theme)}</h2><p class="muted tiny">${h(r.resumo)}</p></div></section>
        <section class="card rise">${crit.map(([n, v, m]) => `<div class="sbar"><span class="sbar-top"><span>${n}</span><strong>${v.toFixed(1).replace('.', ',')} / ${m}</strong></span><span class="bar"><span class="${v / m >= 0.75 ? 'ok' : v / m >= 0.6 ? 'mid' : 'warn'}" style="width:${Math.round((v / m) * 100)}%"></span></span></div>`).join('')}</section>
        <section class="card"><h2>Correção (${r.erros.length})</h2><p class="tiny muted">${r.fromPhoto ? 'Este é o texto que a IA leu da sua foto. Se alguma palavra saiu diferente do que você escreveu, é dúvida de leitura da letra, não erro seu. ' : ''}Toque nos trechos marcados para ver a correção.</p>
          <div class="essay-text">${marked}</div>
          <div class="err-list-box">${r.erros.map((er, i) => `<div class="err-item" data-err-item="${i}"><span class="tag red">${h(er.tipo)}</span><p><s>${h(er.trecho)}</s> → <strong class="ok-text">${h(er.correcao)}</strong></p><p class="tiny">${h(er.explicacao)}</p></div>`).join('')}</div></section>
        <section class="card dark"><h2>${r.melhorias.length} ajustes para a próxima</h2><ol class="tips">${r.melhorias.map((m) => `<li>${h(m)}</li>`).join('')}</ol></section>
        <p class="tiny muted">Nota estimada pela IA com base em critérios de correção de concursos. Não é a nota oficial da banca.</p>`;
    }
    page(ctx, { title: 'Redação', active: 'mais', header: topbar('Correção da redação', { back: '/app/redacao' }), body });
  });

  // ---------- TAF ----------
  route('GET', '/app/taf', async (ctx) => {
    if (!(await guard(ctx))) return;
    const recs = await db.all('SELECT * FROM taf_records WHERE user_id = ? ORDER BY day DESC, created_at DESC LIMIT 200', [ctx.user.id]);
    const goals = Object.fromEntries((await db.all('SELECT exercise, goal FROM taf_goals WHERE user_id = ?', [ctx.user.id])).map((g) => [g.exercise, g.goal]));
    const cards = TAF.map((ex) => {
      const list = recs.filter((r) => r.exercise === ex.id);
      const last = list[0];
      const best = list.reduce((m, r) => Math.max(m, r.value), 0);
      const goal = goals[ex.id];
      const pct = goal && last ? Math.min(100, Math.round((last.value / goal) * 100)) : 0;
      const spark = list.slice(0, 8).reverse();
      const max = Math.max(goal || 0, ...spark.map((r) => r.value), 1);
      return `<section class="card rise taf-card"><div class="card-head"><h2>${h(ex.name)}</h2><span class="tiny muted">${h(ex.unit)}</span></div>
        <div class="kpis"><div><strong>${last ? last.value : '–'}</strong><span>último</span></div><div><strong>${best || '–'}</strong><span>melhor</span></div><div><strong>${goal || '–'}</strong><span>meta</span></div></div>
        ${goal && last ? `<span class="bar taf-bar"><span class="${pct >= 100 ? 'ok' : pct >= 80 ? 'mid' : 'warn'}" style="width:${pct}%"></span></span><p class="tiny muted">${pct >= 100 ? 'Meta alcançada!' : `${pct}% da meta`}</p>` : ''}
        ${spark.length > 1 ? `<div class="spark">${spark.map((r) => `<span title="${brDate(r.day)}: ${r.value}" style="height:${Math.max(8, Math.round((r.value / max) * 56))}px"></span>`).join('')}</div>` : ''}
        <form method="post" action="/app/taf" class="inline-form">${csrfField(ctx.csrf)}<input type="hidden" name="exercise" value="${ex.id}">
          <label class="sr" for="v-${ex.id}">Resultado de hoje</label><input id="v-${ex.id}" name="value" type="number" min="0" max="10000" placeholder="Resultado de hoje (${h(ex.short)})" required>
          <button class="btn btn-sm btn-primary">Registrar</button></form>
        <form method="post" action="/app/taf/meta" class="inline-form">${csrfField(ctx.csrf)}<input type="hidden" name="exercise" value="${ex.id}">
          <label class="sr" for="g-${ex.id}">Meta</label><input id="g-${ex.id}" name="goal" type="number" min="1" max="10000" value="${goal || ''}" placeholder="Sua meta (${h(ex.short)})" required>
          <button class="btn btn-sm">Salvar meta</button></form></section>`;
    }).join('');
    page(ctx, {
      title: 'Preparação TAF',
      active: 'mais',
      header: topbar('Preparação TAF', { back: '/app/mais' }),
      body: `<section class="card"><p>O TAF da Polícia Penal PE tem quatro exercícios: barra fixa ou suspensão, impulsão horizontal, flexão abdominal e corrida de 12 minutos. Os índices mínimos são diferentes para homens e mulheres.</p>
        <p class="muted tiny"><strong>Use como meta o índice mínimo do edital</strong> (anexo do TAF), de preferência com uma folga. O app não inventa índices oficiais.</p></section>${cards}`,
    });
  });

  route('POST', '/app/taf', async (ctx) => {
    if (!(await guard(ctx))) return;
    const ex = TAF.find((t) => t.id === ctx.body.exercise);
    const v = Math.round(Number(ctx.body.value));
    if (ex && v >= 0 && v <= 10000) {
      await db.insert('taf_records', { id: crypto.randomUUID(), user_id: ctx.user.id, exercise: ex.id, value: v, day: stats.dayKey(), created_at: Date.now() });
    }
    redirect(ctx.res, '/app/taf');
  });

  route('POST', '/app/taf/meta', async (ctx) => {
    if (!(await guard(ctx))) return;
    const ex = TAF.find((t) => t.id === ctx.body.exercise);
    const g = Math.round(Number(ctx.body.goal));
    if (ex && g > 0 && g <= 10000) {
      const r = await db.run('UPDATE taf_goals SET goal = ? WHERE user_id = ? AND exercise = ?', [g, ctx.user.id, ex.id]);
      if (!r.changes) await db.insertIgnore('taf_goals', { user_id: ctx.user.id, exercise: ex.id, goal: g });
    }
    redirect(ctx.res, '/app/taf');
  });
};
