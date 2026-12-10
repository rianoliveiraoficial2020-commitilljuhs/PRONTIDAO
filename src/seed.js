'use strict';

// Disciplinas do edital da Polícia Penal PE 2026 e um conjunto inicial de questões inéditas,
// escritas a partir do texto de lei. Todas devem ser revisadas pelo administrador antes do lançamento.
const crypto = require('node:crypto');
const db = require('./db');

const SUBJECTS = [
  ['portugues', 'Língua Portuguesa', 'gerais', 3, 1],
  ['etica', 'Ética no Serviço Público', 'gerais', 1, 2],
  ['leg_estadual', 'Legislação Estadual', 'gerais', 1, 3],
  ['informatica', 'Noções de Informática', 'gerais', 1, 4],
  ['administrativo', 'Direito Administrativo', 'especificos', 2, 5],
  ['constitucional', 'Direito Constitucional', 'especificos', 3, 6],
  ['penal', 'Direito Penal', 'especificos', 3, 7],
  ['processo_penal', 'Direito Processual Penal', 'especificos', 2, 8],
  ['leg_especial', 'Legislação Especial', 'especificos', 2, 9],
  ['execucao_penal', 'Execução Penal', 'especificos', 3, 10],
  ['direitos_humanos', 'Direitos Humanos e Participação Social', 'especificos', 1, 11],
];

const SOURCE = 'Inédita Operação Aprovação · conteúdo inicial (revisar)';

// [subject, topic, statement, [A..E], correctIndex, explanation]
const QUESTIONS = [
  ['constitucional', 'Art. 5º, XI · inviolabilidade do domicílio',
    'De acordo com a Constituição Federal, a casa é asilo inviolável do indivíduo. Sem consentimento do morador, nela é possível entrar:',
    ['a qualquer hora, por determinação de autoridade policial.',
      'em caso de flagrante delito ou desastre, para prestar socorro, ou, durante o dia, por determinação judicial.',
      'somente durante a noite, por determinação judicial.',
      'apenas com mandado judicial, em qualquer situação.',
      'em nenhuma hipótese.'], 1,
    'O art. 5º, XI, lista as exceções: flagrante delito, desastre e prestação de socorro (a qualquer hora) e determinação judicial, que só pode ser cumprida durante o dia.'],
  ['constitucional', 'Art. 5º, XLVII · penas proibidas',
    'Segundo a Constituição Federal, a pena de morte:',
    ['é vedada em qualquer hipótese.',
      'é admitida para crimes hediondos.',
      'é admitida em caso de guerra declarada.',
      'é admitida para crimes contra a vida, por decisão do júri.',
      'pode ser instituída por lei complementar.'], 2,
    'O art. 5º, XLVII, "a", proíbe a pena de morte, salvo em caso de guerra declarada. Também são vedadas penas de caráter perpétuo, de trabalhos forçados, de banimento e cruéis.'],
  ['constitucional', 'Art. 5º, LXIII · direitos do preso',
    'Conforme a Constituição Federal, o preso será informado de seus direitos, entre os quais:',
    ['o de permanecer calado, assegurada a assistência da família e de advogado.',
      'o de ser solto após 24 horas, independentemente de decisão judicial.',
      'o de escolher o estabelecimento penal em que ficará.',
      'o de não ser identificado criminalmente em nenhuma hipótese.',
      'o de responder ao processo em liberdade em qualquer crime.'], 0,
    'O art. 5º, LXIII, garante ao preso o direito de permanecer calado e a assistência da família e de advogado.'],
  ['constitucional', 'Art. 5º, XLIX · integridade do preso',
    'De acordo com o art. 5º da Constituição Federal, aos presos é assegurado:',
    ['o direito de votar em qualquer situação processual.',
      'o respeito à integridade física e moral.',
      'a progressão automática de regime após um sexto da pena.',
      'a substituição da prisão por multa.',
      'o cumprimento da pena em sua residência.'], 1,
    'O inciso XLIX do art. 5º assegura aos presos o respeito à integridade física e moral.'],
  ['constitucional', 'Art. 5º, LXI · hipóteses de prisão',
    'Segundo a Constituição Federal, ressalvados os casos de transgressão militar ou crime propriamente militar, ninguém será preso senão:',
    ['por ordem de qualquer autoridade policial.',
      'em flagrante delito ou por ordem escrita e fundamentada de autoridade judiciária competente.',
      'após o trânsito em julgado da sentença condenatória.',
      'por ordem verbal do juiz competente.',
      'mediante requisição do Ministério Público.'], 1,
    'O art. 5º, LXI, admite prisão apenas em flagrante delito ou por ordem escrita e fundamentada de autoridade judiciária competente, com a ressalva dos casos militares.'],
  ['constitucional', 'Art. 5º, XLVIII · estabelecimentos distintos',
    'Conforme a Constituição Federal, a pena será cumprida em estabelecimentos distintos, de acordo com:',
    ['a renda e a escolaridade do apenado.',
      'a natureza do delito, a idade e o sexo do apenado.',
      'o tempo de pena e a vontade do apenado.',
      'a religião e a naturalidade do apenado.',
      'a gravidade do crime e o número de condenações apenas.'], 1,
    'O art. 5º, XLVIII, determina a separação por natureza do delito, idade e sexo do apenado.'],

  ['penal', 'Art. 1º · legalidade',
    'O art. 1º do Código Penal estabelece que:',
    ['não há crime sem lei anterior que o defina, nem pena sem prévia cominação legal.',
      'a lei penal retroage sempre, inclusive para prejudicar o réu.',
      'o costume pode criar crimes, desde que reiterado.',
      'medida provisória pode definir crimes em caso de urgência.',
      'o juiz pode criar tipos penais por analogia.'], 0,
    'O art. 1º do CP traz os princípios da legalidade e da anterioridade: crime e pena dependem de lei anterior.'],
  ['penal', 'Art. 4º · tempo do crime',
    'Quanto ao tempo do crime, o Código Penal considera praticado o crime:',
    ['no momento em que o resultado se produz.',
      'no momento da ação ou omissão, ainda que outro seja o momento do resultado.',
      'no momento em que a autoridade toma conhecimento do fato.',
      'no momento da denúncia.',
      'no lugar onde a ação foi planejada.'], 1,
    'O art. 4º do CP adota a teoria da atividade: vale o momento da ação ou omissão.'],
  ['penal', 'Art. 23 · excludentes de ilicitude',
    'Segundo o art. 23 do Código Penal, NÃO há crime quando o agente pratica o fato:',
    ['por motivo de relevante valor social.',
      'sob violenta emoção.',
      'em estado de necessidade, em legítima defesa, em estrito cumprimento de dever legal ou no exercício regular de direito.',
      'em estado de embriaguez voluntária.',
      'por erro sobre a pessoa.'], 2,
    'O art. 23 lista as excludentes de ilicitude: estado de necessidade, legítima defesa, estrito cumprimento de dever legal e exercício regular de direito.'],
  ['penal', 'Art. 27 · menores de 18 anos',
    'Nos termos do Código Penal, os menores de 18 anos:',
    ['respondem pelo crime com pena reduzida.',
      'são penalmente inimputáveis, ficando sujeitos às normas da legislação especial.',
      'respondem normalmente se tiverem mais de 16 anos.',
      'só são inimputáveis em crimes de menor potencial ofensivo.',
      'cumprem pena em estabelecimento comum separado.'], 1,
    'O art. 27 do CP declara os menores de 18 anos penalmente inimputáveis; eles se sujeitam à legislação especial (ECA).'],
  ['penal', 'Art. 14 · tentativa',
    'Diz-se o crime tentado quando:',
    ['o agente desiste voluntariamente de prosseguir na execução.',
      'iniciada a execução, não se consuma por circunstâncias alheias à vontade do agente.',
      'o agente apenas planeja o crime.',
      'o resultado ocorre por culpa.',
      'o meio empregado é absolutamente ineficaz.'], 1,
    'O art. 14, II, define a tentativa. A desistência voluntária (letra A) e o crime impossível (letra E) são institutos diferentes.'],
  ['penal', 'Art. 33 · regimes de pena',
    'Segundo o Código Penal, o regime semiaberto é a execução da pena em:',
    ['estabelecimento de segurança máxima ou média.',
      'colônia agrícola, industrial ou estabelecimento similar.',
      'casa de albergado ou estabelecimento adequado.',
      'residência do condenado, com monitoramento.',
      'cadeia pública.'], 1,
    'O art. 33, § 1º: fechado em segurança máxima ou média; semiaberto em colônia agrícola, industrial ou similar; aberto em casa de albergado.'],

  ['processo_penal', 'Art. 301 · quem pode prender em flagrante',
    'De acordo com o Código de Processo Penal, em relação a quem for encontrado em flagrante delito:',
    ['somente a autoridade policial pode efetuar a prisão.',
      'qualquer do povo poderá e as autoridades policiais e seus agentes deverão prendê-lo.',
      'apenas o juiz pode determinar a prisão.',
      'qualquer pessoa é obrigada a efetuar a prisão.',
      'a prisão depende de mandado expedido em até 24 horas.'], 1,
    'O art. 301 do CPP trata do flagrante facultativo (qualquer do povo poderá) e obrigatório (autoridades policiais e seus agentes deverão).'],
  ['processo_penal', 'Art. 10 · prazo do inquérito',
    'Segundo o art. 10 do CPP, o inquérito policial deverá terminar, se o indiciado estiver preso em flagrante ou preventivamente, no prazo de:',
    ['5 dias.', '10 dias.', '15 dias.', '30 dias.', '60 dias.'], 1,
    'Preso: 10 dias. Solto: 30 dias (art. 10 do CPP).'],
  ['processo_penal', 'Art. 10 · inquérito com indiciado solto',
    'Estando o indiciado solto, o prazo para conclusão do inquérito policial previsto no art. 10 do CPP é de:',
    ['10 dias.', '15 dias.', '20 dias.', '30 dias.', '90 dias.'], 3,
    'Com o indiciado solto, o prazo do art. 10 é de 30 dias, que pode ser prorrogado pelo juiz quando o caso for de difícil elucidação.'],

  ['execucao_penal', 'Art. 1º · objetivo da execução',
    'Segundo a Lei de Execução Penal (Lei nº 7.210/1984), a execução penal tem por objetivo:',
    ['punir o condenado de forma proporcional à gravidade do crime cometido.',
      'efetivar as disposições de sentença ou decisão criminal e proporcionar condições para a harmônica integração social do condenado e do internado.',
      'garantir exclusivamente a segurança da sociedade durante o cumprimento da pena.',
      'substituir a pena privativa de liberdade por penas alternativas sempre que possível.',
      'assegurar a ressocialização do condenado, vedada a aplicação de sanções disciplinares.'], 1,
    'O art. 1º da LEP tem dois objetivos: cumprir a decisão criminal e dar condições para a integração social do condenado e do internado.'],
  ['execucao_penal', 'Art. 11 · formas de assistência',
    'A Lei de Execução Penal prevê assistência ao preso e ao internado. NÃO está entre as formas de assistência listadas no art. 11:',
    ['material.', 'jurídica.', 'religiosa.', 'financeira.', 'educacional.'], 3,
    'O art. 11 lista assistência material, à saúde, jurídica, educacional, social e religiosa. Não há assistência "financeira".'],
  ['execucao_penal', 'Art. 29 · remuneração do trabalho',
    'Conforme a LEP, o trabalho do preso será remunerado, não podendo a remuneração ser inferior a:',
    ['metade do salário mínimo.', '2/3 do salário mínimo.', '3/4 do salário mínimo.', 'um salário mínimo.', '1/3 do salário mínimo.'], 2,
    'O art. 29 da LEP fixa a remuneração mínima em 3/4 do salário mínimo.'],
  ['execucao_penal', 'Art. 126 · remição pelo trabalho',
    'Pela remição prevista na LEP, o condenado em regime fechado ou semiaberto pode descontar 1 dia de pena a cada:',
    ['2 dias de trabalho.', '3 dias de trabalho.', '4 dias de trabalho.', '5 dias de trabalho.', '7 dias de trabalho.'], 1,
    'O art. 126, § 1º, II, prevê 1 dia de pena a cada 3 dias de trabalho. Pelo estudo, é 1 dia a cada 12 horas de frequência escolar.'],
  ['execucao_penal', 'Art. 49 · classificação das faltas',
    'Segundo a Lei de Execução Penal, as faltas disciplinares classificam-se em:',
    ['simples e qualificadas.', 'leves, médias e graves.', 'culposas e dolosas.', 'administrativas e penais.', 'leves e gravíssimas.'], 1,
    'O art. 49 da LEP classifica as faltas disciplinares em leves, médias e graves.'],
  ['execucao_penal', 'Art. 102 · cadeia pública',
    'De acordo com a LEP, a cadeia pública destina-se ao recolhimento de:',
    ['condenados em regime fechado.', 'presos provisórios.', 'condenados em regime aberto.', 'submetidos a medida de segurança.', 'egressos.'], 1,
    'O art. 102 da LEP destina a cadeia pública aos presos provisórios. A penitenciária recebe condenados à reclusão em regime fechado (art. 87).'],

  ['administrativo', 'Art. 37 · princípios expressos',
    'NÃO é princípio expresso no caput do art. 37 da Constituição Federal:',
    ['legalidade.', 'impessoalidade.', 'razoabilidade.', 'publicidade.', 'eficiência.'], 2,
    'O caput do art. 37 traz legalidade, impessoalidade, moralidade, publicidade e eficiência (LIMPE). Razoabilidade é princípio implícito.'],
  ['administrativo', 'Atributos do ato administrativo',
    'O atributo que permite à Administração executar suas próprias decisões, sem precisar recorrer previamente ao Poder Judiciário, é a:',
    ['presunção de legitimidade.', 'tipicidade.', 'autoexecutoriedade.', 'imperatividade.', 'discricionariedade.'], 2,
    'A autoexecutoriedade permite executar o ato diretamente. A imperatividade impõe obrigações a terceiros; a presunção de legitimidade faz o ato ser tido como válido até prova em contrário.'],

  ['portugues', 'Crase',
    'Assinale a frase em que o acento indicativo de crase está empregado corretamente.',
    ['Ele começou à trabalhar cedo.', 'Entreguei o relatório à diretora.', 'Fomos à pé até a unidade.', 'Refiro-me à você.', 'Chegamos à uma conclusão.'], 1,
    'Há crase em "à diretora": preposição "a" (entregar a alguém) + artigo "a". Não há crase antes de verbo, de palavra masculina ("pé"), de pronome de tratamento como "você" nem de "uma" (fora da indicação de horas).'],
  ['portugues', 'Concordância · verbo haver',
    'Assinale a frase que está de acordo com a norma-padrão.',
    ['Haviam muitos candidatos inscritos.', 'Fazem três anos que estudo para concursos.', 'Houve muitas dúvidas durante a aula.', 'Devem haver vagas suficientes.', 'Existe muitos detalhes no edital.'], 2,
    '"Haver" no sentido de existir e "fazer" indicando tempo são impessoais: ficam no singular, e o auxiliar acompanha ("deve haver"). Já "existir" concorda com o sujeito: "existem muitos detalhes".'],
  ['portugues', 'Regência verbal',
    'Assinale a opção em que a regência verbal segue a norma-padrão.',
    ['Prefiro estudar do que trabalhar.', 'Obedeça o regulamento da unidade.', 'Assisti ao filme sobre o sistema prisional.', 'Ele aspira o cargo de policial penal.', 'Esqueci-me o nome do diretor.'], 2,
    '"Assistir" no sentido de ver pede a preposição "a": assisti ao filme. O correto nas demais seria: preferir algo a outra coisa, obedecer ao regulamento, aspirar ao cargo e esquecer-se do nome.'],

  ['direitos_humanos', 'DUDH · art. 5º',
    'Segundo a Declaração Universal dos Direitos Humanos (1948), ninguém será submetido:',
    ['a prisão, em nenhuma hipótese.', 'a tortura, nem a tratamento ou castigo cruel, desumano ou degradante.', 'a processo judicial sem advogado particular.', 'a trabalho remunerado.', 'a qualquer tipo de identificação.'], 1,
    'O art. 5º da DUDH proíbe a tortura e o tratamento ou castigo cruel, desumano ou degradante.'],
];

// Flashcards de lei seca: [disciplina, frente, verso]
const FLASHCARDS = [
  ['constitucional', 'CF, art. 5º, XI: em que casos se pode entrar na casa sem consentimento do morador?', 'Flagrante delito, desastre ou para prestar socorro (a qualquer hora); por determinação judicial, somente durante o dia.'],
  ['constitucional', 'CF, art. 5º, XLVII: quais penas são proibidas?', 'De morte (salvo guerra declarada), de caráter perpétuo, de trabalhos forçados, de banimento e cruéis.'],
  ['constitucional', 'CF, art. 5º, XLVIII: a pena é cumprida em estabelecimentos distintos de acordo com o quê?', 'Natureza do delito, idade e sexo do apenado.'],
  ['constitucional', 'CF, art. 5º, XLIX: o que é assegurado aos presos?', 'O respeito à integridade física e moral.'],
  ['constitucional', 'CF, art. 5º, LXI: quando alguém pode ser preso?', 'Em flagrante delito ou por ordem escrita e fundamentada de autoridade judiciária competente (salvo transgressão militar ou crime propriamente militar).'],
  ['constitucional', 'CF, art. 5º, LXII: a prisão deve ser comunicada a quem?', 'Imediatamente ao juiz competente e à família do preso ou à pessoa por ele indicada.'],
  ['constitucional', 'CF, art. 5º, LXIII: quais direitos o preso deve conhecer?', 'Entre outros, o de permanecer calado, com assistência da família e de advogado.'],
  ['constitucional', 'CF, art. 5º, LXIV: o preso tem direito a saber o quê?', 'A identificação dos responsáveis por sua prisão ou por seu interrogatório policial.'],
  ['constitucional', 'CF, art. 5º, LVII: até quando ninguém será considerado culpado?', 'Até o trânsito em julgado de sentença penal condenatória.'],
  ['constitucional', 'CF, art. 5º, XLIII: quais crimes são inafiançáveis e insuscetíveis de graça ou anistia?', 'Tortura, tráfico ilícito de entorpecentes e drogas afins, terrorismo e crimes hediondos.'],
  ['constitucional', 'CF, art. 5º, XLII: como a Constituição trata o racismo?', 'Crime inafiançável e imprescritível, sujeito à pena de reclusão.'],
  ['penal', 'CP, art. 1º: qual princípio está no art. 1º?', 'Legalidade e anterioridade: não há crime sem lei anterior que o defina, nem pena sem prévia cominação legal.'],
  ['penal', 'CP, art. 4º: qual teoria define o tempo do crime?', 'Teoria da atividade: momento da ação ou omissão, ainda que outro seja o momento do resultado.'],
  ['penal', 'CP, art. 23: quais são as excludentes de ilicitude?', 'Estado de necessidade, legítima defesa, estrito cumprimento de dever legal e exercício regular de direito.'],
  ['penal', 'CP, art. 27: menores de 18 anos são o quê?', 'Penalmente inimputáveis, sujeitos às normas da legislação especial.'],
  ['penal', 'CP, art. 14, II: o que é crime tentado?', 'Iniciada a execução, não se consuma por circunstâncias alheias à vontade do agente.'],
  ['penal', 'CP, art. 33, § 1º: onde se cumpre cada regime?', 'Fechado: segurança máxima ou média. Semiaberto: colônia agrícola, industrial ou similar. Aberto: casa de albergado ou estabelecimento adequado.'],
  ['execucao_penal', 'LEP, art. 1º: qual é o objetivo da execução penal?', 'Efetivar as disposições da sentença ou decisão criminal e proporcionar condições para a harmônica integração social do condenado e do internado.'],
  ['execucao_penal', 'LEP, art. 11: quais são as formas de assistência ao preso?', 'Material, à saúde, jurídica, educacional, social e religiosa.'],
  ['execucao_penal', 'LEP, art. 29: qual a remuneração mínima do trabalho do preso?', 'Não inferior a 3/4 do salário mínimo.'],
  ['execucao_penal', 'LEP, art. 126: como funciona a remição?', '1 dia de pena a cada 3 dias de trabalho; e 1 dia a cada 12 horas de frequência escolar, divididas em no mínimo 3 dias.'],
  ['execucao_penal', 'LEP, art. 49: como se classificam as faltas disciplinares?', 'Leves, médias e graves.'],
  ['execucao_penal', 'LEP, art. 87: a penitenciária se destina a quem?', 'Ao condenado à pena de reclusão, em regime fechado.'],
  ['execucao_penal', 'LEP, art. 91: a colônia agrícola, industrial ou similar se destina a quê?', 'Ao cumprimento da pena em regime semiaberto.'],
  ['execucao_penal', 'LEP, art. 93: a casa do albergado se destina a quê?', 'Ao cumprimento de pena privativa de liberdade em regime aberto e da pena de limitação de fim de semana.'],
  ['execucao_penal', 'LEP, art. 102: a cadeia pública se destina a quem?', 'Ao recolhimento de presos provisórios.'],
  ['processo_penal', 'CPP, art. 301: quem pode e quem deve prender em flagrante?', 'Qualquer do povo poderá; as autoridades policiais e seus agentes deverão.'],
  ['processo_penal', 'CPP, art. 10: prazos para concluir o inquérito policial?', '10 dias se o indiciado estiver preso; 30 dias se estiver solto.'],
  ['administrativo', 'CF, art. 37, caput: princípios expressos da Administração Pública?', 'Legalidade, impessoalidade, moralidade, publicidade e eficiência (LIMPE).'],
  ['direitos_humanos', 'DUDH, art. 5º: o que é proibido?', 'Submeter alguém a tortura ou a tratamento ou castigo cruel, desumano ou degradante.'],
];

async function seedCards() {
  const row = await db.get('SELECT COUNT(*) AS n FROM flashcards WHERE owner_id IS NULL');
  if (Number(row.n) > 0) return 0;
  const now = Date.now();
  let i = 0;
  for (const [subject, front, back] of FLASHCARDS) {
    await db.insert('flashcards', { id: crypto.randomUUID(), owner_id: null, subject_id: subject, front, back, created_at: now + i++ });
  }
  return i;
}

async function seedMaterials() {
  const { MATERIALS } = require('./content/materials');
  const now = Date.now();
  let i = 0;
  for (const m of MATERIALS) {
    await db.insertIgnore('materials', { id: m.id, subject_id: m.subject, title: m.title, body: m.body, minutes: m.minutes, sort: i++, status: 'published', updated_at: now });
  }
}

async function seedExtra() {
  const { QUESTIONS2, FLASHCARDS2, MATERIALS2 } = require('./content/extra');
  const now = Date.now();
  let i = 0;
  for (const [id, subject, topic, statement, options, correct, explanation] of QUESTIONS2) {
    await db.insertIgnore('questions', { id, subject_id: subject, topic, statement, options: JSON.stringify(options), correct, explanation, source: SOURCE, board: 'Formato Cebraspe PPPE', year: null, difficulty: 2, status: 'published', created_at: now + i, updated_at: now + i++ });
  }
  for (const [id, subject, front, back] of FLASHCARDS2) {
    await db.insertIgnore('flashcards', { id, owner_id: null, subject_id: subject, front, back, created_at: now + i++ });
  }
  let k = 100;
  for (const m of MATERIALS2) {
    await db.insertIgnore('materials', { id: m.id, subject_id: m.subject, title: m.title, body: m.body, minutes: m.minutes, sort: m.subject === 'estrategia' ? -10 + k++ - 100 : k++, status: 'published', updated_at: now });
  }
}

// Lote 3: banco adicional de questões inéditas. Entra uma vez por id; edições feitas no painel são preservadas.
async function seedQuestions3() {
  const { QUESTIONS3 } = require('./content/questoes3');
  const now = Date.now();
  let i = 0;
  for (const q of QUESTIONS3) {
    await db.insertIgnore('questions', {
      id: q.id, subject_id: q.subject, topic: q.topic, statement: q.statement,
      options: JSON.stringify(q.options), correct: q.correct, explanation: q.explanation,
      source: 'Inédita Operação Aprovação · banco 2026', board: 'Formato Cebraspe PPPE', year: null,
      difficulty: 2, status: 'published', created_at: now + i, updated_at: now + i++,
    });
  }
}

async function seed() {
  const n = await seedBase();
  await seedExtra(); // depois da base: a base só entra em banco vazio
  await seedQuestions3();
  await require('./services/pmsp-bank').seedPmspQuestions();
  return n;
}

async function seedBase() {
  await seedMaterials();
  // produto de 30 dias criado na Greenn: preenche se o campo foi salvo vazio
  await db.run("UPDATE settings SET v = ? WHERE k = 'greenn_ids_mensal' AND (v IS NULL OR v = '')", ['ymvygec, 502314, tYgFTV']);
  await db.run("UPDATE settings SET v = ? WHERE k = 'utmify_pixel_id' AND (v IS NULL OR v = '')", ['6b1071cb7fb402290400d865']);
  await db.run("UPDATE settings SET v = ? WHERE k = 'meta_pixel_id' AND (v IS NULL OR v = '')", ['2163809127866001']);
  await db.run("UPDATE settings SET v = ? WHERE k = 'greenn_checkout_mensal' AND (v IS NULL OR v = '' OR v LIKE '%ymvygec%')", ['https://payfast.greenn.com.br/z4at92r']);
  await db.run("UPDATE settings SET v = ? WHERE k = 'greenn_checkout_vitalicio' AND (v IS NULL OR v = '')", ['https://payfast.greenn.com.br/a65amjd']);
  // WhatsApp de atendimento: preenche uma vez se ainda estiver vazio (depois vale o que for salvo no painel)
  if (!(await db.get("SELECT v FROM settings WHERE k = 'wa_init'"))) {
    await db.run("UPDATE settings SET v = ? WHERE k = 'support_whatsapp' AND (v IS NULL OR v = '')", ['5555992188685']);
    await db.insert('settings', { k: 'wa_init', v: '1' });
  }
  // Oferta de R$ 37 (pagamento único) com 2 adicionais: aplica uma vez; depois vale o que for salvo no painel.
  if (!(await db.get("SELECT v FROM settings WHERE k = 'offer37_init'"))) {
    for (const [k, v] of [['offer_price', '37'], ['greenn_checkout_vitalicio', 'https://payfast.greenn.com.br/210137/offer/z7U5tL?b_id_1=5uagts6&b_offer_1=ctGA2f&b_id_2=hvz92c5&b_offer_2=XBBQs5'], ['offer_bump1', 'Mapas Mentais da Aprovação|19,90'], ['offer_bump2', 'Banco adicional de 300 questões|24,90']]) {
      if (await db.get('SELECT k FROM settings WHERE k = ?', [k])) await db.run('UPDATE settings SET v = ? WHERE k = ?', [v, k]);
      else await db.insert('settings', { k, v });
    }
    await db.insert('settings', { k: 'offer37_init', v: '1' });
  }
  // Administradores extras (além de ADMIN_EMAILS na Hostinger), pedidos pelo dono do app.
  for (const email of ['danielaraujo2015@hotmail.com']) {
    await db.run('UPDATE users SET is_admin = 1 WHERE LOWER(email) = ?', [email]);
  }
  // nome da marca mudou: atualiza a origem das questões já gravadas
  await db.run("UPDATE questions SET source = REPLACE(source, 'Prontidão', 'Operação Aprovação') WHERE source LIKE ?", ['%Prontid%']);
  await seedCards();
  const now = Date.now();
  for (const [id, name, area, weight, sort] of SUBJECTS) {
    await db.insertIgnore('subjects', { id, name, area, weight, sort });
  }
  const row = await db.get('SELECT COUNT(*) AS n FROM questions');
  if (Number(row.n) > 0) return 0;
  let n = 0;
  for (const [subject, topic, statement, options, correct, explanation] of QUESTIONS) {
    await db.insert('questions', {
      id: crypto.randomUUID(),
      subject_id: subject,
      topic,
      statement,
      options: JSON.stringify(options),
      correct,
      explanation,
      source: SOURCE,
      board: 'Formato Cebraspe PPPE',
      year: null,
      difficulty: 2,
      status: 'published',
      created_at: now + n,
      updated_at: now + n,
    });
    n += 1;
  }
  return n;
}

module.exports = { seed, SUBJECTS };
