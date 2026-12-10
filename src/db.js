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
    name: 'mock_exams',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'title VARCHAR(160) NOT NULL',
      'subject_id VARCHAR(40)',
      'question_ids TEXT NOT NULL',
      'answers TEXT',
      'flags TEXT',
      'duration_min INT NOT NULL',
      'started_at BIGINT NOT NULL',
      'finished_at BIGINT',
      'score INT',
      'total INT NOT NULL',
    ],
    indexes: [['idx_mock_user', 'user_id']],
  },
  {
    name: 'flashcards',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'owner_id VARCHAR(36)',
      'subject_id VARCHAR(40) NOT NULL',
      'front TEXT NOT NULL',
      'back TEXT NOT NULL',
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_fc_owner', 'owner_id']],
  },
  {
    name: 'card_reviews',
    cols: [
      'user_id VARCHAR(36) NOT NULL',
      'card_id VARCHAR(36) NOT NULL',
      'step INT NOT NULL DEFAULT 0',
      'due_at BIGINT NOT NULL',
      'reps INT NOT NULL DEFAULT 0',
      'lapses INT NOT NULL DEFAULT 0',
      'updated_at BIGINT NOT NULL',
      'PRIMARY KEY (user_id, card_id)',
    ],
    indexes: [],
  },
  {
    name: 'taf_records',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'exercise VARCHAR(30) NOT NULL',
      'value INT NOT NULL',
      'day VARCHAR(10) NOT NULL',
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_taf_user', 'user_id']],
  },
  {
    name: 'taf_goals',
    cols: ['user_id VARCHAR(36) NOT NULL', 'exercise VARCHAR(30) NOT NULL', 'goal INT NOT NULL', 'PRIMARY KEY (user_id, exercise)'],
    indexes: [],
  },
  {
    name: 'essays',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'theme VARCHAR(200) NOT NULL',
      'text TEXT NOT NULL',
      "status VARCHAR(20) NOT NULL DEFAULT 'aguardando'",
      'result TEXT',
      'created_at BIGINT NOT NULL',
      'corrected_at BIGINT',
    ],
    indexes: [['idx_essay_user', 'user_id']],
  },
  {
    // Foto da redação manuscrita: fica só até a IA ler e corrigir; depois é apagada.
    name: 'essay_photos',
    cols: ['essay_id VARCHAR(36) PRIMARY KEY', 'mime VARCHAR(30) NOT NULL', 'data MEDIUMTEXT NOT NULL', 'created_at BIGINT NOT NULL'],
    indexes: [],
  },
  {
    name: 'tutor_messages',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'role VARCHAR(10) NOT NULL',
      'content TEXT NOT NULL',
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_tutor_user', 'user_id']],
  },
  {
    name: 'settings',
    cols: ['k VARCHAR(60) PRIMARY KEY', 'v TEXT'],
    indexes: [],
  },
  {
    name: 'materials',
    cols: [
      'id VARCHAR(60) PRIMARY KEY',
      'subject_id VARCHAR(40) NOT NULL',
      'title VARCHAR(200) NOT NULL',
      'body MEDIUMTEXT NOT NULL',
      'minutes INT NOT NULL DEFAULT 5',
      'sort INT NOT NULL DEFAULT 0',
      "status VARCHAR(20) NOT NULL DEFAULT 'published'",
      'updated_at BIGINT NOT NULL',
    ],
    indexes: [['idx_materials_subject', 'subject_id']],
  },
  {
    name: 'material_reads',
    cols: ['user_id VARCHAR(36) NOT NULL', 'material_id VARCHAR(60) NOT NULL', 'created_at BIGINT NOT NULL', 'PRIMARY KEY (user_id, material_id)'],
    indexes: [],
  },
  {
    name: 'user_badges',
    cols: ['user_id VARCHAR(36) NOT NULL', 'badge VARCHAR(40) NOT NULL', 'seen INT NOT NULL DEFAULT 0', 'created_at BIGINT NOT NULL', 'PRIMARY KEY (user_id, badge)'],
    indexes: [],
  },
  {
    // Chaves de primeiro acesso do comprador da Greenn (CPF e celular), guardadas só como hash.
    name: 'buyer_keys',
    cols: ['user_id VARCHAR(36) PRIMARY KEY', 'doc_hash VARCHAR(64)', 'phone_hash VARCHAR(64)', 'created_at BIGINT NOT NULL'],
    indexes: [],
  },
  {
    // Depoimentos: enviados pelos alunos no app (com autorização) ou cadastrados pelo admin.
    // Só aparecem na página de vendas quando aprovados e com autorização de publicação.
    name: 'testimonials',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36)',
      'name VARCHAR(80) NOT NULL',
      'city VARCHAR(80)',
      'rating INT NOT NULL DEFAULT 5',
      'text TEXT NOT NULL',
      'consent INT NOT NULL DEFAULT 0',
      "status VARCHAR(20) NOT NULL DEFAULT 'pendente'",
      "source VARCHAR(10) NOT NULL DEFAULT 'app'",
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_testi_status', 'status'], ['idx_testi_user', 'user_id']],
  },
  // ---------- PM-SP: tabelas próprias, separadas do app da Polícia Penal PE ----------
  {
    name: 'pmsp_questions',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'subject_id VARCHAR(40) NOT NULL',
      'topic VARCHAR(160) NOT NULL',
      'statement TEXT NOT NULL',
      'options TEXT NOT NULL',
      'correct INT NOT NULL',
      'explanation TEXT NOT NULL',
      'source VARCHAR(200) NOT NULL',
      "status VARCHAR(20) NOT NULL DEFAULT 'draft'",
      'created_at BIGINT NOT NULL',
      'updated_at BIGINT NOT NULL',
      'level INT NOT NULL DEFAULT 2',
    ],
    indexes: [['idx_pq_subject', 'subject_id'], ['idx_pq_status', 'status']],
  },
  {
    name: 'pmsp_answers',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'question_id VARCHAR(36) NOT NULL',
      'chosen INT NOT NULL',
      'correct INT NOT NULL',
      "context VARCHAR(20) NOT NULL DEFAULT 'practice'",
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_pa_user', 'user_id']],
  },
  {
    name: 'pmsp_mocks',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'question_ids TEXT NOT NULL',
      'answers TEXT',
      'started_at BIGINT NOT NULL',
      'finished_at BIGINT',
      'score INT',
      'total INT NOT NULL',
      'kind VARCHAR(20)',
      'duration_min INT',
      'subject_id VARCHAR(40)',
    ],
    indexes: [['idx_pm_user', 'user_id']],
  },
  {
    // Teste grátis de 24h da PM-SP: um por conta e por WhatsApp.
    name: 'pmsp_trials',
    cols: [
      'user_id VARCHAR(36) PRIMARY KEY',
      'whatsapp VARCHAR(20) NOT NULL UNIQUE',
      'ip_hash VARCHAR(64)',
      'utm VARCHAR(500)',
      'started_at BIGINT NOT NULL',
      'ends_at BIGINT NOT NULL',
      'explain_used INT NOT NULL DEFAULT 0',
      'tutor_used INT NOT NULL DEFAULT 0',
      'lead_sent INT NOT NULL DEFAULT 0',
    ],
    indexes: [],
  },
  {
    name: 'pmsp_profile',
    cols: ['user_id VARCHAR(36) PRIMARY KEY', "sex VARCHAR(1) NOT NULL DEFAULT 'M'", 'updated_at BIGINT NOT NULL'],
    indexes: [],
  },
  {
    name: 'pmsp_tutor',
    cols: ['id VARCHAR(36) PRIMARY KEY', 'user_id VARCHAR(36) NOT NULL', 'role VARCHAR(10) NOT NULL', 'content TEXT NOT NULL', 'created_at BIGINT NOT NULL'],
    indexes: [['idx_ptu_user', 'user_id']],
  },
  {
    name: 'pmsp_essays',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'theme VARCHAR(200) NOT NULL',
      'text TEXT NOT NULL',
      'photo MEDIUMTEXT',
      "status VARCHAR(20) NOT NULL DEFAULT 'aguardando'",
      'result TEXT',
      'created_at BIGINT NOT NULL',
      'corrected_at BIGINT',
    ],
    indexes: [['idx_pes_user', 'user_id']],
  },
  {
    name: 'pmsp_taf',
    cols: [
      'id VARCHAR(36) PRIMARY KEY',
      'user_id VARCHAR(36) NOT NULL',
      'exercise VARCHAR(30) NOT NULL',
      'value DOUBLE NOT NULL',
      'day VARCHAR(10) NOT NULL',
      'created_at BIGINT NOT NULL',
    ],
    indexes: [['idx_pt_user', 'user_id']],
  },
  {
    name: 'mission_done',
    cols: ['user_id VARCHAR(36) NOT NULL', 'day VARCHAR(10) NOT NULL', 'item_key VARCHAR(60) NOT NULL', 'PRIMARY KEY (user_id, day, item_key)'],
    indexes: [],
  },
];

// Colunas criadas depois que a tabela já existia em produção (ALTER compatível com SQLite e MySQL).
const NEW_COLUMNS = [
  ['pmsp_questions', 'level', 'INT NOT NULL DEFAULT 2'],
  ['pmsp_mocks', 'kind', 'VARCHAR(20)'],
  ['pmsp_mocks', 'duration_min', 'INT'],
  ['pmsp_mocks', 'subject_id', 'VARCHAR(40)'],
];

async function migrate() {
  for (const [table, col, def] of NEW_COLUMNS) {
    try {
      await all(`SELECT ${col} FROM ${table} LIMIT 1`);
    } catch {
      await run(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  }
}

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
  await migrate();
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
