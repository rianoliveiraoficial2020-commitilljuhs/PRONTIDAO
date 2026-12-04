'use strict';

// Plano de estudos calculado por regras: fases até a prova, pesos do edital e pontos fracos do aluno.
const db = require('../db');
const { config } = require('../config');
const { subjectStats, dayKey, DAY } = require('./stats');

function parseDay(s) {
  return Date.parse(String(s) + 'T12:00:00-03:00');
}

function phasesFor(user) {
  const exam = parseDay(user.exam_date || config.examDate);
  const start = parseDay(dayKey(Number(user.created_at)));
  const total = Math.max(14 * DAY, exam - start);
  const p1 = start + Math.round(total * 0.4 / DAY) * DAY;
  const p2 = start + Math.round(total * 0.8 / DAY) * DAY;
  return [
    { key: 'base', name: 'Base', from: start, to: p1 - DAY, text: 'Ver todo o edital uma vez, com teoria e questões. Prioridade para as disciplinas em que você está mais fraco.' },
    { key: 'aprofundar', name: 'Aprofundar', from: p1, to: p2 - DAY, text: 'Questões no formato da prova por assunto, caderno de erros e revisões. Simulados a cada 15 dias.' },
    { key: 'reta', name: 'Reta final', from: p2, to: exam - DAY, text: 'Simulado completo toda semana, revisão de lei seca e só os assuntos com menos de 60% de acerto.' },
  ].map((p) => ({ ...p, fromKey: dayKey(p.from), toKey: dayKey(p.to) }));
}

function currentPhase(phases, ts = Date.now()) {
  return phases.find((p) => ts <= p.to + DAY) || phases[phases.length - 1];
}

// Peso de cada disciplina = peso no edital × fator de dificuldade do aluno.
async function subjectWeights(user) {
  const subjects = await db.all('SELECT * FROM subjects ORDER BY sort');
  const stats = await subjectStats(user.id);
  let weak = [];
  try {
    weak = JSON.parse(user.weak_subjects || '[]');
  } catch {
    weak = [];
  }
  return subjects.map((s) => {
    const st = stats[s.id];
    let factor = 1;
    if (st && st.total >= 3) {
      const acc = st.hits / st.total;
      factor = acc < 0.5 ? 2 : acc < 0.65 ? 1.5 : acc >= 0.8 ? 0.6 : 1;
    }
    if (weak.includes(s.id)) factor *= 1.4;
    return { ...s, w: Number(s.weight) * factor, acc: st && st.total ? Math.round((st.hits / st.total) * 100) : null, answered: st ? st.total : 0 };
  });
}

// Sequência determinística (round-robin ponderado suave).
function sequence(weights, length) {
  const cur = weights.map(() => 0);
  const sum = weights.reduce((a, b) => a + b.w, 0);
  const out = [];
  for (let k = 0; k < length; k++) {
    let best = 0;
    for (let i = 0; i < weights.length; i++) {
      cur[i] += weights[i].w;
      if (cur[i] > cur[best]) best = i;
    }
    cur[best] -= sum;
    out.push(weights[best]);
  }
  return out;
}

function isRestDay(ts, daysPerWeek) {
  const wd = new Date(ts + -3 * 3600000).getUTCDay(); // 0 = domingo
  if (daysPerWeek >= 7) return false;
  if (daysPerWeek === 6) return wd === 0;
  if (daysPerWeek === 5) return wd === 0 || wd === 6;
  return wd === 0 || wd === 6 || wd === 3;
}

async function buildPlan(user) {
  const phases = phasesFor(user);
  const weights = await subjectWeights(user);
  const minutes = Math.max(30, Number(user.hours_per_day || 2) * 60);
  const dpw = Number(user.days_per_week || 6);
  const blockLen = 50;
  const perDay = Math.max(1, Math.round(minutes / blockLen));
  const seq = sequence(weights, 400);
  const start = phases[0].from;

  function dayPlan(ts) {
    const key = dayKey(ts);
    if (isRestDay(ts, dpw)) return { key, rest: true, blocks: [] };
    // índice de dias de estudo desde o início, para a sequência avançar de forma estável
    let idx = 0;
    for (let t = start; t < ts - DAY / 2; t += DAY) if (!isRestDay(t, dpw)) idx += 1;
    const phase = currentPhase(phases, ts);
    const wd = new Date(ts + -3 * 3600000).getUTCDay();
    const blocks = [];
    if (phase.key === 'reta' && wd === 6) {
      blocks.push({ title: 'Simulado completo', sub: '60 questões no formato da prova', subject: null, minutes: Math.min(270, minutes) });
      return { key, rest: false, blocks, phase };
    }
    const mode = phase.key === 'base' ? 'Teoria + questões' : phase.key === 'aprofundar' ? 'Questões + revisão de erros' : 'Revisão de lei seca e erros';
    let left = minutes;
    for (let j = 0; j < perDay && left >= 20; j++) {
      const s = seq[(idx * perDay + j) % seq.length];
      const m = Math.min(blockLen, left);
      blocks.push({ title: s.name, sub: mode, subject: s.id, minutes: m });
      left -= m;
    }
    return { key, rest: false, blocks, phase };
  }

  return { phases, weights, dayPlan, minutes, dpw };
}

module.exports = { buildPlan, phasesFor, currentPhase, parseDay };
