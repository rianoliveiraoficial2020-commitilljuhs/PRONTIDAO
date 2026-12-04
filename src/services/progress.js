'use strict';

// XP, patentes e conquistas. Tudo é calculado a partir do que o aluno já fez,
// então não há como o placar "descolar" da realidade.
const db = require('../db');
const stats = require('./stats');

const XP = { hit: 10, miss: 3, card: 2, mock: 50, essay: 40, taf: 15, material: 20 };

const RANKS = [
  [0, 'Recruta'],
  [300, 'Cadete'],
  [800, 'Agente'],
  [1800, 'Agente Especial'],
  [3500, 'Inspetor'],
  [6000, 'Supervisor'],
  [10000, 'Comandante'],
  [16000, 'Lenda da Operação'],
];

const BADGES = [
  ['primeira', 'Primeiro passo', 'Responda sua primeira questão', 'target', (s) => s.answers >= 1],
  ['q100', 'Centena', 'Responda 100 questões', 'questions', (s) => s.answers >= 100],
  ['q500', 'Maratonista', 'Responda 500 questões', 'questions', (s) => s.answers >= 500],
  ['q1000', 'Mil na conta', 'Responda 1.000 questões', 'medal', (s) => s.answers >= 1000],
  ['combo5', 'Na mira', 'Acerte 5 questões seguidas', 'target', (s) => s.bestCombo >= 5],
  ['combo15', 'Atirador de elite', 'Acerte 15 questões seguidas', 'medal', (s) => s.bestCombo >= 15],
  ['seq3', 'Constância', 'Estude 3 dias seguidos', 'flame', (s) => s.streak >= 3],
  ['seq7', 'Semana de ferro', 'Estude 7 dias seguidos', 'flame', (s) => s.streak >= 7],
  ['seq30', 'Disciplina militar', 'Estude 30 dias seguidos', 'flame', (s) => s.streak >= 30],
  ['diag', 'Raio-X', 'Conclua o diagnóstico', 'star', (s) => s.diag >= 1],
  ['simulado', 'Batismo de fogo', 'Termine seu primeiro simulado', 'timer', (s) => s.mocks >= 1],
  ['simulado5', 'Veterano de prova', 'Termine 5 simulados', 'timer', (s) => s.mocks >= 5],
  ['cards50', 'Memória afiada', 'Faça 50 revisões de flashcards', 'review', (s) => s.cards >= 50],
  ['leitura', 'Leitor', 'Estude seu primeiro material', 'book', (s) => s.materials >= 1],
  ['leitura10', 'Biblioteca', 'Estude 10 materiais', 'book', (s) => s.materials >= 10],
  ['leitura_all', 'Material completo', 'Estude todos os materiais', 'medal', (s) => s.materialsTotal > 0 && s.materials >= s.materialsTotal],
  ['redacao', 'Caneta pronta', 'Envie sua primeira redação', 'pen', (s) => s.essays >= 1],
  ['taf', 'Preparo físico', 'Registre 5 treinos do TAF', 'run', (s) => s.taf >= 5],
];

function rankFor(xp) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i += 1;
  const [min, name] = RANKS[i];
  const next = RANKS[i + 1] || null;
  const pct = next ? Math.round(((xp - min) / (next[0] - min)) * 100) : 100;
  return { level: i + 1, name, min, next: next ? { xp: next[0], name: next[1] } : null, pct, toNext: next ? next[0] - xp : 0 };
}

const n = (r) => Number((r && (r.n ?? r.total)) || 0);

async function bestCombo(userId) {
  const rows = await db.all('SELECT correct FROM answers WHERE user_id = ? ORDER BY created_at DESC LIMIT 400', [userId]);
  let best = 0;
  let cur = 0;
  let current = null;
  for (const r of rows) {
    if (Number(r.correct)) {
      cur += 1;
      best = Math.max(best, cur);
    } else {
      if (current === null) current = cur;
      cur = 0;
    }
  }
  if (current === null) current = cur;
  return { best, current };
}

async function summary(userId) {
  const a = await db.get('SELECT COUNT(*) AS total, SUM(correct) AS hits FROM answers WHERE user_id = ?', [userId]);
  const answers = Number(a.total || 0);
  const hits = Number(a.hits || 0);
  const cards = Number((await db.get('SELECT SUM(reps) AS n FROM card_reviews WHERE user_id = ?', [userId])).n || 0);
  const mocks = n(await db.get('SELECT COUNT(*) AS n FROM mock_exams WHERE user_id = ? AND finished_at IS NOT NULL', [userId]));
  const essays = n(await db.get('SELECT COUNT(*) AS n FROM essays WHERE user_id = ?', [userId]));
  const taf = n(await db.get('SELECT COUNT(*) AS n FROM taf_records WHERE user_id = ?', [userId]));
  const materials = n(await db.get('SELECT COUNT(*) AS n FROM material_reads WHERE user_id = ?', [userId]));
  const materialsTotal = n(await db.get("SELECT COUNT(*) AS n FROM materials WHERE status = 'published'"));
  const diag = n(await db.get("SELECT COUNT(*) AS n FROM diagnostics WHERE user_id = ? AND status = 'done'", [userId]));
  const combo = await bestCombo(userId);
  const streak = await stats.streak(userId);
  const xp = hits * XP.hit + (answers - hits) * XP.miss + cards * XP.card + mocks * XP.mock + essays * XP.essay + taf * XP.taf + materials * XP.material;
  const s = { answers, hits, cards, mocks, essays, taf, materials, materialsTotal, diag, bestCombo: combo.best, combo: combo.current, streak, xp };
  s.rank = rankFor(xp);
  return s;
}

// Calcula as conquistas, grava as novas e devolve a lista completa + as recém-desbloqueadas.
async function badges(userId, s) {
  s = s || (await summary(userId));
  const owned = await db.all("SELECT badge, seen, created_at FROM user_badges WHERE user_id = ? AND badge NOT LIKE 'rank-%'", [userId]);
  const map = new Map(owned.map((r) => [r.badge, r]));
  const fresh = [];
  for (const [id, title, desc, icon, test] of BADGES) {
    if (!map.has(id) && test(s)) {
      await db.insertIgnore('user_badges', { user_id: userId, badge: id, seen: 0, created_at: Date.now() });
      map.set(id, { badge: id, seen: 0, created_at: Date.now() });
    }
  }
  for (const [id, title, desc, icon] of BADGES) {
    const r = map.get(id);
    if (r && !Number(r.seen)) fresh.push({ id, title, desc, icon });
  }
  const list = BADGES.map(([id, title, desc, icon]) => ({ id, title, desc, icon, owned: map.has(id), at: map.has(id) ? Number(map.get(id).created_at) : null }));
  return { list, fresh };
}

async function markSeen(userId) {
  await db.run("UPDATE user_badges SET seen = 1 WHERE user_id = ? AND seen = 0 AND badge NOT LIKE 'rank-%'", [userId]);
}

module.exports = { bestCombo, XP, RANKS, BADGES, rankFor, summary, badges, markSeen };
