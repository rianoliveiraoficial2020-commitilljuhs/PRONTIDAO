'use strict';

// IA: explicação do erro, com cache por questão + alternativa e limite diário por aluno.
const db = require('../db');
const { config } = require('../config');
const { dayKey } = require('./stats');

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

// Pontos que a IA costuma confundir em execução penal; entram no prompt do tutor e da explicação de erros.
const FACTS =
  'Fatos que você deve respeitar: a falta grave interrompe o prazo para progressão de regime (Súmula 534 do STJ), ' +
  'mas NÃO interrompe o prazo para livramento condicional (Súmula 441), nem para indulto e comutação (Súmula 535); ' +
  'ela pode gerar regressão e a revogação de até 1/3 dos dias remidos (art. 127 da LEP). ' +
  'As faltas leves e médias são definidas pela legislação local (art. 49 da LEP); as graves, pela LEP (art. 50). ' +
  'Após a Lei 14.843/2024, a saída temporária ficou restrita a estudo, e a progressão exige exame criminológico. ' +
  'O feminicídio é crime autônomo (art. 121-A do CP, Lei 14.994/2024, pena de 20 a 40 anos).';

function enabled() {
  return Boolean(config.ai.apiKey);
}

// O Gemini exige que a conversa comece e termine com o aluno e que os papéis se alternem.
function geminiContents(messages) {
  const out = [];
  for (const m of messages) {
    const role = m.role === 'assistant' ? 'model' : 'user';
    if (!out.length && role === 'model') continue;
    const last = out[out.length - 1];
    const imgs = (m.images || []).map((im) => ({ inlineData: { mimeType: im.mime, data: im.data } }));
    if (last && last.role === role && !imgs.length) last.parts[last.parts.length - 1].text += '\n\n' + m.content;
    else out.push({ role, parts: [...imgs, { text: m.content }] });
  }
  while (out.length && out[out.length - 1].role === 'model') out.pop();
  return out;
}

async function geminiCall(model, system, messages, { maxTokens, timeoutMs, json }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': config.ai.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: geminiContents(messages),
      generationConfig: { maxOutputTokens: maxTokens, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const err = new Error(`IA (${model}) respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`);
    err.retryable = [429, 500, 503].includes(res.status);
    throw err;
  }
  const data = await res.json();
  const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  return parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('\n').trim();
}

// Chamada única à IA, para Gemini ou Anthropic. messages: [{ role: 'user'|'assistant', content }].
async function chat(system, messages, { maxTokens = 500, timeoutMs = 30000, json = false } = {}) {
  if (config.ai.provider === 'gemini') {
    // Se o modelo estiver sobrecarregado (429/500/503), tenta de novo e depois usa o modelo reserva.
    const models = [config.ai.model, config.ai.model, config.ai.fallbackModel].filter(Boolean);
    let lastErr;
    for (let i = 0; i < models.length; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 1200));
      try {
        return await geminiCall(models[i], system, messages, { maxTokens, timeoutMs, json });
      } catch (e) {
        lastErr = e;
        if (!e.retryable) break;
      }
    }
    throw lastErr;
  }
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': config.ai.apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: config.ai.model, max_tokens: maxTokens, system,
      messages: messages.map((m) => (m.images && m.images.length
        ? { role: m.role, content: [...m.images.map((im) => ({ type: 'image', source: { type: 'base64', media_type: im.mime, data: im.data } })), { type: 'text', text: m.content }] }
        : { role: m.role, content: m.content })),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`IA respondeu ${res.status}`);
  const data = await res.json();
  return (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
}

function callModel(system, user, maxTokens = 500, timeoutMs = 30000, json = false, images = []) {
  return chat(system, [{ role: 'user', content: user, images }], { maxTokens, timeoutMs, json });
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
    'Termine com uma dica curta de prova. Não invente artigos; se não tiver certeza do número do artigo, não cite número. Sem markdown. ' + FACTS;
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
  if (!enabled()) throw new Error('Configure GEMINI_API_KEY para gerar rascunhos.');
  const system =
    'Você cria questões inéditas de múltipla escolha para o concurso da Polícia Penal de Pernambuco (banca Cebraspe, 5 alternativas, uma correta). ' +
    'Baseie-se SOMENTE no texto fornecido. Responda apenas com JSON válido no formato ' +
    '{"statement": string, "options": [5 strings], "correct": número de 0 a 4, "explanation": string}.';
  const prompt = `Disciplina: ${subjectName}\nAssunto: ${topic}\nTexto-base:\n${baseText}`;
  const text = await callModel(system, prompt, 1200, 30000, true);
  const jsonText = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  const data = JSON.parse(jsonText);
  if (!data.statement || !Array.isArray(data.options) || data.options.length !== 5 || !(data.correct >= 0 && data.correct <= 4)) {
    throw new Error('A IA devolveu um formato inválido. Tente de novo.');
  }
  return data;
}

// Tutor: conversa curta com contexto do desempenho do aluno.
async function tutorReply(userId, contextText, history) {
  if (!enabled()) return { error: 'O tutor com IA ainda não foi ativado pela administração.' };
  if ((await usageToday(userId)) >= config.ai.dailyLimit) {
    return { error: `Você usou as ${config.ai.dailyLimit} interações com a IA de hoje. Amanhã tem mais.` };
  }
  const system =
    'Você é o tutor da Operação Aprovação, plataforma de preparação para o concurso da Polícia Penal de Pernambuco (banca Cebraspe). ' +
    'Fale em português do Brasil, de forma direta, acolhedora e curta (no máximo 150 palavras). ' +
    'Explique matérias do edital (Execução Penal, Direito Penal, Processo Penal, Constitucional, Administrativo, Legislação Especial, Direitos Humanos, Português) ' +
    'e ajude o aluno a organizar o estudo usando os dados abaixo. Cite artigos de lei só quando tiver certeza; se não souber, diga que não tem certeza. ' +
    'Não invente datas, notas de corte ou regras do edital. Se o aluno demonstrar sofrimento emocional sério, acolha e sugira procurar alguém de confiança ou o CVV (188). Sem markdown. ' + FACTS + '\n\n' +
    'Dados do aluno:\n' + contextText;
  const messages = history.map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }));
  try {
    const text = await chat(system, messages, { maxTokens: 500 });
    await bumpUsage(userId);
    return { text };
  } catch (e) {
    console.error('Tutor falhou:', e.message);
    return { error: 'O tutor não respondeu agora. Tente de novo em instantes.' };
  }
}

// Correção de redação: devolve notas por critério, erros e sugestões.
// Com photo ({ mime, data }), a IA primeiro transcreve o manuscrito e devolve a transcrição junto.
async function correctEssay(theme, text, photo) {
  if (!enabled()) throw new Error('IA desativada');
  const fromPhoto = Boolean(photo);
  const system =
    'Você corrige redações dissertativo-argumentativas de concurso público (Polícia Penal PE, banca Cebraspe, até 30 linhas). ' +
    'Avalie com rigor e justiça, em português do Brasil. ' +
    (fromPhoto
      ? 'A redação vem em FOTO de texto escrito à mão. Primeiro transcreva o texto exatamente como está escrito, sem corrigir nada, mantendo os erros e os parágrafos. ' +
        'Palavra que não der para ler vira [ilegível]. Se a foto não mostrar uma redação ou estiver ilegível na maior parte, responda {"ilegivel": true}. '
      : '') +
    'Responda SOMENTE com JSON válido no formato: ' +
    (fromPhoto ? '{"transcricao": string, ' : '{') +
    '"conteudo": número de 0 a 4, "estrutura": número de 0 a 3, "lingua": número de 0 a 3, "resumo": string curta, ' +
    '"erros": [{"trecho": string copiada do texto' + (fromPhoto ? ' transcrito' : '') + ', "correcao": string, "tipo": "Gramática"|"Ortografia"|"Concordância"|"Regência"|"Pontuação"|"Coesão", "explicacao": string}], ' +
    '"melhorias": [3 strings com ajustes concretos para a próxima redação]}. ' +
    'Liste até 8 erros reais; não invente erros' + (fromPhoto ? ' e não marque como erro o que for só dúvida de leitura da letra' : '') + '. Use meio ponto quando fizer sentido.';
  const prompt = fromPhoto ? `Tema: ${theme}\n\nA foto da redação do aluno está anexada.` : `Tema: ${theme}\n\nTexto do aluno:\n${text}`;
  const out = await callModel(system, prompt, fromPhoto ? 6000 : 4000, 90000, true, fromPhoto ? [photo] : []);
  const data = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1));
  if (fromPhoto && (data.ilegivel || !String(data.transcricao || '').trim())) return { ilegivel: true };
  const clamp = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));
  return {
    ...(fromPhoto ? { transcricao: String(data.transcricao).trim().slice(0, 6000), fromPhoto: true } : {}),
    conteudo: clamp(data.conteudo, 4),
    estrutura: clamp(data.estrutura, 3),
    lingua: clamp(data.lingua, 3),
    resumo: String(data.resumo || ''),
    erros: Array.isArray(data.erros) ? data.erros.slice(0, 8).map((e) => ({ trecho: String(e.trecho || ''), correcao: String(e.correcao || ''), tipo: String(e.tipo || ''), explicacao: String(e.explicacao || '') })) : [],
    melhorias: Array.isArray(data.melhorias) ? data.melhorias.slice(0, 3).map(String) : [],
  };
}

// ---------- PM-SP (Soldado PM de 2ª Classe, VUNESP): mesmas funções, com o contexto deste concurso ----------
const PMSP_CONTEXT =
  'Concurso: Soldado PM de 2ª Classe da Polícia Militar do Estado de São Paulo, banca VUNESP, edital DP-4/321/26. ' +
  'Prova objetiva com 60 questões de 5 alternativas: Língua Portuguesa (20), Matemática (15), Conhecimentos Gerais (15), ' +
  'Noções Básicas de Informática (5) e Noções de Administração Pública (5: Constituição Federal, Constituição do Estado de SP e Lei de Acesso à Informação). ' +
  'Mínimo de 30 pontos na objetiva. Redação dissertativo-argumentativa de até 30 linhas, nota de 0 a 40, mínimo 20. Depois vêm exames de saúde, TAF e outras etapas.';

async function explainErrorPmsp(userId, q, chosen) {
  const cached = await db.get('SELECT text FROM ai_explanations WHERE question_id = ? AND chosen = ?', [q.id, chosen]);
  if (cached) return { text: cached.text, cached: true };
  if (!enabled()) return { error: 'A explicação personalizada da IA ainda não foi ativada.' };
  if ((await usageToday(userId)) >= config.ai.dailyLimit) {
    return { error: `Você usou as ${config.ai.dailyLimit} explicações da IA de hoje. Amanhã tem mais.` };
  }
  const opts = JSON.parse(q.options);
  const system =
    'Você é um professor de concursos da PM-SP (banca VUNESP). Explique em português simples, em no máximo 120 palavras, ' +
    'por que a alternativa marcada pelo aluno está errada e por que o gabarito está certo. Em matemática, mostre a conta passo a passo. ' +
    'Cite artigo de lei só se tiver certeza. Termine com uma dica curta de prova. Sem markdown. ' + PMSP_CONTEXT;
  const prompt =
    `Questão (${q.topic}):\n${q.statement}\n\n` +
    opts.map((o, i) => `${LETTERS[i]}) ${o}`).join('\n') +
    `\n\nGabarito do banco: ${LETTERS[q.correct]}.\nComentário do professor: ${q.explanation}\nO aluno marcou: ${LETTERS[chosen]}.`;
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

async function tutorReplyPmsp(userId, contextText, history) {
  if (!enabled()) return { error: 'O tutor com IA ainda não foi ativado pela administração.' };
  if ((await usageToday(userId)) >= config.ai.dailyLimit) {
    return { error: `Você usou as ${config.ai.dailyLimit} interações com a IA de hoje. Amanhã tem mais.` };
  }
  const system =
    'Você é o tutor da Operação Aprovação PM-SP, plataforma de preparação para o concurso de Soldado da Polícia Militar de São Paulo. ' +
    'Fale em português do Brasil, de forma direta, acolhedora e curta (no máximo 150 palavras). ' +
    'Explique as matérias do edital, resolva contas passo a passo, dê dicas de redação e de TAF, e ajude o aluno a organizar o estudo usando os dados abaixo. ' +
    'Não invente datas, notas de corte nem regras do edital que não estejam aqui; se não souber, diga que não tem certeza e indique conferir o edital. ' +
    'Se o aluno demonstrar sofrimento emocional sério, acolha e sugira procurar alguém de confiança ou o CVV (188). Sem markdown. ' +
    PMSP_CONTEXT + '\n\nDados do aluno:\n' + contextText;
  const messages = history.map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }));
  try {
    const text = await chat(system, messages, { maxTokens: 500 });
    await bumpUsage(userId);
    return { text };
  } catch (e) {
    console.error('Tutor PM-SP falhou:', e.message);
    return { error: 'O tutor não respondeu agora. Tente de novo em instantes.' };
  }
}

// Redação PM-SP: quatro critérios de 0 a 10 (total de 0 a 40), como estimativa.
async function correctEssayPmsp(theme, text, photo) {
  if (!enabled()) throw new Error('IA desativada');
  const fromPhoto = Boolean(photo);
  const system =
    'Você corrige redações dissertativo-argumentativas do concurso de Soldado da PM-SP (banca VUNESP, até 30 linhas, nota de 0 a 40). ' +
    'Avalie com rigor e justiça, em português do Brasil. Fuga total ao tema, menos de 8 linhas autorais ou cópia dos textos de apoio levam nota zero. ' +
    (fromPhoto
      ? 'A redação vem em FOTO de texto escrito à mão. Primeiro transcreva o texto exatamente como está escrito, sem corrigir nada, mantendo os erros e os parágrafos. ' +
        'Palavra que não der para ler vira [ilegível]. Se a foto não mostrar uma redação ou estiver ilegível na maior parte, responda {"ilegivel": true}. '
      : '') +
    'Responda SOMENTE com JSON válido no formato: ' +
    (fromPhoto ? '{"transcricao": string, ' : '{') +
    '"tema": número de 0 a 10, "estrutura": número de 0 a 10, "coesao": número de 0 a 10, "lingua": número de 0 a 10, "resumo": string curta, ' +
    '"erros": [{"trecho": string copiada do texto' + (fromPhoto ? ' transcrito' : '') + ', "correcao": string, "tipo": "Gramática"|"Ortografia"|"Concordância"|"Regência"|"Pontuação"|"Coesão", "explicacao": string}], ' +
    '"melhorias": [3 strings com ajustes concretos para a próxima redação]}. ' +
    'tema = adequação ao tema e à proposta; estrutura = tipo dissertativo-argumentativo e organização em parágrafos; coesao = coesão e coerência; lingua = norma-padrão. ' +
    'Liste até 8 erros reais; não invente erros' + (fromPhoto ? ' e não marque como erro o que for só dúvida de leitura da letra' : '') + '.';
  const prompt = fromPhoto ? `Tema: ${theme}\n\nA foto da redação do aluno está anexada.` : `Tema: ${theme}\n\nTexto do aluno:\n${text}`;
  const out = await callModel(system, prompt, fromPhoto ? 6000 : 4000, 90000, true, fromPhoto ? [photo] : []);
  const data = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1));
  if (fromPhoto && (data.ilegivel || !String(data.transcricao || '').trim())) return { ilegivel: true };
  const clamp = (v) => Math.max(0, Math.min(10, Number(v) || 0));
  return {
    ...(fromPhoto ? { transcricao: String(data.transcricao).trim().slice(0, 6000), fromPhoto: true } : {}),
    tema: clamp(data.tema),
    estrutura: clamp(data.estrutura),
    coesao: clamp(data.coesao),
    lingua: clamp(data.lingua),
    resumo: String(data.resumo || ''),
    erros: Array.isArray(data.erros) ? data.erros.slice(0, 8).map((e) => ({ trecho: String(e.trecho || ''), correcao: String(e.correcao || ''), tipo: String(e.tipo || ''), explicacao: String(e.explicacao || '') })) : [],
    melhorias: Array.isArray(data.melhorias) ? data.melhorias.slice(0, 3).map(String) : [],
  };
}

module.exports = { enabled, explainError, draftQuestion, usageToday, tutorReply, correctEssay, explainErrorPmsp, tutorReplyPmsp, correctEssayPmsp, LETTERS };
