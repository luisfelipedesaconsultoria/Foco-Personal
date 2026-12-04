// Programas prontos de futebol e de corrida de rua: 12 de cada, 4 por nível.
// Escritos à mão (não gerados): cada dia tem o objetivo físico claro. Todo exercício precisa existir na biblioteca.
// Linha do exercício: [nome, séries, repetições (ou minutos, segundos, metros, conforme o nome), método, descanso em segundos].

const ex = ([nome, n, reps, metodo, descanso]) => ({
  nome,
  series: Array.from({ length: n }, () => ({ reps, carga: null, feita: false })),
  ...(descanso ? { descanso } : {}),
  ...(metodo ? { metodo } : {}),
});
const dia = (nome, lista) => ({ nome, exercicios: lista.map(ex) });
const prog = (chave, nome, modalidade, nivel, semanas, descricao, dias) => ({ chave, nome, modalidade, objetivo: modalidade, nivel, semanas, descricao: descricao.slice(0, 300), dias });

const AQUEC = ['Joelho alto (corrida estacionária)', 2, 30];

// ---------------- FUTEBOL ----------------
const FUTEBOL = [
  // ===== Iniciante =====
  prog('f:futebol:iniciante:base', 'Futebol: base física (3x) · iniciante', 'futebol', 'iniciante', 6,
    'Para quem joga por lazer e quer ter fôlego, pernas fortes e menos lesões. Um treino de força, um de agilidade e um de condicionamento por semana.', [
      dia('A · Força de pernas', [['Agachamento goblet', 3, 10, null, 75], ['Afundo reverso com halteres', 3, 10, 'unilateral', 75], ['Stiff com halteres', 3, 10, null, 75], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Panturrilha em pé', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Agilidade e aceleração', [AQUEC, ['Skipping A: passada alta (metros)', 3, 20], ['Escada de agilidade (minutos)', 4, 1, null, 45], ['Tiro de aceleração (metros)', 6, 15, 'tiro', 60], ['Corrida lateral: shuffle (metros)', 4, 10, null, 45], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30]]),
      dia('C · Condicionamento', [['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Fartlek (minutos)', 1, 12, 'intervalado'], ['Dead bug', 3, 10, null, 45], ['Alongamento de posterior de coxa', 2, 30], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('f:futebol:iniciante:prevencao', 'Futebol: força e prevenção de lesões (2x) · iniciante', 'futebol', 'iniciante', 8,
    'Dois treinos curtos por semana para fortalecer posteriores, adutores e tornozelos, as áreas que mais se lesionam no futebol.', [
      dia('A · Posteriores e core', [['Ponte de glúteos', 3, 12, null, 60], ['Stiff com halteres', 3, 10, null, 75], ['Cadeira flexora', 3, 12, null, 60], ['Prancha Copenhagen (segundos)', 3, 15, 'isometria', 45], ['Pallof press', 3, 10, null, 45]]),
      dia('B · Joelhos e tornozelos', [['Agachamento isométrico na parede', 3, 30, 'isometria', 45], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30], ['Elevação de tibial (tibial raise)', 3, 15, null, 45], ['Panturrilha unilateral com halter', 3, 12, 'unilateral', 45], ['Alongamento de adutores (borboleta)', 2, 30]]),
    ]),
  prog('f:futebol:iniciante:pretemporada', 'Futebol: pré-temporada leve (3x) · iniciante', 'futebol', 'iniciante', 4,
    'Quatro semanas para voltar a jogar depois de um tempo parado, com cargas leves, corrida suave e muita mobilidade.', [
      dia('A · Corpo todo', [['Agachamento goblet', 3, 12, null, 60], ['Supino reto com halteres', 3, 10, null, 60], ['Remada baixa na polia', 3, 12, null, 60], ['Afundo reverso com halteres', 2, 10, 'unilateral', 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Corrida e mobilidade', [['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Mobilidade de quadril (90/90)', 2, 10], ['Alongamento de flexores do quadril (couch stretch)', 2, 30], ['Alongamento de panturrilha', 2, 30], ['Gato-camelo', 2, 10]]),
      dia('C · Pernas e agilidade', [['Leg press 45°', 3, 12, null, 75], ['Mesa flexora', 3, 12, null, 60], ['Escada de agilidade (minutos)', 3, 1, null, 45], ['Skipping A: passada alta (metros)', 3, 20], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30]]),
    ]),
  prog('f:futebol:iniciante:velocidade', 'Futebol: velocidade e agilidade (2x) · iniciante', 'futebol', 'iniciante', 6,
    'Dois treinos por semana para aprender a acelerar, frear e mudar de direção com segurança.', [
      dia('A · Aceleração', [AQUEC, ['Skipping A: passada alta (metros)', 3, 20], ['Skipping B: educativo de corrida (metros)', 3, 20], ['Tiro de aceleração (metros)', 6, 15, 'tiro', 75], ['Agachamento livre', 3, 12, null, 60], ['Ponte de glúteos', 3, 15, null, 45]]),
      dia('B · Mudança de direção', [AQUEC, ['Escada de agilidade (minutos)', 4, 1, null, 45], ['Circuito de cones em T (T-drill)', 4, 3, null, 75], ['Shuttle run 5-10-5', 4, 3, null, 75], ['Corrida lateral: shuffle (metros)', 4, 10, null, 45], ['Salto vertical com contramovimento', 3, 5, 'explosivo', 90]]),
    ]),

  // ===== Intermediário =====
  prog('f:futebol:intermediario:pretemporada', 'Futebol: pré-temporada (4x) · intermediário', 'futebol', 'intermediario', 6,
    'Seis semanas para chegar bem na temporada: força de base, potência, velocidade e condicionamento intermitente.', [
      dia('A · Força de pernas', [['Agachamento com barra', 4, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 105], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Panturrilha em pé na máquina', 3, 12, null, 45], ['Pallof press', 3, 10, null, 45]]),
      dia('B · Potência e velocidade', [AQUEC, ['Salto horizontal (broad jump)', 4, 5, 'explosivo', 90], ['Salto em caixa unilateral', 3, 5, 'explosivo', 90], ['Tiro de aceleração (metros)', 6, 20, 'tiro', 90], ['Tiro de velocidade máxima (metros)', 4, 40, 'tiro', 120], ['Rotação com medicine ball na parede', 3, 8, 'explosivo', 60]]),
      dia('C · Força de superiores e core', [['Supino reto com barra', 4, 8, null, 90], ['Remada curvada com barra', 4, 8, null, 90], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Barra fixa', 3, 6, null, 90], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45], ['Lenhador na polia (wood chop)', 3, 10, null, 45]]),
      dia('D · Condicionamento intermitente', [['Tiros de 200 m (metros)', 8, 200, 'intervalado', 60], ['Corrida em subida (segundos)', 6, 30, 'tiro', 90], ['Fartlek (minutos)', 1, 15, 'intervalado'], ['Alongamento de adutores (borboleta)', 2, 30], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),
  prog('f:futebol:intermediario:temporada', 'Futebol: em temporada (2x) · intermediário', 'futebol', 'intermediario', 12,
    'Manutenção de força e potência durante o campeonato, com pouco volume para não atrapalhar o jogo.', [
      dia('A · Força e potência', [['Agachamento com barra', 3, 5, null, 120], ['Levantamento terra com trap bar', 3, 5, null, 120], ['Salto vertical com contramovimento', 3, 5, 'explosivo', 90], ['Nórdica (Nordic hamstring)', 2, 5, null, 90], ['Pallof press', 3, 10, null, 45]]),
      dia('B · Superiores e prevenção', [['Supino reto com halteres', 3, 8, null, 90], ['Remada unilateral com halter', 3, 10, 'unilateral', 75], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45], ['Equilíbrio unipodal (segundos)', 2, 30, 'isometria', 30], ['Alongamento de adutores (borboleta)', 2, 30]]),
    ]),
  prog('f:futebol:intermediario:potencia', 'Futebol: potência e velocidade (3x) · intermediário', 'futebol', 'intermediario', 8,
    'Treinos para saltar mais, acelerar mais rápido e chegar primeiro na bola.', [
      dia('A · Aceleração', [AQUEC, ['Skipping A: passada alta (metros)', 3, 20], ['Tiro de aceleração (metros)', 8, 20, 'tiro', 90], ['Empurrar trenó (metros)', 5, 20, 'explosivo', 90], ['Agachamento com salto', 3, 6, 'explosivo', 90]]),
      dia('B · Saltos e força', [['Agachamento frontal com barra', 4, 5, null, 120], ['Salto sobre barreiras', 4, 6, 'explosivo', 90], ['Salto lateral (skater jump)', 3, 8, 'explosivo', 75], ['Salto em profundidade (drop jump)', 3, 5, 'explosivo', 120], ['Stiff unilateral com halter', 3, 8, 'unilateral', 75]]),
      dia('C · Agilidade', [['Escada de agilidade (minutos)', 4, 1, null, 45], ['Circuito de cones em T (T-drill)', 5, 3, null, 75], ['Shuttle run 5-10-5', 5, 3, null, 75], ['Corrida lateral: shuffle (metros)', 4, 15, null, 45], ['Rotação com medicine ball na parede', 3, 8, 'explosivo', 60]]),
    ]),
  prog('f:futebol:intermediario:unilateral', 'Futebol: força unilateral e prevenção (3x) · intermediário', 'futebol', 'intermediario', 8,
    'Cada perna treinada separadamente, para corrigir diferenças de força e proteger joelhos, virilha e posteriores.', [
      dia('A · Quadríceps e joelhos', [['Agachamento búlgaro', 4, 8, 'unilateral', 90], ['Leg press unilateral', 3, 10, 'unilateral', 75], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Elevação de tibial (tibial raise)', 3, 15, null, 45], ['Panturrilha unilateral com halter', 3, 12, 'unilateral', 45]]),
      dia('B · Posteriores e glúteos', [['Stiff unilateral com halter', 4, 8, 'unilateral', 75], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Hip thrust unilateral', 3, 10, 'unilateral', 75], ['Cadeira flexora unilateral', 3, 10, 'unilateral', 60], ['Monster walk com mini band', 3, 15, null, 45]]),
      dia('C · Adutores e core', [['Afundo lateral', 3, 8, 'unilateral', 75], ['Cossack squat', 3, 8, null, 60], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45], ['Pallof press', 3, 10, null, 45], ['Equilíbrio unipodal (segundos)', 3, 40, 'isometria', 30]]),
    ]),

  // ===== Avançado =====
  prog('f:futebol:avancado:altorendimento', 'Futebol: pré-temporada de alto rendimento (5x) · avançado', 'futebol', 'avancado', 8,
    'Cinco treinos por semana para atletas: força máxima, potência, velocidade e condicionamento intermitente, com semana de descarga no fim.', [
      dia('A · Força máxima', [['Agachamento com barra', 5, 3, 'cluster', 180], ['Levantamento terra com trap bar', 4, 4, null, 150], ['Agachamento búlgaro', 3, 6, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 4, 5, null, 90], ['Prancha Copenhagen (segundos)', 3, 25, 'isometria', 45]]),
      dia('B · Potência', [AQUEC, ['Clean pendurado (hang clean)', 4, 3, 'explosivo', 120], ['Salto em profundidade (drop jump)', 4, 5, 'explosivo', 120], ['Salto sobre barreiras', 4, 6, 'explosivo', 90], ['Agachamento com salto na barra hex', 3, 5, 'explosivo', 120], ['Arremesso de medicine ball acima da cabeça', 3, 8, 'explosivo', 60]]),
      dia('C · Velocidade', [AQUEC, ['Skipping B: educativo de corrida (metros)', 3, 20], ['Tiro de aceleração (metros)', 8, 25, 'tiro', 120], ['Tiro de velocidade máxima (metros)', 6, 40, 'tiro', 150], ['Empurrar trenó (metros)', 6, 20, 'explosivo', 90], ['Rotação landmine', 3, 10, null, 45]]),
      dia('D · Força de superiores e core', [['Supino reto com barra', 4, 6, null, 120], ['Barra fixa', 4, 6, null, 90], ['Desenvolvimento militar com barra', 3, 6, null, 90], ['Remada T (barra T)', 3, 8, null, 75], ['Lenhador na polia (wood chop)', 3, 10, null, 45], ['Hollow hold (segundos)', 3, 30, 'isometria', 45]]),
      dia('E · Condicionamento específico', [['Tiros de 200 m (metros)', 10, 200, 'intervalado', 45], ['Corrida em subida (segundos)', 8, 30, 'tiro', 75], ['Escada de agilidade (minutos)', 4, 1, null, 30], ['Shuttle run 5-10-5', 6, 3, null, 60], ['Alongamento de flexores do quadril (couch stretch)', 2, 40]]),
    ]),
  prog('f:futebol:avancado:semanadejogo', 'Futebol: semana de jogo (4 sessões) · avançado', 'futebol', 'avancado', 12,
    'Microciclo para quem joga no fim de semana: carga alta no início da semana e redução perto do jogo para chegar descansado.', [
      dia('Segunda · Força (4 dias antes)', [['Agachamento com barra', 4, 5, null, 150], ['Levantamento terra romeno', 3, 6, null, 120], ['Supino reto com barra', 3, 6, null, 105], ['Remada curvada com barra', 3, 8, null, 90], ['Nórdica (Nordic hamstring)', 3, 5, null, 90]]),
      dia('Terça · Potência e velocidade', [AQUEC, ['Salto horizontal (broad jump)', 4, 4, 'explosivo', 90], ['Tiro de aceleração (metros)', 6, 20, 'tiro', 120], ['Tiro de velocidade máxima (metros)', 4, 40, 'tiro', 150], ['Agachamento com salto', 3, 5, 'explosivo', 90]]),
      dia('Quinta · Ativação (2 dias antes)', [['Skipping A: passada alta (metros)', 2, 20], ['Escada de agilidade (minutos)', 3, 1], ['Tiro de aceleração (metros)', 4, 15, 'tiro', 90], ['Prancha Copenhagen (segundos)', 2, 20, 'isometria', 45], ['Mobilidade de quadril em rotação (hip airplane)', 2, 8]]),
      dia('Sexta · Recuperação (1 dia antes)', [['Corrida de recuperação (minutos)', 1, 15, 'continuo'], ['Liberação com rolo de espuma', 1, 5], ['Alongamento de adutores (borboleta)', 2, 30], ['Alongamento de posterior de coxa', 2, 30], ['Mobilidade de tornozelo', 2, 10]]),
    ]),
  prog('f:futebol:avancado:aceleracao', 'Futebol: aceleração e saltos (4x) · avançado', 'futebol', 'avancado', 8,
    'Foco em explosão: arrancadas curtas, saltos e mudança de direção em alta velocidade.', [
      dia('A · Arrancada', [AQUEC, ['Tiro de aceleração (metros)', 10, 15, 'tiro', 90], ['Empurrar trenó (metros)', 6, 20, 'explosivo', 90], ['Puxar trenó de costas (metros)', 4, 20, null, 60], ['Agachamento frontal com barra', 4, 4, null, 150]]),
      dia('B · Saltos', [['Salto em profundidade (drop jump)', 4, 5, 'explosivo', 120], ['Salto unilateral (single leg hop)', 4, 6, 'explosivo', 90], ['Saltitos de corrida: bounding (metros)', 4, 30, 'explosivo', 90], ['Pogo jump (saltitos curtos)', 3, 20, null, 60], ['Stiff unilateral com halter', 3, 8, 'unilateral', 75]]),
      dia('C · Mudança de direção', [['Circuito de cones em T (T-drill)', 6, 3, null, 75], ['Shuttle run 5-10-5', 6, 3, null, 75], ['Corrida lateral: shuffle (metros)', 5, 15, null, 45], ['Mini barreiras: passadas rápidas (minutos)', 4, 1, null, 45], ['Pallof press', 3, 10, null, 45]]),
      dia('D · Força de apoio', [['Levantamento terra com trap bar', 4, 4, null, 150], ['Agachamento búlgaro', 3, 6, 'unilateral', 90], ['Hip thrust com barra', 3, 8, null, 90], ['Prancha Copenhagen (segundos)', 3, 25, 'isometria', 45], ['Elevação de tibial (tibial raise)', 3, 15, null, 45]]),
    ]),
  prog('f:futebol:avancado:prevencao', 'Futebol: força máxima e prevenção (3x) · avançado', 'futebol', 'avancado', 10,
    'Força alta nos movimentos que protegem o atleta: posteriores, adutores, tornozelos e core, com trabalho unilateral.', [
      dia('A · Pernas pesadas', [['Agachamento com barra', 5, 4, null, 180], ['Levantamento terra romeno', 4, 5, null, 150], ['Agachamento búlgaro', 3, 6, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 4, 6, null, 90], ['Panturrilha unilateral com halter', 3, 10, 'unilateral', 45]]),
      dia('B · Superiores e core', [['Supino reto com barra', 4, 5, null, 120], ['Barra fixa pegada neutra', 4, 6, null, 90], ['Desenvolvimento militar com barra', 3, 6, null, 90], ['Remada com barra pegada supinada', 3, 8, null, 75], ['Pallof press', 3, 12, null, 45], ['Rotação landmine', 3, 10, null, 45]]),
      dia('C · Estabilidade e adutores', [['Prancha Copenhagen (segundos)', 4, 25, 'isometria', 45], ['Afundo lateral', 3, 8, 'unilateral', 75], ['Stiff unilateral com halter', 3, 8, 'unilateral', 75], ['Equilíbrio unipodal (segundos)', 3, 45, 'isometria', 30], ['Monster walk com mini band', 3, 15, null, 45], ['Mobilidade de quadril em rotação (hip airplane)', 2, 8]]),
    ]),
];

// ---------------- CORRIDA DE RUA ----------------
const CORRIDA = [
  // ===== Iniciante =====
  prog('c:corrida:iniciante:base', 'Corrida: base aeróbica (3x) · iniciante', 'corrida', 'iniciante', 8,
    'Para quem já consegue correr uns 15 minutos. Três corridas leves por semana, aumentando o tempo aos poucos.', [
      dia('Dia 1 · Rodagem leve', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Caminhada ao ar livre (minutos)', 1, 5], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Intervalado leve', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Corrida contínua moderada (minutos)', 5, 4, 'intervalado'], ['Caminhada ao ar livre (minutos)', 1, 5], ['Alongamento de quadríceps', 2, 30]]),
      dia('Dia 3 · Rodagem longa', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Corrida contínua moderada (minutos)', 1, 25, 'continuo'], ['Caminhada ao ar livre (minutos)', 1, 5], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),
  prog('c:corrida:iniciante:5k30', 'Corrida: 5 km em 30 minutos (3x) · iniciante', 'corrida', 'iniciante', 8,
    'Para quem já corre 5 km e quer fazer em 30 minutos, com um treino de ritmo e um de intervalos por semana.', [
      dia('Dia 1 · Ritmo de prova', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Corrida em ritmo de prova (minutos)', 1, 15, 'continuo'], ['Corrida de recuperação (minutos)', 1, 5, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Tiros curtos', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Tiros de 200 m (metros)', 6, 200, 'intervalado', 90], ['Corrida de recuperação (minutos)', 1, 5, 'continuo'], ['Alongamento de posterior de coxa', 2, 30]]),
      dia('Dia 3 · Rodagem longa', [['Corrida contínua moderada (minutos)', 1, 30, 'continuo'], ['Caminhada ao ar livre (minutos)', 1, 5], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('c:corrida:iniciante:forca', 'Corrida e força para iniciantes (3x) · iniciante', 'corrida', 'iniciante', 8,
    'Duas corridas e um treino de força por semana: pernas e core fortes ajudam a correr mais sem se machucar.', [
      dia('Dia 1 · Corrida leve', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Força para corredores', [['Agachamento goblet', 3, 12, null, 60], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Panturrilha em pé', 3, 15, null, 45], ['Elevação de tibial (tibial raise)', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('Dia 3 · Corrida com estímulos', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Acelerações progressivas: strides (metros)', 4, 60], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('c:corrida:iniciante:4x', 'Corrida: caminhar e correr (4x) · iniciante', 'corrida', 'iniciante', 6,
    'Quatro dias por semana alternando caminhada e corrida, para quem está começando do zero ou voltando depois de parar.', [
      dia('Dia 1 · 1 min corre, 2 caminha', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 8, 1, 'intervalado'], ['Caminhada ao ar livre (minutos)', 1, 5]]),
      dia('Dia 2 · Caminhada forte', [['Caminhada ao ar livre (minutos)', 1, 30, 'continuo'], ['Alongamento de posterior de coxa', 2, 30], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 3 · 2 min corre, 1 caminha', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 6, 2, 'intervalado'], ['Caminhada ao ar livre (minutos)', 1, 5]]),
      dia('Dia 4 · Força e mobilidade', [['Agachamento livre', 3, 12, null, 60], ['Ponte de glúteos', 3, 15, null, 45], ['Dead bug', 3, 10, null, 45], ['Mobilidade de quadril (90/90)', 2, 10], ['Alongamento de quadríceps', 2, 30]]),
    ]),

  // ===== Intermediário =====
  prog('c:corrida:intermediario:10k', 'Corrida: 10 km em 8 semanas (4x) · intermediário', 'corrida', 'intermediario', 8,
    'Para quem já corre 5 km. Um treino de tiros, um de limiar, um de força e uma corrida longa por semana.', [
      dia('Dia 1 · Tiros de 400 m', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 400 m (metros)', 8, 400, 'intervalado', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo'], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Força para corredores', [['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Levantamento terra romeno', 3, 8, null, 90], ['Hip thrust com barra', 3, 10, null, 75], ['Panturrilha em pé na máquina', 3, 12, null, 45], ['Prancha lateral (segundos)', 3, 30, 'isometria', 45], ['Pallof press', 3, 10, null, 45]]),
      dia('Dia 3 · Limiar', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Corrida no limiar (tempo run, minutos)', 1, 20, 'continuo'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo'], ['Alongamento de quadríceps', 2, 30]]),
      dia('Dia 4 · Corrida longa', [['Corrida longa (minutos)', 1, 60, 'continuo'], ['Alongamento de posterior de coxa', 2, 30], ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),
  prog('c:corrida:intermediario:5kmelhor', 'Corrida: baixar o tempo dos 5 km (4x) · intermediário', 'corrida', 'intermediario', 6,
    'Mais velocidade nos 5 km, com tiros de 800 m, ritmo de prova e acelerações curtas.', [
      dia('Dia 1 · Tiros de 800 m', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 800 m (metros)', 5, 800, 'intervalado', 120], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 2 · Rodagem e acelerações', [['Corrida contínua moderada (minutos)', 1, 30, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 3 · Ritmo de prova', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Corrida em ritmo de prova (minutos)', 3, 8, 'intervalado'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 4 · Força e core', [['Agachamento com barra', 3, 8, null, 90], ['Afundo reverso com halteres', 3, 10, 'unilateral', 75], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Pogo jump (saltitos curtos)', 3, 20, null, 60], ['Prancha abdominal (segundos)', 3, 45, 'isometria', 45]]),
    ]),
  prog('c:corrida:intermediario:intervalado', 'Corrida intervalada e força (4x) · intermediário', 'corrida', 'intermediario', 8,
    'Dois dias de corrida forte, um de corrida leve e um de força, para ficar mais rápido e resistente.', [
      dia('Dia 1 · Fartlek', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Fartlek (minutos)', 1, 25, 'intervalado'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 2 · Força', [['Agachamento com barra', 3, 8, null, 90], ['Stiff com halteres', 3, 10, null, 75], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Panturrilha unilateral com halter', 3, 12, 'unilateral', 45], ['Dead bug', 3, 10, null, 45]]),
      dia('Dia 3 · Tiros de 1 km', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 1 km (metros)', 4, 1000, 'intervalado', 120], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 4 · Corrida leve', [['Corrida contínua moderada (minutos)', 1, 40, 'continuo'], ['Alongamento de quadríceps', 2, 30], ['Alongamento de glúteo (figura 4)', 2, 30]]),
    ]),
  prog('c:corrida:intermediario:subidas', 'Corrida: subidas e esteira inclinada (3x) · intermediário', 'corrida', 'intermediario', 6,
    'Subidas deixam as pernas mais fortes e a passada mais econômica. Ótimo para quem corre em lugar plano.', [
      dia('Dia 1 · Subidas curtas', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Corrida em subida (segundos)', 8, 30, 'tiro', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 2 · Esteira inclinada', [['Corrida em esteira inclinada (minutos)', 1, 30, 'continuo'], ['Panturrilha em pé', 3, 15, null, 45], ['Elevação de tibial (tibial raise)', 3, 15, null, 45], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 3 · Rodagem longa', [['Corrida longa (minutos)', 1, 50, 'continuo'], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),

  // ===== Avançado =====
  prog('c:corrida:avancado:meia', 'Corrida: meia maratona (5x) · avançado', 'corrida', 'avancado', 12,
    'Para quem já corre 10 km. Corrida longa, limiar, intervalos, rodagem e força, em cinco treinos por semana.', [
      dia('Dia 1 · Rodagem leve', [['Corrida contínua moderada (minutos)', 1, 45, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80], ['Alongamento de panturrilha', 2, 30]]),
      dia('Dia 2 · Tiros de 1 km', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Tiros de 1 km (metros)', 6, 1000, 'intervalado', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 3 · Força para corredores', [['Agachamento com barra', 4, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 105], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Panturrilha unilateral com halter', 3, 12, 'unilateral', 45], ['Prancha com elevação de perna (segundos)', 3, 30, 'isometria', 45], ['Pallof press', 3, 12, null, 45]]),
      dia('Dia 4 · Limiar', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Corrida no limiar (tempo run, minutos)', 1, 30, 'continuo'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 5 · Corrida longa', [['Corrida longa (minutos)', 1, 100, 'continuo'], ['Alongamento de flexores do quadril (couch stretch)', 2, 40], ['Liberação com rolo de espuma', 1, 5]]),
    ]),
  prog('c:corrida:avancado:10kperformance', 'Corrida: 10 km performance (5x) · avançado', 'corrida', 'avancado', 10,
    'Para baixar o tempo dos 10 km: volume controlado, limiar, tiros longos e corrida em ritmo de prova.', [
      dia('Dia 1 · Rodagem', [['Corrida contínua moderada (minutos)', 1, 40, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80]]),
      dia('Dia 2 · Tiros de 800 m', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Tiros de 800 m (metros)', 8, 800, 'intervalado', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 3 · Força e pliometria', [['Agachamento com barra', 4, 5, null, 120], ['Hip thrust com barra', 3, 8, null, 90], ['Salto em caixa unilateral', 3, 5, 'explosivo', 90], ['Pogo jump (saltitos curtos)', 3, 20, null, 60], ['Prancha lateral (segundos)', 3, 40, 'isometria', 45]]),
      dia('Dia 4 · Ritmo de prova', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Corrida em ritmo de prova (minutos)', 2, 15, 'intervalado'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 5 · Corrida longa', [['Corrida longa (minutos)', 1, 75, 'continuo'], ['Alongamento de quadríceps', 2, 30], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),
  prog('c:corrida:avancado:velocidade', 'Corrida: velocidade e limiar (5x) · avançado', 'corrida', 'avancado', 8,
    'Treinos fortes para ficar mais rápido: tiros curtos e longos, limiar e técnica de corrida.', [
      dia('Dia 1 · Tiros de 200 m', [['Skipping A: passada alta (metros)', 3, 20], ['Skipping B: educativo de corrida (metros)', 3, 20], ['Tiros de 200 m (metros)', 12, 200, 'intervalado', 45], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 2 · Rodagem leve', [['Corrida contínua moderada (minutos)', 1, 40, 'continuo'], ['Acelerações progressivas: strides (metros)', 6, 80]]),
      dia('Dia 3 · Limiar longo', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Corrida no limiar (tempo run, minutos)', 2, 15, 'intervalado'], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 4 · Força e core', [['Levantamento terra com trap bar', 4, 5, null, 120], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Stiff unilateral com halter', 3, 8, 'unilateral', 75], ['Panturrilha em pé na máquina', 3, 12, null, 45], ['Hollow hold (segundos)', 3, 30, 'isometria', 45]]),
      dia('Dia 5 · Tiros de 400 m', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Tiros de 400 m (metros)', 10, 400, 'intervalado', 60], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
    ]),
  prog('c:corrida:avancado:trail', 'Corrida: subidas, trilha e força (4x) · avançado', 'corrida', 'avancado', 10,
    'Para provas com subida e terreno irregular: subidas, esteira inclinada, força de pernas e estabilidade.', [
      dia('Dia 1 · Subidas fortes', [['Corrida contínua moderada (minutos)', 1, 10, 'continuo'], ['Corrida em subida (segundos)', 10, 45, 'tiro', 90], ['Corrida de recuperação (minutos)', 1, 10, 'continuo']]),
      dia('Dia 2 · Força de pernas', [['Agachamento com barra', 4, 6, null, 120], ['Agachamento búlgaro', 3, 8, 'unilateral', 75], ['Levantamento terra romeno', 3, 8, null, 105], ['Panturrilha unilateral com halter', 4, 12, 'unilateral', 45], ['Elevação de tibial (tibial raise)', 3, 15, null, 45]]),
      dia('Dia 3 · Esteira inclinada', [['Corrida em esteira inclinada (minutos)', 1, 40, 'continuo'], ['Equilíbrio unipodal (segundos)', 3, 45, 'isometria', 30], ['Monster walk com mini band', 3, 15, null, 45]]),
      dia('Dia 4 · Corrida longa', [['Corrida longa (minutos)', 1, 90, 'continuo'], ['Alongamento de posterior de coxa', 2, 40], ['Liberação com rolo de espuma', 1, 5]]),
    ]),
];

const programasEsporte = () => [...FUTEBOL, ...CORRIDA];

module.exports = { programasEsporte, FUTEBOL, CORRIDA };
