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
  const form = (p, label, cls) => `<form method="post" action="/checkout">${csrfField(csrf)}<input type="hidden" name="plan" value="${p.id}"><button class="lp-btn block ${cls}" type="submit">${ic('lock', 20)}<span>${h(label)}</span></button></form>`;
  const faq = [
    ['Preciso ter experiência com concursos?', 'Não. A plataforma pode ser usada por quem está começando e por quem já estuda há algum tempo. O diagnóstico inicial ajusta o plano ao seu nível.'],
    ['Funciona no celular? Preciso instalar algo?', 'Funciona no navegador do celular, tablet ou computador, com internet. Não precisa instalar nada, mas você pode adicionar o app à tela inicial do celular.'],
    ['Preciso pagar para testar?', 'Não. Você responde às primeiras 10 questões de graça, sem cadastro e sem cartão.'],
    ['Qual a diferença entre os planos?', 'O plano de 30 dias dá acesso por um mês, sem renovação automática. O vitalício dá acesso sem prazo de expiração, conforme os termos de uso da plataforma.'],
    ['Como recebo meu acesso?', 'Assim que o pagamento é confirmado, o acesso é liberado para o e-mail usado na compra. Você cria sua senha e já pode entrar. No Pix, a confirmação costuma levar poucos segundos.'],
    ['As questões possuem comentários?', 'Sim. As questões do banco trazem comentário explicando o gabarito, e a IA pode explicar por que a sua alternativa estava errada.'],
    ['A plataforma garante minha aprovação?', 'Não. A aprovação depende de dedicação, desempenho individual e das condições do concurso. A plataforma oferece ferramentas para você se preparar melhor.'],
    ['Posso cancelar ou pedir reembolso?', 'Sim. Em compras pela internet, você pode desistir em até 7 dias após a compra, como prevê o Código de Defesa do Consumidor.'],
  ];
  const gerais = ['Língua Portuguesa', 'Ética no Serviço Público', 'Legislação Estadual', 'Noções de Informática'];
  const especificos = ['Direito Constitucional', 'Direito Administrativo', 'Direito Penal', 'Direito Processual Penal', 'Execução Penal', 'Legislação Especial', 'Direitos Humanos e Participação Social'];
  const pairs = [
    ['Estuda várias disciplinas, mas não sabe qual priorizar.', 'Plano até a prova que prioriza o que mais pesa e o que você mais erra.'],
    ['Resolve questões e repete os mesmos erros.', 'Caderno de erros automático e IA explicando onde você errou.'],
    ['Esquece o que já estudou.', 'Revisão espaçada com flashcards de lei seca.'],
    ['Não consegue manter uma rotina.', 'Missão do dia pronta, sem perder tempo decidindo o que fazer.'],
    ['Não sabe se está evoluindo.', 'Acerto por disciplina e evolução semana a semana.'],
  ];
  const feats = [
    ['calendar', 'Plano até a prova', 'Montado a partir do seu diagnóstico, em 3 fases, com as disciplinas do edital.'],
    ['book', 'Questões comentadas', 'Formato da prova, com 5 alternativas e comentário em cada gabarito.'],
    ['timer', 'Simulados com cronômetro', 'Treine o tempo de prova, com relatório e histórico de resultados.'],
    ['notebook', 'Caderno de erros', 'Toda questão errada entra no caderno para você refazer até acertar.'],
    ['cards', 'Flashcards de lei seca', 'Revisão espaçada de CF, CP, CPP e LEP para não esquecer.'],
    ['robot', 'IA que explica e tira dúvidas', 'Explicação dos seus erros e tutor para dúvidas, com limite diário.'],
    ['pen', 'Treino de redação', 'Tema da semana e correção com nota estimada.'],
    ['run', 'Preparação para o TAF', 'Registro de treinos e metas por exercício.'],
    ['chart', 'Seu desempenho', 'Acerto por disciplina e os assuntos que pedem mais atenção.'],
  ];
  return `
<header class="lp-hero">
  <div class="lp-wrap">
    <nav class="lp-nav">
      <a href="/" class="lp-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="220" height="83"></a>
      <div class="lp-links"><a href="#como-funciona">Como funciona</a><a href="#o-que-cai">O que cai</a><a href="#planos">Planos</a><a href="#duvidas">Dúvidas</a></div>
      <div class="lp-nav-r"><a href="/entrar" class="lp-login">Entrar</a></div>
    </nav>
    <div class="lp-hero-grid">
      <div>
        <span class="lp-seal">PREPARAÇÃO PARA A POLÍCIA PENAL DE PERNAMBUCO</span>
        <h1>Não basta estudar. Você precisa estudar na <em>direção certa</em>.</h1>
        <p class="lp-lead">Descubra suas dificuldades, receba um plano até a prova e acompanhe sua evolução em cada disciplina da <strong>Polícia Penal PE</strong>.</p>
        <div class="lp-hero-ctas">
          ${cta('Fazer meu teste gratuito', '/teste-gratis', 'lp-btn-xl')}
          <a class="lp-ghost" href="#planos">Ver planos a partir de R$ ${money(m.price)}</a>
        </div>
        <p class="lp-gift">${ic('gift', 20)}<span><strong>10 questões grátis.</strong> Sem cadastro e sem cartão.</span></p>
      </div>
      <div class="lp-preview" aria-hidden="true">
        <div class="lp-phone">
          <div class="lp-phone-top"><span>Olá, futuro policial penal</span><b>${daysToExam} dias até a prova</b></div>
          <div class="lp-ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="32" fill="none" stroke="#E6EAF2" stroke-width="9"/><circle cx="40" cy="40" r="32" fill="none" stroke="#1E8E5A" stroke-width="9" stroke-linecap="round" stroke-dasharray="100 201" transform="rotate(-90 40 40)" class="lp-ring-anim"/></svg><span>2/4</span></div>
          <p class="lp-ph-title">Missão de hoje</p>
          <div class="lp-ph-item done">${ic('check', 16)} 20 questões de Execução Penal</div>
          <div class="lp-ph-item done">${ic('check', 16)} Revisar cartões de lei seca</div>
          <div class="lp-ph-item">Refazer erros de Constitucional</div>
          <div class="lp-ph-item">Simulado rápido de Direito Penal</div>
        </div>
      </div>
    </div>
  </div>
</header>

<section class="lp-facts" aria-label="Dados do concurso">
  <div class="lp-wrap lp-facts-row">
    <div><strong>700</strong><span>vagas</span></div>
    <div><strong>R$ 5.667,92</strong><span>remuneração inicial</span></div>
    <div><strong>${daysToExam}</strong><span>dias até a prova</span></div>
    <div><strong>Cebraspe</strong><span>banca organizadora</span></div>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap">
    <h2 class="lp-center">Você está estudando para passar ou só <em class="lp-mark">acumulando horas?</em></h2>
    <p class="lp-center lp-sub dark">O problema nem sempre é falta de dedicação. <strong>Muitas vezes, é falta de direção.</strong></p>
    <div class="lp-ba">
      <div class="lp-before"><h3>Sem direção</h3><ul>${pairs.map(([a]) => `<li>${ic('x', 18)}${h(a)}</li>`).join('')}</ul></div>
      <div class="lp-after"><h3>Com o Operação Aprovação</h3><ul>${pairs.map(([, b]) => `<li>${ic('check', 18)}${h(b)}</li>`).join('')}</ul></div>
    </div>
  </div>
</section>

<section class="lp-dark" id="como-funciona">
  <div class="lp-wrap">
    <span class="lp-kicker">COMO FUNCIONA</span>
    <h2 class="lp-center">Sua preparação em <em>4 etapas</em></h2>
    <ol class="lp-steps">
      <li><b>01</b><h3>Descubra seu nível</h3><p>Responda ao diagnóstico e veja seu desempenho inicial em cada disciplina.</p></li>
      <li><b>02</b><h3>Receba seu plano</h3><p>Um plano até o dia da prova, com prioridade para o que precisa de atenção.</p></li>
      <li><b>03</b><h3>Cumpra a missão do dia</h3><p>Questões, revisões e simulados organizados para manter a constância.</p></li>
      <li><b>04</b><h3>Aprenda com seus erros</h3><p>Refaça o que errou, acompanhe os resultados e evolua semana a semana.</p></li>
    </ol>
  </div>
</section>

<section class="lp-dark lp-dark2">
  <div class="lp-wrap">
    <span class="lp-kicker">O QUE VOCÊ RECEBE</span>
    <h2 class="lp-center">Tudo o que você usa para estudar, <em>num só lugar</em></h2>
    <div class="lp-grid3">
      ${feats.map(([i, t, d]) => `<div class="lp-feat">${ic(i, 28)}<h3>${h(t)}</h3><p>${h(d)}</p></div>`).join('')}
    </div>
    <p class="lp-center lp-note">Todos os recursos estão incluídos nos dois planos.</p>
  </div>
</section>

<section class="lp-light" id="o-que-cai">
  <div class="lp-wrap">
    <span class="lp-kicker dark">O QUE CAI NA PROVA</span>
    <h2 class="lp-center">Estudo organizado pelas disciplinas do concurso</h2>
    <div class="lp-format">
      <div><strong>60</strong><span>questões objetivas</span></div>
      <div><strong>5</strong><span>alternativas por questão</span></div>
      <div><strong>10</strong><span>pontos na redação</span></div>
      <div><strong>21/03/2027</strong><span>data da prova</span></div>
    </div>
    <div class="lp-exam">
      <div><h3>Conhecimentos gerais</h3><ul>${gerais.map((x) => `<li>${h(x)}</li>`).join('')}</ul></div>
      <div><h3>Conhecimentos específicos</h3><ul>${especificos.map((x) => `<li>${h(x)}</li>`).join('')}</ul></div>
    </div>
    <p class="lp-center lp-small">Confira sempre o edital oficial publicado pela banca.</p>
  </div>
</section>

<section class="lp-gold-band">
  <div class="lp-wrap lp-test">
    <div>
      <h2>Antes de pagar, faça o teste</h2>
      <p>Responda 10 questões no formato da prova e veja seu resultado por disciplina. Sem cadastro e sem cartão.</p>
    </div>
    ${cta('Começar teste grátis')}
  </div>
</section>

<section class="lp-dark" id="planos">
  <div class="lp-wrap">
    <span class="lp-kicker">PLANOS</span>
    <h2 class="lp-center">Escolha seu acesso. <em>Pagamento único, sem mensalidade.</em></h2>
    <div class="lp-plans">
      <div class="lp-plan">
        <h3>Acesso por 30 dias</h3>
        <p class="lp-price"><small>R$</small>${money(m.price)}</p><p class="lp-once">Pagamento único · sem renovação automática</p>
        <ul>
          <li>${ic('check', 18)}Todos os recursos da plataforma</li><li>${ic('check', 18)}Diagnóstico e plano até a prova</li><li>${ic('check', 18)}Questões, simulados e flashcards</li><li>${ic('check', 18)}IA, redação e TAF</li></ul>
        ${form(m, loggedIn ? 'Liberar 30 dias' : 'Quero 30 dias', 'lp-btn-outline')}
        <p class="lp-plan-note">Bom para conhecer a plataforma e começar a organizar a preparação.</p>
      </div>
      <div class="lp-plan best">
        <span class="lp-best">${ic('star', 16)} MELHOR OPÇÃO</span>
        <h3>Acesso vitalício</h3>
        <p class="lp-price"><small>R$</small>${money(v.price)}</p><p class="lp-once">Pagamento único · à vista ou parcelado</p>
        <ul>
          <li>${ic('check', 18)}Tudo do plano de 30 dias</li><li>${ic('check', 18)}Acesso sem prazo de expiração</li><li>${ic('check', 18)}Use até a prova e nos próximos concursos</li><li>${ic('check', 18)}Atualizações futuras da plataforma</li></ul>
        ${form(v, 'Quero o acesso vitalício', '')}
        <p class="lp-plan-note">Vitalício se refere à disponibilidade da plataforma, conforme os termos de uso.</p>
      </div>
    </div>
    <div class="lp-trust">
      <div>${ic('shield', 26)}<span><strong>Pagamento seguro</strong>em checkout protegido</span></div>
      <div>${ic('card', 26)}<span><strong>Pix ou cartão</strong>conforme opções do checkout</span></div>
      <div>${ic('bolt', 26)}<span><strong>Acesso imediato</strong>após a confirmação</span></div>
      <div>${ic('lock', 26)}<span><strong>7 dias para desistir</strong>direito garantido pelo CDC</span></div>
    </div>
  </div>
</section>

<section class="lp-light" id="duvidas">
  <div class="lp-wrap lp-narrow">
    <h2 class="lp-center">Perguntas frequentes</h2>
    ${faq.map(([q, a]) => `<details class="lp-faq"><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('')}
  </div>
</section>

<section class="lp-final">
  <div class="lp-wrap lp-center">
    <h2>Sua aprovação começa <em>muito antes do dia da prova.</em></h2>
    <p>Começa quando você para de estudar sem direção. Faltam <strong>${daysToExam} dias</strong>: comece hoje pelo teste gratuito.</p>
    ${cta('Começar meu teste gratuito', '/teste-gratis', 'lp-btn-xl')}
    <p class="lp-motto"><img src="/static/logo.png" alt="Operação Aprovação" width="300" height="113" loading="lazy"><br>Sua missão é estudar. Sua meta é conquistar a vaga.</p>
  </div>
</section>

<div class="lp-sticky"><a href="/teste-gratis">${ic('rocket', 20)} Fazer teste grátis</a><a href="#planos" class="ghost">Ver planos</a></div>

<footer class="lp-footer"><div class="lp-wrap">
  <span>OPERAÇÃO APROVAÇÃO · Preparação para a ${h(config.examName)}. Não temos vínculo com a banca organizadora nem com o governo do estado.</span>
  <nav><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a> · <a href="/entrar">Entrar</a></nav>
</div></footer>`;
}

module.exports = { landingPage };
