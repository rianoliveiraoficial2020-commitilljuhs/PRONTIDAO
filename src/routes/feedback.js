'use strict';

// Depoimentos reais: o aluno avalia a preparação dentro do app e autoriza (ou não) a publicação.
// O admin modera em /admin/depoimentos. Só os aprovados e autorizados vão para a página de vendas.
const crypto = require('node:crypto');
const db = require('../db');
const { redirect, html } = require('../http');
const { appPage, topbar, h, icon, flash, csrfField } = require('../views/layout');
const { guard, page } = require('./common');

const MIN_ANSWERS = 20; // só pede avaliação para quem já usou o app de verdade

function clean(v, n) {
  return String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
}

function firstName(user) {
  return clean(String(user.name || '').split(' ')[0], 40) || 'Aluno';
}

// Cartão da tela inicial: aparece depois de MIN_ANSWERS questões, até o aluno avaliar.
async function homeCard(user) {
  const done = await db.get('SELECT id FROM testimonials WHERE user_id = ? LIMIT 1', [user.id]);
  if (done) return '';
  const n = await db.get('SELECT COUNT(*) AS n FROM answers WHERE user_id = ?', [user.id]);
  if (Number(n && n.n) < MIN_ANSWERS) return '';
  return `<a class="card cta-card rise" href="/app/avaliar"><strong>Como está sendo sua preparação?</strong><span>Leva 1 minuto. Sua opinião ajuda a melhorar o app e outros candidatos a decidir.</span>${icon('arrow')}</a>`;
}

// Depoimentos que podem ir para a página de vendas.
async function published(limit = 6) {
  return db.all(
    "SELECT name, city, rating, text, source, created_at FROM testimonials WHERE status = 'aprovado' AND consent = 1 ORDER BY created_at DESC LIMIT ?",
    [limit]
  );
}

async function stats() {
  const r = await db.get("SELECT COUNT(*) AS n, AVG(rating) AS avg FROM testimonials WHERE status = 'aprovado' AND consent = 1");
  return { n: Number((r && r.n) || 0), avg: r && r.avg ? Number(r.avg) : 0 };
}

function stars(n, cls = '') {
  return `<span class="stars ${cls}" aria-label="${n} de 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;
}

function adminGuard(ctx) {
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

function adminPage(ctx, title, body) {
  const nav = `<nav class="admin-nav"><a href="/admin">Painel</a><a href="/admin/depoimentos">Depoimentos</a><a href="/admin/greenn">Greenn</a><a href="/app">Ver app</a></nav>`;
  html(ctx.res, appPage({ title, csrf: ctx.csrf, user: ctx.user, active: '', header: topbar(title), body: nav + body }));
}

const STATUS = { pendente: 'Aguardando', aprovado: 'Publicado', oculto: 'Oculto' };

module.exports = function (route) {
  // ---------- Aluno ----------
  route('GET', '/app/avaliar', async (ctx) => {
    if (!(await guard(ctx))) return;
    const t = (await db.get('SELECT * FROM testimonials WHERE user_id = ? LIMIT 1', [ctx.user.id])) || {};
    const r = Number(t.rating) || 0;
    page(ctx, {
      title: 'Avaliar',
      active: 'mais',
      header: topbar('Sua avaliação', { back: '/app' }),
      body: `${ctx.query.ok ? flash('Obrigado! Sua avaliação foi enviada.', 'success') : ''}
      <form method="post" action="/app/avaliar" class="card form rise">
        ${csrfField(ctx.csrf)}
        <h2>Como está sendo sua preparação com o app?</h2>
        <fieldset class="rate"><legend>Sua nota</legend>
          ${[5, 4, 3, 2, 1].map((i) => `<input type="radio" id="r${i}" name="rating" value="${i}"${r === i ? ' checked' : ''} required><label for="r${i}" title="${i} de 5">★</label>`).join('')}
        </fieldset>
        <label class="field"><span>O que mudou no seu estudo? O que você mais usa?</span>
          <textarea name="text" rows="5" maxlength="600" required placeholder="Ex.: antes eu não sabia por onde começar; agora faço a missão do dia e revejo os erros no caderno.">${h(t.text || '')}</textarea></label>
        <label class="field"><span>Sua cidade (opcional)</span><input name="city" maxlength="60" value="${h(t.city || '')}" placeholder="Ex.: Caruaru"></label>
        <label class="check"><input type="checkbox" name="consent" value="1"${Number(t.consent) ? ' checked' : ''}> Autorizo publicar este depoimento na página da Operação Aprovação com meu primeiro nome (${h(firstName(ctx.user))}) e minha cidade.</label>
        <p class="tiny muted">Sem a autorização, sua avaliação é usada só para melhorar o app. Você pode mudar de ideia quando quiser voltando aqui.</p>
        <button class="btn btn-primary block" type="submit">Enviar avaliação</button>
      </form>`,
    });
  });

  route('POST', '/app/avaliar', async (ctx) => {
    if (!(await guard(ctx))) return;
    const rating = Math.max(1, Math.min(5, Number(ctx.body.rating) || 5));
    const text = clean(ctx.body.text, 600);
    if (text.length < 10) return redirect(ctx.res, '/app/avaliar');
    const city = clean(ctx.body.city, 60);
    const consent = ctx.body.consent === '1' ? 1 : 0;
    const old = await db.get('SELECT id FROM testimonials WHERE user_id = ? LIMIT 1', [ctx.user.id]);
    if (old) {
      // Texto novo volta para a moderação.
      await db.run("UPDATE testimonials SET name = ?, city = ?, rating = ?, text = ?, consent = ?, status = 'pendente' WHERE id = ?", [firstName(ctx.user), city, rating, text, consent, old.id]);
    } else {
      await db.insert('testimonials', { id: crypto.randomUUID(), user_id: ctx.user.id, name: firstName(ctx.user), city, rating, text, consent, status: 'pendente', source: 'app', created_at: Date.now() });
    }
    redirect(ctx.res, '/app/avaliar?ok=1');
  });

  // ---------- Admin ----------
  route('GET', '/admin/depoimentos', async (ctx) => {
    if (!adminGuard(ctx)) return;
    const rows = await db.all('SELECT * FROM testimonials ORDER BY created_at DESC LIMIT 200');
    const s = await stats();
    const list = rows
      .map(
        (t) => `<div class="card testi-admin">
        <div class="card-head"><strong>${h(t.name)}${t.city ? ` · ${h(t.city)}` : ''}</strong>${stars(Number(t.rating))}</div>
        <p>${h(t.text)}</p>
        <p class="tiny muted">${STATUS[t.status] || h(t.status)} · ${t.source === 'manual' ? 'cadastrado no painel' : 'enviado pelo aluno no app'} · ${Number(t.consent) ? 'autorizou publicar' : '<b>não autorizou publicar</b>'}</p>
        <form method="post" action="/admin/depoimentos/${h(t.id)}" class="row-actions">${csrfField(ctx.csrf)}
          ${t.status !== 'aprovado' && Number(t.consent) ? '<button class="btn btn-primary" name="do" value="aprovar">Publicar na página</button>' : ''}
          ${t.status !== 'oculto' ? '<button class="btn btn-ghost" name="do" value="ocultar">Ocultar</button>' : ''}
          <button class="btn btn-ghost" name="do" value="excluir">Excluir</button>
        </form></div>`
      )
      .join('');
    adminPage(
      ctx,
      'Depoimentos',
      `<p class="muted">${s.n ? `${s.n} publicado(s) na página, nota média ${s.avg.toFixed(1).replace('.', ',')}.` : 'Nenhum depoimento publicado ainda: a seção fica escondida na página de vendas até o primeiro.'} Os alunos veem um convite para avaliar no início do app depois de ${MIN_ANSWERS} questões respondidas.</p>
      ${list || '<div class="card empty">Nenhuma avaliação recebida ainda.</div>'}
      <form method="post" action="/admin/depoimentos/novo" class="card form">${csrfField(ctx.csrf)}
        <h2>Cadastrar depoimento recebido fora do app</h2>
        <p class="tiny muted">Para mensagens reais de alunos (WhatsApp, e-mail, comunidade). Copie o texto como o aluno escreveu.</p>
        <label class="field"><span>Primeiro nome</span><input name="name" maxlength="40" required></label>
        <label class="field"><span>Cidade (opcional)</span><input name="city" maxlength="60"></label>
        <label class="field"><span>Nota (1 a 5)</span><input name="rating" type="number" min="1" max="5" value="5" required></label>
        <label class="field"><span>Texto do aluno</span><textarea name="text" rows="4" maxlength="600" required></textarea></label>
        <label class="check"><input type="checkbox" name="consent" value="1" required> O aluno existe, escreveu este texto e autorizou a publicação.</label>
        <button class="btn btn-primary" type="submit">Cadastrar e publicar</button>
      </form>`
    );
  });

  route('POST', '/admin/depoimentos/novo', async (ctx) => {
    if (!adminGuard(ctx)) return;
    const name = clean(ctx.body.name, 40);
    const text = clean(ctx.body.text, 600);
    if (!name || text.length < 10 || ctx.body.consent !== '1') return redirect(ctx.res, '/admin/depoimentos');
    await db.insert('testimonials', {
      id: crypto.randomUUID(),
      user_id: null,
      name,
      city: clean(ctx.body.city, 60),
      rating: Math.max(1, Math.min(5, Number(ctx.body.rating) || 5)),
      text,
      consent: 1,
      status: 'aprovado',
      source: 'manual',
      created_at: Date.now(),
    });
    redirect(ctx.res, '/admin/depoimentos');
  });

  route('POST', '/admin/depoimentos/:id', async (ctx) => {
    if (!adminGuard(ctx)) return;
    const id = ctx.params.id;
    const act = ctx.body.do;
    if (act === 'excluir') await db.run('DELETE FROM testimonials WHERE id = ?', [id]);
    else if (act === 'ocultar') await db.run("UPDATE testimonials SET status = 'oculto' WHERE id = ?", [id]);
    else if (act === 'aprovar') await db.run("UPDATE testimonials SET status = 'aprovado' WHERE id = ? AND consent = 1", [id]);
    redirect(ctx.res, '/admin/depoimentos');
  });
};

module.exports.homeCard = homeCard;
module.exports.published = published;
module.exports.stats = stats;
module.exports.stars = stars;
