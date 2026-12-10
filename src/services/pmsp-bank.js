'use strict';

// Carga do banco de questões da PM-SP: entra uma vez (ids fixos); edições e exclusões feitas no painel são preservadas.
const crypto = require('node:crypto');
const db = require('../db');

const FLAG = 'pmsp_bank_2026_v1';
const SOURCE = 'Questão inédita Operação Aprovação';

const hash = (s) => crypto.createHash('sha256').update(s).digest();

// Ordem das alternativas: determinística pelo id. A certa vem primeiro no arquivo de conteúdo.
function shuffled(id, options) {
  const list = options.map((text, i) => ({ text, right: i === 0, k: hash(`${id}:${i}`).readUInt32BE(0) }));
  list.sort((a, b) => a.k - b.k);
  return { options: list.map((o) => o.text), correct: list.findIndex((o) => o.right) };
}

function bank() {
  const extra = require('../content/pmsp-questions-4');
  const groups = [
    ['por', 'portugues', require('../content/pmsp-questions-1')],
    ['mat', 'matematica', require('../content/pmsp-questions-2')],
    ['ger', 'gerais', require('../content/pmsp-questions-3')],
    ['inf', 'informatica', extra.informatica],
    ['adm', 'administracao', extra.administracao],
  ];
  const all = [];
  for (const [code, subject, list] of groups) {
    const items = list.map((q, i) => ({ ...q, subject, id: `pq26-${code}-${String(i + 1).padStart(3, '0')}` }));
    // Mistura os assuntos dentro da disciplina e intercala as disciplinas na ordem de treino.
    items.sort((a, b) => hash(a.id).readUInt32BE(0) - hash(b.id).readUInt32BE(0));
    items.forEach((q, i) => all.push({ ...q, pos: (i + 0.5) / items.length }));
  }
  all.sort((a, b) => a.pos - b.pos);
  return all.map((q) => ({ ...q, ...shuffled(q.id, q.options) }));
}

async function seedPmspQuestions() {
  if (await db.get('SELECT k FROM settings WHERE k = ?', [FLAG])) return 0;
  const now = Date.now();
  const list = bank();
  let n = 0;
  for (const q of list) {
    const r = await db.insertIgnore('pmsp_questions', {
      id: q.id, subject_id: q.subject, topic: q.topic, statement: q.statement, options: JSON.stringify(q.options), correct: q.correct,
      explanation: `${q.explanation}\nFundamento: ${q.basis}`, source: SOURCE, level: q.level, status: 'published', created_at: now + n, updated_at: now + n,
    });
    n += r.changes ? 1 : 0;
  }
  await db.insertIgnore('settings', { k: FLAG, v: '1' });
  return n;
}

module.exports = { seedPmspQuestions, bank };
