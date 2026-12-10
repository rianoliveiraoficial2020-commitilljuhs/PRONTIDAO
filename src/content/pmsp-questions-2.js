'use strict';

// Banco PM-SP · Matemática (questões inéditas). Mesmo formato de pmsp-questions-1.js: a certa vem primeiro.
const q = (topic, level, statement, options, explanation, basis) => ({ topic, level, statement, options, explanation, basis });

module.exports = [
  // ---------- Números inteiros e racionais ----------
  q('Números inteiros e racionais', 1, 'O valor de 18 − 3 × 4 + 10 ÷ 2 é', ['11', '65', '35', '1', '23'], 'Primeiro multiplicação e divisão: 18 − 12 + 5 = 11.', 'Ordem das operações.'),
  q('Números inteiros e racionais', 1, 'Em uma noite de inverno, a temperatura passou de 6 °C para −3 °C. A variação foi uma queda de', ['9 °C', '3 °C', '6 °C', '2 °C', '18 °C'], '6 − (−3) = 9.', 'Subtração de inteiros.'),
  q('Números inteiros e racionais', 1, 'O resultado de 2/3 + 1/6 é', ['5/6', '3/9', '1/2', '3/6', '2/18'], '2/3 = 4/6; 4/6 + 1/6 = 5/6.', 'Soma de frações com mesmo denominador.'),
  q('Números inteiros e racionais', 1, 'Um tanque está com 3/5 de sua capacidade de 40 litros. Há no tanque', ['24 litros', '20 litros', '16 litros', '30 litros', '12 litros'], '40 ÷ 5 × 3 = 24.', 'Fração de uma quantidade.'),
  q('Números inteiros e racionais', 2, 'De seu salário, João gastou 1/4 com aluguel e 2/5 do que sobrou com alimentação. Que fração do salário ainda resta?', ['9/20', '7/20', '3/10', '11/20', '1/2'], 'Sobrou 3/4; gastou 2/5 de 3/4 = 3/10; resta 3/4 − 3/10 = 9/20.', 'Operações com frações.'),
  q('Números inteiros e racionais', 2, 'O valor de (0,4 + 0,35) ÷ 0,25 é', ['3', '0,3', '30', '1,75', '2,5'], '0,75 ÷ 0,25 = 3.', 'Operações com decimais.'),
  q('Números inteiros e racionais', 3, 'Uma peça de tecido foi dividida: 1/3 para uniformes, 1/4 para bandeiras e os 15 metros restantes para reserva. O comprimento total da peça era', ['36 m', '27 m', '45 m', '60 m', '24 m'], 'Resta 1 − 1/3 − 1/4 = 5/12; 5/12 do total = 15, então total = 36.', 'Equação com frações.'),

  // ---------- Mínimo múltiplo comum ----------
  q('Mínimo múltiplo comum', 1, 'O mínimo múltiplo comum entre 6 e 8 é', ['24', '48', '12', '14', '2'], '6 = 2×3 e 8 = 2³; MMC = 2³×3 = 24.', 'MMC por fatoração.'),
  q('Mínimo múltiplo comum', 1, 'Duas sirenes tocam a cada 12 e 18 minutos. Se tocaram juntas agora, voltarão a tocar juntas em', ['36 minutos', '30 minutos', '6 minutos', '54 minutos', '216 minutos'], 'MMC(12, 18) = 36.', 'Problema de MMC.'),
  q('Mínimo múltiplo comum', 2, 'Três viaturas fazem rondas que duram 20, 30 e 45 minutos. Saindo juntas às 8h, a próxima saída simultânea será às', ['11h', '9h30', '10h', '12h', '9h35'], 'MMC(20, 30, 45) = 180 minutos = 3 horas.', 'Problema de MMC.'),
  q('Mínimo múltiplo comum', 2, 'O máximo divisor comum entre 48 e 72 é', ['24', '12', '144', '6', '36'], '48 = 2⁴×3 e 72 = 2³×3²; MDC = 2³×3 = 24.', 'MDC por fatoração.'),
  q('Mínimo múltiplo comum', 3, 'Há 84 canetas e 126 cadernos para montar kits idênticos, sem sobras, no maior número possível. Cada kit terá', ['2 canetas e 3 cadernos', '4 canetas e 6 cadernos', '3 canetas e 4 cadernos', '6 canetas e 9 cadernos', '1 caneta e 2 cadernos'], 'MDC(84, 126) = 42 kits; 84÷42 = 2 e 126÷42 = 3.', 'Problema de MDC.'),

  // ---------- Razão e proporção ----------
  q('Razão e proporção', 1, 'Em uma turma há 12 mulheres e 18 homens. A razão entre mulheres e homens é', ['2/3', '3/2', '2/5', '3/5', '1/2'], '12/18 = 2/3.', 'Razão.'),
  q('Razão e proporção', 1, 'Na proporção x/15 = 4/5, o valor de x é', ['12', '10', '20', '3', '75'], '5x = 60, então x = 12.', 'Propriedade fundamental das proporções.'),
  q('Razão e proporção', 2, 'R$ 900 serão divididos entre Ana e Bia em partes proporcionais a 2 e 3. Bia receberá', ['R$ 540', 'R$ 360', 'R$ 450', 'R$ 600', 'R$ 300'], '900 ÷ 5 = 180; Bia: 3 × 180 = 540.', 'Divisão proporcional.'),
  q('Razão e proporção', 2, 'Em um mapa de escala 1 : 50 000, uma distância de 6 cm corresponde, na realidade, a', ['3 km', '300 m', '30 km', '1,2 km', '6 km'], '6 × 50 000 = 300 000 cm = 3 km.', 'Escala.'),
  q('Razão e proporção', 3, 'A razão entre as idades de pai e filho é 7/2, e a soma é 54 anos. A idade do pai é', ['42', '36', '40', '45', '48'], '54 ÷ 9 = 6; pai: 7 × 6 = 42.', 'Proporção com soma.'),
  q('Razão e proporção', 3, 'Um bônus de R$ 3 600 é repartido em partes inversamente proporcionais ao número de faltas de dois servidores, que faltaram 2 e 4 vezes. Quem faltou 2 vezes recebe', ['R$ 2 400', 'R$ 1 200', 'R$ 1 800', 'R$ 2 700', 'R$ 900'], 'Partes proporcionais a 1/2 e 1/4, ou 2 e 1: 3600 ÷ 3 × 2 = 2400.', 'Divisão inversamente proporcional.'),

  // ---------- Porcentagem ----------
  q('Porcentagem', 1, '15% de 240 é', ['36', '24', '30', '48', '16'], '0,15 × 240 = 36.', 'Porcentagem.'),
  q('Porcentagem', 1, 'Um coturno de R$ 200 teve desconto de 10%. O novo preço é', ['R$ 180', 'R$ 190', 'R$ 220', 'R$ 170', 'R$ 20'], '200 × 0,9 = 180.', 'Desconto percentual.'),
  q('Porcentagem', 1, 'Em uma prova de 60 questões, um candidato acertou 45. Seu percentual de acerto foi', ['75%', '45%', '70%', '80%', '65%'], '45 ÷ 60 = 0,75.', 'Porcentagem.'),
  q('Porcentagem', 2, 'Um preço de R$ 500 sofreu aumento de 20% e depois desconto de 20%. O preço final é', ['R$ 480', 'R$ 500', 'R$ 520', 'R$ 400', 'R$ 460'], '500 × 1,2 = 600; 600 × 0,8 = 480.', 'Variações percentuais sucessivas.'),
  q('Porcentagem', 2, 'Após reajuste de 8%, um salário passou a R$ 2 700. O salário anterior era', ['R$ 2 500', 'R$ 2 484', 'R$ 2 600', 'R$ 2 916', 'R$ 2 400'], '2700 ÷ 1,08 = 2500.', 'Cálculo do valor original.'),
  q('Porcentagem', 2, 'Num batalhão com 400 policiais, 35% são mulheres. O número de homens é', ['260', '140', '240', '365', '265'], '65% de 400 = 260.', 'Porcentagem complementar.'),
  q('Porcentagem', 3, 'Dois descontos sucessivos de 10% e 30% equivalem a um desconto único de', ['37%', '40%', '33%', '43%', '20%'], '0,9 × 0,7 = 0,63; desconto de 37%.', 'Descontos sucessivos.'),
  q('Porcentagem', 3, 'Um comerciante compra um item por R$ 80 e o vende com lucro de 20% sobre o preço de VENDA. O preço de venda é', ['R$ 100', 'R$ 96', 'R$ 90', 'R$ 120', 'R$ 64'], 'Custo é 80% da venda: 80 ÷ 0,8 = 100.', 'Lucro sobre a venda.'),

  // ---------- Regra de três ----------
  q('Regra de três', 1, 'Se 3 canetas custam R$ 7,50, 8 canetas custam', ['R$ 20,00', 'R$ 18,00', 'R$ 22,50', 'R$ 24,00', 'R$ 15,00'], 'Cada uma custa 2,50; 8 × 2,50 = 20.', 'Regra de três direta.'),
  q('Regra de três', 1, 'Um carro percorre 180 km com 15 litros. Com 25 litros, percorrerá', ['300 km', '270 km', '250 km', '320 km', '360 km'], '180 ÷ 15 = 12 km/l; 12 × 25 = 300.', 'Regra de três direta.'),
  q('Regra de três', 2, 'Seis pintores terminam um serviço em 10 dias. No mesmo ritmo, 15 pintores terminarão em', ['4 dias', '25 dias', '6 dias', '5 dias', '3 dias'], '6 × 10 = 60 diárias; 60 ÷ 15 = 4.', 'Regra de três inversa.'),
  q('Regra de três', 2, 'A 60 km/h, um trajeto leva 40 minutos. A 80 km/h, levará', ['30 minutos', '53 minutos', '35 minutos', '25 minutos', '20 minutos'], '60 × 40 = 80 × t, então t = 30.', 'Regra de três inversa.'),
  q('Regra de três', 3, 'Quatro máquinas, em 6 horas, produzem 1 200 peças. Em 5 horas, 6 dessas máquinas produzirão', ['1 500 peças', '1 800 peças', '1 000 peças', '1 440 peças', '2 160 peças'], 'Cada máquina faz 50 peças/h; 6 × 5 × 50 = 1500.', 'Regra de três composta.'),
  q('Regra de três', 3, 'Doze operários, trabalhando 8 h por dia, fazem uma obra em 15 dias. Com 10 operários, 6 h por dia, a obra levará', ['24 dias', '18 dias', '20 dias', '16 dias', '30 dias'], '12×8×15 = 1440 horas-homem; 1440 ÷ (10×6) = 24.', 'Regra de três composta.'),

  // ---------- Média aritmética ----------
  q('Média aritmética', 1, 'A média de 6, 8, 7 e 9 é', ['7,5', '7', '8', '30', '6,5'], '30 ÷ 4 = 7,5.', 'Média aritmética simples.'),
  q('Média aritmética', 1, 'As idades de três irmãos são 12, 15 e 21 anos. A média é', ['16 anos', '15 anos', '17 anos', '18 anos', '12 anos'], '48 ÷ 3 = 16.', 'Média aritmética simples.'),
  q('Média aritmética', 2, 'Um candidato tirou 6, 7 e 5 em três simulados. Para ficar com média 7 em quatro, precisa tirar no quarto', ['10', '8', '9', '7', '6,5'], '4 × 7 = 28; 28 − 18 = 10.', 'Média aritmética.'),
  q('Média aritmética', 2, 'Notas 8 (peso 2) e 5 (peso 3) têm média ponderada igual a', ['6,2', '6,5', '6,8', '5,8', '7,0'], '(8×2 + 5×3) ÷ 5 = 31 ÷ 5 = 6,2.', 'Média ponderada.'),
  q('Média aritmética', 3, 'A média de 5 números é 20. Retirando um deles, a média dos restantes passa a ser 18. O número retirado é', ['28', '22', '38', '2', '24'], '5×20 = 100; 4×18 = 72; 100 − 72 = 28.', 'Soma a partir da média.'),
  q('Média aritmética', 3, 'Em uma equipe, 6 homens têm média de altura 1,78 m e 4 mulheres, 1,68 m. A média da equipe é', ['1,74 m', '1,73 m', '1,75 m', '1,72 m', '1,76 m'], '(6×1,78 + 4×1,68) ÷ 10 = 17,40 ÷ 10 = 1,74.', 'Média de grupos.'),

  // ---------- Equações e sistemas ----------
  q('Equações e sistemas', 1, 'A solução de 3x − 7 = 14 é', ['7', '21', '3', '14', '−7'], '3x = 21, x = 7.', 'Equação do 1º grau.'),
  q('Equações e sistemas', 1, 'O dobro de um número somado a 9 é 31. O número é', ['11', '20', '22', '13', '9'], '2x + 9 = 31, x = 11.', 'Equação do 1º grau.'),
  q('Equações e sistemas', 1, 'Se x + y = 20 e x − y = 4, então x vale', ['12', '8', '16', '10', '24'], 'Somando: 2x = 24, x = 12.', 'Sistema do 1º grau.'),
  q('Equações e sistemas', 2, 'Em um estacionamento há 30 veículos, entre carros e motos, somando 100 rodas. O número de carros é', ['20', '10', '25', '15', '18'], 'c + m = 30 e 4c + 2m = 100: 2c = 40, c = 20.', 'Sistema do 1º grau.'),
  q('Equações e sistemas', 2, 'Resolvendo 2(x + 5) = 3(x − 1), encontra-se', ['13', '7', '8', '−13', '11'], '2x + 10 = 3x − 3, então x = 13.', 'Equação do 1º grau.'),
  q('Equações e sistemas', 2, 'Três números inteiros consecutivos somam 72. O maior deles é', ['25', '24', '23', '26', '27'], 'x + (x+1) + (x+2) = 72, x = 23; maior 25.', 'Equação do 1º grau.'),
  q('Equações e sistemas', 3, 'Uma conta de R$ 360 seria dividida igualmente. Como 3 pessoas não pagaram, cada um dos demais pagou R$ 20 a mais. O grupo era de', ['9 pessoas', '6 pessoas', '12 pessoas', '15 pessoas', '8 pessoas'], 'Com 9: 40 cada; com 6: 60 cada, diferença 20.', 'Modelagem de equação.'),
  q('Equações e sistemas', 3, 'Há 5 anos, a idade de Rui era o triplo da de Léo. Hoje a soma das idades é 50. A idade de Léo hoje é', ['15', '10', '20', '35', '12'], '(R−5) = 3(L−5) e R + L = 50: R = 3L − 10; 4L = 60, L = 15.', 'Sistema do 1º grau.'),

  // ---------- Sistema métrico ----------
  q('Sistema métrico', 1, '2,5 km correspondem a', ['2 500 m', '250 m', '25 000 m', '2 050 m', '25 m'], '1 km = 1000 m.', 'Unidades de comprimento.'),
  q('Sistema métrico', 1, '3 horas e 15 minutos equivalem a', ['195 minutos', '315 minutos', '185 minutos', '215 minutos', '180 minutos'], '3×60 + 15 = 195.', 'Unidades de tempo.'),
  q('Sistema métrico', 1, '4,2 kg equivalem a', ['4 200 g', '420 g', '42 000 g', '4 020 g', '42 g'], '1 kg = 1000 g.', 'Unidades de massa.'),
  q('Sistema métrico', 2, 'Uma caixa-d’água de 2 m³ comporta', ['2 000 litros', '200 litros', '20 000 litros', '20 litros', '2 litros'], '1 m³ = 1000 L.', 'Volume e capacidade.'),
  q('Sistema métrico', 2, 'Um atleta correu 2 400 m em 12 minutos. Sua velocidade média foi de', ['12 km/h', '10 km/h', '20 km/h', '14 km/h', '2 km/h'], '2,4 km em 0,2 h = 12 km/h.', 'Velocidade média e conversão.'),
  q('Sistema métrico', 3, 'Um terreno de 0,5 hectare equivale a', ['5 000 m²', '500 m²', '50 000 m²', '50 m²', '5 m²'], '1 ha = 10 000 m².', 'Unidades de área.'),

  // ---------- Tabelas e gráficos ----------
  q('Tabelas e gráficos', 1, 'Uma tabela de ocorrências mostra: janeiro 40, fevereiro 35, março 50. O total do trimestre é', ['125', '115', '135', '90', '75'], '40 + 35 + 50 = 125.', 'Leitura de tabela.'),
  q('Tabelas e gráficos', 1, 'Em um gráfico de setores, uma categoria que representa 25% do total ocupa um ângulo de', ['90°', '25°', '45°', '100°', '180°'], '25% de 360° = 90°.', 'Gráfico de setores.'),
  q('Tabelas e gráficos', 2, 'Inscritos por ano: 2023, 800; 2024, 1 000; 2025, 1 100. O aumento percentual de 2023 para 2024 foi de', ['25%', '20%', '200%', '10%', '12,5%'], '200 ÷ 800 = 25%.', 'Variação percentual em tabela.'),
  q('Tabelas e gráficos', 2, 'Vendas semanais: seg 12, ter 18, qua 15, qui 21, sex 24. A média diária foi', ['18', '15', '20', '21', '90'], '90 ÷ 5 = 18.', 'Média a partir de dados.'),
  q('Tabelas e gráficos', 3, 'Num gráfico de setores sobre 720 chamados, o setor "trânsito" tem ângulo de 150°. O número de chamados de trânsito é', ['300', '150', '360', '240', '270'], '150/360 × 720 = 300.', 'Gráfico de setores.'),

  // ---------- Geometria ----------
  q('Geometria', 1, 'O perímetro de um retângulo de 8 m por 5 m é', ['26 m', '40 m', '13 m', '21 m', '80 m'], '2×(8+5) = 26.', 'Perímetro.'),
  q('Geometria', 1, 'A área de um quadrado de lado 7 cm é', ['49 cm²', '28 cm²', '14 cm²', '21 cm²', '56 cm²'], '7×7 = 49.', 'Área do quadrado.'),
  q('Geometria', 1, 'A área de um triângulo de base 10 cm e altura 6 cm é', ['30 cm²', '60 cm²', '16 cm²', '32 cm²', '20 cm²'], '10×6÷2 = 30.', 'Área do triângulo.'),
  q('Geometria', 2, 'Um triângulo retângulo tem catetos de 6 m e 8 m. A hipotenusa mede', ['10 m', '14 m', '12 m', '7 m', '100 m'], '36 + 64 = 100; raiz = 10.', 'Teorema de Pitágoras.'),
  q('Geometria', 2, 'O volume de um paralelepípedo de 4 m × 3 m × 2 m é', ['24 m³', '9 m³', '52 m³', '12 m³', '18 m³'], '4×3×2 = 24.', 'Volume.'),
  q('Geometria', 2, 'Uma escada de 5 m está apoiada num muro, com o pé a 3 m dele. A altura alcançada é', ['4 m', '2 m', '5,8 m', '3 m', '8 m'], 'h² = 25 − 9 = 16.', 'Teorema de Pitágoras.'),
  q('Geometria', 3, 'Para cercar com 3 voltas de arame um terreno retangular de área 600 m² e um lado de 20 m, são necessários', ['300 m', '100 m', '200 m', '150 m', '1 800 m'], 'Outro lado 30 m; perímetro 100 m; 3 voltas = 300 m.', 'Área e perímetro.'),
  q('Geometria', 3, 'Se o lado de um quadrado é dobrado, sua área', ['fica quatro vezes maior.', 'dobra.', 'triplica.', 'fica oito vezes maior.', 'não se altera.'], '(2L)² = 4L².', 'Relação entre lado e área.'),

  // ---------- Raciocínio lógico ----------
  q('Raciocínio lógico', 1, 'O próximo número da sequência 3, 7, 11, 15, ... é', ['19', '18', '20', '17', '21'], 'Soma-se 4.', 'Progressão aritmética.'),
  q('Raciocínio lógico', 1, 'O próximo número da sequência 2, 6, 18, 54, ... é', ['162', '108', '72', '216', '150'], 'Multiplica-se por 3.', 'Progressão geométrica.'),
  q('Raciocínio lógico', 2, 'A negação de "Todos os alunos estudaram" é', ['Pelo menos um aluno não estudou.', 'Nenhum aluno estudou.', 'Todos os alunos não estudaram.', 'Alguns alunos estudaram.', 'Somente um aluno estudou.'], 'Nega-se o "todo" com "existe pelo menos um que não".', 'Negação de proposição universal.'),
  q('Raciocínio lógico', 2, 'Se hoje é quarta-feira, daqui a 100 dias será', ['sexta-feira', 'quinta-feira', 'quarta-feira', 'sábado', 'domingo'], '100 = 14×7 + 2; quarta + 2 = sexta.', 'Ciclos (resto da divisão).'),
  q('Raciocínio lógico', 3, 'Ana é mais alta que Bia; Carla é mais baixa que Bia; Dora é mais alta que Ana. A segunda mais alta é', ['Ana', 'Bia', 'Carla', 'Dora', 'impossível determinar'], 'Ordem: Dora > Ana > Bia > Carla.', 'Ordenação lógica.'),
  q('Raciocínio lógico', 3, 'A contrapositiva (equivalente) de "Se chove, então a rua molha" é', ['Se a rua não molha, então não chove.', 'Se a rua molha, então chove.', 'Se não chove, então a rua não molha.', 'Chove e a rua não molha.', 'Se chove, então a rua não molha.'], 'p→q equivale a ¬q→¬p.', 'Equivalência lógica (contrapositiva).'),

  // ---------- Situações-problema ----------
  q('Situações-problema', 1, 'Um policial trabalha em escala de 12 h por 36 h de descanso. Começando um plantão no dia 1º, pela manhã, o próximo será no dia', ['3', '2', '4', '5', '1º à noite'], 'O ciclo completo é de 48 h, ou seja, 2 dias.', 'Interpretação de escala.'),
  q('Situações-problema', 1, 'Com uma nota de R$ 100, Lia comprou 3 itens de R$ 23,50 cada. O troco foi', ['R$ 29,50', 'R$ 70,50', 'R$ 30,50', 'R$ 27,50', 'R$ 53,00'], '3 × 23,50 = 70,50; troco 29,50.', 'Operações com decimais.'),
  q('Situações-problema', 2, 'Uma torneira enche um tanque em 6 h e outra em 3 h. Abertas juntas, enchem o tanque em', ['2 horas', '4,5 horas', '9 horas', '1,5 hora', '3 horas'], '1/6 + 1/3 = 1/2 por hora; 2 horas.', 'Problema de vazão.'),
  q('Situações-problema', 2, 'Em uma fila, Caio é o 15º a partir do início e o 20º a partir do fim. A fila tem', ['34 pessoas', '35 pessoas', '36 pessoas', '33 pessoas', '5 pessoas'], '15 + 20 − 1 = 34.', 'Contagem.'),
  q('Situações-problema', 3, 'Uma corporação distribuiu 250 coletes em caixas de 12 e de 10 unidades, usando 22 caixas cheias. O número de caixas de 12 é', ['15', '7', '12', '10', '18'], '12a + 10b = 250 e a + b = 22: 2a = 30, a = 15.', 'Sistema do 1º grau.'),
  q('Situações-problema', 3, 'Um reservatório com 3/8 de água recebe 150 litros e fica com 3/4. Sua capacidade é', ['400 litros', '300 litros', '450 litros', '600 litros', '200 litros'], '3/4 − 3/8 = 3/8 = 150, então total 400.', 'Frações e equação.'),
  q('Situações-problema', 1, 'Uma ronda de 4,5 km foi feita 6 vezes. A distância total foi', ['27 km', '24 km', '10,5 km', '30 km', '25,5 km'], '4,5 × 6 = 27.', 'Multiplicação de decimais.'),
  // ---------- Reforço ----------
  q('Números inteiros e racionais', 1, 'O resultado de (−6) × (−4) − 10 é', ['14', '−34', '34', '−14', '24'], '24 − 10 = 14.', 'Regra de sinais.'),
  q('Números inteiros e racionais', 2, 'Qual fração é equivalente ao número decimal 0,375?', ['3/8', '3/7', '37/10', '5/8', '1/3'], '375/1000 = 3/8.', 'Decimais e frações.'),
  q('Porcentagem', 2, 'De 80 questões, um aluno errou 20%. Quantas acertou?', ['64', '60', '16', '72', '68'], '80% de 80 = 64.', 'Porcentagem complementar.'),
  q('Porcentagem', 1, 'Qual é o valor de 30% de 90 somado a 10% de 50?', ['32', '27', '40', '30', '45'], '27 + 5 = 32.', 'Porcentagem.'),
  q('Regra de três', 2, 'Se 5 kg de ração alimentam um cão por 20 dias, 8 kg alimentarão por', ['32 dias', '28 dias', '30 dias', '36 dias', '12 dias'], '20 ÷ 5 = 4 dias por kg; 8 × 4 = 32.', 'Regra de três direta.'),
  q('Equações e sistemas', 1, 'A metade de um número menos 3 é igual a 7. O número é', ['20', '8', '10', '14', '4'], 'x/2 = 10, x = 20.', 'Equação do 1º grau.'),
  q('Média aritmética', 1, 'Em cinco dias foram registradas 8, 10, 6, 9 e 7 ocorrências. A média diária é', ['8', '7', '9', '40', '10'], '40 ÷ 5 = 8.', 'Média aritmética.'),
  q('Geometria', 2, 'Um quadrado tem perímetro de 36 m. Sua área é', ['81 m²', '36 m²', '144 m²', '72 m²', '18 m²'], 'Lado 9 m; área 81 m².', 'Perímetro e área.'),
  q('Sistema métrico', 2, 'Um cantil de 1,5 L enche quantos copos de 250 mL?', ['6', '5', '4', '8', '60'], '1500 ÷ 250 = 6.', 'Capacidade.'),
  q('Raciocínio lógico', 1, 'Na sequência 1, 4, 9, 16, 25, o próximo termo é', ['36', '30', '35', '49', '34'], 'São os quadrados perfeitos.', 'Padrão numérico.'),
  q('Tabelas e gráficos', 3, 'Uma pesquisa com 200 pessoas: 40% usam ônibus, 35% metrô e o restante carro. Quantas usam carro?', ['50', '25', '70', '80', '40'], '25% de 200 = 50.', 'Leitura de dados.'),
  q('Situações-problema', 2, 'Um uniforme custa R$ 150 à vista ou 3 parcelas de R$ 56. A diferença para o parcelado é', ['R$ 18', 'R$ 12', 'R$ 6', 'R$ 56', 'R$ 94'], '168 − 150 = 18.', 'Operações com valores.'),

];
