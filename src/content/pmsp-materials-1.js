'use strict';

// Resumos da PM-SP (parte 1): estratégia de prova, Língua Portuguesa e Matemática.
// Formato: "## " título, "- " lista, "! " cai muito, "? " dica, **negrito**.
module.exports = [
  {
    id: 'pmsp-est-1',
    subject: 'estrategia',
    title: 'Como é a prova e como atacar cada parte',
    minutes: 5,
    body: `A prova de Soldado PM de 2ª Classe tem **duas partes no mesmo dia**, em 5 horas: 60 questões objetivas e uma redação.

## A prova objetiva
- **60 questões** de 5 alternativas (A a E), 1 ponto cada.
- Língua Portuguesa **20**, Matemática **15**, Conhecimentos Gerais **15**, Informática **5**, Administração Pública **5**.
- É preciso fazer pelo menos **30 pontos** para seguir no concurso.

## A redação
- Texto **dissertativo-argumentativo**, de até 30 linhas, a partir de textos de apoio.
- Nota de 0 a 40; o mínimo é **20**.
- Só é corrigida a redação de quem atinge o mínimo da objetiva.

## Onde está a sua nota
Português e Matemática somam **35 das 60 questões**. Quem domina as duas já tem mais da metade da prova na mão.

! Português (20 questões) é a disciplina que mais pesa. Interpretação de texto aparece em quase todo bloco de português da VUNESP.

## Ordem sugerida no dia
- Comece por Português, enquanto a cabeça está descansada.
- Faça a redação no meio da prova, com calma, e passe a limpo.
- Deixe as contas mais longas de Matemática para depois das questões rápidas.
- Reserve os últimos 15 minutos para passar o gabarito.

? Não deixe questão em branco: não há desconto por erro. Na dúvida, elimine as alternativas absurdas e marque a mais provável.`,
  },

  // ---------------- LÍNGUA PORTUGUESA ----------------
  {
    id: 'pmsp-pt-1',
    subject: 'portugues',
    title: 'Leitura e interpretação de textos',
    minutes: 6,
    body: `A VUNESP cobra interpretação em quase todas as questões de Português. A regra de ouro: **responda pelo texto, não pela sua opinião**.

## Compreender x interpretar
- **Compreender**: identificar o que está escrito (quem, o quê, quando).
- **Interpretar**: tirar uma conclusão que o texto permite, mesmo sem dizer com todas as letras (inferência).

## Pegadinhas mais comuns
- **Extrapolação**: a alternativa vai além do que o texto diz. "O autor afirma que todos os jovens..." quando o texto falou de "muitos".
- **Redução**: a alternativa pega só uma parte do texto como se fosse a ideia principal.
- **Contradição**: a alternativa diz o oposto do texto, às vezes trocando uma palavra só ("aumentou" por "diminuiu").
- Palavras absolutas como **sempre, nunca, todos, nenhum, somente** costumam indicar alternativa errada.

## Tipos de texto
- **Narrativo**: conta fatos com personagens, tempo e lugar.
- **Descritivo**: mostra características.
- **Dissertativo-argumentativo**: defende um ponto de vista com argumentos (é o tipo da sua redação).
- **Injuntivo**: dá instruções (manuais, receitas).

## Como ler na prova
- Leia primeiro as perguntas, depois o texto.
- Sublinhe conectivos (mas, porém, portanto, embora): eles mostram a direção do raciocínio.
- Volte ao trecho citado na questão e leia a frase anterior e a seguinte.

! "De acordo com o texto" pede o que está escrito. "Infere-se" ou "conclui-se" pede o que se deduz com segurança a partir do texto.

? Quando duas alternativas parecerem certas, procure no texto a palavra que comprova cada uma. Fica a que tiver prova.`,
  },
  {
    id: 'pmsp-pt-2',
    subject: 'portugues',
    title: 'Sinônimos, antônimos e sentido figurado',
    minutes: 5,
    body: `Questões de vocabulário pedem o sentido da palavra **dentro do texto**, não o do dicionário isolado.

## Relações de sentido
- **Sinônimos**: sentido parecido (ágil e rápido).
- **Antônimos**: sentido oposto (ágil e lento).
- **Homônimos**: mesma pronúncia ou escrita, sentidos diferentes (cela de prisão e sela do cavalo; conserto e concerto).
- **Parônimos**: parecidos, mas diferentes: **eminente** (importante) x **iminente** (prestes a acontecer); **ratificar** (confirmar) x **retificar** (corrigir); **descrição** x **discrição**.

## Sentido próprio x figurado
- **Próprio (denotativo)**: literal. "A pedra caiu."
- **Figurado (conotativo)**: simbólico. "Ele tem um coração de pedra."

## Figuras de linguagem que mais caem
- **Metáfora**: comparação sem "como". "Aquele policial é uma rocha."
- **Comparação**: com "como", "tal qual". "Firme como uma rocha."
- **Metonímia**: troca de um termo por outro relacionado. "Li Machado de Assis" (a obra pelo autor).
- **Hipérbole**: exagero. "Já falei mil vezes."
- **Eufemismo**: suaviza. "Ele partiu desta para melhor."
- **Ironia**: diz o contrário do que pensa.
- **Antítese**: ideias opostas lado a lado. "Riso e choro."
- **Prosopopeia**: dá ações humanas a coisas. "O vento sussurrava."

! Para achar o sinônimo certo, troque a palavra do texto por cada alternativa e veja qual mantém o sentido da frase inteira.

? Cuidado com palavras de vários sentidos: "cobrar" pode ser exigir pagamento ou exigir uma atitude. O contexto decide.`,
  },
  {
    id: 'pmsp-pt-3',
    subject: 'portugues',
    title: 'Pontuação: vírgula sem medo',
    minutes: 6,
    body: `A vírgula é a pontuação mais cobrada. Comece pela regra que mais derruba candidatos.

## Vírgula proibida
- Entre **sujeito e verbo**: "Os policiais do batalhão, chegaram cedo." (errado)
- Entre **verbo e complemento**: "Entreguei, o relatório ao sargento." (errado)

## Vírgula obrigatória
- Para separar **itens de uma enumeração**: comprei arroz, feijão e café.
- Para isolar o **vocativo**: "Soldado, apresente-se."
- Para isolar o **aposto explicativo**: "São Paulo, a maior cidade do país, tem..."
- Para isolar **adjunto adverbial deslocado** longo: "Durante a madrugada, a ronda foi reforçada."
- Antes de conjunções **adversativas**: mas, porém, contudo, todavia, entretanto.
- Para isolar **orações adjetivas explicativas**: "Os candidatos, que estudaram, passaram." (todos estudaram)

## Explicativa x restritiva
- **Com vírgula (explicativa)**: "Os soldados, que treinaram, foram aprovados." → todos treinaram.
- **Sem vírgula (restritiva)**: "Os soldados que treinaram foram aprovados." → só os que treinaram.

## Outros sinais
- **Ponto e vírgula**: separa itens longos ou orações que já têm vírgula.
- **Dois-pontos**: anuncia explicação, citação ou enumeração.
- **Travessão**: marca fala ou destaca um trecho (como a vírgula dupla).

! A VUNESP adora trocar uma oração restritiva por explicativa e perguntar se o sentido mudou. Mudou: a vírgula altera quem está incluído.

? Adjunto adverbial curto no início da frase tem vírgula facultativa: "Hoje(,) haverá treino."`,
  },
  {
    id: 'pmsp-pt-4',
    subject: 'portugues',
    title: 'Classes de palavras',
    minutes: 6,
    body: `São **10 classes**. A prova cobra principalmente a função da palavra na frase.

## As variáveis (mudam de forma)
- **Substantivo**: nomeia (policial, cidade, coragem).
- **Adjetivo**: caracteriza o substantivo (policial **atento**).
- **Artigo**: o, a, os, as, um, uma.
- **Numeral**: dois, segundo, dobro, metade.
- **Pronome**: substitui ou acompanha o nome (ele, este, meu, que, alguém).
- **Verbo**: ação, estado ou fenômeno (patrulhar, estar, chover).

## As invariáveis (não mudam)
- **Advérbio**: modifica verbo, adjetivo ou outro advérbio (chegou **cedo**; **muito** atento).
- **Preposição**: liga termos (de, para, com, por, sem, até).
- **Conjunção**: liga orações (e, mas, porque, embora, quando).
- **Interjeição**: expressa emoção (ufa!, socorro!).

## Conjunções e o sentido
- **Adição**: e, nem, também.
- **Oposição**: mas, porém, contudo, todavia, no entanto.
- **Conclusão**: portanto, logo, por isso.
- **Causa**: porque, já que, visto que.
- **Concessão**: embora, ainda que, mesmo que (ideia contrária que não impede o fato).
- **Condição**: se, caso, desde que.

! A questão clássica: "a palavra destacada pode ser substituída, sem mudança de sentido, por..." Troque "embora" por "mas" e o sentido muda: concessão não é o mesmo que oposição direta.

? Mesma palavra, classes diferentes: "O **jantar** está pronto" (substantivo) x "Vou **jantar**" (verbo). Olhe a função na frase.`,
  },
  {
    id: 'pmsp-pt-5',
    subject: 'portugues',
    title: 'Concordância verbal e nominal',
    minutes: 7,
    body: `Concordância é o verbo (ou o adjetivo) combinando com o termo a que se refere.

## Concordância verbal: o básico
O verbo concorda com o **sujeito** em número e pessoa: "Os soldados **chegaram**."

## Casos que mais caem
- **Sujeito depois do verbo**: continua mandando. "**Chegaram** os novos recrutas."
- **Verbo haver** no sentido de existir ou de tempo passado é **impessoal** (fica no singular): "**Houve** muitas ocorrências"; "**Há** dois anos."
- **Verbo fazer** indicando tempo também fica no singular: "**Faz** três meses."
- **Existir**, ao contrário, concorda: "**Existem** muitas ocorrências."
- **Voz passiva sintética** (com "se"): o verbo concorda: "**Vendem-se** casas"; "**Alugam-se** salas."
- **Índice de indeterminação** (verbo com preposição): singular: "**Precisa-se** de soldados."
- **Um dos que**: o verbo vai ao plural: "Ele é um dos que mais **estudam**."
- **Porcentagem**: concorda com o número ou com o termo que vem depois: "30% dos candidatos **faltaram**."

## Concordância nominal
- O adjetivo concorda com o substantivo: "farda **limpa**", "fardas **limpas**".
- Adjetivo depois de dois substantivos de gêneros diferentes: masculino plural ou concorda com o mais próximo: "rua e bairro **calmos**".
- **Meio** (= um pouco) não varia: "Ela está **meio** cansada." **Meia** (= metade) varia: "**meia** hora."
- **Anexo, incluso, obrigado, mesmo** concordam: "Seguem **anexas** as fotos"; "Ela disse: **obrigada**."
- **É proibido, é necessário, é bom**: sem artigo, fica invariável ("É proibido entrada"); com artigo, concorda ("É proibida **a** entrada").

! "Haver" no sentido de existir sempre no singular, inclusive na locução: "**Deve haver** muitos candidatos" (e não "devem haver").

? Para achar o sujeito, pergunte ao verbo "quem?" ou "o quê?". O que responder é o sujeito, esteja ele antes ou depois.`,
  },
  {
    id: 'pmsp-pt-6',
    subject: 'portugues',
    title: 'Regência verbal e nominal',
    minutes: 6,
    body: `Regência é a relação entre um termo e o seu complemento, com ou sem preposição.

## Verbos que mudam de sentido
- **Assistir a** (ver): "Assisti **ao** jogo." **Assistir** sem preposição (ajudar): "O médico assistiu o ferido."
- **Aspirar a** (desejar): "Aspira **ao** cargo." **Aspirar** sem preposição (inalar): "Aspirou o ar puro."
- **Visar a** (ter como objetivo): "Visa **à** aprovação." **Visar** sem preposição (mirar ou dar visto): "Visou o alvo."

## Verbos que pedem preposição
- **Obedecer a / desobedecer a**: "Obedeça **ao** regulamento."
- **Chegar a, ir a**: "Cheguei **ao** quartel" (na fala se diz "cheguei no", mas a norma pede "a").
- **Gostar de**, **precisar de**, **lembrar-se de**, **esquecer-se de**.

## Sem preposição
- **Implicar** (acarretar): "A falta implica punição" (e não "implica em").
- **Namorar**: "Ela namora o soldado" (e não "com o").

## Preferir
Prefere-se **uma coisa a outra**: "Prefiro estudar **a** sair." Não se usa "mais" nem "do que": "prefiro mais isso do que aquilo" está errado.

## Regência nominal
- Acessível **a**, apto **a/para**, atento **a**, contrário **a**, favorável **a**, residente **em**, situado **em**.

! Regência e crase andam juntas: se o verbo pede "a" e o termo seguinte é feminino com artigo, aparece crase: "Assisti **à** palestra"; "Obedeço **à** lei."

? Na dúvida sobre a preposição, troque o complemento por "isso": "assisti **a** isso", "obedeço **a** isso".`,
  },
  {
    id: 'pmsp-pt-7',
    subject: 'portugues',
    title: 'Colocação pronominal',
    minutes: 5,
    body: `É a posição dos pronomes oblíquos átonos (me, te, se, o, a, lhe, nos, vos, os, as, lhes) em relação ao verbo.

## As três posições
- **Próclise**: antes do verbo. "Não **me** chame."
- **Ênclise**: depois do verbo, com hífen. "Chame-**me** às 6h."
- **Mesóclise**: no meio do verbo. "Chamar-**te**-ei amanhã."

## Próclise obrigatória (palavras atrativas)
O pronome vai antes do verbo quando há antes dele:
- **Palavras negativas**: não, nunca, jamais, ninguém, nada. "Nunca **o** vi."
- **Pronomes relativos**: que, quem, onde, o qual. "O soldado que **me** ajudou."
- **Advérbios** (sem vírgula depois): "Aqui **se** estuda."
- **Conjunções subordinativas**: quando, se, embora, porque. "Quando **me** chamaram..."
- **Pronomes indefinidos**: tudo, alguém, todos. "Tudo **se** resolveu."

## Ênclise obrigatória
- **No início da frase**: "Diga-**me** a verdade" (nunca "Me diga" na norma-padrão escrita).
- Depois de vírgula ou pausa: "Se puder, avise-**me**."

## Mesóclise
Só com verbo no **futuro do presente** ou **futuro do pretérito**, sem palavra atrativa: "Far-**se**-á a revista"; "Dir-**lhe**-ia a verdade."

! Pegadinha clássica: frase começando com pronome. "Me empresta a caneta?" está errado na norma-padrão. O certo é "Empresta-**me** a caneta?"

? Com palavra atrativa, a próclise vence até a mesóclise: "Não **se** fará a revista" (e não "far-se-á").`,
  },
  {
    id: 'pmsp-pt-8',
    subject: 'portugues',
    title: 'Crase sem decoreba',
    minutes: 6,
    body: `Crase é a fusão da preposição **a** com o artigo feminino **a** (ou com o "a" inicial de aquele, aquela, aquilo).

## Teste rápido
Troque a palavra feminina por uma masculina. Se aparecer **ao**, há crase.
- Fui **à** delegacia. → Fui **ao** batalhão. (crase)
- Conheço **a** sargento. → Conheço **o** sargento. (sem crase)

## Crase obrigatória
- Antes de **horas determinadas**: o plantão começa **às** 7h.
- Em **locuções femininas**: **às** pressas, **à** noite, **à** medida que, **à** frente de.
- Com "**à moda de**", mesmo oculta: bife **à** milanesa.
- Com **aquele, aquela, aquilo** quando o verbo pede "a": "Refiro-me **àquele** caso."

## Crase proibida
- Antes de **palavra masculina**: andar a cavalo.
- Antes de **verbo**: começou a estudar.
- Antes de **pronomes pessoais e de tratamento** (exceto senhora, senhorita, dona): entreguei a ela; a Vossa Excelência.
- Entre **palavras repetidas**: cara a cara, frente a frente.
- Antes de **"a" singular seguido de palavra no plural**: refiro-me a pessoas.

## Crase facultativa
- Antes de **pronome possessivo feminino** no singular: entreguei **a/à** minha chefe.
- Antes de **nome próprio feminino** de pessoa: falei **a/à** Maria.
- Depois de **até**: fui **até a/à** porta.

! Nomes de lugares: use o teste do "volto de". Se você **volta da**, há crase: vou **à** Bahia (volto da Bahia). Se **volta de**, não há: vou **a** São Paulo (volto de São Paulo).

? "Às vezes" (= de vez em quando) tem crase. "As vezes que fui lá" (= as ocasiões) não tem.`,
  },

  // ---------------- MATEMÁTICA ----------------
  {
    id: 'pmsp-mat-1',
    subject: 'matematica',
    title: 'Números, frações e MMC',
    minutes: 6,
    body: `A base de toda a prova de Matemática. Errar uma operação aqui derruba a questão inteira.

## Conjuntos
- **Naturais (N)**: 0, 1, 2, 3...
- **Inteiros (Z)**: ..., -2, -1, 0, 1, 2...
- **Racionais (Q)**: podem ser escritos como fração: 1/2, 0,75, -3.

## Sinais
- Multiplicação e divisão: sinais iguais dão **+**, sinais diferentes dão **–**. (-3) × (-4) = 12; (-12) ÷ 3 = -4.
- Ordem das operações: **parênteses → potência → multiplicação/divisão → soma/subtração**.

## Frações
- Somar ou subtrair: iguale os denominadores (pelo MMC). 1/2 + 1/3 = 3/6 + 2/6 = **5/6**.
- Multiplicar: numerador com numerador, denominador com denominador. 2/3 × 3/4 = 6/12 = **1/2**.
- Dividir: mantenha a primeira e multiplique pelo inverso da segunda. 1/2 ÷ 1/4 = 1/2 × 4 = **2**.
- "2/5 de 300" = 300 ÷ 5 × 2 = **120**.

## MMC (mínimo múltiplo comum)
Menor número que é múltiplo de todos. Use para problemas de **coincidência**.
- Exemplo: uma viatura passa num ponto a cada 12 min e outra a cada 18 min. Saíram juntas às 8h. Quando passam juntas de novo? MMC(12, 18) = **36** → às **8h36**.

## MDC (máximo divisor comum)
Maior número que divide todos. Use para **dividir em partes iguais, do maior tamanho possível**.
- Exemplo: 24 e 36 coletes em caixas iguais, com o máximo por caixa: MDC = **12** coletes por caixa.

! Palavras-chave: "juntos de novo", "ao mesmo tempo" → MMC. "Maior tamanho possível", "dividir igualmente" → MDC.

? Converta decimais em fração para facilitar: 0,25 = 1/4; 0,5 = 1/2; 0,75 = 3/4; 0,2 = 1/5.`,
  },
  {
    id: 'pmsp-mat-2',
    subject: 'matematica',
    title: 'Razão, proporção e regra de três',
    minutes: 7,
    body: `A regra de três resolve boa parte das questões de Matemática da VUNESP.

## Razão e proporção
- **Razão**: divisão entre duas grandezas. 15 acertos em 20 questões = 15/20 = **3/4**.
- **Proporção**: igualdade de razões. 2/3 = 6/9. Produto dos meios = produto dos extremos (2 × 9 = 3 × 6).

## Grandezas
- **Diretamente proporcionais**: uma aumenta, a outra aumenta na mesma proporção (mais horas, mais quilômetros).
- **Inversamente proporcionais**: uma aumenta, a outra diminui (mais viaturas, menos tempo para cobrir a área).

## Regra de três simples direta
Uma viatura percorre 120 km com 10 litros. Quantos litros para 300 km?
- 120 km → 10 L
- 300 km → x
- 120x = 300 × 10 → x = 3000 ÷ 120 = **25 litros**.

## Regra de três simples inversa
6 policiais fazem a ronda em 8 horas. Quantas horas com 4 policiais?
- Mais policiais, menos tempo: é **inversa**. Inverta uma das colunas.
- 6 × 8 = 4 × x → x = 48 ÷ 4 = **12 horas**.

## Regra de três composta
Compare cada grandeza com a da incógnita, uma de cada vez, e veja se é direta ou inversa.
- 5 soldados pintam 2 muros em 6 dias. Quantos dias para 10 soldados pintarem 8 muros?
- Muros: mais muros, mais dias (direta). Soldados: mais soldados, menos dias (inversa).
- x = 6 × (8/2) × (5/10) = 6 × 4 × 0,5 = **12 dias**.

! Antes de montar a conta, pergunte: "se uma aumenta, a outra aumenta ou diminui?". Esse é o passo que mais gera erro.

? Divisão em partes proporcionais: dividir R$ 900 em partes proporcionais a 2 e 3 → 2 + 3 = 5 partes de R$ 180 → **R$ 360 e R$ 540**.`,
  },
  {
    id: 'pmsp-mat-3',
    subject: 'matematica',
    title: 'Porcentagem sem complicação',
    minutes: 6,
    body: `Porcentagem é uma fração de denominador 100. 25% = 25/100 = 0,25.

## Calcular X% de um valor
- Multiplique pelo decimal: 15% de 240 = 0,15 × 240 = **36**.
- Atalhos: 10% = divide por 10; 1% = divide por 100; 50% = metade; 25% = um quarto.
- 35% de 200 = 10% (20) × 3 + 5% (10) = **70**.

## Aumentos e descontos (fator)
- Aumento de 20%: multiplique por **1,20**.
- Desconto de 20%: multiplique por **0,80**.
- Um produto de R$ 150 com 12% de desconto: 150 × 0,88 = **R$ 132**.

## Aumentos sucessivos (não some as porcentagens)
- Aumento de 10% e depois mais 10%: 1,10 × 1,10 = 1,21 → aumento total de **21%** (e não 20%).
- Aumento de 20% seguido de desconto de 20%: 1,20 × 0,80 = 0,96 → **queda de 4%**.

## Quanto por cento um valor é de outro
- 18 acertos em 24 questões: 18 ÷ 24 = 0,75 = **75%**.
- Variação percentual = (novo – antigo) ÷ antigo. De 80 para 100: 20 ÷ 80 = **25% de aumento**.

## Achar o valor original
- Depois de um aumento de 25%, o preço ficou R$ 250. Qual era? 250 ÷ 1,25 = **R$ 200**.

! A pegadinha preferida: aumento e desconto de mesmo percentual **não se anulam**. Sempre multiplique os fatores.

? Para variação percentual, divida sempre pelo valor **antigo** (o de partida).`,
  },
  {
    id: 'pmsp-mat-4',
    subject: 'matematica',
    title: 'Média aritmética, equações e sistemas',
    minutes: 7,
    body: `## Média aritmética
Soma dos valores dividida pela quantidade.
- Notas 6, 7 e 8: (6 + 7 + 8) ÷ 3 = **7**.
- **Média ponderada**: cada valor tem um peso. Nota 6 (peso 1) e nota 9 (peso 2): (6×1 + 9×2) ÷ 3 = 24 ÷ 3 = **8**.
- Para achar a soma a partir da média: soma = média × quantidade. 5 soldados com média de 70 kg somam **350 kg**.

## Equação do 1º grau
Isole o x fazendo a operação inversa dos dois lados.
- 3x + 5 = 20 → 3x = 15 → x = **5**.
- 2(x – 4) = x + 6 → 2x – 8 = x + 6 → x = **14**.

## Montando a equação a partir do texto
- "O dobro de um número mais 10 é 50": 2x + 10 = 50 → x = **20**.
- "Um número somado à sua metade dá 45": x + x/2 = 45 → 3x/2 = 45 → x = **30**.

## Sistema de equações do 1º grau
Duas equações, duas incógnitas.
- Num batalhão há 40 viaturas entre carros e motos, com 130 rodas no total. Quantos carros?
- c + m = 40 e 4c + 2m = 130.
- Da primeira: m = 40 – c. Substituindo: 4c + 2(40 – c) = 130 → 2c + 80 = 130 → c = **25 carros** (e 15 motos).

## Método da adição
Some as equações para eliminar uma incógnita: x + y = 10 e x – y = 4 → somando, 2x = 14 → x = **7**, y = **3**.

! Confira a resposta voltando ao enunciado: 25 carros (100 rodas) + 15 motos (30 rodas) = 130 rodas. Se não fechar, a equação foi montada errada.

? Muitas vezes dá para testar as alternativas no enunciado em vez de resolver o sistema. Comece pela do meio.`,
  },
  {
    id: 'pmsp-mat-5',
    subject: 'matematica',
    title: 'Sistema métrico, tabelas e gráficos',
    minutes: 6,
    body: `## Unidades de medida
- **Comprimento**: km, hm, dam, **m**, dm, cm, mm. Cada degrau vale ×10. 1 km = 1.000 m; 1 m = 100 cm.
- **Massa**: kg, hg, dag, **g**, dg, cg, mg. 1 kg = 1.000 g; 1 tonelada = 1.000 kg.
- **Capacidade**: kL, hL, daL, **L**, dL, cL, mL. 1 L = 1.000 mL.
- **Área**: cada degrau vale ×**100**. 1 m² = 10.000 cm²; 1 km² = 1.000.000 m².
- **Volume**: cada degrau vale ×**1.000**. 1 m³ = 1.000 L; **1 dm³ = 1 L**.

## Tempo
- 1 hora = 60 min = 3.600 s.
- 1,5 h = 1 h 30 min (e não 1 h 50 min!).
- 0,25 h = 15 min; 0,2 h = 12 min.

## Velocidade
- Velocidade = distância ÷ tempo. 180 km em 2 h = **90 km/h**.
- Para passar de km/h para m/s, divida por 3,6. 72 km/h = **20 m/s**.

## Tabelas e gráficos
- **Gráfico de barras ou colunas**: compara quantidades.
- **Gráfico de linhas**: mostra evolução no tempo.
- **Gráfico de setores (pizza)**: mostra partes de um todo (soma 100% ou 360°).
- Leia título, eixos e unidade antes de calcular. Muitos erros vêm de ler "mil" como unidade.

! Em gráfico de setores, cada 1% equivale a 3,6°. Um setor de 90° representa **25%**.

? Questões de gráfico costumam pedir porcentagem ou diferença entre dois valores. Escreva os números que vai usar antes de calcular.`,
  },
  {
    id: 'pmsp-mat-6',
    subject: 'matematica',
    title: 'Geometria: perímetro, área, volume e Pitágoras',
    minutes: 7,
    body: `## Perímetro
Soma de todos os lados. Retângulo de 8 m por 5 m: 8 + 8 + 5 + 5 = **26 m**.
- Circunferência: C = 2 × π × r. Com r = 10 m e π = 3,14: **62,8 m**.

## Áreas
- **Quadrado**: lado × lado. Lado 6 → **36**.
- **Retângulo**: base × altura. 8 × 5 = **40**.
- **Triângulo**: (base × altura) ÷ 2. Base 10, altura 6 → **30**.
- **Trapézio**: (base maior + base menor) × altura ÷ 2.
- **Círculo**: π × r². Raio 5, π = 3 → **75**.

## Volumes
- **Cubo**: aresta³. Aresta 3 → **27**.
- **Paralelepípedo (caixa)**: comprimento × largura × altura. 2 m × 3 m × 1,5 m = **9 m³** = 9.000 litros.
- **Cilindro**: π × r² × altura.

## Teorema de Pitágoras
No triângulo retângulo: **hipotenusa² = cateto² + cateto²**.
- Catetos 6 e 8: h² = 36 + 64 = 100 → h = **10**.
- Triângulos que aparecem sempre: **3-4-5**, **6-8-10**, **5-12-13** (e seus múltiplos).
- Exemplo: uma escada de 5 m encostada num muro, com o pé a 3 m da parede, alcança **4 m** de altura.

## Escala
- Escala 1:500 → 1 cm no desenho = 500 cm (5 m) no real.

! Se a medida dobra, a **área** fica 4 vezes maior e o **volume** 8 vezes maior.

? Converta todas as medidas para a mesma unidade antes de calcular. Misturar metros com centímetros é o erro mais comum.`,
  },
  {
    id: 'pmsp-mat-7',
    subject: 'matematica',
    title: 'Raciocínio lógico e situações-problema',
    minutes: 6,
    body: `A VUNESP mistura lógica com problemas do dia a dia. O segredo é organizar as informações antes de calcular.

## Sequências
- Procure o padrão: soma fixa (2, 5, 8, 11 → +3), multiplicação (3, 6, 12, 24 → ×2) ou alternância (dois padrões intercalados).
- Sequências de letras: use a posição no alfabeto (A=1, B=2...).

## Proposições lógicas
- Negação de "**todos** são" → "**pelo menos um não** é".
- Negação de "**nenhum** é" → "**pelo menos um** é".
- Negação de "A **e** B" → "não A **ou** não B".
- Negação de "A **ou** B" → "não A **e** não B".
- Negação de "**se** A, **então** B" → "A **e** não B".

## Problemas com tabela
Quando houver pessoas, cargos e cidades (quem é quem), monte uma tabela e marque ✓ e ✗ a cada pista. Comece pelas pistas mais diretas.

## Problemas de idade e de "pagamento"
- Escreva cada pessoa como uma letra e traduza as frases em equações.
- "Daqui a 5 anos" = some 5 em todas as idades.

## Problemas de contagem simples
- Princípio multiplicativo: 3 camisas e 4 calças formam 3 × 4 = **12** combinações.
- Senha de 3 dígitos (0 a 9) com repetição: 10 × 10 × 10 = **1.000** possibilidades.

! Cuidado com a negação do "se... então": a negação de "Se chover, a ronda é cancelada" é "**Chove e a ronda não é cancelada**".

? Em situação-problema longa, sublinhe a pergunta final. Muitos candidatos acertam a conta e respondem outra coisa (o total quando a pergunta era a diferença, por exemplo).`,
  },
];
