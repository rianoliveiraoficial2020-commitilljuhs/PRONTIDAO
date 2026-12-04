'use strict';

// Resumos iniciais de cada disciplina. Formato simples:
//   ## Subtítulo      - item de lista      ! destaque "cai muito"      ? dica      **negrito**
// Linhas em branco separam parágrafos. Entram no banco só uma vez (o admin pode editar depois).

const MATERIALS = [
  // ---------------- EXECUÇÃO PENAL ----------------
  {
    id: 'lep-1-objetivo',
    subject: 'execucao_penal',
    title: 'LEP: objetivo, princípios e assistência ao preso',
    minutes: 8,
    body: `A Lei de Execução Penal (Lei nº 7.210/1984) regula o cumprimento das penas e das medidas de segurança. É a lei mais importante para quem vai trabalhar dentro do sistema prisional.

## Objetivo da execução (art. 1º)
A execução penal tem **duas finalidades**: efetivar as disposições da sentença ou decisão criminal e **proporcionar condições para a harmônica integração social** do condenado e do internado.

! Cai muito: a LEP adota a finalidade de **reintegração social**. Questões que dizem que o objetivo é apenas punir estão erradas.

## Princípios que aparecem em prova
- **Legalidade:** o preso conserva todos os direitos não atingidos pela sentença ou pela lei (art. 3º).
- **Isonomia:** não haverá distinção de natureza racial, social, religiosa ou política (art. 3º, parágrafo único).
- **Individualização da pena:** os condenados são classificados segundo antecedentes e personalidade (art. 5º).
- **Jurisdicionalidade:** a execução é acompanhada pelo juiz da execução.
- **Cooperação da comunidade:** o Estado deve recorrer à cooperação da comunidade (art. 4º).

## Assistência (arts. 10 e 11)
A assistência ao preso e ao internado é **dever do Estado**, para prevenir o crime e orientar o retorno à convivência em sociedade. Ela se estende ao egresso. São **seis** tipos:
- material (alimentação, vestuário, instalações higiênicas);
- à saúde (preventiva e curativa: médica, farmacêutica e odontológica);
- jurídica (para quem não tem recursos para advogado; a Defensoria Pública atua nos estabelecimentos);
- educacional (ensino fundamental obrigatório; ensino médio também deve ser oferecido);
- social (amparar o preso e prepará-lo para o retorno à liberdade);
- religiosa (com liberdade de culto; ninguém é obrigado a participar).

? Para memorizar os seis tipos: **Ma-Sa-Ju-Ed-So-Re** (material, saúde, jurídica, educacional, social, religiosa).

## Egresso (art. 26)
Considera-se egresso o liberado definitivo, **pelo prazo de 1 ano** a contar da saída do estabelecimento, e o liberado condicional, **durante o período de prova**.`,
  },
  {
    id: 'lep-2-trabalho-deveres',
    subject: 'execucao_penal',
    title: 'Trabalho, direitos e deveres do preso',
    minutes: 8,
    body: `## Trabalho do preso (arts. 28 a 37)
O trabalho do condenado é **dever social e condição de dignidade humana**, com finalidade educativa e produtiva.

- **Não** está sujeito ao regime da CLT.
- Remuneração mínima de **3/4 do salário mínimo**.
- Jornada de **6 a 8 horas**, com descanso aos domingos e feriados.
- O preso provisório **não é obrigado** a trabalhar; se trabalhar, só pode ser no interior do estabelecimento.
- O trabalho externo é admitido para quem está no regime fechado apenas em serviços ou obras públicas, com cautelas contra a fuga. Depende de aptidão, disciplina e cumprimento de **1/6 da pena**.

! O trabalho é **obrigatório** para o condenado à pena privativa de liberdade (art. 31), mas não pode ser forçado como castigo. A recusa injustificada é falta grave.

## Deveres do condenado (art. 39)
Entre outros: comportamento disciplinado e cumprimento fiel da sentença; obediência ao servidor e respeito a qualquer pessoa com quem deva relacionar-se; urbanidade com os demais condenados; conduta oposta aos movimentos de fuga ou subversão; execução do trabalho, das tarefas e das ordens recebidas; higiene pessoal e asseio da cela; conservação dos objetos de uso pessoal.

## Direitos do preso (art. 41)
- alimentação suficiente e vestuário;
- trabalho e sua remuneração; previdência social;
- proporcionalidade na distribuição do tempo para trabalho, descanso e recreação;
- assistência material, à saúde, jurídica, educacional, social e religiosa;
- proteção contra qualquer forma de sensacionalismo;
- entrevista pessoal e reservada com o advogado;
- visita do cônjuge, da companheira, de parentes e amigos em dias determinados;
- chamamento nominal;
- igualdade de tratamento, salvo quanto às exigências da individualização da pena;
- audiência especial com o diretor do estabelecimento;
- contato com o mundo exterior por correspondência escrita, leitura e outros meios de informação que não comprometam a moral e os bons costumes;
- atestado de pena a cumprir, emitido anualmente.

? Alguns direitos (como visitas e contato com o mundo exterior) podem ser **suspensos ou restringidos** por ato motivado do diretor do estabelecimento (art. 41, parágrafo único).`,
  },
  {
    id: 'lep-3-disciplina-rdd',
    subject: 'execucao_penal',
    title: 'Disciplina, faltas graves e RDD',
    minutes: 9,
    body: `A disciplina consiste na colaboração com a ordem, na obediência às determinações das autoridades e seus agentes e no desempenho do trabalho (art. 44).

## Legalidade das faltas e sanções
- Não haverá falta nem sanção disciplinar **sem expressa e anterior previsão** legal ou regulamentar (art. 45).
- É vedada a sanção que coloque em perigo a integridade física e moral do condenado.
- São vedadas a **cela escura** e as **sanções coletivas**.

## Faltas graves (art. 50)
Comete falta grave o condenado à pena privativa de liberdade que:
- incitar ou participar de movimento para subverter a ordem ou a disciplina;
- fugir;
- possuir, indevidamente, instrumento capaz de ofender a integridade física de outrem;
- provocar acidente de trabalho;
- descumprir, no regime aberto, as condições impostas;
- inobservar os deveres de obediência ao servidor e de execução do trabalho, das tarefas e das ordens recebidas;
- tiver em sua posse, utilizar ou fornecer **aparelho telefônico, de rádio ou similar** que permita comunicação com outros presos ou com o ambiente externo;
- recusar submeter-se ao procedimento de identificação do perfil genético.

! A prática de **fato previsto como crime doloso** também constitui falta grave (art. 52), e isso independe de condenação definitiva.

## Sanções disciplinares (art. 53)
Advertência verbal, repreensão, suspensão ou restrição de direitos, isolamento na própria cela ou em local adequado e inclusão no Regime Disciplinar Diferenciado. O isolamento, a suspensão e a restrição de direitos **não podem passar de 30 dias**, ressalvado o RDD.

## Regime Disciplinar Diferenciado (art. 52, com a Lei nº 13.964/2019)
Aplica-se ao preso provisório ou condenado, nacional ou estrangeiro, que pratique crime doloso que ocasione subversão da ordem ou disciplina internas, e também a quem apresente alto risco para a ordem e a segurança ou tenha fundadas suspeitas de envolvimento com organização criminosa, associação criminosa ou milícia.

- duração máxima de **até 2 anos**, sem prejuízo de repetição por nova falta grave da mesma espécie;
- recolhimento em **cela individual**;
- visitas **quinzenais**, de 2 pessoas por vez, em instalações que impeçam contato físico, por **2 horas**;
- saída da cela por **2 horas diárias** para banho de sol, em grupos de até 4 presos, sem contato com presos do mesmo grupo criminoso;
- entrevistas sempre monitoradas, exceto com o defensor;
- fiscalização do conteúdo da correspondência;
- participação em audiências judiciais preferencialmente por videoconferência.

? A inclusão no RDD depende de **despacho fundamentado do juiz** competente, a pedido do diretor do estabelecimento ou de outra autoridade administrativa. A inclusão preventiva pode ser decretada por até 10 dias.`,
  },
  {
    id: 'lep-4-regimes-progressao',
    subject: 'execucao_penal',
    title: 'Regimes, progressão e livramento condicional',
    minutes: 10,
    body: `## Regimes de cumprimento
- **Fechado:** penitenciária (estabelecimento de segurança máxima ou média).
- **Semiaberto:** colônia agrícola, industrial ou similar.
- **Aberto:** casa do albergado.

## Progressão de regime (art. 112, com a Lei nº 13.964/2019)
A pena é executada de forma progressiva, com transferência para regime menos rigoroso quando o preso tiver cumprido ao menos:
- **16%**: primário, crime sem violência ou grave ameaça;
- **20%**: reincidente, crime sem violência ou grave ameaça;
- **25%**: primário, crime com violência ou grave ameaça;
- **30%**: reincidente, crime com violência ou grave ameaça;
- **40%**: primário, crime hediondo ou equiparado;
- **50%**: primário, hediondo com resultado morte (vedado o livramento condicional); exercício do comando de organização criminosa para prática de hediondo; ou constituição de milícia privada;
- **60%**: reincidente em crime hediondo ou equiparado;
- **70%**: reincidente em hediondo com resultado morte (vedado o livramento condicional).

Além do tempo, o preso precisa ter **boa conduta carcerária**, comprovada pelo diretor do estabelecimento.

! Cai muito: a prática de falta grave **interrompe** o prazo para a progressão, que recomeça a contar a partir da falta (art. 112, § 6º).

? Atenção a leis recentes: a Lei nº 14.843/2024 passou a exigir exame criminológico para a progressão, e a Lei nº 14.994/2024 criou um patamar de 55% para o feminicídio cometido por primário. Confira sempre a redação atual do art. 112.

## Remição (art. 126)
O condenado em regime fechado ou semiaberto pode remir parte da pena:
- **1 dia de pena a cada 12 horas de estudo**, divididas em no mínimo 3 dias;
- **1 dia de pena a cada 3 dias de trabalho**.

O tempo remido é acrescido de **1/3** se o preso concluir o ensino fundamental, médio ou superior durante a pena. Em caso de falta grave, o juiz pode revogar **até 1/3** do tempo remido.

## Livramento condicional (Código Penal, art. 83)
Liberdade antecipada, sob condições, para quem cumpre pena igual ou superior a 2 anos. Exige, entre outros requisitos, o cumprimento de mais de 1/3 da pena (primário de bons antecedentes), mais da metade (reincidente em crime doloso) ou mais de 2/3 (crime hediondo, se não for reincidente específico).`,
  },
  {
    id: 'lep-5-orgaos',
    subject: 'execucao_penal',
    title: 'Órgãos da execução penal e estabelecimentos',
    minutes: 7,
    body: `## Órgãos da execução penal (art. 61)
São **oito**:
- Conselho Nacional de Política Criminal e Penitenciária (CNPCP);
- Juízo da Execução;
- Ministério Público;
- Conselho Penitenciário;
- Departamentos Penitenciários;
- Patronato;
- Conselho da Comunidade;
- Defensoria Pública.

! Cai muito: o **Conselho Penitenciário** é órgão **consultivo e fiscalizador** da execução da pena. O **Conselho da Comunidade** deve visitar, ao menos mensalmente, os estabelecimentos penais da comarca.

## Juízo da Execução (art. 66) — destaques
Compete ao juiz da execução: aplicar a lei posterior mais benéfica; declarar extinta a punibilidade; decidir sobre soma ou unificação de penas, progressão ou regressão de regime, detração e remição, suspensão condicional da pena, livramento condicional e incidentes da execução; autorizar saídas temporárias; inspecionar mensalmente os estabelecimentos penais; interditar estabelecimento que funcione em condições inadequadas.

## Estabelecimentos penais
- **Penitenciária:** condenado em regime fechado. Cela individual com dormitório, aparelho sanitário e lavatório, com área mínima de 6 m².
- **Colônia agrícola, industrial ou similar:** regime semiaberto.
- **Casa do Albergado:** regime aberto e pena de limitação de fim de semana.
- **Centro de Observação:** exames gerais e criminológico.
- **Hospital de Custódia e Tratamento Psiquiátrico:** inimputáveis e semi-imputáveis.
- **Cadeia Pública:** presos provisórios. Cada comarca deve ter pelo menos uma.

? A mulher e o maior de 60 anos, separadamente, serão recolhidos a estabelecimento próprio e adequado à sua condição pessoal (art. 82, § 1º). O preso provisório fica separado do condenado por sentença transitada em julgado (art. 84).`,
  },

  // ---------------- CONSTITUCIONAL ----------------
  {
    id: 'cf-1-art5',
    subject: 'constitucional',
    title: 'Direitos fundamentais do art. 5º mais cobrados',
    minutes: 9,
    body: `O art. 5º da Constituição garante a brasileiros e estrangeiros residentes no país a inviolabilidade do direito à **vida, à liberdade, à igualdade, à segurança e à propriedade**.

## Garantias ligadas ao sistema prisional
- Ninguém será submetido a **tortura** nem a tratamento desumano ou degradante (III).
- É assegurado aos presos o **respeito à integridade física e moral** (XLIX).
- Às presidiárias serão asseguradas condições para que possam permanecer com seus filhos durante o período de **amamentação** (L).
- A pena será cumprida em estabelecimentos distintos, de acordo com a **natureza do delito, a idade e o sexo** do apenado (XLVIII).
- **Nenhuma pena passará da pessoa do condenado**; a obrigação de reparar o dano e o perdimento de bens podem ser estendidos aos sucessores, até o limite do patrimônio transferido (XLV).

## Penas proibidas (XLVII)
Não haverá penas: de **morte** (salvo em caso de guerra declarada); de caráter **perpétuo**; de **trabalhos forçados**; de **banimento**; **cruéis**.

## Prisão e garantias processuais
- Ninguém será preso senão em **flagrante delito** ou por **ordem escrita e fundamentada** de autoridade judiciária competente, salvo transgressão militar ou crime propriamente militar (LXI).
- A prisão e o local onde se encontre o preso serão comunicados **imediatamente** ao juiz e à família ou pessoa indicada (LXII).
- O preso será informado de seus direitos, entre os quais o de **permanecer calado** (LXIII).
- A casa é asilo inviolável: só se entra sem consentimento em **flagrante delito, desastre, para prestar socorro** ou, **durante o dia**, por determinação judicial (XI).

## Crimes inafiançáveis
! Tabela que mais cai:
- **Racismo:** inafiançável e **imprescritível**, sujeito a reclusão.
- **Ação de grupos armados** contra a ordem constitucional e o Estado Democrático: inafiançável e **imprescritível**.
- **Tortura, tráfico de drogas, terrorismo e hediondos (TTTH):** inafiançáveis e **insuscetíveis de graça ou anistia**.

? Macete: os imprescritíveis são só dois, **Racismo e Ação de grupos armados (RA)**. TTTH é inafiançável, mas prescreve.`,
  },
  {
    id: 'cf-2-remedios',
    subject: 'constitucional',
    title: 'Remédios constitucionais',
    minutes: 6,
    body: `Remédios constitucionais são ações para proteger direitos fundamentais.

## Habeas corpus (art. 5º, LXVIII)
Protege a **liberdade de locomoção** contra ilegalidade ou abuso de poder. Pode ser impetrado por **qualquer pessoa**, sem advogado, em favor de si ou de outro. É **gratuito**.
- **Preventivo:** quando há ameaça de prisão ilegal (gera salvo-conduto).
- **Repressivo (liberatório):** quando a prisão ilegal já ocorreu.

! Não cabe habeas corpus em relação a punições disciplinares militares, quanto ao mérito (art. 142, § 2º).

## Mandado de segurança (LXIX)
Protege **direito líquido e certo** não amparado por habeas corpus ou habeas data, contra ato ilegal de autoridade pública. Prazo de **120 dias** para impetrar (Lei nº 12.016/2009). Exige advogado.

## Habeas data (LXXII)
Para **conhecer** ou **retificar** informações sobre a pessoa do impetrante em registros ou bancos de dados públicos ou de caráter público. É gratuito.

## Mandado de injunção (LXXI)
Quando a **falta de norma regulamentadora** torna inviável o exercício de direitos e liberdades constitucionais.

## Ação popular (LXXIII)
Pode ser proposta por **qualquer cidadão** (eleitor) para anular ato lesivo ao patrimônio público, à moralidade administrativa, ao meio ambiente e ao patrimônio histórico e cultural. O autor fica isento de custas, salvo comprovada má-fé.

? Gratuitos: habeas corpus e habeas data (e, na forma da lei, os atos necessários ao exercício da cidadania).`,
  },
  {
    id: 'cf-3-seguranca-publica',
    subject: 'constitucional',
    title: 'Segurança pública e a Polícia Penal (art. 144)',
    minutes: 6,
    body: `A segurança pública é **dever do Estado, direito e responsabilidade de todos**, exercida para a preservação da ordem pública e da incolumidade das pessoas e do patrimônio (art. 144).

## Órgãos (rol do art. 144)
- Polícia Federal;
- Polícia Rodoviária Federal;
- Polícia Ferroviária Federal;
- Polícias Civis;
- Polícias Militares e Corpos de Bombeiros Militares;
- **Polícias Penais federal, estaduais e distrital**.

## A Polícia Penal
As polícias penais foram incluídas na Constituição pela **Emenda Constitucional nº 104/2019**.

! Texto que mais cai (art. 144, § 5º-A): às polícias penais, **vinculadas ao órgão administrador do sistema penal** da unidade federativa a que pertencem, cabe a **segurança dos estabelecimentos penais**.

- O preenchimento do quadro de servidores das polícias penais será feito, exclusivamente, por meio de **concurso público** e por transformação dos cargos isolados, dos cargos de carreira dos atuais agentes penitenciários e dos cargos públicos equivalentes.
- As polícias penais estaduais se subordinam aos **governadores** dos estados.

? Não confunda: a polícia civil exerce a polícia judiciária e a apuração de infrações penais (exceto as militares); a polícia militar faz o policiamento ostensivo e a preservação da ordem pública; a polícia penal cuida da segurança dos estabelecimentos penais.`,
  },
  {
    id: 'cf-4-adm-publica',
    subject: 'constitucional',
    title: 'Administração pública na Constituição (arts. 37 a 41)',
    minutes: 7,
    body: `## Princípios expressos (art. 37, caput)
**LIMPE:** Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência. Valem para a administração direta e indireta de todos os Poderes, em todas as esferas.

## Regras de acesso
- Cargos, empregos e funções são acessíveis a brasileiros que preencham os requisitos legais, e a estrangeiros, na forma da lei.
- A investidura depende de **concurso público de provas ou de provas e títulos**, ressalvados os cargos em comissão.
- O prazo de validade do concurso é de **até 2 anos, prorrogável uma vez por igual período**.
- Durante o prazo improrrogável, o aprovado será convocado com prioridade sobre novos concursados.

## Acumulação de cargos
É vedada, exceto quando houver compatibilidade de horários, nos casos de: dois cargos de professor; um de professor com outro técnico ou científico; dois cargos ou empregos privativos de profissionais de saúde com profissões regulamentadas.

## Responsabilidade civil do Estado (art. 37, § 6º)
As pessoas jurídicas de direito público e as de direito privado prestadoras de serviços públicos respondem pelos danos que seus agentes, nessa qualidade, causarem a terceiros, assegurado o **direito de regresso** contra o responsável nos casos de **dolo ou culpa**.

! A responsabilidade do Estado é **objetiva** (independe de culpa). A do agente, na ação de regresso, é **subjetiva**. O STF entende que o Estado responde pela morte de detento quando descumpre o dever de proteção (art. 5º, XLIX).

## Estabilidade (art. 41)
São estáveis após **3 anos de efetivo exercício** os servidores nomeados para cargo de provimento efetivo em virtude de concurso. A avaliação especial de desempenho é condição para adquirir a estabilidade.

O servidor estável só perde o cargo: por sentença judicial transitada em julgado; mediante processo administrativo com ampla defesa; mediante avaliação periódica de desempenho, na forma de lei complementar; ou por excesso de despesa com pessoal (art. 169).`,
  },

  // ---------------- DIREITO PENAL ----------------
  {
    id: 'penal-1-principios',
    subject: 'penal',
    title: 'Princípios e aplicação da lei penal',
    minutes: 7,
    body: `## Legalidade (CF, art. 5º, XXXIX; CP, art. 1º)
**Não há crime sem lei anterior que o defina, nem pena sem prévia cominação legal.** Desdobramentos: reserva legal (só lei em sentido estrito cria crime), anterioridade e taxatividade.

## Lei penal no tempo
- A lei penal **não retroage, salvo para beneficiar o réu** (CF, art. 5º, XL).
- **Abolitio criminis:** lei posterior deixa de considerar o fato como crime. Cessam a execução e os **efeitos penais** da sentença, mas os **efeitos civis** permanecem (CP, art. 2º).
- **Novatio legis in mellius:** lei posterior que favorece o agente se aplica aos fatos anteriores, ainda que decididos por sentença definitiva.
- **Lei excepcional ou temporária:** aplica-se ao fato praticado durante sua vigência, mesmo depois de encerrado o período (ultra-atividade, CP, art. 3º).

## Tempo e lugar do crime
- **Tempo:** teoria da **atividade**: considera-se praticado o crime no momento da ação ou omissão, ainda que outro seja o momento do resultado (CP, art. 4º).
- **Lugar:** teoria da **ubiquidade**: lugar da ação ou omissão e também onde se produziu ou deveria produzir-se o resultado (CP, art. 6º).

? Macete **LUTA**: **L**ugar = **U**biquidade; **T**empo = **A**tividade.

## Outros princípios cobrados
- **Insignificância:** exclui a tipicidade material quando a lesão é mínima. Requisitos do STF: mínima ofensividade da conduta, nenhuma periculosidade social da ação, reduzido grau de reprovabilidade e inexpressividade da lesão jurídica.
- **Intranscendência:** a pena não passa da pessoa do condenado.
- **Humanidade:** veda penas cruéis, de morte (salvo guerra declarada), perpétuas, de trabalhos forçados e de banimento.`,
  },
  {
    id: 'penal-2-teoria-crime',
    subject: 'penal',
    title: 'Teoria do crime: fato típico, ilicitude e culpabilidade',
    minutes: 9,
    body: `Pela teoria tripartida, crime é **fato típico, ilícito e culpável**.

## Fato típico
Elementos: **conduta** (dolosa ou culposa), **resultado**, **nexo causal** e **tipicidade**.
- **Dolo:** quando o agente quis o resultado (dolo direto) ou assumiu o risco de produzi-lo (dolo eventual).
- **Culpa:** quando deu causa ao resultado por **imprudência, negligência ou imperícia**.
- **Tentativa:** iniciada a execução, o crime não se consuma por circunstâncias alheias à vontade do agente. Pena reduzida de 1/3 a 2/3.
- **Desistência voluntária e arrependimento eficaz:** o agente só responde pelos atos já praticados (art. 15).
- **Arrependimento posterior:** crime sem violência ou grave ameaça, dano reparado ou coisa restituída até o recebimento da denúncia, por ato voluntário: pena reduzida de 1/3 a 2/3 (art. 16).

## Ilicitude: excludentes (art. 23)
Não há crime quando o agente pratica o fato em:
- **estado de necessidade**: para salvar de perigo atual, que não provocou por sua vontade, direito próprio ou alheio;
- **legítima defesa**: repele injusta agressão, atual ou iminente, usando moderadamente dos meios necessários;
- **estrito cumprimento de dever legal**;
- **exercício regular de direito**.

! Desde a Lei nº 13.964/2019, também se considera em legítima defesa o agente de segurança pública que repele agressão ou risco de agressão a **vítima mantida refém** durante a prática de crimes (art. 25, parágrafo único).

O agente responde pelo **excesso doloso ou culposo** em qualquer das excludentes.

## Culpabilidade
Elementos: **imputabilidade**, **potencial consciência da ilicitude** e **exigibilidade de conduta diversa**.
- São inimputáveis os **menores de 18 anos** (sujeitos ao ECA) e quem, por doença mental, era inteiramente incapaz de entender o caráter ilícito do fato.
- A **embriaguez voluntária ou culposa não exclui** a imputabilidade. Só a embriaguez completa, por caso fortuito ou força maior, isenta de pena.
- **Coação moral irresistível** e **obediência hierárquica** a ordem não manifestamente ilegal: só é punível o autor da coação ou da ordem (art. 22).`,
  },
  {
    id: 'penal-3-adm-publica',
    subject: 'penal',
    title: 'Crimes contra a administração pública',
    minutes: 9,
    body: `Para efeitos penais, considera-se **funcionário público** quem, embora transitoriamente ou sem remuneração, exerce cargo, emprego ou função pública (CP, art. 327). Equipara-se quem trabalha em empresa prestadora de serviço contratada ou conveniada para atividade típica da administração.

## Crimes praticados por funcionário público
- **Peculato (art. 312):** apropriar-se de dinheiro, valor ou bem móvel de que tem a posse em razão do cargo, ou desviá-lo. Reclusão de 2 a 12 anos. No **peculato culposo**, a reparação do dano antes da sentença irrecorrível **extingue a punibilidade**; depois dela, reduz a pena pela metade.
- **Concussão (art. 316):** **exigir** vantagem indevida em razão da função. Reclusão de 2 a 12 anos.
- **Corrupção passiva (art. 317):** **solicitar ou receber** vantagem indevida, ou aceitar promessa dela. Reclusão de 2 a 12 anos.
- **Prevaricação (art. 319):** retardar ou deixar de praticar ato de ofício, ou praticá-lo contra a lei, para satisfazer **interesse ou sentimento pessoal**. Detenção de 3 meses a 1 ano.
- **Condescendência criminosa (art. 320):** deixar, por indulgência, de responsabilizar subordinado que cometeu infração.

! Cai muito no sistema prisional — **art. 319-A**: deixar o diretor de penitenciária ou o agente público de cumprir seu dever de **vedar ao preso o acesso a aparelho telefônico**, de rádio ou similar. Detenção de 3 meses a 1 ano.

? Diferença clássica: **concussão = exigir** (há imposição); **corrupção passiva = solicitar, receber ou aceitar promessa**.

## Crimes ligados a presos e fugas
- **Fuga de pessoa presa (art. 351):** promover ou facilitar a fuga de pessoa legalmente presa. Detenção de 6 meses a 2 anos. Se praticado a mão armada, por mais de uma pessoa ou com arrombamento: reclusão de 2 a 6 anos. **Se praticado por quem tem a custódia ou guarda do preso: reclusão de 1 a 4 anos.** Na forma culposa, pelo funcionário encarregado: detenção de 3 meses a 1 ano, ou multa.
- **Evasão mediante violência (art. 352):** o preso que foge **usando violência contra a pessoa**. A fuga sem violência não é crime, mas é falta grave na LEP.
- **Ingresso de celular (art. 349-A):** ingressar, promover, intermediar, auxiliar ou facilitar a entrada de aparelho de comunicação em estabelecimento prisional, sem autorização legal. Detenção de 3 meses a 1 ano.`,
  },
  {
    id: 'penal-4-penas',
    subject: 'penal',
    title: 'Penas: espécies, regime inicial e substituição',
    minutes: 7,
    body: `## Espécies (CP, art. 32)
**Privativas de liberdade**, **restritivas de direitos** e **multa**.

## Reclusão x detenção
- **Reclusão:** pode começar no regime fechado, semiaberto ou aberto.
- **Detenção:** começa no semiaberto ou aberto, salvo necessidade de transferência ao fechado (regressão).

## Regime inicial (art. 33, § 2º)
- pena **superior a 8 anos**: começa no **fechado**;
- não reincidente, pena **superior a 4 e até 8 anos**: pode começar no **semiaberto**;
- não reincidente, pena **até 4 anos**: pode começar no **aberto**.

! O limite máximo de cumprimento das penas privativas de liberdade é de **40 anos** (art. 75, com a Lei nº 13.964/2019). Antes eram 30.

## Penas restritivas de direitos (art. 43)
Prestação pecuniária, perda de bens e valores, limitação de fim de semana, prestação de serviço à comunidade e interdição temporária de direitos.

Substituem a privativa de liberdade quando (art. 44):
- pena **não superior a 4 anos** e crime **sem violência ou grave ameaça**, ou qualquer pena se o crime for **culposo**;
- réu **não reincidente em crime doloso**;
- culpabilidade, antecedentes, conduta social e personalidade indicarem que a substituição é suficiente.

## Detração (art. 42)
Computam-se na pena o tempo de prisão provisória, no Brasil ou no estrangeiro, de prisão administrativa e de internação.

? Para a sua futura rotina: a detração e a remição reduzem o tempo de pena a cumprir e são decididas pelo **juiz da execução**.`,
  },

  // ---------------- PROCESSO PENAL ----------------
  {
    id: 'pp-1-inquerito',
    subject: 'processo_penal',
    title: 'Inquérito policial',
    minutes: 7,
    body: `O inquérito policial é um **procedimento administrativo** e investigatório, presidido pelo delegado de polícia, para apurar a infração penal e sua autoria.

## Características
- **Escrito:** todas as peças são reduzidas a escrito.
- **Sigiloso:** o delegado assegura o sigilo necessário. Mas o advogado tem acesso aos elementos de prova já documentados (Súmula Vinculante 14).
- **Inquisitivo:** não há contraditório nem ampla defesa plenos nessa fase.
- **Dispensável:** a denúncia pode ser oferecida com base em outras peças de informação.
- **Indisponível:** a autoridade policial **não pode mandar arquivar** os autos de inquérito (CPP, art. 17).
- **Oficioso:** nos crimes de ação pública incondicionada, deve ser instaurado de ofício.

## Prazos para conclusão (CPP, art. 10)
- **Indiciado preso:** 10 dias.
- **Indiciado solto:** 30 dias (prorrogáveis pelo juiz).

! Na Justiça Federal, o prazo com o indiciado preso é de 15 dias, prorrogável por mais 15. Na Lei de Drogas, 30 dias (preso) e 90 dias (solto), podendo ser duplicados.

## Formas de instauração
- de ofício, por portaria;
- por requisição do juiz ou do Ministério Público;
- a requerimento do ofendido;
- pelo auto de prisão em flagrante.

? Nos crimes de ação penal privada, o inquérito só pode ser instaurado a requerimento de quem tenha qualidade para intentá-la. Nos de ação pública condicionada, depende de representação.`,
  },
  {
    id: 'pp-2-prisoes',
    subject: 'processo_penal',
    title: 'Prisão em flagrante, preventiva e temporária',
    minutes: 9,
    body: `## Prisão em flagrante (CPP, art. 302)
Considera-se em flagrante quem:
- **está cometendo** a infração penal (flagrante próprio);
- **acaba de cometê-la** (flagrante próprio);
- é **perseguido, logo após**, em situação que faça presumir ser o autor (flagrante impróprio);
- é **encontrado, logo depois**, com instrumentos, armas, objetos ou papéis que façam presumir ser ele o autor (flagrante presumido).

**Qualquer do povo poderá** e as **autoridades policiais e seus agentes deverão** prender quem for encontrado em flagrante (art. 301).

## Audiência de custódia (art. 310)
Após receber o auto de prisão em flagrante, o juiz deve promover audiência de custódia em até **24 horas**. Nela, fundamentadamente: relaxa a prisão ilegal; converte o flagrante em preventiva (se presentes os requisitos e insuficientes outras cautelares); ou concede liberdade provisória, com ou sem fiança.

## Prisão preventiva (arts. 311 a 316)
- Decretada pelo juiz a requerimento do MP, do querelante, do assistente ou por representação da autoridade policial. **Não pode ser decretada de ofício** (Lei nº 13.964/2019).
- Fundamentos: **garantia da ordem pública, da ordem econômica, conveniência da instrução criminal ou para assegurar a aplicação da lei penal**.
- Exige **prova da existência do crime, indício suficiente de autoria** e **perigo gerado pelo estado de liberdade**.
- Não tem prazo fixo, mas a necessidade deve ser **revisada a cada 90 dias**.

## Prisão temporária (Lei nº 7.960/1989)
Cabe apenas na fase de **investigação**. Prazo de **5 dias, prorrogável por mais 5**. Nos crimes hediondos e equiparados: **30 dias, prorrogável por mais 30**. Também não pode ser decretada de ofício.

! Uso de algemas — **Súmula Vinculante 11**: só é lícito em caso de resistência, fundado receio de fuga ou de perigo à integridade física própria ou alheia, com justificativa por escrito.`,
  },
  {
    id: 'pp-3-acao-penal',
    subject: 'processo_penal',
    title: 'Ação penal e princípios do processo',
    minutes: 6,
    body: `## Espécies de ação penal
- **Pública incondicionada:** o Ministério Público oferece a denúncia sem depender de ninguém. É a regra.
- **Pública condicionada:** depende de **representação** do ofendido ou de **requisição do Ministro da Justiça**.
- **Privada:** proposta pelo ofendido, por meio de **queixa-crime**.

## Princípios da ação pública
- **Obrigatoriedade:** presentes os requisitos, o MP deve agir.
- **Indisponibilidade:** o MP **não pode desistir** da ação penal proposta (CPP, art. 42).
- **Oficialidade:** é promovida por órgão oficial.

## Princípios da ação privada
- **Oportunidade ou conveniência:** o ofendido decide se propõe.
- **Disponibilidade:** pode desistir (perdão, perempção).
- **Indivisibilidade:** a queixa contra um dos autores obriga o processo de todos.

## Prazos
- Denúncia: **5 dias** com o réu preso e **15 dias** com o réu solto (art. 46).
- Representação e queixa: **6 meses** contados do dia em que o ofendido souber quem é o autor do crime (decadência, art. 38).

! Representação é **retratável até o oferecimento da denúncia** (art. 25). Depois disso, não.

## Princípios gerais do processo penal
Devido processo legal, contraditório e ampla defesa, **presunção de inocência** (ninguém será considerado culpado até o trânsito em julgado da sentença penal condenatória), juiz natural, vedação das provas ilícitas e publicidade.`,
  },

  // ---------------- LEGISLAÇÃO ESPECIAL ----------------
  {
    id: 'le-1-hediondos-tortura',
    subject: 'leg_especial',
    title: 'Crimes hediondos e Lei de Tortura',
    minutes: 8,
    body: `## Lei dos Crimes Hediondos (Lei nº 8.072/1990)
São hediondos, entre outros: homicídio qualificado; homicídio praticado em atividade típica de grupo de extermínio; latrocínio; extorsão qualificada pela morte; extorsão mediante sequestro; estupro e estupro de vulnerável; epidemia com resultado morte; feminicídio; falsificação de medicamentos.

Também são hediondos a lesão corporal dolosa gravíssima e a lesão seguida de morte **contra agentes de segurança pública** (incluindo integrantes do sistema prisional) e seus familiares, em razão da função.

**Equiparados a hediondos (TTT):** tortura, tráfico de drogas e terrorismo.

! Hediondos e equiparados são **insuscetíveis de anistia, graça e indulto** e de **fiança**. A pena começa obrigatoriamente no regime fechado pela lei, mas o STF declarou essa obrigatoriedade inconstitucional; o regime inicial segue as regras do Código Penal.

## Lei de Tortura (Lei nº 9.455/1997)
Constitui tortura constranger alguém com emprego de violência ou grave ameaça, causando sofrimento físico ou mental:
- para obter informação, declaração ou confissão;
- para provocar ação ou omissão de natureza criminosa;
- em razão de discriminação racial ou religiosa.

Também é tortura **submeter alguém sob sua guarda, poder ou autoridade** a intenso sofrimento físico ou mental, como forma de aplicar castigo pessoal ou medida de caráter preventivo. Pena: reclusão de 2 a 8 anos.

Na mesma pena incorre quem **submete pessoa presa ou sujeita a medida de segurança** a sofrimento físico ou mental, por ato não previsto em lei.

- Quem se **omite** diante da tortura, quando tinha o dever de evitá-la ou apurá-la: detenção de 1 a 4 anos.
- A pena aumenta de 1/6 a 1/3 se o crime é cometido por **agente público**.
- A condenação acarreta a **perda do cargo** e a interdição para seu exercício pelo dobro do prazo da pena aplicada.

? O condenado por tortura, salvo a omissão, inicia o cumprimento da pena em regime **fechado** (art. 1º, § 7º).`,
  },
  {
    id: 'le-2-drogas-armas',
    subject: 'leg_especial',
    title: 'Lei de Drogas e Estatuto do Desarmamento',
    minutes: 8,
    body: `## Lei de Drogas (Lei nº 11.343/2006)
**Porte para consumo pessoal (art. 28):** quem adquire, guarda, tem em depósito, transporta ou traz consigo droga para consumo pessoal. **Não há pena de prisão.** As penas são: advertência sobre os efeitos das drogas, prestação de serviços à comunidade e medida educativa de comparecimento a programa ou curso educativo.

? Em 2024, o STF decidiu que o porte de **maconha** para uso pessoal (até 40 g ou 6 plantas fêmeas, como presunção) não é crime, mas continua sendo ilícito administrativo.

**Tráfico (art. 33):** importar, exportar, preparar, produzir, vender, oferecer, ter em depósito, transportar, guardar, entregar a consumo ou fornecer drogas, ainda que gratuitamente. Reclusão de **5 a 15 anos**.

! **Tráfico privilegiado (art. 33, § 4º):** a pena pode ser reduzida de **1/6 a 2/3** se o agente for primário, de bons antecedentes, não se dedicar a atividades criminosas nem integrar organização criminosa. O STF entende que o tráfico privilegiado **não é hediondo**.

A pena do tráfico aumenta de 1/6 a 2/3 se a infração for praticada nas dependências ou imediações de **estabelecimentos prisionais** (art. 40, III).

## Estatuto do Desarmamento (Lei nº 10.826/2003)
- **Posse irregular de arma de uso permitido (art. 12):** possuir ou manter sob guarda, no interior da residência ou no local de trabalho (sendo o titular ou responsável). Detenção de 1 a 3 anos.
- **Porte ilegal de arma de uso permitido (art. 14):** portar, transportar ou ter consigo fora de casa ou do trabalho. Reclusão de 2 a 4 anos.
- **Posse ou porte de arma de uso restrito (art. 16):** reclusão de 3 a 6 anos.
- **Uso proibido:** reclusão de 4 a 12 anos, e o crime é hediondo.

? Diferença: **posse** = dentro de casa ou do trabalho; **porte** = fora deles.`,
  },
  {
    id: 'le-3-abuso-autoridade',
    subject: 'leg_especial',
    title: 'Abuso de autoridade (Lei nº 13.869/2019)',
    minutes: 6,
    body: `A lei define os crimes de abuso de autoridade cometidos por agente público, servidor ou não, que, no exercício de suas funções ou a pretexto de exercê-las, abuse do poder que lhe tenha sido atribuído.

## Elemento subjetivo especial
! As condutas só são crime quando praticadas com a **finalidade específica** de prejudicar outrem ou beneficiar a si mesmo ou a terceiro, ou ainda por **mero capricho ou satisfação pessoal** (art. 1º, § 1º).

A **divergência na interpretação de lei ou na avaliação de fatos e provas não configura**, por si só, abuso de autoridade (art. 1º, § 2º).

## Condutas ligadas à custódia de presos
- Constranger o preso, mediante violência, grave ameaça ou redução de sua capacidade de resistência, a **exibir-se à curiosidade pública** ou a submeter-se a situação vexatória (art. 13).
- **Manter presos de ambos os sexos na mesma cela** ou espaço de confinamento, ou criança ou adolescente na companhia de maior de idade (art. 21).
- Deixar de comunicar prisão em flagrante à autoridade judiciária no prazo legal (art. 12).
- Impedir ou retardar, injustificadamente, o envio de pleito do preso à autoridade judiciária (art. 19).
- **Impedir, sem justa causa, a entrevista pessoal e reservada do preso com seu advogado** (art. 20).

## Efeitos da condenação
Obrigação de indenizar o dano; inabilitação para o exercício de cargo, mandato ou função pública por 1 a 5 anos; e **perda do cargo**. A inabilitação e a perda do cargo exigem **reincidência** em crime de abuso de autoridade e devem ser declaradas motivadamente na sentença.

? A ação penal nesses crimes é **pública incondicionada**.`,
  },

  // ---------------- ADMINISTRATIVO ----------------
  {
    id: 'adm-1-principios-poderes',
    subject: 'administrativo',
    title: 'Princípios e poderes administrativos',
    minutes: 7,
    body: `## Princípios expressos (LIMPE)
- **Legalidade:** a administração só pode fazer o que a lei permite (o particular pode fazer tudo que a lei não proíbe).
- **Impessoalidade:** atuação voltada ao interesse público, sem favoritismos. A publicidade dos atos não pode trazer nomes ou imagens que caracterizem promoção pessoal.
- **Moralidade:** ética, probidade e boa-fé.
- **Publicidade:** transparência dos atos, ressalvado o sigilo imprescindível à segurança.
- **Eficiência:** incluído pela EC nº 19/1998; busca de resultados com qualidade e economia.

Princípios implícitos: supremacia do interesse público, indisponibilidade do interesse público, razoabilidade, proporcionalidade, autotutela, continuidade do serviço público.

! **Autotutela (Súmula 473 do STF):** a administração pode **anular** seus atos ilegais e **revogar** os inconvenientes ou inoportunos, respeitados os direitos adquiridos.

## Poderes administrativos
- **Hierárquico:** organizar, distribuir, escalonar funções, dar ordens, fiscalizar, delegar e avocar.
- **Disciplinar:** apurar infrações e aplicar penalidades a servidores e a quem tem vínculo especial com a administração.
- **Regulamentar (normativo):** editar normas complementares à lei para sua fiel execução.
- **De polícia:** condicionar e restringir o uso de bens, atividades e direitos em benefício da coletividade. Atributos: **discricionariedade, autoexecutoriedade e coercibilidade**.

## Abuso de poder
- **Excesso de poder:** o agente atua além de sua competência.
- **Desvio de finalidade (desvio de poder):** o agente atua dentro da competência, mas visando fim diverso do interesse público.

? O poder disciplinar sobre o preso, dentro do estabelecimento, é exercido pelo diretor conforme a LEP e o regulamento.`,
  },
  {
    id: 'adm-2-atos',
    subject: 'administrativo',
    title: 'Atos administrativos',
    minutes: 7,
    body: `## Elementos (requisitos)
**COM-FI-FOR-M-OB:**
- **Competência:** quem pode praticar o ato. É sempre vinculada.
- **Finalidade:** o interesse público visado. Sempre vinculada.
- **Forma:** como o ato se exterioriza. Em regra, vinculada.
- **Motivo:** a situação de fato e de direito que autoriza o ato. Pode ser discricionário.
- **Objeto:** o conteúdo, o efeito jurídico imediato. Pode ser discricionário.

! **Teoria dos motivos determinantes:** se o administrador declara o motivo, o ato fica vinculado a ele. Se o motivo for falso ou inexistente, o ato é nulo.

## Atributos (PATI)
- **Presunção de legitimidade e veracidade:** o ato se presume legal e verdadeiro até prova em contrário.
- **Autoexecutoriedade:** a administração executa por meios próprios, sem precisar do Judiciário.
- **Tipicidade:** o ato deve corresponder a figuras definidas em lei.
- **Imperatividade:** o ato se impõe a terceiros, independentemente de concordância.

## Extinção
- **Anulação:** por ilegalidade; feita pela administração ou pelo Judiciário; efeitos **retroativos (ex tunc)**.
- **Revogação:** por conveniência e oportunidade; feita **só pela administração**; efeitos **para o futuro (ex nunc)**.
- **Cassação:** o beneficiário deixa de cumprir condições.
- **Convalidação:** corrige vícios sanáveis de competência (não exclusiva) ou de forma (não essencial).

? O Judiciário **não revoga** atos de outro Poder, porque não pode analisar o mérito administrativo (conveniência e oportunidade). Ele só anula por ilegalidade.`,
  },
  {
    id: 'adm-3-improbidade',
    subject: 'administrativo',
    title: 'Improbidade administrativa (Lei nº 8.429/1992)',
    minutes: 6,
    body: `A Lei de Improbidade foi profundamente alterada pela **Lei nº 14.230/2021**.

! Hoje, só existe improbidade **dolosa**. A modalidade culposa foi extinta. O mero exercício da função ou o desempenho de competências públicas, sem comprovação de ato doloso com fim ilícito, não configura improbidade.

## Espécies
- **Enriquecimento ilícito (art. 9º):** auferir vantagem patrimonial indevida em razão do cargo. Ex.: receber propina, usar em proveito próprio bens ou servidores da administração.
- **Lesão ao erário (art. 10):** ação ou omissão dolosa que causa perda patrimonial efetiva. Ex.: permitir a aquisição de bem por preço superior ao de mercado, frustrar a licitude de licitação.
- **Violação aos princípios (art. 11):** rol **taxativo** de condutas que atentam contra os princípios. Ex.: revelar fato que deva permanecer em segredo, frustrar a licitude de concurso público, deixar de prestar contas.

## Sanções (variam conforme a espécie)
Perda dos bens acrescidos ilicitamente, ressarcimento, perda da função pública, suspensão dos direitos políticos (até 14 anos no enriquecimento ilícito; até 12 anos na lesão ao erário), multa civil e proibição de contratar com o poder público.

? A ação de improbidade é proposta pelo **Ministério Público** (o STF também admite a ação pela pessoa jurídica lesada). As sanções têm natureza civil e política, e não penal; podem ser aplicadas independentemente das sanções penais e administrativas.`,
  },

  // ---------------- PORTUGUÊS ----------------
  {
    id: 'pt-1-crase',
    subject: 'portugues',
    title: 'Crase sem decoreba',
    minutes: 6,
    body: `Crase é a fusão da preposição **a** com o artigo feminino **a** (ou com o "a" inicial de aquele, aquela, aquilo).

## Teste rápido
Troque a palavra feminina por uma masculina. Se aparecer **ao**, há crase.
- Fui **à** penitenciária. → Fui **ao** presídio. (crase)
- Conheço **a** agente. → Conheço **o** agente. (sem crase)

## Crase obrigatória
- Antes de horas determinadas: chegou **às** 8h.
- Em locuções adverbiais, prepositivas e conjuntivas femininas: **às** pressas, **à** noite, **à** medida que, **à** custa de.
- Com a expressão "à moda de", mesmo oculta: bife **à** milanesa.

## Crase proibida
- Antes de **palavras masculinas**: andar a cavalo.
- Antes de **verbos**: começou a estudar.
- Antes de **pronomes pessoais e de tratamento** (exceto senhora, senhorita, dona): entreguei a ela; a Vossa Excelência.
- Entre **palavras repetidas**: cara a cara, frente a frente.
- Antes de **"a" no singular seguido de palavra no plural**: refiro-me a pessoas.

## Crase facultativa
- Antes de **pronome possessivo feminino** no singular: entreguei **a/à** minha chefe.
- Antes de **nome próprio feminino** de pessoa: falei **a/à** Maria.
- Depois da preposição **até**: fui **até a/à** porta.

! Nomes de lugares: use o teste do "volto de". Se você **volta da**, há crase: vou **à** Bahia (volto da Bahia). Se **volta de**, não há: vou **a** Brasília (volto de Brasília).`,
  },
  {
    id: 'pt-2-virgula',
    subject: 'portugues',
    title: 'Pontuação: o uso da vírgula',
    minutes: 7,
    body: `## Regra de ouro
! **Não se separa com vírgula** o sujeito do verbo, nem o verbo de seus complementos (objeto direto e indireto), quando estão na ordem direta.
- Errado: Os policiais penais, fizeram a revista.
- Certo: Os policiais penais fizeram a revista.

## Vírgula obrigatória
- Para isolar o **aposto explicativo**: Recife, capital de Pernambuco, sediará a prova.
- Para isolar o **vocativo**: Candidato, preencha o cartão.
- Para separar **orações coordenadas assindéticas** e termos em enumeração: Estudou, revisou, resolveu questões.
- Antes de conjunções **adversativas** (mas, porém, contudo, todavia, entretanto): estudou muito, mas não revisou.
- Para isolar **conjunções deslocadas**: Estudou muito; não revisou, porém.
- Para isolar **orações adjetivas explicativas**: Os agentes, que estavam de plantão, atenderam à ocorrência. (todos estavam de plantão)
- Para marcar a **elipse do verbo**: Eu fiquei com a revisão; ela, com o simulado.

## Adjunto adverbial deslocado
- **Longo:** vírgula recomendada. Durante as revistas da madrugada, os agentes...
- **Curto:** vírgula facultativa. Hoje(,) o plantão começou cedo.

## Restritiva x explicativa
- **Sem vírgulas (restritiva):** Os presos que trabalham têm direito à remição. → só **alguns** presos.
- **Com vírgulas (explicativa):** Os presos, que trabalham, têm direito à remição. → **todos** os presos trabalham.

? Questões da Cebraspe adoram perguntar se a retirada ou a inclusão de vírgulas **altera o sentido** do texto. Restritiva e explicativa é o exemplo clássico de mudança de sentido.`,
  },
  {
    id: 'pt-3-concordancia',
    subject: 'portugues',
    title: 'Concordância verbal: casos que mais caem',
    minutes: 6,
    body: `Regra geral: o verbo concorda com o **núcleo do sujeito** em número e pessoa.

## Casos especiais
- **Verbo haver no sentido de existir ou de tempo decorrido** é impessoal e fica no singular: **Houve** muitas fugas. **Há** dez anos trabalho no sistema.
- **Fazer indicando tempo** também fica no singular: **Faz** três meses que estudo.
- **Verbo existir** é pessoal e concorda normalmente: **Existem** muitas dúvidas.
- **Voz passiva sintética (com "se")**: o verbo concorda com o sujeito. **Vendem-se** apostilas. **Aluga-se** sala.
- **Índice de indeterminação do sujeito (verbo com preposição + se)**: verbo no singular. **Precisa-se** de agentes. **Trata-se** de questões difíceis.
- **Sujeito posposto:** atenção redobrada, porque costuma ser o alvo da questão. **Chegaram**, ontem à noite, os novos presos.

! Pegadinha clássica: "Haviam muitos candidatos" está **errado**. O correto é "**Havia** muitos candidatos". Mas "Os candidatos **haviam** saído" está certo, porque aí haver é auxiliar.

## Expressões partitivas e porcentagens
- **A maioria dos candidatos** estudou / estudaram (as duas formas são aceitas).
- **Porcentagem:** o verbo concorda com o numeral ou com o termo que o acompanha: **1% dos candidatos faltou**; **30% da turma faltou**.

## Pronome relativo
- Com **"que"**, o verbo concorda com o antecedente: Fui **eu que fiz**.
- Com **"quem"**, o verbo vai para a 3ª pessoa do singular ou concorda com o antecedente: Fui eu **quem fez** / **quem fiz**.`,
  },

  // ---------------- DIREITOS HUMANOS ----------------
  {
    id: 'dh-1-fundamentos',
    subject: 'direitos_humanos',
    title: 'Direitos humanos: conceito, características e documentos',
    minutes: 7,
    body: `Direitos humanos são o conjunto de direitos essenciais para assegurar a todas as pessoas uma vida digna, com base na **dignidade da pessoa humana**.

## Características
- **Universalidade:** pertencem a todas as pessoas.
- **Inalienabilidade:** não podem ser vendidos nem transferidos.
- **Imprescritibilidade:** não se perdem com o tempo.
- **Irrenunciabilidade:** não se pode renunciar a eles.
- **Indivisibilidade e interdependência:** formam um conjunto; um depende do outro.
- **Historicidade:** são construídos ao longo da história.
- **Vedação do retrocesso:** uma vez reconhecidos, não podem ser suprimidos.

## Gerações (dimensões)
- **1ª dimensão:** direitos civis e políticos (liberdade).
- **2ª dimensão:** direitos sociais, econômicos e culturais (igualdade).
- **3ª dimensão:** direitos difusos e coletivos, como meio ambiente e paz (fraternidade).

? Lema da Revolução Francesa: **liberdade, igualdade e fraternidade** corresponde às três primeiras dimensões, nessa ordem.

## Documentos internacionais importantes
- **Declaração Universal dos Direitos Humanos (ONU, 1948):** marco do sistema global.
- **Pacto Internacional dos Direitos Civis e Políticos** e **Pacto Internacional dos Direitos Econômicos, Sociais e Culturais** (1966).
- **Convenção Americana sobre Direitos Humanos — Pacto de San José da Costa Rica** (1969). Proíbe a prisão civil por dívida, salvo a do devedor de alimentos.

! Por causa do Pacto de San José, o STF considera ilícita a **prisão civil do depositário infiel** (Súmula Vinculante 25).

## Tratados de direitos humanos no Brasil
Os aprovados em cada Casa do Congresso, em **dois turnos**, por **3/5** dos votos, equivalem a **emendas constitucionais** (CF, art. 5º, § 3º). Os demais têm status **supralegal** (acima das leis, abaixo da Constituição).`,
  },
  {
    id: 'dh-2-presos',
    subject: 'direitos_humanos',
    title: 'Regras de Mandela e tratamento de pessoas presas',
    minutes: 6,
    body: `As **Regras Mínimas das Nações Unidas para o Tratamento de Reclusos**, revisadas em 2015, são conhecidas como **Regras de Mandela**. Elas orientam a gestão das prisões e a atuação de quem trabalha nelas.

## Princípios básicos
- Todos os presos devem ser tratados com o **respeito inerente à dignidade e ao valor** de seres humanos.
- Nenhum preso será submetido a **tortura ou tratamentos cruéis, desumanos ou degradantes**, e nenhuma circunstância pode justificar isso.
- A segurança dos presos, dos servidores, dos prestadores de serviço e dos visitantes deve ser assegurada **a todo momento**.
- As regras devem ser aplicadas **sem discriminação**.

## Pontos cobrados
- **Confinamento solitário prolongado** (mais de 15 dias consecutivos) e o **confinamento solitário indefinido** são proibidos.
- São proibidos castigos coletivos, o uso de cela escura ou permanentemente iluminada, castigos corporais e a redução de alimentação ou água potável.
- Instrumentos de restrição (como algemas) não podem ser usados como sanção e nunca de forma degradante ou dolorosa.
- Revistas devem respeitar a dignidade e a privacidade. Revistas íntimas invasivas só em caso de absoluta necessidade.
- Os presos devem ter acesso a **cuidados de saúde** no mesmo padrão da comunidade, gratuitamente.

! Outras normas ligadas ao tema: as **Regras de Bangkok** tratam das mulheres presas, e o Brasil tem o **Mecanismo Nacional de Prevenção e Combate à Tortura** (Lei nº 12.847/2013).

? Em provas da área, pergunte-se sempre: a conduta descrita respeita a dignidade e tem previsão legal? Se a resposta for não, a alternativa tende a estar errada.`,
  },
  {
    id: 'dh-3-participacao',
    subject: 'direitos_humanos',
    title: 'Participação social e controle',
    minutes: 5,
    body: `Participação social é a atuação da sociedade na formulação, no acompanhamento e no controle de políticas públicas.

## Instrumentos na Constituição
- **Plebiscito, referendo e iniciativa popular** (art. 14): formas de exercício da soberania popular.
- **Ação popular** (art. 5º, LXXIII): qualquer cidadão pode anular ato lesivo ao patrimônio público.
- **Direito de petição** (art. 5º, XXXIV): qualquer pessoa pode se dirigir aos Poderes Públicos em defesa de direitos ou contra ilegalidade.
- **Acesso à informação** (art. 5º, XXXIII), regulamentado pela **Lei nº 12.527/2011**.

## Conselhos e audiências
- **Conselhos de políticas públicas** (saúde, assistência social, criança e adolescente, segurança pública) reúnem governo e sociedade civil.
- **Audiências e consultas públicas** permitem ouvir a população antes de decisões importantes.
- **Ouvidorias** recebem reclamações, denúncias, sugestões e elogios.

## No sistema prisional
! A LEP prevê o **Conselho da Comunidade** em cada comarca, composto, no mínimo, por um representante de associação comercial ou industrial, um advogado indicado pela OAB, um defensor público e um assistente social. Ele visita os estabelecimentos, entrevista presos e apresenta relatórios ao juiz da execução e ao Conselho Penitenciário.

? A **transparência** e o **controle social** são complementares: sem acesso à informação, a sociedade não consegue fiscalizar.`,
  },

  // ---------------- ÉTICA ----------------
  {
    id: 'etica-1-servico-publico',
    subject: 'etica',
    title: 'Ética no serviço público: conceitos e deveres',
    minutes: 6,
    body: `## Conceitos
- **Ética:** reflexão sobre os valores que orientam a conduta humana.
- **Moral:** conjunto de normas e costumes aceitos por um grupo em determinado tempo.
- No serviço público, a ética se liga diretamente aos princípios do art. 37 da Constituição, sobretudo a **moralidade** e a **impessoalidade**.

## Ideias centrais dos códigos de ética do serviço público
O Código de Ética Profissional do Servidor Público Civil do Poder Executivo Federal (Decreto nº 1.171/1994) é a referência mais cobrada. Ideias que se repetem em todos os códigos:
- A **dignidade, o decoro, o zelo, a eficácia e a consciência dos princípios morais** devem nortear o servidor, no cargo e fora dele.
- O servidor deve decidir **entre o honesto e o desonesto**, e não só entre o legal e o ilegal.
- A função pública integra a **vida particular** de cada servidor: fatos da vida privada podem acrescer ou diminuir seu bom conceito.
- A **publicidade** de qualquer ato administrativo é requisito de eficácia e moralidade.
- Deixar o usuário esperando por **atraso injustificado** é grave dano moral ao usuário.

## Deveres e vedações que mais caem
- ser **assíduo e frequente** ao serviço;
- tratar cuidadosamente os usuários, com cortesia e sem discriminação;
- ter consciência de que seu trabalho é regido por princípios éticos;
- **não** usar o cargo para obter favorecimento para si ou para outrem;
- **não** pleitear, solicitar, provocar, sugerir ou receber qualquer tipo de ajuda financeira, gratificação, prêmio, comissão, doação ou vantagem para cumprir sua missão;
- **não** deixar pessoa à espera de solução que compete ao seu setor.

! A pena aplicável pela **Comissão de Ética**, no código federal, é a **censura**, e sua fundamentação constará do parecer.

? **Verifique o edital:** se ele indicar um código de ética estadual de Pernambuco, a estrutura é parecida, mas o texto e as sanções precisam ser lidos na norma estadual.`,
  },

  // ---------------- LEGISLAÇÃO ESTADUAL ----------------
  {
    id: 'pe-1-como-estudar',
    subject: 'leg_estadual',
    title: 'Legislação estadual: como estudar o estatuto e a lei da carreira',
    minutes: 5,
    body: `A parte de legislação estadual costuma cobrar o **estatuto dos servidores** e as **leis da carreira** indicadas no edital. Para Pernambuco, o estatuto dos funcionários públicos civis é a **Lei nº 6.123/1968**.

! Leia **exatamente** as leis listadas no edital, sempre na versão atualizada publicada no site da Assembleia Legislativa de Pernambuco (Alepe). Esta seção é um roteiro de estudo, não substitui a leitura da lei.

## Roteiro para o estatuto
Organize o estudo nestes blocos, que aparecem em todo estatuto de servidor:
- **Provimento:** formas de ingresso e de movimentação (nomeação, posse, exercício, readaptação, reversão, reintegração, aproveitamento).
- **Estágio probatório e estabilidade.**
- **Vacância:** exoneração, demissão, aposentadoria, falecimento.
- **Direitos e vantagens:** vencimento, gratificações, férias, licenças.
- **Deveres e proibições.**
- **Regime disciplinar:** infrações, penalidades e prescrição.
- **Processo administrativo disciplinar:** sindicância, inquérito administrativo, prazos, defesa e recursos.

## Como transformar em pontos na prova
- Faça uma tabela com **prazos** (posse, exercício, licenças, prescrição) e **quem aplica** cada penalidade.
- Liste as **diferenças** entre o estatuto estadual e a Lei federal nº 8.112/1990, que você pode já conhecer: é aí que a banca costuma criar pegadinhas.
- Resolva questões depois de cada bloco e anote os erros no caderno.

? Seu administrador pode completar este material com o texto das leis do edital. Quando isso acontecer, ele aparecerá aqui.`,
  },

  // ---------------- INFORMÁTICA ----------------
  {
    id: 'info-1-seguranca',
    subject: 'informatica',
    title: 'Segurança da informação e pragas virtuais',
    minutes: 7,
    body: `## Pilares da segurança (CID + A)
- **Confidencialidade:** só pessoas autorizadas acessam a informação.
- **Integridade:** a informação não é alterada indevidamente.
- **Disponibilidade:** a informação está acessível quando necessário.
- **Autenticidade:** garante a identidade de quem enviou ou criou a informação.

## Pragas virtuais (malware)
- **Vírus:** se anexa a arquivos ou programas e depende de **execução** para se propagar.
- **Worm:** se propaga **sozinho** pela rede, explorando vulnerabilidades, sem precisar de um arquivo hospedeiro.
- **Cavalo de Troia (trojan):** parece um programa legítimo, mas executa funções maliciosas escondidas.
- **Ransomware:** **sequestra** os dados (criptografa) e exige resgate.
- **Spyware:** espiona e coleta informações. Variações: **keylogger** (captura o que é digitado) e **screenlogger** (captura a tela e os cliques).
- **Backdoor:** abre uma porta de acesso remoto ao invasor.
- **Bot e botnet:** computador controlado remotamente, integrado a uma rede de máquinas zumbis.

## Golpes
- **Phishing:** mensagem falsa que imita instituição confiável para roubar dados.
- **Pharming:** redireciona o usuário para um site falso, mesmo digitando o endereço certo (corrompe o DNS).
- **Engenharia social:** manipula a pessoa para que ela mesma entregue a informação.

! Pegadinha clássica: **worm não precisa ser executado pelo usuário** para se espalhar; o vírus precisa.

## Proteção
- **Antivírus** detecta e remove malware; **firewall** controla o tráfego de rede (não é antivírus).
- **Backup completo** copia tudo; **incremental** copia só o que mudou desde o último backup de qualquer tipo; **diferencial** copia o que mudou desde o último backup completo.
- **Autenticação em dois fatores** combina algo que você sabe (senha), tem (celular, token) ou é (biometria).`,
  },
  {
    id: 'info-2-internet-office',
    subject: 'informatica',
    title: 'Internet, navegadores e planilhas',
    minutes: 6,
    body: `## Internet
- **HTTP:** protocolo de transferência de páginas. **HTTPS:** versão segura, com criptografia (cadeado no navegador).
- **DNS:** traduz nomes de domínio (como www.exemplo.com.br) em endereços IP.
- **URL:** endereço completo de um recurso na internet.
- **Intranet:** rede privada de uma organização que usa as mesmas tecnologias da internet. **Extranet:** parte da intranet acessível a parceiros externos.
- **Cookies:** pequenos arquivos que os sites gravam no navegador para lembrar preferências e sessões.

## Navegadores
- **Navegação anônima/privativa:** não guarda histórico, cookies e dados de formulários **no computador** após fechar a janela. **Não** torna o usuário anônimo para o provedor, para o empregador ou para os sites.
- **Ctrl + T:** nova aba. **Ctrl + Shift + T:** reabre a última aba fechada. **Ctrl + H:** histórico. **Ctrl + D:** adicionar aos favoritos.

## E-mail
- **Cc (com cópia):** os destinatários veem quem recebeu. **Cco (com cópia oculta):** os destinatários não veem quem está em cópia oculta.

## Planilhas (Excel e LibreOffice Calc)
- Toda fórmula começa com **=**.
- **Referência relativa (A1):** muda ao copiar. **Absoluta ($A$1):** fica fixa. **Mista ($A1 ou A$1):** fixa só a coluna ou só a linha.
- Funções comuns: **SOMA**, **MÉDIA**, **MÁXIMO**, **MÍNIMO**, **SE** (=SE(teste;valor_se_verdadeiro;valor_se_falso)), **CONT.SE**, **PROCV**.

! Pegadinha: navegação anônima **não protege** contra vírus nem esconde sua navegação da rede da empresa.`,
  },
];

module.exports = { MATERIALS };
