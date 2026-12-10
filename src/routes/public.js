'use strict';

const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const { config, plans } = require('../config');
const { html, json, redirect } = require('../http');
const { head, publicPage, h, icon, flash, csrfField } = require('../views/layout');
const { landingPage } = require('../views/landing');
const payments = require('../services/payments');
const greenn = require('../services/greenn');
const settings = require('../services/settings');
const { sendMail } = require('../services/mail');
const { parseDay } = require('../services/plan');
const { LETTERS } = require('../services/ai');

function daysToExam() {
  return Math.max(0, Math.ceil((parseDay(config.examDate) - Date.now()) / 86400000));
}

function money(v) {
  return v.toFixed(2).replace('.', ',');
}

function plansHtml(csrf, loggedIn) {
  const card = (p, featured) => `
    <div class="plan-card${featured ? ' featured' : ''}">
      ${featured ? '<span class="tag gold">Mais escolhido</span>' : ''}
      <h3>${h(p.name)}</h3>
      ${p.days ? `<p class="price"><span>R$</span>${money(p.price)}<span>/mês</span></p>` : `<p class="muted" style="margin:0">12x de</p><p class="price"><span>R$</span>9,97</p><p class="muted tiny" style="margin-top:-4px">ou R$ ${money(p.price)} à vista no Pix</p>`}
      <p class="muted">${p.days ? 'Assinatura mensal: acesso completo, renovado a cada 30 dias. Cancele quando quiser.' : 'Pagamento único. Acesso sem prazo para acabar.'}</p>
      <ul class="checks">
        <li>${icon('check', 18)}Diagnóstico e plano até a prova</li>
        <li>${icon('check', 18)}Questões comentadas no formato da prova</li>
        <li>${icon('check', 18)}Caderno de erros e desempenho</li>
        <li>${icon('check', 18)}Explicação dos erros com IA</li>
      </ul>
      <form method="post" action="/checkout">
        ${csrfField(csrf)}<input type="hidden" name="plan" value="${p.id}">
        <button class="btn ${featured ? 'btn-gold' : 'btn-primary'} block" type="submit">${loggedIn ? 'Assinar agora' : 'Quero esse plano'}</button>
      </form>
    </div>`;
  return `<div class="plans">${card(plans.mensal, false)}${card(plans.vitalicio, true)}</div>`;
}

async function landing(ctx) {
  const checkout = { mensal: await settings.get('greenn_checkout_mensal'), vitalicio: await settings.get('greenn_checkout_vitalicio') };
  const pixelId = String(await settings.get('meta_pixel_id')).replace(/\D/g, '');
  const utmifyId = String(await settings.get('utmify_pixel_id')).replace(/[^a-f0-9]/gi, '');
  const fb = require('./feedback');
  const testimonials = await fb.published(6);
  const tstats = await fb.stats();
  const whatsapp = String(await settings.get('support_whatsapp')).replace(/\D/g, '');
  // adicionais só aparecem quando o link do checkout realmente os inclui
  const nBumps = (String(checkout.vitalicio || '').match(/b_offer_\d+=/g) || []).length;
  const bumps = [await settings.get('offer_bump1'), await settings.get('offer_bump2')].slice(0, nBumps).map((x) => { const [name, price] = String(x || '').split('|'); return { name: (name || '').trim(), price: (price || '').trim() }; });
  const offer = { price: String(await settings.get('offer_price')).replace(',', '.'), bumps };
  const aiOn = require('../services/ai').enabled();
  return `${head('Preparação para a Polícia Penal PE', ctx.csrf)}
<body class="lp">${landingPage({ csrf: ctx.csrf, loggedIn: Boolean(ctx.user), daysToExam: daysToExam(), checkout, pixelId, utmifyId, testimonials, tstats, whatsapp, offer, aiOn })}</body></html>`;
}


function authForm({ title, action, csrf, fields, submit, footer, message, kind }) {
  return publicPage({
    title,
    csrf,
    body: `<main class="auth-page">
      <a href="/" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a>
      <div class="auth-card">
        <h1>${h(title)}</h1>
        ${flash(message, kind)}
        <form method="post" action="${action}" class="form">
          ${csrfField(csrf)}
          ${fields}
          <button class="btn btn-primary block" type="submit">${h(submit)}</button>
        </form>
        ${footer || ''}
      </div>
    </main>`,
  });
}

function field(name, label, type = 'text', value = '', extra = '') {
  return `<label class="field"><span>${h(label)}</span><input name="${name}" type="${type}" value="${h(value)}" ${extra}></label>`;
}

module.exports = function (route) {
  route('GET', '/', async (ctx) => html(ctx.res, await landing(ctx)));
  // Página de vendas da PM-SP: preço, checkout, vídeo e pixel configurados em Admin > Concursos.
  route('GET', '/pm-sp', async (ctx) => {
    const { landingPmsp } = require('../views/landing-pmsp');
    const c = await require('../contests').info('pmsp');
    const pixelId = String((await settings.get('pmsp_meta_pixel_id')) || (await settings.get('meta_pixel_id'))).replace(/\D/g, '');
    const utmifyId = String(await settings.get('utmify_pixel_id')).replace(/[^a-f0-9]/gi, '');
    const body = landingPmsp({
      c,
      price: String(await settings.get('pmsp_offer_price')).replace(',', '.'),
      checkout: String(await settings.get('greenn_checkout_pmsp_vitalicio')).trim(),
      whatsapp: String(await settings.get('support_whatsapp')).replace(/\D/g, ''),
      pixelId,
      utmifyId,
      videoUrl: String(await settings.get('pmsp_video_url')).trim(),
    });
    html(ctx.res, `${head('Preparação para Soldado PM-SP', ctx.csrf)}\n<body class="lp">${body}</body></html>`);
  });

  // O teste grátis foi retirado: o endereço antigo leva para os planos.
  route('GET', '/teste-gratis', async (ctx) => redirect(ctx.res, '/#planos'));
  route('POST', '/api/demo/answer', async (ctx) => json(ctx.res, { error: 'indisponível' }, 404), { noCsrf: true });

  route('GET', '/cadastro', async (ctx) => {
    if (ctx.user) return redirect(ctx.res, '/app');
    html(
      ctx.res,
      authForm({
        title: 'Criar sua conta',
        action: `/cadastro${ctx.query.plano ? `?plano=${encodeURIComponent(ctx.query.plano)}` : ''}`,
        csrf: ctx.csrf,
        fields:
          field('name', 'Seu nome', 'text', '', 'required maxlength="120" autocomplete="name"') +
          field('email', 'E-mail', 'email', '', 'required autocomplete="email"') +
          field('password', 'Crie uma senha (mínimo 8 caracteres)', 'password', '', 'required minlength="8" autocomplete="new-password"') +
          `<label class="check"><input type="checkbox" name="terms" value="1" required><span>Li e aceito os <a href="/termos" target="_blank">termos de uso</a> e a <a href="/privacidade" target="_blank">política de privacidade</a>.</span></label>`,
        submit: 'Criar conta',
        footer: '<p class="muted center">Já tem conta? <a href="/entrar">Entrar</a></p>',
      })
    );
  });

  route('POST', '/cadastro', async (ctx) => {
    const name = String(ctx.body.name || '').trim().slice(0, 120);
    const email = String(ctx.body.email || '').trim().toLowerCase();
    const password = String(ctx.body.password || '');
    const err = (msg) =>
      html(
        ctx.res,
        authForm({
          title: 'Criar sua conta',
          action: '/cadastro',
          csrf: ctx.csrf,
          message: msg,
          kind: 'error',
          fields:
            field('name', 'Seu nome', 'text', name, 'required maxlength="120"') +
            field('email', 'E-mail', 'email', email, 'required') +
            field('password', 'Crie uma senha (mínimo 8 caracteres)', 'password', '', 'required minlength="8"') +
            `<label class="check"><input type="checkbox" name="terms" value="1" required><span>Li e aceito os <a href="/termos" target="_blank">termos de uso</a> e a <a href="/privacidade" target="_blank">política de privacidade</a>.</span></label>`,
          submit: 'Criar conta',
        }),
        400
      );
    if (auth.tooManyAttempts(`signup:${ctx.ip}`, 20)) return err('Muitas tentativas. Aguarde alguns minutos.');
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err('Confira seu nome e e-mail.');
    if (password.length < 8) return err('A senha precisa ter pelo menos 8 caracteres.');
    if (!ctx.body.terms) return err('É preciso aceitar os termos de uso.');
    const exists = await db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (exists) return err('Já existe uma conta com esse e-mail. Use "Entrar" ou "Esqueci minha senha".');
    const id = crypto.randomUUID();
    await db.insert('users', {
      id,
      email,
      name,
      password_hash: auth.hashPassword(password),
      is_admin: config.adminEmails.includes(email) ? 1 : 0,
      exam_date: config.examDate,
      onboarded: 0,
      created_at: Date.now(),
    });
    auth.createSession(ctx.res, id);
    const plano = plans[ctx.query.plano] ? `?plano=${ctx.query.plano}` : '';
    redirect(ctx.res, `/planos${plano}`);
  });

  // ?c=pmsp: depois de entrar, vai direto para o app da PM-SP.
  const dest = (ctx) => (ctx.query.c === 'pmsp' ? '/pmsp' : '/app');
  const cq = (ctx) => (ctx.query.c === 'pmsp' ? '?c=pmsp' : '');

  route('GET', '/entrar', async (ctx) => {
    if (ctx.user) return redirect(ctx.res, dest(ctx));
    html(
      ctx.res,
      authForm({
        title: 'Entrar',
        action: `/entrar${cq(ctx)}`,
        csrf: ctx.csrf,
        message: ctx.query.ok ? 'Senha alterada. Entre com a nova senha.' : '',
        kind: 'success',
        fields: field('email', 'E-mail', 'email', '', 'required autocomplete="email"') + field('password', 'Senha', 'password', '', 'required autocomplete="current-password"'),
        submit: 'Entrar',
        footer: '<p class="muted center"><a href="/esqueci">Esqueci minha senha</a> · <a href="/cadastro">Criar conta</a></p>',
      })
    );
  });

  route('POST', '/entrar', async (ctx) => {
    const email = String(ctx.body.email || '').trim().toLowerCase();
    const fail = (msg) =>
      html(
        ctx.res,
        authForm({
          title: 'Entrar',
          action: `/entrar${cq(ctx)}`,
          csrf: ctx.csrf,
          message: msg,
          kind: 'error',
          fields: field('email', 'E-mail', 'email', email, 'required') + field('password', 'Senha', 'password', '', 'required'),
          submit: 'Entrar',
          footer: '<p class="muted center"><a href="/esqueci">Esqueci minha senha</a></p>',
        }),
        401
      );
    if (auth.tooManyAttempts(`login:${ctx.ip}`)) return fail('Muitas tentativas. Aguarde 15 minutos.');
    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user || !auth.verifyPassword(String(ctx.body.password || ''), user.password_hash)) return fail('E-mail ou senha incorretos.');
    auth.createSession(ctx.res, user.id);
    redirect(ctx.res, dest(ctx));
  });

  route('POST', '/sair', async (ctx) => {
    auth.clearSession(ctx.res);
    redirect(ctx.res, '/');
  });

  route('GET', '/esqueci', async (ctx) =>
    html(
      ctx.res,
      authForm({
        title: 'Recuperar senha',
        action: '/esqueci',
        csrf: ctx.csrf,
        fields: field('email', 'Seu e-mail', 'email', '', 'required'),
        submit: 'Enviar link',
        footer: '<p class="muted center"><a href="/entrar">Voltar</a></p>',
      })
    )
  );

  route('POST', '/esqueci', async (ctx) => {
    const email = String(ctx.body.email || '').trim().toLowerCase();
    if (!auth.tooManyAttempts(`reset:${ctx.ip}`, 5)) {
      const user = await db.get('SELECT id, name FROM users WHERE email = ?', [email]);
      if (user) {
        const { token, hash } = auth.newToken();
        await db.run('UPDATE users SET reset_token_hash = ?, reset_expires = ? WHERE id = ?', [hash, Date.now() + 3 * 3600000, user.id]);
        await sendMail(
          email,
          'Crie uma nova senha na Operação Aprovação',
          `Olá, ${user.name}.\n\nPara criar uma nova senha, abra o link abaixo (vale por 3 horas):\n${config.baseUrl}/redefinir?token=${token}\n\nSe não foi você, ignore este e-mail.`
        );
      }
    }
    html(
      ctx.res,
      publicPage({
        title: 'Verifique seu e-mail',
        body: '<main class="auth-page"><a href="/" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a><div class="auth-card"><h1>Verifique seu e-mail</h1><p>Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha. Ele vale por 3 horas.</p><a class="btn btn-primary block" href="/entrar">Voltar para entrar</a></div></main>',
      })
    );
  });

  route('GET', '/redefinir', async (ctx) =>
    html(
      ctx.res,
      authForm({
        title: 'Criar nova senha',
        action: `/redefinir?token=${encodeURIComponent(ctx.query.token || '')}`,
        csrf: ctx.csrf,
        fields: field('password', 'Nova senha (mínimo 8 caracteres)', 'password', '', 'required minlength="8" autocomplete="new-password"'),
        submit: 'Salvar senha',
      })
    )
  );

  route('POST', '/redefinir', async (ctx) => {
    const password = String(ctx.body.password || '');
    const user = await db.get('SELECT id FROM users WHERE reset_token_hash = ? AND reset_expires > ?', [auth.hashToken(ctx.query.token || ''), Date.now()]);
    if (!user || password.length < 8) {
      return html(
        ctx.res,
        authForm({
          title: 'Criar nova senha',
          action: `/redefinir?token=${encodeURIComponent(ctx.query.token || '')}`,
          csrf: ctx.csrf,
          message: user ? 'A senha precisa ter pelo menos 8 caracteres.' : 'Link inválido ou vencido. Peça um novo em "Esqueci minha senha".',
          kind: 'error',
          fields: field('password', 'Nova senha', 'password', '', 'required minlength="8"'),
          submit: 'Salvar senha',
        }),
        400
      );
    }
    await db.run('UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_expires = NULL WHERE id = ?', [auth.hashPassword(password), user.id]);
    redirect(ctx.res, '/entrar?ok=1');
  });

  route('GET', '/planos', async (ctx) => {
    if (ctx.user && (await auth.activeEntitlement(ctx.user.id))) return redirect(ctx.res, '/app');
    const msg = ctx.query.expirou ? 'Seu acesso terminou. Escolha um plano para continuar estudando.' : ctx.user ? 'Conta criada. Agora escolha seu plano para liberar o acesso.' : '';
    html(
      ctx.res,
      publicPage({
        title: 'Planos',
        csrf: ctx.csrf,
        body: `<header class="topbar public-top"><a href="/" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a>${ctx.user ? '' : '<a href="/entrar" class="link">Entrar</a>'}</header>
        <main class="wrap section">${flash(msg, ctx.query.expirou ? 'error' : 'success')}<h1 class="section-title">Escolha seu plano</h1>
        <p class="muted center">Pix ou cartão em checkout seguro. Acesso liberado assim que o pagamento é confirmado.</p>${plansHtml(ctx.csrf, Boolean(ctx.user))}</main>`,
      })
    );
  });

  route('POST', '/checkout', async (ctx) => {
    const wanted = plans[ctx.body.plan];
    // Teste grátis e adicionais não são vendidos por aqui.
    const planId = wanted && !wanted.trial && wanted.contests.length ? wanted.id : null;
    if (!planId) return redirect(ctx.res, '/planos');
    const gUrl = await settings.get(`greenn_checkout_${planId}`);
    if (/^https:\/\//.test(gUrl) && !config.allowFakePayments) return redirect(ctx.res, gUrl); // venda pelo checkout da Greenn
    if (!ctx.user) return redirect(ctx.res, `/cadastro?plano=${planId}`);
    const { order, plan } = await payments.createOrder(ctx.user, planId);
    if (payments.mpEnabled()) {
      try {
        return redirect(ctx.res, await payments.checkoutUrl(ctx.user, order, plan));
      } catch (e) {
        console.error(e.message);
        return html(ctx.res, publicPage({ title: 'Pagamento', body: `<main class="wrap narrow center-page"><h1>Não conseguimos abrir o pagamento</h1><p>O Mercado Pago não respondeu agora. Tente de novo em alguns minutos.</p><a class="btn btn-primary" href="/planos">Voltar</a></main>` }), 502);
      }
    }
    if (config.allowFakePayments) return redirect(ctx.res, `/pagamento/simular?pedido=${order.id}`);
    html(ctx.res, publicPage({ title: 'Pagamento', body: `<main class="wrap narrow center-page"><h1>Pagamento em configuração</h1><p>Os pagamentos online estão sendo ativados. Seu pedido foi registrado; tente novamente em breve.</p><a class="btn btn-primary" href="/">Voltar ao início</a></main>` }), 503);
  });

  route('GET', '/pagamento/retorno', async (ctx) => {
    const order = ctx.user ? await db.get('SELECT * FROM orders WHERE id = ? AND user_id = ?', [ctx.query.pedido, ctx.user.id]) : null;
    const ent = ctx.user ? await auth.activeEntitlement(ctx.user.id) : null;
    const ok = ent && order && order.status === 'approved';
    const body = ok
      ? `<h1>Pagamento confirmado</h1><p>Seu acesso está liberado. Vamos começar pelo diagnóstico para montar o seu plano.</p><a class="btn btn-gold block" href="/app">Entrar no app</a>`
      : `<meta http-equiv="refresh" content="6"><h1>Aguardando confirmação</h1><p>Assim que o Mercado Pago confirmar o pagamento, seu acesso é liberado automaticamente. No Pix isso costuma levar poucos segundos. Esta página se atualiza sozinha.</p><a class="btn btn-ghost block" href="/planos">Voltar aos planos</a>`;
    html(ctx.res, publicPage({ title: 'Pagamento', body: `<main class="auth-page"><a href="/" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a><div class="auth-card center">${body}</div></main>` }));
  });

  // Simulação de pagamento: só funciona fora de produção com ALLOW_FAKE_PAYMENTS=1.
  route('GET', '/pagamento/simular', async (ctx) => {
    if (!config.allowFakePayments || !ctx.user) return redirect(ctx.res, '/planos');
    html(ctx.res, publicPage({ title: 'Simular pagamento', csrf: ctx.csrf, body: `<main class="auth-page"><div class="auth-card"><h1>Simular pagamento (teste)</h1><form method="post" action="/pagamento/simular?pedido=${h(ctx.query.pedido)}">${csrfField(ctx.csrf)}<button class="btn btn-primary block">Aprovar pagamento de teste</button></form></div></main>` }));
  });

  route('POST', '/pagamento/simular', async (ctx) => {
    if (!config.allowFakePayments || !ctx.user) return redirect(ctx.res, '/planos');
    const order = await db.get('SELECT * FROM orders WHERE id = ? AND user_id = ?', [ctx.query.pedido, ctx.user.id]);
    if (order) await payments.applyPaymentStatus(order, 'approved', 'teste-' + Date.now());
    redirect(ctx.res, `/pagamento/retorno?pedido=${ctx.query.pedido}`);
  });

  route(
    'POST',
    '/webhooks/mercadopago',
    async (ctx) => {
      try {
        const r = await payments.handleWebhook(ctx.req.headers, ctx.query, ctx.body || {});
        json(ctx.res, r, r.status || 200);
      } catch (e) {
        console.error('Webhook:', e.message);
        json(ctx.res, { error: 'falha temporária' }, 500); // o Mercado Pago tenta de novo
      }
    },
    { noCsrf: true }
  );

  // ---------- Greenn ----------
  route(
    'POST',
    '/webhooks/greenn/:token',
    async (ctx) => {
      const token = await settings.greennToken();
      const given = String(ctx.params.token || '');
      if (given.length !== token.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(token))) return json(ctx.res, { error: 'não encontrado' }, 404);
      try {
        const r = await greenn.handle(ctx.body || {});
        json(ctx.res, r, 200);
      } catch (e) {
        console.error('Webhook Greenn:', e.message);
        json(ctx.res, { error: 'falha temporária' }, 500);
      }
    },
    { noCsrf: true }
  );

  route('GET', '/acesso-liberado', async (ctx) =>
    html(
      ctx.res,
      publicPage({
        title: 'Compra confirmada',
        body: `<main class="auth-page"><a href="/" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a>
        <div class="auth-card">
          <h1>Compra recebida!</h1>
          <p>Falta só criar sua senha. Use o <strong>mesmo e-mail</strong> e o <strong>CPF</strong> que você informou no pagamento.</p>
          ${firstFields(ctx)}
          <p class="muted center tiny" style="margin-top:12px">No Pix a confirmação leva poucos segundos. Já tem senha? <a href="/entrar">Entrar</a></p>
        </div></main>`,
      })
    )
  );

  const firstFields = (ctx, v = {}) => `<form method="post" action="/primeiro-acesso${cq(ctx)}" class="form">${csrfField(ctx.csrf)}
          ${field('email', 'E-mail usado na compra', 'email', v.email || ctx.query.email || '', 'required autocomplete="email"')}
          ${field('chave', 'CPF usado na compra', 'text', v.chave || '', 'required inputmode="numeric" autocomplete="off" placeholder="Só números"')}
          <p class="tiny muted" style="margin-top:-6px">Também vale o celular informado na compra ou o número do pedido da Greenn.</p>
          ${field('password', 'Crie sua senha (mínimo 8 caracteres)', 'password', '', 'required minlength="8" autocomplete="new-password"')}
          <button class="btn btn-gold block" type="submit">Criar senha e entrar</button>
        </form>`;

  const firstForm = (ctx, msg, kind, v = {}) =>
    authForm({
      title: ctx.query.c === 'pmsp' ? 'Primeiro acesso · PM-SP' : 'Primeiro acesso',
      action: `/primeiro-acesso${cq(ctx)}`,
      csrf: ctx.csrf,
      message: msg,
      kind,
      fields:
        `<p class="muted">Use o mesmo e-mail e o CPF que você informou no pagamento.</p>` +
        field('email', 'E-mail usado na compra', 'email', v.email || ctx.query.email || '', 'required autocomplete="email"') +
        field('chave', 'CPF usado na compra', 'text', v.chave || '', 'required inputmode="numeric" autocomplete="off" placeholder="Só números"') +
        `<p class="tiny muted" style="margin-top:-6px">Também vale o celular informado na compra ou o número do pedido da Greenn.</p>` +
        field('password', 'Crie sua senha (mínimo 8 caracteres)', 'password', '', 'required minlength="8" autocomplete="new-password"'),
      submit: 'Criar senha e entrar',
      footer: `<p class="muted center"><a href="/entrar${cq(ctx)}">Já tenho senha</a> · <a href="/esqueci">Esqueci minha senha</a></p>`,
    });

  route('GET', '/primeiro-acesso', async (ctx) => html(ctx.res, firstForm(ctx)));

  route('POST', '/primeiro-acesso', async (ctx) => {
    const email = String(ctx.body.email || '').trim().toLowerCase();
    const chave = String(ctx.body.chave || ctx.body.pedido || '').trim().slice(0, 40);
    const password = String(ctx.body.password || '');
    if (auth.tooManyAttempts(`first:${ctx.ip}`, 8)) return html(ctx.res, firstForm(ctx, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.', 'error', { email, chave }), 429);
    if (password.length < 8) return html(ctx.res, firstForm(ctx, 'A senha precisa ter pelo menos 8 caracteres.', 'error', { email, chave }), 400);
    const user = await db.get('SELECT id, password_hash FROM users WHERE email = ?', [email]);
    if (!user) return html(ctx.res, firstForm(ctx, 'Ainda não recebemos a confirmação do pagamento para esse e-mail. Confira se é o mesmo e-mail da compra. Se pagou agora, aguarde um minuto e tente de novo.', 'error', { email, chave }), 400);
    if (user.password_hash !== greenn.NO_PASSWORD) return html(ctx.res, firstForm(ctx, `Essa conta já tem senha. Entre normalmente${ctx.query.c === 'pmsp' ? ': a PM-SP já está liberada nela' : ''}, ou use "Esqueci minha senha".`, 'info', { email }), 400);
    if (!(await greenn.matchesKey(user.id, chave))) return html(ctx.res, firstForm(ctx, 'O CPF (ou celular/pedido) não confere com a compra desse e-mail. Use os mesmos dados que você informou no pagamento.', 'error', { email, chave }), 400);
    await db.run('UPDATE users SET password_hash = ?, reset_token_hash = NULL, reset_expires = NULL WHERE id = ?', [auth.hashPassword(password), user.id]);
    auth.createSession(ctx.res, user.id);
    redirect(ctx.res, dest(ctx));
  });

  // Página de obrigado da PM-SP (configurada no link do checkout da Greenn): cria a senha e entra direto no app da PM-SP.
  route('GET', '/pm-sp/acesso-liberado', async (ctx) => {
    ctx.query.c = 'pmsp';
    if (ctx.user && (ctx.user.isAdmin || (await auth.activeEntitlement(ctx.user.id, 'pmsp')))) return redirect(ctx.res, '/pmsp');
    html(
      ctx.res,
      publicPage({
        title: 'Compra confirmada · PM-SP',
        body: `<main class="auth-page"><a href="/pm-sp" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a>
        <div class="auth-card">
          <p class="eyebrow" style="margin:0 0 4px">PM-SP · SOLDADO PM DE 2ª CLASSE</p>
          <h1>Compra recebida!</h1>
          <p>Falta só criar sua senha para entrar no app da PM-SP. Use o <strong>mesmo e-mail</strong> e o <strong>CPF</strong> que você informou no pagamento.</p>
          ${firstFields(ctx)}
          <p class="muted center tiny" style="margin-top:12px">No Pix a confirmação leva poucos segundos. Já tem conta na Operação Aprovação? <a href="/entrar?c=pmsp">Entre com sua senha</a> e a PM-SP já estará liberada.</p>
        </div></main>`,
      })
    );
  });

  route('GET', '/termos', async (ctx) =>
    html(
      ctx.res,
      publicPage({
        title: 'Termos de uso',
        body: `<main class="wrap narrow prose"><a href="/" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a><h1>Termos de uso</h1>
        <p><strong>Versão inicial, a ser revisada antes do lançamento.</strong></p>
        <p>A Operação Aprovação é uma ferramenta de estudo para concursos públicos e não tem vínculo com a banca organizadora nem com o governo do estado.</p>
        <p><strong>Planos.</strong> O plano mensal é uma assinatura: cada pagamento confirmado libera 30 dias de acesso completo, e a cobrança se renova a cada 30 dias até você cancelar. O cancelamento interrompe as próximas cobranças, e o acesso continua até o fim do período já pago. O plano vitalício dá acesso enquanto a plataforma estiver em operação.</p>
        <p><strong>Inteligência artificial.</strong> As funções com IA têm limite diário de uso por aluno. Explicações e notas geradas por IA podem conter erros e não substituem o texto da lei nem a correção oficial da banca.</p>
        <p><strong>Conta.</strong> O acesso é pessoal. O compartilhamento de conta pode levar ao bloqueio do acesso.</p>
        <p><strong>Garantia e reembolso.</strong> Os planos têm garantia de 30 dias: pedido de reembolso feito em até 30 dias após a compra devolve 100% do valor pago. Isso inclui o direito de arrependimento de 7 dias previsto no Código de Defesa do Consumidor.</p></main>`,
      })
    )
  );

  route('GET', '/privacidade', async (ctx) =>
    html(
      ctx.res,
      publicPage({
        title: 'Privacidade',
        body: `<main class="wrap narrow prose"><a href="/" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a><h1>Política de privacidade</h1>
        <p><strong>Versão inicial, a ser revisada antes do lançamento.</strong></p>
        <p>Coletamos nome, e-mail e seus dados de estudo (respostas, horários e preferências) para montar seu plano e mostrar seu desempenho. Dados de cartão são tratados apenas pela plataforma de pagamento (Greenn ou Mercado Pago) e nunca passam pelos nossos servidores.</p>
        <p>Nossa página de vendas usa o Pixel do Meta (Facebook e Instagram) para medir visitas e cliques nos anúncios. Ele usa cookies do seu navegador. Você pode limitar esse uso nas configurações de anúncios da sua conta Meta ou bloqueando cookies de terceiros.</p>
        <p>Trechos das suas respostas podem ser enviados a um provedor de IA apenas para gerar explicações, sem seu nome ou e-mail.</p>
        <p>Você pode pedir a exclusão da sua conta e dos seus dados a qualquer momento pelo e-mail de contato.</p></main>`,
      })
    )
  );
};
