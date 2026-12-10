'use strict';

// Funil do teste grátis de 24h da PM-SP: cadastro (/pm-sp/teste) e tela de oferta (/pmsp/oferta).
const crypto = require('node:crypto');
const db = require('../db');
const auth = require('../auth');
const trial = require('../services/trial');
const contests = require('../contests');
const { config } = require('../config');
const { html, redirect } = require('../http');
const { publicPage, h, flash, csrfField, offerBlock, pixelSnippet } = require('../views/layout');

const { PMSP_SUBJECTS } = contests;
const logo = '<a href="/pm-sp" class="brand-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="180" height="68"></a>';
const field = (name, label, type, value, extra = '') => `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${h(value)}" ${extra}></label>`;

module.exports = function (route) {
  async function signupPage(ctx, { message, status = 200, values = {} } = {}) {
    const logged = ctx.user;
    const utm = trial.utmFrom(ctx.url.searchParams);
    html(
      ctx.res,
      publicPage({
        exam: 'PM-SP',
        title: 'Teste grátis de 24h · PM-SP',
        csrf: ctx.csrf,
        body: `<main class="auth-page">${logo}<div class="auth-card">
          <p class="eyebrow" style="margin:0 0 4px">PM-SP · SOLDADO PM DE 2ª CLASSE</p>
          <h1>Teste grátis por 24h</h1>
          <p class="muted">Diagnóstico, questões comentadas, simulado básico e tutor. Sem cartão.</p>
          ${message ? flash(message, 'error') : ''}
          <form method="post" action="/pm-sp/teste${utm ? `?${h(utm)}` : ''}" class="form">${csrfField(ctx.csrf)}
            ${logged ? `<p class="tiny">O teste será ativado na sua conta (<strong>${h(logged.email)}</strong>).</p>` : field('name', 'Seu nome', 'text', values.name || '', 'required maxlength="120" autocomplete="name"') + field('email', 'E-mail', 'email', values.email || '', 'required maxlength="190" autocomplete="email"')}
            ${field('whatsapp', 'WhatsApp com DDD', 'tel', values.whatsapp || '', 'required maxlength="20" inputmode="tel" autocomplete="tel-national" placeholder="(11) 91234-5678"')}
            ${logged ? '' : field('password', 'Crie uma senha (mínimo 8 caracteres)', 'password', '', 'required minlength="8" autocomplete="new-password"')}
            <label class="check"><input type="checkbox" name="terms" value="1" required><span>Li e aceito os <a href="/termos" target="_blank">termos de uso</a> e a <a href="/privacidade" target="_blank">política de privacidade</a>, e aceito receber contato sobre o teste pelo WhatsApp.</span></label>
            <button class="btn btn-gold block" type="submit">Começar meu teste</button>
          </form>
          ${logged ? '' : '<p class="muted center tiny" style="margin-top:12px">Já tem conta? <a href="/entrar?c=pmsp">Entrar</a></p>'}
          <p class="center tiny"><a href="${h(await trial.checkoutUrl(null, utm))}" data-checkout>Já quero o acesso completo por R$ ${await trial.price()}</a></p>
        </div></main>${pixelSnippet(await trial.pixelId())}`,
      }),
      status
    );
  }

  route('GET', '/pm-sp/teste', async (ctx) => {
    if (ctx.user && (ctx.user.isAdmin || (await auth.activeEntitlement(ctx.user.id, 'pmsp')))) return redirect(ctx.res, '/pmsp');
    if (ctx.user && (await trial.get(ctx.user.id))) return redirect(ctx.res, '/pmsp/oferta');
    await signupPage(ctx);
  });

  route('POST', '/pm-sp/teste', async (ctx) => {
    const logged = ctx.user;
    if (logged && (await auth.activeEntitlement(logged.id, 'pmsp'))) return redirect(ctx.res, '/pmsp');
    const name = String(ctx.body.name || '').trim().slice(0, 120);
    const email = logged ? logged.email : String(ctx.body.email || '').trim().toLowerCase().slice(0, 190);
    const password = String(ctx.body.password || '');
    const whatsapp = trial.whatsappDigits(ctx.body.whatsapp);
    const err = (message) => signupPage(ctx, { message, status: 400, values: { name, email, whatsapp: String(ctx.body.whatsapp || '').slice(0, 20) } });
    if (auth.tooManyAttempts(`trial:${ctx.ip}`, 15)) return err('Muitas tentativas. Aguarde alguns minutos.');
    if (!logged) {
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err('Confira seu nome e e-mail.');
      // A conta do administrador nunca é criada por este formulário.
      if ((await db.get('SELECT id FROM users WHERE email = ?', [email])) || config.adminEmails.includes(email)) return err('Esse e-mail já tem conta. Toque em "Entrar" e use sua senha.');
      if (password.length < 8) return err('A senha precisa ter pelo menos 8 caracteres.');
    }
    if (!whatsapp) return err('Confira o WhatsApp: DDD + número de celular com 9 dígitos.');
    if (!ctx.body.terms) return err('É preciso aceitar os termos de uso.');
    if (await db.get('SELECT user_id FROM pmsp_trials WHERE whatsapp = ?', [whatsapp])) return err('Esse WhatsApp já usou o teste grátis. Entre na sua conta ou garanta o acesso completo.');
    const fromIp = await db.get('SELECT COUNT(*) AS n FROM pmsp_trials WHERE ip_hash = ? AND started_at > ?', [trial.ipHash(ctx.ip), Date.now() - 86400000]);
    if (Number(fromIp.n) >= 3) return err('Já foram criados testes demais nesta rede hoje. Tente amanhã ou garanta o acesso completo.');
    const user = logged
      ? logged
      : { id: crypto.randomUUID(), email, name, password_hash: auth.hashPassword(password), is_admin: 0, exam_date: (await contests.info('pmsp')).prova, onboarded: 0, created_at: Date.now() };
    const ok = await trial.create({ user, whatsapp, ip: ctx.ip, utm: trial.utmFrom(ctx.url.searchParams), existing: Boolean(logged) });
    if (!ok) return err('Esta conta ou este WhatsApp já usou o teste grátis.');
    if (!logged) auth.createSession(ctx.res, user.id);
    redirect(ctx.res, '/pmsp/diagnostico?novo=1');
  });

  route('GET', '/pmsp/oferta', async (ctx) => {
    if (!ctx.user) return redirect(ctx.res, '/entrar?c=pmsp');
    if (await trial.hasPaid(ctx.user.id)) return redirect(ctx.res, '/pmsp');
    const t = await trial.get(ctx.user.id);
    if (!t) return redirect(ctx.res, '/pm-sp');
    const uid = ctx.user.id;
    const rows = await db.all('SELECT q.subject_id AS s, COUNT(*) AS n, SUM(a.correct) AS ok FROM pmsp_answers a JOIN pmsp_questions q ON q.id = a.question_id WHERE a.user_id = ? GROUP BY q.subject_id', [uid]);
    const per = Object.fromEntries(rows.map((r) => [r.s, { n: Number(r.n), ok: Number(r.ok) || 0 }]));
    const tot = Object.values(per).reduce((a, r) => ({ n: a.n + r.n, ok: a.ok + r.ok }), { n: 0, ok: 0 });
    const weak = PMSP_SUBJECTS.filter((s) => per[s.id] && per[s.id].ok < per[s.id].n).sort((a, b) => per[a.id].ok / per[a.id].n - per[b.id].ok / per[b.id].n).slice(0, 3);
    const c = await contests.info('pmsp');
    const days = Math.max(0, Math.round((Date.parse(c.prova) - Date.parse(new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10))) / 86400000));
    const over = Number(t.ends_at) <= Date.now();
    const checkout = await trial.checkoutUrl(ctx.user, t.utm);
    html(
      ctx.res,
      publicPage({
        exam: 'PM-SP',
        title: 'Continue sua preparação · PM-SP',
        csrf: ctx.csrf,
        body: `<main class="auth-page">${logo}<div class="auth-card">
          <p class="eyebrow" style="margin:0 0 4px">${over ? 'SEU TESTE TERMINOU' : 'SEU TESTE ESTÁ ATIVO'}</p>
          <h1>${h(String(ctx.user.name).split(' ')[0])}, faltam ${days} dias para a prova</h1>
          <div class="kpis" style="margin:14px 0">
            <div><strong>${tot.n}</strong><span>questões feitas</span></div>
            <div><strong>${tot.n ? Math.round((tot.ok / tot.n) * 100) + '%' : '–'}</strong><span>de acerto</span></div>
          </div>
          ${weak.length ? `<p><strong>Onde você mais precisa melhorar:</strong></p><ul>${weak.map((s) => `<li>${h(s.name)}: ${per[s.id].ok} de ${per[s.id].n}</li>`).join('')}</ul>` : '<p class="muted">Com o acesso completo você descobre seus pontos fracos e treina exatamente neles.</p>'}
          <p class="tiny muted">Seu progresso continua salvo nesta conta. Pague com o mesmo e-mail (${h(ctx.user.email)}).</p>
          ${offerBlock(checkout, await trial.price())}
          ${over ? '' : '<a class="btn btn-ghost block" style="margin-top:8px" href="/pmsp">Voltar ao teste</a>'}
          <form method="post" action="/sair" class="center">${csrfField(ctx.csrf)}<button class="btn btn-ghost btn-sm" type="submit">Sair da conta</button></form>
        </div></main>${pixelSnippet(await trial.pixelId())}`,
      })
    );
  });
};
