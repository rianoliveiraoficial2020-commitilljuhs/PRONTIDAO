'use strict';

// Camada de banco: MySQL/MariaDB em produção (Hostinger), SQLite embutido no Node para desenvolvimento.
// Todo o SQL do app usa um subconjunto compatível com os dois.
const fs = require('node:fs');
const path = require('node:path');
const { config } = require('./config');

let dialect = 'sqlite';
let mysqlPool = null;
let sqlite = null;

const TABLES = [
  {
    name: 'users',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'email VARCHAR(190) NOT NULL UNIQUE',
      'name VARCHAR(120) NOT NULL',
      'password_hash VARCHAR(255) NOT NULL',
      'is_admin INT NOT NULL DEFAULT 0',
      'reset_token_hash VARCHAR(128)',
      'reset_expires BIGINT',
      'hours_per_day INT',
      'days_per_week INT',
      'level VARCHAR(20)',
      'exam_date VARCHAR(10)',
      'weak_subjects TEXT',
      'onboarded INT NOT NULL DEFAULT 0',
      'created_at BIGINT NOT NULL',
    ],
    indexes: [],
  },
  {
    name: 'orders',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'plan VARCHAR(20) NOT NULL',
      'amount_cents INT NOT NULL',
      "status VARCHAR(20) NOT NULL DEFAULT 'pending'",
      'mp_preference_id VARCHAR(120)',
      'mp_payment_id VARCHAR(60)',
      'created_at BIGINT NOT NULL',
      'updated_at BIGINT NOT NULL',
    ],
    indexes: [['idx_orders_user', 'user_id']],
  },
  {
    name: 'entitlements',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'plan VARCHAR(20) NOT NULL',
      'order_id VARCHAR(36)',
      'starts_at BIGINT NOT NULL',
      'ends_at BIGINT',
      "status VARCHAR(20) NOT NULL DEFAULT 'active'",
      'note VARCHAR(200)',
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_ent_user', 'user_id']],
  },
  {
    name: 'webhook_events',
    cols: [
      'id VARCHAR(160) PRIMARY KEY',
      'provider VARCHAR(30) NOT NULL',
      'payload TEXT',
      'created_at BIGINT NOT NULL',
    ],
    indexes: [],
  },
  {
    name: 'subjects',
    cols: [
      'id VARCHAR(40) PRIMARY KEY',
      'name VARCHAR(120) NOT NULL',
      "area VARCHAR(20) NOT NULL DEFAULT 'especificos'",
      'weight INT NOT NULL DEFAULT 1',
      'sort INT NOT NULL DEFAULT 0',
    ],
    indexes: [],
  },
  {
    name: 'questions',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'subject_id VARCHAR(40) NOT NULL',
      'topic VARCHAR(160) NOT NULL',
      'statement TEXT NOT NULL',
      'options TEXT NOT NULL',
      'correct INT NOT NULL',
      'explanation TEXT NOT NULL',
      'source VARCHAR(200) NOT NULL',
      'board VARCHAR(60)',
      'year INT',
      'difficulty INT NOT NULL DEFAULT 2',
      "status VARCHAR(20) NOT NULL DEFAULT 'draft'",
      'created_at BIGINT NOT NULL',
      'updated_at BIGINT NOT NULL',
    ],
    indexes: [['idx_q_subject', 'subject_id'], ['idx_q_status', 'status']],
  },
  {
    name: 'answers',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'question_id VARCHAR(36) NOT NULL',
      'chosen INT NOT NULL',
      'correct INT NOT NULL',
      'confidence INT',
      "context VARCHAR(20) NOT NULL DEFAULT 'practice'",
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_ans_user', 'user_id'], ['idx_ans_user_q', 'user_id, question_id']],
  },
  {
    name: 'favorites',
    cols: ['user_id VARCHAR(36) NOT NULL', 'question_id VARCHAR(36) NOT NULL', 'created_at BIGINT NOT NULL', 'PRIMARY KEY (user_id, question_id)'],
    indexes: [],
  },
  {
    name: 'error_notebook',
    cols: [
      'user_id VARCHAR(36) NOT NULL',
      'question_id VARCHAR(36) NOT NULL',
      'note TEXT',
      'resolved INT NOT NULL DEFAULT 0',
      'updated_at BIGINT NOT NULL',
      'PRIMARY KEY (user_id, question_id)',
    ],
    indexes: [],
  },
  {
    name: 'diagnostics',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      "status VARCHAR(20) NOT NULL DEFAULT 'running'",
      'question_ids TEXT NOT NULL',
      'created_at BIGINT NOT NULL',
      'finished_at BIGINT',
    ],
    indexes: [['idx_diag_user', 'user_id']],
  },
  {
    name: 'ai_explanations',
    cols: ['question_id VARCHAR(36) NOT NULL', 'chosen INT NOT NULL', 'text TEXT NOT NULL', 'created_at BIGINT NOT NULL', 'PRIMARY KEY (question_id, chosen)'],
    indexes: [],
  },
  {
    name: 'ai_usage',
    cols: ['user_id VARCHAR(36) NOT NULL', 'day VARCHAR(10) NOT NULL', 'count INT NOT NULL DEFAULT 0', 'PRIMARY KEY (user_id, day)'],
    indexes: [],
  },
  {
    name: 'mission_done',
    cols: ['user_id VARCHAR(36) NOT NULL', 'day VARCHAR(10) NOT NULL', 'item_key VARCHAR(60) NOT NULL', 'PRIMARY KEY (user_id, day, item_key)'],
    indexes: [],
  },
];

function createSql(t) {
  if (dialect === 'mysql') {
    const idx = t.indexes.map(([n, c]) => `INDEX ${n} (${c})`);
    return [`CREATE TABLE IF NOT EXISTS ${t.name} (${t.cols.concat(idx).join(', ')}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`];
  }
  return [`CREATE TABLE IF NOT EXISTS ${t.name} (${t.cols.join(', ')})`].concat(
    t.indexes.map(([n, c]) => `CREATE INDEX IF NOT EXISTS ${n} ON ${t.name} (${c})`)
  );
}

async function connect() {
  const c = config.db;
  if (c.host || c.url) {
    dialect = 'mysql';
    const mysql = require('mysql2/promise');
    const opts = c.url
      ? { uri: c.url }
      : { host: c.host, port: c.port, user: c.user, password: c.password, database: c.name };
    mysqlPool = mysql.createPool({ ...opts, connectionLimit: 5, charset: 'utf8mb4', dateStrings: true });
  } else {
    dialect = 'sqlite';
    const { DatabaseSync } = require('node:sqlite');
    fs.mkdirSync(path.dirname(c.sqliteFile), { recursive: true });
    sqlite = new DatabaseSync(c.sqliteFile);
    sqlite.exec('PRAGMA journal_mode = WAL');
  }
  for (const t of TABLES) for (const sql of createSql(t)) await run(sql);
  return dialect;
}

function norm(params) {
  return (params || []).map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
}

async function all(sql, params) {
  if (dialect === 'mysql') {
    const [rows] = await mysqlPool.query(sql, norm(params));
    return rows;
  }
  return sqlite.prepare(sql).all(...norm(params));
}

async function get(sql, params) {
  const rows = await all(sql, params);
  return rows[0] || null;
}

async function run(sql, params) {
  if (dialect === 'mysql') {
    const [res] = await mysqlPool.query(sql, norm(params));
    return { changes: res.affectedRows || 0 };
  }
  const res = sqlite.prepare(sql).run(...norm(params));
  return { changes: Number(res.changes || 0) };
}

async function insert(table, obj) {
  const keys = Object.keys(obj);
  const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
  return run(sql, keys.map((k) => obj[k]));
}

// Insere se a chave primária ainda não existir.
async function insertIgnore(table, obj) {
  const keys = Object.keys(obj);
  const verb = dialect === 'mysql' ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
  const sql = `${verb} INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
  return run(sql, keys.map((k) => obj[k]));
}

module.exports = { connect, all, get, run, insert, insertIgnore, dialect: () => dialect };
