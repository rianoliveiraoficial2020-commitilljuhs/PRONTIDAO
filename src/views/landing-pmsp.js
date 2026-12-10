'use strict';

// Página de vendas da PM-SP (Soldado PM de 2ª Classe). Mesma estrutura e visual da página da Polícia Penal PE.
// Dados do concurso conferidos no edital DP-4/321/26. O vídeo entra depois: enquanto não houver link
// cadastrado (Admin > Concursos), aparece o espaço reservado.
const { h } = require('./layout');
const { PMSP_SUBJECTS } = require('../contests');

const I = {
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
  notebook: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  run: '<circle cx="14" cy="4" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-4 4 1 3 4h3"/>',
  star: '<path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z"/>',
  rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 12a12 12 0 0 1 10-9 12 12 0 0 1-9 10l-3 1-2-2z"/><circle cx="15" cy="9" r="1.5"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
};
function ic(name, size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name]}</svg>`;
}
const money = (v) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const br = (key) => key.split('-').reverse().join('/');
const SALARY = 5482.51;

function trialCta(cls = '') {
  return `<a class="lp-btn ${cls}" href="/pm-sp/teste" data-trial>${ic('rocket', 22)}<span>Testar grátis por 24h</span>${ic('arrow', 20)}</a>`;
}

function cta(label, cls = '') {
  return `<a class="lp-btn ${cls}" href="#planos">${ic('rocket', 22)}<span>${h(label)}</span>${ic('arrow', 20)}</a>`;
}

// Vídeo: aceita link do YouTube ou arquivo .mp4 (https). Sem link, mostra o espaço reservado.
function videoBlock(url) {
  const yt = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `<div class="lp-video"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&playsinline=1" title="Vídeo de apresentação" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen style="border:0;width:100%;height:100%"></iframe></div>`;
  if (/^https:\/\/.+\.mp4(\?.*)?$/i.test(url || '')) return `<div class="lp-video"><video src="${h(url)}" controls playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover"></video></div>`;
  // Sem vídeo cadastrado: VSL animado da PM-SP (mesmo formato do VSL da Polícia Penal), narração em /media/vsl-pmsp.mp3.
  return `<div class="lp-video"><div id="vsl" data-src="/media/vsl-pmsp.mp3" data-rate="1.07"></div></div><script src="/static/vsl-pmsp.js?v=1" defer></script>`;
}

function landingPmsp({ c, price, checkout, whatsapp, pixelId, utmifyId, videoUrl }) {
  const examIso = c.prova;
  const [ey, em, ed] = examIso.split('-');
  const examBr = `${ed}/${em}/${ey}`;
  const days = Math.max(0, Math.floor((Date.parse(`${examIso}T00:00:00-03:00`) - Date.now()) / 86400000));
  const inscOpen = Date.now() < Date.parse(`${c.insc_fim}T23:59:59-03:00`);
  const p = Number(price) || 37;
  const perDay = days > 0 ? p / days : null;
  const salaryPct = ((p / SALARY) * 100).toFixed(1).replace('.', ',');
  const wa = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent('Olá, Rian! Tenho uma dúvida sobre a Operação Aprovação PM-SP.')}` : '';
  const waBuy = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent('Olá, Rian! Quero garantir meu acesso à Operação Aprovação PM-SP.')}` : '#';
  const buy = (label) =>
    /^https:\/\//.test(checkout || '')
      ? `<a class="lp-btn block" href="${h(checkout)}" data-checkout data-plan="pmsp_vitalicio" data-value="${p}">${ic('lock', 20)}<span>${h(label)}</span></a>`
      : `<a class="lp-btn block" href="${h(waBuy)}" target="_blank" rel="noopener" data-wa>${ic('lock', 20)}<span>${h(label)}</span></a>`;

  const wins = [
    ['shield', 'Estabilidade', 'Cargo público efetivo na maior polícia do país.'],
    ['card', `R$ ${money(SALARY)}`, 'Remuneração inicial informada no edital.'],
    ['star', 'Carreira com progressão', 'Soldado, Cabo, Sargento: cada graduação aumenta o salário.'],
    ['target', '2.000 vagas', 'Para candidatos de ambos os sexos, com ensino médio completo.'],
  ];
  const fixes = [
    ['timer', 'Pouco tempo para estudar?', 'Missão do dia pronta no celular: questões, reforço da matéria mais fraca e treino físico.'],
    ['target', 'Não sabe por onde começar?', 'O conteúdo do edital organizado por disciplina, com o peso de cada uma na prova.'],
    ['chart', 'Não sabe se está evoluindo?', 'Acerto por disciplina atualizado a cada questão. Você vê onde está perdendo pontos.'],
    ['bolt', 'Medo de acabar as questões?', 'Toda semana entram +100 questões inéditas no app, estudadas a partir do edital e do padrão das provas da VUNESP. Sempre tem treino novo até a prova.'],
    ['timer', 'Trava no dia da prova?', 'Simulado com 60 questões na mesma divisão do edital, para treinar ritmo e resistência.'],
    ['run', 'Medo de ser cortado no TAF?', 'Registro de treinos com os índices mínimos do edital, por sexo. Você sabe se já atinge cada um.'],
    ['doc', 'Perde as mudanças do edital?', 'Edital oficial, datas e retificações em um toque, dentro do app.'],
  ];
  const stackItems = [
    ['Questões inéditas comentadas, no formato da prova (5 alternativas)', 17, false],
    ['Simulado de 60 questões com a divisão do edital', 14, false],
    ['Atualização semanal: +100 questões inéditas novas toda semana até a prova', 19, false],
    ['Missão do dia + desempenho por disciplina', 12, false],
    ['Conteúdo programático do edital organizado por matéria', 9, false],
    ['Treino do TAF com os índices mínimos do edital', 9, true],
    ['Edital, datas e retificações sempre à mão no app', 7, true],
  ];
  const stackTotal = stackItems.reduce((s, x) => s + x[1], 0);
  const faq = [
    ['Como funciona o teste grátis?', 'Você cria sua conta com nome, e-mail, WhatsApp e senha e usa por 24 horas, sem cartão: diagnóstico, 15 questões comentadas, um simulado básico, o primeiro resumo de cada matéria e o tutor com limite. Se comprar depois, o progresso continua na mesma conta.'],
    ['Serve para quem está começando do zero?', 'Sim. O app mostra o conteúdo de cada disciplina conforme o edital e a missão do dia guia o que fazer. O acerto por disciplina mostra onde você precisa reforçar.'],
    ['Preciso baixar algum aplicativo?', 'Não. O app abre direto no navegador do celular (Android ou iPhone), sem ocupar memória. Se quiser, você coloca o ícone na tela inicial e ele abre como um aplicativo. Também funciona no computador.'],
    ['Trabalho o dia todo. Consigo usar?', 'Sim. Tudo funciona no celular, em blocos curtos. Dá para resolver questões no intervalo, no ônibus ou à noite.'],
    ['Como recebo o acesso?', 'Logo após a confirmação do pagamento (no Pix, em segundos), você recebe o acesso no e-mail da compra: cria sua senha e já entra no app da PM-SP.'],
    ['É assinatura? Vou ser cobrado todo mês?', `Não. É pagamento único de R$ ${money(p)}: você paga uma vez e o acesso é vitalício. Não existe mensalidade nem renovação automática.`],
    ['As questões são da VUNESP?', 'Não. São questões inéditas, elaboradas para treino no formato da prova (5 alternativas), seguindo o conteúdo do edital. Assim você treina o que vai ser cobrado sem decorar gabarito de prova antiga. Toda semana entram +100 questões novas, até a prova.'],
    ['Como é a prova?', `60 questões objetivas (${PMSP_SUBJECTS.map((s) => `${s.n} de ${s.name}`).join(', ')}) e uma redação dissertativo-argumentativa, no mesmo dia, em 5 horas. É preciso fazer pelo menos 30 pontos na objetiva e 20 de 40 na redação.`],
    ['Já comprei a Operação Aprovação da Polícia Penal PE. Serve?', 'São produtos separados: cada concurso tem seu app, questões e simulados. Se você comprar a PM-SP com o mesmo e-mail, o novo acesso entra na mesma conta e você escolhe o concurso ao entrar.'],
    ['E se eu não gostar?', 'Você tem 30 dias de garantia. Use o app e, se não for para você, peça o reembolso nesse prazo e recebe 100% do valor de volta, sem precisar explicar.'],
    ['Vocês garantem a aprovação?', 'Ninguém pode garantir aprovação. O que a plataforma entrega é direção, método e uma rotina diária de estudo organizada para esta prova.'],
  ];
  const cd = `<div class="lp-cd" data-exam="${h(examIso)}T00:00:00-03:00" aria-label="Contagem regressiva para a prova">
      <div><b data-cd="d">${days}</b><span>dias</span></div><div><b data-cd="h">--</b><span>horas</span></div><div><b data-cd="m">--</b><span>min</span></div><div><b data-cd="s">--</b><span>seg</span></div></div>`;

  return `
<div class="lp-topbar">${ic('timer', 16)} ${inscOpen ? `Inscrições até <b>${br(c.insc_fim).slice(0, 5)}</b> · ` : ''}Prova em <b>${ed}/${em}</b> · faltam <b>${days} dias</b></div>
<header class="lp-hero">
  <div class="lp-wrap">
    <nav class="lp-nav">
      <a href="/pm-sp" class="lp-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="220" height="83"></a>
      <div class="lp-nav-r"><a href="#planos" class="lp-nav-cta">Ver oferta</a><a href="/entrar?c=pmsp" class="lp-login">Entrar</a></div>
    </nav>
    <div class="lp-vsl">
      <div class="lp-vsl-text">
        <span class="lp-seal">PM-SP · SOLDADO PM DE 2ª CLASSE · 2.000 VAGAS · VUNESP</span>
        <h1>Faltam <em>${days} dias</em>. Treine todo dia, pelo celular, para a prova de Soldado da PM-SP.</h1>
        <ul class="lp-hero-bullets">
          <li>${ic('target', 18)}Questões inéditas no formato da prova, com comentário</li>
          <li>${ic('timer', 18)}<span>Simulado de 60 questões + <b>100 questões novas toda semana</b></span></li>
          <li>${ic('run', 18)}TAF com os índices mínimos do edital</li>
        </ul>
      </div>
      <div class="lp-vsl-video">
        ${videoBlock(videoUrl)}
        ${videoUrl ? '' : '<p class="lp-tiny lp-video-note">2 min 51 s · imagens reais do app</p>'}
      </div>
      <div class="lp-vsl-cta">
        ${trialCta('lp-btn-xl')}
        <p class="lp-micro" style="justify-content:center"><a ${/^https:\/\//.test(checkout || '') ? `href="${h(checkout)}" data-checkout` : 'href="#planos"'} style="color:inherit;text-decoration:underline">Já quero o acesso completo por R$ ${money(p).replace(',00', '')}</a></p>
        <p class="lp-micro">${ic('shield', 16)}<span><s class="lp-anchor">R$ ${stackTotal}</s> <b class="lp-anchor-now">12x de R$ 3,80</b> ou R$ ${money(p)} à vista · acesso vitalício · garantia de 30 dias</span></p>
      </div>
    </div>
  </div>
</header>

<section class="lp-dark lp-dark2 lp-tight">
  <div class="lp-wrap">
    <span class="lp-kicker">O QUE ESTÁ EM JOGO</span>
    <h2 class="lp-center">Uma aprovação muda a sua vida <em>e a da sua família</em></h2>
    <div class="lp-wins">${wins.map(([i, t, d]) => `<div class="lp-win">${ic(i, 26)}<strong>${h(t)}</strong><span>${h(d)}</span></div>`).join('')}</div>
    <p class="lp-center lp-sub">Para seguir no concurso é preciso pelo menos <b>30 de 60</b> na objetiva, e só os <b>12.000 melhores</b> avançam. <b>A vaga fica com quem treina certo, todos os dias, até a prova.</b></p>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap">
    <span class="lp-kicker dark">FEITO PARA A SUA REALIDADE</span>
    <h2 class="lp-center">O que trava a sua aprovação, <span class="lp-mark">resolvido</span></h2>
    <div class="lp-fixes">${fixes.map(([i, t, d]) => `<div class="lp-fix"><span class="lp-fix-ic">${ic(i, 22)}</span><div><h3>${h(t)}</h3><p>${h(d)}</p></div></div>`).join('')}</div>
    <div class="lp-center lp-mt">${cta('Quero treinar para a PM-SP')}</div>
  </div>
</section>

<section class="lp-light lp-light2">
  <div class="lp-wrap">
    <span class="lp-kicker dark">VEJA POR DENTRO</span>
    <h2 class="lp-center">Telas reais do app que você vai usar</h2>
    <div class="lp-shots">
      ${[['home', 'Missão do dia e contagem até a prova'], ['questao', 'Questões inéditas com comentário'], ['taf', 'TAF com os índices do edital'], ['edital', 'Edital, datas e retificações']].map(([f, t]) => `<figure class="lp-shot"><img src="/static/shots/pmsp-${f}.jpg" alt="${h(t)}" width="390" height="780" loading="lazy"><figcaption>${h(t)}</figcaption></figure>`).join('')}
    </div>
    <p class="lp-swipe">Arraste para o lado ${ic('arrow', 16)}</p>
  </div>
</section>

<section class="lp-dark lp-dark2 lp-tight">
  <div class="lp-wrap">
    <span class="lp-kicker">FEITO SÓ PARA A PM-SP</span>
    <h2 class="lp-center">Nada genérico. <em>Tudo pensado para esta prova.</em></h2>
    <div class="lp-fit">
      <div><b>5</b><span>disciplinas do edital, com o peso de cada uma</span></div>
      <div><b>60</b><span>questões no simulado, no formato da prova, e <strong style="color:#fff">+100 questões novas toda semana</strong>, elaboradas a partir do edital e do padrão da VUNESP</span></div>
      <div><b>40</b><span>pontos de redação: o app mostra os critérios da banca</span></div>
      <div><b>TAF</b><span>barra, abdominal, 50 m e 2.400 m com os índices mínimos</span></div>
    </div>
    <ol class="lp-flow" aria-label="Como funciona">
      <li><b>1</b><span>Veja o <strong>conteúdo do edital</strong></span></li>
      <li><b>2</b><span>Cumpra a <strong>missão do dia</strong></span></li>
      <li><b>3</b><span>Teste-se no <strong>simulado</strong> até ${examBr}</span></li>
    </ol>
    <div class="lp-center lp-mt">${cta('Ver o que está incluído')}</div>
  </div>
</section>

<section class="lp-light lp-light2" id="planos">
  <div class="lp-wrap">
    <span class="lp-kicker dark">SEU ACESSO</span>
    <h2 class="lp-center">R$ ${stackTotal} em ferramentas de aprovação por <span class="lp-mark">R$ ${money(p)}, uma vez só</span></h2>
    <div class="lp-offer lp-offer-one">
      <div class="lp-plan best lp-plan-one">
        <span class="lp-best">${ic('lock', 16)} PAGAMENTO ÚNICO</span>
        <h3>Operação Aprovação PM-SP</h3>
        <p class="lp-once">Preparação para Soldado PM de 2ª Classe</p>
        <p class="lp-vs-title">Tudo o que você recebe:</p>
        <ul class="lp-vs">
          ${stackItems.map(([t, val, bonus], i) => `<li class="${bonus ? 'bonus' : ''}">${bonus ? `<span class="lp-vs-ic">🎁</span><span class="lp-vs-t"><b>BÔNUS ${stackItems.slice(0, i + 1).filter((x) => x[2]).length}:</b> ${h(t)}</span>` : `<span class="lp-vs-ic">${ic('check', 18)}</span><span class="lp-vs-t">${h(t)}</span>`}<span class="lp-vs-v">R$ ${val}</span></li>`).join('')}
        </ul>
        <ul class="lp-stack">
          <li>${ic('star', 18)}<span><b>Acesso vitalício</b>: estude até a prova de ${examBr} e depois dela</span></li>
          <li>${ic('shield', 18)}<span><b>Garantia de 30 dias</b>: 100% do valor de volta, sem precisar explicar</span></li>
        </ul>
        <div class="lp-vs-total"><span>Valor total</span><s>R$ ${stackTotal}</s></div>
        <p class="lp-inst">hoje, tudo isso por apenas</p>
        <p class="lp-price"><small>12x de R$</small>3,80</p>
        <p class="lp-once">ou <b>R$ ${money(p)} à vista</b> · pagamento único · Pix ou cartão</p>
        <p class="lp-perday">Menos de <b>${salaryPct}% do primeiro salário</b> de R$ ${money(SALARY)}${perDay && perDay < 5 ? `<br>ou <b>R$ ${money(perDay)} por dia</b> até a prova` : ''}</p>
        ${buy(`Quero garantir meu acesso por R$ ${money(p)}`)}
        <p class="lp-once"><a href="/pm-sp/teste" data-trial style="color:inherit;text-decoration:underline">Prefiro testar grátis por 24h antes</a></p>
        <p class="lp-guar-mini">${ic('shield', 16)} <b>Risco zero:</b> 30 dias de garantia. Não gostou, devolvemos 100%.</p>
        <p class="lp-paysafe">${ic('lock', 14)} Sem mensalidade · sem renovação automática · acesso na hora</p>
      </div>
    </div>
    <div class="lp-guar">
      <div class="lp-seal-big"><b>30</b><span>DIAS DE<br>GARANTIA</span></div>
      <p><strong>Garantia de 30 dias, risco zero.</strong> Resolva as questões, faça o simulado e treine o TAF. Se não sentir que está estudando com mais direção, peça o reembolso em até 30 dias e receba 100% do valor de volta, sem precisar explicar.</p>
    </div>
    <div class="lp-trust">
      <div>${ic('shield', 26)}<span><strong>Compra segura</strong>checkout Greenn</span></div>
      <div>${ic('card', 26)}<span><strong>Pix ou cartão</strong>pagamento único</span></div>
      <div>${ic('bolt', 26)}<span><strong>Acesso imediato</strong>logo após o pagamento</span></div>
      <div>${ic('lock', 26)}<span><strong>Garantia de 30 dias</strong>100% de volta</span></div>
    </div>
  </div>
</section>

<section class="lp-light" id="duvidas">
  <div class="lp-wrap lp-narrow">
    <h2 class="lp-center">Dúvidas rápidas</h2>
    ${faq.map(([q, a]) => `<details class="lp-faq"><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('')}
    ${wa ? `<p class="lp-center lp-ask">Ficou alguma dúvida? <a href="${wa}" target="_blank" rel="noopener" data-wa>Fale com o Rian no WhatsApp</a><br><span class="lp-tiny">Atendimento humano, sem robô</span></p>` : ''}
  </div>
</section>

<section class="lp-final">
  <div class="lp-wrap lp-center">
    <h2>Daqui a ${days} dias, a prova acontece <em>com ou sem você preparado.</em></h2>
    <p>O tempo vai passar de qualquer jeito. A diferença é começar hoje, com método.</p>
    ${cd}
    ${trialCta('lp-btn-xl')}
    <p class="lp-small light"><a href="#planos" style="color:inherit;text-decoration:underline">Quero o acesso completo por R$ ${money(p)}</a></p>
    <p class="lp-small light">Pagamento único · sem mensalidade · acesso imediato · garantia de 30 dias</p>
    <p class="lp-motto"><img src="/static/logo.png" alt="Operação Aprovação" width="300" height="113" loading="lazy"><br>Sua missão é estudar. Sua meta é conquistar a vaga.</p>
  </div>
</section>

${wa ? `<a class="lp-wa" href="${wa}" target="_blank" rel="noopener" data-wa aria-label="Tirar dúvida com o Rian no WhatsApp"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg></a>` : ''}
<footer class="lp-footer"><div class="lp-wrap">
  <span>OPERAÇÃO APROVAÇÃO · Preparação para o concurso de Soldado PM de 2ª Classe da PM-SP. Não temos vínculo com a Polícia Militar do Estado de São Paulo, com a VUNESP nem com o governo do estado. A aprovação depende do desempenho de cada candidato.</span>
  <nav><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a> · <a href="/entrar?c=pmsp">Entrar</a></nav>
</div></footer>
<script>
(function(){
  var el=document.querySelectorAll('.lp-cd');
  if(el.length){var t=Date.parse(el[0].getAttribute('data-exam'));var p=function(n){return n<10?'0'+n:''+n};
    var tick=function(){var s=Math.floor(Math.max(0,t-Date.now())/1000);var v={d:Math.floor(s/86400),h:p(Math.floor(s%86400/3600)),m:p(Math.floor(s%3600/60)),s:p(s%60)};
      el.forEach(function(c){c.querySelectorAll('[data-cd]').forEach(function(b){b.textContent=v[b.getAttribute('data-cd')]})})};
    tick();setInterval(tick,1000);}
  var q=new URLSearchParams(location.search),keep=new URLSearchParams();
  q.forEach(function(val,k){if(/^(utm_|src$|sck$|fbclid$|gclid$)/.test(k))keep.set(k,val)});
  if(Array.from(keep.keys()).length){document.querySelectorAll('[data-trial]').forEach(function(a){a.href='/pm-sp/teste?'+keep.toString()})}
  if(${utmifyId ? 'true' : 'false'})return;
  if(Array.from(keep.keys()).length){document.querySelectorAll('[data-checkout]').forEach(function(a){var u=new URL(a.href);keep.forEach(function(val,k){u.searchParams.set(k,val)});a.href=u.toString()})}
})();
</script>
${utmifyId ? `<script src="https://cdn.utmify.com.br/scripts/utms/latest.js" data-utmify-prevent-xcod-sck data-utmify-prevent-subids async defer></script>` : ''}
${pixelId ? `<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${pixelId}');fbq('track','PageView');
(function(){
  var seen=false,of=document.getElementById('planos');
  if(of&&'IntersectionObserver' in window){new IntersectionObserver(function(e){if(e[0].isIntersecting&&!seen){seen=true;fbq('track','ViewContent',{content_name:'Oferta Operação Aprovação PM-SP',currency:'BRL',value:${p}})}},{threshold:.3}).observe(of)}
  document.querySelectorAll('[data-wa]').forEach(function(a){a.addEventListener('click',function(){fbq('track','Contact')})});
  document.querySelectorAll('[data-checkout]').forEach(function(a){a.addEventListener('click',function(){fbq('track','InitiateCheckout',{content_name:'PM-SP acesso vitalício',content_ids:['pmsp_vitalicio'],currency:'BRL',value:${p}})})});
})();
</script><noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1"></noscript>` : ''}`;
}

module.exports = { landingPmsp };
