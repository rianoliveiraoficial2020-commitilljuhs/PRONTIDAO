'use strict';

// Página de vendas (landing) da Operação Aprovação.
const { config, plans } = require('../config');
const { h, csrfField } = require('./layout');

const I = {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8 11h8M8 14h5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  robot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 17h6"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  notebook: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9M12 8C10 4 6 4 6 6.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  cards: '<rect x="7" y="3" width="14" height="16" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h10"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  run: '<circle cx="14" cy="4" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-4 4 1 3 4h3"/>',
  star: '<path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z"/>',
  rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 12a12 12 0 0 1 10-9 12 12 0 0 1-9 10l-3 1-2-2z"/><circle cx="15" cy="9" r="1.5"/>',
};

function ic(name, size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name]}</svg>`;
}

const EMBLEM = `<svg class="lp-emblem" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="none" stroke="#E8C766" stroke-width="3"/><circle cx="32" cy="32" r="17" fill="none" stroke="#E8C766" stroke-width="2" opacity=".6"/><path d="M32 1v12M32 51v12M1 32h12M51 32h12" stroke="#E8C766" stroke-width="3" stroke-linecap="round"/><path d="M22 33l7 7 13-15" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function money(v) {
  return v.toFixed(2).replace('.', ',');
}

// O botão "Toque para ouvir" só aparece quando a narração já está no servidor (ver services/media.js).
const media = require('../services/media');

function cta(label, cls = '') {
  return `<a class="lp-btn ${cls}" href="#planos">${ic('rocket', 22)}<span>${h(label)}</span>${ic('arrow', 20)}</a>`;
}

function landingPage({ csrf, daysToExam, checkout = {}, pixelId = '', utmifyId = '', testimonials = [], tstats = { n: 0, avg: 0 }, whatsapp = '' }) {
  const TOUR_AUDIO = Boolean(media.mediaPath('narracao-tour.mp3'));
  daysToExam = Math.max(0, Math.floor((Date.parse(`${config.examDate}T00:00:00-03:00`) - Date.now()) / 86400000));
  const m = plans.mensal;
  const v = plans.vitalicio;
  const examIso = config.examDate;
  const [ey, em, ed] = examIso.split('-');
  const examBr = `${ed}/${em}/${ey}`;
  // mensalidades cobradas de hoje até a prova (a 1ª hoje, depois a cada mês)
  let monthsToExam = 0;
  for (const d = new Date(); d < new Date(`${examIso}T00:00:00-03:00`); d.setMonth(d.getMonth() + 1)) monthsToExam++;
  monthsToExam = Math.max(1, monthsToExam);
  const mensalTotal = Math.round(monthsToExam * m.price * 100) / 100;
  const stackTotal = Math.round((mensalTotal + 97 + 49.9 + 497) * 100) / 100;
  const perDay = daysToExam > 0 ? v.price / daysToExam : null;
  const buy = (p, label, cls) => {
    const url = checkout[p.id];
    return /^https:\/\//.test(url || '')
      ? `<a class="lp-btn block ${cls}" href="${h(url)}" data-checkout data-plan="${p.id}" data-value="${p.price}">${ic('lock', 20)}<span>${h(label)}</span></a>`
      : `<form method="post" action="/checkout">${csrfField(csrf)}<input type="hidden" name="plan" value="${p.id}"><button class="lp-btn block ${cls}" type="submit">${ic('lock', 20)}<span>${h(label)}</span></button></form>`;
  };
  const wa = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent('Olá! Tenho uma dúvida sobre a Operação Aprovação (Polícia Penal PE).')}` : '';
  const wins = [
    ['shield', 'Estabilidade', 'Cargo público efetivo. Chega de medo de demissão.'],
    ['card', 'R$ 5.667,92', 'Remuneração inicial, mais 13º e férias.'],
    ['star', 'Carreira com propósito', 'Atuação na segurança pública de Pernambuco.'],
    ['target', '700 vagas', 'Uma das maiores oportunidades da área no estado.'],
  ];
  const fixes = [
    ['timer', 'Pouco tempo para estudar?', 'Missão do dia pronta, no celular, do tamanho da sua rotina. Você só abre e faz.'],
    ['target', 'Não sabe por onde começar?', 'Diagnóstico em minutos e plano até a prova, priorizando o que mais cai e o que você mais erra.'],
    ['cards', 'Lê a lei e esquece?', 'Flashcards de CF, CP, CPP e LEP com revisão espaçada: cada cartão volta no dia certo.'],
    ['notebook', 'Erra sempre as mesmas questões?', 'Caderno de erros automático e IA explicando exatamente onde você se confundiu.'],
    ['bolt', 'Desanima no meio do caminho?', 'Sequência de dias, XP e patentes de Recruta a Comandante. Constância vira hábito.'],
    ['book', 'Material demais e foco de menos?', '32 resumos das 11 disciplinas, direto ao ponto, com o que mais cai destacado.'],
  ];
  const incl = [
    'Diagnóstico de nível por disciplina',
    `Plano de estudos até ${examBr}`,
    'Missão diária pronta',
    'Questões comentadas no formato da prova',
    'Simulados com cronômetro',
    'Caderno de erros automático',
    '32 resumos das 11 disciplinas',
    'Flashcards de lei seca',
    'Tutor e explicação de erros com IA',
    'Treino de redação com nota',
    'Plano de treino para o TAF',
    'Painel de desempenho e patentes',
  ];
  const faq = [
    ['Serve para quem está começando do zero?', 'Sim. O diagnóstico mede seu nível em cada disciplina e o plano começa pela base. Quem já estuda usa o diagnóstico para focar só no que ainda erra.'],
    ['Preciso baixar algum aplicativo?', 'Não. O app abre direto no navegador do celular (Android ou iPhone), sem ocupar memória. Se quiser, você coloca o ícone na tela inicial e ele abre como um aplicativo. Também funciona no computador.'],
    ['Trabalho o dia todo. Consigo usar?', 'Sim. Você informa quantas horas e quantos dias por semana tem, e o plano se ajusta. Tudo funciona no celular, então dá para estudar no intervalo, no ônibus ou à noite.'],
    ['Como recebo o acesso?', 'Logo após a confirmação do pagamento (no Pix, em segundos), você é levado à página de acesso: informa o e-mail e o CPF da compra, cria sua senha e já entra no app.'],
    ['Qual plano escolher?', `O mensal é uma assinatura de R$ ${money(m.price)} por mês, que você cancela quando quiser. O vitalício é pagamento único: vale até a prova de ${examBr} e para os próximos concursos, e sai mais barato se você vai estudar por mais de 3 meses.`],
    ['E se eu não gostar?', 'Você tem 30 dias de garantia. Use o app, faça os simulados, e se não for para você, peça o reembolso nesse prazo e recebe 100% do valor de volta, sem precisar explicar.'],
    ['Como recebo os bônus?', 'No acesso vitalício, o Simulado 300 questões, os Mapas Mentais da Aprovação e a entrada na Comunidade de alunos são liberados junto com a sua compra, sem custo extra. O link da comunidade aparece dentro do app, no menu Mais. No plano mensal, o simulado e os mapas podem ser adicionados à parte no checkout.'],
    ['Vocês garantem a aprovação?', 'Ninguém pode garantir aprovação. O que a plataforma entrega é direção, método e acompanhamento diário para você estudar melhor do que a concorrência.'],
  ];
  const cd = `<div class="lp-cd" data-exam="${h(examIso)}T00:00:00-03:00" aria-label="Contagem regressiva para a prova">
      <div><b data-cd="d">${daysToExam}</b><span>dias</span></div><div><b data-cd="h">--</b><span>horas</span></div><div><b data-cd="m">--</b><span>min</span></div><div><b data-cd="s">--</b><span>seg</span></div>
    </div>`;
  return `
<div class="lp-topbar">${ic('timer', 16)} ${Date.now() < Date.parse('2027-01-05T03:00:00Z') ? 'Inscrições até <b>04/01</b> · ' : ''}Prova em <b>${ed}/${em}</b> · faltam <b>${daysToExam} dias</b></div>
<header class="lp-hero">
  <div class="lp-wrap">
    <nav class="lp-nav">
      <a href="/" class="lp-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="220" height="83"></a>
      <div class="lp-nav-r"><a href="#planos" class="lp-nav-cta">Ver planos</a><a href="/entrar" class="lp-login">Entrar</a></div>
    </nav>
    <div class="lp-vsl">
      <div class="lp-vsl-text">
        <span class="lp-seal">POLÍCIA PENAL PE · 700 VAGAS · BANCA CEBRASPE</span>
        <h1>Faltam <em>${daysToExam} dias</em>. Estude só o que cai na prova da Polícia Penal PE, todo dia, pelo celular.</h1>
        <ul class="lp-hero-bullets">
          <li>${ic('target', 18)}Diagnóstico mostra onde você está perdendo pontos</li>
          <li>${ic('calendar', 18)}Missão do dia pronta: você abre o app e executa</li>
          <li>${ic('timer', 18)}Simulados no padrão Cebraspe e caderno de erros automático</li>
        </ul>
      </div>
      <div class="lp-vsl-video">
        <div class="lp-video${TOUR_AUDIO ? ' has-audio' : ''}"><video data-src="/static/tour.mp4" poster="/static/tour-poster.jpg" muted autoplay playsinline loop preload="auto" width="360" height="640" aria-label="Vídeo mostrando o app Operação Aprovação por dentro"></video>${TOUR_AUDIO ? '<audio class="lp-narr" src="/media/narracao-tour.mp3" preload="auto"></audio>' : ''}${TOUR_AUDIO ? `<button type="button" class="lp-sound-btn">${ic('sound', 22)}<span>Toque para ouvir</span></button>` : ''}<button type="button" class="lp-video-btn" aria-label="Assistir">${ic('arrow', 28)}</button></div>
        <p class="lp-tiny lp-video-note">40 segundos · imagens reais do app</p>
      </div>
      <div class="lp-vsl-cta">
        ${cta('Quero meu plano até a prova', 'lp-btn-xl')}
        <p class="lp-micro">${ic('shield', 16)} A partir de R$ ${money(m.price)}/mês · Vitalício em 12x de R$ 9,97 com 3 bônus · Garantia de 30 dias</p>
      </div>
    </div>
  </div>
</header>

<section class="lp-dark lp-dark2 lp-tight">
  <div class="lp-wrap">
    <span class="lp-kicker">O QUE ESTÁ EM JOGO</span>
    <h2 class="lp-center">Uma aprovação muda a sua vida <em>e a da sua família</em></h2>
    <div class="lp-wins">
      ${wins.map(([i, t, d]) => `<div class="lp-win">${ic(i, 26)}<strong>${h(t)}</strong><span>${h(d)}</span></div>`).join('')}
    </div>
    <div class="lp-compete"><b>~47</b><span>candidatos por vaga, se o concurso tiver os <b>33 mil inscritos</b> estimados no termo de referência do edital</span></div>
    <p class="lp-center lp-sub">Mais de <b>R$ 73 mil</b> no primeiro ano, contando salário e 13º. Com essa concorrência, a vaga não fica com quem estuda mais horas. <b>Fica com quem estuda certo, todos os dias, até a prova.</b></p>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap">
    <span class="lp-kicker dark">FEITO PARA A SUA REALIDADE</span>
    <h2 class="lp-center">O que trava a sua aprovação, <span class="lp-mark">resolvido</span></h2>
    <div class="lp-fixes">
      ${fixes.map(([i, t, d]) => `<div class="lp-fix"><span class="lp-fix-ic">${ic(i, 22)}</span><div><h3>${h(t)}</h3><p>${h(d)}</p></div></div>`).join('')}
    </div>
    <div class="lp-center lp-mt">${cta('Quero estudar só o que cai')}</div>
  </div>
</section>

<section class="lp-light lp-light2">
  <div class="lp-wrap">
    <span class="lp-kicker dark">VEJA POR DENTRO</span>
    <h2 class="lp-center">Telas reais do app que você vai usar</h2>
    <div class="lp-shots">
      ${[['home', 'Sua missão do dia, patente e progresso'], ['questao', 'Questões com gabarito comentado'], ['resumo', 'Resumos com o que mais cai destacado'], ['plano', 'Plano montado até o dia da prova']].map(([f, t]) => `<figure class="lp-shot"><img src="/static/shots/${f}.jpg" alt="${h(t)}" width="390" height="780" loading="lazy"><figcaption>${h(t)}</figcaption></figure>`).join('')}
    </div>
    <p class="lp-swipe">Arraste para o lado ${ic('arrow', 16)}</p>
  </div>
</section>

<section class="lp-dark lp-dark2 lp-tight">
  <div class="lp-wrap">
    <span class="lp-kicker">FEITO SÓ PARA A POLÍCIA PENAL PE</span>
    <h2 class="lp-center">Nada genérico. <em>Tudo pensado para esta prova.</em></h2>
    <div class="lp-fit">
      <div><b>11</b><span>disciplinas do edital, organizadas no seu plano</span></div>
      <div><b>60</b><span>questões objetivas com 5 alternativas: o app treina nesse formato</span></div>
      <div><b>10</b><span>pontos de redação: tema da semana e correção com nota</span></div>
      <div><b>TAF</b><span>registro de treinos e metas para o teste físico</span></div>
    </div>
    <ol class="lp-flow" aria-label="Como funciona">
      <li><b>1</b><span>Faça o <strong>diagnóstico</strong></span></li>
      <li><b>2</b><span>Receba seu <strong>plano</strong> até ${examBr}</span></li>
      <li><b>3</b><span>Cumpra a <strong>missão do dia</strong></span></li>
    </ol>
    <div class="lp-by">
      <img src="/static/icon-192.png" alt="" width="48" height="48" loading="lazy">
      <p>Projeto independente criado por <b>Rian Oliveira</b> para uma prova só, com conteúdo feito a partir da lei e do edital e atualizações até a data da prova. Plataforma nova: por isso a garantia é de 30 dias, para você testar com calma.</p>
    </div>
    <div class="lp-center lp-mt">${cta('Ver planos e bônus')}</div>
  </div>
</section>

${testimonials.length ? `<section class="lp-dark lp-dark2">
  <div class="lp-wrap">
    <span class="lp-kicker">QUEM JÁ ESTÁ ESTUDANDO</span>
    <h2 class="lp-center">O que os alunos dizem${tstats.n >= 3 ? ` <span class="lp-mark">nota ${tstats.avg.toFixed(1).replace('.', ',')} de 5</span>` : ''}</h2>
    <div class="lp-testis">
      ${testimonials.map((t) => `<figure class="lp-testi">
        <span class="lp-stars" aria-label="${Number(t.rating)} de 5">${'★'.repeat(Number(t.rating))}${'☆'.repeat(5 - Number(t.rating))}</span>
        <blockquote>${h(t.text)}</blockquote>
        <figcaption><span class="lp-avatar" aria-hidden="true">${h(String(t.name).charAt(0).toUpperCase())}</span><span><b>${h(t.name)}</b>${t.city ? ` · ${h(t.city)}` : ''}<small>${t.source === 'manual' ? 'aluno' : 'aluno · avaliação enviada no app'}</small></span></figcaption>
      </figure>`).join('')}
    </div>
    <p class="lp-small light lp-center">Depoimentos reais, publicados com autorização dos alunos.</p>
  </div>
</section>

` : ''}<section class="lp-light lp-light2" id="planos">
  <div class="lp-wrap">
    <span class="lp-kicker dark">ESCOLHA SEU ACESSO</span>
    <h2 class="lp-center">Dois jeitos de começar hoje, <span class="lp-mark">a partir de R$ ${money(m.price)}/mês</span></h2>
    <div class="lp-offer">
      <div class="lp-incl-list">
        <h3>O que você recebe nos dois planos</h3>
        <ul>${incl.map((x) => `<li>${ic('check', 18)}${h(x)}</li>`).join('')}</ul>
      </div>
      <div class="lp-plans lp-plans-col">
        <div class="lp-plan best">
          <span class="lp-best">${ic('gift', 16)} MAIS COMPLETO · 3 BÔNUS</span>
          <h3>Acesso vitalício</h3>
          <ul class="lp-stack">
            <li>${ic('check', 18)}<span><b>Plataforma completa</b>, sem prazo de expiração</span></li>
            <li class="bonus">${ic('gift', 18)}<span><b>Bônus 1: Simulado 300 questões</b><br>5 simulados completos no padrão da prova<em>preço avulso: R$ 97,00</em></span></li>
            <li class="bonus">${ic('gift', 18)}<span><b>Bônus 2: Mapas Mentais da Aprovação</b><br>77 fichas para revisar e imprimir<em>preço avulso: R$ 49,90</em></span></li>
            <li class="bonus">${ic('gift', 18)}<span><b>Bônus 3: Comunidade de alunos</b><br>Grupo exclusivo para tirar dúvidas, trocar materiais e manter a constância com quem vai fazer a mesma prova<em>preço avulso: R$ 497,00 · grátis no vitalício</em></span></li>
            <li>${ic('shield', 18)}<span><b>Garantia de 30 dias</b>, 100% do valor de volta</span></li>
          </ul>
          <div class="lp-anchor">
            <p>Comprando tudo separado</p>
            <ul>
              <li><span>Plataforma até a prova (${monthsToExam} mensalidades)</span><b>R$ ${money(mensalTotal)}</b></li>
              <li><span>Simulado 300 questões</span><b>R$ 97,00</b></li>
              <li><span>Mapas Mentais da Aprovação</span><b>R$ 49,90</b></li>
              <li><span>Comunidade de alunos</span><b>R$ 497,00</b></li>
            </ul>
            <p class="lp-anchor-total">Total separado: <b>R$ ${money(stackTotal)}</b></p>
            <p class="lp-anchor-save">No vitalício você economiza <b>R$ ${money(stackTotal - v.price)}</b></p>
          </div>
          <p class="lp-inst">tudo isso por 12x de</p>
          <p class="lp-price"><small>R$</small>9,97</p>
          <p class="lp-once">ou <b>R$ ${money(v.price)} à vista</b> no Pix<br><span class="lp-tiny">Parcelado no cartão, com juros da operadora. Valor final no checkout.</span></p>
          ${perDay && perDay < 5 ? `<p class="lp-perday">Dá <b>R$ ${money(perDay)} por dia</b> até a prova</p>` : ''}
          ${buy(v, 'Garantir meu acesso + 3 bônus', '')}
          <p class="lp-paysafe">${ic('lock', 14)} Pagamento seguro pela Greenn · Pix ou cartão · acesso na hora</p>
        </div>
        <div class="lp-plan lp-plan-m">
          <span class="lp-best lp-best-m">${ic('bolt', 16)} COMECE COM POUCO</span>
          <h3>Plano mensal</h3>
          <p class="lp-price"><small>R$</small>${money(m.price)}<small class="lp-per">/mês</small></p>
          <p class="lp-once">menos de <b>R$ 1 por dia</b> · cancele quando quiser</p>
          <ul class="lp-stack">
            <li>${ic('check', 18)}<span><b>Plataforma completa</b>: diagnóstico, plano até a prova e missão do dia</span></li>
            <li>${ic('check', 18)}<span>Questões comentadas e simulados no padrão Cebraspe</span></li>
            <li>${ic('check', 18)}<span>Resumos, flashcards de lei seca e caderno de erros</span></li>
            <li>${ic('check', 18)}<span>Tutor, redação e TAF</span></li>
            <li>${ic('shield', 18)}<span><b>Garantia de 30 dias</b> e sem fidelidade</span></li>
            <li class="off">${ic('x', 18)}<span>Bônus não inclusos (podem ser comprados à parte)</span></li>
          </ul>
          ${buy(m, 'Começar por R$ ' + money(m.price) + '/mês', 'lp-btn-navy')}
          <p class="lp-paysafe">${ic('lock', 14)} Pagamento seguro pela Greenn · acesso na hora</p>
        </div>
      </div>
    </div>
    <div class="lp-guar">
      <div class="lp-seal-big"><b>30</b><span>DIAS DE<br>GARANTIA</span></div>
      <p><strong>Garantia de 30 dias, risco zero.</strong> Faça o diagnóstico, siga o plano por algumas semanas e resolva os simulados. Se não sentir que está estudando com mais direção, peça o reembolso em até 30 dias e receba 100% do valor de volta, sem precisar explicar.</p>
    </div>
    <div class="lp-trust">
      <div>${ic('shield', 26)}<span><strong>Compra segura</strong>checkout Greenn</span></div>
      <div>${ic('card', 26)}<span><strong>Pix ou cartão</strong>12x de R$ 9,97 no vitalício</span></div>
      <div>${ic('bolt', 26)}<span><strong>Acesso imediato</strong>logo após o pagamento</span></div>
      <div>${ic('lock', 26)}<span><strong>Garantia de 30 dias</strong>100% de volta</span></div>
    </div>
  </div>
</section>

<section class="lp-light" id="duvidas">
  <div class="lp-wrap lp-narrow">
    <h2 class="lp-center">Dúvidas rápidas</h2>
    ${faq.map(([q, a]) => `<details class="lp-faq"><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('')}
    ${whatsapp ? `<p class="lp-center lp-ask">Ficou alguma dúvida? <a href="${wa}" target="_blank" rel="noopener" data-wa>Fale com a gente no WhatsApp</a></p>` : ''}
  </div>
</section>

<section class="lp-final">
  <div class="lp-wrap lp-center">
    <h2>Daqui a ${daysToExam} dias, a prova acontece <em>com ou sem você preparado.</em></h2>
    <p>O tempo vai passar de qualquer jeito. A diferença é começar hoje, com um plano.</p>
    ${cd}
    ${cta('Garantir meu acesso + 3 bônus', 'lp-btn-xl')}
    <p class="lp-small light">A partir de R$ ${money(m.price)}/mês · Acesso imediato · Garantia de 30 dias</p>
    <p class="lp-motto"><img src="/static/logo.png" alt="Operação Aprovação" width="300" height="113" loading="lazy"><br>Sua missão é estudar. Sua meta é conquistar a vaga.</p>
  </div>
</section>

${whatsapp ? `<a class="lp-wa" href="${wa}" target="_blank" rel="noopener" data-wa aria-label="Tirar dúvida no WhatsApp"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg></a>
` : ''}
<footer class="lp-footer"><div class="lp-wrap">
  <span>OPERAÇÃO APROVAÇÃO · Preparação para a ${h(config.examName)}. Não temos vínculo com a banca organizadora nem com o governo do estado. A aprovação depende do desempenho de cada candidato.</span>
  <nav><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a> · <a href="/entrar">Entrar</a></nav>
</div></footer>
<script>
(function(){
  var el=document.querySelectorAll('.lp-cd');
  if(el.length){var t=Date.parse(el[0].getAttribute('data-exam'));
    var p=function(n){return n<10?'0'+n:''+n};
    var tick=function(){var s=Math.floor(Math.max(0,t-Date.now())/1000);var v={d:Math.floor(s/86400),h:p(Math.floor(s%86400/3600)),m:p(Math.floor(s%3600/60)),s:p(s%60)};
      el.forEach(function(c){c.querySelectorAll('[data-cd]').forEach(function(b){b.textContent=v[b.getAttribute('data-cd')]})})};
    tick();setInterval(tick,1000);}
  // vídeo do app: só baixa quando chega perto da tela; toca sem som e pausa fora dela
  var tv=document.querySelector('.lp-video video'),tb=document.querySelector('.lp-video-btn');
  if(tv){var load=function(){if(!tv.src){tv.src=tv.getAttribute('data-src')}};
    var play=function(){load();var pr=tv.play();if(pr&&pr.catch)pr.catch(function(){});};
    tv.addEventListener('playing',function(){tv.parentNode.classList.add('on')});
    tv.addEventListener('pause',function(){tv.parentNode.classList.remove('on')});
    var skipClick=false,sb=document.querySelector('.lp-sound-btn'),na=document.querySelector('.lp-narr'),box=tv.parentNode,narr=false;
    if(sb&&na){
      // começa a narração do início, com o vídeo sincronizado
      var startNarr=function(){load();narr=true;tv.loop=false;tv.pause();tv.currentTime=0;na.currentTime=0;box.classList.add('sound-on');
        var pa=na.play();play();return pa&&pa.then?pa:Promise.resolve()};
      var stopNarr=function(){narr=false;box.classList.remove('sound-on');tv.loop=true;play()};
      sb.addEventListener('click',function(ev){ev.stopPropagation();startNarr().catch(stopNarr)});
      // tenta tocar com som assim que a página abre; o navegador só deixa se a pessoa já interagiu com o site.
      // Se bloquear, o som começa no primeiro toque em qualquer lugar da página.
      var evs=['pointerdown','touchend','keydown'];
      var onFirst=function(e){if(box.contains(e.target))skipClick=true;evs.forEach(function(e){document.removeEventListener(e,onFirst,true)});if(!narr)startNarr().catch(stopNarr)};
      startNarr().catch(function(){stopNarr();evs.forEach(function(e){document.addEventListener(e,onFirst,true)})});
      na.addEventListener('timeupdate',function(){if(narr&&Math.abs(tv.currentTime-na.currentTime)>0.3)tv.currentTime=na.currentTime});
      na.addEventListener('ended',function(){narr=false;box.classList.remove('sound-on');tv.loop=true;tv.currentTime=0;play()});
    }
    box.addEventListener('click',function(){if(skipClick){skipClick=false;return}if(tv.paused){play();if(narr)na.play()}else{tv.pause();if(narr)na.pause()}});
    if(tv.closest('.lp-vsl'))play();
    if('IntersectionObserver' in window){new IntersectionObserver(function(e){if(e[0].isIntersecting){play();if(narr)na.play()}else if(!tv.paused){tv.pause();if(narr)na.pause()}},{threshold:.35,rootMargin:'200px 0px 0px 0px'}).observe(tv)}else{play()}}
  // repassa as UTMs do anúncio para o checkout da Greenn (só sem UTMify: o script dela faz isso
  // e acrescenta o identificador do visitante, que não pode ser sobrescrito)
  if(${utmifyId ? 'true' : 'false'})return;
  var q=new URLSearchParams(location.search),keep=new URLSearchParams();
  q.forEach(function(val,k){if(/^(utm_|src$|sck$|fbclid$|gclid$)/.test(k))keep.set(k,val)});
  if([].concat(Array.from(keep.keys())).length){document.querySelectorAll('[data-checkout]').forEach(function(a){var u=new URL(a.href);keep.forEach(function(val,k){u.searchParams.set(k,val)});a.href=u.toString()})}
})();
</script>
${utmifyId ? `<script>
  window.pixelId = "${utmifyId}";
  var a = document.createElement("script");
  a.setAttribute("async", "");
  a.setAttribute("defer", "");
  a.setAttribute("src", "https://cdn.utmify.com.br/scripts/pixel/pixel.js");
  document.head.appendChild(a);
</script>
<script src="https://cdn.utmify.com.br/scripts/utms/latest.js" data-utmify-prevent-xcod-sck data-utmify-prevent-subids async defer></script>` : pixelId ? `<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${pixelId}');fbq('track','PageView');
(function(){
  var seen=false,of=document.getElementById('planos');
  if(of&&'IntersectionObserver' in window){new IntersectionObserver(function(e){if(e[0].isIntersecting&&!seen){seen=true;fbq('track','ViewContent',{content_name:'Oferta Operação Aprovação',currency:'BRL',value:${v.price}})}},{threshold:.3}).observe(of)}
  document.querySelectorAll('[data-wa]').forEach(function(a){a.addEventListener('click',function(){fbq('track','Contact')})});
  document.querySelectorAll('[data-checkout]').forEach(function(a){a.addEventListener('click',function(){
    fbq('track','InitiateCheckout',{content_name:a.getAttribute('data-plan')==='vitalicio'?'Acesso vitalício':'Acesso 30 dias',content_ids:[a.getAttribute('data-plan')],currency:'BRL',value:Number(a.getAttribute('data-value'))});
  })});
})();
</script><noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1"></noscript>` : ''}`;
}

module.exports = { landingPage };
