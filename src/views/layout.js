'use strict';

const { config } = require('../config');

function h(v) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  questions: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  plan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  errors: '<path d="M4 4h12l4 4v12H4z"/><path d="M9 11l6 6M15 11l-6 6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  star: '<path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  flame: '<path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};

function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

function head(title, csrf) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${h(title)} · Prontidão</title>
<meta name="description" content="Plataforma de preparação para o concurso da ${h(config.examName)}: diagnóstico, plano até a prova, questões comentadas e IA de acompanhamento.">
<meta name="theme-color" content="#13213D">
<meta name="csrf" content="${h(csrf || '')}">
<link rel="manifest" href="/static/manifest.webmanifest">
<link rel="icon" href="/static/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/static/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/app.css?v=2">
<script src="/static/app.js?v=2" defer></script>
</head>`;
}

function flash(msg, kind = 'info') {
  if (!msg) return '';
  return `<div class="flash flash-${h(kind)}" role="status">${h(msg)}</div>`;
}

function publicPage({ title, body, csrf }) {
  return `${head(title, csrf)}
<body class="public">
${body}
<footer class="site-footer">
  <div class="wrap">
    <span class="brand-sm">PRONTIDÃO</span>
    <span>Preparação para a ${h(config.examName)}. Não somos ligados à banca nem ao governo do estado.</span>
    <nav><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a> · <a href="/entrar">Entrar</a></nav>
  </div>
</footer>
</body></html>`;
}

const NAV = [
  ['inicio', '/app', 'home', 'Início'],
  ['questoes', '/app/questoes', 'questions', 'Questões'],
  ['plano', '/app/plano', 'plan', 'Plano'],
  ['caderno', '/app/caderno', 'errors', 'Erros'],
  ['desempenho', '/app/desempenho', 'chart', 'Desempenho'],
];

function appPage({ title, body, csrf, active, user, header }) {
  const nav = NAV.map(
    ([key, href, ic, label]) =>
      `<a href="${href}" class="nav-item${key === active ? ' active' : ''}"${key === active ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`
  ).join('');
  const side = `${nav}
    <a href="/app/diagnostico" class="nav-item${active === 'diagnostico' ? ' active' : ''}">${icon('star')}<span>Diagnóstico</span></a>
    <a href="/app/perfil" class="nav-item${active === 'perfil' ? ' active' : ''}">${icon('user')}<span>Meu perfil</span></a>
    ${user && user.isAdmin ? `<a href="/admin" class="nav-item">${icon('chart')}<span>Administração</span></a>` : ''}`;
  return `${head(title, csrf)}
<body class="app">
<div class="shell">
  <aside class="sidebar" aria-label="Menu">
    <a href="/app" class="brand">PRONTIDÃO</a>
    <nav>${side}</nav>
    <form method="post" action="/sair" class="logout"><input type="hidden" name="_csrf" value="${h(csrf)}"><button type="submit" class="link-btn">Sair</button></form>
  </aside>
  <div class="main">
    ${header || ''}
    <main class="content">${body}</main>
  </div>
</div>
<nav class="tabbar" aria-label="Menu principal">${nav}</nav>
</body></html>`;
}

function topbar(title, opts = {}) {
  return `<header class="topbar">
    ${opts.back ? `<a href="${h(opts.back)}" class="icon-btn" aria-label="Voltar">${icon('back')}</a>` : ''}
    <h1>${h(title)}</h1>
    ${opts.right || ''}
  </header>`;
}

function csrfField(csrf) {
  return `<input type="hidden" name="_csrf" value="${h(csrf)}">`;
}

function brDate(key) {
  const [y, m, d] = String(key).split('-');
  return `${d}/${m}/${y}`;
}

module.exports = { h, icon, publicPage, appPage, topbar, flash, csrfField, brDate };
