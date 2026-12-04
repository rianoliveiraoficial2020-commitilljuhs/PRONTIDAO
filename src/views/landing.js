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
    ['O que é o Operação Aprovação?', 'É uma plataforma de apoio à preparação para a Polícia Penal de Pernambuco, com ferramentas para organizar os estudos, resolver questões e acompanhar seu desempenho.'],
    ['Preciso ter experiência com concursos?', 'Não. A plataforma pode ser usada por quem está começando e por quem já estuda há algum tempo. O diagnóstico inicial ajusta o plano ao seu nível.'],
    ['Posso acessar pelo celular?', 'Sim. Funciona no navegador do celular, tablet ou computador, com internet. Você também pode adicionar o app à tela inicial do celular.'],
    ['Preciso pagar para testar?', 'Não. Você responde às primeiras 10 questões de graça, sem cadastro e sem cartão.'],
    ['Qual a diferença entre os planos?', 'O plano de 30 dias dá acesso por um mês, sem renovação automática. O vitalício dá acesso sem prazo de expiração, conforme os termos de uso da plataforma.'],
    ['Como recebo meu acesso?', 'Você cria sua conta com e-mail e senha e escolhe o plano. Assim que o Mercado Pago confirma o pagamento, o acesso é liberado e você recebe a confirmação por e-mail.'],
    ['As questões possuem comentários?', 'Sim. As questões do banco trazem comentário explicando o gabarito, e a IA pode explicar por que a sua alternativa estava errada.'],
    ['A plataforma garante minha aprovação?', 'Não. A aprovação depende de dedicação, desempenho individual e das condições do concurso. A plataforma oferece ferramentas para você se preparar melhor.'],
    ['Preciso instalar algum aplicativo?', 'Não. O acesso é pelo navegador. Se quiser, é possível adicionar o app à tela inicial do celular.'],
    ['Posso cancelar ou pedir reembolso?', 'Sim. Em compras pela internet, você pode desistir em até 7 dias após a compra, como prevê o Código de Defesa do Consumidor.'],
  ];
  return `
<header class="lp-hero">
  <div class="lp-wrap">
    <nav class="lp-nav">
      <a href="/" class="lp-logo"><img src="/static/logo.png" alt="Operação Aprovação" width="220" height="83"></a>
      <div class="lp-nav-r"><span class="lp-secure">${ic('lock', 16)} Compra 100% segura</span><a href="/entrar" class="lp-login">Entrar</a></div>
    </nav>
    <div class="lp-hero-grid">
      <div>
        <span class="lp-seal">PREPARAÇÃO ESTRATÉGICA PARA A POLÍCIA PENAL DE PERNAMBUCO</span>
        <h1>Não basta estudar. Você precisa estudar na <em>direção certa</em>.</h1>
        <p class="lp-lead">Prepare-se com estratégia, descubra suas dificuldades e transforme seu tempo de estudo em evolução real rumo à aprovação na <strong>Polícia Penal PE</strong>.</p>
        <p class="lp-lead2">Com o Operação Aprovação, você organiza sua preparação, resolve questões, acompanha seu desempenho e identifica exatamente onde precisa melhorar.</p>
        ${cta('Quero fazer meu teste gratuito', '/teste-gratis', 'lp-btn-xl')}
        <p class="lp-gift">${ic('gift', 20)}<span><strong>Faça suas primeiras 10 questões grátis.</strong><br>Sem cadastrar cartão e sem contratar plano.</span></p>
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
        <div class="lp-float">${ic('check', 22)}<span>Preparação direcionada ao edital, com questões inéditas e acompanhamento do desempenho.</span></div>
      </div>
    </div>
    <div class="lp-pillars">
      <div>${ic('target', 30)}<span>Foco total<br>no edital</span></div>
      <div>${ic('chat', 30)}<span>Questões<br>comentadas</span></div>
      <div>${ic('chart', 30)}<span>Acompanhamento<br>do seu progresso</span></div>
      <div>${ic('robot', 30)}<span>IA que explica<br>seus erros</span></div>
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
  <div class="lp-wrap lp-two">
    <div>
      <h2>Você está estudando para passar ou apenas <em class="lp-mark">acumulando horas de estudo?</em></h2>
      <p>Você compra materiais, assiste a aulas, resolve questões e passa horas diante dos livros. Mas existe uma pergunta que poucos candidatos conseguem responder:</p>
      <p class="lp-q">Você realmente sabe quais são suas maiores dificuldades e o que precisa estudar amanhã?</p>
    </div>
    <div>
      <p class="lp-small">Talvez você se identifique com alguma destas situações:</p>
      <ul class="lp-pains">
        <li>${ic('x', 18)}Estuda várias disciplinas, mas não sabe qual priorizar.</li>
        <li>${ic('x', 18)}Resolve questões, mas continua cometendo os mesmos erros.</li>
        <li>${ic('x', 18)}Esquece conteúdos que já estudou.</li>
        <li>${ic('x', 18)}Não consegue organizar uma rotina consistente.</li>
        <li>${ic('x', 18)}Não sabe se está evoluindo ou só repetindo os mesmos estudos.</li>
        <li>${ic('x', 18)}Perde tempo procurando materiais e decidindo o que fazer.</li>
      </ul>
      <p class="lp-punch">O problema nem sempre é falta de dedicação. <strong>Muitas vezes, é falta de direção.</strong></p>
    </div>
  </div>
</section>

<section class="lp-dark">
  <div class="lp-wrap">
    <span class="lp-kicker">A SOLUÇÃO</span>
    <h2 class="lp-center">Conheça o Operação Aprovação</h2>
    <p class="lp-center lp-sub">Uma plataforma para estudar com mais organização, estratégia e consciência do seu desempenho. Em vez de decidir sozinho o que estudar todos os dias, você conta com ferramentas que direcionam sua preparação.</p>
    <div class="lp-grid3">
      <div class="lp-feat">${ic('target', 28)}<h3>Preparação direcionada</h3><p>Plano até o dia da prova, com as disciplinas do edital e prioridade para os seus pontos fracos.</p></div>
      <div class="lp-feat">${ic('book', 28)}<h3>Questões para praticar</h3><p>Questões no formato da prova, com 5 alternativas e comentário em cada gabarito.</p></div>
      <div class="lp-feat">${ic('robot', 28)}<h3>Inteligência artificial</h3><p>Explicações dos seus erros, tutor para dúvidas e correção de redação, com limite de uso diário.</p></div>
      <div class="lp-feat">${ic('chart', 28)}<h3>Acompanhamento de desempenho</h3><p>Acerto por disciplina, evolução por semana e os assuntos que pedem mais atenção.</p></div>
      <div class="lp-feat">${ic('notebook', 28)}<h3>Caderno de erros</h3><p>Toda questão errada vai para o caderno automaticamente, para você refazer até acertar.</p></div>
      <div class="lp-feat">${ic('calendar', 28)}<h3>Missões de estudo</h3><p>Atividades do dia organizadas para você manter a constância sem perder tempo decidindo.</p></div>
    </div>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap">
    <h2 class="lp-center">Saia dos estudos sem direção para uma preparação com propósito</h2>
    <div class="lp-ba">
      <div class="lp-before"><h3>Antes · sem estratégia</h3><ul>
        <li>${ic('x', 18)}Não sabe o que estudar primeiro.</li><li>${ic('x', 18)}Estuda sem acompanhar os resultados.</li><li>${ic('x', 18)}Repete os mesmos erros.</li><li>${ic('x', 18)}Tem dificuldade para manter a organização.</li><li>${ic('x', 18)}Não identifica suas prioridades.</li></ul></div>
      <div class="lp-after"><h3>Depois · com o Operação Aprovação</h3><ul>
        <li>${ic('check', 18)}Tem uma direção para organizar os estudos.</li><li>${ic('check', 18)}Pratica e revisa os conteúdos.</li><li>${ic('check', 18)}Identifica o que precisa melhorar.</li><li>${ic('check', 18)}Acompanha sua evolução.</li><li>${ic('check', 18)}Mantém uma rotina mais organizada.</li></ul></div>
    </div>
    <p class="lp-center lp-honest">Não prometemos aprovação automática. Oferecemos ferramentas para você se preparar melhor.</p>
  </div>
</section>

<section class="lp-dark">
  <div class="lp-wrap">
    <h2 class="lp-center">Sua preparação em <em>4 etapas</em></h2>
    <ol class="lp-steps">
      <li><b>01</b><h3>Descubra seu nível</h3><p>Responda ao diagnóstico e conheça seu desempenho inicial em cada disciplina.</p></li>
      <li><b>02</b><h3>Organize sua preparação</h3><p>Receba um plano até a prova, com prioridade para o que precisa de atenção.</p></li>
      <li><b>03</b><h3>Cumpra suas missões</h3><p>Resolva questões, revise conteúdos e mantenha a rotina todos os dias.</p></li>
      <li><b>04</b><h3>Aprenda com seus erros</h3><p>Acompanhe os resultados, refaça o que errou e evolua semana a semana.</p></li>
    </ol>
    <div class="lp-center">${cta('Quero começar minha preparação')}</div>
  </div>
</section>

<section class="lp-gold-band">
  <div class="lp-wrap">
    <div class="lp-incl-head">${ic('gift', 30)}<h2>Tudo isso já incluso no seu acesso</h2></div>
    <div class="lp-incl">
      <div>${ic('timer', 28)}<strong>Simulados com cronômetro</strong><span>Formato da prova, relatório e histórico</span></div>
      <div>${ic('cards', 28)}<strong>Flashcards de lei seca</strong><span>Revisão espaçada de CF, CP, CPP e LEP</span></div>
      <div>${ic('pen', 28)}<strong>Treino de redação</strong><span>Tema da semana e correção com nota estimada</span></div>
      <div>${ic('run', 28)}<strong>Preparação para o TAF</strong><span>Registro de treinos e metas por exercício</span></div>
    </div>
  </div>
</section>

<section class="lp-dark" id="planos">
  <div class="lp-wrap">
    <h2 class="lp-center">Sua aprovação começa com uma decisão. <em>Escolha seu acesso.</em></h2>
    <div class="lp-plans">
      <div class="lp-plan">
        <h3>Acesso por 30 dias</h3>
        <p class="lp-price"><small>R$</small>${money(m.price)}</p><p class="lp-once">Pagamento único</p>
        <ul>
          <li>${ic('check', 18)}Acesso completo por 30 dias</li><li>${ic('check', 18)}Banco de questões comentadas</li><li>${ic('check', 18)}Diagnóstico e plano até a prova</li><li>${ic('check', 18)}Simulados, flashcards e caderno de erros</li><li>${ic('check', 18)}Ferramentas de acompanhamento e IA</li></ul>
        ${form(m, loggedIn ? 'Assinar 30 dias' : 'Quero começar agora', 'lp-btn-outline')}
        <p class="lp-plan-note">Ideal para experimentar a plataforma e começar a organizar sua preparação.</p>
      </div>
      <div class="lp-plan best">
        <span class="lp-best">${ic('star', 16)} MELHOR OPÇÃO</span>
        <h3>Acesso vitalício</h3>
        <p class="lp-price"><small>R$</small>${money(v.price)}</p><p class="lp-once">Pagamento único · à vista ou parcelado</p>
        <ul>
          <li>${ic('check', 18)}Tudo do plano de 30 dias</li><li>${ic('check', 18)}Acesso sem prazo de expiração</li><li>${ic('check', 18)}Tempo para concluir sua preparação</li><li>${ic('check', 18)}Atualizações futuras da plataforma</li><li>${ic('check', 18)}Sem mensalidade ou cobrança recorrente</li></ul>
        ${form(v, 'Quero meu acesso vitalício', '')}
        <p class="lp-plan-note">O vitalício se refere à disponibilidade da plataforma, conforme os termos de uso, e não é garantia de aprovação.</p>
      </div>
    </div>
    <div class="lp-trust">
      <div>${ic('shield', 26)}<span><strong>Pagamento seguro</strong>pelo Mercado Pago</span></div>
      <div>${ic('card', 26)}<span><strong>Pix ou cartão</strong>conforme opções do checkout</span></div>
      <div>${ic('bolt', 26)}<span><strong>Acesso imediato</strong>após a confirmação</span></div>
      <div>${ic('lock', 26)}<span><strong>7 dias para desistir</strong>direito garantido pelo CDC</span></div>
    </div>
  </div>
</section>

<section class="lp-light">
  <div class="lp-wrap lp-narrow">
    <h2 class="lp-center">Perguntas frequentes</h2>
    ${faq.map(([q, a]) => `<details class="lp-faq"><summary>${h(q)}</summary><p>${h(a)}</p></details>`).join('')}
  </div>
</section>

<section class="lp-final">
  <div class="lp-wrap lp-center">
    <h2>Sua aprovação começa <em>muito antes do dia da prova.</em></h2>
    <p>Começa quando você decide parar de estudar sem direção. Quando identifica suas dificuldades, organiza sua rotina e assume o compromisso de evoluir um pouco todos os dias.</p>
    <p>A Polícia Penal de Pernambuco exige preparação, disciplina e dedicação. <strong>E você não precisa continuar fazendo tudo sozinho.</strong></p>
    ${cta('Começar meu teste gratuito', '/teste-gratis', 'lp-btn-xl')}
    <p class="lp-small light">Faça suas primeiras 10 questões e conheça a plataforma.</p>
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
