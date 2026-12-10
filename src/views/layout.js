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
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  review: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  run: '<circle cx="14" cy="4" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-4 4 1 3 4h3"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h7M9 11h5"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10.5L5 3h4l3 6 3-6h4l-3.5 7.5M12 12.5l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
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
<title>${h(title)} · Operação Aprovação</title>
<meta name="description" content="Operação Aprovação: plataforma de preparação para concursos policiais, com plano até a prova, questões comentadas e simulados.">
<meta name="theme-color" content="#13213D">
<meta name="csrf" content="${h(csrf || '')}">
<link rel="manifest" href="/static/manifest.webmanifest">
<link rel="icon" href="/static/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/static/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/app.css?v=39">
<script src="/static/app.js?v=10" defer></script>
</head>`;
}

function flash(msg, kind = 'info') {
  if (!msg) return '';
  return `<div class="flash flash-${h(kind)}" role="status">${h(msg)}</div>`;
}

function publicPage({ title, body, csrf, exam = config.examName }) {
  return `${head(title, csrf)}
<body class="public">
${body}
<footer class="site-footer">
  <div class="wrap">
    <img src="/static/logo.png" alt="Operação Aprovação" width="150" height="56" class="footer-logo">
    <span>Preparação para a ${h(exam)}. Não somos ligados à banca nem ao governo do estado.</span>
    <nav><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a> · <a href="/entrar">Entrar</a></nav>
  </div>
</footer>
</body></html>`;
}

const NAV = [
  ['inicio', '/app', 'home', 'Início'],
  ['materiais', '/app/materiais', 'book', 'Estudar'],
  ['questoes', '/app/questoes', 'questions', 'Questões'],
  ['simulados', '/app/simulados', 'timer', 'Simulados'],
  ['mais', '/app/mais', 'more', 'Mais'],
];
const SIDE = [
  ['inicio', '/app', 'home', 'Início'],
  ['materiais', '/app/materiais', 'book', 'Materiais'],
  ['questoes', '/app/questoes', 'questions', 'Questões'],
  ['simulados', '/app/simulados', 'timer', 'Simulados'],
  ['revisar', '/app/revisar', 'review', 'Revisar'],
  ['conquistas', '/app/conquistas', 'trophy', 'Conquistas'],
  ['plano', '/app/plano', 'plan', 'Meu plano'],
  ['caderno', '/app/caderno', 'errors', 'Caderno de erros'],
  ['desempenho', '/app/desempenho', 'chart', 'Desempenho'],
  ['diagnostico', '/app/diagnostico', 'star', 'Diagnóstico'],
  ['tutor', '/app/tutor', 'chat', 'Tutor IA'],
  ['redacao', '/app/redacao', 'pen', 'Redação'],
  ['taf', '/app/taf', 'run', 'Preparação TAF'],
  ['edital', '/app/edital', 'doc', 'Edital'],
  ['perfil', '/app/perfil', 'user', 'Meu perfil'],
];

function appPage({ title, body, csrf, active, user, header }) {
  const nav = NAV.map(
    ([key, href, ic, label]) =>
      `<a href="${href}" class="nav-item${key === active ? ' active' : ''}"${key === active ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`
  ).join('');
  const side =
    SIDE.map(([key, href, ic, label]) => `<a href="${href}" class="nav-item${key === active ? ' active' : ''}">${icon(ic)}<span>${label}</span></a>`).join('') +
    (user && user.isAdmin ? `<a href="/admin" class="nav-item">${icon('chart')}<span>Administração</span></a>` : '');
  return `${head(title, csrf)}
<body class="app">
<div class="shell">
  <aside class="sidebar" aria-label="Menu">
    <a href="/app" class="brand side-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="200" height="75"></a>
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

// Teste grátis da PM-SP: barra fixa com contagem, janela de oferta e pixel.
const clock = (s) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');

function pixelSnippet(pixelId, events = []) {
  const id = String(pixelId || '').replace(/\D/g, '');
  if (!id) return '';
  return `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${id}');fbq('track','PageView');${events.map((e) => `fbq('track','${e}');`).join('')}
document.addEventListener('click',function(ev){if(ev.target.closest&&ev.target.closest('[data-checkout]'))fbq('track','InitiateCheckout',{content_name:'PM-SP acesso vitalício',currency:'BRL'})});</script>`;
}

const OFFER_ITEMS = [
  '360 questões comentadas, em três níveis',
  'Simulados por nível, por disciplina e o completo de 60 questões',
  'Todos os resumos e o plano semana a semana até a prova',
  'Tutor IA e explicação dos erros (com limite diário)',
  'Correção de redação com nota estimada (2 por semana)',
  'Plano de treino para o TAF',
];

function offerBlock(checkout, price) {
  const v = Number(price).toFixed(2).replace('.', ',').replace(',00', '');
  return `<ul class="offer-list">${OFFER_ITEMS.map((t) => `<li>${icon('check', 16)}<span>${t}</span></li>`).join('')}</ul>
    <p class="offer-price"><strong>R$ ${v}</strong> ${Number(price) === 37 ? 'à vista ou 12x de R$ 3,80' : 'em pagamento único'}</p>
    <p class="tiny">Pagamento único · garantia de 30 dias</p>
    <a class="btn btn-gold block" href="${h(checkout)}" data-checkout>Liberar tudo agora</a>`;
}

function trialUi(trial) {
  if (!trial) return { bar: '', modal: '' };
  const v = Number(trial.price).toFixed(2).replace('.', ',').replace(',00', '');
  return {
    bar: `<div class="trial-bar"><span>Seu teste acaba em <b data-trial-left="${trial.left}">${clock(trial.left)}</b></span><a href="${h(trial.checkout)}" data-checkout>Liberar tudo por R$ ${v}</a></div>`,
    modal: `<div class="offer-modal" data-offer hidden role="dialog" aria-modal="true" aria-label="Liberar o acesso completo">
      <div class="offer-card"><button type="button" class="offer-close" data-offer-close aria-label="Fechar">×</button>
        <div class="offer-lock">${icon('lock', 28)}</div><h2>Isso faz parte do acesso completo</h2>
        <p class="tiny">Seu progresso do teste continua na mesma conta. O que libera:</p>${offerBlock(trial.checkout, trial.price)}</div></div>${pixelSnippet(trial.pixelId, trial.events)}`,
  };
}

// App da PM-SP: mesmo visual, menu próprio. Nenhum link leva ao app da Polícia Penal.
const PMSP_NAV = [
  ['inicio', '/pmsp', 'home', 'Início'],
  ['resumos', '/pmsp/resumos', 'book', 'Estudar'],
  ['questoes', '/pmsp/questoes', 'questions', 'Questões'],
  ['simulado', '/pmsp/simulado', 'timer', 'Simulado'],
  ['mais', '/pmsp/mais', 'more', 'Mais'],
];
const PMSP_SIDE = [
  ['inicio', '/pmsp', 'home', 'Início'],
  ['diagnostico', '/pmsp/diagnostico', 'star', 'Diagnóstico'],
  ['resumos', '/pmsp/resumos', 'book', 'Resumos'],
  ['disciplinas', '/pmsp/disciplinas', 'doc', 'Conteúdo do edital'],
  ['questoes', '/pmsp/questoes', 'questions', 'Questões'],
  ['simulado', '/pmsp/simulado', 'timer', 'Simulado'],
  ['plano', '/pmsp/plano', 'plan', 'Meu plano'],
  ['caderno', '/pmsp/caderno', 'errors', 'Caderno de erros'],
  ['desempenho', '/pmsp/desempenho', 'chart', 'Desempenho'],
  ['tutor', '/pmsp/tutor', 'chat', 'Tutor IA'],
  ['redacao', '/pmsp/redacao', 'pen', 'Redação'],
  ['taf', '/pmsp/taf', 'run', 'TAF'],
  ['edital', '/pmsp/edital', 'doc', 'Edital'],
];

function pmspPage({ title, body, csrf, active, user, header, both }) {
  const item = ([key, href, ic, label]) => `<a href="${href}" class="nav-item${key === active ? ' active' : ''}"${key === active ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`;
  const side =
    PMSP_SIDE.map(item).join('') +
    // "Trocar concurso" nunca aparece para aluno: só o admin alterna entre os dois apps.
    (user && user.isAdmin ? `<a href="/escolher" class="nav-item">${icon('swap')}<span>Trocar concurso (admin)</span></a>` : '') +
    (user && user.isAdmin ? `<a href="/admin/concursos" class="nav-item">${icon('chart')}<span>Administração</span></a>` : '');
  const trial = trialUi(user && user.trial);
  return `${head(title, csrf)}
<body class="app${trial.bar ? ' in-trial' : ''}">
${trial.bar}
<div class="shell">
  <aside class="sidebar" aria-label="Menu">
    <a href="/pmsp" class="brand side-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="200" height="75"></a>
    <nav>${side}</nav>
    <form method="post" action="/sair" class="logout"><input type="hidden" name="_csrf" value="${h(csrf)}"><button type="submit" class="link-btn">Sair</button></form>
  </aside>
  <div class="main">
    ${header || ''}
    <main class="content">${body}</main>
  </div>
</div>
<nav class="tabbar" aria-label="Menu principal">${PMSP_NAV.map(item).join('')}</nav>
${trial.modal}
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

module.exports = { head, h, icon, publicPage, appPage, pmspPage, topbar, flash, csrfField, brDate, pixelSnippet, offerBlock };
