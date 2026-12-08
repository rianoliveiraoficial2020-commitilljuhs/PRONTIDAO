'use strict';

// Banco adicional de questões inéditas (lote 3), separado por disciplina.
// Cada item: [id, assunto, enunciado, [5 alternativas], índice do gabarito, comentário].
// Ao carregar, as alternativas são giradas para espalhar o gabarito entre A e E
// (a posição depende só do id, então é sempre a mesma em todo deploy).
const crypto = require('node:crypto');

const FILES = {
  execucao_penal: require('./execucao_penal'),
  penal: require('./penal'),
  constitucional: require('./constitucional'),
  processo_penal: require('./processo_penal'),
  leg_especial: require('./leg_especial'),
  administrativo: require('./administrativo'),
  portugues: require('./portugues'),
  direitos_humanos: require('./direitos_humanos'),
  informatica: require('./informatica'),
  etica: require('./etica'),
};

function targetFor(id) {
  return crypto.createHash('md5').update(id).digest()[0] % 5;
}

function spread(id, options, correct) {
  // Listas só de números (prazos, percentuais) ficam em ordem crescente, como na prova.
  if (options.every((o) => /^\d/.test(o))) return { options, correct };
  const shift = (targetFor(id) - correct + 5) % 5;
  const out = new Array(5);
  options.forEach((o, i) => { out[(i + shift) % 5] = o; });
  return { options: out, correct: (correct + shift) % 5 };
}

const QUESTIONS3 = [];
for (const [subject, list] of Object.entries(FILES)) {
  for (const [id, topic, statement, options, correct, explanation] of list) {
    const s = spread(id, options, correct);
    QUESTIONS3.push({ id, subject, topic, statement, options: s.options, correct: s.correct, explanation });
  }
}

module.exports = { QUESTIONS3 };
