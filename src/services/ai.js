'use strict';

// IA: explicação do erro, com cache por questão + alternativa e limite diário por aluno.
const db = require('../db');
const { config } = require('../config');
const { dayKey } = require('./stats');

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function enabled() {
  return Boolean(config.ai.apiKey);
}

async function callModel(system, user, maxTokens = 500) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.ai.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.ai.model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`IA respondeu ${res.status}`);
  const data = await res.json();
  return (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
}

async function usageToday(userId) {
  const row = await db.get('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?', [userId, dayKey()]);
  return row ? Number(row.count) : 0;
}

async function bumpUsage(userId) {
  const day = dayKey();
  const res = await db.run('UPDATE ai_usage SET count = count + 1 WHERE user_id = ? AND day = ?', [userId, day]);
  if (!res.changes) await db.insertIgnore('ai_usage', { user_id: userId, day, count: 1 });
}

// Retorna { text, cached } ou { error }.
async function explainError(userId, q, chosen) {
  const cached = await db.get('SELECT text FROM ai_explanations WHERE question_id = ? AND chosen = ?', [q.id, chosen]);
  if (cached) return { text: cached.text, cached: true };
  if (!enabled()) return { error: 'A explicação personalizada da IA ainda não foi ativada.' };
  if ((await usageToday(userId)) >= config.ai.dailyLimit) {
    return { error: `Você usou as ${config.ai.dailyLimit} explicações da IA de hoje. Amanhã tem mais.` };
  }
  const opts = JSON.parse(q.options);
  const system =
    'Você é um professor de concursos policiais no Brasil. Explique em português simples, em no máximo 120 palavras, ' +
    'por que a alternativa marcada pelo aluno está errada e por que o gabarito está certo, citando o artigo de lei quando houver. ' +
    'Termine com uma dica curta de prova. Não invente artigos; se não tiver certeza do número do artigo, não cite número. Sem markdown.';
  const prompt =
    `Questão (${q.topic}):\n${q.statement}\n\n` +
    opts.map((o, i) => `${LETTERS[i]}) ${o}`).join('\n') +
    `\n\nGabarito oficial do banco: ${LETTERS[q.correct]}.\nComentário do professor: ${q.explanation}\n` +
    `O aluno marcou: ${LETTERS[chosen]}.`;
  try {
    const text = await callModel(system, prompt, 400);
    await bumpUsage(userId);
    if (text) await db.insertIgnore('ai_explanations', { question_id: q.id, chosen, text, created_at: Date.now() });
    return { text, cached: false };
  } catch (e) {
    console.error('IA falhou:', e.message);
    return { error: 'A IA não respondeu agora. Tente de novo em instantes.' };
  }
}

// Rascunho de questão para o painel do administrador (sempre entra como rascunho).
async function draftQuestion(subjectName, topic, baseText) {
  if (!enabled()) throw new Error('Configure ANTHROPIC_API_KEY para gerar rascunhos.');
  const system =
    'Você cria questões inéditas de múltipla escolha para o concurso da Polícia Penal de Pernambuco (banca Cebraspe, 5 alternativas, uma correta). ' +
    'Baseie-se SOMENTE no texto fornecido. Responda apenas com JSON válido no formato ' +
    '{"statement": string, "options": [5 strings], "correct": número de 0 a 4, "explanation": string}.';
  const prompt = `Disciplina: ${subjectName}\nAssunto: ${topic}\nTexto-base:\n${baseText}`;
  const text = await callModel(system, prompt, 900);
  const jsonText = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  const data = JSON.parse(jsonText);
  if (!data.statement || !Array.isArray(data.options) || data.options.length !== 5 || !(data.correct >= 0 && data.correct <= 4)) {
    throw new Error('A IA devolveu um formato inválido. Tente de novo.');
  }
  return data;
}

module.exports = { enabled, explainError, draftQuestion, usageToday, LETTERS };
