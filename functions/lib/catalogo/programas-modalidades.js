// Programas prontos de calistenia, ciclismo, natação e lutas (12 de cada, 4 por nível) e de musculação com corrida (6).
// Escritos à mão (não gerados): cada dia tem um objetivo claro. Todo exercício precisa existir na biblioteca.
// Linha do exercício: [nome, séries, repetições (ou minutos, segundos, metros, conforme o nome), método, descanso em segundos].

const ex = ([nome, n, reps, metodo, descanso]) => ({
  nome,
  series: Array.from({ length: n }, () => ({ reps, carga: null, feita: false })),
  ...(descanso ? { descanso } : {}),
  ...(metodo ? { metodo } : {}),
});
const dia = (nome, lista) => ({ nome, exercicios: lista.map(ex) });
const prog = (chave, nome, modalidade, nivel, semanas, descricao, dias) => ({ chave, nome, modalidade, objetivo: modalidade, nivel, semanas, descricao: descricao.slice(0, 300), dias });

const AQUEC = ['Sequência de aquecimento dinâmico (minutos)', 1, 5];
const AQUEC_OMBRO = ['Círculos de braço (arm circles)', 2, 15];
const AQUEC_QUADRIL = ['Mobilidade de quadril (90/90)', 2, 8];
const ALONGA = ['Sequência de alongamento do corpo todo (minutos)', 1, 5];
const ALONGA_PERNAS = ['Sequência de alongamento de pernas (minutos)', 1, 5];

// ---------------- CALISTENIA ----------------
const CALISTENIA = [
  // ===== Iniciante =====
  prog('m:calistenia:iniciante:primeiros-passos', 'Calistenia: primeiros passos (3x) · iniciante', 'calistenia', 'iniciante', 6,
    'Para começar com o peso do corpo: empurrar, puxar e agachar com versões mais fáceis, evoluindo toda semana.', [
      dia('A · Empurrar', [AQUEC_OMBRO, ['Flexão inclinada (mãos elevadas)', 3, 10, null, 60], ['Flexão de joelhos', 3, 8, null, 60], ['Mergulho no banco', 3, 8, null, 60], ['Prancha abdominal (segundos)', 3, 20, 'isometria', 45]]),
      dia('B · Puxar e pernas', [['Barra fixa com escápulas (scapular pull-up)', 3, 8, null, 60], ['Remada invertida', 3, 8, null, 75], ['Agachamento livre', 3, 15, null, 60], ['Ponte de glúteos', 3, 15, null, 45], ['Dead bug', 3, 10, null, 45]]),
      dia('C · Corpo todo', [['Flexão inclinada (mãos elevadas)', 3, 10, null, 60], ['Remada invertida', 3, 8, null, 75], ['Afundo caminhando', 3, 10, null, 60], ['Superman (extensão lombar no solo)', 3, 12, null, 45], ['Prancha lateral (segundos)', 2, 20, 'isometria', 30]]),
    ]),
  prog('m:calistenia:iniciante:barra', 'Calistenia: sua primeira barra fixa (3x) · iniciante', 'calistenia', 'iniciante', 8,
    'Oito semanas de progressão para fazer a primeira barra fixa: pendurar, ativar as escápulas, descer devagar e puxar.', [
      dia('A · Base de puxada', [['Pendurado na barra (segundos)', 3, 20, 'isometria', 60], ['Barra fixa com escápulas (scapular pull-up)', 3, 8, null, 60], ['Barra fixa negativa', 4, 3, null, 90], ['Remada invertida', 3, 10, null, 75], ['Rosca martelo', 3, 12, null, 60]]),
      dia('B · Empurrar e core', [['Flexão inclinada (mãos elevadas)', 3, 10, null, 60], ['Flexão de joelhos', 3, 8, null, 60], ['Hollow hold (segundos)', 3, 15, 'isometria', 45], ['Superman (extensão lombar no solo)', 3, 12, null, 45]]),
      dia('C · Puxada e pernas', [['Barra fixa negativa', 4, 3, null, 90], ['Remada invertida com pés elevados', 3, 8, null, 75], ['Agachamento livre', 3, 15, null, 60], ['Ponte de glúteos', 3, 15, null, 45]]),
    ]),
  prog('m:calistenia:iniciante:casa', 'Calistenia em casa, sem equipamento (3x) · iniciante', 'calistenia', 'iniciante', 6,
    'Sem barra nem aparelho: só o chão e uma parede. Treinos curtos de 30 a 40 minutos para quem tem pouco tempo.', [
      dia('A · Empurrar e core', [AQUEC, ['Flexão de joelhos', 3, 10, null, 60], ['Flexão pike (ombros)', 3, 6, null, 60], ['Prancha abdominal (segundos)', 3, 25, 'isometria', 45], ['Dead bug', 3, 10, null, 45]]),
      dia('B · Pernas', [['Agachamento livre', 4, 15, null, 60], ['Afundo caminhando', 3, 12, null, 60], ['Ponte de glúteos', 3, 15, null, 45], ['Agachamento isométrico na parede', 3, 30, 'isometria', 45]]),
      dia('C · Circuito leve', [['Polichinelo', 3, 30, 'circuito', 30], ['Mountain climber', 3, 20, 'circuito', 30], ['Agachamento livre', 3, 15, 'circuito', 30], ['Flexão de joelhos', 3, 8, 'circuito', 30], ['Bird dog', 3, 10, 'circuito', 30]]),
    ]),
  prog('m:calistenia:iniciante:core-postura', 'Calistenia: abdômen e postura (2x) · iniciante', 'calistenia', 'iniciante', 6,
    'Dois treinos por semana para fortalecer abdômen e costas e deixar o corpo pronto para os movimentos mais difíceis.', [
      dia('A · Abdômen', [['Dead bug', 3, 10, null, 45], ['Prancha abdominal (segundos)', 3, 25, 'isometria', 45], ['Prancha lateral (segundos)', 3, 20, 'isometria', 30], ['Abdominal supra', 3, 15, null, 45], ['Hollow hold (segundos)', 3, 15, 'isometria', 45]]),
      dia('B · Costas e glúteos', [['Superman (extensão lombar no solo)', 3, 12, null, 45], ['Bird dog', 3, 10, null, 45], ['Ponte de glúteos', 3, 15, null, 45], ['Remada invertida', 3, 8, null, 75], ['Postura da criança', 1, 30]]),
    ]),

  // ===== Intermediário =====
  prog('m:calistenia:intermediario:empurrar-puxar-pernas', 'Calistenia: empurrar, puxar e pernas (3x) · intermediário', 'calistenia', 'intermediario', 8,
    'Divisão clássica com o peso do corpo: um treino de empurrar, um de puxar e um de pernas e core.', [
      dia('A · Empurrar', [AQUEC_OMBRO, ['Flexão de braço', 4, 12, null, 75], ['Mergulho nas paralelas', 4, 8, null, 90], ['Flexão pike (ombros)', 3, 8, null, 75], ['Flexão diamante', 3, 8, null, 60], ['Prancha abdominal (segundos)', 3, 40, 'isometria', 45]]),
      dia('B · Puxar', [['Barra fixa', 4, 6, null, 90], ['Barra fixa supinada (chin-up)', 3, 6, null, 90], ['Remada invertida com pés elevados', 3, 10, null, 75], ['Pendurado na barra (segundos)', 3, 30, 'isometria', 60], ['Elevação de joelhos suspenso', 3, 10, null, 60]]),
      dia('C · Pernas e core', [['Agachamento búlgaro', 4, 10, 'unilateral', 75], ['Agachamento pistol assistido', 3, 5, 'unilateral', 90], ['Afundo caminhando', 3, 14, null, 60], ['Ponte de glúteos unilateral', 3, 12, 'unilateral', 60], ['Hollow hold (segundos)', 3, 25, 'isometria', 45]]),
    ]),
  prog('m:calistenia:intermediario:forca-parte-superior', 'Calistenia: força de braços e costas (4x) · intermediário', 'calistenia', 'intermediario', 8,
    'Quatro treinos por semana com foco em barra, paralelas e flexões variadas, mais um dia de pernas.', [
      dia('A · Barra e bíceps', [['Barra fixa', 5, 6, null, 90], ['Barra fixa pegada aberta', 3, 5, null, 90], ['Barra fixa com pausa no topo', 3, 4, null, 90], ['Remada invertida', 3, 12, null, 75]]),
      dia('B · Paralelas e peito', [['Mergulho nas paralelas', 5, 8, null, 90], ['Flexão arqueiro (archer push-up)', 3, 5, null, 90], ['Flexão com pés elevados', 3, 12, null, 75], ['Flexão diamante', 3, 10, null, 60]]),
      dia('C · Pernas', [['Agachamento búlgaro', 4, 10, 'unilateral', 75], ['Agachamento pistol assistido', 4, 5, 'unilateral', 90], ['Afundo caminhando', 3, 14, null, 60], ['Panturrilha em pé', 4, 20, null, 45]]),
      dia('D · Ombros e core', [['Flexão pike (ombros)', 4, 8, null, 75], ['Parada de mão na parede (segundos)', 4, 20, 'isometria', 75], ['L-sit nas paralelas (segundos)', 3, 12, 'isometria', 60], ['Elevação de pernas na barra com joelhos estendidos', 3, 8, null, 60]]),
    ]),
  prog('m:calistenia:intermediario:primeiras-habilidades', 'Calistenia: parada de mão e L-sit (3x) · intermediário', 'calistenia', 'intermediario', 8,
    'Treinos de técnica para parada de mão, L-sit e o início do front lever, com força de base entre as séries de habilidade.', [
      dia('A · Parada de mão', [AQUEC_OMBRO, ['Parada de mão na parede (segundos)', 5, 20, 'isometria', 75], ['Flexão pike (ombros)', 4, 8, null, 75], ['Subida de parede em prancha (wall walk)', 3, 4, null, 90], ['Hollow hold (segundos)', 3, 25, 'isometria', 45]]),
      dia('B · L-sit e puxada', [['L-sit nas paralelas (segundos)', 5, 12, 'isometria', 60], ['Barra fixa em L (L-sit pull-up)', 3, 4, null, 90], ['Front lever com joelhos dobrados (segundos)', 4, 8, 'isometria', 90], ['Remada invertida com pés elevados', 3, 10, null, 75]]),
      dia('C · Empurrar e pernas', [['Mergulho nas paralelas', 4, 8, null, 90], ['Flexão em pseudo planche', 3, 6, null, 90], ['Agachamento pistol assistido', 3, 5, 'unilateral', 90], ['Ponte de glúteos unilateral', 3, 12, 'unilateral', 60]]),
    ]),
  prog('m:calistenia:intermediario:circuito', 'Calistenia: circuito para queimar gordura (4x) · intermediário', 'calistenia', 'intermediario', 6,
    'Circuitos de peso do corpo com pouco descanso: força e fôlego no mesmo treino.', [
      dia('A · Circuito parte superior', [['Flexão de braço', 4, 12, 'circuito', 30], ['Remada invertida', 4, 10, 'circuito', 30], ['Mergulho no banco', 4, 12, 'circuito', 30], ['Mountain climber', 4, 30, 'circuito', 30], ['Prancha abdominal (segundos)', 4, 40, 'isometria', 30]]),
      dia('B · Circuito pernas', [['Agachamento com salto', 4, 12, 'circuito', 30], ['Afundo caminhando', 4, 14, 'circuito', 30], ['Ponte de glúteos', 4, 20, 'circuito', 30], ['Polichinelo', 4, 40, 'circuito', 30], ['Abdominal bicicleta', 4, 20, 'circuito', 30]]),
      dia('C · HIIT', [['Burpee', 5, 10, 'intervalado', 45], ['Sprawl', 5, 10, 'intervalado', 45], ['Treino HIIT sem equipamento (minutos)', 1, 12, 'intervalado'], ['Abdominal canivete (V-up)', 3, 12, null, 45]]),
      dia('D · Corpo todo', [['Barra fixa', 4, 6, null, 90], ['Flexão com pés elevados', 4, 12, null, 75], ['Agachamento pistol assistido', 3, 5, 'unilateral', 90], ['Hollow hold (segundos)', 3, 25, 'isometria', 45]]),
    ]),

  // ===== Avançado =====
  prog('m:calistenia:avancado:muscle-up', 'Calistenia: caminho até o muscle-up (4x) · avançado', 'calistenia', 'avancado', 10,
    'Barra explosiva, mergulho na barra e transição para o primeiro muscle-up, sem perder o volume de força.', [
      dia('A · Puxada explosiva', [['Barra fixa explosiva (pull-up até o peito)', 5, 4, 'explosivo', 120], ['Barra fixa com pausa no topo', 3, 6, null, 90], ['Muscle-up na barra', 4, 2, null, 150], ['Pendurado na barra (segundos)', 3, 40, 'isometria', 60]]),
      dia('B · Empurrar', [['Mergulho na barra reta (bar dip)', 5, 8, null, 90], ['Mergulho nas paralelas com pausa', 4, 6, null, 90], ['Flexão com palmas (clap push-up)', 4, 6, 'explosivo', 90], ['Flexão arqueiro (archer push-up)', 3, 6, null, 90]]),
      dia('C · Pernas', [['Agachamento pistola (pistol squat)', 4, 5, 'unilateral', 90], ['Agachamento com salto e aterrissagem silenciosa', 4, 8, 'explosivo', 75], ['Agachamento sissy (sissy squat)', 3, 10, null, 75], ['Nórdica (Nordic hamstring)', 3, 5, null, 90]]),
      dia('D · Core', [['Elevação de pernas na barra (toes to bar)', 4, 8, null, 75], ['Dragon flag', 3, 5, null, 90], ['L-sit nas paralelas (segundos)', 4, 20, 'isometria', 60], ['Limpador de para-brisa (windshield wipers)', 3, 8, null, 75]]),
    ]),
  prog('m:calistenia:avancado:forca-total', 'Calistenia: força máxima com o peso do corpo (5x) · avançado', 'calistenia', 'avancado', 10,
    'Cinco dias para quem já faz barra, paralelas e pistol: variações difíceis, pausas e unilaterais.', [
      dia('A · Puxar pesado', [['Barra fixa pegada aberta', 5, 6, null, 120], ['Barra fixa em L (L-sit pull-up)', 4, 5, null, 120], ['Front lever com joelhos dobrados (segundos)', 4, 10, 'isometria', 90], ['Remada invertida com pés elevados', 3, 12, null, 75]]),
      dia('B · Empurrar pesado', [['Flexão arqueiro (archer push-up)', 5, 6, null, 120], ['Flexão de parada de mão na parede (handstand push-up)', 4, 5, null, 120], ['Mergulho nas paralelas com pausa', 4, 8, null, 90], ['Flexão em pseudo planche', 3, 8, null, 90]]),
      dia('C · Pernas unilaterais', [['Agachamento pistola (pistol squat)', 5, 5, 'unilateral', 120], ['Agachamento búlgaro', 4, 10, 'unilateral', 75], ['Nórdica (Nordic hamstring)', 4, 5, null, 90], ['Ponte de glúteos unilateral', 3, 15, 'unilateral', 60]]),
      dia('D · Habilidades', [['Parada de mão na parede (segundos)', 5, 30, 'isometria', 75], ['Muscle-up na barra', 5, 3, null, 150], ['L-sit nas paralelas (segundos)', 4, 20, 'isometria', 60]]),
      dia('E · Core e condicionamento', [['Dragon flag', 4, 6, null, 90], ['Elevação de pernas na barra (toes to bar)', 4, 10, null, 75], ['Burpee com flexão', 4, 10, 'intervalado', 45], ['Treino HIIT sem equipamento (minutos)', 1, 10, 'intervalado']]),
    ]),
  prog('m:calistenia:avancado:front-lever', 'Calistenia: front lever e bandeira humana (4x) · avançado', 'calistenia', 'avancado', 10,
    'Habilidades de força estática: front lever, bandeira humana e planche, com acessórios de ombro e punho.', [
      dia('A · Front lever', [AQUEC_OMBRO, ['Front lever com joelhos dobrados (segundos)', 6, 10, 'isometria', 90], ['Barra fixa explosiva (pull-up até o peito)', 4, 4, 'explosivo', 120], ['Remada invertida com pés elevados', 3, 12, null, 75]]),
      dia('B · Bandeira humana', [['Bandeira humana: progressão com joelhos (segundos)', 6, 8, 'isometria', 90], ['Prancha lateral com elevação de perna (segundos)', 3, 25, 'isometria', 45], ['Elevação de pernas na barra com joelhos estendidos', 3, 8, null, 75]]),
      dia('C · Planche', [['Flexão em pseudo planche', 5, 6, null, 90], ['Parada de mão na parede (segundos)', 4, 30, 'isometria', 75], ['L-sit nas paralelas (segundos)', 4, 20, 'isometria', 60], ['Mobilidade de punho e antebraço', 2, 10]]),
      dia('D · Pernas', [['Agachamento pistola (pistol squat)', 4, 6, 'unilateral', 90], ['Agachamento sissy (sissy squat)', 3, 10, null, 75], ['Agachamento com salto e aterrissagem silenciosa', 3, 8, 'explosivo', 75]]),
    ]),
  prog('m:calistenia:avancado:pernas-unilaterais', 'Calistenia: pernas e core avançados (3x) · avançado', 'calistenia', 'avancado', 8,
    'Treino de pernas com o peso do corpo para quem quer pistol, sissy squat e nórdica sem equipamento, mais core pesado.', [
      dia('A · Pistol e quadríceps', [['Agachamento pistola (pistol squat)', 5, 5, 'unilateral', 120], ['Agachamento sissy (sissy squat)', 4, 10, null, 75], ['Agachamento búlgaro', 4, 10, 'unilateral', 75], ['Panturrilha em pé', 4, 20, null, 45]]),
      dia('B · Posteriores e glúteos', [['Nórdica (Nordic hamstring)', 5, 5, null, 90], ['Ponte de glúteos unilateral', 4, 15, 'unilateral', 60], ['Afundo caminhando', 4, 16, null, 60], ['Superman (extensão lombar no solo)', 3, 15, null, 45]]),
      dia('C · Potência e core', [['Agachamento com salto e aterrissagem silenciosa', 4, 8, 'explosivo', 75], ['Salto lateral (skater jump)', 4, 10, 'explosivo', 60], ['Dragon flag', 4, 5, null, 90], ['Hollow hold (segundos)', 4, 30, 'isometria', 45]]),
    ]),
];

// ---------------- CICLISMO ----------------
const CICLISMO = [
  // ===== Iniciante =====
  prog('m:ciclismo:iniciante:base-aerobica', 'Ciclismo: base aeróbica (3x) · iniciante', 'ciclismo', 'iniciante', 8,
    'Três pedais por semana para construir fôlego: dois leves e um mais longo, com um dia curto de força de pernas.', [
      dia('A · Pedal leve', [['Pedal de base em zona 2 (minutos)', 1, 40, 'continuo'], ['Alongamento de quadríceps', 2, 30], ['Alongamento de posterior de coxa', 2, 30]]),
      dia('B · Força de pernas', [['Agachamento goblet', 3, 12, null, 75], ['Ponte de glúteos', 3, 15, null, 60], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Pedal mais longo', [['Pedal longo de resistência (minutos)', 1, 60, 'continuo'], ['Gato-camelo em pé', 2, 10], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),
  prog('m:ciclismo:iniciante:forca-pedalar', 'Ciclismo: força para pedalar melhor (2x) · iniciante', 'ciclismo', 'iniciante', 8,
    'Dois treinos curtos fora da bicicleta para fortalecer pernas, glúteos e tronco, que seguram o corpo na pedalada.', [
      dia('A · Pernas', [['Agachamento goblet', 3, 12, null, 75], ['Levantamento terra romeno', 3, 10, null, 90], ['Afundo caminhando', 3, 10, null, 60], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('B · Tronco e glúteos', [['Ponte de glúteos unilateral', 3, 12, 'unilateral', 60], ['Prancha com alcance (segundos)', 3, 30, 'isometria', 45], ['Dead bug', 3, 10, null, 45], ['Remada baixa na polia', 3, 12, null, 60]]),
    ]),
  prog('m:ciclismo:iniciante:pedal-mobilidade', 'Ciclismo: pedal e mobilidade (3x) · iniciante', 'ciclismo', 'iniciante', 6,
    'Para quem pedala por lazer e sente pescoço, lombar ou quadril cansados: pedais curtos com mobilidade depois.', [
      dia('A · Pedal curto', [['Pedal de base em zona 2 (minutos)', 1, 35, 'continuo'], ['Gato-camelo em pé', 2, 10], ['Alongamento de flexores do quadril (couch stretch)', 2, 30], ['Alongamento de peitoral na parede', 2, 30]]),
      dia('B · Mobilidade e core', [['Rotação torácica (livro aberto)', 2, 10], ['Mobilidade de quadril (90/90)', 2, 10], ['Prancha abdominal (segundos)', 3, 25, 'isometria', 45], ['Bird dog', 3, 10, null, 45], ['Superman (extensão lombar no solo)', 3, 12, null, 45]]),
      dia('C · Pedal moderado', [['Pedal de base em zona 2 (minutos)', 1, 45, 'continuo'], ['Alongamento de posterior de coxa', 2, 30], ['Mobilidade de pescoço', 2, 10]]),
    ]),
  prog('m:ciclismo:iniciante:indoor', 'Ciclismo indoor: bicicleta ergométrica e rolo (3x) · iniciante', 'ciclismo', 'iniciante', 6,
    'Para quem pedala dentro de casa ou na academia: intervalos curtos e controlados, sem depender do tempo.', [
      dia('A · Base', [['Bicicleta ergométrica (minutos)', 1, 30, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
      dia('B · Intervalos leves', [['Pedal de recuperação (minutos)', 1, 5, 'continuo'], ['Rolo de treino em intervalos (minutos)', 1, 20, 'intervalado'], ['Bicicleta ergométrica (minutos)', 1, 5, 'continuo']]),
      dia('C · Força de pernas', [['Agachamento goblet', 3, 12, null, 75], ['Ponte de glúteos', 3, 15, null, 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
    ]),

  // ===== Intermediário =====
  prog('m:ciclismo:intermediario:limiar', 'Ciclismo: limiar e força (4x) · intermediário', 'ciclismo', 'intermediario', 8,
    'Dois pedais de qualidade (limiar e subida), um de base e um treino de força por semana.', [
      dia('A · Limiar', [['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 3, 10, 'intervalado', 180], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('B · Força de pernas', [['Agachamento com barra', 4, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 105], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Prancha com alcance (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Subida', [['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo'], ['Pedal em subida com cadência baixa (minutos)', 4, 6, 'intervalado', 180], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('D · Pedal base longo', [['Pedal longo de resistência (minutos)', 1, 90, 'continuo'], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),
  prog('m:ciclismo:intermediario:subidas', 'Ciclismo: preparação para subidas (4x) · intermediário', 'ciclismo', 'intermediario', 8,
    'Pedais de força em subida, cadência baixa e força de pernas na academia para chegar mais forte ao topo.', [
      dia('A · Força de subida', [['Pedal em subida com cadência baixa (minutos)', 5, 5, 'intervalado', 180], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('B · Academia', [['Agachamento com pausa de três segundos', 4, 6, null, 120], ['Leg press unilateral', 3, 10, 'unilateral', 90], ['Hip thrust com barra', 3, 10, null, 90], ['Panturrilha em pé', 4, 15, null, 45]]),
      dia('C · Cadência', [['Pedal com cadência alta (minutos)', 4, 5, 'intervalado', 120], ['Pedalada com uma perna (minutos)', 2, 4, null, 120]]),
      dia('D · Longo com subidas', [['Pedal longo de resistência (minutos)', 1, 100, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('m:ciclismo:intermediario:sprints', 'Ciclismo: velocidade e sprints (3x) · intermediário', 'ciclismo', 'intermediario', 6,
    'Tiros curtos e potência de pernas para sprints finais, largadas e ataques.', [
      dia('A · Sprints', [['Pedal de base em zona 2 (minutos)', 1, 15, 'continuo'], ['Tiros curtos de pedal (sprints) (minutos)', 8, 1, 'tiro', 240], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('B · Potência na academia', [['Agachamento com barra', 4, 5, null, 120], ['Salto no caixote (box jump)', 4, 5, 'explosivo', 90], ['Kettlebell swing', 4, 12, null, 75], ['Prancha lateral (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Pedal moderado', [['Pedal de base em zona 2 (minutos)', 1, 60, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('m:ciclismo:intermediario:resistencia', 'Ciclismo: provas longas e gran fondo (4x) · intermediário', 'ciclismo', 'intermediario', 10,
    'Volume de pedal crescente com um treino de força por semana, para fechar provas de 100 km ou mais.', [
      dia('A · Pedal base', [['Pedal de base em zona 2 (minutos)', 1, 60, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
      dia('B · Força', [['Agachamento goblet', 3, 12, null, 75], ['Stiff com halteres', 3, 10, null, 90], ['Prancha abdominal (segundos)', 3, 40, 'isometria', 45], ['Remada unilateral com halter', 3, 10, null, 60]]),
      dia('C · Intervalos', [['Pedal de base em zona 2 (minutos)', 1, 15, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 3, 8, 'intervalado', 180]]),
      dia('D · Longão', [['Pedal longo de resistência (minutos)', 1, 150, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),

  // ===== Avançado =====
  prog('m:ciclismo:avancado:pre-temporada', 'Ciclismo: pré-temporada (5x) · avançado', 'ciclismo', 'avancado', 12,
    'Base aeróbica longa, força de pernas pesada e primeiros blocos de intensidade.', [
      dia('A · Força máxima', [['Agachamento com barra', 5, 4, null, 150], ['Levantamento terra com trap bar', 4, 5, null, 150], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Prancha com alcance (segundos)', 3, 40, 'isometria', 45]]),
      dia('B · Pedal base', [['Pedal de base em zona 2 (minutos)', 1, 90, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
      dia('C · Limiar', [['Pedal de base em zona 2 (minutos)', 1, 15, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 4, 10, 'intervalado', 180], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('D · Subida e cadência', [['Pedal em subida com cadência baixa (minutos)', 5, 6, 'intervalado', 180], ['Pedal com cadência alta (minutos)', 3, 5, 'intervalado', 120]]),
      dia('E · Longão', [['Pedal longo de resistência (minutos)', 1, 180, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('m:ciclismo:avancado:temporada', 'Ciclismo: manutenção em temporada (3x) · avançado', 'ciclismo', 'avancado', 12,
    'Pouco volume e bem escolhido: mantém a força da pré-temporada sem atrapalhar as provas.', [
      dia('A · Intensidade', [['Pedal de base em zona 2 (minutos)', 1, 15, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 3, 10, 'intervalado', 180], ['Tiros curtos de pedal (sprints) (minutos)', 4, 1, 'tiro', 240]]),
      dia('B · Força de manutenção', [['Agachamento com barra', 3, 4, null, 150], ['Levantamento terra romeno', 3, 6, null, 120], ['Hip thrust com barra', 3, 8, null, 90]]),
      dia('C · Base', [['Pedal de base em zona 2 (minutos)', 1, 90, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('m:ciclismo:avancado:forca-potencia', 'Ciclismo: força máxima e potência (4x) · avançado', 'ciclismo', 'avancado', 8,
    'Foco em força e potência de pernas para largadas, ataques e subidas curtas e fortes.', [
      dia('A · Força máxima', [['Agachamento com barra', 5, 3, 'cluster', 180], ['Levantamento terra com trap bar', 4, 4, null, 150], ['Leg press unilateral', 3, 8, 'unilateral', 90]]),
      dia('B · Potência', [['Clean pendurado (hang clean)', 4, 3, 'explosivo', 120], ['Salto no caixote (box jump)', 4, 5, 'explosivo', 90], ['Kettlebell swing', 4, 12, null, 75]]),
      dia('C · Sprints', [['Pedal de base em zona 2 (minutos)', 1, 15, 'continuo'], ['Tiros curtos de pedal (sprints) (minutos)', 10, 1, 'tiro', 240]]),
      dia('D · Pedal base', [['Pedal de base em zona 2 (minutos)', 1, 90, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('m:ciclismo:avancado:polarizado', 'Ciclismo: treino polarizado (5x) · avançado', 'ciclismo', 'avancado', 10,
    'A maior parte do volume leve e dois dias bem fortes, com força de pernas curta uma vez por semana.', [
      dia('A · Intervalos fortes', [['Pedal de base em zona 2 (minutos)', 1, 15, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 5, 5, 'intervalado', 180], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('B · Pedal leve', [['Pedal de recuperação (minutos)', 1, 60, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
      dia('C · Força', [['Agachamento com barra', 4, 5, null, 150], ['Stiff com barra', 3, 6, null, 120], ['Prancha lateral (segundos)', 3, 40, 'isometria', 45]]),
      dia('D · Sprints e cadência', [['Tiros curtos de pedal (sprints) (minutos)', 8, 1, 'tiro', 240], ['Pedal com cadência alta (minutos)', 3, 5, 'intervalado', 120]]),
      dia('E · Longão', [['Pedal longo de resistência (minutos)', 1, 180, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),
];

// ---------------- NATAÇÃO ----------------
const NATACAO = [
  // ===== Iniciante =====
  prog('m:natacao:iniciante:tecnica-base', 'Natação: técnica e base (3x) · iniciante', 'natacao', 'iniciante', 8,
    'Aprender o crawl com pernada, braçada e respiração, em séries curtas de 25 metros.', [
      dia('A · Pernada e posição', [['Natação: pernada de crawl com prancha (metros)', 6, 25, null, 30], ['Natação: educativo de pegada (catch-up) (metros)', 4, 25, null, 30], ['Natação: nado crawl (minutos)', 1, 5, 'continuo']]),
      dia('B · Braçada e respiração', [['Natação: educativo com pull buoy (metros)', 6, 25, null, 30], ['Natação: respiração bilateral (metros)', 4, 25, null, 30], ['Natação: nado crawl (minutos)', 1, 5, 'continuo']]),
      dia('C · Nado contínuo', [['Natação: nado contínuo (minutos)', 1, 15, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
    ]),
  prog('m:natacao:iniciante:forca-fora-agua', 'Natação: força fora d’água (2x) · iniciante', 'natacao', 'iniciante', 8,
    'Dois treinos de academia para nadar com mais força e proteger os ombros.', [
      dia('A · Ombros e costas', [['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Elevação em Y, T e W no banco', 3, 10, null, 45], ['Puxada com elástico simulando a braçada', 3, 12, null, 45], ['Flexão escapular (scapular push-up)', 3, 12, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Pernas e core', [['Agachamento goblet', 3, 12, null, 60], ['Ponte de glúteos', 3, 15, null, 45], ['Tesoura (flutter kick) (segundos)', 3, 30, null, 45], ['Posição hidrodinâmica no solo (segundos)', 3, 20, 'isometria', 30], ['Alongamento de peito do pé e tornozelo (segundos)', 2, 30]]),
    ]),
  prog('m:natacao:iniciante:primeiros-500', 'Natação: do zero ao nado contínuo (3x) · iniciante', 'natacao', 'iniciante', 10,
    'Plano de 10 semanas para sair de séries de 25 metros e conseguir nadar 20 minutos sem parar.', [
      dia('A · Séries curtas', [['Natação: tiros de 25 metros (metros)', 8, 25, null, 30], ['Natação: pernada de crawl com prancha (metros)', 4, 25, null, 30]]),
      dia('B · Séries médias', [['Natação: série de 100 metros (metros)', 4, 100, null, 45], ['Natação: respiração bilateral (metros)', 4, 25, null, 30]]),
      dia('C · Nado contínuo', [['Natação: nado contínuo (minutos)', 1, 15, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
    ]),
  prog('m:natacao:iniciante:ombros-saudaveis', 'Natação: ombros saudáveis (2x) · iniciante', 'natacao', 'iniciante', 6,
    'Para quem sente o ombro: mobilidade e fortalecimento leve do manguito rotador, fora da piscina.', [
      dia('A · Mobilidade e estabilidade', [['Deslizamento na parede (wall slide)', 3, 10, null, 30], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Rotação interna de ombro com elástico', 3, 15, null, 45], ['Face pull', 3, 15, null, 45]]),
      dia('B · Escápulas', [['Elevação em Y, T e W no banco', 3, 10, null, 45], ['Flexão escapular (scapular push-up)', 3, 12, null, 45], ['Remada baixa na polia', 3, 12, null, 60], ['Alongamento de peitoral na parede', 2, 30]]),
    ]),

  // ===== Intermediário =====
  prog('m:natacao:intermediario:resistencia', 'Natação: resistência (4x) · intermediário', 'natacao', 'intermediario', 8,
    'Séries longas e nado contínuo para ganhar resistência, com um dia de força fora d’água.', [
      dia('A · Séries de 100 m', [['Natação: série de 100 metros (metros)', 8, 100, null, 20], ['Natação: educativo com pull buoy (metros)', 4, 50, null, 20]]),
      dia('B · Força', [['Puxada frontal', 4, 10, null, 75], ['Remada baixa na polia', 3, 12, null, 60], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 40, 'isometria', 45]]),
      dia('C · Nado contínuo', [['Natação: nado contínuo (minutos)', 1, 30, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
      dia('D · Técnica e velocidade', [['Natação: educativo de pegada (catch-up) (metros)', 4, 50, null, 20], ['Natação: tiros de 25 metros (metros)', 8, 25, null, 30]]),
    ]),
  prog('m:natacao:intermediario:velocidade', 'Natação: velocidade (4x) · intermediário', 'natacao', 'intermediario', 8,
    'Tiros curtos, pernada forte e força explosiva fora da água para nadar mais rápido.', [
      dia('A · Tiros', [['Natação: nado crawl (minutos)', 1, 5, 'continuo'], ['Natação: tiros de 25 metros (metros)', 12, 25, 'tiro', 45], ['Natação: pernada de crawl com prancha (metros)', 4, 50, null, 30]]),
      dia('B · Potência', [['Agachamento com salto e aterrissagem silenciosa', 4, 8, 'explosivo', 75], ['Arremesso de medicine ball acima da cabeça', 4, 8, 'explosivo', 75], ['Puxada com elástico simulando a braçada', 4, 12, null, 45], ['Hollow hold (segundos)', 3, 25, 'isometria', 45]]),
      dia('C · Série de 100', [['Natação: série de 100 metros (metros)', 6, 100, null, 25], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
      dia('D · Técnica', [['Natação: educativo com pull buoy (metros)', 4, 50, null, 20], ['Natação: respiração bilateral (metros)', 4, 50, null, 20]]),
    ]),
  prog('m:natacao:intermediario:forca-nadador', 'Natação: força de nadador (3x) · intermediário', 'natacao', 'intermediario', 8,
    'Três treinos de academia por semana para nadar com mais força e menos risco de lesão no ombro.', [
      dia('A · Costas e ombros', [['Barra fixa assistida (máquina)', 4, 8, null, 90], ['Remada curvada com barra', 4, 8, null, 90], ['Pulldown com braços retos', 3, 12, null, 60], ['Rotação externa de ombro com elástico', 3, 15, null, 45]]),
      dia('B · Pernas e core', [['Agachamento com barra', 4, 6, null, 120], ['Stiff com halteres', 3, 10, null, 90], ['Prancha lateral (segundos)', 3, 40, 'isometria', 45], ['Tesoura (flutter kick) (segundos)', 3, 40, null, 45]]),
      dia('C · Peito e escápulas', [['Supino reto com halteres', 3, 10, null, 75], ['Elevação em Y, T e W no banco', 3, 10, null, 45], ['Flexão escapular (scapular push-up)', 3, 15, null, 45], ['Posição hidrodinâmica no solo (segundos)', 3, 30, 'isometria', 30]]),
    ]),
  prog('m:natacao:intermediario:aguas-abertas', 'Natação: águas abertas (4x) · intermediário', 'natacao', 'intermediario', 10,
    'Volume crescente de nado contínuo e respiração bilateral para travessias e provas em lago ou mar.', [
      dia('A · Nado contínuo', [['Natação: nado contínuo (minutos)', 1, 35, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
      dia('B · Respiração e técnica', [['Natação: respiração bilateral (metros)', 6, 50, null, 20], ['Natação: educativo de pegada (catch-up) (metros)', 4, 50, null, 20]]),
      dia('C · Força', [['Remada unilateral com halter', 3, 10, null, 60], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 40, 'isometria', 45]]),
      dia('D · Longão', [['Natação: nado contínuo (minutos)', 1, 50, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
    ]),

  // ===== Avançado =====
  prog('m:natacao:avancado:pre-temporada', 'Natação: pré-temporada (5x) · avançado', 'natacao', 'avancado', 12,
    'Base aeróbica de nado, força de academia e primeiros tiros, em cinco treinos por semana.', [
      dia('A · Base', [['Natação: série de 100 metros (metros)', 10, 100, null, 15], ['Natação: nado contínuo (minutos)', 1, 15, 'continuo']]),
      dia('B · Força de costas e ombros', [['Barra fixa', 4, 6, null, 90], ['Remada curvada com barra', 4, 8, null, 90], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 45, 'isometria', 45]]),
      dia('C · Técnica e pernada', [['Natação: pernada de crawl com prancha (metros)', 8, 50, null, 20], ['Natação: educativo com pull buoy (metros)', 6, 50, null, 20]]),
      dia('D · Força de pernas e potência', [['Agachamento com barra', 4, 5, null, 120], ['Salto no caixote (box jump)', 4, 5, 'explosivo', 90], ['Arremesso de medicine ball acima da cabeça', 4, 8, 'explosivo', 75]]),
      dia('E · Tiros e limiar', [['Natação: tiros de 25 metros (metros)', 10, 25, 'tiro', 45], ['Natação: série de 100 metros (metros)', 6, 100, 'intervalado', 20]]),
    ]),
  prog('m:natacao:avancado:temporada', 'Natação: manutenção em temporada (3x) · avançado', 'natacao', 'avancado', 12,
    'Poucos treinos de academia, curtos e fortes, enquanto o volume de piscina continua alto.', [
      dia('A · Força de costas', [['Barra fixa', 4, 5, null, 120], ['Remada curvada com barra', 3, 6, null, 120], ['Face pull', 3, 15, null, 45]]),
      dia('B · Pernas e potência', [['Agachamento com barra', 3, 4, null, 150], ['Salto no caixote (box jump)', 3, 5, 'explosivo', 90], ['Hollow hold (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Ombros', [['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Elevação em Y, T e W no banco', 3, 10, null, 45], ['Flexão escapular (scapular push-up)', 3, 15, null, 45]]),
    ]),
  prog('m:natacao:avancado:potencia', 'Natação: potência e largadas (4x) · avançado', 'natacao', 'avancado', 8,
    'Força e potência para saídas de bloco, viradas e os primeiros 25 metros.', [
      dia('A · Força máxima', [['Agachamento com barra', 5, 3, 'cluster', 180], ['Barra fixa', 5, 5, null, 120], ['Supino reto com barra', 4, 5, null, 120]]),
      dia('B · Potência', [['Clean pendurado (hang clean)', 4, 3, 'explosivo', 120], ['Salto horizontal (broad jump)', 4, 5, 'explosivo', 90], ['Arremesso de medicine ball no chão (slam ball)', 4, 8, 'explosivo', 75]]),
      dia('C · Tiros', [['Natação: tiros de 25 metros (metros)', 12, 25, 'tiro', 60], ['Natação: pernada de crawl com prancha (metros)', 6, 25, 'tiro', 45]]),
      dia('D · Técnica e core', [['Natação: educativo de pegada (catch-up) (metros)', 4, 50, null, 20], ['Dragon flag', 3, 5, null, 90], ['Posição hidrodinâmica no solo (segundos)', 3, 40, 'isometria', 30]]),
    ]),
  prog('m:natacao:avancado:fundo', 'Natação: provas de 400 m a 1500 m (5x) · avançado', 'natacao', 'avancado', 12,
    'Volume e ritmo de prova para as distâncias médias e longas, com força de apoio.', [
      dia('A · Séries de ritmo', [['Natação: série de 100 metros (metros)', 12, 100, 'intervalado', 15], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
      dia('B · Força', [['Barra fixa', 4, 6, null, 90], ['Remada curvada com barra', 4, 8, null, 90], ['Prancha lateral (segundos)', 3, 45, 'isometria', 45]]),
      dia('C · Nado contínuo', [['Natação: nado contínuo (minutos)', 1, 45, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
      dia('D · Pernada e técnica', [['Natação: pernada de crawl com prancha (metros)', 8, 50, null, 20], ['Natação: respiração bilateral (metros)', 6, 50, null, 20]]),
      dia('E · Ritmo de prova', [['Natação: série de 100 metros (metros)', 8, 100, 'tiro', 20], ['Natação: nado contínuo (minutos)', 1, 10, 'continuo']]),
    ]),
];

// ---------------- LUTAS ----------------
const LUTAS = [
  // ===== Iniciante =====
  prog('m:lutas:iniciante:condicionamento-base', 'Lutas: condicionamento base (3x) · iniciante', 'lutas', 'iniciante', 8,
    'Fôlego, força geral e mobilidade para quem começa boxe, muay thai, jiu-jitsu ou MMA e quer acompanhar as aulas.', [
      dia('A · Fôlego', [['Corda de pular (minutos)', 3, 3, 'intervalado', 60], ['Boxe de sombra (minutos)', 3, 3, 'intervalado', 60], ['Burpee', 3, 8, null, 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Força geral', [['Agachamento goblet', 3, 12, null, 60], ['Flexão de braço', 3, 10, null, 60], ['Remada unilateral com halter', 3, 10, null, 60], ['Ponte de glúteos', 3, 15, null, 45]]),
      dia('C · Core e mobilidade', [['Dead bug', 3, 10, null, 45], ['Rotação com medicine ball na parede', 3, 10, null, 45], ['Mobilidade de quadril (90/90)', 2, 10], ['Rotação torácica (livro aberto)', 2, 10], ['Alongamento de adutores (borboleta)', 2, 30]]),
    ]),
  prog('m:lutas:iniciante:boxe', 'Lutas: boxe para iniciantes (3x) · iniciante', 'lutas', 'iniciante', 8,
    'Posição de guarda, deslocamento e combinações básicas em sombra e saco, com força e fôlego de apoio.', [
      dia('A · Técnica', [['Deslocamento e esquiva de boxe (minutos)', 3, 3, null, 60], ['Combinação jab-direto-gancho de sombra (minutos)', 3, 3, null, 60], ['Saco de pancada (minutos)', 3, 3, null, 60]]),
      dia('B · Condicionamento', [['Corda de pular (minutos)', 4, 3, 'intervalado', 60], ['Mountain climber', 3, 20, null, 45], ['Polichinelo', 3, 30, null, 30], ['Abdominal bicicleta', 3, 20, null, 45]]),
      dia('C · Força de apoio', [['Flexão de braço', 3, 10, null, 60], ['Agachamento livre', 3, 15, null, 60], ['Remada unilateral com halter', 3, 10, null, 60], ['Prancha lateral (segundos)', 3, 25, 'isometria', 30]]),
    ]),
  prog('m:lutas:iniciante:jiu-jitsu', 'Lutas: base física para jiu-jitsu (2x) · iniciante', 'lutas', 'iniciante', 8,
    'Dois treinos por semana para ficar mais forte e flexível e aguentar o treino de tatame: quadril, pegada e core.', [
      dia('A · Quadril e movimento no solo', [['Fuga de quadril (metros)', 3, 10, null, 45], ['Ponte e rolamento (bridge and roll)', 3, 8, null, 45], ['Levantada técnica (technical stand-up)', 3, 6, null, 45], ['Mobilidade de quadril (90/90)', 2, 10], ['Caminhada do urso (bear crawl, metros)', 3, 10, null, 45]]),
      dia('B · Força e pegada', [['Agachamento goblet', 3, 12, null, 60], ['Remada unilateral com halter', 3, 10, null, 60], ['Pendurado na barra (segundos)', 3, 20, 'isometria', 60], ['Dead bug', 3, 10, null, 45], ['Ponte de glúteos', 3, 15, null, 45]]),
    ]),
  prog('m:lutas:iniciante:muay-thai', 'Lutas: base para muay thai (3x) · iniciante', 'lutas', 'iniciante', 8,
    'Chutes, joelhadas e giro de quadril com condicionamento e flexibilidade para as primeiras aulas.', [
      dia('A · Técnica', [['Muay thai de sombra (minutos)', 3, 3, null, 60], ['Chute baixo no saco (minutos)', 3, 3, null, 60], ['Joelhadas no saco (minutos)', 3, 2, null, 60]]),
      dia('B · Condicionamento e core', [['Corda de pular (minutos)', 4, 3, 'intervalado', 60], ['Sprawl', 3, 8, null, 60], ['Russian twist', 3, 20, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Flexibilidade', [['Alongamento de adutores (borboleta)', 2, 30], ['Alongamento de flexores do quadril (couch stretch)', 2, 30], ['Mobilidade de quadril (90/90)', 2, 10], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),

  // ===== Intermediário =====
  prog('m:lutas:intermediario:forca-potencia', 'Lutas: força e potência (3x) · intermediário', 'lutas', 'intermediario', 8,
    'Força para os golpes e as quedas: agachar, puxar, empurrar e explodir.', [
      dia('A · Pernas e potência', [['Agachamento com barra', 4, 5, null, 120], ['Salto no caixote (box jump)', 4, 5, 'explosivo', 90], ['Kettlebell swing', 4, 12, null, 75], ['Prancha lateral (segundos)', 3, 35, 'isometria', 45]]),
      dia('B · Puxar e pegada', [['Barra fixa', 4, 6, null, 90], ['Remada curvada com barra', 4, 8, null, 90], ['Pegada com toalha na barra (segundos)', 3, 20, 'isometria', 60], ['Caminhada do fazendeiro (metros)', 3, 30, null, 60]]),
      dia('C · Empurrar e rotação', [['Supino reto com barra', 4, 6, null, 105], ['Desenvolvimento com halteres', 3, 8, null, 75], ['Rotação landmine', 3, 10, null, 60], ['Arremesso de medicine ball no chão (slam ball)', 4, 8, 'explosivo', 75]]),
    ]),
  prog('m:lutas:intermediario:condicionamento-intenso', 'Lutas: condicionamento intenso (4x) · intermediário', 'lutas', 'intermediario', 8,
    'Rounds e intervalos curtos para o fôlego de luta: saco, corda, remo e circuitos.', [
      dia('A · Rounds de saco', [['Rounds no saco de pancada (minutos)', 5, 3, 'intervalado', 60], ['Sprawl', 4, 8, null, 45], ['Burpee', 3, 10, null, 45]]),
      dia('B · Corda e remo', [['Corda de pular (minutos)', 5, 3, 'intervalado', 45], ['Remo ergométrico (minutos)', 4, 4, 'intervalado', 90]]),
      dia('C · Força de apoio', [['Agachamento goblet', 3, 12, null, 60], ['Flexão com pés elevados', 3, 12, null, 60], ['Remada unilateral com halter', 3, 10, null, 60], ['Abdominal canivete (V-up)', 3, 12, null, 45]]),
      dia('D · Circuito de luta', [['Remada com corda naval alternada (minutos)', 4, 1, 'circuito', 30], ['Sprawl e tiro (minutos)', 4, 1, 'circuito', 30], ['Arremesso de medicine ball no chão (slam ball)', 4, 10, 'circuito', 30], ['Mountain climber', 4, 30, 'circuito', 30]]),
    ]),
  prog('m:lutas:intermediario:pegada-core', 'Lutas: pegada e core para jiu-jitsu (3x) · intermediário', 'lutas', 'intermediario', 8,
    'Mais força de pegada, quadril e tronco para dominar e escapar nas posições.', [
      dia('A · Puxar e pegada', [['Barra fixa', 4, 6, null, 90], ['Pegada com toalha na barra (segundos)', 3, 25, 'isometria', 60], ['Remada unilateral com halter', 3, 10, null, 60], ['Carregada de sandbag no ombro (metros)', 3, 30, null, 60]]),
      dia('B · Quadril e pernas', [['Agachamento com sandbag', 4, 10, null, 75], ['Ponte de glúteos unilateral', 3, 12, 'unilateral', 60], ['Fuga de quadril (metros)', 3, 10, null, 45], ['Ponte e rolamento (bridge and roll)', 3, 8, null, 45]]),
      dia('C · Core e pescoço', [['Hollow hold (segundos)', 3, 30, 'isometria', 45], ['Prancha lateral com rotação', 3, 10, null, 45], ['Isometria de pescoço com a mão (segundos)', 3, 15, 'isometria', 30], ['Dead bug', 3, 12, null, 45]]),
    ]),
  prog('m:lutas:intermediario:boxe-muay-thai', 'Lutas: boxe e muay thai (4x) · intermediário', 'lutas', 'intermediario', 8,
    'Mais rounds, combinações e condicionamento específico, com um dia de força para os golpes.', [
      dia('A · Rounds técnicos', [['Combinação jab-direto-gancho de sombra (minutos)', 3, 3, null, 60], ['Treino de manopla (minutos)', 4, 3, null, 60], ['Chute baixo no saco (minutos)', 3, 3, null, 60]]),
      dia('B · Força', [['Agachamento com barra', 4, 5, null, 120], ['Supino reto com halteres', 4, 8, null, 90], ['Rotação landmine', 3, 10, null, 60], ['Prancha lateral (segundos)', 3, 35, 'isometria', 45]]),
      dia('C · Condicionamento', [['Rounds no saco de pancada (minutos)', 5, 3, 'intervalado', 60], ['Corda de pular (minutos)', 3, 3, 'intervalado', 45]]),
      dia('D · Joelhadas e clinch', [['Joelhadas no saco (minutos)', 4, 2, null, 60], ['Muay thai de sombra (minutos)', 3, 3, null, 60], ['Isometria de pescoço com a mão (segundos)', 3, 15, 'isometria', 30]]),
    ]),

  // ===== Avançado =====
  prog('m:lutas:avancado:pre-luta', 'Lutas: preparação de luta (5x) · avançado', 'lutas', 'avancado', 8,
    'Oito semanas para chegar forte, rápido e com fôlego de rounds: força, potência, condicionamento e técnica.', [
      dia('A · Força máxima', [['Agachamento com barra', 5, 3, 'cluster', 180], ['Barra fixa', 5, 5, null, 120], ['Supino reto com barra', 4, 5, null, 120], ['Prancha lateral (segundos)', 3, 40, 'isometria', 45]]),
      dia('B · Rounds técnicos', [['Treino de manopla (minutos)', 5, 3, null, 60], ['Rounds no saco de pancada (minutos)', 5, 3, null, 60]]),
      dia('C · Potência', [['Clean pendurado (hang clean)', 4, 3, 'explosivo', 120], ['Arremesso de medicine ball no chão (slam ball)', 5, 8, 'explosivo', 75], ['Salto no caixote (box jump)', 4, 5, 'explosivo', 90], ['Virada de pneu (tire flip)', 4, 5, null, 90]]),
      dia('D · Condicionamento', [['Corda de pular (minutos)', 5, 3, 'intervalado', 45], ['Assault bike (minutos)', 6, 2, 'intervalado', 60], ['Sprawl e tiro (minutos)', 5, 1, 'intervalado', 30]]),
      dia('E · Recuperação ativa', [['Corrida de recuperação (minutos)', 1, 30, 'continuo'], ALONGA, ['Rolo de espuma: coxa (quadríceps)', 1, 5]]),
    ]),
  prog('m:lutas:avancado:forca-maxima', 'Lutas: força máxima e potência (4x) · avançado', 'lutas', 'avancado', 8,
    'Quatro treinos de academia e quadra para ganhar força sem perder velocidade e mobilidade.', [
      dia('A · Agachar', [['Agachamento com barra', 5, 3, 'cluster', 180], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 3, 5, null, 90]]),
      dia('B · Puxar', [['Barra fixa', 5, 5, null, 120], ['Remada curvada com barra', 4, 6, null, 105], ['Pegada com toalha na barra (segundos)', 3, 30, 'isometria', 60]]),
      dia('C · Empurrar e potência', [['Supino reto com barra', 5, 4, null, 120], ['Flexão com palmas (clap push-up)', 4, 6, 'explosivo', 90], ['Arremesso de medicine ball acima da cabeça', 4, 8, 'explosivo', 75]]),
      dia('D · Core e rotação', [['Rotação landmine', 4, 8, null, 75], ['Dragon flag', 3, 5, null, 90], ['Prancha lateral com rotação', 3, 10, null, 45]]),
    ]),
  prog('m:lutas:avancado:competicao', 'Lutas: manutenção em período de competição (3x) · avançado', 'lutas', 'avancado', 12,
    'Pouco volume e muita recuperação: mantém a força e a potência sem tirar o descanso necessário para lutar.', [
      dia('A · Força de manutenção', [['Agachamento com barra', 3, 3, null, 180], ['Barra fixa', 3, 5, null, 120], ['Supino reto com barra', 3, 4, null, 120]]),
      dia('B · Potência curta', [['Salto no caixote (box jump)', 3, 4, 'explosivo', 90], ['Arremesso de medicine ball no chão (slam ball)', 3, 6, 'explosivo', 75], ['Kettlebell swing', 3, 10, null, 75]]),
      dia('C · Mobilidade e recuperação', [['Sequência de mobilidade de quadril (minutos)', 1, 8], ['Sequência de mobilidade de ombros e coluna (minutos)', 1, 8], ALONGA]),
    ]),
  prog('m:lutas:avancado:mma', 'Lutas: MMA completo (5x) · avançado', 'lutas', 'avancado', 10,
    'Cinco treinos por semana que juntam força, potência, condicionamento e trabalho no solo para o lutador completo.', [
      dia('A · Força de pernas', [['Agachamento com barra', 4, 5, null, 150], ['Levantamento terra com trap bar', 4, 5, null, 150], ['Agachamento búlgaro', 3, 8, 'unilateral', 90]]),
      dia('B · Solo e quadril', [['Fuga de quadril (metros)', 4, 10, null, 45], ['Ponte e rolamento (bridge and roll)', 4, 8, null, 45], ['Levantada técnica (technical stand-up)', 4, 6, null, 45], ['Sprawl', 4, 10, null, 45], ['Carregada de sandbag no ombro (metros)', 4, 30, null, 60]]),
      dia('C · Força de superiores', [['Barra fixa', 5, 5, null, 120], ['Supino reto com barra', 4, 5, null, 120], ['Pegada com toalha na barra (segundos)', 3, 30, 'isometria', 60], ['Remada landmine', 3, 8, null, 75]]),
      dia('D · Rounds de pé', [['Muay thai de sombra (minutos)', 3, 3, null, 60], ['Rounds no saco de pancada (minutos)', 5, 3, null, 60], ['Treino de manopla (minutos)', 4, 3, null, 60]]),
      dia('E · Condicionamento', [['Assault bike (minutos)', 8, 1, 'intervalado', 60], ['Remada com corda naval alternada (minutos)', 5, 1, 'intervalado', 30], ['Corrida de recuperação (minutos)', 1, 20, 'continuo']]),
    ]),
];

// ---------------- MUSCULAÇÃO E CORRIDA ----------------
const AMBOS = [
  // ===== Iniciante =====
  prog('m:ambos:iniciante:3x', 'Musculação e corrida (3x) · iniciante', 'ambos', 'iniciante', 8,
    'Dois treinos de força e um de corrida leve por semana, para quem quer ficar forte e ter fôlego sem se sobrecarregar.', [
      dia('A · Força de corpo todo', [['Agachamento goblet', 3, 12, null, 60], ['Supino reto com halteres', 3, 10, null, 60], ['Remada baixa na polia', 3, 12, null, 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Corrida leve', [['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Alongamento de panturrilha', 2, 30], ['Alongamento de quadríceps', 2, 30]]),
      dia('C · Força de pernas e core', [['Leg press 45°', 3, 12, null, 75], ['Ponte de glúteos', 3, 15, null, 45], ['Dead bug', 3, 10, null, 45], ['Elevação pélvica', 3, 12, null, 60]]),
    ]),
  prog('m:ambos:iniciante:4x', 'Musculação e corrida (4x) · iniciante', 'ambos', 'iniciante', 8,
    'Quatro dias: força de superiores, corrida, força de inferiores e uma corrida mais longa no fim de semana.', [
      dia('A · Superiores', [['Supino reto com halteres', 3, 10, null, 60], ['Puxada frontal', 3, 10, null, 60], ['Desenvolvimento com halteres', 3, 10, null, 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Corrida leve', [['Corrida contínua moderada (minutos)', 1, 25, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
      dia('C · Inferiores', [['Agachamento livre', 3, 12, null, 60], ['Stiff com halteres', 3, 10, null, 75], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('D · Corrida longa', [['Corrida longa (minutos)', 1, 35, 'continuo'], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),

  // ===== Intermediário =====
  prog('m:ambos:intermediario:4x', 'Musculação e corrida (4x) · intermediário', 'ambos', 'intermediario', 8,
    'Duas sessões de força e duas de corrida, uma delas com tiros, sem uma atrapalhar a outra.', [
      dia('A · Força de pernas', [['Agachamento com barra', 4, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 105], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Panturrilha em pé', 4, 15, null, 45]]),
      dia('B · Corrida com tiros', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 400 m (metros)', 6, 400, 'intervalado', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Força de superiores e core', [['Supino reto com barra', 4, 8, null, 90], ['Remada curvada com barra', 4, 8, null, 90], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Pallof press', 3, 12, null, 45]]),
      dia('D · Corrida longa', [['Corrida longa (minutos)', 1, 50, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
    ]),
  prog('m:ambos:intermediario:5x', 'Musculação e corrida (5x) · intermediário', 'ambos', 'intermediario', 10,
    'Três treinos de força e dois de corrida, com a corrida forte longe do treino pesado de pernas.', [
      dia('A · Superiores', [['Supino reto com barra', 4, 8, null, 90], ['Barra fixa', 4, 6, null, 90], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Rosca direta com barra', 3, 10, null, 60]]),
      dia('B · Corrida de limiar', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Corrida no limiar (tempo run, minutos)', 1, 20, 'continuo'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Pernas', [['Agachamento com barra', 4, 6, null, 120], ['Stiff com barra', 3, 8, null, 105], ['Leg press unilateral', 3, 10, 'unilateral', 75], ['Panturrilha em pé', 4, 15, null, 45]]),
      dia('D · Core e mobilidade', [['Dead bug', 3, 12, null, 45], ['Prancha lateral (segundos)', 3, 35, 'isometria', 45], ['Mobilidade de quadril (90/90)', 2, 10], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
      dia('E · Corrida longa', [['Corrida longa (minutos)', 1, 60, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
    ]),

  // ===== Avançado =====
  prog('m:ambos:avancado:5x', 'Musculação e corrida (5x) · avançado', 'ambos', 'avancado', 10,
    'Força pesada e corrida de qualidade na mesma semana, com um dia só de recuperação ativa.', [
      dia('A · Pernas pesadas', [['Agachamento com barra', 5, 4, null, 150], ['Levantamento terra com trap bar', 4, 5, null, 150], ['Agachamento búlgaro', 3, 8, 'unilateral', 90]]),
      dia('B · Tiros', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 800 m (metros)', 5, 800, 'intervalado', 120], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Superiores', [['Supino reto com barra', 4, 6, null, 105], ['Barra fixa', 4, 6, null, 105], ['Remada curvada com barra', 4, 8, null, 90], ['Pallof press', 3, 12, null, 45]]),
      dia('D · Limiar', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Corrida no limiar (tempo run, minutos)', 1, 25, 'continuo']]),
      dia('E · Corrida longa', [['Corrida longa (minutos)', 1, 75, 'continuo'], ['Rolo de espuma: coxa (quadríceps)', 1, 5]]),
    ]),
  prog('m:ambos:avancado:6x', 'Musculação e corrida (6x) · avançado', 'ambos', 'avancado', 10,
    'Seis dias: três de força e três de corrida, para quem treina as duas coisas a sério.', [
      dia('A · Pernas', [['Agachamento com barra', 5, 5, null, 150], ['Stiff com barra', 4, 6, null, 120], ['Nórdica (Nordic hamstring)', 3, 5, null, 90]]),
      dia('B · Corrida de ritmo', [['Corrida em ritmo de prova (minutos)', 1, 30, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
      dia('C · Superiores', [['Supino reto com barra', 4, 6, null, 105], ['Barra fixa', 4, 6, null, 105], ['Desenvolvimento com halteres', 3, 8, null, 75]]),
      dia('D · Intervalados', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 400 m (metros)', 8, 400, 'intervalado', 75]]),
      dia('E · Core e potência', [['Salto no caixote (box jump)', 4, 5, 'explosivo', 90], ['Kettlebell swing', 4, 12, null, 75], ['Dead bug', 3, 12, null, 45], ['Prancha lateral (segundos)', 3, 40, 'isometria', 45]]),
      dia('F · Corrida longa', [['Corrida longa (minutos)', 1, 80, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
    ]),
];

const programasModalidades = () => [...CALISTENIA, ...CICLISMO, ...NATACAO, ...LUTAS, ...AMBOS];

module.exports = { programasModalidades, CALISTENIA, CICLISMO, NATACAO, LUTAS, AMBOS, AQUEC, AQUEC_QUADRIL, ALONGA_PERNAS };
