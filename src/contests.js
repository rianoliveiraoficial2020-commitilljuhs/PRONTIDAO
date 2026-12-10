'use strict';

// Concursos atendidos pelo app. Os dados de edital vêm conferidos no documento oficial e
// podem ser atualizados pelo admin (Admin > Concursos), que grava por cima destes padrões.
const settings = require('./services/settings');

const CONTESTS = {
  pppe: {
    id: 'pppe',
    short: 'Polícia Penal PE',
    name: 'Polícia Penal de Pernambuco',
    cargo: 'Policial Penal',
    banca: 'Cebraspe',
    home: '/app',
    defaults: {
      edital_nome: 'Edital nº 1 – SAD-SEAP/PE, de 3 de novembro de 2026',
      edital_url: 'https://www.cebraspe.org.br/concursos/seap_pe_26',
      banca_url: 'https://www.cebraspe.org.br/concursos/seap_pe_26',
      insc_inicio: '2026-11-12',
      insc_fim: '2027-01-04',
      prova: '2027-03-21',
    },
  },
  pmsp: {
    id: 'pmsp',
    short: 'PM-SP',
    name: 'Polícia Militar do Estado de São Paulo',
    cargo: 'Soldado PM de 2ª Classe',
    banca: 'VUNESP',
    home: '/pmsp',
    defaults: {
      edital_nome: 'Edital de Concurso Público nº DP-4/321/26',
      edital_url: 'https://doe.sp.gov.br/executivo/secretaria-da-seguranca-publica/edital-de-concurso-publico-n-dp-4-321-26-202611041336161962254080',
      banca_url: 'https://www.vunesp.com.br',
      insc_inicio: '2026-11-09',
      insc_fim: '2027-01-07',
      prova: '2027-02-28',
    },
  },
};

const FIELDS = ['edital_nome', 'edital_url', 'banca_url', 'insc_inicio', 'insc_fim', 'prova'];

// PM-SP · Parte I (prova objetiva), conforme o edital DP-4/321/26: 60 questões, 5 alternativas.
const PMSP_SUBJECTS = [
  {
    id: 'portugues',
    name: 'Língua Portuguesa',
    n: 20,
    topics: ['Leitura e interpretação de textos', 'Sinônimos e antônimos', 'Sentido próprio e figurado', 'Pontuação', 'Classes de palavras', 'Concordância', 'Regência', 'Colocação pronominal', 'Crase'],
  },
  {
    id: 'matematica',
    name: 'Matemática',
    n: 15,
    topics: ['Números inteiros e racionais', 'Mínimo múltiplo comum', 'Razão e proporção', 'Porcentagem', 'Regra de três', 'Média aritmética', 'Equações e sistemas do 1º grau', 'Sistema métrico', 'Tabelas e gráficos', 'Geometria: perímetro, área, volume e Pitágoras', 'Raciocínio lógico', 'Situações-problema'],
  },
  {
    id: 'gerais',
    name: 'Conhecimentos Gerais',
    n: 15,
    topics: ['História Geral: Primeira Guerra, nazifascismo, Segunda Guerra, Guerra Fria, globalização', 'História do Brasil: Era Vargas, Constituições, período militar, redemocratização', 'Geografia Geral: nova ordem mundial, geopolítica, problemas ambientais', 'Geografia do Brasil: natureza, população, economia, impactos ambientais', 'Atualidades (6 meses antes do edital)'],
  },
  {
    id: 'informatica',
    name: 'Noções Básicas de Informática',
    n: 5,
    topics: ['Windows 10', 'Word, Excel e PowerPoint 2016', 'Correio eletrônico', 'Internet', 'Google Workspace', 'Microsoft Teams'],
  },
  {
    id: 'administracao',
    name: 'Noções de Administração Pública',
    n: 5,
    topics: ['Constituição Federal: direitos e garantias, direitos políticos, Administração Pública, militares dos estados, segurança pública', 'Constituição do Estado de SP: Executivo, Justiça Militar, servidores, segurança pública, Polícia Militar', 'Lei de Acesso à Informação (Lei 12.527/11) e Decreto 68.155/23'],
  },
];

// TAF da PM-SP (Anexo D do edital): índice mínimo por teste. O admin pode corrigir os valores.
// Para tempos, o valor é em segundos e "menor é melhor".
const PMSP_TAF = [
  { id: 'barra', name: { M: 'Flexão na barra fixa', F: 'Isometria na barra fixa' }, unit: { M: 'repetições', F: 'segundos' }, lower: false, def: { M: 3, F: 7 } },
  { id: 'abdominal', name: { M: 'Abdominal remador', F: 'Abdominal remador' }, unit: { M: 'repetições', F: 'repetições' }, lower: false, def: { M: 36, F: 32 } },
  { id: 'c50', name: { M: 'Corrida de 50 m', F: 'Corrida de 50 m' }, unit: { M: 'segundos', F: 'segundos' }, lower: true, time: true, def: { M: 8.25, F: 9.5 } },
  { id: 'c2400', name: { M: 'Corrida de 2.400 m', F: 'Corrida de 2.400 m' }, unit: { M: 'min:seg', F: 'min:seg' }, lower: true, time: true, def: { M: 780, F: 900 } },
];

async function info(id) {
  const c = CONTESTS[id];
  if (!c) return null;
  const out = { ...c };
  for (const f of FIELDS) {
    const v = String((await settings.get(`c_${id}_${f}`)) || '').trim();
    out[f] = v || c.defaults[f];
  }
  try {
    out.retif = JSON.parse((await settings.get(`c_${id}_retif`)) || '[]');
    if (!Array.isArray(out.retif)) out.retif = [];
  } catch {
    out.retif = [];
  }
  return out;
}

async function tafIndex(ex, sex) {
  const v = String((await settings.get(`pmsp_taf_${ex.id}_${sex}`)) || '').trim();
  const n = Number(v.replace(',', '.'));
  return v && Number.isFinite(n) ? n : ex.def[sex];
}

module.exports = { CONTESTS, FIELDS, PMSP_SUBJECTS, PMSP_TAF, info, tafIndex };
