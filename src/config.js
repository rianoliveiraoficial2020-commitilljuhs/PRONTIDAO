'use strict';

// Configuração lida das variáveis de ambiente (definidas na Hostinger).
const env = process.env;

const config = {
  port: Number(env.PORT || 3000),
  baseUrl: (env.BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  isProd: env.NODE_ENV === 'production',
  sessionSecret: env.SESSION_SECRET || 'dev-secret-troque-em-producao',
  adminEmails: (env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),

  examName: env.EXAM_NAME || 'Polícia Penal PE',
  examDate: env.EXAM_DATE || '2027-03-21',

  // Banco: com DB_HOST definido usa MySQL; sem ele, SQLite local (só para desenvolvimento).
  db: {
    host: env.DB_HOST || '',
    port: Number(env.DB_PORT || 3306),
    name: env.DB_NAME || '',
    user: env.DB_USER || '',
    password: env.DB_PASSWORD || '',
    url: env.DATABASE_URL || '',
    sqliteFile: env.SQLITE_FILE || 'data/dev.db',
  },

  mp: {
    accessToken: env.MP_ACCESS_TOKEN || '',
    webhookSecret: env.MP_WEBHOOK_SECRET || '',
  },
  allowFakePayments: env.ALLOW_FAKE_PAYMENTS === '1' && env.NODE_ENV !== 'production',

  // IA: com GEMINI_API_KEY usa o Google Gemini (padrão Flash-Lite); senão, ANTHROPIC_API_KEY usa a Anthropic.
  // APYGEMINAI é o nome com que a chave foi cadastrada na Hostinger; vale igual a GEMINI_API_KEY.
  ai: {
    provider: (env.GEMINI_API_KEY || env.APYGEMINAI) ? 'gemini' : env.ANTHROPIC_API_KEY ? 'anthropic' : '',
    apiKey: (env.GEMINI_API_KEY || env.APYGEMINAI || env.ANTHROPIC_API_KEY || '').trim(),
    model: env.AI_MODEL || ((env.GEMINI_API_KEY || env.APYGEMINAI) ? 'gemini-3.5-flash-lite' : 'claude-haiku-5-5'),
    fallbackModel: env.AI_FALLBACK_MODEL || ((env.GEMINI_API_KEY || env.APYGEMINAI) ? 'gemini-3.1-flash-lite' : ''),
    dailyLimit: Number(env.AI_DAILY_LIMIT || 20),
  },

  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT || 465),
    user: env.SMTP_USER || '',
    password: env.SMTP_PASSWORD || '',
    from: env.MAIL_FROM || env.SMTP_USER || 'nao-responda@localhost',
  },
};

// Cada plano libera só os concursos da lista "contests". Os planos antigos (mensal e vitalício) são da Polícia Penal PE.
const plans = {
  mensal: { id: 'mensal', name: 'Plano mensal', price: 29.9, days: 30, installments: 1, contests: ['pppe'] },
  vitalicio: { id: 'vitalicio', name: 'Acesso vitalício', price: 37.0, days: null, installments: 12, contests: ['pppe'] },
  pmsp_vitalicio: { id: 'pmsp_vitalicio', name: 'PM-SP · acesso vitalício', price: 0, days: null, installments: 12, contests: ['pmsp'] },
  completo: { id: 'completo', name: 'Plano Completo (PP-PE + PM-SP)', price: 0, days: null, installments: 12, contests: ['pppe', 'pmsp'] },
  // Teste grátis de 24h (criado pelo próprio cadastro em /pm-sp/teste) e adicional de redação (não libera concurso sozinho).
  pmsp_trial: { id: 'pmsp_trial', name: 'PM-SP · teste grátis 24h', price: 0, days: 1, installments: 1, contests: ['pmsp'], trial: true },
  pmsp_redacao_turbo: { id: 'pmsp_redacao_turbo', name: 'Redação Turbo (PM-SP)', price: 19.9, days: null, installments: 1, contests: [] },
};

function plansFor(contest) {
  return Object.values(plans).filter((p) => p.contests.includes(contest)).map((p) => p.id);
}

module.exports = { config, plans, plansFor };
