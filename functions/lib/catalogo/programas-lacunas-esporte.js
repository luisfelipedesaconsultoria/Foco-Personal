// Programas prontos esportivos que fecham as lacunas de frequência semanal (1, 2, 5 e 6 treinos) e de nível em corrida, ciclismo,
// natação, lutas, futebol, calistenia e musculação com corrida. Escritos à mão, no mesmo formato de programas-extras.js.
// Linha do exercício: [nome, séries, repetições (ou minutos, segundos, metros, conforme o nome), método, descanso em segundos].
// Todo exercício precisa existir na biblioteca (um teste confere).

const ex = ([nome, n, reps, metodo, descanso]) => ({
  nome,
  series: Array.from({ length: n }, () => ({ reps, carga: null, feita: false })),
  ...(descanso ? { descanso } : {}),
  ...(metodo ? { metodo } : {}),
});
const dia = (nome, lista) => ({ nome, exercicios: lista.map(ex) });
const prog = (chave, nome, modalidade, nivel, semanas, descricao, dias) => ({ chave, nome, modalidade, objetivo: modalidade, nivel, semanas, descricao: descricao.slice(0, 300), dias });

const AQUEC = ['Sequência de aquecimento dinâmico (minutos)', 1, 5];
const ALONGA_PERNAS = ['Sequência de alongamento de pernas (minutos)', 1, 5];
const FORCA_CORRIDA = [['Agachamento goblet', 3, 10, null, 75], ['Stiff com halteres', 3, 10, null, 75], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Panturrilha em pé', 3, 15, null, 45], ['Prancha lateral (segundos)', 2, 30, 'isometria', 30]];

// ---------------- CORRIDA ----------------
const CORRIDA = [
  prog('x:corrida:iniciante:1x', 'Corrida: um treino por semana (1x) · iniciante', 'corrida', 'iniciante', 8,
    'Um único treino semanal de corrida e caminhada, com aquecimento e alongamento, para criar o hábito sem sobrecarregar.', [
      dia('Treino único · Corre e caminha', [AQUEC, ['Corrida e caminhada: 1 min corre, 2 min caminha (minutos)', 1, 25, 'intervalado'], ['Prancha abdominal (segundos)', 2, 25, 'isometria', 30], ALONGA_PERNAS]),
    ]),
  prog('x:corrida:iniciante:2x', 'Corrida: corre e caminha com reforço (2x) · iniciante', 'corrida', 'iniciante', 8,
    'Dois treinos por semana: um de corrida alternada com caminhada e um de força para pernas e core, que protege joelhos e tornozelos.', [
      dia('A · Corre e caminha', [AQUEC, ['Corrida e caminhada: 3 min corre, 1 min caminha (minutos)', 1, 24, 'intervalado'], ['Educativo: passada larga (metros)', 2, 20], ALONGA_PERNAS]),
      dia('B · Força para correr', FORCA_CORRIDA),
    ]),
  prog('x:corrida:intermediario:2x', 'Corrida: qualidade e longão (2x) · intermediário', 'corrida', 'intermediario', 8,
    'Dois treinos essenciais por semana: um de qualidade (limiar ou intervalos) e um longão, para quem tem pouco tempo e quer evoluir.', [
      dia('A · Qualidade', [AQUEC, ['Corrida no limiar (tempo run, minutos)', 1, 20, 'continuo'], ['Acelerações progressivas: strides (metros)', 4, 80, null, 45], ALONGA_PERNAS]),
      dia('B · Longão', [AQUEC, ['Corrida longa (minutos)', 1, 60, 'continuo'], ['Prancha lateral (segundos)', 2, 35, 'isometria', 30], ALONGA_PERNAS]),
    ]),
  prog('x:corrida:avancado:2x', 'Corrida: prova com pouco tempo (2x) · avançado', 'corrida', 'avancado', 8,
    'Para o corredor experiente que só consegue dois treinos por semana: um intervalado forte e um longão com final em ritmo de prova.', [
      dia('A · Intervalado', [AQUEC, ['Tiros de 800 m (metros)', 5, 800, 'intervalado', 120], ['Corrida de recuperação (minutos)', 1, 10, 'continuo'], ALONGA_PERNAS]),
      dia('B · Longão com final forte', [AQUEC, ['Longão com final forte (minutos)', 1, 80, 'continuo'], ['Panturrilha em pé', 3, 15, null, 45], ALONGA_PERNAS]),
    ]),
  prog('x:corrida:avancado:3x', 'Corrida: base, limiar e longão (3x) · avançado', 'corrida', 'avancado', 10,
    'Três treinos de corrida com um dia de rodagem, um de limiar e um longão: estrutura clássica de preparação para meia maratona.', [
      dia('A · Rodagem e strides', [AQUEC, ['Corrida contínua moderada (minutos)', 1, 40, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80, null, 45], ALONGA_PERNAS]),
      dia('B · Limiar', [AQUEC, ['Corrida no limiar (tempo run, minutos)', 1, 30, 'continuo'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo'], ALONGA_PERNAS]),
      dia('C · Longão', [AQUEC, ['Corrida longa (minutos)', 1, 90, 'continuo'], ALONGA_PERNAS]),
    ]),
  prog('x:corrida:intermediario:5x', 'Corrida: base de cinco dias (5x) · intermediário', 'corrida', 'intermediario', 10,
    'Cinco dias por semana: rodagens leves, um treino de qualidade, um longão e um dia de força, para quem já corre com regularidade.', [
      dia('A · Rodagem leve', [AQUEC, ['Trote regenerativo (minutos)', 1, 35, 'continuo'], ALONGA_PERNAS]),
      dia('B · Qualidade', [AQUEC, ['Tiros de 400 m (metros)', 8, 400, 'intervalado', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Força', FORCA_CORRIDA),
      dia('D · Ritmo', [AQUEC, ['Corrida no limiar (tempo run, minutos)', 1, 25, 'continuo'], ALONGA_PERNAS]),
      dia('E · Longão', [AQUEC, ['Corrida longa (minutos)', 1, 65, 'continuo'], ALONGA_PERNAS]),
    ]),
  prog('x:corrida:avancado:6x', 'Corrida: seis dias de preparação (6x) · avançado', 'corrida', 'avancado', 12,
    'Seis dias por semana com rodagens, intervalados, limiar, força e longão: volume alto para quem busca marcas em provas.', [
      dia('A · Rodagem', [AQUEC, ['Corrida contínua moderada (minutos)', 1, 45, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80, null, 45]]),
      dia('B · Intervalado', [AQUEC, ['Tiros de 1 km (metros)', 5, 1000, 'intervalado', 120], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Regenerativo e força', [['Trote regenerativo (minutos)', 1, 30, 'continuo'], ...FORCA_CORRIDA.slice(0, 4)]),
      dia('D · Limiar', [AQUEC, ['Corrida no limiar (tempo run, minutos)', 1, 35, 'continuo'], ALONGA_PERNAS]),
      dia('E · Rodagem leve', [AQUEC, ['Trote regenerativo (minutos)', 1, 40, 'continuo'], ['Prancha lateral (segundos)', 2, 40, 'isometria', 30]]),
      dia('F · Longão', [AQUEC, ['Longão com final forte (minutos)', 1, 100, 'continuo'], ALONGA_PERNAS]),
    ]),
];

// ---------------- CICLISMO ----------------
const CICLISMO = [
  prog('x:ciclismo:iniciante:1x', 'Ciclismo: um pedal por semana (1x) · iniciante', 'ciclismo', 'iniciante', 8,
    'Um pedal semanal em ritmo confortável, aumentando o tempo aos poucos, com alongamento no final.', [
      dia('Pedal único · Base', [AQUEC, ['Pedal de base em zona 2 (minutos)', 1, 40, 'continuo'], ALONGA_PERNAS]),
    ]),
  prog('x:ciclismo:avancado:2x', 'Ciclismo: qualidade e fundo (2x) · avançado', 'ciclismo', 'avancado', 8,
    'Dois treinos por semana para o ciclista com pouco tempo: um de limiar com intervalos e um pedal longo de resistência.', [
      dia('A · Limiar', [AQUEC, ['Intervalos no limiar no pedal (minutos)', 1, 45, 'intervalado'], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('B · Pedal longo', [['Pedal longo de resistência (minutos)', 1, 120, 'continuo'], ALONGA_PERNAS]),
    ]),
  prog('x:ciclismo:intermediario:5x', 'Ciclismo: cinco dias de pedal e força (5x) · intermediário', 'ciclismo', 'intermediario', 10,
    'Cinco dias por semana: pedais de base, um de intervalos, um longo e um dia de força para pernas e core.', [
      dia('A · Base', [AQUEC, ['Pedal de base em zona 2 (minutos)', 1, 50, 'continuo']]),
      dia('B · Intervalos', [AQUEC, ['Pedal intervalado 4 x 4 (minutos)', 1, 40, 'intervalado'], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Força', [['Agachamento goblet', 3, 10, null, 75], ['Levantamento terra romeno', 3, 10, null, 90], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Prancha abdominal (segundos)', 3, 35, 'isometria', 30], ['Prancha lateral (segundos)', 2, 30, 'isometria', 30]]),
      dia('D · Cadência', [AQUEC, ['Pedal com cadência alta (minutos)', 1, 40, 'continuo'], ALONGA_PERNAS]),
      dia('E · Longo', [['Pedal longo de resistência (minutos)', 1, 90, 'continuo'], ALONGA_PERNAS]),
    ]),
  prog('x:ciclismo:avancado:6x', 'Ciclismo: seis dias de preparação (6x) · avançado', 'ciclismo', 'avancado', 12,
    'Seis dias por semana com base, limiar, intervalos de alta intensidade, cadência, força e pedal longo.', [
      dia('A · Base', [AQUEC, ['Pedal de base em zona 2 (minutos)', 1, 60, 'continuo']]),
      dia('B · Limiar', [AQUEC, ['Pedal no limiar (minutos)', 1, 40, 'continuo'], ['Pedal de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Força', [['Agachamento com barra', 4, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 90], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Prancha com alcance (segundos)', 3, 40, 'isometria', 30]]),
      dia('D · Intervalos', [AQUEC, ['Pedal intervalado 4 x 4 (minutos)', 1, 45, 'intervalado'], ['Tiros curtos de pedal (sprints) (minutos)', 1, 10, 'intervalado']]),
      dia('E · Recuperação', [['Pedal de recuperação (minutos)', 1, 40, 'continuo'], ALONGA_PERNAS]),
      dia('F · Longo', [['Pedal longo de resistência (minutos)', 1, 150, 'continuo'], ALONGA_PERNAS]),
    ]),
];

// ---------------- NATAÇÃO ----------------
const NATACAO = [
  prog('x:natacao:iniciante:1x', 'Natação: uma aula por semana (1x) · iniciante', 'natacao', 'iniciante', 8,
    'Um treino semanal para ganhar fôlego e técnica: pernada, respiração e nado contínuo em ritmo confortável.', [
      dia('Treino único · Técnica e fôlego', [['Natação: pernada de crawl com prancha (metros)', 4, 50, null, 30], ['Natação: respiração bilateral (metros)', 4, 50, null, 30], ['Natação: nado contínuo (minutos)', 1, 15, 'continuo']]),
    ]),
  prog('x:natacao:avancado:2x', 'Natação: série e resistência (2x) · avançado', 'natacao', 'avancado', 8,
    'Dois treinos por semana para o nadador com pouco tempo: um de séries de 100 m e outro de resistência com técnica.', [
      dia('A · Séries', [['Natação: nado crawl (minutos)', 1, 10, 'continuo'], ['Natação: série de 100 metros (metros)', 8, 100, 'intervalado', 20], ['Natação: educativo de pegada (catch-up) (metros)', 4, 50, null, 20]]),
      dia('B · Resistência e técnica', [['Natação: nado contínuo (minutos)', 1, 35, 'continuo'], ['Natação: educativo com pull buoy (metros)', 4, 100, null, 20], ['Natação: tiros de 25 metros (metros)', 8, 25, 'intervalado', 20]]),
    ]),
  prog('x:natacao:intermediario:5x', 'Natação: cinco dias na piscina e na academia (5x) · intermediário', 'natacao', 'intermediario', 10,
    'Cinco dias por semana: técnica, séries, resistência, força para os ombros e um dia de nado solto.', [
      dia('A · Técnica', [['Natação: pernada de crawl com prancha (metros)', 4, 50, null, 20], ['Natação: educativo de pegada (catch-up) (metros)', 4, 50, null, 20], ['Natação: respiração bilateral (metros)', 4, 50, null, 20]]),
      dia('B · Séries', [['Natação: nado crawl (minutos)', 1, 10, 'continuo'], ['Natação: série de 100 metros (metros)', 6, 100, 'intervalado', 20], ['Natação: tiros de 25 metros (metros)', 6, 25, 'intervalado', 20]]),
      dia('C · Força de ombros e core', [['Puxada frontal', 3, 10, null, 75], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Pulldown com braços retos', 3, 12, null, 60], ['Posição hidrodinâmica no solo (segundos)', 3, 30, 'isometria', 30], ['Prancha abdominal (segundos)', 3, 35, 'isometria', 30]]),
      dia('D · Resistência', [['Natação: nado contínuo (minutos)', 1, 30, 'continuo'], ['Natação: nado costas (minutos)', 1, 10, 'continuo']]),
      dia('E · Nado solto', [['Natação: nado contínuo (minutos)', 1, 25, 'continuo'], ['Natação: educativo com pull buoy (metros)', 4, 100, null, 20]]),
    ]),
  prog('x:natacao:avancado:6x', 'Natação: seis dias de preparação (6x) · avançado', 'natacao', 'avancado', 12,
    'Seis dias por semana com séries, resistência, técnica e força fora da água, para provas e travessias.', [
      dia('A · Séries de velocidade', [['Natação: nado crawl (minutos)', 1, 10, 'continuo'], ['Natação: tiros de 25 metros (metros)', 10, 25, 'intervalado', 20], ['Natação: série de 100 metros (metros)', 6, 100, 'intervalado', 15]]),
      dia('B · Resistência', [['Natação: nado contínuo (minutos)', 1, 50, 'continuo'], ['Natação: respiração bilateral (metros)', 4, 100, null, 15]]),
      dia('C · Força de ombros e core', [['Puxada frontal', 4, 8, null, 90], ['Remada baixa na polia', 3, 10, null, 75], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Posição hidrodinâmica no solo (segundos)', 3, 40, 'isometria', 30], ['Prancha com alcance (segundos)', 3, 40, 'isometria', 30]]),
      dia('D · Técnica', [['Natação: educativo de pegada (catch-up) (metros)', 6, 50, null, 15], ['Natação: educativo com pull buoy (metros)', 4, 100, null, 15], ['Natação: respiração bilateral (metros)', 4, 100, null, 15]]),
      dia('E · Limiar', [['Natação: série de 100 metros (metros)', 10, 100, 'intervalado', 15], ['Natação: nado costas (minutos)', 1, 10, 'continuo']]),
      dia('F · Longo', [['Natação: nado contínuo (minutos)', 1, 60, 'continuo'], ['Natação: nado costas (minutos)', 1, 10, 'continuo']]),
    ]),
];

// ---------------- LUTAS ----------------
const LUTAS = [
  prog('x:lutas:iniciante:1x', 'Lutas: um treino por semana (1x) · iniciante', 'lutas', 'iniciante', 8,
    'Um treino semanal de rounds de sombra e saco, com força de core, para aprender a técnica sem se cansar demais.', [
      dia('Treino único · Rounds', [AQUEC, ['Rounds de sombra: shadow boxing (minutos)', 3, 3, 'intervalado', 60], ['Rounds de saco de pancada (minutos)', 3, 2, 'intervalado', 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 30]]),
    ]),
  prog('x:lutas:avancado:2x', 'Lutas: técnica e condicionamento (2x) · avançado', 'lutas', 'avancado', 8,
    'Dois treinos por semana para o lutador com pouco tempo além das aulas: rounds fortes e potência para os golpes.', [
      dia('A · Rounds e saco', [AQUEC, ['Rounds de saco de pancada (minutos)', 6, 3, 'intervalado', 60], ['Treino de manopla (minutos)', 3, 3, 'intervalado', 60], ['Pular corda em rounds (minutos)', 3, 3, 'intervalado', 45]]),
      dia('B · Potência e core', [['Arremesso lateral de medicine ball', 4, 8, 'explosivo', 60], ['Rotação com medicine ball na parede', 3, 10, null, 60], ['Barra fixa', 3, 6, null, 90], ['Prancha com alcance (segundos)', 3, 40, 'isometria', 30]]),
    ]),
  prog('x:lutas:intermediario:5x', 'Lutas: cinco dias de preparação (5x) · intermediário', 'lutas', 'intermediario', 10,
    'Cinco dias por semana: técnica de sombra, saco, condicionamento, força e potência, para quem treina luta com regularidade.', [
      dia('A · Sombra e técnica', [AQUEC, ['Rounds de sombra: shadow boxing (minutos)', 5, 3, 'intervalado', 60], ['Combinação jab-direto-gancho de sombra (minutos)', 3, 3, 'intervalado', 60]]),
      dia('B · Força', [['Agachamento goblet', 3, 10, null, 75], ['Flexão de braço', 3, 12, null, 60], ['Remada unilateral com halter', 3, 10, 'unilateral', 60], ['Prancha lateral (segundos)', 3, 35, 'isometria', 30]]),
      dia('C · Saco e manopla', [AQUEC, ['Rounds de saco de pancada (minutos)', 5, 3, 'intervalado', 60], ['Treino de manopla (minutos)', 3, 3, 'intervalado', 60]]),
      dia('D · Condicionamento', [['Pular corda em rounds (minutos)', 4, 3, 'intervalado', 45], ['Sprawl e tiro (minutos)', 4, 2, 'intervalado', 45], ['Russian twist', 3, 20, null, 30]]),
      dia('E · Potência', [['Arremesso lateral de medicine ball', 4, 8, 'explosivo', 60], ['Agachamento com salto', 3, 8, 'explosivo', 75], ['Rotação com medicine ball na parede', 3, 10, null, 60]]),
    ]),
  prog('x:lutas:avancado:6x', 'Lutas: seis dias de preparação para competir (6x) · avançado', 'lutas', 'avancado', 12,
    'Seis dias por semana com técnica, saco, condicionamento, força, potência e um dia de recuperação ativa.', [
      dia('A · Sombra e técnica', [AQUEC, ['Rounds de sombra: shadow boxing (minutos)', 6, 3, 'intervalado', 45]]),
      dia('B · Força', [['Agachamento com barra', 4, 6, null, 120], ['Supino reto com halteres', 4, 8, null, 90], ['Barra fixa', 4, 6, null, 90], ['Prancha com alcance (segundos)', 3, 40, 'isometria', 30]]),
      dia('C · Saco e manopla', [AQUEC, ['Rounds de saco de pancada (minutos)', 6, 3, 'intervalado', 45], ['Treino de manopla (minutos)', 4, 3, 'intervalado', 45]]),
      dia('D · Condicionamento', [['Pular corda em rounds (minutos)', 5, 3, 'intervalado', 30], ['Sprawl e tiro (minutos)', 5, 2, 'intervalado', 30], ['Rounds de saco de pancada (minutos)', 3, 3, 'intervalado', 45]]),
      dia('E · Potência', [['Arremesso lateral de medicine ball', 5, 6, 'explosivo', 60], ['Agachamento com salto', 4, 6, 'explosivo', 75], ['Flexão com palmas (clap push-up)', 3, 8, 'explosivo', 60]]),
      dia('F · Recuperação ativa', [['Trote regenerativo (minutos)', 1, 25, 'continuo'], ['Sequência de mobilidade de quadril (minutos)', 1, 8], ['Sequência de alongamento do corpo todo (minutos)', 1, 8]]),
    ]),
];

// ---------------- FUTEBOL ----------------
const FUTEBOL = [
  prog('x:futebol:iniciante:1x', 'Futebol: um treino de apoio por semana (1x) · iniciante', 'futebol', 'iniciante', 6,
    'Um treino semanal de força e corrida curta para quem joga bola nos fins de semana e quer se machucar menos.', [
      dia('Treino único · Força e agilidade', [AQUEC, ['Agachamento goblet', 3, 12, null, 60], ['Stiff com halteres', 3, 10, null, 75], ['Tiro de aceleração (metros)', 5, 15, 'tiro', 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 30]]),
    ]),
  prog('x:futebol:avancado:2x', 'Futebol: semana de jogos (2x) · avançado', 'futebol', 'avancado', 6,
    'Dois treinos curtos para semanas com jogo: potência de pernas e prevenção, sem acumular cansaço.', [
      dia('A · Potência', [AQUEC, ['Agachamento com barra', 3, 5, null, 120], ['Salto vertical com contramovimento', 4, 5, 'explosivo', 90], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Prancha com alcance (segundos)', 3, 35, 'isometria', 30]]),
      dia('B · Velocidade e agilidade', [AQUEC, ['Sprints repetidos de 30 m (metros)', 6, 30, 'tiro', 60], ['Shuttle run 5-10-5', 4, 3, null, 75], ['Circuito de cones em T (T-drill)', 3, 3, null, 75]]),
    ]),
  prog('x:futebol:intermediario:5x', 'Futebol: pré-temporada de cinco dias (5x) · intermediário', 'futebol', 'intermediario', 8,
    'Cinco dias por semana na pré-temporada: força, velocidade, resistência e prevenção, em equilíbrio para chegar bem ao campeonato.', [
      dia('A · Força de pernas', [['Agachamento com barra', 4, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 90], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('B · Velocidade', [AQUEC, ['Sprints repetidos de 30 m (metros)', 6, 30, 'tiro', 60], ['Tiro de aceleração (metros)', 4, 20, 'tiro', 60], ['Escada de agilidade (minutos)', 3, 1, null, 45]]),
      dia('C · Resistência', [AQUEC, ['Intervalos de 1 minuto forte e 1 leve (minutos)', 1, 20, 'intervalado'], ['Fartlek (minutos)', 1, 10, 'intervalado']]),
      dia('D · Superiores e core', [['Supino reto com halteres', 3, 8, null, 90], ['Remada unilateral com halter', 3, 10, 'unilateral', 60], ['Prancha com alcance (segundos)', 3, 35, 'isometria', 30], ['Dead bug', 3, 10, null, 45]]),
      dia('E · Prevenção e agilidade', [['Nórdica assistida com elástico', 3, 6, null, 75], ['Salto lateral (skater jump)', 3, 8, 'explosivo', 60], ['Circuito de cones em T (T-drill)', 3, 3, null, 75], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30]]),
    ]),
];

// ---------------- CALISTENIA ----------------
const CALISTENIA = [
  prog('x:calistenia:iniciante:1x', 'Calistenia: um treino por semana (1x) · iniciante', 'calistenia', 'iniciante', 8,
    'Um treino semanal de corpo inteiro com o peso do corpo: empurrar, puxar, agachar e core, com versões fáceis.', [
      dia('Treino único · Corpo todo', [AQUEC, ['Flexão inclinada (mãos elevadas)', 3, 10, null, 60], ['Remada invertida', 3, 8, null, 75], ['Agachamento livre', 3, 15, null, 60], ['Prancha abdominal (segundos)', 3, 25, 'isometria', 30]]),
    ]),
  prog('x:calistenia:intermediario:2x', 'Calistenia: corpo todo em dois dias (2x) · intermediário', 'calistenia', 'intermediario', 8,
    'Dois treinos por semana com barra, paralelas e agachamentos unilaterais, ótimos para quem tem pouco tempo.', [
      dia('A · Empurrar e pernas', [['Flexão de braço', 4, 12, null, 75], ['Mergulho nas paralelas', 3, 8, null, 90], ['Agachamento búlgaro', 3, 10, 'unilateral', 75], ['Prancha abdominal (segundos)', 3, 35, 'isometria', 30]]),
      dia('B · Puxar e core', [['Barra fixa', 4, 6, null, 90], ['Remada invertida com pés elevados', 3, 10, null, 75], ['Elevação de joelhos suspenso', 3, 10, null, 60], ['Hollow hold (segundos)', 3, 25, 'isometria', 30]]),
    ]),
  prog('x:calistenia:avancado:2x', 'Calistenia: força máxima em dois dias (2x) · avançado', 'calistenia', 'avancado', 8,
    'Dois treinos por semana com progressões difíceis: barra, paralelas, pistol e core avançado.', [
      dia('A · Empurrar e pernas', [['Flexão arqueiro (archer push-up)', 4, 6, null, 90], ['Mergulho nas paralelas', 4, 10, null, 90], ['Agachamento pistol assistido', 4, 5, 'unilateral', 90], ['L-sit nas paralelas (segundos)', 3, 15, 'isometria', 60]]),
      dia('B · Puxar e core', [['Barra fixa com peso', 4, 5, null, 120], ['Barra fixa em L (L-sit pull-up)', 3, 5, null, 90], ['Remada invertida com pés elevados', 3, 12, null, 75], ['Hollow hold (segundos)', 3, 40, 'isometria', 30]]),
    ]),
  prog('x:calistenia:intermediario:5x', 'Calistenia: cinco dias de força e habilidade (5x) · intermediário', 'calistenia', 'intermediario', 10,
    'Cinco dias por semana com um foco por dia: empurrar, puxar, pernas, core e corpo todo.', [
      dia('A · Empurrar', [['Flexão de braço', 4, 12, null, 75], ['Flexão diamante', 3, 8, null, 60], ['Mergulho nas paralelas', 3, 8, null, 90], ['Flexão pike (ombros)', 3, 8, null, 75]]),
      dia('B · Puxar', [['Barra fixa', 4, 6, null, 90], ['Barra fixa supinada (chin-up)', 3, 6, null, 90], ['Remada invertida com pés elevados', 3, 10, null, 75]]),
      dia('C · Pernas', [['Agachamento búlgaro', 4, 10, 'unilateral', 75], ['Agachamento pistol assistido', 3, 5, 'unilateral', 90], ['Afundo caminhando', 3, 14, null, 60], ['Ponte de glúteos unilateral', 3, 12, 'unilateral', 45]]),
      dia('D · Core e habilidade', [['Hollow hold (segundos)', 3, 25, 'isometria', 30], ['L-sit (segundos)', 3, 15, 'isometria', 45], ['Elevação de joelhos suspenso', 3, 12, null, 60], ['Prancha com elevação de perna (segundos)', 3, 30, 'isometria', 30]]),
      dia('E · Corpo todo', [['Flexão de braço', 3, 15, null, 60], ['Barra fixa', 3, 6, null, 90], ['Agachamento livre', 3, 20, null, 45], ['Prancha abdominal (segundos)', 3, 40, 'isometria', 30]]),
    ]),
  prog('x:calistenia:avancado:6x', 'Calistenia: seis dias de preparação (6x) · avançado', 'calistenia', 'avancado', 12,
    'Seis dias por semana, alternando empurrar, puxar e pernas com progressões difíceis e core avançado.', [
      dia('A · Empurrar 1', [['Flexão arqueiro (archer push-up)', 4, 6, null, 90], ['Mergulho nas paralelas', 4, 10, null, 90], ['Flexão de parada de mão na parede (handstand push-up)', 3, 5, null, 90]]),
      dia('B · Puxar 1', [['Barra fixa com peso', 4, 5, null, 120], ['Barra fixa em L (L-sit pull-up)', 3, 5, null, 90], ['Remada invertida com pés elevados', 3, 12, null, 75]]),
      dia('C · Pernas 1', [['Agachamento pistol assistido', 4, 5, 'unilateral', 90], ['Agachamento búlgaro', 4, 10, 'unilateral', 75], ['Nórdica (Nordic hamstring)', 3, 5, null, 90]]),
      dia('D · Empurrar 2', [['Flexão com pés elevados', 4, 15, null, 75], ['Flexão diamante', 3, 12, null, 60], ['Flexão pike (ombros)', 3, 10, null, 75]]),
      dia('E · Puxar 2', [['Barra fixa pegada aberta', 4, 6, null, 90], ['Barra fixa supinada (chin-up)', 3, 8, null, 90], ['Elevação de pernas na barra com joelhos estendidos', 3, 8, null, 60]]),
      dia('F · Core e pernas 2', [['L-sit nas paralelas (segundos)', 4, 15, 'isometria', 60], ['Hollow hold (segundos)', 3, 45, 'isometria', 30], ['Cossack squat', 3, 8, 'unilateral', 60], ['Ponte de glúteos unilateral', 3, 15, 'unilateral', 45]]),
    ]),
];

// ---------------- MUSCULAÇÃO E CORRIDA ----------------
const AMBOS = [
  prog('x:ambos:iniciante:2x', 'Musculação e corrida: um de cada (2x) · iniciante', 'ambos', 'iniciante', 8,
    'Um treino de musculação e um de corrida e caminhada por semana: o começo mais simples para quem quer as duas coisas.', [
      dia('A · Musculação', [['Agachamento goblet', 3, 12, null, 60], ['Supino na máquina', 3, 12, null, 60], ['Remada na máquina', 3, 12, null, 60], ['Prancha abdominal (segundos)', 2, 25, 'isometria', 30]]),
      dia('B · Corre e caminha', [AQUEC, ['Corrida e caminhada: 1 min corre, 2 min caminha (minutos)', 1, 25, 'intervalado'], ALONGA_PERNAS]),
    ]),
  prog('x:ambos:intermediario:2x', 'Musculação e corrida: corpo todo e rodagem (2x) · intermediário', 'ambos', 'intermediario', 8,
    'Dois treinos por semana: um de musculação de corpo inteiro e uma corrida com strides, para quem tem pouco tempo.', [
      dia('A · Musculação, corpo todo', [['Agachamento com barra', 3, 8, null, 90], ['Supino reto com halteres', 3, 8, null, 90], ['Remada curvada com barra', 3, 8, null, 90], ['Stiff com halteres', 3, 10, null, 75], ['Prancha lateral (segundos)', 2, 35, 'isometria', 30]]),
      dia('B · Corrida', [AQUEC, ['Corrida contínua moderada (minutos)', 1, 35, 'continuo'], ['Acelerações progressivas: strides (metros)', 4, 80, null, 45], ALONGA_PERNAS]),
    ]),
  prog('x:ambos:avancado:3x', 'Musculação e corrida: três dias integrados (3x) · avançado', 'ambos', 'avancado', 10,
    'Três treinos por semana: musculação de pernas e superiores, mais um treino de corrida de qualidade que respeita a recuperação.', [
      dia('A · Pernas e core', [['Agachamento com barra', 4, 5, null, 120], ['Levantamento terra romeno', 3, 8, null, 90], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('B · Superiores', [['Supino reto com barra', 4, 6, null, 120], ['Barra fixa', 4, 6, null, 90], ['Desenvolvimento com halteres', 3, 8, null, 75], ['Prancha com alcance (segundos)', 3, 35, 'isometria', 30]]),
      dia('C · Corrida de qualidade', [AQUEC, ['Corrida no limiar (tempo run, minutos)', 1, 25, 'continuo'], ['Acelerações progressivas: strides (metros)', 4, 80, null, 45], ALONGA_PERNAS]),
    ]),
];

function programasLacunasEsporte() {
  return [...CORRIDA, ...CICLISMO, ...NATACAO, ...LUTAS, ...FUTEBOL, ...CALISTENIA, ...AMBOS];
}

module.exports = { programasLacunasEsporte };
