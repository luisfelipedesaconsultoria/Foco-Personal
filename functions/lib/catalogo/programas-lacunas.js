// Estruturas extras de programas prontos de musculação, funcional e saúde, que fecham as lacunas da biblioteca para a periodização
// e a geração automática: treinos de 1, 2, 5 e 6 dias, casa (elástico, halteres e peso do corpo), só máquinas e os programas para
// cuidados e condições (gestante, osteoporose, hérnia, pressão alta e diabetes, retorno de pausa, maturidade, punho e cotovelo,
// tornozelo, pescoço e quadril). Os nomes dos programas trazem as palavras que o ranqueador procura (casa, máquinas, gestante...).
// São dados puros, usados por programas-musculacao.js: POOLS (exercícios por slot e nível), TIPO, ESTR (dias) e LISTAS (quais entram).
// Todo exercício precisa existir na biblioteca (um teste confere).

const L = (ini, int, ava) => [ini, int || ini, ava || int || ini];

const POOLS = {
  // Em casa com elástico
  EL_PEITO: L(['Supino com elástico em pé', 'Crucifixo com elástico', 'Flexão com elástico nas costas', 'Flexão de braço']),
  EL_COSTAS: L(['Remada com elástico', 'Puxada alta com elástico', 'Face pull com elástico', 'Puxada com elástico simulando a braçada']),
  EL_OMBRO: L(['Desenvolvimento com elástico', 'Elevação lateral com elástico', 'Rotação externa de ombro com elástico']),
  EL_PERNA: L(['Agachamento com elástico sob os pés', 'Extensão de joelho com elástico', 'Agachamento sumô', 'Afundo caminhando']),
  EL_POST: L(['Flexão de joelho com elástico em pé', 'Ponte de glúteos com elástico', 'Nórdica assistida com elástico']),
  EL_GLU: L(['Ponte de glúteos com elástico', 'Abdução de quadril em pé com elástico', 'Monster walk com mini band', 'Hidrante (fire hydrant) com elástico', 'Clamshell com elástico (concha)']),
  EL_BRACO: L(['Rosca com elástico', 'Extensão de tríceps com elástico', 'Rosca martelo com elástico', 'Extensão de tríceps acima da cabeça com elástico']),
  EL_CORE: L(['Pallof press com elástico', 'Dead bug com elástico', 'Abdominal com elástico em pé']),
  EL_PANT: L(['Panturrilha em pé com elástico', 'Panturrilha em pé no chão']),
  // Em casa sem equipamento (peso do corpo)
  PC_EMP: L(['Flexão na parede', 'Flexão inclinada (mãos elevadas)', 'Flexão de joelhos', 'Flexão de braço'], ['Flexão de braço', 'Flexão com pés elevados', 'Flexão diamante', 'Mergulho no banco'], ['Flexão arqueiro (archer push-up)', 'Flexão com pés elevados', 'Flexão diamante', 'Flexão pike (ombros)']),
  PC_PUX: L(['Remada invertida na mesa', 'Superman (extensão lombar no solo)', 'Remada com elástico'], ['Remada invertida na mesa', 'Remada invertida', 'Superman (extensão lombar no solo)'], ['Remada invertida com pés elevados', 'Remada invertida', 'Barra fixa']),
  PC_PERNA: L(['Agachamento com apoio em cadeira', 'Agachamento livre', 'Passada (avanço)'], ['Agachamento livre', 'Afundo caminhando', 'Agachamento búlgaro', 'Agachamento sumô'], ['Agachamento búlgaro', 'Agachamento pistol assistido', 'Cossack squat', 'Agachamento isométrico na parede']),
  PC_POST: L(['Ponte de glúteos', 'Ponte de glúteos unilateral'], ['Ponte de glúteos unilateral', 'Flexora com deslizador (slider leg curl)'], ['Nórdica (Nordic hamstring)', 'Flexora com deslizador (slider leg curl)', 'Hip thrust unilateral']),
  PC_CORE: L(['Dead bug', 'Bird dog', 'Prancha abdominal (segundos)', 'Abdominal supra'], ['Prancha abdominal (segundos)', 'Prancha lateral (segundos)', 'Abdominal bicicleta', 'Hollow hold (segundos)'], ['Hollow hold (segundos)', 'Prancha com elevação de perna (segundos)', 'Abdominal canivete (V-up)', 'L-sit (segundos)']),
  // Cardio de baixo impacto e esforço leve (gestante, hérnia, pressão alta, maturidade)
  CARDIO_LEVE: L(['Esteira: caminhada rápida (minutos)', 'Bicicleta ergométrica (minutos)', 'Elíptico (minutos)', 'Natação: nado contínuo (minutos)', 'Hidroginástica (minutos)']),
  // Gestante (com liberação médica): sem decúbito dorsal prolongado, sem impacto e sem abdominal tradicional
  GEST_PERNA: L(['Agachamento com apoio em cadeira', 'Sentar e levantar da cadeira (30 s)', 'Agachamento sumô com halter', 'Agachamento goblet']),
  GEST_GLU: L(['Abdução de quadril deitado de lado', 'Clamshell com elástico (concha)', 'Hidrante (fire hydrant) com elástico', 'Extensão de quadril em quatro apoios']),
  GEST_PUX: L(['Remada com elástico', 'Remada baixa na polia', 'Puxada com elástico simulando a braçada', 'Remada unilateral com halter']),
  GEST_EMP: L(['Flexão na parede', 'Desenvolvimento com elástico', 'Elevação de braços sentado com halter leve', 'Supino na máquina']),
  GEST_CORE: L(['Bird dog', 'Contração do assoalho pélvico (Kegel)', 'Prancha inclinada na parede (segundos)', 'Respiração diafragmática (minutos)']),
  GEST_MOB: L(['Gato-camelo', 'Círculos de quadril em quatro apoios', 'Alongamento de adutores (borboleta)', 'Mobilidade de tornozelo']),
  // Osteoporose e maturidade: carga progressiva, equilíbrio e nada de flexão da coluna sob carga
  OST_PERNA: L(['Agachamento com apoio em cadeira', 'Leg press 45°', 'Subida no banco (step-up)', 'Sentar e levantar da cadeira (30 s)']),
  OST_SUP: L(['Remada na máquina', 'Supino na máquina', 'Remada baixa na polia', 'Puxada frontal', 'Flexão na parede']),
  OST_EQUIL: L(['Equilíbrio em um pé com apoio (segundos)', 'Caminhada calcanhar-ponta em linha reta (metros)', 'Equilíbrio unipodal (segundos)']),
  OST_COL: L(['Superman (extensão lombar no solo)', 'Bird dog', 'Elevação de braços sentado com halter leve', 'Panturrilha em pé no chão']),
  // Hérnia de disco e lombar sensível: estabilidade sem flexão sob carga
  // Osteoporose: nada de flexão ou torção de coluna; mobilidade de ombro, escápulas e tornozelo e alongamentos de pé ou deitado.
  OST_MOB: L(['Mobilidade de ombro com bastão', 'Mobilidade de tornozelo', 'Alongamento de peitoral na parede', 'Mobilidade de escápulas em quatro apoios', 'Alongamento de panturrilha na parede (segundos)']),
  HER_CORE: L(['Dead bug', 'Bird dog', 'Prancha lateral (segundos)', 'Ativação do transverso do abdômen']),
  HER_GLU: L(['Ponte de glúteos', 'Abdução de quadril deitado de lado', 'Extensão de quadril em quatro apoios', 'Clamshell com elástico (concha)']),
  HER_MOB: L(['Gato-camelo', 'Báscula de pelve deitado', 'Respiração diafragmática (minutos)', 'Postura da criança']),
  // Punho e cotovelo: pegada neutra, máquinas e polias; sem apoio das mãos no chão
  PUN_PEITO: L(['Supino na máquina', 'Peck deck (voador)', 'Supino com pegada neutra e halteres', 'Crossover na polia']),
  PUN_COSTAS: L(['Puxada com pegada neutra estreita', 'Remada baixa articulada', 'Puxada articulada (máquina)', 'Remada na máquina']),
  PUN_BRACO: L(['Rosca martelo na corda', 'Tríceps corda na polia', 'Rosca na polia', 'Tríceps unilateral na polia']),
  PUN_MOB: L(['Mobilidade de punho e antebraço', 'Alongamento de antebraço (segundos)', 'Alongamento de flexores do punho (segundos)']),
  // Tornozelo e pés: sem impacto, com força de panturrilha e mobilidade
  TOR_PERNA: L(['Leg press 45°', 'Cadeira extensora', 'Mesa flexora', 'Ponte de glúteos']),
  TOR_PANT: L(['Panturrilha sentado', 'Panturrilha em pé na máquina', 'Panturrilha em pé com elástico', 'Panturrilha unilateral no degrau']),
  TOR_CARDIO: L(['Bicicleta ergométrica (minutos)', 'Elíptico (minutos)', 'Remo ergométrico (minutos)', 'Natação: nado contínuo (minutos)']),
  TOR_MOB: L(['Mobilidade de tornozelo', 'Mobilidade de tornozelo com elástico', 'Dorsiflexão de tornozelo na parede (centímetros)', 'Liberação da planta do pé com bola (segundos)', 'Alongamento de panturrilha na parede (segundos)']),
  // Pescoço e trapézio (escritório): fortalecer escápulas e soltar o pescoço, sem encolhimento nem remada alta
  PES_FORCA: L(['Face pull', 'Crucifixo inverso', 'Remada baixa na polia', 'Flexão escapular (scapular push-up)', 'Elevação em Y, T e W no banco']),
  PES_MOB: L(['Mobilidade de pescoço', 'Alongamento lateral do pescoço (segundos)', 'Alongamento de trapézio (segundos)', 'Mobilidade de coluna torácica no rolo', 'Deslizamento na parede (wall slide)']),
  // Quadril: glúteo médio, extensão e mobilidade; sem afundo, sumô nem búlgaro
  QUA_FORCA: L(['Ponte de glúteos', 'Abdução de quadril deitado de lado', 'Clamshell com elástico (concha)', 'Extensão de quadril em quatro apoios', 'Hip thrust na máquina']),
  QUA_MOB: L(['Mobilidade de quadril (90/90)', 'Círculos de quadril em quatro apoios', 'Alongamento de glúteo deitado (segundos)', 'Alongamento de adutores sentado com as pernas abertas (segundos)']),
};

// C principal · S secundário · I isolado · A abdômen e core · F funcional · K cardio · M mobilidade
const TIPO = {
  EL_PEITO: 'C', EL_COSTAS: 'C', EL_OMBRO: 'S', EL_PERNA: 'C', EL_POST: 'S', EL_GLU: 'S', EL_BRACO: 'I', EL_CORE: 'A', EL_PANT: 'I',
  PC_EMP: 'C', PC_PUX: 'C', PC_PERNA: 'C', PC_POST: 'S', PC_CORE: 'A',
  GEST_PERNA: 'C', GEST_GLU: 'S', GEST_PUX: 'C', GEST_EMP: 'S', GEST_CORE: 'A', GEST_MOB: 'M',
  OST_PERNA: 'C', OST_SUP: 'C', OST_EQUIL: 'S', OST_COL: 'A', OST_MOB: 'M',
  HER_CORE: 'A', HER_GLU: 'S', HER_MOB: 'M',
  PUN_PEITO: 'C', PUN_COSTAS: 'C', PUN_BRACO: 'I', PUN_MOB: 'M',
  TOR_PERNA: 'C', TOR_PANT: 'I', TOR_CARDIO: 'K', CARDIO_LEVE: 'K', TOR_MOB: 'M',
  PES_FORCA: 'S', PES_MOB: 'M',
  QUA_FORCA: 'S', QUA_MOB: 'M',
};

const ESTR = {
  // ---- 1 dia por semana ----
  FB1: { nome: 'Corpo todo 1x na semana', modal: 'musculacao', texto: 'Um único treino semanal e completo, para quem só consegue ir uma vez: pernas, empurrar, puxar e core.', dias: [
    ['Treino único · Corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_VERT COSTAS_HORIZ OMBRO_COMP POST_COMP ABS'],
  ] },
  FB1S: { nome: 'Saúde: corpo todo 1x na semana', modal: 'musculacao', texto: 'Um treino semanal leve e seguro, com máquinas, core e mobilidade, para manter o corpo ativo com pouco tempo.', dias: [
    ['Treino único · Corpo todo', 'QUAD_MAQ PEITO_MAQ COSTAS_MAQ_H GLU_COMP CORE MOB'],
  ] },
  FB1F: { nome: 'Circuito de corpo todo 1x na semana', modal: 'funcional', circuito: true, texto: 'Um circuito semanal que junta pernas, empurrar, puxar, cardio e core num treino só.', dias: [
    ['Circuito único', 'F_PERNAS F_EMPURRAR F_PUXAR F_CARDIO F_CORE F_CARDIO'],
  ] },
  // ---- 2 dias por semana ----
  UL2: { nome: 'Superiores e inferiores 2x', modal: 'musculacao', texto: 'Um treino de superiores e um de inferiores por semana: simples e eficiente para quem treina pouco.', dias: [
    ['A · Superiores', 'PEITO_COMP COSTAS_VERT OMBRO_COMP COSTAS_HORIZ BICEPS TRICEPS ABS'],
    ['B · Inferiores', 'QUAD_COMP POST_COMP PERNA_UNI POST_ISO PANT ABS CORE'],
  ], v: 1 },
  MAQ2: { nome: 'Máquinas modernas (2x)', modal: 'musculacao', texto: 'Dois treinos feitos só em máquinas e polias: seguros para começar e rápidos de executar.', dias: [
    ['Treino A · Máquinas', 'QUAD_MAQ PEITO_MAQ COSTAS_MAQ_H OMBRO_MAQ TRICEPS_MAQ ABS_MAQ PANT_MAQ'],
    ['Treino B · Máquinas', 'POST_MAQ COSTAS_MAQ_V PEITO_MAQ GLU_MAQ BICEPS_MAQ OMBRO_MAQ ABS_MAQ'],
  ], v: 2 },
  CASA2: { nome: 'Em casa com halteres (2x)', modal: 'musculacao', texto: 'Dois treinos de corpo inteiro em casa, com halteres, banco e o peso do corpo.', dias: [
    ['Treino A · Em casa', 'PERNA_CASA PEITO_CASA COSTAS_CASA OMBRO_CASA BRACO_CASA ABS'],
    ['Treino B · Em casa', 'POST_CASA COSTAS_CASA PEITO_CASA GLU_CASA BRACO_CASA CORE'],
  ], v: 2 },
  PC2: { nome: 'Em casa sem equipamento (2x)', modal: 'musculacao', texto: 'Dois treinos curtos em casa, só com o peso do corpo e uma cadeira ou mesa firme.', dias: [
    ['Treino A · Corpo todo', 'PC_PERNA PC_EMP PC_PUX PC_CORE'],
    ['Treino B · Corpo todo', 'PC_PERNA PC_POST PC_EMP PC_PUX PC_CORE'],
  ] },
  CIRC2: { nome: 'Circuito funcional (2x)', modal: 'funcional', circuito: true, texto: 'Dois circuitos de corpo inteiro por semana, com pouco descanso entre os exercícios.', dias: [
    ['Circuito A', 'F_PERNAS F_EMPURRAR F_CARDIO F_PUXAR F_CORE F_CARDIO'],
    ['Circuito B', 'F_PERNAS F_PUXAR F_CARDIO F_EMPURRAR F_CORE F_CARRY'],
  ], v: 1 },
  HIIT2: { nome: 'Intervalado HIIT (2x)', modal: 'funcional', hiit: true, texto: 'Dois treinos intervalados curtos e fortes por semana, alternando esforço e recuperação.', dias: [
    ['HIIT A · Pernas e corpo todo', 'F_PERNAS F_CARDIO F_EMPURRAR F_CARDIO CARDIO_HIIT'],
    ['HIIT B · Corpo todo', 'F_PUXAR F_CARDIO F_PERNAS F_CARDIO CARDIO_HIIT'],
  ], v: 1 },
  // ---- 3 e 4 dias em casa, só máquinas e saúde ----
  PC3: { nome: 'Em casa sem equipamento (3x)', modal: 'musculacao', texto: 'Três treinos em casa, só com o peso do corpo e uma cadeira ou mesa firme: sem desculpa de falta de material.', dias: [
    ['Treino A · Pernas e core', 'PC_PERNA PC_POST PC_PERNA PC_CORE'],
    ['Treino B · Empurrar e puxar', 'PC_EMP PC_PUX PC_EMP PC_PUX PC_CORE'],
    ['Treino C · Corpo todo', 'PC_PERNA PC_EMP PC_PUX PC_POST PC_CORE'],
  ] },
  ELAST3: { nome: 'Em casa com elástico (3x)', modal: 'musculacao', texto: 'Três treinos de corpo inteiro com elásticos de resistência: leve de guardar e fácil de ajustar a carga.', dias: [
    ['Treino A · Pernas e core', 'EL_PERNA EL_POST EL_GLU EL_PANT EL_CORE'],
    ['Treino B · Superiores', 'EL_PEITO EL_COSTAS EL_OMBRO EL_BRACO EL_BRACO EL_CORE'],
    ['Treino C · Corpo todo', 'EL_PERNA EL_PEITO EL_COSTAS EL_GLU EL_CORE'],
  ] },
  ELAST4: { nome: 'Em casa com elástico (4x)', modal: 'musculacao', texto: 'Quatro treinos com elásticos: dois de superiores e dois de inferiores, para mais volume sem sair de casa.', dias: [
    ['A · Superiores', 'EL_PEITO EL_COSTAS EL_OMBRO EL_BRACO EL_BRACO EL_CORE'],
    ['B · Inferiores', 'EL_PERNA EL_POST EL_GLU EL_PANT EL_CORE'],
    ['C · Superiores', 'EL_COSTAS EL_PEITO EL_OMBRO EL_BRACO EL_BRACO EL_CORE'],
    ['D · Inferiores', 'EL_PERNA EL_GLU EL_POST EL_PANT EL_CORE'],
  ], v: 1 },
  CASA4: { nome: 'Em casa com halteres (4x)', modal: 'musculacao', texto: 'Quatro treinos em casa com halteres: superiores e inferiores duas vezes por semana.', dias: [
    ['A · Superiores', 'PEITO_CASA COSTAS_CASA OMBRO_CASA BRACO_CASA BRACO_CASA ABS'],
    ['B · Inferiores', 'PERNA_CASA POST_CASA GLU_CASA PERNA_CASA CORE'],
    ['C · Superiores', 'COSTAS_CASA PEITO_CASA OMBRO_CASA BRACO_CASA BRACO_CASA CORE'],
    ['D · Inferiores', 'POST_CASA PERNA_CASA GLU_CASA PERNA_CASA ABS'],
  ], v: 2 },
  MAQ4: { nome: 'Máquinas: superiores e inferiores (4x)', modal: 'musculacao', texto: 'Quatro treinos só em máquinas e polias, dois de superiores e dois de inferiores.', dias: [
    ['A · Superiores', 'PEITO_MAQ COSTAS_MAQ_V OMBRO_MAQ COSTAS_MAQ_H BICEPS_MAQ TRICEPS_MAQ'],
    ['B · Inferiores', 'QUAD_MAQ POST_MAQ GLU_MAQ PANT_MAQ ABS_MAQ'],
    ['C · Superiores', 'COSTAS_MAQ_H PEITO_MAQ OMBRO_MAQ COSTAS_MAQ_V TRICEPS_MAQ BICEPS_MAQ'],
    ['D · Inferiores', 'POST_MAQ QUAD_MAQ GLU_MAQ PANT_MAQ ABS_MAQ'],
  ], v: 1 },
  FB4S: { nome: 'Corpo todo 4x leve', modal: 'musculacao', texto: 'Quatro treinos curtos e leves de corpo inteiro, com core e mobilidade, para criar o hábito de treinar quase todo dia.', dias: [
    ['A · Corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ CORE MOB'],
    ['B · Corpo todo', 'POST_COMP COSTAS_VERT OMBRO_COMP ABS MOB'],
    ['C · Corpo todo', 'GLU_COMP PEITO_COMP COSTAS_HORIZ CORE MOB'],
    ['D · Corpo todo', 'PERNA_UNI COSTAS_VERT OMBRO_COMP ABS MOB'],
  ] },
  // ---- 5 dias por semana ----
  PPLUL5: { nome: 'Empurrar, puxar, pernas, superiores e inferiores (5x)', modal: 'musculacao', texto: 'Push, pull e legs mais um dia de superiores e um de inferiores: cada músculo trabalha cerca de duas vezes por semana.', dias: [
    ['Push · Empurrar', 'PEITO_COMP OMBRO_COMP PEITO_ISO OMBRO_LAT TRICEPS TRICEPS'],
    ['Pull · Puxar', 'COSTAS_VERT COSTAS_HORIZ COSTAS_ISO OMBRO_POST BICEPS BICEPS'],
    ['Legs · Pernas', 'QUAD_COMP POST_COMP QUAD_ISO POST_ISO GLU_ISO PANT'],
    ['Superiores', 'PEITO_COMP COSTAS_HORIZ OMBRO_COMP COSTAS_VERT BICEPS TRICEPS'],
    ['Inferiores', 'POST_COMP QUAD_COMP PERNA_UNI GLU_ISO PANT ABS'],
  ], v: 2 },
  SBD5: { nome: 'Levantamentos e acessórios (5x)', modal: 'musculacao', texto: 'Um levantamento principal por dia (agachamento, supino, terra, desenvolvimento) e um dia de acessórios e core.', dias: [
    ['A · Agachamento', 'LIFT_AGACH QUAD_ISO POST_ISO PANT ABS'],
    ['B · Supino e costas', 'LIFT_SUPINO LIFT_PUXADA OMBRO_LAT TRICEPS CORE'],
    ['C · Terra', 'LIFT_TERRA COSTAS_HORIZ GLU_COMP PERNA_UNI ABS'],
    ['D · Desenvolvimento e puxada', 'LIFT_DESENV LIFT_PUXADA PEITO_ISO BICEPS TRICEPS'],
    ['E · Acessórios e core', 'PERNA_UNI POST_ISO OMBRO_POST COSTAS_ISO CORE ABS'],
  ], v: 1 },
  METAB5: { nome: 'Força e cardio (5x)', modal: 'musculacao', texto: 'Três treinos de força e dois de cardio por semana, para gastar mais energia sem perder massa muscular.', dias: [
    ['A · Força, corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ POST_COMP ABS'],
    ['B · Cardio e core', 'CARDIO_LISS CARDIO_LISS CORE ABS'],
    ['C · Força, corpo todo', 'GLU_COMP COSTAS_VERT OMBRO_COMP PERNA_UNI CORE'],
    ['D · Intervalado', 'CARDIO_HIIT F_CARDIO F_CORE'],
    ['E · Força, corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ POST_COMP ABS'],
  ], v: 1 },
  CIRC5: { nome: 'Circuito funcional (5x)', modal: 'funcional', circuito: true, texto: 'Cinco circuitos por semana alternando pernas, empurrar, puxar, cardio e core: para quem treina quase todo dia.', dias: [
    ['Circuito A · Pernas', 'F_PERNAS F_PERNAS F_CARDIO F_CORE F_CARDIO'],
    ['Circuito B · Empurrar e puxar', 'F_EMPURRAR F_PUXAR F_EMPURRAR F_PUXAR F_CORE'],
    ['Circuito C · Cardio e core', 'F_CARDIO F_CARDIO F_CORE F_CORE F_CARDIO'],
    ['Circuito D · Corpo todo', 'F_PERNAS F_EMPURRAR F_PUXAR F_CARDIO F_CORE'],
    ['Circuito E · Potência e carregadas', 'F_POT F_CARRY F_PERNAS F_CARDIO F_CORE'],
  ], v: 1 },
  CASA5: { nome: 'Em casa com halteres (5x)', modal: 'musculacao', texto: 'Cinco treinos em casa com halteres: empurrar, puxar, pernas, ombros e braços e corpo todo.', dias: [
    ['A · Peito e tríceps', 'PEITO_CASA PEITO_CASA OMBRO_CASA BRACO_CASA ABS'],
    ['B · Costas e bíceps', 'COSTAS_CASA COSTAS_CASA BRACO_CASA CORE'],
    ['C · Pernas', 'PERNA_CASA POST_CASA PERNA_CASA GLU_CASA ABS'],
    ['D · Ombros e braços', 'OMBRO_CASA OMBRO_CASA BRACO_CASA BRACO_CASA CORE'],
    ['E · Corpo todo', 'PERNA_CASA PEITO_CASA COSTAS_CASA GLU_CASA CORE'],
  ], v: 3 },
  // ---- Cuidados e condições (todos de saúde) ----
  GEST3: { nome: 'Gestante: força leve e respiração (3x)', modal: 'musculacao', texto: 'Para gestantes com liberação do obstetra: força leve, quadril, assoalho pélvico e respiração, sem impacto e sem deitar de costas por muito tempo.', dias: [
    ['A · Pernas e quadril', 'GEST_PERNA GEST_GLU GEST_CORE GEST_MOB'],
    ['B · Costas e ombros', 'GEST_PUX GEST_EMP GEST_CORE GEST_MOB'],
    ['C · Corpo todo e fôlego', 'GEST_PERNA GEST_PUX CARDIO_LEVE GEST_CORE GEST_MOB'],
  ], v: 1 },
  GEST2: { nome: 'Gestante: corpo todo leve (2x)', modal: 'musculacao', texto: 'Dois treinos curtos para gestantes com liberação do obstetra: força leve, respiração e mobilidade.', dias: [
    ['A · Corpo todo', 'GEST_PERNA GEST_PUX GEST_CORE GEST_MOB'],
    ['B · Corpo todo', 'GEST_GLU GEST_EMP GEST_CORE GEST_MOB'],
  ], v: 2 },
  OSTEO3: { nome: 'Osteoporose: força, impacto controlado e equilíbrio (3x)', modal: 'musculacao', texto: 'Cargas que aumentam aos poucos para estimular o osso, equilíbrio para evitar quedas e coluna protegida. Libere com o médico antes.', dias: [
    ['A · Pernas e equilíbrio', 'OST_PERNA OST_EQUIL OST_COL OST_MOB'],
    ['B · Costas e ombros', 'OST_SUP OST_SUP OST_COL OST_MOB'],
    ['C · Corpo todo e equilíbrio', 'OST_PERNA OST_SUP OST_EQUIL OST_COL OST_MOB'],
  ] },
  HERNIA3: { nome: 'Hérnia de disco e lombar sensível: estabilidade (3x)', modal: 'musculacao', texto: 'Estabilidade da coluna sem flexão sob carga: core, glúteos e mobilidade suave. Pare se houver dor irradiada e fale com seu treinador.', dias: [
    ['A · Core e glúteos', 'HER_CORE HER_GLU HER_CORE HER_MOB'],
    ['B · Costas e pernas', 'COSTAS_MAQ_H QUAD_MAQ HER_GLU HER_CORE HER_MOB'],
    ['C · Core e caminhada', 'CARDIO_LEVE HER_CORE HER_GLU HER_MOB'],
  ] },
  PRESSAO3: { nome: 'Pressão alta e diabetes: força moderada (3x)', modal: 'musculacao', texto: 'Força moderada, ritmo constante e descanso completo, sem prender a respiração: apropriado para pressão alta e diabetes controlados e liberados pelo médico.', dias: [
    ['A · Pernas e caminhada', 'QUAD_MAQ POST_MAQ GLU_COMP CARDIO_LEVE MOB'],
    ['B · Superiores', 'PEITO_MAQ COSTAS_MAQ_H OMBRO_MAQ BICEPS_MAQ CARDIO_LEVE MOB'],
    ['C · Corpo todo', 'QUAD_MAQ COSTAS_MAQ_V PEITO_MAQ CORE CARDIO_LEVE MOB'],
  ], v: 1 },
  RETORNO2: { nome: 'Retorno após pausa: recomeço leve (2x)', modal: 'musculacao', texto: 'Dois treinos leves para voltar depois de um tempo parado: poucas séries, técnica e margem de sobra para evitar dor e abandono.', dias: [
    ['A · Corpo todo', 'QUAD_MAQ PEITO_MAQ COSTAS_MAQ_H CORE MOB'],
    ['B · Corpo todo', 'POST_MAQ COSTAS_MAQ_V OMBRO_MAQ ABS MOB'],
  ], v: 3 },
  RETORNO3: { nome: 'Retorno após pausa: recomeço leve (3x)', modal: 'musculacao', texto: 'Três treinos leves de corpo inteiro para retomar a rotina depois de uma pausa, sem ir direto à carga antiga.', dias: [
    ['A · Corpo todo', 'QUAD_MAQ PEITO_MAQ COSTAS_MAQ_H CORE MOB'],
    ['B · Corpo todo', 'POST_MAQ COSTAS_MAQ_V OMBRO_MAQ ABS MOB'],
    ['C · Corpo todo', 'GLU_COMP PEITO_COMP COSTAS_HORIZ CORE MOB'],
  ], v: 4 },
  MATUR2: { nome: 'Maturidade ativa 60+: força e equilíbrio (2x)', modal: 'musculacao', texto: 'Dois treinos por semana para manter a força, o equilíbrio e a autonomia no dia a dia. Libere com o médico antes de começar.', dias: [
    ['A · Pernas e equilíbrio', 'OST_PERNA OST_EQUIL OST_COL MOB'],
    ['B · Superiores e core', 'OST_SUP OST_SUP OST_COL MOB'],
  ], v: 1 },
  MATUR3: { nome: 'Maturidade ativa 60+: força e equilíbrio (3x)', modal: 'musculacao', texto: 'Três treinos por semana com força, equilíbrio e mobilidade para ganhar independência. Libere com o médico antes de começar.', dias: [
    ['A · Pernas e equilíbrio', 'OST_PERNA OST_EQUIL OST_COL MOB'],
    ['B · Superiores e core', 'OST_SUP OST_SUP OST_COL MOB'],
    ['C · Corpo todo e caminhada', 'OST_PERNA OST_SUP OST_EQUIL CARDIO_LEVE MOB'],
  ], v: 2 },
  PUNHO3: { nome: 'Punho e cotovelo preservados (3x)', modal: 'musculacao', texto: 'Treino em máquinas e polias com pegada neutra, sem apoiar as mãos no chão, para quem tem dor no punho ou no cotovelo.', dias: [
    ['A · Peito e braços', 'PUN_PEITO PUN_PEITO PUN_BRACO PUN_MOB CORE'],
    ['B · Costas e pernas', 'PUN_COSTAS QUAD_MAQ POST_MAQ PUN_BRACO PUN_MOB'],
    ['C · Corpo todo', 'QUAD_MAQ PUN_PEITO PUN_COSTAS PUN_BRACO PUN_MOB'],
  ] },
  TORN3: { nome: 'Tornozelo e pés fortes, sem impacto (3x)', modal: 'musculacao', texto: 'Força de panturrilha, pernas e cardio sem impacto, com mobilidade de tornozelo, para quem se recupera de entorse ou tem dor nos pés.', dias: [
    ['A · Pernas e panturrilha', 'TOR_PERNA TOR_PANT TOR_PERNA TOR_MOB CORE'],
    ['B · Cardio sem impacto', 'TOR_CARDIO TOR_PANT TOR_MOB CORE'],
    ['C · Corpo todo', 'TOR_PERNA PEITO_MAQ COSTAS_MAQ_H TOR_PANT TOR_MOB'],
  ] },
  PESC3: { nome: 'Pescoço e trapézio: alívio para quem trabalha sentado (3x)', modal: 'musculacao', texto: 'Fortalece escápulas e costas e solta o pescoço e o trapézio. Sem encolhimento nem remada alta.', dias: [
    ['A · Escápulas e postura', 'PES_FORCA PES_FORCA COSTAS_MAQ_H PES_MOB CORE'],
    ['B · Pernas e mobilidade', 'QUAD_MAQ POST_MAQ GLU_COMP PES_MOB CORE'],
    ['C · Costas e ombros', 'PES_FORCA COSTAS_MAQ_V PES_FORCA PES_MOB LOMBAR'],
  ] },
  QUADRIL3: { nome: 'Quadril livre de dor: glúteo médio e mobilidade (3x)', modal: 'musculacao', texto: 'Fortalece glúteos e estabilizadores do quadril e devolve amplitude, sem afundos nem exercícios que sobrecarregam a articulação.', dias: [
    ['A · Glúteo médio e core', 'QUA_FORCA QUA_FORCA QUA_FORCA CORE QUA_MOB'],
    ['B · Pernas seguras', 'QUAD_MAQ POST_MAQ QUA_FORCA CORE QUA_MOB'],
    ['C · Estabilidade e mobilidade', 'QUA_FORCA QUA_FORCA EQUIL CORE QUA_MOB'],
  ] },
};

const SAUDE_TODOS = ['FB1S', 'FB4S', 'PC2', 'ELAST3', 'MAQ2', 'RETORNO2', 'RETORNO3', 'HERNIA3', 'PUNHO3', 'TORN3', 'PESC3', 'QUADRIL3'];
const SAUDE_ATE_INT = ['GEST3', 'GEST2', 'OSTEO3', 'PRESSAO3', 'MATUR2', 'MATUR3'];

// Quais estruturas extras entram em cada objetivo e nível.
const LISTAS = {
  hipertrofia: {
    iniciante: ['FB1', 'UL2', 'MAQ2', 'MAQ4', 'CASA2', 'CASA4', 'PC3', 'ELAST3'],
    intermediario: ['FB1', 'UL2', 'MAQ4', 'CASA4', 'CASA5', 'ELAST4', 'PPL6', 'PPLUL5'],
    avancado: ['FB1', 'UL2', 'MAQ4', 'CASA4', 'CASA5', 'ELAST4', 'PPLUL5'],
  },
  forca: {
    iniciante: ['FB1', 'UL2', 'MAQ2', 'CASA2', 'CASA4', 'PC3'],
    intermediario: ['FB1', 'UL2', 'SBD5', 'PPLUL5', 'MAQ4', 'CASA4'],
    avancado: ['FB1', 'UL2', 'SBD5', 'PPLUL5', 'PPL6', 'CASA4'],
  },
  emagrecimento: {
    iniciante: ['FB1', 'UL2', 'PC2', 'PC3', 'ELAST3', 'CASA2', 'CASA4', 'MAQ2', 'MAQ4'],
    intermediario: ['FB1', 'UL2', 'METAB5', 'ELAST4', 'CASA4', 'PC3', 'MAQ4'],
    avancado: ['FB1', 'UL2', 'METAB5', 'ELAST4', 'CASA4', 'PPLUL5'],
  },
  condicionamento: {
    iniciante: ['FB1F', 'CIRC2', 'HIIT2', 'CIRC5'],
    intermediario: ['FB1F', 'CIRC2', 'HIIT2', 'CIRC5'],
    avancado: ['FB1F', 'CIRC2', 'HIIT2', 'CIRC5'],
  },
  saude: {
    iniciante: [...SAUDE_TODOS, ...SAUDE_ATE_INT],
    intermediario: [...SAUDE_TODOS, ...SAUDE_ATE_INT],
    avancado: [...SAUDE_TODOS],
  },
};

module.exports = { POOLS, TIPO, ESTR, LISTAS };
