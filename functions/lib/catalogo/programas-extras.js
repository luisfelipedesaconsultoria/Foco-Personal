// Programas prontos extras de futebol, corrida, calistenia, ciclismo, natação, lutas e musculação com corrida.
// Somam 2 por nível em cada modalidade (de 4 para 6 por nível) e 1 por nível em "Musculação e corrida" (de 2 para 3).
// Escritos à mão, no mesmo formato de programas-esporte.js e programas-modalidades.js.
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

const AQUEC_CORRIDA = ['Joelho alto (corrida estacionária)', 2, 30];
const AQUEC_OMBRO = ['Círculos de braço (arm circles)', 2, 15];

// ---------------- FUTEBOL ----------------
const FUTEBOL = [
  prog('f:futebol:iniciante:feminino', 'Futebol feminino: base e prevenção de lesão no joelho (3x) · iniciante', 'futebol', 'iniciante', 8,
    'Força de glúteos e posteriores, equilíbrio e aterrissagem controlada: o que mais protege o joelho de quem joga bola, inspirado em programas neuromusculares como o FIFA 11+.', [
      dia('A · Força e equilíbrio', [['Agachamento goblet', 3, 12, null, 60], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Nórdica assistida com elástico', 3, 5, null, 75], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30], ['Prancha Copenhagen (segundos)', 3, 15, 'isometria', 45]]),
      dia('B · Saltos e aterrissagem', [AQUEC_CORRIDA, ['Agachamento com salto e aterrissagem silenciosa', 3, 6, null, 60], ['Salto lateral (skater jump)', 3, 8, null, 60], ['Afundo reverso com halteres', 3, 10, 'unilateral', 60], ['Caminhada lateral com mini band', 3, 12, null, 45]]),
      dia('C · Fôlego e core', [['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Fartlek (minutos)', 1, 10, 'intervalado'], ['Dead bug', 3, 10, null, 45], ['Prancha lateral (segundos)', 2, 25, 'isometria', 30]]),
    ]),
  prog('f:futebol:iniciante:pelada', 'Futebol: pelada de fim de semana (2x) · iniciante', 'futebol', 'iniciante', 6,
    'Dois treinos curtos durante a semana para aguentar o jogo de sábado ou domingo sem dor e sem se machucar.', [
      dia('A · Pernas e core', [['Agachamento goblet', 3, 12, null, 60], ['Stiff com halteres', 3, 10, null, 75], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Panturrilha em pé', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Fôlego e agilidade', [AQUEC_CORRIDA, ['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Escada de agilidade (minutos)', 3, 1, null, 45], ['Tiro de aceleração (metros)', 5, 15, 'tiro', 60], ['Alongamento de adutores (borboleta)', 2, 30]]),
    ]),
  prog('f:futebol:intermediario:goleiro', 'Futebol: goleiro (3x) · intermediário', 'futebol', 'intermediario', 8,
    'Explosão lateral e vertical, ombros fortes e core estável para defender, sair do chão rápido e saltar mais.', [
      dia('A · Potência de pernas', [['Agachamento com barra', 4, 5, null, 120], ['Salto vertical com contramovimento', 4, 5, 'explosivo', 90], ['Salto lateral (skater jump)', 4, 6, 'explosivo', 75], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Panturrilha em pé na máquina', 3, 12, null, 45]]),
      dia('B · Ombros e superiores', [['Supino reto com halteres', 4, 8, null, 90], ['Remada unilateral com halter', 3, 10, 'unilateral', 75], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Pallof press', 3, 10, null, 45]]),
      dia('C · Reação e agilidade', [AQUEC_CORRIDA, ['Shuttle run 5-10-5', 5, 3, null, 75], ['Circuito de cones em T (T-drill)', 4, 3, null, 75], ['Arremesso lateral de medicine ball', 3, 8, 'explosivo', 60], ['Prancha com alcance (segundos)', 3, 25, 'isometria', 45]]),
    ]),
  prog('f:futebol:intermediario:prevencao-11', 'Futebol: prevenção de lesões no estilo FIFA 11+ (3x) · intermediário', 'futebol', 'intermediario', 8,
    'Treino neuromuscular de aquecimento e prevenção: core, posteriores, adutores, equilíbrio e saltos com aterrissagem controlada.', [
      dia('A · Core e posteriores', [['Prancha com alcance (segundos)', 3, 30, 'isometria', 45], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Levantamento terra romeno unilateral com kettlebell', 3, 8, 'unilateral', 75], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45]]),
      dia('B · Equilíbrio e saltos', [AQUEC_CORRIDA, ['Equilíbrio unipodal (segundos)', 3, 40, 'isometria', 30], ['Agachamento com salto e aterrissagem silenciosa', 3, 6, null, 60], ['Salto unilateral (single leg hop)', 3, 6, 'unilateral', 75], ['Afundo lateral', 3, 8, null, 60]]),
      dia('C · Força e fôlego', [['Agachamento frontal com barra', 3, 6, null, 105], ['Hip thrust com barra', 3, 8, null, 90], ['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Tiros de 200 m (metros)', 6, 200, 'intervalado', 75]]),
    ]),
  prog('f:futebol:avancado:pretemporada-forte', 'Futebol: pré-temporada intensiva com força máxima (5x) · avançado', 'futebol', 'avancado', 6,
    'Seis semanas para jogadores experientes: força máxima, potência, velocidade, condicionamento intermitente e prevenção.', [
      dia('A · Força máxima de pernas', [['Agachamento com barra', 5, 4, null, 150], ['Levantamento terra com trap bar', 4, 4, null, 150], ['Agachamento búlgaro', 3, 6, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 3, 6, null, 90], ['Panturrilha em pé na máquina', 3, 10, null, 45]]),
      dia('B · Velocidade', [AQUEC_CORRIDA, ['Skipping A: passada alta (metros)', 3, 20], ['Tiro de aceleração (metros)', 8, 20, 'tiro', 90], ['Tiro de velocidade máxima (metros)', 5, 40, 'tiro', 120], ['Empurrar trenó (metros)', 5, 20, 'explosivo', 90]]),
      dia('C · Força de superiores', [['Supino reto com barra', 4, 6, null, 120], ['Barra fixa com peso', 4, 5, null, 120], ['Desenvolvimento militar com barra', 3, 6, null, 105], ['Prancha RKC (segundos)', 3, 20, 'isometria', 45]]),
      dia('D · Potência', [['Power clean', 5, 3, 'explosivo', 120], ['Salto em profundidade (drop jump)', 4, 5, 'explosivo', 120], ['Salto horizontal (broad jump)', 4, 5, 'explosivo', 90], ['Arremesso de medicine ball acima da cabeça', 4, 6, 'explosivo', 75]]),
      dia('E · Condicionamento intermitente', [['Tiros de 400 m (metros)', 8, 400, 'intervalado', 75], ['Corrida em subida (segundos)', 8, 30, 'tiro', 90], ['Fartlek (minutos)', 1, 15, 'intervalado'], ['Alongamento de adutores (borboleta)', 2, 30]]),
    ]),
  prog('f:futebol:avancado:velocidade-repetida', 'Futebol: velocidade repetida e jogo intenso (4x) · avançado', 'futebol', 'avancado', 6,
    'Treinos para repetir sprints com pouco descanso, como no jogo: arrancadas, mudança de direção e recuperação rápida.', [
      dia('A · Arrancadas repetidas', [AQUEC_CORRIDA, ['Tiro de aceleração (metros)', 10, 20, 'tiro', 45], ['Shuttle run 5-10-5', 6, 3, null, 60], ['Corrida lateral: shuffle (metros)', 6, 15, null, 45]]),
      dia('B · Força e potência', [['Agachamento com barra', 4, 5, null, 120], ['Salto vertical com contramovimento', 4, 5, 'explosivo', 90], ['Hip thrust com barra', 3, 8, null, 90], ['Pallof press', 3, 10, null, 45]]),
      dia('C · Condicionamento específico', [['Tiros de 200 m (metros)', 10, 200, 'intervalado', 45], ['Assault bike (minutos)', 6, 1, 'intervalado', 45], ['Abdominal canivete (V-up)', 3, 12, null, 45]]),
      dia('D · Agilidade e prevenção', [['Circuito de cones em T (T-drill)', 5, 3, null, 75], ['Salto lateral (skater jump)', 4, 8, 'explosivo', 75], ['Nórdica (Nordic hamstring)', 3, 6, null, 90], ['Prancha Copenhagen (segundos)', 3, 25, 'isometria', 45]]),
    ]),
];

// ---------------- CORRIDA ----------------
const CORRIDA = [
  prog('c:corrida:iniciante:5k-do-zero', 'Corrida: 5 km do zero, caminhando e correndo (3x) · iniciante', 'corrida', 'iniciante', 10,
    'Para quem nunca correu: alternar caminhada e corrida, com cada semana um pouco mais de corrida, até completar 5 km.', [
      dia('Dia 1 · Caminha e corre', [['Caminhada ao ar livre (minutos)', 1, 5], ['Corrida ao ar livre: trote (minutos)', 6, 2, 'intervalado'], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Mais um pouco de corrida', [['Caminhada ao ar livre (minutos)', 1, 5], ['Corrida ao ar livre: trote (minutos)', 5, 4, 'intervalado'], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 3 · Corrida contínua curta', [['Caminhada ao ar livre (minutos)', 1, 5], ['Corrida ao ar livre: trote (minutos)', 1, 15, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('c:corrida:iniciante:esteira', 'Corrida na esteira para iniciantes (3x) · iniciante', 'corrida', 'iniciante', 8,
    'Treinos na esteira com controle de ritmo e inclinação leve, para evoluir sem depender do clima.', [
      dia('Dia 1 · Ritmo leve', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 1, 15, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Intervalos curtos', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 6, 2, 'intervalado'], ['Alongamento de posterior de coxa', 2, 30]]),
      dia('Dia 3 · Inclinação leve', [['Esteira: caminhada inclinada (minutos)', 1, 10, 'continuo'], ['Esteira: corrida leve (minutos)', 1, 15, 'continuo'], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),
  prog('c:corrida:intermediario:meia-base', 'Corrida: base para a meia maratona (4x) · intermediário', 'corrida', 'intermediario', 12,
    'Para quem corre 10 km e quer chegar aos 21 km: corrida longa que cresce aos poucos, limiar e um treino de força.', [
      dia('Dia 1 · Rodagem', [['Corrida contínua moderada (minutos)', 1, 40, 'continuo'], ['Acelerações progressivas: strides (metros)', 4, 80], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Limiar', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tempo run: corrida em ritmo moderado (minutos)', 1, 20, 'continuo'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 3 · Força', [['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Levantamento terra romeno', 3, 8, null, 90], ['Panturrilha unilateral com halter', 3, 12, 'unilateral', 45], ['Prancha lateral (segundos)', 3, 30, 'isometria', 30]]),
      dia('Dia 4 · Corrida longa', [['Corrida longa (minutos)', 1, 75, 'continuo'], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),
  prog('c:corrida:intermediario:economia', 'Corrida: força e economia de corrida (3x) · intermediário', 'corrida', 'intermediario', 10,
    'Força pesada e saltos curtos melhoram a eficiência da passada. Uma corrida de qualidade e dois treinos de força e pliometria.', [
      dia('Dia 1 · Força pesada', [['Agachamento com barra', 4, 5, null, 150], ['Levantamento terra com trap bar', 3, 5, null, 150], ['Hip thrust com barra', 3, 8, null, 90], ['Panturrilha em pé na máquina', 4, 8, null, 60]]),
      dia('Dia 2 · Corrida de qualidade', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tempo run: corrida em ritmo moderado (minutos)', 1, 20, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80]]),
      dia('Dia 3 · Pliometria e core', [['Pogo jump (saltitos curtos)', 4, 20, null, 60], ['Salto em caixa unilateral', 3, 5, 'explosivo', 90], ['Saltitos de corrida: bounding (metros)', 4, 20, null, 75], ['Prancha RKC (segundos)', 3, 20, 'isometria', 45]]),
    ]),
  prog('c:corrida:avancado:maratona', 'Corrida: maratona (5x) · avançado', 'corrida', 'avancado', 16,
    'Para quem já fez meia maratona: volume alto controlado, treino longo, limiar e ritmo de maratona, com força de manutenção.', [
      dia('Dia 1 · Rodagem leve', [['Corrida contínua moderada (minutos)', 1, 50, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80]]),
      dia('Dia 2 · Ritmo de maratona', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Corrida em ritmo de prova (minutos)', 2, 20, 'intervalado'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 3 · Força de manutenção', [['Agachamento com barra', 3, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 105], ['Panturrilha unilateral com halter', 3, 12, 'unilateral', 45], ['Prancha lateral (segundos)', 3, 40, 'isometria', 30]]),
      dia('Dia 4 · Limiar', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Corrida no limiar (tempo run, minutos)', 1, 30, 'continuo'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 5 · Longão', [['Corrida longa (minutos)', 1, 150, 'continuo'], ['Alongamento de quadríceps', 2, 40], ['Liberação com rolo de espuma', 1, 5]]),
    ]),
  prog('c:corrida:avancado:polarizado', 'Corrida: treino polarizado 80/20 (5x) · avançado', 'corrida', 'avancado', 12,
    'Cerca de 80% do volume em ritmo fácil e 20% em esforço forte, modelo de distribuição de intensidade usado por corredores de resistência.', [
      dia('Dia 1 · Fácil', [['Trote regenerativo (minutos)', 1, 45, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80]]),
      dia('Dia 2 · Intervalos fortes', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Tiros de 1 km (metros)', 5, 1000, 'intervalado', 120], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 3 · Fácil e força', [['Trote regenerativo (minutos)', 1, 40, 'continuo'], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Hollow hold (segundos)', 3, 30, 'isometria', 45]]),
      dia('Dia 4 · Subidas fortes', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Subidas repetidas (minutos)', 6, 2, 'intervalado'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 5 · Longão fácil', [['Corrida longa (minutos)', 1, 90, 'continuo'], ['Alongamento de posterior de coxa', 2, 40]]),
    ]),
];

// ---------------- CALISTENIA ----------------
const CALISTENIA = [
  prog('m:calistenia:iniciante:flexoes', 'Calistenia: chegar às 20 flexões (3x) · iniciante', 'calistenia', 'iniciante', 8,
    'Progressão de flexões, de inclinada até a completa, com força de ombros e core para sustentar o movimento.', [
      dia('A · Flexão e ombros', [AQUEC_OMBRO, ['Flexão inclinada (mãos elevadas)', 4, 10, null, 60], ['Flexão de joelhos', 3, 8, null, 60], ['Flexão escapular (scapular push-up)', 3, 10, null, 45], ['Prancha abdominal (segundos)', 3, 25, 'isometria', 45]]),
      dia('B · Pernas e puxada', [['Agachamento livre', 3, 15, null, 60], ['Remada invertida', 3, 8, null, 75], ['Ponte de glúteos', 3, 15, null, 45], ['Dead bug', 3, 10, null, 45]]),
      dia('C · Flexão com pausa', [['Flexão inclinada (mãos elevadas)', 3, 12, null, 60], ['Flexão de braço', 3, 5, null, 90], ['Mergulho no banco', 3, 8, null, 60], ['Superman (extensão lombar no solo)', 3, 12, null, 45]]),
    ]),
  prog('m:calistenia:iniciante:pernas', 'Calistenia: pernas e glúteos sem equipamento (3x) · iniciante', 'calistenia', 'iniciante', 6,
    'Agachamentos, afundos e pontes com o peso do corpo, para fortalecer as pernas em casa, no parque ou na academia.', [
      dia('A · Agachar', [['Agachamento livre', 4, 15, null, 60], ['Agachamento isométrico na parede', 3, 30, 'isometria', 45], ['Ponte de glúteos', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 25, 'isometria', 45]]),
      dia('B · Unilateral', [['Afundo caminhando', 3, 10, null, 60], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('C · Circuito de pernas', [['Agachamento livre', 3, 15, 'circuito', 30], ['Afundo lateral', 3, 10, 'circuito', 30], ['Polichinelo', 3, 30, 'circuito', 30], ['Ponte de glúteos', 3, 15, 'circuito', 30]]),
    ]),
  prog('m:calistenia:intermediario:dez-barras', 'Calistenia: chegar às 10 barras fixas (4x) · intermediário', 'calistenia', 'intermediario', 8,
    'Volume progressivo de barra fixa, com pegadas variadas, pausas no topo e trabalho de bíceps, dorsais e core.', [
      dia('A · Barra pesada', [['Barra fixa', 5, 5, null, 120], ['Barra fixa com pausa no topo', 3, 3, null, 120], ['Remada invertida com pés elevados', 3, 10, null, 75], ['Pendurado na barra (segundos)', 3, 30, 'isometria', 60]]),
      dia('B · Empurrar', [['Flexão com pés elevados', 4, 12, null, 60], ['Mergulho nas paralelas', 3, 8, null, 75], ['Flexão diamante', 3, 10, null, 60], ['Prancha com elevação de perna (segundos)', 3, 25, 'isometria', 45]]),
      dia('C · Barra volume', [['Barra fixa pegada neutra', 4, 6, null, 90], ['Barra fixa supinada (chin-up)', 4, 6, null, 90], ['Barra fixa negativa', 3, 3, null, 90], ['Elevação de joelhos suspenso', 3, 10, null, 60]]),
      dia('D · Pernas e core', [['Agachamento pistol assistido', 3, 6, 'unilateral', 75], ['Afundo reverso com halteres', 3, 10, 'unilateral', 60], ['Ponte de glúteos unilateral', 3, 12, 'unilateral', 45], ['Hollow hold (segundos)', 3, 25, 'isometria', 45]]),
    ]),
  prog('m:calistenia:intermediario:pistol', 'Calistenia: pistol squat e pernas unilaterais (3x) · intermediário', 'calistenia', 'intermediario', 8,
    'Do agachamento búlgaro ao pistol squat, com força de glúteos, mobilidade de tornozelo e equilíbrio.', [
      dia('A · Base unilateral', [['Mobilidade de tornozelo', 2, 10], ['Agachamento búlgaro', 4, 8, 'unilateral', 75], ['Agachamento pistol assistido', 4, 5, 'unilateral', 90], ['Equilíbrio unipodal (segundos)', 3, 40, 'isometria', 30]]),
      dia('B · Posteriores e glúteos', [['Stiff unilateral com halter', 3, 8, 'unilateral', 75], ['Ponte de glúteos unilateral', 3, 12, 'unilateral', 45], ['Afundo lateral', 3, 8, null, 60], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('C · Pistol e core', [['Agachamento pistola (pistol squat)', 4, 3, 'unilateral', 90], ['Cossack squat', 3, 8, null, 60], ['Elevação de pernas deitado', 3, 12, null, 45], ['Prancha lateral (segundos)', 3, 30, 'isometria', 30]]),
    ]),
  prog('m:calistenia:avancado:planche', 'Calistenia: caminho até a planche (4x) · avançado', 'calistenia', 'avancado', 12,
    'Progressão com pseudo planche, flexões inclinadas à frente e muito trabalho de ombros, punhos e core.', [
      dia('A · Pseudo planche', [AQUEC_OMBRO, ['Mobilidade de punho e antebraço', 2, 10], ['Flexão em pseudo planche', 5, 6, null, 120], ['Prancha de urso (bear hold) (segundos)', 3, 20, 'isometria', 60], ['L-sit nas paralelas (segundos)', 4, 15, 'isometria', 60]]),
      dia('B · Puxar', [['Barra fixa com pausa no topo', 4, 5, null, 120], ['Front lever com joelhos dobrados (segundos)', 4, 10, 'isometria', 90], ['Barra fixa em L (L-sit pull-up)', 3, 5, null, 120], ['Remada invertida com pés elevados', 3, 10, null, 75]]),
      dia('C · Empurrar', [['Mergulho nas paralelas com pausa', 4, 8, null, 90], ['Flexão arqueiro (archer push-up)', 4, 6, null, 90], ['Flexão de parada de mão na parede (handstand push-up)', 4, 5, null, 120]]),
      dia('D · Pernas e core', [['Agachamento pistola (pistol squat)', 4, 5, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Dragon flag', 3, 5, null, 90], ['Elevação de pernas na barra (toes to bar)', 3, 8, null, 75]]),
    ]),
  prog('m:calistenia:avancado:parada-de-mao', 'Calistenia: parada de mão (4x) · avançado', 'calistenia', 'avancado', 10,
    'Do wall walk à parada de mão livre, com mobilidade de ombros, força de empurrar sobre a cabeça e controle do core.', [
      dia('A · Parede', [['Sequência de mobilidade de ombros e coluna (minutos)', 1, 5], ['Subida de parede em prancha (wall walk)', 4, 4, null, 90], ['Parada de mão na parede (segundos)', 5, 30, 'isometria', 90], ['Hollow hold (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Força de ombros', [['Flexão pike (ombros)', 4, 10, null, 75], ['Flexão de parada de mão na parede (handstand push-up)', 4, 5, null, 120], ['Flexão hindu', 3, 8, null, 75], ['Remada invertida', 3, 10, null, 75]]),
      dia('C · Equilíbrio', [['Parada de mão na parede (segundos)', 6, 20, 'isometria', 75], ['Prancha com alcance (segundos)', 3, 30, 'isometria', 45], ['Bandeira humana: progressão com joelhos (segundos)', 3, 10, 'isometria', 75], ['L-sit nas paralelas (segundos)', 3, 15, 'isometria', 60]]),
      dia('D · Pernas e puxada', [['Agachamento pistola (pistol squat)', 3, 5, 'unilateral', 90], ['Barra fixa pegada aberta', 4, 6, null, 90], ['Elevação de pernas na barra (toes to bar)', 3, 8, null, 75], ['Ponte de coluna (ponte alta)', 3, 10, null, 45]]),
    ]),
];

// ---------------- CICLISMO ----------------
const CICLISMO = [
  prog('m:ciclismo:iniciante:urbano', 'Ciclismo: pedal urbano e deslocamento (3x) · iniciante', 'ciclismo', 'iniciante', 6,
    'Para quem usa a bicicleta no dia a dia ou por lazer: pedais constantes, força básica de pernas e mobilidade de quadril.', [
      dia('A · Pedal leve', [['Ciclismo ao ar livre (minutos)', 1, 30, 'continuo'], ['Alongamento de quadríceps', 2, 30], ['Alongamento de posterior de coxa', 2, 30]]),
      dia('B · Força e mobilidade', [['Agachamento goblet', 3, 12, null, 60], ['Ponte de glúteos', 3, 15, null, 45], ['Mobilidade de quadril (90/90)', 2, 10], ['Prancha abdominal (segundos)', 3, 25, 'isometria', 45]]),
      dia('C · Pedal moderado', [['Pedal de base em zona 2 (minutos)', 1, 40, 'continuo'], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),
  prog('m:ciclismo:iniciante:emagrecer', 'Ciclismo: pedalar para emagrecer (4x) · iniciante', 'ciclismo', 'iniciante', 8,
    'Pedais regulares em zona 2 com poucos intervalos e dois dias de força para manter a massa magra.', [
      dia('A · Pedal base', [['Bicicleta ergométrica (minutos)', 1, 35, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
      dia('B · Força de corpo todo', [['Agachamento goblet', 3, 12, null, 60], ['Remada baixa na polia', 3, 12, null, 60], ['Supino reto com halteres', 3, 10, null, 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Pedal com intervalos leves', [['Pedal de recuperação (minutos)', 1, 5, 'continuo'], ['Rolo de treino em intervalos (minutos)', 1, 20, 'intervalado'], ['Pedal de base em zona 2 (minutos)', 1, 5, 'continuo']]),
      dia('D · Força e core', [['Leg press 45°', 3, 12, null, 75], ['Elevação pélvica', 3, 12, null, 60], ['Dead bug', 3, 10, null, 45], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),
  prog('m:ciclismo:intermediario:mtb', 'Ciclismo: mountain bike (4x) · intermediário', 'ciclismo', 'intermediario', 8,
    'Força de pernas e tronco para subidas curtas e fortes, equilíbrio e fôlego para trilhas, com intervalos específicos.', [
      dia('A · Subidas em esforço', [['Pedal de recuperação (minutos)', 1, 10, 'continuo'], ['Pedal em subida com cadência baixa (minutos)', 5, 4, 'intervalado'], ['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo']]),
      dia('B · Força de pernas', [['Agachamento com barra', 3, 8, null, 90], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Levantamento terra romeno', 3, 8, null, 90], ['Panturrilha em pé na máquina', 3, 12, null, 45]]),
      dia('C · Tronco e equilíbrio', [['Remada unilateral com halter', 3, 10, 'unilateral', 60], ['Flexão de braço', 3, 12, null, 60], ['Prancha com alcance (segundos)', 3, 30, 'isometria', 45], ['Equilíbrio unipodal (segundos)', 3, 40, 'isometria', 30]]),
      dia('D · Pedal longo na trilha', [['Ciclismo ao ar livre (minutos)', 1, 75, 'continuo'], ['Alongamento de quadríceps', 2, 30], ['Mobilidade de coluna torácica no rolo', 2, 10]]),
    ]),
  prog('m:ciclismo:intermediario:limiar-potencia', 'Ciclismo: elevar o limiar de potência (4x) · intermediário', 'ciclismo', 'intermediario', 8,
    'Blocos de esforço próximo ao limiar, com recuperação ativa, para aguentar mais tempo em ritmo forte.', [
      dia('A · Limiar em blocos', [['Pedal de recuperação (minutos)', 1, 10, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 3, 10, 'intervalado'], ['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo']]),
      dia('B · Força', [['Agachamento com barra', 4, 6, null, 120], ['Hip thrust com barra', 3, 8, null, 90], ['Stiff com halteres', 3, 10, null, 75], ['Hollow hold (segundos)', 3, 25, 'isometria', 45]]),
      dia('C · Cadência alta', [['Pedal de recuperação (minutos)', 1, 10, 'continuo'], ['Pedal com cadência alta (minutos)', 4, 5, 'intervalado'], ['Pedalada com uma perna (minutos)', 2, 2, null]]),
      dia('D · Base longa', [['Pedal longo de resistência (minutos)', 1, 90, 'continuo'], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),
  prog('m:ciclismo:avancado:sweet-spot', 'Ciclismo: sweet spot e blocos longos (5x) · avançado', 'ciclismo', 'avancado', 10,
    'Blocos longos um pouco abaixo do limiar (sweet spot), base longa e força de manutenção para ciclistas de prova.', [
      dia('A · Sweet spot', [['Pedal de recuperação (minutos)', 1, 15, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 3, 15, 'intervalado'], ['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo']]),
      dia('B · Recuperação', [['Pedal de recuperação (minutos)', 1, 45, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
      dia('C · Força', [['Agachamento com barra', 4, 5, null, 120], ['Levantamento terra com trap bar', 3, 5, null, 150], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Prancha RKC (segundos)', 3, 20, 'isometria', 45]]),
      dia('D · Intervalos fortes', [['Pedal de recuperação (minutos)', 1, 15, 'continuo'], ['Intervalos no limiar no pedal (minutos)', 5, 5, 'intervalado'], ['Tiros curtos de pedal (sprints) (minutos)', 6, 1, 'tiro'], ['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo']]),
      dia('E · Longão', [['Pedal longo de resistência (minutos)', 1, 150, 'continuo'], ['Alongamento de flexores do quadril (couch stretch)', 2, 40]]),
    ]),
  prog('m:ciclismo:avancado:criterium', 'Ciclismo: critério, arrancadas e sprint (4x) · avançado', 'ciclismo', 'avancado', 8,
    'Para provas de pelotão: arrancadas repetidas, força máxima e potência de pernas, com recuperação ativa.', [
      dia('A · Arrancadas', [['Pedal de recuperação (minutos)', 1, 15, 'continuo'], ['Tiros curtos de pedal (sprints) (minutos)', 10, 1, 'tiro', 120], ['Pedal em subida com cadência baixa (minutos)', 4, 3, 'intervalado'], ['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo']]),
      dia('B · Força máxima', [['Agachamento com barra', 5, 4, null, 150], ['Levantamento terra com trap bar', 4, 4, null, 150], ['Hip thrust com barra', 3, 6, null, 105], ['Panturrilha em pé na máquina', 3, 10, null, 45]]),
      dia('C · Potência', [['Salto no caixote (box jump)', 4, 5, 'explosivo', 90], ['Kettlebell swing', 4, 10, 'explosivo', 75], ['Power clean', 4, 3, 'explosivo', 120], ['Pallof press', 3, 10, null, 45]]),
      dia('D · Pedal de pelotão', [['Pedal de recuperação (minutos)', 1, 15, 'continuo'], ['Rolo de treino em intervalos (minutos)', 1, 40, 'intervalado'], ['Pedal de base em zona 2 (minutos)', 1, 10, 'continuo']]),
    ]),
];

// ---------------- NATAÇÃO ----------------
const NATACAO = [
  prog('m:natacao:iniciante:triathlon', 'Natação: preparação para triathlon (3x) · iniciante', 'natacao', 'iniciante', 10,
    'Para quem vai nadar em prova de triathlon: nado contínuo, respiração bilateral e tiros curtos, com força de ombros fora d’água.', [
      dia('A · Técnica e respiração', [['Natação: educativo de pegada (catch-up) (metros)', 4, 25, null, 30], ['Natação: respiração bilateral (metros)', 4, 25, null, 30], ['Natação: nado contínuo (minutos)', 1, 10, 'continuo']]),
      dia('B · Séries', [['Natação: série de 100 metros (metros)', 6, 100, null, 45], ['Natação: tiros de 25 metros (metros)', 6, 25, null, 30], ['Natação: nado contínuo (minutos)', 1, 5, 'continuo']]),
      dia('C · Fora d’água', [['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Puxada com elástico simulando a braçada', 3, 12, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
    ]),
  prog('m:natacao:iniciante:aquatico-leve', 'Natação: hidroginástica e condicionamento leve (3x) · iniciante', 'natacao', 'iniciante', 8,
    'Exercício aeróbico de baixo impacto, bom para articulações sensíveis e para ganhar confiança na água.', [
      dia('A · Hidroginástica', [['Hidroginástica (minutos)', 1, 30, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
      dia('B · Corrida na água', [['Corrida na água ou piscina (minutos)', 1, 20, 'continuo'], ['Natação: pernada de crawl com prancha (metros)', 4, 25, null, 30]]),
      dia('C · Nado leve', [['Natação: nado costas (minutos)', 1, 10, 'continuo'], ['Natação: nado peito (minutos)', 1, 10, 'continuo'], ['Alongamento de peito do pé e tornozelo (segundos)', 2, 30]]),
    ]),
  prog('m:natacao:intermediario:quatro-nados', 'Natação: os quatro nados (4x) · intermediário', 'natacao', 'intermediario', 8,
    'Crawl, costas, peito e borboleta em séries curtas e técnicas, com trabalho de força e mobilidade de ombro.', [
      dia('A · Crawl e costas', [['Natação: série de 100 metros (metros)', 4, 100, null, 45], ['Natação: nado costas (minutos)', 1, 8, 'continuo'], ['Natação: respiração bilateral (metros)', 4, 25, null, 30]]),
      dia('B · Peito', [['Natação: nado peito (minutos)', 1, 10, 'continuo'], ['Natação: tiros de 25 metros (metros)', 8, 25, null, 30], ['Natação: pernada de crawl com prancha (metros)', 4, 25, null, 30]]),
      dia('C · Borboleta', [['Natação: nado borboleta (minutos)', 4, 2, null, 45], ['Natação: educativo com pull buoy (metros)', 4, 25, null, 30], ['Posição hidrodinâmica no solo (segundos)', 3, 25, 'isometria', 30]]),
      dia('D · Força fora d’água', [['Elevação em Y, T e W no banco', 3, 10, null, 45], ['Puxada com elástico simulando a braçada', 3, 12, null, 45], ['Tesoura (flutter kick) (segundos)', 3, 30, null, 45], ['Prancha abdominal (segundos)', 3, 35, 'isometria', 45]]),
    ]),
  prog('m:natacao:intermediario:triathlon-olimpico', 'Natação: triathlon olímpico, 1500 m (4x) · intermediário', 'natacao', 'intermediario', 12,
    'Resistência para nadar 1500 m em águas abertas: séries contínuas, ritmo constante e força de tronco.', [
      dia('A · Séries de ritmo', [['Natação: série de 100 metros (metros)', 8, 100, null, 30], ['Natação: nado contínuo (minutos)', 1, 10, 'continuo']]),
      dia('B · Nado longo', [['Natação: nado contínuo (minutos)', 1, 35, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 30]]),
      dia('C · Força de apoio', [['Remada com elástico', 3, 12, null, 45], ['Rotação externa de ombro com elástico', 3, 15, null, 45], ['Agachamento goblet', 3, 12, null, 60], ['Hollow hold (segundos)', 3, 25, 'isometria', 45]]),
      dia('D · Respiração e técnica', [['Natação: respiração bilateral (metros)', 6, 50, null, 30], ['Natação: educativo de pegada (catch-up) (metros)', 4, 25, null, 30], ['Natação: nado contínuo (minutos)', 1, 15, 'continuo']]),
    ]),
  prog('m:natacao:avancado:limiar', 'Natação: limiar e séries longas (5x) · avançado', 'natacao', 'avancado', 10,
    'Séries de 200 a 400 metros próximas ao ritmo de prova, com pouco descanso e força de apoio fora d’água.', [
      dia('A · Séries no limiar', [['Natação: série de 100 metros (metros)', 12, 100, null, 20], ['Natação: nado contínuo (minutos)', 1, 10, 'continuo']]),
      dia('B · Força', [['Barra fixa', 4, 6, null, 90], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Remada unilateral com halter', 3, 10, 'unilateral', 60], ['Rotação externa de ombro com elástico', 3, 15, null, 45]]),
      dia('C · Longo', [['Natação: nado contínuo (minutos)', 1, 50, 'continuo'], ['Alongamento de ombro por cima da cabeça (segundos)', 2, 40]]),
      dia('D · Velocidade e técnica', [['Natação: tiros de 25 metros (metros)', 12, 25, null, 20], ['Natação: educativo com pull buoy (metros)', 6, 25, null, 30], ['Posição hidrodinâmica no solo (segundos)', 3, 30, 'isometria', 30]]),
      dia('E · Core e pernas', [['Agachamento com barra', 4, 6, null, 120], ['Tesoura cruzada (scissor kicks) (segundos)', 3, 30, null, 45], ['Pallof press', 3, 10, null, 45], ['Prancha RKC (segundos)', 3, 20, 'isometria', 45]]),
    ]),
  prog('m:natacao:avancado:sprint', 'Natação: sprint de 50 m e velocidade (4x) · avançado', 'natacao', 'avancado', 8,
    'Treinos de explosão na água e na academia para melhorar largada, virada e velocidade máxima.', [
      dia('A · Tiros máximos', [['Natação: tiros de 25 metros (metros)', 12, 25, null, 45], ['Natação: série de 100 metros (metros)', 4, 100, null, 60]]),
      dia('B · Potência fora d’água', [['Power clean', 4, 3, 'explosivo', 120], ['Salto vertical com contramovimento', 4, 5, 'explosivo', 90], ['Arremesso de medicine ball acima da cabeça', 4, 6, 'explosivo', 75], ['Prancha com alcance (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Técnica e pernada', [['Natação: pernada de crawl com prancha (metros)', 8, 25, null, 30], ['Natação: educativo de pegada (catch-up) (metros)', 4, 25, null, 30], ['Natação: nado borboleta (minutos)', 3, 2, null, 45]]),
      dia('D · Força de tronco', [['Agachamento com barra', 4, 5, null, 120], ['Barra fixa', 4, 6, null, 90], ['Supino reto com barra', 3, 8, null, 90], ['Hollow hold (segundos)', 3, 30, 'isometria', 45]]),
    ]),
];

// ---------------- LUTAS ----------------
const LUTAS = [
  prog('m:lutas:iniciante:mma-introducao', 'Lutas: introdução ao MMA (3x) · iniciante', 'lutas', 'iniciante', 8,
    'Fôlego, mobilidade de quadril e força geral para as primeiras aulas de MMA: socos, chutes e solo.', [
      dia('A · Fôlego e golpes', [['Corda de pular (minutos)', 3, 3, 'intervalado', 60], ['Boxe de sombra (minutos)', 3, 3, 'intervalado', 60], ['Sprawl', 3, 8, null, 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Força geral', [['Agachamento goblet', 3, 12, null, 60], ['Flexão de braço', 3, 10, null, 60], ['Remada unilateral com halter', 3, 10, null, 60], ['Ponte de glúteos', 3, 15, null, 45]]),
      dia('C · Solo e mobilidade', [['Fuga de quadril (metros)', 3, 10, null, 45], ['Levantada técnica (technical stand-up)', 3, 6, null, 45], ['Mobilidade de quadril (90/90)', 2, 10], ['Alongamento de adutores (borboleta)', 2, 30]]),
    ]),
  prog('m:lutas:iniciante:emagrecer-boxe', 'Lutas: emagrecer com boxe e condicionamento (4x) · iniciante', 'lutas', 'iniciante', 8,
    'Rounds de boxe de sombra e saco, circuitos curtos e força para gastar energia e ganhar condicionamento.', [
      dia('A · Rounds', [['Boxe de sombra (minutos)', 4, 3, 'intervalado', 60], ['Saco de pancada (minutos)', 3, 3, 'intervalado', 60], ['Abdominal bicicleta', 3, 20, null, 45]]),
      dia('B · Força', [['Agachamento goblet', 3, 12, null, 60], ['Flexão de braço', 3, 10, null, 60], ['Remada baixa na polia', 3, 12, null, 60], ['Prancha lateral (segundos)', 2, 25, 'isometria', 30]]),
      dia('C · Circuito', [['Polichinelo', 3, 30, 'circuito', 30], ['Burpee', 3, 8, 'circuito', 30], ['Mountain climber', 3, 20, 'circuito', 30], ['Corda de pular (minutos)', 3, 2, 'circuito', 30]]),
      dia('D · Rounds e core', [['Combinação jab-direto-gancho de sombra (minutos)', 4, 3, 'intervalado', 60], ['Dead bug', 3, 10, null, 45], ['Rotação com medicine ball na parede', 3, 10, null, 45], ['Alongamento de ombro (braço cruzado)', 2, 30]]),
    ]),
  prog('m:lutas:intermediario:judo-grappling', 'Lutas: judô e grappling (3x) · intermediário', 'lutas', 'intermediario', 8,
    'Pegada forte, quadril explosivo e core resistente para quedas, projeções e trabalho de solo.', [
      dia('A · Pegada e puxada', [['Barra fixa', 4, 6, null, 90], ['Pegada com toalha na barra (segundos)', 3, 25, 'isometria', 60], ['Remada com barra pegada supinada', 3, 8, null, 90], ['Rosca martelo', 3, 10, null, 60]]),
      dia('B · Quadril e potência', [['Levantamento terra com trap bar', 4, 5, null, 120], ['Kettlebell swing', 4, 12, 'explosivo', 75], ['Arremesso de medicine ball no chão (slam ball)', 4, 8, 'explosivo', 60], ['Ponte e rolamento (bridge and roll)', 3, 8, null, 45]]),
      dia('C · Core e solo', [['Pallof press', 3, 10, null, 45], ['Prancha lateral com rotação', 3, 10, null, 45], ['Fuga de quadril (metros)', 3, 12, null, 45], ['Caminhada do urso (bear crawl, metros)', 3, 15, null, 45]]),
    ]),
  prog('m:lutas:intermediario:kickboxing-forca', 'Lutas: kickboxing e muay thai com força (4x) · intermediário', 'lutas', 'intermediario', 8,
    'Força de pernas e core, rounds intensos no saco e mobilidade de quadril para chutes mais altos e fortes.', [
      dia('A · Rounds no saco', [['Rounds no saco de pancada (minutos)', 5, 3, 'intervalado', 60], ['Chute baixo no saco (minutos)', 3, 3, null, 60], ['Joelhadas no saco (minutos)', 3, 2, null, 60]]),
      dia('B · Força de pernas', [['Agachamento com barra', 4, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 90], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Panturrilha em pé na máquina', 3, 12, null, 45]]),
      dia('C · Potência e core', [['Salto lateral (skater jump)', 4, 8, 'explosivo', 75], ['Arremesso lateral de medicine ball', 4, 8, 'explosivo', 60], ['Russian twist', 3, 20, null, 45], ['Prancha com toque no ombro', 3, 20, null, 45]]),
      dia('D · Flexibilidade', [['Alongamento de adutores (borboleta)', 2, 40], ['Alongamento de flexores do quadril (couch stretch)', 2, 40], ['Mobilidade de quadril em rotação (hip airplane)', 2, 8], ['Alongamento de posterior de coxa', 2, 40]]),
    ]),
  prog('m:lutas:avancado:semana-de-luta', 'Lutas: semana de luta e redução de volume (3x) · avançado', 'lutas', 'avancado', 2,
    'Duas semanas finais antes da competição: menos volume, intensidade mantida e muita recuperação para chegar fresco.', [
      dia('A · Potência curta', [['Power clean', 3, 3, 'explosivo', 120], ['Salto vertical com contramovimento', 3, 4, 'explosivo', 90], ['Arremesso de medicine ball no chão (slam ball)', 3, 6, 'explosivo', 60]]),
      dia('B · Rounds específicos', [['Rounds no saco de pancada (minutos)', 3, 3, 'intervalado', 90], ['Treino de manopla (minutos)', 3, 3, 'intervalado', 90], ['Sprawl e tiro (minutos)', 3, 1, 'intervalado', 90]]),
      dia('C · Mobilidade', [['Sequência de mobilidade de quadril (minutos)', 1, 8], ['Sequência de alongamento do corpo todo (minutos)', 1, 8], ['Mobilidade de ombro com bastão', 2, 10]]),
    ]),
  prog('m:lutas:avancado:forca-grappling', 'Lutas: força para grappling e solo (4x) · avançado', 'lutas', 'avancado', 8,
    'Levantamentos pesados, pegada e core de rotação para quem treina jiu-jitsu, judô ou luta livre em nível alto.', [
      dia('A · Pesados de base', [['Agachamento com barra', 5, 4, null, 150], ['Levantamento terra', 4, 4, null, 150], ['Supino reto com barra', 4, 6, null, 120], ['Barra fixa com peso', 4, 5, null, 120]]),
      dia('B · Pegada e puxada', [['Barra fixa pegada neutra', 4, 6, null, 90], ['Pendurado na barra (segundos)', 3, 40, 'isometria', 60], ['Remada Pendlay', 4, 6, null, 90], ['Caminhada do fazendeiro (metros)', 4, 40, null, 60]]),
      dia('C · Explosão', [['Clean pendurado (hang clean)', 5, 3, 'explosivo', 120], ['Kettlebell snatch', 4, 6, 'explosivo', 90], ['Slam ball com rotação', 4, 8, 'explosivo', 60], ['Salto horizontal (broad jump)', 4, 5, 'explosivo', 90]]),
      dia('D · Core de rotação', [['Lenhador na polia (wood chop)', 3, 12, null, 45], ['Prancha RKC (segundos)', 3, 20, 'isometria', 45], ['Dragon flag', 3, 5, null, 90], ['Ponte e rolamento (bridge and roll)', 3, 8, null, 45]]),
    ]),
];

// ---------------- MUSCULAÇÃO E CORRIDA ----------------
const AMBOS = [
  prog('m:ambos:iniciante:foco-corrida', 'Musculação e corrida: foco em corrida (3x) · iniciante', 'ambos', 'iniciante', 8,
    'Duas corridas e um treino de força: a base de quem quer correr melhor e se machucar menos.', [
      dia('A · Corrida leve', [['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
      dia('B · Força para corredores', [['Agachamento goblet', 3, 12, null, 60], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('C · Corrida com estímulos', [['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Acelerações progressivas: strides (metros)', 4, 60], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('m:ambos:intermediario:3x', 'Musculação e corrida (3x) · intermediário', 'ambos', 'intermediario', 8,
    'Um treino de força de corpo inteiro, uma corrida de qualidade e uma corrida longa por semana.', [
      dia('A · Força, corpo todo', [['Agachamento com barra', 3, 8, null, 90], ['Supino reto com barra', 3, 8, null, 90], ['Remada curvada com barra', 3, 8, null, 90], ['Prancha lateral (segundos)', 3, 30, 'isometria', 30]]),
      dia('B · Corrida de qualidade', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 400 m (metros)', 6, 400, 'intervalado', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Corrida longa', [['Corrida longa (minutos)', 1, 50, 'continuo'], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),
  prog('m:ambos:avancado:4x', 'Musculação e corrida (4x) · avançado', 'ambos', 'avancado', 10,
    'Dois dias de força pesada e dois de corrida (limiar e longa), para manter força enquanto treina resistência.', [
      dia('A · Força de pernas', [['Agachamento com barra', 4, 5, null, 120], ['Levantamento terra romeno', 3, 8, null, 105], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Panturrilha em pé na máquina', 3, 12, null, 45]]),
      dia('B · Limiar', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Corrida no limiar (tempo run, minutos)', 1, 25, 'continuo'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('C · Força de superiores', [['Supino reto com barra', 4, 6, null, 105], ['Barra fixa', 4, 6, null, 90], ['Desenvolvimento militar com barra', 3, 8, null, 90], ['Hollow hold (segundos)', 3, 30, 'isometria', 45]]),
      dia('D · Corrida longa', [['Corrida longa (minutos)', 1, 80, 'continuo'], ['Alongamento de quadríceps', 2, 40]]),
    ]),
];

const programasExtras = () => [...FUTEBOL, ...CORRIDA, ...CALISTENIA, ...CICLISMO, ...NATACAO, ...LUTAS, ...AMBOS];

module.exports = { programasExtras };
