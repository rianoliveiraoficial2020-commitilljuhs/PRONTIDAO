'use strict';

// Exemplo de redação corrigida mostrado no teste grátis (texto e notas escritos pela equipe, não é de aluno).
const THEME = 'Os desafios da segurança pública nas grandes cidades brasileiras';
const TEXT = [
  'Viver em uma grande cidade brasileira significa conviver com oportunidades e também com o medo. A segurança pública, dever do Estado e responsabilidade de todos segundo a Constituição, enfrenta nesses centros desafios que não se resolvem apenas com mais viaturas nas ruas.',
  'O primeiro deles é a desigualdade na ocupação do espaço. Bairros sem iluminação, sem áreas de lazer e com serviços precários oferecem mais oportunidades ao crime e afastam o morador das ruas. Onde ninguém circula, a vigilância natural desaparece.',
  'Outro obstáculo é a distância entre a população e as instituições. Quando o cidadão não confia na polícia, deixa de registrar ocorrências, e o planejamento perde informações essenciais. O policiamento comunitário, que aproxima o agente do bairro, mostra que a confiança também é ferramenta de prevenção.',
  'Portanto, cabe às prefeituras, em parceria com os governos estaduais, investir em iluminação e espaços de convivência, enquanto as polícias devem ampliar programas de aproximação com a comunidade. Assim, a cidade deixará de ser apenas vigiada para ser, de fato, cuidada.',
];
const SCORES = [['Tema e proposta', 9], ['Estrutura dissertativa', 9], ['Coesão e coerência', 8], ['Domínio da língua', 9]];
const NOTES = [
  'Tese clara já na introdução, retomada na conclusão.',
  'Cada parágrafo de desenvolvimento defende um argumento só, com causa e consequência.',
  'Para subir a nota: trazer um dado ou exemplo concreto no segundo parágrafo e variar os conectivos de abertura.',
];

const html = (h) => `<section class="card rise essay-score"><div class="count gold-ring"><strong>${SCORES.reduce((a, s) => a + s[1], 0)}</strong><span>de 40</span></div>
    <div><span class="eyebrow dark">EXEMPLO DE REDAÇÃO CORRIGIDA</span><h2>${h(THEME)}</h2><p class="muted tiny">Texto modelo, para você ver como a correção é apresentada.</p></div></section>
  <section class="card">${TEXT.map((p) => `<p>${h(p)}</p>`).join('')}</section>
  <section class="card">${SCORES.map(([n, v]) => `<div class="sbar"><span class="sbar-top"><span>${n}</span><strong>${v} / 10</strong></span><span class="bar"><span class="ok" style="width:${v * 10}%"></span></span></div>`).join('')}
    <ul class="tiny" style="padding-left:18px">${NOTES.map((n) => `<li>${h(n)}</li>`).join('')}</ul></section>`;

module.exports = { html };
