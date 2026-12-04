'use strict';

const db = require('../db');

const DAY = 86400000;
const TZ_OFFSET = -3 * 3600000; // Horário de Brasília

function dayKey(ts = Date.now()) {
  return new Date(ts + TZ_OFFSET).toISOString().slice(0, 10);
}

function startOfDay(ts = Date.now()) {
  return Date.parse(dayKey(ts) + 'T00:00:00Z') - TZ_OFFSET;
}

async function subjectStats(userId) {
  const rows = await db.all(
    `SELECT q.subject_id AS subject_id, COUNT(*) AS total, SUM(a.correct) AS hits
       FROM answers a JOIN questions q ON q.id = a.question_id
      WHERE a.user_id = ?
      GROUP BY q.subject_id`,
    [userId]
  );
  const map = {};
  for (const r of rows) map[r.subject_id] = { total: Number(r.total), hits: Number(r.hits || 0) };
  return map;
}

async function overview(userId) {
  const tot = await db.get('SELECT COUNT(*) AS total, SUM(correct) AS hits FROM answers WHERE user_id = ?', [userId]);
  const today = await db.get('SELECT COUNT(*) AS total, SUM(correct) AS hits FROM answers WHERE user_id = ? AND created_at >= ?', [
    userId,
    startOfDay(),
  ]);
  const total = Number(tot.total || 0);
  const hits = Number(tot.hits || 0);
  return {
    total,
    hits,
    acc: total ? Math.round((hits / total) * 100) : null,
    todayTotal: Number(today.total || 0),
    todayHits: Number(today.hits || 0),
    streak: await streak(userId),
  };
}

async function streak(userId) {
  const rows = await db.all('SELECT created_at FROM answers WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC', [
    userId,
    Date.now() - 120 * DAY,
  ]);
  const days = new Set(rows.map((r) => dayKey(Number(r.created_at))));
  let n = 0;
  let cursor = Date.now();
  if (!days.has(dayKey(cursor))) cursor -= DAY; // ainda não estudou hoje: conta até ontem
  while (days.has(dayKey(cursor))) {
    n += 1;
    cursor -= DAY;
  }
  return n;
}

async function weekly(userId, weeks = 8) {
  const since = startOfDay() - (weeks * 7 - 1) * DAY;
  const rows = await db.all('SELECT created_at, correct FROM answers WHERE user_id = ? AND created_at >= ?', [userId, since]);
  const buckets = Array.from({ length: weeks }, (_, i) => ({ start: since + i * 7 * DAY, total: 0, hits: 0 }));
  for (const r of rows) {
    const i = Math.min(weeks - 1, Math.floor((Number(r.created_at) - since) / (7 * DAY)));
    if (i >= 0) {
      buckets[i].total += 1;
      buckets[i].hits += Number(r.correct);
    }
  }
  return buckets.map((b) => ({ label: dayKey(b.start).slice(5).split('-').reverse().join('/'), total: b.total, acc: b.total ? Math.round((b.hits / b.total) * 100) : null }));
}

module.exports = { subjectStats, overview, weekly, streak, dayKey, startOfDay, DAY };
