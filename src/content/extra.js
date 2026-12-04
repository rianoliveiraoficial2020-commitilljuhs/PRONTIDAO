'use strict';

// Segundo lote de conteúdo. IDs fixos: entram uma vez e não duplicam.
// Questões: [id, disciplina, tópico, enunciado, [A..E], índice da correta, comentário]

const QUESTIONS2 = [
  // ---- Execução Penal ----
  ['q2-lep-01', 'execucao_penal', 'Art. 50 · falta grave',
    'Durante revista na cela, o policial penal encontra um aparelho celular com o preso. À luz da LEP, essa conduta:',
    ['é falta leve, punida com advertência verbal.',
      'é falta média, definida apenas em regulamento estadual.',
      'é falta grave, por possuir aparelho que permita comunicação com o ambiente externo.',
      'não é falta, pois o preso provisório pode manter aparelho telefônico.',
      'só é falta grave se o aparelho estiver ligado.'], 2,
    'O art. 50, VII, da LEP prevê como falta grave ter em sua posse, utilizar ou fornecer aparelho telefônico, de rádio ou similar que permita a comunicação com outros presos ou com o ambiente externo.'],
  ['q2-lep-02', 'execucao_penal', 'Art. 52 · RDD',
    'Sobre o Regime Disciplinar Diferenciado, após a Lei nº 13.964/2019, é correto afirmar que:',
    ['tem duração máxima de 360 dias, vedada a repetição.',
      'tem duração máxima de até 2 anos, sem prejuízo de repetição por nova falta grave da mesma espécie.',
      'permite visitas semanais com contato físico.',
      'só se aplica a presos condenados com trânsito em julgado.',
      'dispensa decisão judicial, bastando ato do diretor.'], 1,
    'O art. 52, I, prevê duração máxima de até 2 anos, sem prejuízo de repetição por nova falta grave da mesma espécie. Aplica-se a presos provisórios e condenados, depende de decisão judicial e as visitas são quinzenais, sem contato físico.'],
  ['q2-lep-03', 'execucao_penal', 'Art. 112 · interrupção do prazo',
    'Um condenado comete falta grave enquanto aguarda completar o tempo para progredir de regime. Segundo a LEP:',
    ['a falta grave não afeta a contagem do prazo.',
      'o prazo é suspenso por 30 dias e depois retomado.',
      'o prazo é interrompido e recomeça a contar a partir da falta.',
      'o condenado perde definitivamente o direito à progressão.',
      'o prazo é reduzido pela metade como forma de estímulo.'], 2,
    'O art. 112, § 6º, determina que o cometimento de falta grave durante a execução interrompe o prazo para a progressão, que recomeça a partir da data da infração.'],
  ['q2-lep-04', 'execucao_penal', 'Art. 126 · remição pelo estudo',
    'Na remição pelo estudo prevista na LEP, o condenado desconta:',
    ['1 dia de pena a cada 12 horas de frequência escolar, divididas no mínimo em 3 dias.',
      '1 dia de pena a cada 6 horas de estudo, em qualquer distribuição.',
      '1 dia de pena a cada 3 dias de estudo, independentemente das horas.',
      '2 dias de pena a cada 12 horas de estudo.',
      'nada, pois só o trabalho permite remição.'], 0,
    'Art. 126, § 1º, I: 1 dia de pena a cada 12 horas de frequência escolar, divididas, no mínimo, em 3 dias. O trabalho remite 1 dia a cada 3 dias trabalhados.'],
  ['q2-lep-05', 'execucao_penal', 'Art. 45 · sanções vedadas',
    'Assinale a alternativa que traz sanção expressamente vedada pela LEP:',
    ['advertência verbal.',
      'repreensão.',
      'suspensão de direitos por até 30 dias.',
      'sanção coletiva.',
      'isolamento na própria cela por até 30 dias.'], 3,
    'O art. 45, § 3º, veda as sanções coletivas, e o § 2º veda o emprego de cela escura. As demais alternativas são sanções previstas no art. 53.'],
  ['q2-lep-06', 'execucao_penal', 'Art. 26 · egresso',
    'Para a LEP, considera-se egresso:',
    ['qualquer pessoa que já tenha sido presa, por toda a vida.',
      'o liberado definitivo, pelo prazo de 1 ano a contar da saída, e o liberado condicional, durante o período de prova.',
      'somente o preso que cumpriu toda a pena em regime fechado.',
      'o liberado definitivo, pelo prazo de 5 anos.',
      'apenas o beneficiado por indulto.'], 1,
    'Art. 26 da LEP: egresso é o liberado definitivo, pelo prazo de 1 ano a contar da saída do estabelecimento, e o liberado condicional, durante o período de prova.'],

  // ---- Constitucional ----
  ['q2-cf-01', 'constitucional', 'Art. 144, § 5º-A · polícia penal',
    'Segundo a Constituição Federal, às polícias penais cabe:',
    ['a apuração de infrações penais, exceto as militares.',
      'o policiamento ostensivo e a preservação da ordem pública.',
      'a segurança dos estabelecimentos penais.',
      'a função de polícia judiciária da União.',
      'o patrulhamento ostensivo das rodovias.'], 2,
    'Art. 144, § 5º-A (EC 104/2019): às polícias penais, vinculadas ao órgão administrador do sistema penal da unidade federativa, cabe a segurança dos estabelecimentos penais.'],
  ['q2-cf-02', 'constitucional', 'Art. 5º, XLII e XLIV · imprescritibilidade',
    'São crimes imprescritíveis, segundo a Constituição:',
    ['tortura e tráfico de drogas.',
      'terrorismo e crimes hediondos.',
      'racismo e ação de grupos armados contra a ordem constitucional e o Estado Democrático.',
      'racismo e tortura.',
      'todos os crimes inafiançáveis.'], 2,
    'Apenas o racismo (XLII) e a ação de grupos armados contra a ordem constitucional e o Estado Democrático (XLIV) são imprescritíveis. Tortura, tráfico, terrorismo e hediondos são inafiançáveis e insuscetíveis de graça ou anistia, mas prescrevem.'],
  ['q2-cf-03', 'constitucional', 'Art. 5º, LXVIII · habeas corpus',
    'O habeas corpus é o remédio constitucional adequado para proteger:',
    ['o direito de obter informações pessoais em bancos de dados públicos.',
      'a liberdade de locomoção ameaçada ou violada por ilegalidade ou abuso de poder.',
      'direito líquido e certo não amparado por outro remédio.',
      'o patrimônio público contra atos lesivos.',
      'o exercício de direito inviabilizado por falta de norma regulamentadora.'], 1,
    'O habeas corpus (art. 5º, LXVIII) protege a liberdade de locomoção. As outras alternativas descrevem habeas data, mandado de segurança, ação popular e mandado de injunção.'],
  ['q2-cf-04', 'constitucional', 'Art. 41 · estabilidade',
    'O servidor nomeado para cargo efetivo em virtude de concurso público adquire estabilidade após:',
    ['2 anos de efetivo exercício.',
      '3 anos de efetivo exercício.',
      '5 anos de efetivo exercício.',
      'a posse, imediatamente.',
      '1 ano de estágio probatório.'], 1,
    'Art. 41 da Constituição: são estáveis após 3 anos de efetivo exercício os servidores nomeados para cargo de provimento efetivo em virtude de concurso público.'],
  ['q2-cf-05', 'constitucional', 'Art. 37, III · validade do concurso',
    'O prazo de validade do concurso público será de:',
    ['até 1 ano, improrrogável.',
      'até 2 anos, prorrogável uma vez, por igual período.',
      'até 4 anos, prorrogável indefinidamente.',
      'exatamente 2 anos, sem prorrogação.',
      'até 5 anos, conforme o edital.'], 1,
    'Art. 37, III: o prazo de validade do concurso público será de até 2 anos, prorrogável uma vez, por igual período.'],

  // ---- Penal ----
  ['q2-pen-01', 'penal', 'Art. 351 · fuga de pessoa presa',
    'O agente responsável pela custódia que facilita, dolosamente, a fuga de pessoa legalmente presa comete o crime do art. 351 do Código Penal na forma qualificada, com pena de:',
    ['detenção de 3 meses a 1 ano.',
      'detenção de 6 meses a 2 anos.',
      'reclusão de 1 a 4 anos.',
      'reclusão de 2 a 12 anos.',
      'multa apenas.'], 2,
    'Art. 351, § 3º: a pena é de reclusão, de 1 a 4 anos, se o crime é praticado por pessoa sob cuja custódia ou guarda está o preso. A forma culposa do funcionário (§ 4º) tem detenção de 3 meses a 1 ano, ou multa.'],
  ['q2-pen-02', 'penal', 'Arts. 316 e 317 · concussão x corrupção',
    'O funcionário público que EXIGE, para si, vantagem indevida em razão da função comete:',
    ['corrupção passiva.',
      'concussão.',
      'prevaricação.',
      'peculato.',
      'corrupção ativa.'], 1,
    'Exigir é o verbo da concussão (art. 316). Solicitar, receber ou aceitar promessa de vantagem indevida caracteriza corrupção passiva (art. 317).'],
  ['q2-pen-03', 'penal', 'Art. 319-A · acesso a celular',
    'O diretor de penitenciária que deixa de cumprir seu dever de vedar ao preso o acesso a aparelho telefônico comete:',
    ['falta disciplinar apenas, sem repercussão penal.',
      'o crime do art. 319-A do Código Penal, com pena de detenção de 3 meses a 1 ano.',
      'peculato culposo.',
      'condescendência criminosa, sempre.',
      'crime hediondo.'], 1,
    'O art. 319-A do Código Penal tipifica a conduta do diretor de penitenciária ou agente público que deixa de cumprir o dever de vedar ao preso o acesso a aparelho telefônico, de rádio ou similar. Pena: detenção de 3 meses a 1 ano.'],
  ['q2-pen-04', 'penal', 'Art. 75 · limite das penas',
    'Após o Pacote Anticrime, o tempo máximo de cumprimento das penas privativas de liberdade é de:',
    ['20 anos.', '25 anos.', '30 anos.', '40 anos.', '50 anos.'], 3,
    'A Lei nº 13.964/2019 alterou o art. 75 do Código Penal: o tempo de cumprimento das penas privativas de liberdade não pode ser superior a 40 anos.'],
  ['q2-pen-05', 'penal', 'Art. 312, § 3º · peculato culposo',
    'No peculato culposo, a reparação do dano feita antes da sentença irrecorrível:',
    ['reduz a pena pela metade.',
      'não produz qualquer efeito.',
      'extingue a punibilidade.',
      'transforma o crime em contravenção.',
      'apenas atenua a pena.'], 2,
    'Art. 312, § 3º: no peculato culposo, a reparação do dano, se precede à sentença irrecorrível, extingue a punibilidade; se lhe é posterior, reduz de metade a pena imposta.'],

  // ---- Processo Penal ----
  ['q2-pp-01', 'processo_penal', 'Art. 302 · flagrante',
    'É encontrado, logo depois do crime, com a arma e os objetos que façam presumir ser ele o autor. Trata-se de flagrante:',
    ['próprio.', 'impróprio.', 'presumido (ficto).', 'preparado.', 'diferido.'], 2,
    'Art. 302, IV, do CPP: flagrante presumido ou ficto é o de quem é encontrado, logo depois, com instrumentos, armas, objetos ou papéis que façam presumir ser ele o autor da infração.'],
  ['q2-pp-02', 'processo_penal', 'Art. 310 · audiência de custódia',
    'Recebido o auto de prisão em flagrante, o juiz deverá promover a audiência de custódia no prazo máximo de:',
    ['12 horas.', '24 horas.', '48 horas.', '72 horas.', '5 dias.'], 1,
    'Art. 310 do CPP: após receber o auto de prisão em flagrante, no prazo máximo de até 24 horas após a realização da prisão, o juiz deverá promover audiência de custódia.'],
  ['q2-pp-03', 'processo_penal', 'Art. 17 · arquivamento',
    'Sobre o inquérito policial, é correto afirmar:',
    ['a autoridade policial pode mandar arquivar os autos se não houver indícios.',
      'é indispensável para o oferecimento da denúncia.',
      'a autoridade policial não poderá mandar arquivar autos de inquérito.',
      'admite contraditório pleno.',
      'deve ser sempre concluído em 90 dias.'], 2,
    'Art. 17 do CPP: a autoridade policial não poderá mandar arquivar autos de inquérito. O inquérito é dispensável, inquisitivo, e os prazos gerais são de 10 dias (preso) e 30 dias (solto).'],
  ['q2-pp-04', 'processo_penal', 'SV 11 · algemas',
    'De acordo com a Súmula Vinculante 11 do STF, o uso de algemas:',
    ['é obrigatório em toda escolta de preso.',
      'é proibido em qualquer situação.',
      'só é lícito em caso de resistência, fundado receio de fuga ou de perigo à integridade física, justificada a excepcionalidade por escrito.',
      'depende sempre de autorização judicial prévia.',
      'é livre, a critério do agente, sem necessidade de justificativa.'], 2,
    'A SV 11 admite algemas apenas em caso de resistência, fundado receio de fuga ou de perigo à integridade física própria ou alheia, com justificativa por escrito, sob pena de responsabilidade.'],

  // ---- Legislação Especial ----
  ['q2-le-01', 'leg_especial', 'Lei 9.455/97 · tortura',
    'Submeter pessoa presa a sofrimento físico ou mental, por ato não previsto em lei, configura:',
    ['abuso de autoridade, exclusivamente.',
      'crime de tortura, punido com reclusão de 2 a 8 anos.',
      'lesão corporal leve.',
      'mera infração administrativa.',
      'constrangimento ilegal.'], 1,
    'Art. 1º, § 1º, da Lei nº 9.455/97: na mesma pena (reclusão de 2 a 8 anos) incorre quem submete pessoa presa ou sujeita a medida de segurança a sofrimento físico ou mental, por ato não previsto em lei ou não resultante de medida legal.'],
  ['q2-le-02', 'leg_especial', 'Lei 11.343/06 · usuário',
    'Para quem porta droga para consumo pessoal, a Lei de Drogas prevê:',
    ['reclusão de 1 a 3 anos.',
      'detenção de 6 meses a 1 ano.',
      'advertência, prestação de serviços à comunidade e medida educativa, sem pena de prisão.',
      'prisão em flagrante e fiança obrigatória.',
      'a mesma pena do tráfico, reduzida de 2/3.'], 2,
    'O art. 28 da Lei de Drogas prevê advertência sobre os efeitos das drogas, prestação de serviços à comunidade e medida educativa de comparecimento a programa ou curso educativo. Não há pena de prisão.'],
  ['q2-le-03', 'leg_especial', 'Lei 13.869/19 · abuso de autoridade',
    'Manter presos de ambos os sexos na mesma cela, segundo a Lei de Abuso de Autoridade:',
    ['é permitido em unidades com superlotação.',
      'configura crime de abuso de autoridade.',
      'é apenas falta disciplinar do servidor.',
      'só é crime se houver violência.',
      'é permitido com autorização do diretor.'], 1,
    'O art. 21 da Lei nº 13.869/2019 tipifica manter presos de ambos os sexos na mesma cela ou espaço de confinamento, exigindo-se, como em toda a lei, a finalidade específica prevista no art. 1º, § 1º.'],
  ['q2-le-04', 'leg_especial', 'Lei 8.072/90 · hediondos',
    'Os crimes hediondos e os equiparados (tortura, tráfico e terrorismo) são insuscetíveis de:',
    ['progressão de regime.',
      'livramento condicional, em qualquer caso.',
      'anistia, graça, indulto e fiança.',
      'liberdade provisória sem fiança, sempre.',
      'substituição por pena restritiva apenas quando culposos.'], 2,
    'Art. 2º da Lei nº 8.072/90: os crimes hediondos e equiparados são insuscetíveis de anistia, graça, indulto e fiança. A progressão de regime é possível, com percentuais maiores (art. 112 da LEP).'],
  ['q2-le-05', 'leg_especial', 'Lei 10.826/03 · posse x porte',
    'Manter arma de fogo de uso permitido, sem registro, no interior da própria residência configura:',
    ['porte ilegal de arma de fogo de uso permitido.',
      'posse irregular de arma de fogo de uso permitido.',
      'fato atípico.',
      'disparo de arma de fogo.',
      'comércio ilegal de arma de fogo.'], 1,
    'Posse (art. 12) é manter a arma dentro de casa ou do local de trabalho de que seja titular. Porte (art. 14) é ter a arma fora desses locais.'],

  // ---- Administrativo ----
  ['q2-adm-01', 'administrativo', 'Súmula 473 · autotutela',
    'A administração pública, ao identificar que um ato seu é ilegal, deve:',
    ['revogá-lo, com efeitos para o futuro.',
      'anulá-lo, com efeitos retroativos, respeitados os direitos de terceiros de boa-fé.',
      'aguardar decisão judicial para desfazê-lo.',
      'convalidá-lo em qualquer hipótese.',
      'mantê-lo, por força da presunção de legitimidade.'], 1,
    'Pela autotutela (Súmula 473 do STF), a administração anula seus atos ilegais (efeitos ex tunc) e revoga os inconvenientes ou inoportunos (efeitos ex nunc).'],
  ['q2-adm-02', 'administrativo', 'Atributos do ato',
    'O atributo que permite à administração executar suas decisões por meios próprios, sem recorrer ao Judiciário, é a:',
    ['tipicidade.', 'imperatividade.', 'autoexecutoriedade.', 'presunção de legitimidade.', 'discricionariedade.'], 2,
    'Autoexecutoriedade é a possibilidade de a administração executar seus atos diretamente, sem autorização judicial prévia.'],
  ['q2-adm-03', 'administrativo', 'Lei 14.230/21 · improbidade',
    'Após a reforma da Lei de Improbidade (Lei nº 14.230/2021):',
    ['admite-se improbidade culposa em todas as modalidades.',
      'somente condutas dolosas configuram improbidade administrativa.',
      'a improbidade passou a ser crime.',
      'o rol de violação a princípios tornou-se exemplificativo.',
      'as sanções deixaram de incluir a perda da função pública.'], 1,
    'A Lei nº 14.230/2021 passou a exigir dolo para todas as modalidades de improbidade e tornou taxativo o rol do art. 11.'],
  ['q2-adm-04', 'administrativo', 'Art. 37, § 6º · responsabilidade',
    'A responsabilidade civil do Estado por danos que seus agentes causarem a terceiros é, em regra:',
    ['subjetiva, dependendo de prova de culpa.',
      'objetiva, assegurado o direito de regresso contra o agente nos casos de dolo ou culpa.',
      'inexistente quando o agente atua em serviço.',
      'exclusiva do agente público.',
      'solidária entre Estado e vítima.'], 1,
    'Art. 37, § 6º, da CF: responsabilidade objetiva do Estado, com direito de regresso contra o responsável nos casos de dolo ou culpa.'],

  // ---- Informática ----
  ['q2-inf-01', 'informatica', 'Malware',
    'O programa malicioso que se propaga automaticamente pela rede, explorando vulnerabilidades, sem precisar ser executado pelo usuário, é o:',
    ['vírus.', 'worm.', 'cavalo de troia.', 'spyware.', 'adware.'], 1,
    'O worm se propaga sozinho pela rede. O vírus depende de um arquivo hospedeiro e da execução para se espalhar.'],
  ['q2-inf-02', 'informatica', 'Backup',
    'O tipo de backup que copia apenas os arquivos alterados desde o último backup COMPLETO é o:',
    ['incremental.', 'diferencial.', 'espelho.', 'diário.', 'de cópia.'], 1,
    'O diferencial copia o que mudou desde o último backup completo. O incremental copia o que mudou desde o último backup de qualquer tipo.'],
  ['q2-inf-03', 'informatica', 'Navegação anônima',
    'Sobre a navegação anônima (privativa) dos navegadores, é correto afirmar:',
    ['impede que o provedor de internet saiba quais sites foram acessados.',
      'protege o computador contra vírus.',
      'não salva histórico, cookies e dados de formulários no computador após fechar a janela.',
      'esconde a navegação da rede da empresa.',
      'criptografa todos os arquivos baixados.'], 2,
    'A navegação privativa só deixa de guardar dados localmente. Ela não esconde a navegação do provedor, da rede da empresa nem dos sites, e não protege contra malware.'],
  ['q2-inf-04', 'informatica', 'Planilhas · referência absoluta',
    'Em uma planilha, ao copiar a fórmula =A1*$B$1 da célula C1 para a célula C2, ela se torna:',
    ['=A1*$B$1', '=A2*$B$2', '=A2*$B$1', '=A1*$B$2', '=B2*$B$1'], 2,
    'A referência relativa (A1) se ajusta para A2. A referência absoluta ($B$1) fica fixa.'],

  // ---- Português ----
  ['q2-pt-01', 'portugues', 'Concordância · haver',
    'Assinale a frase correta de acordo com a norma-padrão:',
    ['Haviam muitos candidatos na sala.',
      'Fazem três meses que estudo para a prova.',
      'Houve muitas mudanças no edital.',
      'Devem haver vagas remanescentes.',
      'Existe muitas dúvidas sobre a prova.'], 2,
    'Haver no sentido de existir é impessoal e fica no singular, inclusive na locução (deve haver). Fazer indicando tempo também é impessoal (faz três meses). Existir concorda com o sujeito (existem muitas dúvidas).'],
  ['q2-pt-02', 'portugues', 'Crase',
    'Assinale a alternativa em que o acento grave está empregado corretamente:',
    ['Ele começou à estudar cedo.',
      'Entreguei o relatório à ela.',
      'O plantão começa às 19h.',
      'Fomos à pé até a unidade.',
      'Refiro-me à pessoas específicas.'], 2,
    'Há crase antes de horas determinadas (às 19h). Não há crase antes de verbo, de pronome pessoal, de palavra masculina nem de "a" singular seguido de palavra no plural.'],
  ['q2-pt-03', 'portugues', 'Vírgula · oração explicativa',
    'Em "Os agentes, que estavam de plantão, atenderam à ocorrência", a retirada das vírgulas:',
    ['não altera o sentido do período.',
      'torna o período incorreto gramaticalmente.',
      'altera o sentido: a oração passa a restringir o grupo de agentes.',
      'transforma a oração em adverbial.',
      'exige a troca de "que" por "o qual".'], 2,
    'Com vírgulas, a oração é explicativa (todos os agentes estavam de plantão). Sem vírgulas, é restritiva (só os agentes que estavam de plantão atenderam).'],

  // ---- Ética ----
  ['q2-et-01', 'etica', 'Deveres do servidor',
    'Segundo os princípios éticos do serviço público, o servidor que deixa o cidadão esperando por atraso injustificado na prestação do serviço:',
    ['age dentro de sua discricionariedade.',
      'causa dano moral ao usuário e pratica conduta antiética.',
      'só comete infração se houver reclamação formal.',
      'não pratica falta, pois o atraso é comum no serviço público.',
      'deve ser punido com demissão imediata.'], 1,
    'O Código de Ética do servidor (Decreto nº 1.171/94) afirma que deixar o usuário esperando por atraso injustificado causa dano moral e caracteriza conduta antiética.'],
  ['q2-et-02', 'etica', 'Vedações',
    'É conduta vedada ao servidor público, segundo os códigos de ética do serviço público:',
    ['tratar com cortesia os usuários.',
      'ser assíduo e frequente ao serviço.',
      'receber presente ou vantagem para cumprir sua missão.',
      'comunicar irregularidades à chefia.',
      'manter-se atualizado sobre normas do serviço.'], 2,
    'É vedado pleitear, solicitar, provocar, sugerir ou receber qualquer tipo de ajuda financeira, gratificação, prêmio, comissão, doação ou vantagem de qualquer espécie para cumprir sua missão.'],

  // ---- Direitos Humanos ----
  ['q2-dh-01', 'direitos_humanos', 'Regras de Mandela',
    'De acordo com as Regras de Mandela (ONU), é proibido:',
    ['o confinamento solitário prolongado, por mais de 15 dias consecutivos.',
      'o oferecimento de trabalho ao preso.',
      'a revista de celas.',
      'o uso de uniformes.',
      'a separação entre presos provisórios e condenados.'], 0,
    'As Regras de Mandela proíbem o confinamento solitário indefinido e o prolongado, definido como o que passa de 15 dias consecutivos. Também vedam castigos coletivos e celas escuras.'],
  ['q2-dh-02', 'direitos_humanos', 'Tratados · status',
    'Tratados internacionais de direitos humanos aprovados em cada Casa do Congresso, em dois turnos, por 3/5 dos votos, equivalem a:',
    ['leis ordinárias.', 'leis complementares.', 'emendas constitucionais.', 'decretos legislativos sem força normativa.', 'normas supralegais apenas.'], 2,
    'Art. 5º, § 3º, da CF. Os demais tratados de direitos humanos têm status supralegal, segundo o STF.'],

  // ---- Legislação Estadual ----
  ['q2-pe-01', 'leg_estadual', 'Estatuto · conceitos gerais',
    'Nos estatutos de servidores públicos, a forma de provimento que ocorre com o ato de nomeação para cargo efetivo depende, em regra, de:',
    ['indicação política.',
      'prévia aprovação em concurso público.',
      'contrato temporário.',
      'eleição interna.',
      'transferência entre entes.'], 1,
    'A nomeação para cargo efetivo depende de prévia aprovação em concurso público (CF, art. 37, II). Confira no estatuto estadual indicado no edital os prazos de posse e exercício.'],
];

const FLASHCARDS2 = [
  ['f2-01', 'execucao_penal', 'LEP, art. 50, VII: celular com o preso é falta de qual natureza?', 'Falta GRAVE: possuir, utilizar ou fornecer aparelho telefônico, de rádio ou similar.'],
  ['f2-02', 'execucao_penal', 'RDD: duração máxima?', 'Até 2 anos, sem prejuízo de repetição por nova falta grave da mesma espécie (art. 52, I).'],
  ['f2-03', 'execucao_penal', 'RDD: como são as visitas?', 'Quinzenais, 2 pessoas por vez, sem contato físico, por 2 horas.'],
  ['f2-04', 'execucao_penal', 'RDD: banho de sol?', '2 horas diárias, em grupos de até 4 presos, sem contato com presos do mesmo grupo criminoso.'],
  ['f2-05', 'execucao_penal', 'Falta grave e progressão de regime: o que acontece com o prazo?', 'É INTERROMPIDO e recomeça a partir da data da falta (art. 112, § 6º).'],
  ['f2-06', 'execucao_penal', 'Progressão: primário, crime sem violência ou grave ameaça?', '16% da pena.'],
  ['f2-07', 'execucao_penal', 'Progressão: primário, crime hediondo?', '40% da pena.'],
  ['f2-08', 'execucao_penal', 'Sanções vedadas pela LEP?', 'Cela escura e sanções coletivas (art. 45).'],
  ['f2-09', 'execucao_penal', 'Isolamento, suspensão e restrição de direitos: prazo máximo?', '30 dias, ressalvado o RDD (art. 58).'],
  ['f2-10', 'execucao_penal', 'Quem é egresso?', 'Liberado definitivo por 1 ano da saída; liberado condicional durante o período de prova.'],
  ['f2-11', 'execucao_penal', 'Remição pelo trabalho?', '1 dia de pena a cada 3 dias de trabalho.'],
  ['f2-12', 'execucao_penal', 'Conclusão de curso durante a pena: efeito na remição?', 'Acréscimo de 1/3 no tempo remido por estudo.'],
  ['f2-13', 'constitucional', 'CF, art. 144, § 5º-A: o que cabe às polícias penais?', 'A segurança dos estabelecimentos penais.'],
  ['f2-14', 'constitucional', 'Quais crimes são imprescritíveis?', 'Racismo e ação de grupos armados contra a ordem constitucional (macete RA).'],
  ['f2-15', 'constitucional', 'TTTH: o que são e qual o regime?', 'Tortura, tráfico, terrorismo e hediondos: inafiançáveis e insuscetíveis de graça ou anistia.'],
  ['f2-16', 'constitucional', 'Validade do concurso público?', 'Até 2 anos, prorrogável uma vez por igual período.'],
  ['f2-17', 'constitucional', 'Estabilidade do servidor?', 'Após 3 anos de efetivo exercício, com avaliação especial de desempenho.'],
  ['f2-18', 'penal', 'Concussão x corrupção passiva?', 'Concussão = EXIGIR. Corrupção passiva = SOLICITAR, RECEBER ou ACEITAR PROMESSA.'],
  ['f2-19', 'penal', 'CP, art. 351, § 3º: fuga facilitada por quem tem a custódia do preso?', 'Reclusão de 1 a 4 anos.'],
  ['f2-20', 'penal', 'CP, art. 349-A: ingresso de celular em presídio?', 'Detenção de 3 meses a 1 ano.'],
  ['f2-21', 'penal', 'Limite máximo de cumprimento de pena (art. 75)?', '40 anos.'],
  ['f2-22', 'penal', 'Peculato culposo: reparação do dano antes da sentença irrecorrível?', 'Extingue a punibilidade. Depois dela, reduz a pena pela metade.'],
  ['f2-23', 'processo_penal', 'Audiência de custódia: prazo?', 'Até 24 horas após a prisão (CPP, art. 310).'],
  ['f2-24', 'processo_penal', 'Prisão temporária: prazos?', '5 + 5 dias; nos hediondos, 30 + 30 dias.'],
  ['f2-25', 'processo_penal', 'Preventiva pode ser decretada de ofício?', 'Não (Lei nº 13.964/2019). Precisa de requerimento ou representação.'],
  ['f2-26', 'processo_penal', 'Súmula Vinculante 11: quando usar algemas?', 'Resistência, fundado receio de fuga ou perigo à integridade física, com justificativa escrita.'],
  ['f2-27', 'leg_especial', 'Tortura: pena básica?', 'Reclusão de 2 a 8 anos; omissão: detenção de 1 a 4 anos.'],
  ['f2-28', 'leg_especial', 'Tráfico privilegiado: redução?', 'De 1/6 a 2/3 (primário, bons antecedentes, sem organização criminosa). Não é hediondo.'],
  ['f2-29', 'leg_especial', 'Posse x porte de arma?', 'Posse = dentro de casa ou do trabalho (art. 12). Porte = fora deles (art. 14).'],
  ['f2-30', 'administrativo', 'Anulação x revogação?', 'Anulação: ilegalidade, efeito ex tunc. Revogação: conveniência, efeito ex nunc, só pela administração.'],
  ['f2-31', 'administrativo', 'Atributos do ato administrativo (PATI)?', 'Presunção de legitimidade, Autoexecutoriedade, Tipicidade e Imperatividade.'],
  ['f2-32', 'informatica', 'Backup diferencial x incremental?', 'Diferencial: desde o último completo. Incremental: desde o último de qualquer tipo.'],
];

const MATERIALS2 = [
  {
    id: 'estrategia-cebraspe',
    subject: 'estrategia',
    title: 'Como fazer a prova da Cebraspe: estratégia para as 60 questões',
    minutes: 6,
    body: `A prova objetiva da Polícia Penal PE tem **60 questões com 5 alternativas**, mais a **redação**. Conhecer o jeito da banca vale pontos.

## Antes da prova
- Faça pelo menos **3 simulados completos** cronometrados nas últimas semanas. Use a aba Simulados.
- Descubra seu tempo médio por questão. Se passar de 3 minutos, treine questões curtas de lei seca para ganhar velocidade.
- Durma bem nas duas noites anteriores. Revisão de véspera: só flashcards e resumos, nada de conteúdo novo.

## Durante a prova
- Faça uma **primeira passada** resolvendo o que você domina. Marque as dúvidas e volte depois.
- Leia o **comando** antes do texto: "correta", "incorreta", "exceto". Muita gente erra sabendo a matéria.
- Desconfie de alternativas com **sempre, nunca, somente, em qualquer hipótese**. A lei costuma ter exceções.
- Na lei seca, a banca troca **uma palavra**: prazo, número, quem decide. Compare com a letra da lei que você revisou.

! Reserve pelo menos **30 minutos** para a redação e 10 minutos para passar o gabarito com calma.

## Depois de cada simulado
- Abra o caderno de erros e refaça as questões erradas no dia seguinte.
- Anote os assuntos que mais derrubaram você e leia o resumo correspondente.

? A prova premia constância: 1 hora por dia durante meses vale mais do que 8 horas na véspera.`,
  },
  {
    id: 'estrategia-rotina',
    subject: 'estrategia',
    title: 'Rotina de estudo para quem trabalha',
    minutes: 5,
    body: `A maior parte dos candidatos de concurso estuda **depois do trabalho**. Dá para passar assim, desde que o tempo seja bem usado.

## Regras simples
- **Estude todo dia, mesmo pouco.** 40 minutos diários rendem mais que 5 horas no domingo.
- **Comece pela questão, não pela teoria.** Resolva, erre, leia o comentário e só então vá ao resumo.
- **Use os tempos mortos:** fila, ônibus e intervalo do almoço são perfeitos para flashcards.
- **Proteja um horário fixo.** Se possível, sempre o mesmo, para virar hábito.

## Modelo de dia (1h30)
- 10 min: revisar os flashcards do dia.
- 20 min: ler um resumo.
- 40 min: resolver questões do mesmo assunto.
- 20 min: refazer erros do caderno.

## Semana
- 5 ou 6 dias de estudo e 1 de descanso.
- No fim de semana, um simulado curto para medir a evolução.

! Ajuste horas e dias em **Meu perfil**: o plano e a missão diária se adaptam à sua rotina.

? Dias ruins vão acontecer. Nesses dias, cumpra só os flashcards. Manter a sequência é mais importante que a quantidade.`,
  },
  {
    id: 'lep-6-saidas',
    subject: 'execucao_penal',
    title: 'Permissão de saída, saída temporária e monitoração eletrônica',
    minutes: 6,
    body: `## Permissão de saída (arts. 120 e 121)
Os condenados em regime **fechado ou semiaberto** e os presos provisórios podem obter permissão para sair do estabelecimento, **mediante escolta**, quando ocorrer:
- falecimento ou doença grave do cônjuge, companheira, ascendente, descendente ou irmão;
- necessidade de tratamento médico.

A permissão é concedida pelo **diretor do estabelecimento** onde se encontra o preso. A permanência fora terá a duração necessária à finalidade da saída.

! Cai muito: permissão de saída tem **escolta** e é concedida pelo **diretor**. Saída temporária é **sem vigilância direta** e é autorizada pelo **juiz da execução**.

## Saída temporária (arts. 122 a 125)
Para condenados do regime **semiaberto**, sem vigilância direta. Depois da Lei nº 14.843/2024, a saída temporária ficou restrita à **frequência a curso** supletivo profissionalizante, de ensino médio ou superior, pelo tempo necessário às atividades escolares.
- Depende de comportamento adequado e do cumprimento de 1/6 da pena (primário) ou 1/4 (reincidente).
- Não tem direito à saída temporária o condenado que cumpre pena por crime hediondo ou com violência ou grave ameaça contra pessoa.

? Por ser uma mudança recente, confira sempre a redação atual dos arts. 122 a 125.

## Monitoração eletrônica (arts. 146-A a 146-D)
O juiz pode definir a fiscalização por meio da monitoração eletrônica, entre outros casos, na saída temporária e na prisão domiciliar. O condenado deve receber visitas do servidor responsável, responder aos contatos e **abster-se de remover, violar ou danificar** o equipamento.`,
  },
  {
    id: 'pen-5-concurso-pessoas',
    subject: 'penal',
    title: 'Concurso de pessoas e crimes contra a pessoa mais cobrados',
    minutes: 6,
    body: `## Concurso de pessoas (art. 29)
Quem, de qualquer modo, concorre para o crime incide nas penas a ele cominadas, **na medida de sua culpabilidade**.
- **Participação de menor importância:** a pena pode ser diminuída de 1/6 a 1/3.
- **Cooperação dolosamente distinta:** se algum dos concorrentes quis participar de crime menos grave, recebe a pena deste, aumentada até a metade se o resultado mais grave era previsível.
- As **circunstâncias pessoais** não se comunicam, salvo quando elementares do crime (art. 30).

! Elementares se comunicam ao coautor que as conhece. Exemplo: a condição de funcionário público, no peculato, se estende ao particular que sabia dela.

## Homicídio (art. 121)
- Simples: reclusão de 6 a 20 anos.
- Qualificado (motivo torpe, fútil, meio cruel, recurso que dificulte a defesa, etc.): reclusão de 12 a 30 anos.
- O homicídio contra integrante do sistema prisional, no exercício da função ou em decorrência dela, ou contra seu cônjuge ou parente até o 3º grau em razão dessa condição, é **qualificado** e **hediondo**.

## Lesão corporal (art. 129)
A pena é aumentada de 1/3 a 2/3 se a lesão é praticada contra integrante do sistema prisional, no exercício da função ou em decorrência dela.

? Questões sobre a carreira costumam cobrar exatamente esses dispositivos que protegem os agentes de segurança.`,
  },
  {
    id: 'pp-4-provas',
    subject: 'processo_penal',
    title: 'Provas no processo penal',
    minutes: 6,
    body: `## Princípios
- **Livre convencimento motivado:** o juiz forma sua convicção pela livre apreciação da prova produzida em contraditório, mas deve fundamentar (art. 155).
- O juiz **não pode fundamentar a decisão exclusivamente** nos elementos do inquérito, ressalvadas as provas cautelares, não repetíveis e antecipadas.

## Provas ilícitas (art. 157)
São **inadmissíveis** e devem ser desentranhadas do processo. Também são inadmissíveis as provas **derivadas** das ilícitas (frutos da árvore envenenada), salvo quando:
- não evidenciado o nexo de causalidade; ou
- puderem ser obtidas por uma **fonte independente**.

## Exame de corpo de delito (art. 158)
Quando a infração deixar vestígios, é **indispensável** o exame de corpo de delito, direto ou indireto, e **a confissão não pode supri-lo**.

## Cadeia de custódia (arts. 158-A a 158-F)
Conjunto de procedimentos para manter e documentar a história cronológica do vestígio, do reconhecimento até o descarte.

! Para o policial penal: material apreendido em revista (celular, droga, arma artesanal) deve ser preservado e documentado corretamente, para que a prova não seja anulada.

## Busca pessoal (art. 244)
Independe de mandado no caso de prisão ou quando houver **fundada suspeita** de que a pessoa esteja na posse de arma proibida ou de objetos que constituam corpo de delito.`,
  },
  {
    id: 'le-4-organizacao',
    subject: 'leg_especial',
    title: 'Organização criminosa (Lei nº 12.850/2013)',
    minutes: 6,
    body: `## Conceito (art. 1º, § 1º)
Associação de **4 ou mais pessoas**, estruturalmente ordenada e com divisão de tarefas, ainda que informal, com objetivo de obter vantagem mediante a prática de infrações penais com penas máximas **superiores a 4 anos**, ou de caráter transnacional.

! Não confunda: **associação criminosa** (Código Penal, art. 288) exige **3 ou mais pessoas**, sem os demais requisitos.

## Crime (art. 2º)
Promover, constituir, financiar ou integrar organização criminosa: reclusão de **3 a 8 anos**, e multa.
- A pena aumenta até a metade se houver emprego de arma de fogo.
- A pena é agravada para quem exerce o **comando**.
- Lideranças armadas ou com armas à disposição iniciam o cumprimento da pena em **estabelecimento de segurança máxima**.
- O condenado por integrar organização criminosa **não poderá progredir de regime** nem obter livramento condicional se houver elementos que indiquem a manutenção do vínculo associativo.

## Meios de obtenção de prova (art. 3º)
Colaboração premiada, captação ambiental, ação controlada, acesso a registros, interceptação telefônica, afastamento de sigilos, infiltração de agentes e cooperação entre instituições.

? No sistema prisional, este tema aparece junto com o RDD: há RDD para presos com fundadas suspeitas de envolvimento com organização criminosa.`,
  },
  {
    id: 'le-5-maria-penha',
    subject: 'leg_especial',
    title: 'Lei Maria da Penha (Lei nº 11.340/2006): pontos essenciais',
    minutes: 5,
    body: `## Âmbito
Violência doméstica e familiar contra a mulher: qualquer ação ou omissão baseada no gênero que cause morte, lesão, sofrimento físico, sexual ou psicológico e dano moral ou patrimonial, no âmbito da **unidade doméstica, da família** ou de **relação íntima de afeto**, independentemente de coabitação.

## Formas de violência (art. 7º)
Física, psicológica, sexual, patrimonial e moral.

## Pontos mais cobrados
- **Não se aplica a Lei nº 9.099/95** aos crimes praticados com violência doméstica e familiar contra a mulher (art. 41).
- É vedada a aplicação de penas de **cesta básica** ou outras de prestação pecuniária, e a substituição por pena que implique só pagamento de multa (art. 17).
- **Descumprir medida protetiva** de urgência é crime (art. 24-A).
- As medidas protetivas podem ser concedidas pelo juiz independentemente de tipificação penal ou de registro de ocorrência.

! Na ação penal pública condicionada à representação, a renúncia só é admitida **perante o juiz**, em audiência designada para essa finalidade, antes do recebimento da denúncia (art. 16).`,
  },
  {
    id: 'adm-4-processo',
    subject: 'administrativo',
    title: 'Processo administrativo disciplinar: o que todo servidor precisa saber',
    minutes: 5,
    body: `Todo servidor está sujeito ao regime disciplinar do seu estatuto. As regras exatas (prazos e penalidades) estão no estatuto estadual indicado no edital, mas a lógica é a mesma em todo o país.

## Garantias
- **Contraditório e ampla defesa** em processo administrativo (CF, art. 5º, LV).
- **Súmula Vinculante 5:** a falta de defesa técnica por advogado no processo administrativo disciplinar **não ofende** a Constituição.
- As instâncias penal, civil e administrativa são, em regra, **independentes**.

! A absolvição criminal só repercute no processo administrativo quando reconhece a **inexistência do fato** ou a **negativa de autoria**. A absolvição por falta de provas não impede a punição administrativa.

## Fases típicas do PAD
- **Instauração:** por portaria.
- **Inquérito:** instrução, defesa e relatório da comissão.
- **Julgamento:** pela autoridade competente.

## Penalidades mais comuns nos estatutos
Advertência, suspensão, demissão, cassação de aposentadoria ou disponibilidade e destituição de cargo em comissão.

? Para a prova, faça uma tabela com as penalidades e quem as aplica no estatuto estadual.`,
  },
  {
    id: 'pt-4-interpretacao',
    subject: 'portugues',
    title: 'Interpretação de texto: como a banca pensa',
    minutes: 5,
    body: `Interpretação é a parte de Português que mais cai. A boa notícia: ela tem padrões.

## Compreender x interpretar
- **Compreender** é identificar o que o texto **diz**, de forma explícita.
- **Interpretar** é concluir o que o texto **permite inferir**, sem extrapolar.

## Os três erros de alternativa
- **Extrapolação:** vai além do que o texto permite. "O autor defende o fim das prisões" quando ele só criticou a superlotação.
- **Redução:** pega uma parte e trata como o todo.
- **Contradição:** diz o oposto do texto, muitas vezes trocando uma palavra.

! Desconfie de alternativas com generalizações (**todos, sempre, nunca, apenas**) quando o texto foi cuidadoso.

## Método rápido
1. Leia o **comando** da questão primeiro.
2. Leia o texto procurando a **ideia central** de cada parágrafo.
3. Volte ao trecho citado na questão antes de marcar.
4. Elimine as alternativas que extrapolam, reduzem ou contradizem.

? Em questões de reescrita, verifique duas coisas: a correção gramatical e a manutenção do sentido original.`,
  },
  {
    id: 'info-3-windows',
    subject: 'informatica',
    title: 'Sistema operacional e atalhos que mais caem',
    minutes: 4,
    body: `## Atalhos do Windows
- **Windows + E:** abre o Explorador de Arquivos.
- **Windows + D:** mostra a área de trabalho.
- **Windows + L:** bloqueia o computador.
- **Alt + Tab:** alterna entre janelas abertas.
- **Ctrl + Shift + Esc:** abre o Gerenciador de Tarefas.
- **Shift + Delete:** exclui o arquivo **sem enviar para a Lixeira**.

! Pegadinha: arquivo excluído de **pen drive** ou de **unidade de rede** normalmente não vai para a Lixeira.

## Atalhos de edição
- **Ctrl + C / X / V:** copiar, recortar, colar.
- **Ctrl + Z / Y:** desfazer, refazer.
- **Ctrl + A:** selecionar tudo.

## Conceitos
- **Extensões comuns:** .docx (texto), .xlsx (planilha), .pdf, .exe (executável, atenção a anexos de e-mail).
- **Nuvem:** armazenamento em servidores acessados pela internet (OneDrive, Google Drive). Sincronizar mantém a mesma versão em vários dispositivos.

? Questões costumam descrever uma situação e perguntar o atalho ou o efeito. Treine com a pergunta "o que acontece se...".`,
  },
];

module.exports = { QUESTIONS2, FLASHCARDS2, MATERIALS2 };
