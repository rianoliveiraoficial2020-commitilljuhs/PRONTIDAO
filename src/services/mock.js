'use strict';

// Diagnóstico e simulados da PM-SP: formatos e sorteio das questões (as ainda não vistas vêm primeiro).
const db = require('../db');
const { PMSP_SUBJECTS } = require('../contests');

const LEVELS = { 1: 'Fácil', 2: 'Médio', 3: 'Difícil' };
const KINDS = {
  diagnostico: { name: 'Diagnóstico', total: 20, levels: [1, 2, 3], minutes: null },
  teste: { name: 'Nível 1 · Básico (teste)', total: 10, levels: [1], minutes: 25 },
  nivel1: { name: 'Nível 1 · Básico', total: 20, levels: [1], minutes: 50 },
  nivel2: { name: 'Nível 2 · Intermediário', total: 30, levels: [1, 2], minutes: 75 },
  nivel3: { name: 'Nível 3 · Avançado', total: 30, levels: [2, 3], minutes: 75 },
  completo: { name: 'Simulado completo VUNESP', total: 60, levels: [1, 2, 3], minutes: 180 },
  disciplina: { name: 'Simulado por disciplina', total: 20, levels: [1, 2, 3], minutes: 60 },
};

// Divide o total na proporção do edital (maiores restos).
function quotas(total) {
  const base = PMSP_SUBJECTS.reduce((a, s) => a + s.n, 0);
  const list = PMSP_SUBJECTS.map((s) => ({ id: s.id, n: Math.floor((s.n * total) / base), rest: ((s.n * total) / base) % 1 }));
  let left = total - list.reduce((a, x) => a + x.n, 0);
  for (const x of [...list].sort((a, b) => b.rest - a.rest)) if (left-- > 0) x.n++;
  return list;
}

async function pick(userId, kind, subjectId) {
  const k = KINDS[kind];
  const parts = kind === 'disciplina' ? [{ id: subjectId, n: k.total }] : quotas(k.total);
  const seen = new Set((await db.all('SELECT question_id FROM pmsp_answers WHERE user_id = ?', [userId])).map((r) => r.question_id));
  let ids = [];
  for (const part of parts) {
    const rows = await db.all(`SELECT id FROM pmsp_questions WHERE status = 'published' AND subject_id = ? AND level IN (${k.levels.map(() => '?').join(', ')})`, [part.id, ...k.levels]);
    const mixed = rows.map((r) => ({ id: r.id, k: (seen.has(r.id) ? 1 : 0) + Math.random() })).sort((a, b) => a.k - b.k);
    ids = ids.concat(mixed.slice(0, part.n).map((r) => r.id));
  }
  return ids;
}

module.exports = { LEVELS, KINDS, quotas, pick };
