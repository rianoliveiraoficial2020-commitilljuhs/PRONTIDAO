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

function cta(label, href = '/teste-gratis', cls = '') {
  return `<a class="lp-btn ${cls}" href="${href}">${ic('rocket', 22)}<span>${h(label)}</span>${ic('arrow', 20)}</a>`;
}

function landingPage({ csrf, loggedIn, daysToExam }) {
  const m = plans.mensal;
  const v = plans.vitalicio;
  const examIso = config.examDate;
  const [ey, em, ed] = examIso.split('-');
  const examBr = `${ed}/${em}/${ey}`;
  const perDay = daysToExam > 0 ? v.price / daysToExam : null;
  const form = (p, label, cls) => `<form method="post" action="/checkout">${csrfField(csrf)}<input type="hidden" name="plan" value="${p.id}"><button class="lp-btn block ${cls}" type="submit">${ic('lock', 20)}<span>${h(label)}</span></button></form>`;
  const faq = [
    ['Serve para quem está começando do zero?', 'Sim. O diagnóstico inicial mede seu nível em cada disciplina e o plano começa pela base. Quem já estuda há mais tempo usa o mesmo diagnóstico para focar só no que ainda erra.'],
    ['Como recebo meu acesso?', 'Assim que o pagamento é confirmado, o acesso é liberado para o e-mail usado na compra. Você cria sua senha e já pode entrar. No Pix, a confirmação costuma levar poucos segundos.'],
    ['Funciona no celular? Preciso instalar algo?', 'Funciona no navegador do celular, tablet ou computador. Não precisa instalar nada, mas você pode adicionar o app à tela inicial do celular, como um aplicativo.'],
    ['Preciso pagar para testar?', 'Não. Você responde 10 questões de graça, sem cadastro e sem cartão, e vê seu resultado na hora.'],
    ['Qual a diferença entre os planos?', `O plano de 30 dias libera tudo por um mês, sem renovação automática. O vitalício libera tudo sem prazo de expiração: você usa até a prova de ${examBr} e nos próximos concursos.`],
    ['O conteúdo cobre o edital?', 'O estudo é organizado pelas disciplinas da prova (conhecimentos gerais e específicos), com resumos, questões e flashcards. Conteúdo novo entra na plataforma ao longo da preparação. Confira sempre o edital oficial.'],
    ['As questões têm comentário?', 'Sim. Cada questão traz o comentário do gabarito, e a IA pode explicar por que a alternativa que você marcou estava errada.'],
    ['E se eu não gostar?', 'Você tem 7 dias de garantia. Se não for para você, peça o reembolso dentro desse prazo e recebe 100% do valor de volta.'],
    ['A plataforma garante minha aprovação?', 'Não. Ninguém pode garantir aprovação: ela depende do seu desempenho e das condições do concurso. O que a plataforma garante é direção, método e acompanhamento para você estudar melhor.'],
  ];
  const bonus = [
    ['book', '32 resumos das 11 disciplinas', 'Direto ao ponto, com os trechos que mais caem destacados. Leia em 5 a 10 minutos e vá direto para as questões do assunto.'],
    ['cards', 'Flashcards de lei seca', 'CF, Código Penal, CPP e LEP com revisão espaçada: o app traz de volta cada cartão no dia certo para você não esquecer.'],
    ['pen', 'Treino de redação com nota', 'Tema novo toda semana e correção por IA com nota estimada e o que melhorar. A redação vale 10 pontos.'],
    ['run', 'Plano para o TAF', 'Registre seus treinos, defina metas por exercício e acompanhe a evolução física junto com a teórica.'],
    ['star', 'Patentes, XP e medalhas', 'De Recruta a Comandante: cada questão, resumo e simulado vale XP. Constância vira jogo, e jogo vira hábito.'],
  ];
  const feats = [
    ['target', 'Diagnóstico de nível', 'Descubra em minutos onde você está forte e onde está perdendo pontos.'],
    ['calendar', 'Plano até o dia da prova', `Montado para a sua rotina, em fases, até ${examBr}.`],
    ['book', 'Questões comentadas', 'No formato da prova, com 5 alternativas e explicação em cada gabarito.'],
    ['timer', 'Simulados com cronômetro', 'Treine o tempo de prova e veja seu desempenho por disciplina.'],
    ['notebook', 'Caderno de erros automático', 'Errou? A questão volta para você até acertar.'],
    ['robot', 'Tutor com IA', 'Explica seus erros e tira dúvidas da matéria a qualquer hora.'],
    ['chart', 'Painel de desempenho', 'Acerto por disciplina e evolução semana a semana.'],
    ['calendar', 'Missão do dia', 'Você abre o app e já sabe o que fazer. Sem perder tempo decidindo.'],
  ];
  const cmp = [
    ['Saber o que estudar hoje', false, true],
    ['Descobrir seus pontos fracos', false, true],
    ['Revisão no momento certo', false, true],
    ['Refazer automaticamente o que errou', false, true],
    ['Medir sua evolução por disciplina', false, true],
    ['Tirar dúvidas na hora', false, true],
  ];
  const cd = `<div class="lp-cd" data-exam="${h(examIso)}T08:00:00-03:00" aria-label="Contagem regressiva para a prova">
      <div><b data-cd="d">${daysToExam}</b><span>dias</span></div><div><b data-cd="h">--</b><span>horas</span></div><div><b data-cd="m">--</b><span>min</span></div><div><b data-cd="s">--</b><span>seg</span></div>
    </div>`;
  return `
<div class="lp-topbar">${ic('timer', 16)} Prova em <b>${examBr}</b> · faltam <b>${daysToExam} dias</b> · <a href="/teste-gratis">faça o teste grátis</a></div>
<header class="lp-hero">
  <div class="lp-wrap">
    <nav class="lp-nav">
      <a href="/" class="lp-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="220" height="83"></a>
      <div class="lp-links"><a href="#metodo">Método</a><a href="#bonus">Bônus</a><a href="#planos">Planos</a><a href="#duvidas">Dúvidas</a></div>
      <div class="lp-nav-r"><a href="/entrar" class="lp-login">Entrar</a></div>
    </nav>
    <div class="lp-hero-grid">
      <div>
        <span class="lp-seal">POLÍCIA PENAL PE · 700 VAGAS · R$ 5.667,92</span>
        <h1>Faltam <em>${daysToExam} dias</em>. Cada um deles precisa contar.</h1>
        <p class="lp-lead">O Operação Aprovação diz <strong>o que estudar hoje</strong>, mostra <strong>onde você está errando</strong> e mantém você no ritmo até o dia da prova.</p>
        ${cd}
        <div class="lp-hero-ctas">
          ${cta('Quero fazer o teste grátis', '/teste-gratis', 'lp-btn-xl')}
          <a class="lp-ghost" href="#planos">Ver planos a partir de R$ ${money(m.price)}</a>
        </div>
        <p class="lp-gift">${ic('gift', 20)}<span><strong>10 questões grátis, resultado na hora.</strong> Sem cadastro e sem cartão.</span></p>
      </div>
      <div class="lp-preview" aria-hidden="true">
        <div class="lp-phone">
          <div class="lp-phone-top"><span>Olá, futuro policial penal</span><b>${daysToExam} dias até a prova</b></div>
          <div class="lp-ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="32" fill="none" stroke="#E6EAF2" stroke-width="9"/><circle cx="40" cy="40" r="32" fill="none" stroke="#1E8E5A" stroke-width="9" stroke-linecap="round" stroke-dasharray="100 201" transform="rotate(-90 40 40)" class="lp-ring-anim"/></svg><span>2/4</span></div>
          <p class="lp-ph-title">Missão de hoje</p>
          <div class="lp-ph-item done">${ic('check', 16)} 20 questões de Execução Penal</div>
          <div class="lp-ph-item done">${ic('check', 16)} Resumo: faltas graves e RDD</div>
          <div class="lp-ph-item">Refazer erros de Constitucional</div>
          <div class="lp-ph-item">Simulado rápido de Direito Penal</div>
        </div>
        <div class="lp-float">${ic('star', 22)}<span><b>+10 XP</b> por acerto. Sua patente sobe junto com sua nota.</span></div>
      </div>
    </div>
  </div>
</header>

<section class="lp-facts" aria-label="Dados do concurso">
  <div class="lp-wrap lp-facts-row">
    <div><strong>700</strong><span>vagas</span></div>
    <div><strong>R$ 5.667,92</strong><span>remuneração inicial</span></div>
    <div><strong>${examBr}</strong><span>data da prova</span></div>
    <div><strong>Cebraspe</strong><span>banca organizadora</span></div>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap">
    <span class="lp-kicker dark">A CONTA QUE POUCOS FAZEM</span>
    <h2 class="lp-center">Uma vaga vale mais de <em class="lp-mark">R$ 73 mil</em> no primeiro ano</h2>
    <p class="lp-center lp-sub dark">R$ 5.667,92 por mês, mais o 13º, com a estabilidade de um cargo público. Do outro lado, milhares de candidatos disputando as mesmas 700 vagas. <strong>Quem passa não é quem estuda mais horas. É quem estuda as coisas certas, do jeito certo, até o fim.</strong></p>
  </div>
</section>

<section class="lp-light lp-light2">
  <div class="lp-wrap lp-two">
    <div>
      <h2>Você se reconhece em alguma destas situações?</h2>
      <ul class="lp-pains">
        <li>${ic('x', 18)}Estuda todo dia, mas não sabe se está evoluindo.</li>
        <li>${ic('x', 18)}Abre o material e perde meia hora decidindo por onde começar.</li>
        <li>${ic('x', 18)}Resolve questões e continua errando as mesmas coisas.</li>
        <li>${ic('x', 18)}Lê a lei seca e uma semana depois já esqueceu.</li>
        <li>${ic('x', 18)}Começa a semana motivado e para na quarta-feira.</li>
      </ul>
    </div>
    <div class="lp-verdict">
      <p>Se marcou pelo menos uma, o problema <strong>não é falta de esforço</strong>.</p>
      <p class="lp-punch">É falta de <strong>direção</strong>.</p>
      <p>E direção é exatamente o que a maioria dos candidatos não tem: um plano que diga o que fazer hoje, uma forma de medir os erros e alguém cobrando constância.</p>
      ${cta('Descobrir meu nível agora')}
    </div>
  </div>
</section>

<section class="lp-dark" id="metodo">
  <div class="lp-wrap">
    <span class="lp-kicker">O MÉTODO</span>
    <h2 class="lp-center">Método Direção Certa: <em>4 passos</em> até a prova</h2>
    <ol class="lp-steps">
      <li><b>01</b><h3>Diagnóstico</h3><p>Você responde questões de todas as disciplinas e descobre exatamente onde está perdendo pontos.</p></li>
      <li><b>02</b><h3>Plano sob medida</h3><p>O app monta seu plano até ${examBr}, pela sua rotina, com prioridade para o que mais pesa e mais derruba você.</p></li>
      <li><b>03</b><h3>Missão diária</h3><p>Todo dia você abre o app e encontra a missão pronta: resumo, questões, revisão e simulado.</p></li>
      <li><b>04</b><h3>Correção de rota</h3><p>Cada erro vira revisão. Cada semana, o painel mostra onde você evoluiu e onde precisa insistir.</p></li>
    </ol>
  </div>
</section>

<section class="lp-dark lp-dark2">
  <div class="lp-wrap">
    <span class="lp-kicker">O QUE VOCÊ RECEBE</span>
    <h2 class="lp-center">Tudo o que você precisa para estudar, <em>num só lugar</em></h2>
    <div class="lp-grid4">
      ${feats.map(([i, t, d]) => `<div class="lp-feat">${ic(i, 28)}<h3>${h(t)}</h3><p>${h(d)}</p></div>`).join('')}
    </div>
  </div>
</section>

<section class="lp-bonus" id="bonus">
  <div class="lp-wrap">
    <span class="lp-kicker">E MAIS</span>
    <h2 class="lp-center">5 bônus já incluídos no seu acesso</h2>
    <p class="lp-center lp-sub">Sem custo extra, nos dois planos. Tudo já está dentro da plataforma esperando por você.</p>
    <div class="lp-bonus-grid">
      ${bonus.map(([i, t, d], n) => `<div class="lp-bonus-card"><span class="lp-bonus-n">BÔNUS ${n + 1}</span>${ic(i, 30)}<h3>${h(t)}</h3><p>${h(d)}</p><span class="lp-bonus-tag">${ic('check', 14)} Incluído</span></div>`).join('')}
    </div>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap lp-narrow">
    <h2 class="lp-center">Estudar por conta própria x estudar com direção</h2>
    <div class="lp-cmp">
      <div class="lp-cmp-head"><span></span><span>Por conta própria</span><span>Operação Aprovação</span></div>
      ${cmp.map(([t]) => `<div class="lp-cmp-row"><span>${h(t)}</span><span class="no">${ic('x', 18)}</span><span class="yes">${ic('check', 18)}</span></div>`).join('')}
    </div>
  </div>
</section>

<section class="lp-gold-band">
  <div class="lp-wrap lp-test">
    <div>
      <h2>Ainda em dúvida? Teste antes.</h2>
      <p>Responda 10 questões no formato da prova e veja seu resultado por disciplina. Leva menos de 10 minutos.</p>
    </div>
    ${cta('Começar teste grátis')}
  </div>
</section>

<section class="lp-dark" id="planos">
  <div class="lp-wrap">
    <span class="lp-kicker">ESCOLHA SEU ACESSO</span>
    <h2 class="lp-center">Comece hoje. <em>Pagamento único, sem mensalidade.</em></h2>
    ${perDay && perDay < 5 ? `<p class="lp-center lp-anchor">No vitalício, dá <b>R$ ${money(perDay)} por dia</b> até a prova. Menos que um café.</p>` : ''}
    <div class="lp-plans">
      <div class="lp-plan">
        <h3>Acesso por 30 dias</h3>
        <p class="lp-price"><small>R$</small>${money(m.price)}</p><p class="lp-once">Pagamento único · sem renovação automática</p>
        <ul>
          <li>${ic('check', 18)}Plataforma completa por 30 dias</li><li>${ic('check', 18)}Diagnóstico e plano até a prova</li><li>${ic('check', 18)}Questões, simulados e caderno de erros</li><li>${ic('check', 18)}Os 5 bônus incluídos</li></ul>
        ${form(m, 'Quero 30 dias', 'lp-btn-outline')}
        <p class="lp-plan-note">Para conhecer a plataforma e começar a organizar a preparação.</p>
      </div>
      <div class="lp-plan best">
        <span class="lp-best">${ic('star', 16)} MELHOR CUSTO-BENEFÍCIO</span>
        <h3>Acesso vitalício</h3>
        <p class="lp-price"><small>R$</small>${money(v.price)}</p><p class="lp-once">à vista ou em até 12x no cartão</p>
        <ul>
          <li>${ic('check', 18)}<b>Tudo do plano de 30 dias</b></li><li>${ic('check', 18)}Acesso sem prazo de expiração</li><li>${ic('check', 18)}Até a prova de ${examBr} e nos próximos concursos</li><li>${ic('check', 18)}Todas as atualizações e conteúdos novos</li><li>${ic('check', 18)}Os 5 bônus incluídos</li></ul>
        ${form(v, 'Quero o acesso vitalício', '')}
        <p class="lp-plan-note">Por pouco mais de 3 meses do plano de 30 dias, você nunca mais paga.</p>
      </div>
    </div>
    <div class="lp-trust">
      <div>${ic('shield', 26)}<span><strong>Compra segura</strong>checkout protegido</span></div>
      <div>${ic('card', 26)}<span><strong>Pix ou cartão</strong>no Pix, acesso em segundos</span></div>
      <div>${ic('bolt', 26)}<span><strong>Acesso imediato</strong>após a confirmação</span></div>
      <div>${ic('lock', 26)}<span><strong>Garantia de 7 dias</strong>100% do valor de volta</span></div>
    </div>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap lp-guarantee">
    <div class="lp-seal-big"><b>7</b><span>DIAS DE<br>GARANTIA</span></div>
    <div>
      <h2>Risco zero para você</h2>
      <p>Entre, faça o diagnóstico, use o plano, resolva questões e leia os resumos. Se em até 7 dias achar que não é para você, peça o reembolso e receba <strong>100% do valor de volta</strong>, sem precisar explicar o motivo.</p>
      <p class="lp-small">O risco é todo nosso. A decisão de começar é sua.</p>
    </div>
  </div>
</section>

<section class="lp-light lp-light2" id="duvidas">
  <div class="lp-wrap lp-narrow">
    <h2 class="lp-center">Perguntas frequentes</h2>
    ${faq.map(([q, a]) => `<details class="lp-faq"><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('')}
  </div>
</section>

<section class="lp-final">
  <div class="lp-wrap lp-center">
    <h2>Daqui a ${daysToExam} dias, você vai estar em um de dois lugares.</h2>
    <div class="lp-paths">
      <div class="lp-path bad"><b>Sem direção</b><p>Saindo da prova com a sensação de que estudou muito, mas estudou as coisas erradas.</p></div>
      <div class="lp-path good"><b>Com direção</b><p>Saindo da prova sabendo que fez tudo o que estava ao seu alcance, dia após dia.</p></div>
    </div>
    <p>O tempo vai passar de qualquer jeito. <strong>A diferença é o que você faz com ele a partir de hoje.</strong></p>
    ${cd}
    ${cta('Começar agora pelo teste grátis', '/teste-gratis', 'lp-btn-xl')}
    <p class="lp-small light"><a href="#planos">Ou escolha seu plano</a> · Garantia de 7 dias</p>
    <p class="lp-motto"><img src="/static/logo.png" alt="Operação Aprovação" width="300" height="113" loading="lazy"><br>Sua missão é estudar. Sua meta é conquistar a vaga.</p>
  </div>
</section>

<div class="lp-sticky"><a href="/teste-gratis">${ic('rocket', 20)} Teste grátis</a><a href="#planos" class="ghost">Planos</a></div>

<footer class="lp-footer"><div class="lp-wrap">
  <span>OPERAÇÃO APROVAÇÃO · Preparação para a ${h(config.examName)}. Não temos vínculo com a banca organizadora nem com o governo do estado. A aprovação depende do desempenho de cada candidato.</span>
  <nav><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a> · <a href="/entrar">Entrar</a></nav>
</div></footer>
<script>
(function(){var el=document.querySelectorAll('.lp-cd');if(!el.length)return;var t=Date.parse(el[0].getAttribute('data-exam'));
function p(n){return n<10?'0'+n:''+n}
function tick(){var d=Math.max(0,t-Date.now()),s=Math.floor(d/1000);var v={d:Math.floor(s/86400),h:p(Math.floor(s%86400/3600)),m:p(Math.floor(s%3600/60)),s:p(s%60)};
el.forEach(function(c){c.querySelectorAll('[data-cd]').forEach(function(b){b.textContent=v[b.getAttribute('data-cd')]})})}
tick();setInterval(tick,1000)})();
</script>`;
}

module.exports = { landingPage };
