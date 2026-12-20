// Programas prontos por público: crianças e jovens, idosos, atletas (performance) e concursos públicos (TAF).
// 3 programas por nível (iniciante, intermediário, avançado) em cada público: 36 no total. Escritos à mão.
// O objetivo do programa é igual à modalidade (jovens, idosos, performance, taf), como em futebol e corrida.
// Linha do exercício: [nome, séries, repetições (ou minutos, segundos, metros, conforme o nome), método, descanso em segundos].
// Todo exercício precisa existir na biblioteca (um teste confere).
//
// Bases usadas (as mesmas citadas nos modelos de periodização, functions/lib/periodizacao.js):
//   - jovens: PROESP-Br (capacidades avaliadas em escolares), NSCA 2009 e consenso internacional de 2014 sobre treino de força para jovens;
//   - idosos: NSCA 2019 (treino de força e potência para idosos), Cochrane 2019 (exercício e prevenção de quedas), Rikli e Jones;
//   - performance: periodização esportiva (Bompa e Haff), blocos (Issurin) e força para potência (Suchomel et al.);
//   - taf: provas dos editais de PF, PRF e EsPCEx (ver functions/lib/referencias-testes.js). Os índices variam por concurso: confira o edital.

const ex = ([nome, n, reps, metodo, descanso]) => ({
  nome,
  series: Array.from({ length: n }, () => ({ reps, carga: null, feita: false })),
  ...(descanso ? { descanso } : {}),
  ...(metodo ? { metodo } : {}),
});
const dia = (nome, lista) => ({ nome, exercicios: lista.map(ex) });
const prog = (chave, nome, modalidade, nivel, semanas, descricao, dias) => ({ chave, nome, modalidade, objetivo: modalidade, nivel, semanas, descricao: descricao.slice(0, 300), dias });

const AQUECIMENTO = ['Sequência de aquecimento dinâmico (minutos)', 1, 5];
const AQUEC_CORRIDA = ['Joelho alto (corrida estacionária)', 2, 30];
const ALONG_PERNAS = [['Alongamento de posterior de coxa', 2, 30], ['Alongamento de quadríceps', 2, 30]];

// ---------------- CRIANÇAS E JOVENS ----------------
const JOVENS = [
  // ===== Iniciante =====
  prog('f:jovens:iniciante:coordenacao', 'Jovens: coordenação e força básica (2x) · iniciante', 'jovens', 'iniciante', 6,
    'Para crianças e adolescentes que estão começando: movimentos básicos de empurrar, puxar e agachar, mais coordenação e equilíbrio. Técnica primeiro, sempre longe da falha.', [
      dia('A · Força básica', [AQUECIMENTO, ['Agachamento livre', 2, 10, null, 60], ['Flexão inclinada (mãos elevadas)', 2, 8, null, 60], ['Remada invertida na mesa', 2, 8, null, 60], ['Ponte de glúteos', 2, 12, null, 45], ['Prancha abdominal com joelhos apoiados (segundos)', 2, 15, 'isometria', 30]]),
      dia('B · Coordenação e agilidade', [AQUECIMENTO, ['Caminhada do urso (bear crawl, metros)', 3, 10], ['Escada de agilidade (minutos)', 3, 1, null, 45], ['Corrida lateral: shuffle (metros)', 3, 10, null, 45], ['Equilíbrio unipodal (segundos)', 2, 20, 'isometria', 30], ['Agachamento com salto e aterrissagem silenciosa', 2, 6, null, 60]]),
    ]),
  prog('f:jovens:iniciante:proesp', 'Jovens: capacidades do PROESP-Br (3x) · iniciante', 'jovens', 'iniciante', 8,
    'Um treino para cada capacidade que o PROESP-Br avalia nos escolares: força e flexibilidade, velocidade e agilidade, e resistência. Bom para quem vai fazer os testes no início e no fim do ciclo.', [
      dia('A · Força e flexibilidade', [['Abdominal supra', 2, 10, null, 45], ['Arremesso de medicine ball', 2, 6, 'explosivo', 60], ['Flexão de joelhos', 2, 8, null, 60], ['Remada invertida na mesa', 2, 8, null, 60], ['Alongamento de posterior de coxa', 2, 30], ['Alongamento de ombro (braço cruzado)', 2, 30]]),
      dia('B · Velocidade e agilidade', [AQUEC_CORRIDA, ['Tiro de aceleração (metros)', 5, 15, 'tiro', 60], ['Circuito de cones em T (T-drill)', 3, 2, null, 60], ['Corrida lateral: shuffle (metros)', 3, 10, null, 45], ['Salto horizontal (broad jump)', 3, 4, null, 60]]),
      dia('C · Resistência', [['Corrida e caminhada: 3 min corre, 1 min caminha (minutos)', 1, 15], ['Polichinelo', 3, 15, null, 30], ['Mountain climber', 2, 10, null, 30], ['Prancha abdominal (segundos)', 2, 20, 'isometria', 30], ...ALONG_PERNAS]),
    ]),
  prog('f:jovens:iniciante:casa', 'Jovens: corpo todo em casa (3x) · iniciante', 'jovens', 'iniciante', 8,
    'Sem equipamento: empurrar, puxar, agachar e jogos de movimento. Três dias curtos para criar o hábito.', [
      dia('A · Empurrar e puxar', [['Flexão de joelhos', 2, 8, null, 60], ['Remada invertida na mesa', 2, 8, null, 60], ['Superman (extensão lombar no solo)', 2, 10, null, 45], ['Prancha abdominal com joelhos apoiados (segundos)', 2, 15, 'isometria', 30]]),
      dia('B · Pernas e equilíbrio', [['Agachamento livre', 3, 10, null, 60], ['Afundo caminhando', 2, 8, 'unilateral', 60], ['Ponte de glúteos', 2, 12, null, 45], ['Equilíbrio unipodal (segundos)', 2, 20, 'isometria', 30], ['Panturrilha em pé no chão', 2, 12, null, 45]]),
      dia('C · Jogos de movimento', [['Polichinelo', 3, 15, null, 30], ['Caminhada do caranguejo (metros)', 3, 10], ['Caminhada do pato (metros)', 3, 10], ['Corda de pular (minutos)', 3, 1, null, 45], ['Gato-camelo', 2, 10]]),
    ]),

  // ===== Intermediário =====
  prog('f:jovens:intermediario:forca', 'Jovens: força com técnica (3x) · intermediário', 'jovens', 'intermediario', 8,
    'Para adolescentes que já treinam: cargas moderadas, boa técnica e progressão gradual. Pernas, superiores e corpo todo, sempre com repetições na reserva.', [
      dia('A · Pernas', [['Agachamento goblet', 3, 10, null, 75], ['Afundo reverso com halteres', 3, 10, 'unilateral', 75], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Panturrilha em pé', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Superiores', [['Flexão de braço', 3, 8, null, 75], ['Remada unilateral com halter', 3, 10, 'unilateral', 75], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Puxada frontal', 3, 10, null, 75], ['Face pull', 3, 12, null, 45]]),
      dia('C · Corpo todo e core', [['Levantamento terra com kettlebell', 3, 8, null, 90], ['Barra fixa assistida (máquina)', 3, 6, null, 90], ['Remada baixa na polia', 3, 10, null, 75], ['Dead bug', 3, 10, null, 45], ['Pallof press', 3, 10, null, 45]]),
    ]),
  prog('f:jovens:intermediario:esporte', 'Jovens: preparação física para esportes (3x) · intermediário', 'jovens', 'intermediario', 8,
    'Força de pernas, saltos, velocidade e agilidade para jovens que praticam futebol, vôlei, basquete e outros esportes. Menos lesão e mais explosão.', [
      dia('A · Pernas e potência', [['Agachamento goblet', 3, 10, null, 75], ['Salto vertical com contramovimento', 3, 5, 'explosivo', 75], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Stiff com halteres', 3, 10, null, 75], ['Equilíbrio unipodal (segundos)', 2, 30, 'isometria', 30]]),
      dia('B · Velocidade e agilidade', [AQUEC_CORRIDA, ['Tiro de aceleração (metros)', 6, 20, 'tiro', 75], ['Shuttle run 5-10-5', 4, 3, null, 75], ['Escada de agilidade (minutos)', 4, 1, null, 45], ['Corrida lateral: shuffle (metros)', 4, 10, null, 45]]),
      dia('C · Tronco e superiores', [['Flexão de braço', 3, 10, null, 60], ['Remada invertida', 3, 8, null, 60], ['Arremesso de medicine ball', 3, 6, 'explosivo', 60], ['Prancha com toque no ombro', 3, 10, null, 45], ['Rotação com medicine ball na parede', 3, 8, 'explosivo', 60]]),
    ]),
  prog('f:jovens:intermediario:corpo-todo', 'Jovens: corpo todo (2x) · intermediário', 'jovens', 'intermediario', 12,
    'Dois treinos por semana para quem divide o tempo entre escola, esporte e treino. Corpo inteiro, sem falha e com semana leve a cada quatro.', [
      dia('A · Corpo todo 1', [['Agachamento goblet', 3, 10, null, 75], ['Supino reto com halteres', 3, 10, null, 75], ['Remada curvada com halteres', 3, 10, null, 75], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Corpo todo 2', [['Afundo com halteres', 3, 10, null, 75], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Puxada frontal', 3, 10, null, 75], ['Elevação pélvica', 3, 12, null, 60], ['Dead bug', 3, 10, null, 45]]),
    ]),

  // ===== Avançado =====
  prog('f:jovens:avancado:atleta', 'Jovens atletas: força e potência (3x) · avançado', 'jovens', 'avancado', 8,
    'Para adolescentes competitivos (a partir de 15 anos) com anos de treino e acompanhamento. Força de pernas, potência e superiores com cargas bem controladas.', [
      dia('A · Pernas', [['Agachamento com barra', 3, 6, null, 120], ['Levantamento terra romeno', 3, 8, null, 105], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Nórdica assistida com elástico', 3, 5, null, 75], ['Panturrilha em pé na máquina', 3, 12, null, 45]]),
      dia('B · Potência', [AQUEC_CORRIDA, ['Salto vertical com contramovimento', 4, 5, 'explosivo', 90], ['Salto horizontal (broad jump)', 4, 4, 'explosivo', 90], ['Arremesso de medicine ball acima da cabeça', 3, 6, 'explosivo', 60], ['Tiro de aceleração (metros)', 6, 20, 'tiro', 90], ['Salto sobre barreiras', 3, 6, 'explosivo', 90]]),
      dia('C · Superiores e core', [['Supino reto com halteres', 3, 8, null, 90], ['Barra fixa', 3, 6, null, 90], ['Desenvolvimento com halteres', 3, 8, null, 75], ['Remada curvada com barra', 3, 8, null, 90], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45], ['Pallof press', 3, 10, null, 45]]),
    ]),
  prog('f:jovens:avancado:prevencao', 'Jovens atletas: prevenção de lesões (2x) · avançado', 'jovens', 'avancado', 8,
    'Treino neuromuscular, no espírito dos programas de prevenção como o FIFA 11+: posteriores, adutores, core, equilíbrio e aterrissagem controlada. Cabe junto do treino do clube.', [
      dia('A · Posteriores e core', [['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Prancha com alcance (segundos)', 3, 30, 'isometria', 45], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45], ['Dead bug', 3, 10, null, 45]]),
      dia('B · Joelho e tornozelo', [['Agachamento com salto e aterrissagem silenciosa', 3, 6, null, 60], ['Salto lateral (skater jump)', 3, 8, null, 60], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30], ['Subida lateral no banco (lateral step-up)', 3, 10, 'unilateral', 60], ['Elevação de tibial (tibial raise)', 3, 15, null, 45], ['Panturrilha unilateral com halter', 3, 12, 'unilateral', 45]]),
    ]),
  prog('f:jovens:avancado:velocidade', 'Jovens atletas: velocidade e agilidade (3x) · avançado', 'jovens', 'avancado', 6,
    'Aceleração, mudança de direção e força reativa para jovens que competem. Poucos exercícios, feitos com qualidade e bastante descanso.', [
      dia('A · Aceleração', [AQUEC_CORRIDA, ['Skipping A: passada alta (metros)', 3, 20], ['Tiro de aceleração (metros)', 8, 20, 'tiro', 90], ['Empurrar trenó (metros)', 5, 20, 'explosivo', 90], ['Agachamento com salto', 3, 6, 'explosivo', 90]]),
      dia('B · Mudança de direção', [AQUEC_CORRIDA, ['Circuito de cones em T (T-drill)', 5, 3, null, 75], ['Shuttle run 5-10-5', 5, 3, null, 75], ['Escada de agilidade (minutos)', 4, 1, null, 45], ['Corrida lateral: shuffle (metros)', 4, 15, null, 45]]),
      dia('C · Força reativa', [['Pogo jump (saltitos curtos)', 4, 10, 'explosivo', 60], ['Salto em profundidade (drop jump)', 3, 5, 'explosivo', 120], ['Salto unilateral (single leg hop)', 3, 5, 'unilateral', 75], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Pallof press', 3, 10, null, 45]]),
    ]),
];

// ---------------- IDOSOS ----------------
// Sem salto, sem impacto forte e sem exercício de coluna carregada: o esforço fica sempre com reserva.
const IDOSOS = [
  // ===== Iniciante =====
  prog('f:idosos:iniciante:cadeira', 'Idosos: começando com cadeira e apoio (2x) · iniciante', 'idosos', 'iniciante', 8,
    'Para quem está começando ou voltando: exercícios sentado ou com apoio, movimentos do dia a dia e respiração. Segurança e constância antes de carga.', [
      dia('A · Pernas e tronco', [['Marcha sentado (minutos)', 1, 3], ['Agachamento com apoio em cadeira', 2, 8, null, 60], ['Extensão de joelho sentado com caneleira', 2, 10, null, 60], ['Elevação de braços sentado com halter leve', 2, 10, null, 60], ['Elevação de perna reta deitado', 2, 8, null, 45], ['Respiração diafragmática (minutos)', 1, 2]]),
      dia('B · Equilíbrio e braços', [['Marcha estacionária (minutos)', 1, 3], ['Equilíbrio em um pé com apoio (segundos)', 2, 15, 'isometria', 30], ['Flexão na parede', 2, 8, null, 60], ['Remada com elástico', 2, 10, null, 60], ['Panturrilha em pé no chão', 2, 10, null, 45], ['Ativação do transverso do abdômen', 2, 10, null, 30]]),
    ]),
  prog('f:idosos:iniciante:equilibrio', 'Idosos: equilíbrio e prevenção de quedas (3x) · iniciante', 'idosos', 'iniciante', 8,
    'Equilíbrio, força das pernas e mobilidade em três treinos curtos. Os testes de Timed Up and Go e de equilíbrio em 4 estágios mostram a evolução.', [
      dia('A · Equilíbrio', [['Marcha estacionária (minutos)', 1, 3], ['Equilíbrio em um pé com apoio (segundos)', 3, 20, 'isometria', 30], ['Caminhada calcanhar-ponta em linha reta (metros)', 3, 5], ['Passo lateral sem impacto (minutos)', 1, 3], ['Abdução de quadril em pé com elástico', 2, 10, null, 45]]),
      dia('B · Força de pernas', [['Agachamento com apoio em cadeira', 3, 8, null, 60], ['Elevação de tibial (tibial raise)', 2, 12, null, 45], ['Panturrilha em pé no chão', 3, 10, null, 45], ['Ponte de glúteos', 2, 10, null, 45], ['Isometria de quadríceps sentado (segundos)', 2, 10, 'isometria', 30]]),
      dia('C · Mobilidade e postura', [['Mobilidade de tornozelo', 2, 10], ['Rotação torácica (livro aberto)', 2, 8], ['Deslizamento na parede (wall slide)', 2, 8], ['Gato-camelo', 2, 8], ['Respiração diafragmática (minutos)', 1, 2]]),
    ]),
  prog('f:idosos:iniciante:corpo-todo', 'Idosos: corpo todo com elástico (2x) · iniciante', 'idosos', 'iniciante', 12,
    'Dois treinos com elástico, que dá resistência suave e é fácil de ajustar. Corpo todo, 8 a 10 repetições, sem pressa.', [
      dia('A · Pernas, peito e costas', [['Agachamento com elástico sob os pés', 2, 10, null, 60], ['Supino com elástico em pé', 2, 10, null, 60], ['Puxada alta com elástico', 2, 10, null, 60], ['Ponte de glúteos com elástico', 2, 10, null, 45], ['Dead bug', 2, 8, null, 45]]),
      dia('B · Pernas, ombros e equilíbrio', [['Extensão de joelho com elástico', 2, 10, null, 45], ['Desenvolvimento com elástico', 2, 10, null, 60], ['Remada com elástico', 2, 10, null, 60], ['Abdução de quadril em pé com elástico', 2, 10, null, 45], ['Panturrilha em pé com elástico', 2, 12, null, 45], ['Equilíbrio unipodal (segundos)', 2, 20, 'isometria', 30]]),
    ]),

  // ===== Intermediário =====
  prog('f:idosos:intermediario:forca', 'Idosos: força com máquinas (3x) · intermediário', 'idosos', 'intermediario', 12,
    'Máquinas guiadas, que dão segurança, para ganhar força em pernas, costas e peito. O terceiro treino soma equilíbrio e força funcional.', [
      dia('A · Pernas', [['Leg press 45°', 3, 10, null, 90], ['Cadeira extensora', 3, 10, null, 75], ['Mesa flexora', 3, 10, null, 75], ['Panturrilha sentado', 3, 12, null, 45], ['Equilíbrio unipodal (segundos)', 2, 30, 'isometria', 30]]),
      dia('B · Superiores', [['Supino na máquina', 3, 10, null, 75], ['Remada baixa articulada', 3, 10, null, 75], ['Desenvolvimento na máquina', 3, 10, null, 75], ['Puxada articulada (máquina)', 3, 10, null, 75], ['Ativação do transverso do abdômen', 2, 10, null, 30]]),
      dia('C · Corpo todo e equilíbrio', [['Subida no banco (step-up)', 3, 8, 'unilateral', 60], ['Agachamento goblet', 2, 10, null, 75], ['Remada com elástico', 3, 10, null, 60], ['Elevação de tibial (tibial raise)', 2, 12, null, 45], ['Caminhada calcanhar-ponta em linha reta (metros)', 2, 10]]),
    ]),
  prog('f:idosos:intermediario:potencia', 'Idosos: força com velocidade, a potência (3x) · intermediário', 'idosos', 'intermediario', 8,
    'Subir rápido e descer devagar com carga moderada, para treinar a potência que ajuda a reagir a um tropeço. Mais caminhada para o fôlego.', [
      dia('A · Pernas', [['Agachamento com apoio em cadeira', 3, 8, null, 75], ['Subida no banco (step-up)', 3, 8, 'unilateral', 60], ['Leg press 45°', 3, 8, null, 90], ['Passe de medicine ball na parede', 2, 8, null, 60]]),
      dia('B · Superiores e equilíbrio', [['Supino com elástico em pé', 3, 8, null, 60], ['Remada baixa articulada', 3, 8, null, 75], ['Elevação lateral com elástico', 2, 10, null, 45], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30], ['Prancha inclinada na parede (segundos)', 2, 20, 'isometria', 30]]),
      dia('C · Fôlego', [['Caminhada ao ar livre (minutos)', 1, 20, 'continuo'], ['Caminhada nórdica (minutos)', 1, 15, 'continuo'], ['Alongamento de panturrilha', 2, 30], ['Alongamento de quadríceps', 2, 30]]),
    ]),
  prog('f:idosos:intermediario:caminhada', 'Idosos: caminhada e força (2x) · intermediário', 'idosos', 'intermediario', 12,
    'Um treino com caminhada e força leve, outro com força nas máquinas. Bom para quem quer fôlego e músculos sem passar muito tempo na academia.', [
      dia('A · Caminhada e peso do corpo', [['Caminhada nórdica (minutos)', 1, 20, 'continuo'], ['Agachamento com apoio em cadeira', 3, 10, null, 60], ['Flexão na parede', 3, 10, null, 60], ['Remada com elástico', 3, 10, null, 60], ['Ponte de glúteos', 3, 10, null, 45]]),
      dia('B · Máquinas', [['Esteira: caminhada rápida (minutos)', 1, 15, 'continuo'], ['Leg press 45°', 3, 10, null, 90], ['Supino na máquina', 3, 10, null, 75], ['Remada baixa articulada', 3, 10, null, 75], ['Alongamento de posterior de coxa', 2, 30], ['Alongamento de peitoral na parede', 2, 30]]),
    ]),

  // ===== Avançado =====
  prog('f:idosos:avancado:masters', 'Idosos: masters ativos, força e potência (3x) · avançado', 'idosos', 'avancado', 12,
    'Para quem já treina há anos e chegou aos 60 em boa forma: cargas moderadas a altas nas máquinas e halteres, potência controlada e equilíbrio. Sempre com reserva.', [
      dia('A · Pernas e potência', [['Leg press 45°', 3, 8, null, 90], ['Agachamento goblet', 3, 8, null, 75], ['Subida no banco (step-up)', 3, 8, 'unilateral', 60], ['Passe de medicine ball na parede', 3, 8, null, 60], ['Panturrilha em pé', 3, 12, null, 45]]),
      dia('B · Superiores', [['Supino reto com halteres', 3, 8, null, 75], ['Remada unilateral com halter', 3, 8, 'unilateral', 75], ['Desenvolvimento com halteres', 3, 8, null, 75], ['Puxada frontal', 3, 10, null, 75], ['Face pull', 3, 12, null, 45]]),
      dia('C · Equilíbrio e core', [['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30], ['Prancha com elevação de perna (segundos)', 2, 20, 'isometria', 30], ['Dead bug', 3, 10, null, 45], ['Pallof press', 3, 10, null, 45], ['Caminhada calcanhar-ponta em linha reta (metros)', 2, 10]]),
    ]),
  prog('f:idosos:avancado:massa', 'Idosos: massa muscular em 4 dias (4x) · avançado', 'idosos', 'avancado', 12,
    'Divisão em quatro dias para manter e ganhar massa muscular depois dos 60, com máquinas e halteres. Volume moderado e descanso entre os dias.', [
      dia('A · Pernas 1', [['Leg press 45°', 3, 10, null, 90], ['Cadeira extensora', 3, 12, null, 75], ['Mesa flexora', 3, 12, null, 75], ['Panturrilha sentado', 3, 12, null, 45]]),
      dia('B · Empurrar', [['Supino na máquina', 3, 10, null, 75], ['Desenvolvimento na máquina', 3, 10, null, 75], ['Tríceps na polia com barra reta', 3, 12, null, 60], ['Elevação lateral na máquina', 2, 12, null, 45]]),
      dia('C · Pernas 2', [['Agachamento goblet', 3, 10, null, 75], ['Hip thrust na máquina', 3, 10, null, 75], ['Subida lateral no banco (lateral step-up)', 3, 8, 'unilateral', 60], ['Abdução de quadril na máquina', 3, 12, null, 45]]),
      dia('D · Puxar', [['Puxada articulada (máquina)', 3, 10, null, 75], ['Remada baixa articulada', 3, 10, null, 75], ['Rosca na polia', 3, 12, null, 60], ['Face pull', 3, 12, null, 45]]),
    ]),
  prog('f:idosos:avancado:funcional', 'Idosos: funcional com implementos (2x) · avançado', 'idosos', 'avancado', 12,
    'Kettlebell e halteres leves em movimentos do dia a dia: agachar, puxar, empurrar e manter o equilíbrio. Para quem quer treino variado e já domina a técnica.', [
      dia('A · Força funcional', [['Agachamento goblet', 3, 8, null, 75], ['Remada unilateral com kettlebell', 3, 8, 'unilateral', 75], ['Ponte de glúteos com marcha', 3, 10, null, 45], ['Pallof press', 3, 10, null, 45]]),
      dia('B · Equilíbrio e ombros', [['Subida no banco (step-up)', 3, 8, 'unilateral', 60], ['Desenvolvimento com kettlebell', 3, 8, null, 75], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30], ['Dead bug', 3, 10, null, 45], ['Alongamento de peitoral na parede', 2, 30], ['Alongamento de posterior de coxa', 2, 30]]),
    ]),
];

// ---------------- ATLETAS (PERFORMANCE) ----------------
const PERFORMANCE = [
  // ===== Iniciante =====
  prog('f:performance:iniciante:base', 'Atleta: base de força e core (3x) · iniciante', 'performance', 'iniciante', 8,
    'Para quem pratica um esporte e está começando na musculação: força geral de pernas, superiores e core, com saltos simples. Prepara o corpo para as fases mais fortes do macrociclo.', [
      dia('A · Pernas', [['Agachamento goblet', 3, 10, null, 75], ['Afundo reverso com halteres', 3, 10, 'unilateral', 75], ['Stiff com halteres', 3, 10, null, 75], ['Ponte de glúteos unilateral', 3, 10, 'unilateral', 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Superiores', [['Supino reto com halteres', 3, 10, null, 75], ['Remada unilateral com halter', 3, 10, 'unilateral', 75], ['Desenvolvimento com halteres', 3, 10, null, 75], ['Puxada frontal', 3, 10, null, 75], ['Face pull', 3, 12, null, 45]]),
      dia('C · Saltos e core', [['Agachamento com salto', 3, 6, 'explosivo', 75], ['Subida no banco (step-up)', 3, 10, 'unilateral', 60], ['Prancha lateral (segundos)', 3, 20, 'isometria', 45], ['Dead bug', 3, 10, null, 45], ['Pallof press', 3, 10, null, 45]]),
    ]),
  prog('f:performance:iniciante:velocidade', 'Atleta: técnica de corrida e aceleração (2x) · iniciante', 'performance', 'iniciante', 6,
    'Educativos de corrida, acelerações curtas e agilidade para quem quer ser mais rápido no esporte. Dois dias por semana, com muito descanso entre os tiros.', [
      dia('A · Técnica e aceleração', [AQUEC_CORRIDA, ['Skipping A: passada alta (metros)', 3, 20], ['Skipping B: educativo de corrida (metros)', 3, 20], ['Acelerações progressivas: strides (metros)', 4, 60], ['Tiro de aceleração (metros)', 6, 15, 'tiro', 75], ['Agachamento livre', 3, 10, null, 60], ['Ponte de glúteos', 3, 12, null, 45]]),
      dia('B · Agilidade', [AQUEC_CORRIDA, ['Escada de agilidade (minutos)', 4, 1, null, 45], ['Shuttle run 5-10-5', 4, 3, null, 75], ['Corrida lateral: shuffle (metros)', 4, 10, null, 45], ['Salto horizontal (broad jump)', 3, 5, 'explosivo', 75], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
    ]),
  prog('f:performance:iniciante:pretemporada', 'Atleta: pré-temporada leve (3x) · iniciante', 'performance', 'iniciante', 4,
    'Quatro semanas para voltar ao ritmo depois do período de descanso: cargas leves, corrida suave e mobilidade antes de entrar na fase específica.', [
      dia('A · Corpo todo', [['Agachamento goblet', 3, 12, null, 60], ['Supino reto com halteres', 3, 10, null, 60], ['Remada baixa na polia', 3, 12, null, 60], ['Afundo reverso com halteres', 2, 10, 'unilateral', 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Corrida e mobilidade', [['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ['Mobilidade de quadril (90/90)', 2, 10], ['Alongamento de flexores do quadril (couch stretch)', 2, 30], ['Alongamento de panturrilha', 2, 30], ['Gato-camelo', 2, 10]]),
      dia('C · Pernas e agilidade', [['Leg press 45°', 3, 12, null, 75], ['Mesa flexora', 3, 12, null, 60], ['Escada de agilidade (minutos)', 3, 1, null, 45], ['Skipping A: passada alta (metros)', 3, 20], ['Equilíbrio unipodal (segundos)', 3, 30, 'isometria', 30]]),
    ]),

  // ===== Intermediário =====
  prog('f:performance:intermediario:forca-potencia', 'Atleta: força e potência (3x) · intermediário', 'performance', 'intermediario', 8,
    'Força máxima nas pernas e nos superiores, mais saltos, arremessos e sprints. Segue a lógica de força-base, conversão em potência e realização.', [
      dia('A · Força de pernas', [['Agachamento com barra', 4, 5, null, 120], ['Levantamento terra romeno', 3, 6, null, 105], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Pallof press', 3, 10, null, 45]]),
      dia('B · Potência e velocidade', [AQUEC_CORRIDA, ['Salto vertical com contramovimento', 4, 5, 'explosivo', 90], ['Salto horizontal (broad jump)', 4, 5, 'explosivo', 90], ['Arremesso de medicine ball acima da cabeça', 3, 6, 'explosivo', 60], ['Tiro de aceleração (metros)', 6, 20, 'tiro', 90], ['Empurrar trenó (metros)', 4, 20, 'explosivo', 90]]),
      dia('C · Força de superiores', [['Supino reto com barra', 4, 5, null, 105], ['Remada curvada com barra', 4, 6, null, 105], ['Desenvolvimento militar com barra', 3, 6, null, 90], ['Barra fixa', 3, 6, null, 90], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45]]),
    ]),
  prog('f:performance:intermediario:temporada', 'Atleta: manutenção na temporada (2x) · intermediário', 'performance', 'intermediario', 12,
    'Dois treinos curtos durante o período competitivo: mantém a força e a potência sem tirar o frescor para jogar ou competir.', [
      dia('A · Pernas e potência', [['Agachamento com barra', 3, 5, null, 120], ['Levantamento terra com trap bar', 3, 5, null, 120], ['Salto vertical com contramovimento', 3, 5, 'explosivo', 90], ['Pallof press', 3, 10, null, 45]]),
      dia('B · Superiores e prevenção', [['Supino reto com halteres', 3, 6, null, 90], ['Barra fixa', 3, 6, null, 90], ['Remada unilateral com halter', 3, 8, 'unilateral', 75], ['Prancha Copenhagen (segundos)', 3, 20, 'isometria', 45], ['Equilíbrio unipodal (segundos)', 2, 30, 'isometria', 30]]),
    ]),
  prog('f:performance:intermediario:condicionamento', 'Atleta: condicionamento intermitente (3x) · intermediário', 'performance', 'intermediario', 8,
    'Intervalos curtos e longos e potência aeróbica para esportes de campo, quadra e luta. Os testes de Yo-Yo e 30-15 IFT mostram a evolução.', [
      dia('A · Intervalado curto', [['Tiros de 200 m (metros)', 8, 200, 'intervalado', 60], ['Corrida em subida (segundos)', 6, 30, 'tiro', 90], ['Prancha abdominal (segundos)', 3, 45, 'isometria', 45]]),
      dia('B · Intervalado longo', [['Tiros de 400 m (metros)', 5, 400, 'intervalado', 90], ['Assault bike (minutos)', 1, 10, 'intervalado'], ['Abdominal bicicleta', 3, 15, null, 45]]),
      dia('C · Potência aeróbica', [['Intervalos de 3 minutos fortes (minutos)', 1, 20, 'intervalado'], ['Fartlek (minutos)', 1, 12, 'intervalado'], ...ALONG_PERNAS, ['Alongamento de flexores do quadril (couch stretch)', 2, 30]]),
    ]),

  // ===== Avançado =====
  prog('f:performance:avancado:potencia', 'Atleta: potência e velocidade (4x) · avançado', 'performance', 'avancado', 8,
    'Para atletas com técnica nas cargas altas: força máxima, levantamentos olímpicos adaptados, saltos reativos e sprints. Quatro dias bem distribuídos.', [
      dia('A · Agachamento e saltos', [['Agachamento com barra', 5, 3, null, 150], ['Clean pendurado (hang clean)', 4, 3, 'explosivo', 120], ['Salto em caixa unilateral', 3, 5, 'explosivo', 90], ['Pallof press', 3, 10, null, 45]]),
      dia('B · Superiores', [['Supino reto com barra', 5, 3, null, 150], ['Remada Pendlay', 4, 5, null, 105], ['Push press', 4, 4, 'explosivo', 105], ['Barra fixa com peso', 3, 5, null, 105]]),
      dia('C · Velocidade e reatividade', [AQUEC_CORRIDA, ['Salto em profundidade (drop jump)', 4, 5, 'explosivo', 120], ['Salto sobre barreiras', 3, 6, 'explosivo', 90], ['Tiro de velocidade máxima (metros)', 5, 30, 'tiro', 150], ['Empurrar trenó (metros)', 4, 20, 'explosivo', 90]]),
      dia('D · Cadeia posterior', [['Levantamento terra com trap bar', 4, 4, null, 150], ['Agachamento búlgaro', 3, 6, 'unilateral', 90], ['Nórdica (Nordic hamstring)', 3, 6, null, 90], ['Prancha Copenhagen (segundos)', 3, 25, 'isometria', 45]]),
    ]),
  prog('f:performance:avancado:forca-maxima', 'Atleta: força máxima (3x) · avançado', 'performance', 'avancado', 8,
    'Três dias de cargas altas e poucas repetições nos levantamentos principais, com acessórios de prevenção. Para a fase específica da temporada.', [
      dia('A · Agachamento', [['Agachamento com barra', 5, 3, null, 180], ['Agachamento frontal com barra', 3, 5, null, 120], ['Nórdica (Nordic hamstring)', 3, 5, null, 90], ['Panturrilha em pé na máquina', 3, 10, null, 45]]),
      dia('B · Supino e remada', [['Supino reto com barra', 5, 3, null, 180], ['Remada Pendlay', 4, 5, null, 120], ['Desenvolvimento militar com barra', 3, 5, null, 105], ['Face pull', 3, 12, null, 45]]),
      dia('C · Terra e puxadas', [['Levantamento terra', 4, 3, null, 180], ['Barra fixa com peso', 4, 5, null, 120], ['Agachamento búlgaro', 3, 6, 'unilateral', 90], ['Prancha Copenhagen (segundos)', 3, 25, 'isometria', 45]]),
    ]),
  prog('f:performance:avancado:contato', 'Atleta: esportes de contato, potência e condicionamento (4x) · avançado', 'performance', 'avancado', 8,
    'Para lutas, rúgbi e outros esportes de contato: força de pernas e de puxar, explosão com bolas e sacos, pescoço e condicionamento em rounds.', [
      dia('A · Pernas e explosão', [['Levantamento terra com trap bar', 4, 4, null, 150], ['Salto no caixote (box jump)', 4, 4, 'explosivo', 90], ['Arremesso de medicine ball no chão (slam ball)', 4, 6, 'explosivo', 60], ['Isometria de pescoço com a mão (segundos)', 3, 15, 'isometria', 30]]),
      dia('B · Superiores', [['Supino reto com barra', 5, 4, null, 150], ['Barra fixa com peso', 4, 5, null, 120], ['Push press', 3, 5, 'explosivo', 105], ['Remada Pendlay', 3, 6, null, 105]]),
      dia('C · Rounds', [['Rounds no saco de pancada (minutos)', 5, 3, 'rounds', 60], ['Sprawl e tiro (minutos)', 4, 1, 'intervalado', 60], ['Pular corda em rounds (minutos)', 3, 3, 'rounds', 60], ['Prancha abdominal (segundos)', 3, 45, 'isometria', 45]]),
      dia('D · Pernas e tronco', [['Agachamento com barra', 4, 5, null, 120], ['Agachamento búlgaro', 3, 8, 'unilateral', 90], ['Pallof press', 3, 10, null, 45], ['Abdominal canivete (V-up)', 3, 12, null, 45]]),
    ]),
];

// ---------------- CONCURSOS PÚBLICOS (TAF) ----------------
// Provas mais cobradas: corrida (12 minutos, 2.000 m ou 3.000 m), flexão, barra fixa, abdominal, natação e agilidade.
// Os índices (mínimos) mudam por concurso e por ano: o personal compara com o edital em Testes > Índices de concursos.
const TAF = [
  // ===== Iniciante =====
  prog('f:taf:iniciante:base', 'Concurso (TAF): base geral para começar (3x) · iniciante', 'taf', 'iniciante', 8,
    'Para quem vai começar a se preparar e ainda não faz flexão, barra ou corrida: progressões das provas, corrida com caminhada e força geral. Depois siga para os programas intermediários.', [
      dia('A · Flexão, remada e core', [['Flexão inclinada (mãos elevadas)', 3, 8, null, 60], ['Remada invertida', 3, 8, null, 60], ['Abdominal supra', 3, 15, null, 45], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45], ['Agachamento livre', 3, 12, null, 60]]),
      dia('B · Corrida base', [['Corrida e caminhada: 3 min corre, 1 min caminha (minutos)', 1, 20], ['Mobilidade de quadril (90/90)', 2, 10], ...ALONG_PERNAS]),
      dia('C · Força geral', [['Barra fixa assistida (máquina)', 3, 6, null, 90], ['Flexão de joelhos', 3, 10, null, 60], ['Abdominal completo (sit-up)', 3, 12, null, 45], ['Afundo com halteres', 3, 10, null, 75], ['Pendurado na barra (segundos)', 3, 15, 'isometria', 60]]),
    ]),
  prog('f:taf:iniciante:corrida', 'Concurso (TAF): da caminhada à corrida de 12 minutos (3x) · iniciante', 'taf', 'iniciante', 8,
    'Sai do alternado de caminhada e corrida para correr sem parar. Cada dia traz um pouco de força de pernas para proteger o joelho e o tornozelo.', [
      dia('A · Corre 1, caminha 2', [['Corrida e caminhada: 1 min corre, 2 min caminha (minutos)', 1, 20], ['Agachamento livre', 2, 12, null, 60], ['Ponte de glúteos', 2, 12, null, 45]]),
      dia('B · Corre 3, caminha 1', [['Corrida e caminhada: 3 min corre, 1 min caminha (minutos)', 1, 24], ['Panturrilha em pé', 3, 15, null, 45], ['Prancha abdominal (segundos)', 2, 30, 'isometria', 45]]),
      dia('C · Contínuo leve', [['Corrida contínua moderada (minutos)', 1, 15, 'continuo'], ['Afundo reverso com halteres', 2, 10, 'unilateral', 60], ...ALONG_PERNAS]),
    ]),
  prog('f:taf:iniciante:casa', 'Concurso (TAF): provas em casa, sem equipamento (3x) · iniciante', 'taf', 'iniciante', 8,
    'Flexão, abdominal, agachamento e fôlego com o peso do corpo. Quem tem uma barra em casa pode somar a remada e a barra depois.', [
      dia('A · Flexão e remada', [['Flexão de joelhos', 4, 8, null, 60], ['Remada invertida na mesa', 3, 8, null, 60], ['Prancha abdominal (segundos)', 3, 30, 'isometria', 45]]),
      dia('B · Abdominal e pernas', [['Abdominal supra', 4, 15, null, 45], ['Agachamento livre', 3, 15, null, 60], ['Afundo caminhando', 3, 10, 'unilateral', 60], ['Ponte de glúteos', 3, 12, null, 45]]),
      dia('C · Fôlego', [['Polichinelo', 3, 20, null, 30], ['Mountain climber', 3, 15, null, 30], ['Corda de pular (minutos)', 3, 2, null, 45], ['Burpee', 3, 6, null, 60]]),
    ]),

  // ===== Intermediário =====
  prog('f:taf:intermediario:policia', 'Concurso (TAF): polícias federais, barra, flexão e corrida (4x) · intermediário', 'taf', 'intermediario', 12,
    'Segue as provas dos editais de polícias federais: barra fixa, flexão, abdominal, corrida e agilidade (shuttle run). Quatro dias com um foco por dia.', [
      dia('A · Barra e flexão', [['Barra fixa', 5, 5, null, 90], ['Flexão de braço', 4, 12, null, 60], ['Remada invertida', 3, 10, null, 60], ['Pendurado na barra (segundos)', 3, 20, 'isometria', 60]]),
      dia('B · Corrida intervalada', [['Tiros de 400 m (metros)', 6, 400, 'intervalado', 90], ['Shuttle run 5-10-5', 4, 3, null, 75], ...ALONG_PERNAS]),
      dia('C · Abdominal e core', [['Abdominal completo (sit-up)', 4, 20, null, 45], ['Abdominal supra', 3, 20, null, 45], ['Prancha abdominal (segundos)', 3, 45, 'isometria', 45], ['Elevação de pernas no apoio (cadeira romana)', 3, 12, null, 60]]),
      dia('D · Corrida contínua', [['Corrida contínua moderada (minutos)', 1, 30, 'continuo'], ['Agachamento livre', 3, 15, null, 60], ['Afundo reverso com halteres', 3, 10, 'unilateral', 60]]),
    ]),
  prog('f:taf:intermediario:militar', 'Concurso (TAF): carreiras militares, corrida de 12 minutos e força (4x) · intermediário', 'taf', 'intermediario', 12,
    'Inspirado nas provas de escolas militares: corrida de 12 minutos, flexão, barra e abdominal em até 3 minutos. Cada dia treina uma prova.', [
      dia('A · Corrida de 12 minutos', [AQUEC_CORRIDA, ['Corrida em ritmo de prova (minutos)', 1, 12, 'ritmoprova'], ['Corrida de recuperação (minutos)', 1, 5]]),
      dia('B · Barra e flexão', [['Barra fixa', 5, 4, null, 90], ['Flexão de braço', 5, 12, null, 60], ['Mergulho nas paralelas', 3, 8, null, 75]]),
      dia('C · Corrida intervalada', [['Tiros de 800 m (metros)', 5, 800, 'intervalado', 120], ['Agachamento livre', 3, 15, null, 60], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('D · Abdominal e fôlego', [['Abdominal supra', 4, 25, null, 45], ['Prancha abdominal (segundos)', 3, 45, 'isometria', 45], ['Corrida contínua de 30 minutos (minutos)', 1, 30, 'continuo']]),
    ]),
  prog('f:taf:intermediario:bombeiros', 'Concurso (TAF): bombeiros e guardas, natação e força prática (4x) · intermediário', 'taf', 'intermediario', 12,
    'Natação, corrida, barra, flexão e força prática (carregar e empurrar). Os índices variam por estado e por concurso: confira o edital antes.', [
      dia('A · Natação e fôlego', [['Natação: tiros de 25 metros (metros)', 6, 25, null, 45], ['Natação: série de 100 metros (metros)', 4, 100, null, 60], ['Natação: nado contínuo (minutos)', 1, 10]]),
      dia('B · Força geral', [['Barra fixa', 4, 5, null, 90], ['Flexão de braço', 4, 12, null, 60], ['Mergulho nas paralelas', 3, 8, null, 75], ['Agachamento goblet', 3, 12, null, 75]]),
      dia('C · Corrida', [['Corrida contínua moderada (minutos)', 1, 25, 'continuo'], ['Tiros de 200 m (metros)', 6, 200, 'intervalado', 60], ...ALONG_PERNAS]),
      dia('D · Força prática', [['Caminhada do fazendeiro (metros)', 4, 30], ['Carregada de sandbag no ombro (metros)', 4, 20], ['Empurrar trenó (metros)', 4, 20, 'explosivo', 90], ['Prancha abdominal (segundos)', 3, 45, 'isometria', 45]]),
    ]),

  // ===== Avançado =====
  prog('f:taf:avancado:alto-rendimento', 'Concurso (TAF): nota máxima nas provas (5x) · avançado', 'taf', 'avancado', 12,
    'Cinco dias para quem já passa do mínimo e quer a nota máxima em concursos que pontuam o desempenho. Volume alto de barra, flexão e abdominal e corrida de qualidade.', [
      dia('A · Barra', [['Barra fixa', 6, 6, null, 90], ['Barra fixa pegada neutra', 3, 6, null, 90], ['Pendurado na barra (segundos)', 3, 30, 'isometria', 60], ['Remada com barra pegada supinada', 3, 8, null, 90]]),
      dia('B · Corrida intervalada', [['Tiros de 1 km (metros)', 5, 1000, 'intervalado', 120], ['Shuttle run 5-10-5', 4, 3, null, 75]]),
      dia('C · Flexão e abdominal', [['Flexão de braço', 5, 20, null, 60], ['Flexão diamante', 3, 10, null, 60], ['Abdominal supra', 4, 30, null, 45], ['Prancha com elevação de perna (segundos)', 3, 30, 'isometria', 45]]),
      dia('D · Limiar', [['Corrida no limiar (tempo run, minutos)', 1, 25], ['Agachamento com barra', 3, 8, null, 90], ['Panturrilha em pé', 3, 15, null, 45]]),
      dia('E · Ritmo de prova', [['Corrida em ritmo de prova (minutos)', 1, 12, 'ritmoprova'], ['Corrida de recuperação (minutos)', 1, 10], ...ALONG_PERNAS]),
    ]),
  prog('f:taf:avancado:simulado', 'Concurso (TAF): simulados e afinação (3x) · avançado', 'taf', 'avancado', 6,
    'Para as últimas semanas antes da prova: um dia de simulado de força, um de corrida e um de recuperação ativa. Menos volume, a mesma intensidade.', [
      dia('A · Simulado de força', [['Barra fixa', 3, 8, null, 120], ['Flexão de braço', 3, 25, null, 90], ['Abdominal supra', 3, 25, null, 90]]),
      dia('B · Simulado de corrida', [AQUEC_CORRIDA, ['Corrida em ritmo de prova (minutos)', 1, 12, 'ritmoprova'], ['Shuttle run 5-10-5', 4, 3, null, 90]]),
      dia('C · Recuperação ativa', [['Trote regenerativo (minutos)', 1, 20], ['Sequência de mobilidade de quadril (minutos)', 1, 5], ['Sequência de alongamento de pernas (minutos)', 1, 5]]),
    ]),
  prog('f:taf:avancado:forca-resistencia', 'Concurso (TAF): força-resistência de barra, flexão e abdominal (4x) · avançado', 'taf', 'avancado', 8,
    'Volume alto de repetições submáximas nas provas de força, com corrida intervalada e contínua para manter o fôlego em dia.', [
      dia('A · Barra', [['Barra fixa', 5, 6, null, 90], ['Barra fixa supinada (chin-up)', 3, 6, null, 90], ['Remada com barra pegada supinada', 3, 8, null, 90], ['Pegada com toalha na barra (segundos)', 3, 20, 'isometria', 60]]),
      dia('B · Flexão', [['Flexão de braço', 5, 20, null, 60], ['Flexão diamante', 3, 10, null, 60], ['Mergulho nas paralelas', 3, 8, null, 75], ['Flexão com pés elevados', 3, 10, null, 60]]),
      dia('C · Abdominal', [['Abdominal supra', 4, 30, null, 45], ['Elevação de joelhos suspenso', 3, 12, null, 60], ['Prancha com elevação de perna (segundos)', 3, 30, 'isometria', 45], ['Abdominal bicicleta', 3, 20, null, 45]]),
      dia('D · Corrida', [['Corrida intervalada na esteira (minutos)', 1, 20, 'intervalado'], ['Corrida contínua moderada (minutos)', 1, 20, 'continuo'], ...ALONG_PERNAS]),
    ]),
];

const programasPublicos = () => [...JOVENS, ...IDOSOS, ...PERFORMANCE, ...TAF];

module.exports = { programasPublicos };
