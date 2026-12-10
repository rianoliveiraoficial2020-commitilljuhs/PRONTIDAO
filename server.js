'use strict';

const http = require('node:http');
const { config } = require('./src/config');
const db = require('./src/db');
const { seed } = require('./src/seed');
const auth = require('./src/auth');
const { parseCookies, parseBody, html, json, redirect, serveStatic, sendFile, MIME, SECURITY_HEADERS } = require('./src/http');
const media = require('./src/services/media');
const fs = require('node:fs');
const path = require('node:path');
const { publicPage, h } = require('./src/views/layout');

const routes = [];
function route(method, pattern, handler, opts = {}) {
  const keys = [];
  const re = new RegExp(
    '^' + pattern.replace(/\/:([a-zA-Z_]+)/g, (_, k) => (keys.push(k), '/([^/]+)')) + '/?$'
  );
  routes.push({ method, re, keys, handler, opts });
}

require('./src/routes/public')(route);
require('./src/routes/pmsp')(route);
require('./src/routes/pmsp-extra')(route);
require('./src/routes/pmsp-resumos')(route);
require('./src/routes/pmsp-trial')(route);
require('./src/routes/app')(route);
require('./src/routes/study')(route);
require('./src/routes/extra')(route);
require('./src/routes/materials')(route);
require('./src/routes/feedback')(route);
require('./src/routes/admin')(route);

function errorPage(res, status, msg) {
  html(
    res,
    publicPage({
      title: status === 404 ? 'Página não encontrada' : 'Erro',
      body: `<main class="wrap narrow center-page"><h1>${status === 404 ? 'Página não encontrada' : 'Algo deu errado'}</h1><p>${h(msg)}</p><p><a class="btn" href="/">Voltar ao início</a></p></main>`,
    }),
    status
  );
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);

  if (req.method === 'GET' && (pathname.startsWith('/static/') || pathname === '/sw.js')) {
    if (serveStatic(req, res, pathname)) return;
  }
  if (req.method === 'GET' && pathname.startsWith('/media/')) {
    const file = media.mediaPath(pathname.slice(7));
    if (file) return sendFile(req, res, file, fs.statSync(file), { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400', ...SECURITY_HEADERS });
    return errorPage(res, 404, 'Arquivo não encontrado.');
  }
  if (pathname === '/healthz') return json(res, { ok: true });

  const match = routes.find((r) => r.method === req.method && r.re.test(pathname));
  if (!match) {
    if (!routes.some((r) => r.re.test(pathname))) return errorPage(res, 404, 'O endereço que você abriu não existe.');
    return errorPage(res, 405, 'Método não permitido.');
  }

  const cookies = parseCookies(req);
  const session = auth.readSession(cookies);
  const user = session ? await auth.loadUser(session.userId) : null;
  const csrfSeed = session ? session.token : auth.ensureAnonCookie(req, res, cookies);
  const csrf = auth.csrfFor(csrfSeed);
  // A redação pode vir com foto (até ~3 MB em base64); o resto do app fica com o limite padrão.
  const { raw, data } = await parseBody(req, pathname === '/app/redacao' || pathname === '/pmsp/redacao' ? 4 * 1024 * 1024 : undefined);

  if (req.method === 'POST' && !match.opts.noCsrf) {
    const sent = data._csrf || req.headers['x-csrf'];
    if (!sent || !auth.safeEqual(sent, csrf)) {
      if ((req.headers['content-type'] || '').includes('json')) return json(res, { error: 'Sessão expirada. Recarregue a página.' }, 403);
      return errorPage(res, 403, 'Sua sessão expirou. Volte e tente de novo.');
    }
  }

  const m = match.re.exec(pathname);
  const params = {};
  match.keys.forEach((k, i) => (params[k] = m[i + 1]));

  const ctx = {
    req,
    res,
    url,
    query: Object.fromEntries(url.searchParams),
    body: data,
    rawBody: raw,
    cookies,
    user,
    csrf,
    params,
    ip: String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim(),
  };
  await match.handler(ctx);
}

async function main() {
  const dialect = await db.connect();
  const seeded = await seed();
  console.log(`Banco: ${dialect}. Questões iniciais inseridas: ${seeded}.`);
  const server = http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) errorPage(res, e.status || 500, 'Tente novamente em instantes.');
    });
  });
  server.listen(config.port, () => console.log(`Operação Aprovação rodando na porta ${config.port}`));
  media.ensureMedia();
}

main().catch((e) => {
  console.error('Falha ao iniciar:', e);
  process.exit(1);
});
