// Programas prontos de musculação e condicionamento: 12 para cada nível e objetivo.
// São montados a partir de estruturas de treino (full body, ABC, PPL...) e de listas de exercícios por
// grupo muscular. Cada objetivo muda séries, repetições, descanso e método; cada nível, o volume.
// Todo exercício citado aqui precisa existir na biblioteca (um teste confere).

const { unidadeDoNome } = require('../unidades');
const emSegundos = (nome) => unidadeDoNome(nome) === 'seg';

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const ROTULO_NIVEL = { iniciante: 'iniciante', intermediario: 'intermediário', avancado: 'avançado' };

// ---------- listas de exercícios (por nível quando o nível muda o exercício) ----------
const L = (ini, int, ava) => [ini, int || ini, ava || int || ini];
const POOLS = {
  PEITO_COMP: L(['Supino na máquina', 'Supino inclinado na máquina', 'Supino reto com halteres', 'Flexão de braço'], ['Supino reto com barra', 'Supino inclinado com halteres', 'Supino convergente (chest press articulado)', 'Supino inclinado com barra'], ['Supino reto com barra', 'Supino inclinado com barra', 'Supino declinado', 'Supino com pegada neutra e halteres']),
  PEITO_ISO: L(['Peck deck (voador)', 'Crucifixo na máquina articulada', 'Crossover na polia'], ['Crucifixo com halteres', 'Crossover baixo-alto na polia', 'Peck deck (voador)', 'Crossover alto-baixo na polia'], ['Crossover baixo-alto na polia', 'Crucifixo com halteres', 'Crossover alto-baixo na polia', 'Pullover com halter']),
  COSTAS_VERT: L(['Puxada frontal', 'Puxada articulada (máquina)', 'Barra fixa assistida (máquina)'], ['Puxada frontal', 'Puxada supinada', 'Puxada com triângulo', 'Barra fixa'], ['Barra fixa', 'Barra fixa pegada neutra', 'Puxada supinada', 'Puxada unilateral na polia']),
  COSTAS_HORIZ: L(['Remada baixa na polia', 'Remada na máquina', 'Remada baixa articulada'], ['Remada curvada com barra', 'Remada unilateral com halter', 'Remada alta articulada (high row)', 'Remada T (barra T)'], ['Remada curvada com barra', 'Remada T (barra T)', 'Remada com barra pegada supinada', 'Remada apoiada no peito com halteres']),
  COSTAS_ISO: L(['Pulldown com braços retos', 'Face pull'], ['Pulldown com braços retos', 'Remada unilateral na polia', 'Face pull']),
  OMBRO_COMP: L(['Desenvolvimento na máquina', 'Desenvolvimento com halteres'], ['Desenvolvimento com halteres', 'Desenvolvimento Arnold', 'Desenvolvimento no smith'], ['Desenvolvimento militar com barra', 'Desenvolvimento Arnold', 'Landmine press']),
  OMBRO_LAT: L(['Elevação lateral', 'Elevação lateral na máquina', 'Elevação lateral na polia'], ['Elevação lateral', 'Elevação lateral na polia', 'Elevação lateral inclinada com halter']),
  OMBRO_POST: L(['Crucifixo inverso na máquina', 'Face pull'], ['Crucifixo inverso', 'Crucifixo inverso na máquina', 'Face pull']),
  TRAP: L(['Encolhimento com halteres']),
  BICEPS: L(['Rosca direta com barra', 'Rosca alternada com halteres', 'Rosca na polia'], ['Rosca direta com barra', 'Rosca martelo', 'Rosca scott', 'Rosca inclinada com halteres'], ['Rosca scott', 'Rosca inclinada com halteres', 'Rosca concentrada', 'Rosca spider', 'Rosca martelo']),
  TRICEPS: L(['Tríceps corda na polia', 'Tríceps na polia com barra reta', 'Tríceps na máquina (extensão sentado)'], ['Tríceps corda na polia', 'Tríceps testa', 'Tríceps francês na polia (corda)', 'Tríceps unilateral na polia'], ['Supino fechado', 'Tríceps testa', 'Tríceps francês com halter', 'Mergulho nas paralelas', 'Tríceps unilateral na polia']),
  QUAD_COMP: L(['Leg press 45°', 'Agachamento goblet', 'Agachamento no smith', 'Agachamento com halteres'], ['Agachamento com barra', 'Leg press 45°', 'Hack machine', 'Agachamento búlgaro'], ['Agachamento com barra', 'Agachamento frontal com barra', 'Agachamento pêndulo (pendulum squat)', 'Agachamento búlgaro', 'Hack machine']),
  QUAD_ISO: L(['Cadeira extensora', 'Leg press horizontal'], ['Cadeira extensora', 'Cadeira extensora unilateral', 'Leg press unilateral']),
  PERNA_UNI: L(['Afundo com halteres', 'Subida no banco (step-up)', 'Passada (avanço)'], ['Afundo reverso com halteres', 'Passada (avanço)', 'Subida no banco (step-up)', 'Agachamento búlgaro'], ['Agachamento búlgaro', 'Afundo lateral', 'Afundo reverso com halteres', 'Cossack squat']),
  POST_COMP: L(['Stiff com halteres', 'Levantamento terra romeno'], ['Levantamento terra romeno', 'Stiff com barra', 'Stiff com halteres'], ['Levantamento terra romeno', 'Levantamento terra', 'Stiff unilateral com halter', 'Good morning com barra']),
  POST_ISO: L(['Mesa flexora', 'Cadeira flexora'], ['Mesa flexora', 'Cadeira flexora', 'Cadeira flexora unilateral'], ['Mesa flexora em pé', 'Cadeira flexora unilateral', 'Nórdica (Nordic hamstring)']),
  GLU_COMP: L(['Elevação pélvica', 'Ponte de glúteos', 'Hip thrust na máquina'], ['Hip thrust com barra', 'Agachamento sumô', 'Elevação pélvica', 'Hip thrust na máquina'], ['Hip thrust com barra', 'Hip thrust unilateral', 'Agachamento sumô', 'Levantamento terra sumô']),
  GLU_ISO: L(['Cadeira abdutora', 'Coice na polia', 'Glúteo na máquina (kickback)', 'Extensão de quadril em quatro apoios'], ['Coice na polia', 'Cadeira abdutora', 'Glúteo na máquina (kickback)', 'Ponte de glúteos unilateral', 'Caminhada lateral com mini band']),
  PANT: L(['Panturrilha em pé', 'Panturrilha sentado', 'Panturrilha no leg press'], ['Panturrilha em pé', 'Panturrilha sentado', 'Panturrilha em pé na máquina', 'Panturrilha no leg press'], ['Panturrilha em pé na máquina', 'Panturrilha unilateral com halter', 'Panturrilha burrinho', 'Panturrilha sentado']),
  ABS: L(['Prancha abdominal (segundos)', 'Abdominal supra', 'Abdominal bicicleta', 'Abdominal infra no solo (reverso)'], ['Abdominal na polia (crunch com corda)', 'Abdominal bicicleta', 'Abdominal infra (elevação de pernas)', 'Abdominal na máquina', 'Prancha abdominal (segundos)'], ['Elevação de pernas no apoio (cadeira romana)', 'Abdominal canivete (V-up)', 'Roda abdominal', 'Abdominal na polia (crunch com corda)', 'Hollow hold (segundos)']),
  CORE: L(['Dead bug', 'Bird dog', 'Prancha lateral (segundos)'], ['Pallof press', 'Prancha lateral (segundos)', 'Dead bug', 'Prancha com toque no ombro'], ['Pallof press', 'Lenhador na polia (wood chop)', 'Prancha com elevação de perna (segundos)', 'Hollow hold (segundos)']),
  LOMBAR: L(['Superman (extensão lombar no solo)', 'Bird dog', 'Hiperextensão lombar']),
  // Máquinas modernas
  PEITO_MAQ: L(['Supino na máquina', 'Supino inclinado na máquina', 'Supino convergente (chest press articulado)', 'Peck deck (voador)', 'Crucifixo na máquina articulada']),
  COSTAS_MAQ_V: L(['Puxada articulada (máquina)', 'Puxada frontal', 'Barra fixa assistida (máquina)', 'Puxada com triângulo']),
  COSTAS_MAQ_H: L(['Remada na máquina', 'Remada baixa articulada', 'Remada alta articulada (high row)', 'Remada baixa na polia']),
  OMBRO_MAQ: L(['Desenvolvimento na máquina', 'Elevação lateral na máquina', 'Crucifixo inverso na máquina']),
  QUAD_MAQ: L(['Leg press 45°', 'Hack machine', 'Agachamento pêndulo (pendulum squat)', 'Leg press horizontal', 'Agachamento em V (V-squat)']),
  POST_MAQ: L(['Mesa flexora', 'Cadeira flexora', 'Mesa flexora em pé', 'Cadeira flexora unilateral']),
  GLU_MAQ: L(['Hip thrust na máquina', 'Glúteo na máquina (kickback)', 'Cadeira abdutora', 'Hiperextensão reversa (reverse hyper)']),
  BICEPS_MAQ: L(['Rosca scott na máquina', 'Rosca na polia']),
  TRICEPS_MAQ: L(['Tríceps na máquina (extensão sentado)', 'Tríceps corda na polia', 'Tríceps na polia com barra reta']),
  ABS_MAQ: L(['Abdominal na máquina', 'Abdominal na polia (crunch com corda)', 'Pallof press']),
  PANT_MAQ: L(['Panturrilha em pé na máquina', 'Panturrilha sentado', 'Panturrilha no leg press']),
  // Em casa, com halteres e o peso do corpo
  PEITO_CASA: L(['Flexão de braço', 'Flexão com pés elevados', 'Supino reto com halteres', 'Flexão diamante']),
  COSTAS_CASA: L(['Remada unilateral com halter', 'Remada invertida', 'Remada apoiada no peito com halteres', 'Superman (extensão lombar no solo)']),
  OMBRO_CASA: L(['Desenvolvimento com halteres', 'Elevação lateral', 'Flexão pike (ombros)', 'Crucifixo inverso']),
  PERNA_CASA: L(['Agachamento goblet', 'Agachamento búlgaro', 'Afundo com halteres', 'Agachamento com halteres', 'Afundo lateral']),
  POST_CASA: L(['Stiff com halteres', 'Ponte de glúteos unilateral', 'Stiff unilateral com halter']),
  GLU_CASA: L(['Ponte de glúteos', 'Elevação de quadril com pé no banco', 'Hip thrust unilateral']),
  BRACO_CASA: L(['Rosca alternada com halteres', 'Tríceps francês com halter', 'Rosca martelo', 'Tríceps coice', 'Mergulho no banco']),
  // Levantamentos básicos
  LIFT_AGACH: L(['Agachamento goblet'], ['Agachamento com barra'], ['Agachamento com barra', 'Agachamento frontal com barra']),
  LIFT_SUPINO: L(['Supino reto com halteres'], ['Supino reto com barra'], ['Supino reto com barra', 'Supino inclinado com barra']),
  LIFT_TERRA: L(['Levantamento terra romeno'], ['Levantamento terra romeno', 'Levantamento terra com trap bar'], ['Levantamento terra', 'Levantamento terra com trap bar', 'Levantamento terra sumô']),
  LIFT_PUXADA: L(['Puxada frontal'], ['Barra fixa', 'Remada curvada com barra'], ['Barra fixa', 'Remada com barra pegada supinada']),
  LIFT_DESENV: L(['Desenvolvimento com halteres'], ['Desenvolvimento com halteres', 'Desenvolvimento militar com barra'], ['Desenvolvimento militar com barra', 'Landmine press']),
  // Condicionamento e funcional
  F_PERNAS: L(['Agachamento goblet', 'Agachamento com salto', 'Afundo reverso com halteres', 'Subida no banco (step-up)', 'Agachamento sumô']),
  F_EMPURRAR: L(['Flexão de braço', 'Flexão com pés elevados', 'Desenvolvimento com halteres', 'Thruster com halteres', 'Flexão no TRX']),
  F_PUXAR: L(['Remada invertida', 'Remada unilateral com halter', 'Remada no TRX', 'Remada com kettlebell em prancha', 'Superman (extensão lombar no solo)']),
  F_CORE: L(['Prancha abdominal (segundos)', 'Mountain climber', 'Abdominal bicicleta', 'Dead bug', 'Russian twist', 'Prancha com toque no ombro', 'Hollow hold (segundos)']),
  F_CARDIO: L(['Polichinelo', 'Burpee', 'Kettlebell swing', 'Joelho alto (corrida estacionária)', 'Battle rope (cordas navais)', 'Arremesso de medicine ball', 'Agachamento com arremesso de bola (wall ball)', 'Arremesso de kettlebell (swing americano)']),
  F_CARRY: L(['Caminhada do fazendeiro (metros)', 'Caminhada com peso em uma mão (suitcase carry)']),
  F_POT: L(['Agachamento com salto', 'Salto no caixote (box jump)', 'Salto lateral (skater jump)', 'Salto horizontal (broad jump)', 'Arremesso de medicine ball', 'Salto vertical com contramovimento']),
  KB: L(['Kettlebell swing', 'Agachamento goblet', 'Desenvolvimento com kettlebell', 'Turkish get-up', 'Remada com kettlebell em prancha', 'Arremesso de kettlebell (swing americano)', 'Caminhada com peso em uma mão (suitcase carry)']),
  CALIS: L(['Flexão de braço', 'Barra fixa assistida (máquina)', 'Mergulho no banco', 'Remada invertida', 'Agachamento livre', 'Elevação de joelhos suspenso', 'Flexão diamante', 'Afundo reverso com halteres'], ['Flexão de braço', 'Barra fixa', 'Mergulho nas paralelas', 'Remada invertida', 'Agachamento pistol assistido', 'Elevação de pernas no apoio (cadeira romana)', 'Flexão com pés elevados', 'Barra fixa pegada neutra']),
  CARDIO_LISS: L(['Esteira: caminhada inclinada (minutos)', 'Bicicleta ergométrica (minutos)', 'Elíptico (minutos)', 'Simulador de escada (minutos)', 'Remo ergométrico (minutos)', 'Esteira: caminhada rápida (minutos)']),
  CARDIO_HIIT: L(['Bicicleta ergométrica (minutos)', 'Esteira: caminhada inclinada (minutos)', 'Remo ergométrico (minutos)'], ['Assault bike (minutos)', 'Corrida intervalada na esteira (minutos)', 'Remo ergométrico (minutos)', 'Ski erg (minutos)', 'Pular corda com salto duplo (minutos)']),
  MOB: L(['Gato-camelo', 'Mobilidade de quadril (90/90)', 'Rotação torácica (livro aberto)', 'Alongamento de peitoral na parede', 'Alongamento de posterior de coxa', 'Alongamento de quadríceps', 'Postura da criança', 'Cachorro olhando para baixo', 'Mobilidade de ombro com bastão', 'Agachamento profundo (mobilidade)', 'Mobilidade de tornozelo', 'Alongamento de glúteo (figura 4)', 'Cobra (extensão de coluna)']),
  EQUIL: L(['Equilíbrio unipodal (segundos)', 'Subida no banco (step-up)', 'Stiff unilateral com halter', 'Afundo reverso com halteres', 'Bird dog', 'Agachamento isométrico na parede']),
  JOELHO: L(['Agachamento isométrico na parede', 'Ponte de glúteos', 'Clamshell com elástico (concha)', 'Caminhada lateral com mini band', 'Subida no banco (step-up)', 'Cadeira extensora', 'Mesa flexora', 'Panturrilha em pé']),
  OMBRO_SAUDE: L(['Face pull', 'Crucifixo inverso', 'Remada baixa na polia', 'Rotação torácica (livro aberto)', 'Mobilidade de ombro com bastão', 'Elevação lateral', 'Remada na máquina']),

  // Foco muscular, gênero e implementos (modelos por foco: feminino, glúteos, abdômen, peito, costas, PHUL/PHAT, Hyrox, endurance)
  PEITO_FOCO: L(['Supino inclinado na máquina', 'Supino reto com halteres', 'Flexão de braço', 'Supino convergente (chest press articulado)'], ['Supino reto com barra', 'Supino inclinado com halteres', 'Supino reto com pausa', 'Supino declinado com halteres', 'Mergulho nas paralelas'], ['Supino reto com pausa', 'Supino inclinado com barra', 'Supino declinado com halteres', 'Supino com pegada neutra e halteres', 'Supino com halteres e pegada fechada (squeeze press)']),
  PEITO_ISO_FOCO: L(['Peck deck (voador)', 'Crucifixo na máquina articulada', 'Crossover na polia'], ['Crucifixo inclinado com halteres', 'Crossover baixo-alto na polia', 'Crossover no banco inclinado na polia'], ['Crucifixo inclinado com halteres', 'Crossover alto-baixo na polia', 'Crossover no banco inclinado na polia', 'Pullover com halter']),
  COSTAS_FOCO_V: L(['Puxada frontal', 'Puxada articulada (máquina)', 'Barra fixa assistida (máquina)'], ['Puxada com pegada neutra estreita', 'Barra fixa', 'Puxada supinada', 'Puxada com triângulo'], ['Barra fixa com peso', 'Barra fixa pegada aberta', 'Puxada com pegada neutra estreita', 'Barra fixa pegada neutra']),
  COSTAS_FOCO_H: L(['Remada baixa na polia', 'Remada na máquina', 'Remada baixa articulada'], ['Remada unilateral na polia em pé', 'Remada Pendlay', 'Remada T (barra T)', 'Remada apoiada no peito com halteres'], ['Remada Pendlay', 'Remada Meadows (landmine)', 'Remada T (barra T)', 'Remada com barra pegada supinada']),
  COSTAS_DET: L(['Pulldown com braços retos', 'Face pull'], ['Pulldown com corda', 'Face pull com elástico', 'Crucifixo inverso na polia'], ['Pulldown com corda', 'Crucifixo inverso na polia', 'Face pull']),
  OMBRO_PH: L(['Desenvolvimento com halteres', 'Desenvolvimento na máquina'], ['Desenvolvimento com halteres', 'Desenvolvimento Arnold', 'Desenvolvimento no smith'], ['Desenvolvimento militar com barra', 'Push press', 'Landmine press']),
  OMBRO_LAT2: L(['Elevação lateral', 'Elevação lateral na máquina'], ['Elevação lateral na polia atrás do corpo', 'Elevação lateral inclinada com halter', 'Elevação lateral'], ['Elevação lateral deitado de lado', 'Elevação lateral na polia atrás do corpo', 'Elevação lateral inclinada com halter']),
  BICEPS_V: L(['Rosca direta com barra W', 'Rosca com elástico', 'Rosca alternada com halteres'], ['Rosca Bayesian na polia', 'Rosca Zottman', 'Rosca inclinada com halteres', 'Rosca direta com barra W'], ['Rosca Bayesian na polia', 'Rosca spider', 'Rosca martelo na corda', 'Rosca Zottman']),
  TRICEPS_V: L(['Extensão de tríceps com elástico', 'Tríceps corda na polia', 'Supino fechado com halteres'], ['Extensão de tríceps acima da cabeça na polia', 'Tríceps na polia com pegada supinada', 'Extensão de tríceps unilateral com halter'], ['Extensão de tríceps acima da cabeça na polia', 'JM press', 'Tríceps na polia com pegada supinada', 'Mergulho nas paralelas com pausa']),
  QUAD_V: L(['Leg press com pés baixos', 'Agachamento goblet', 'Agachamento com halteres'], ['Agachamento com pausa de três segundos', 'Hack machine', 'Agachamento com calcanhares elevados', 'Leg press com pés baixos'], ['Agachamento Zercher', 'Agachamento com pausa de três segundos', 'Agachamento frontal com barra', 'Agachamento pêndulo (pendulum squat)']),
  UNI_V: L(['Passada caminhando com halteres', 'Subida lateral no banco (lateral step-up)', 'Afundo reverso com halteres'], ['Afundo com pé da frente elevado', 'Passada caminhando com halteres', 'Agachamento búlgaro'], ['Afundo com pé da frente elevado', 'Agachamento búlgaro', 'Cossack squat']),
  POST_V: L(['Flexora com bola suíça', 'Stiff com halteres', 'Mesa flexora'], ['Flexora com deslizador (slider leg curl)', 'Levantamento terra romeno', 'Stiff unilateral com halter'], ['Levantamento terra com déficit', 'Levantamento terra com pausa', 'Nórdica (Nordic hamstring)', 'Levantamento terra romeno unilateral com kettlebell']),
  GLU_FEM_COMP: L(['Hip thrust na máquina', 'Elevação pélvica', 'Ponte de sapo (frog pump)'], ['Hip thrust com barra', 'Hip thrust com pausa', 'Hip thrust com mini band', 'Agachamento sumô'], ['Hip thrust com pausa', 'Hip thrust unilateral com halter', 'Levantamento terra sumô', 'Passada longa focada em glúteos']),
  GLU_FEM_ISO: L(['Glúteo na máquina (kickback)', 'Coice na polia em pé com tornozeleira', 'Cadeira abdutora', 'Hidrante (fire hydrant) com elástico'], ['Pull-through na polia', 'Coice na polia em pé com tornozeleira', 'Abdução de quadril na polia em pé', 'Cadeira abdutora'], ['Pull-through na polia', 'Abdução de quadril na polia em pé', 'Hiperextensão reversa (reverse hyper)', 'Coice na polia em pé com tornozeleira']),
  GLU_CASA2: L(['Ponte de glúteos', 'Ponte de sapo (frog pump)', 'Hidrante (fire hydrant) com elástico', 'Clamshell com elástico (concha)', 'Elevação de quadril com pé no banco', 'Caminhada lateral com mini band', 'Ponte de glúteos com marcha']),
  ABD_FOCO: L(['Abdominal supra', 'Abdominal bicicleta', 'Elevação de pernas deitado', 'Abdominal reverso com elevação de quadril'], ['Abdominal reverso com elevação de quadril', 'Abdominal na polia (crunch com corda)', 'Abdominal oblíquo (crunch lateral)', 'Elevação de pernas deitado', 'Abdominal na máquina'], ['Elevação de pernas no apoio (cadeira romana)', 'Abdominal canivete (V-up)', 'Roda abdominal', 'Abdominal na polia (crunch com corda)', 'Limpador de para-brisa (windshield wipers)']),
  CORE_FOCO: L(['Dead bug', 'Bird dog', 'Prancha lateral (segundos)', 'Pallof press ajoelhado'], ['Pallof press', 'Prancha com arrasto de anilha', 'Dead bug com elástico', 'Prancha lateral com elevação de perna (segundos)', 'Prancha RKC (segundos)'], ['Pallof press', 'Prancha RKC (segundos)', 'Hollow hold (segundos)', 'Lenhador na polia (wood chop)', 'L-sit (segundos)']),
  IMPL_PERNAS: L(['Agachamento com sandbag', 'Agachamento goblet', 'Afundo com sandbag no ombro', 'Subida no banco (step-up)'], ['Afundo com sandbag no ombro', 'Agachamento com sandbag', 'Kettlebell swing com uma mão', 'Agachamento búlgaro'], ['Afundo com sandbag no ombro', 'Agachamento Zercher', 'Kettlebell swing com uma mão', 'Agachamento landmine (landmine squat)']),
  IMPL_POT: L(['Kettlebell swing', 'Arremesso de medicine ball no chão (slam ball)', 'Passe de medicine ball na parede', 'Arremesso de kettlebell (swing americano)'], ['Kettlebell clean', 'Sandbag clean', 'Slam ball com rotação', 'Kettlebell swing com uma mão'], ['Kettlebell snatch', 'Sandbag ao ombro (shouldering)', 'Kettlebell clean and press', 'Virada de pneu (tire flip)', 'Power clean']),
  IMPL_FORCA: L(['Desenvolvimento com kettlebell', 'Remada com kettlebell em prancha', 'Carregada com kettlebells em rack (metros)', 'Thruster com halteres'], ['Thruster com sandbag', 'Thruster com kettlebell', 'Remada com kettlebell em prancha', 'Carregada de sandbag no ombro (metros)'], ['Thruster com sandbag', 'Thruster com kettlebell', 'Carregada de sandbag no ombro (metros)', 'Marreta no pneu (sledgehammer)']),
  IMPL_CORE: L(['Dead bug', 'Pallof press com elástico', 'Prancha com arrasto (segundos)', 'Caminhada com peso em uma mão (suitcase carry)'], ['Kettlebell windmill', 'Rotação com medicine ball na parede', 'Arremesso lateral de medicine ball', 'Caminhada com peso em uma mão (suitcase carry)'], ['Kettlebell windmill', 'Turkish get-up', 'Arremesso lateral de medicine ball', 'Carregada com barra em rack (metros)']),
  IMPL_CARD: L(['Battle rope (cordas navais)', 'Burpee', 'Corda de pular (minutos)', 'Polichinelo'], ['Batida de corda naval (battle rope slam)', 'Remada com corda naval alternada (minutos)', 'Ski erg (minutos)', 'Burpee com flexão'], ['Assault bike (minutos)', 'Ski erg (minutos)', 'Batida de corda naval (battle rope slam)', 'Pular corda com salto duplo (minutos)']),
  TRX_PUSH: L(['Flexão no TRX', 'Flexão inclinada (mãos elevadas)', 'Flexão com elástico nas costas', 'Flexão escapular (scapular push-up)']),
  TRX_PULL: L(['Remada no TRX', 'Remada invertida', 'Remada com elástico', 'Elevação em Y no TRX', 'Face pull com elástico']),
  TRX_LEG: L(['Agachamento no TRX', 'Avanço com TRX', 'Flexão de pernas no TRX (hamstring curl)', 'Agachamento búlgaro', 'Ponte de glúteos unilateral']),
  TRX_CORE: L(['Prancha com arrasto (segundos)', 'Dead bug com elástico', 'Pallof press com elástico', 'Mountain climber', 'Prancha na bola suíça (segundos)']),
  // Hyrox: corridas de 1 km entre estações de esforço (ergômetros, trenó, burpee, remo, carregadas, avanços e wall ball)
  HX_RUN: L(['Corrida de 1 km em ritmo de prova (metros)', 'Corrida comprometida: tiros após estação (minutos)']),
  HX_ERG: L(['Ski erg em distância (metros)', 'Remo ergométrico em distância (metros)']),
  HX_SLED: L(['Empurrar trenó (metros)', 'Puxar trenó pesado com corda (metros)', 'Puxar trenó de costas (metros)']),
  HX_STAT: L(['Burpee com salto à frente (metros)', 'Avanço com sandbag (metros)', 'Agachamento com arremesso de bola (wall ball)', 'Caminhada do fazendeiro (metros)']),
  // Endurance: base aeróbica, ritmo e treino longo
  END_Z2: L(['Trote regenerativo (minutos)', 'Remo em zona 2 (minutos)', 'Pedal de base em zona 2 (minutos)', 'Elíptico (minutos)', 'Caminhada com mochila (rucking, minutos)', 'Natação: nado contínuo (minutos)']),
  END_RITMO: L(['Tempo run: corrida em ritmo moderado (minutos)', 'Corrida progressiva (minutos)', 'Fartlek (minutos)', 'Intervalos no limiar no pedal (minutos)']),
  END_LONGO: L(['Corrida longa (minutos)', 'Pedal longo de resistência (minutos)', 'Caminhada com mochila (rucking, minutos)', 'Remo em zona 2 (minutos)']),
};

// Tipo do exercício no treino: C principal, S secundário, I isolado, A abdômen e core, F funcional, M mobilidade, K cardio.
const TIPO = {
  PEITO_COMP: 'C', COSTAS_VERT: 'C', OMBRO_COMP: 'C', QUAD_COMP: 'C', GLU_COMP: 'C', LIFT_AGACH: 'C', LIFT_SUPINO: 'C', LIFT_TERRA: 'C', LIFT_PUXADA: 'C', LIFT_DESENV: 'S',
  PEITO_MAQ: 'C', COSTAS_MAQ_V: 'C', OMBRO_MAQ: 'S', QUAD_MAQ: 'C', GLU_MAQ: 'C', PEITO_CASA: 'C', PERNA_CASA: 'C',
  COSTAS_HORIZ: 'S', PERNA_UNI: 'S', POST_COMP: 'S', COSTAS_MAQ_H: 'S', POST_MAQ: 'I', COSTAS_CASA: 'S', OMBRO_CASA: 'S', POST_CASA: 'S', GLU_CASA: 'S',
  PEITO_ISO: 'I', COSTAS_ISO: 'I', OMBRO_LAT: 'I', OMBRO_POST: 'I', TRAP: 'I', BICEPS: 'I', TRICEPS: 'I', QUAD_ISO: 'I', POST_ISO: 'I', GLU_ISO: 'I', PANT: 'I',
  BICEPS_MAQ: 'I', TRICEPS_MAQ: 'I', PANT_MAQ: 'I', BRACO_CASA: 'I', OMBRO_SAUDE: 'I',
  ABS: 'A', CORE: 'A', LOMBAR: 'A', ABS_MAQ: 'A',
  F_PERNAS: 'F', F_EMPURRAR: 'F', F_PUXAR: 'F', F_CORE: 'F', F_CARDIO: 'F', F_CARRY: 'F', F_POT: 'F', KB: 'F', CALIS: 'F',
  CARDIO_LISS: 'K', CARDIO_HIIT: 'K', MOB: 'M', EQUIL: 'S', JOELHO: 'S',
  PEITO_FOCO: 'C', PEITO_ISO_FOCO: 'I', COSTAS_FOCO_V: 'C', COSTAS_FOCO_H: 'S', COSTAS_DET: 'I', OMBRO_PH: 'C', OMBRO_LAT2: 'I', BICEPS_V: 'I', TRICEPS_V: 'I',
  QUAD_V: 'C', UNI_V: 'S', POST_V: 'S', GLU_FEM_COMP: 'C', GLU_FEM_ISO: 'I', GLU_CASA2: 'S', ABD_FOCO: 'A', CORE_FOCO: 'A',
  IMPL_PERNAS: 'F', IMPL_POT: 'F', IMPL_FORCA: 'F', IMPL_CORE: 'A', IMPL_CARD: 'F', TRX_PUSH: 'F', TRX_PULL: 'F', TRX_LEG: 'F', TRX_CORE: 'A',
  HX_RUN: 'K', HX_ERG: 'K', HX_SLED: 'F', HX_STAT: 'F', END_Z2: 'Z', END_RITMO: 'K', END_LONGO: 'L',
};

// ---------- estruturas ----------
// Cada dia: [nome, 'SLOT SLOT ...'] (os primeiros são os mais importantes: o nível iniciante usa menos exercícios).
const ESTR = {
  FB3: { nome: 'Corpo todo 3x', modal: 'musculacao', texto: 'Três treinos de corpo inteiro por semana, em dias alternados.', dias: [
    ['Treino A · Corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ OMBRO_LAT TRICEPS ABS CORE'],
    ['Treino B · Corpo todo', 'POST_COMP COSTAS_VERT OMBRO_COMP PEITO_ISO BICEPS PANT ABS'],
    ['Treino C · Corpo todo', 'GLU_COMP PEITO_COMP COSTAS_HORIZ PERNA_UNI TRICEPS BICEPS CORE'],
  ] },
  FB2: { nome: 'Corpo todo 2x', modal: 'musculacao', texto: 'Dois treinos de corpo inteiro por semana: ideal para quem tem pouco tempo.', dias: [
    ['Treino A · Corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_VERT OMBRO_COMP POST_ISO ABS CORE'],
    ['Treino B · Corpo todo', 'POST_COMP COSTAS_HORIZ PEITO_ISO PERNA_UNI OMBRO_LAT BICEPS TRICEPS'],
  ] },
  CURTO3: { nome: 'Treino curto de 45 minutos (3x)', modal: 'musculacao', texto: 'Cinco exercícios por treino, pensados para caber em 45 minutos.', dias: [
    ['Treino A · Corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ ABS CORE'],
    ['Treino B · Corpo todo', 'POST_COMP OMBRO_COMP COSTAS_VERT BICEPS TRICEPS'],
    ['Treino C · Corpo todo', 'GLU_COMP PEITO_COMP COSTAS_HORIZ PERNA_UNI ABS'],
  ] },
  UL4: { nome: 'Superiores e inferiores 4x', modal: 'musculacao', texto: 'Superiores, inferiores, superiores, inferiores: cada músculo trabalha duas vezes por semana.', dias: [
    ['Superiores A', 'PEITO_COMP COSTAS_HORIZ OMBRO_COMP COSTAS_VERT TRICEPS BICEPS ABS'],
    ['Inferiores A', 'QUAD_COMP POST_COMP QUAD_ISO POST_ISO PANT ABS CORE'],
    ['Superiores B', 'COSTAS_VERT PEITO_COMP OMBRO_LAT COSTAS_HORIZ BICEPS TRICEPS OMBRO_POST'],
    ['Inferiores B', 'POST_COMP QUAD_COMP PERNA_UNI GLU_ISO PANT CORE ABS'],
  ] },
  PPL3: { nome: 'Empurrar, puxar e pernas (3x)', modal: 'musculacao', texto: 'Push (peito, ombros e tríceps), Pull (costas e bíceps) e Legs (pernas), em sequência.', dias: [
    ['Push · Empurrar', 'PEITO_COMP OMBRO_COMP PEITO_ISO OMBRO_LAT TRICEPS TRICEPS'],
    ['Pull · Puxar', 'COSTAS_VERT COSTAS_HORIZ COSTAS_ISO OMBRO_POST BICEPS BICEPS'],
    ['Legs · Pernas', 'QUAD_COMP POST_COMP QUAD_ISO POST_ISO GLU_ISO PANT ABS'],
  ] },
  PPL6: { nome: 'Empurrar, puxar e pernas (6x)', modal: 'musculacao', texto: 'O ciclo push, pull e legs duas vezes por semana, com variações de exercícios na segunda volta.', dias: [
    ['Push 1 · Empurrar', 'PEITO_COMP OMBRO_COMP PEITO_ISO OMBRO_LAT TRICEPS TRICEPS'],
    ['Pull 1 · Puxar', 'COSTAS_VERT COSTAS_HORIZ COSTAS_ISO OMBRO_POST BICEPS BICEPS'],
    ['Legs 1 · Pernas', 'QUAD_COMP POST_COMP QUAD_ISO POST_ISO GLU_ISO PANT'],
    ['Push 2 · Empurrar', 'OMBRO_COMP PEITO_COMP OMBRO_LAT PEITO_ISO TRICEPS TRICEPS'],
    ['Pull 2 · Puxar', 'COSTAS_HORIZ COSTAS_VERT OMBRO_POST COSTAS_ISO BICEPS BICEPS'],
    ['Legs 2 · Pernas', 'POST_COMP QUAD_COMP PERNA_UNI POST_ISO PANT ABS'],
  ], v: 1 },
  ABC: { nome: 'ABC clássico', modal: 'musculacao', texto: 'Peito e tríceps, costas e bíceps, pernas e ombros.', dias: [
    ['A · Peito e tríceps', 'PEITO_COMP PEITO_COMP PEITO_ISO TRICEPS TRICEPS'],
    ['B · Costas e bíceps', 'COSTAS_VERT COSTAS_HORIZ COSTAS_HORIZ COSTAS_ISO BICEPS BICEPS'],
    ['C · Pernas e ombros', 'QUAD_COMP POST_COMP OMBRO_COMP QUAD_ISO POST_ISO PANT OMBRO_LAT'],
  ] },
  ABCD: { nome: 'ABCD (4 dias)', modal: 'musculacao', texto: 'Quatro treinos com mais volume por músculo: peito e tríceps, costas e bíceps, pernas, ombros e abdômen.', dias: [
    ['A · Peito e tríceps', 'PEITO_COMP PEITO_COMP PEITO_ISO TRICEPS TRICEPS PEITO_ISO'],
    ['B · Costas e bíceps', 'COSTAS_VERT COSTAS_HORIZ COSTAS_HORIZ COSTAS_ISO BICEPS BICEPS'],
    ['C · Pernas', 'QUAD_COMP QUAD_COMP POST_COMP QUAD_ISO POST_ISO PANT'],
    ['D · Ombros e abdômen', 'OMBRO_COMP OMBRO_LAT OMBRO_POST TRAP ABS ABS'],
  ] },
  ABCDE: { nome: 'ABCDE (um músculo por dia)', modal: 'musculacao', texto: 'Cinco treinos, um grupo muscular em destaque por dia. Exige tempo e boa recuperação.', dias: [
    ['A · Peito', 'PEITO_COMP PEITO_COMP PEITO_COMP PEITO_ISO PEITO_ISO'],
    ['B · Costas', 'COSTAS_VERT COSTAS_VERT COSTAS_HORIZ COSTAS_HORIZ COSTAS_ISO'],
    ['C · Pernas', 'QUAD_COMP QUAD_COMP POST_COMP QUAD_ISO POST_ISO PANT'],
    ['D · Ombros e trapézio', 'OMBRO_COMP OMBRO_COMP OMBRO_LAT OMBRO_LAT OMBRO_POST TRAP'],
    ['E · Braços', 'BICEPS BICEPS BICEPS TRICEPS TRICEPS TRICEPS'],
  ] },
  GLU4: { nome: 'Glúteos e pernas (4x)', modal: 'musculacao', texto: 'Dois dias com foco em glúteos, um de posteriores e um de superiores e core.', dias: [
    ['A · Glúteos', 'GLU_COMP GLU_COMP GLU_ISO GLU_ISO PANT'],
    ['B · Superiores e core', 'COSTAS_VERT PEITO_COMP OMBRO_COMP COSTAS_HORIZ ABS CORE'],
    ['C · Posteriores e glúteos', 'POST_COMP POST_ISO GLU_COMP PERNA_UNI GLU_ISO'],
    ['D · Pernas completas', 'QUAD_COMP PERNA_UNI QUAD_ISO GLU_ISO PANT ABS'],
  ] },
  BRACOS4: { nome: 'Ombros e braços em foco (4x)', modal: 'musculacao', texto: 'Quatro treinos com destaque para ombros, bíceps e tríceps, sem esquecer pernas e costas.', dias: [
    ['A · Ombros e braços', 'OMBRO_COMP OMBRO_LAT BICEPS TRICEPS BICEPS TRICEPS'],
    ['B · Costas e ombros posteriores', 'COSTAS_VERT COSTAS_HORIZ OMBRO_POST BICEPS ABS'],
    ['C · Peito e braços', 'PEITO_COMP PEITO_ISO OMBRO_LAT TRICEPS TRICEPS BICEPS'],
    ['D · Pernas e braços', 'QUAD_COMP POST_COMP PANT BICEPS TRICEPS ABS'],
  ] },
  MAQ3: { nome: 'Máquinas modernas (3x)', modal: 'musculacao', texto: 'Treino feito só em máquinas e polias: seguro para quem está começando e prático em academias cheias.', dias: [
    ['Treino A · Máquinas', 'QUAD_MAQ PEITO_MAQ COSTAS_MAQ_H OMBRO_MAQ TRICEPS_MAQ ABS_MAQ PANT_MAQ'],
    ['Treino B · Máquinas', 'POST_MAQ COSTAS_MAQ_V PEITO_MAQ GLU_MAQ BICEPS_MAQ OMBRO_MAQ ABS_MAQ'],
    ['Treino C · Máquinas', 'QUAD_MAQ COSTAS_MAQ_H PEITO_MAQ POST_MAQ TRICEPS_MAQ BICEPS_MAQ PANT_MAQ'],
  ], v: 1 },
  CASA3: { nome: 'Em casa com halteres (3x)', modal: 'musculacao', texto: 'Treino em casa com halteres, banco e o peso do corpo.', dias: [
    ['Treino A · Em casa', 'PERNA_CASA PEITO_CASA COSTAS_CASA OMBRO_CASA BRACO_CASA ABS'],
    ['Treino B · Em casa', 'POST_CASA COSTAS_CASA PEITO_CASA GLU_CASA BRACO_CASA CORE'],
    ['Treino C · Em casa', 'PERNA_CASA OMBRO_CASA COSTAS_CASA PEITO_CASA BRACO_CASA ABS'],
  ], v: 1 },
  ANTAG3: { nome: 'Peito e costas, ombros e braços, pernas (3x)', modal: 'musculacao', texto: 'Músculos opostos no mesmo treino: peito com costas, ombros com braços e as pernas num dia só.', dias: [
    ['A · Peito e costas', 'PEITO_COMP COSTAS_VERT PEITO_COMP COSTAS_HORIZ PEITO_ISO COSTAS_ISO'],
    ['B · Ombros e braços', 'OMBRO_COMP OMBRO_LAT BICEPS TRICEPS BICEPS TRICEPS'],
    ['C · Pernas', 'QUAD_COMP POST_COMP QUAD_ISO POST_ISO PANT ABS'],
  ] },
  PERNAS4: { nome: 'Pernas em foco (4x)', modal: 'musculacao', texto: 'Dois treinos de pernas e dois de superiores na semana, para quem quer pernas fortes.', dias: [
    ['A · Quadríceps', 'QUAD_COMP QUAD_COMP QUAD_ISO PERNA_UNI PANT'],
    ['B · Superiores', 'PEITO_COMP COSTAS_VERT OMBRO_COMP COSTAS_HORIZ BICEPS TRICEPS'],
    ['C · Posteriores e glúteos', 'POST_COMP POST_ISO GLU_COMP GLU_ISO PANT ABS'],
    ['D · Superiores', 'COSTAS_HORIZ PEITO_COMP OMBRO_LAT TRICEPS BICEPS CORE'],
  ] },
  POSTURA3: { nome: 'Costas e postura (3x)', modal: 'musculacao', texto: 'Fortalece as costas, os ombros posteriores e o core para melhorar a postura de quem passa o dia sentado.', dias: [
    ['A · Costas e postura', 'COSTAS_VERT COSTAS_HORIZ OMBRO_POST COSTAS_ISO CORE LOMBAR'],
    ['B · Pernas e core', 'QUAD_COMP POST_COMP GLU_COMP PERNA_UNI CORE PANT'],
    ['C · Peito, ombros e costas', 'PEITO_COMP OMBRO_COMP COSTAS_HORIZ OMBRO_POST BICEPS ABS'],
  ] },
  SBD3: { nome: 'Agachamento, supino e terra (3x)', modal: 'musculacao', texto: 'Um levantamento principal por dia (agachamento, supino e terra), com exercícios de apoio.', dias: [
    ['A · Agachamento', 'LIFT_AGACH LIFT_PUXADA POST_ISO PANT ABS'],
    ['B · Supino', 'LIFT_SUPINO LIFT_PUXADA OMBRO_LAT TRICEPS CORE'],
    ['C · Terra', 'LIFT_TERRA LIFT_DESENV COSTAS_HORIZ GLU_COMP ABS'],
  ] },
  FORCA5X5: { nome: 'Força 5x5 (A e B alternados)', modal: 'musculacao', texto: 'Dois treinos A e B alternados, 3 vezes por semana, com poucos exercícios e cargas que sobem aos poucos.', dias: [
    ['Treino A', 'LIFT_AGACH LIFT_SUPINO LIFT_PUXADA CORE'],
    ['Treino B', 'LIFT_TERRA LIFT_DESENV COSTAS_HORIZ ABS'],
  ] },
  // Condicionamento
  CIRC3: { nome: 'Circuito funcional (3x)', modal: 'funcional', circuito: true, texto: 'Circuitos de corpo inteiro com pouco descanso entre os exercícios.', dias: [
    ['Circuito A', 'F_PERNAS F_EMPURRAR F_CARDIO F_PUXAR F_CORE F_CARDIO'],
    ['Circuito B', 'F_PERNAS F_PUXAR F_CARDIO F_EMPURRAR F_CORE F_CARRY'],
    ['Circuito C', 'F_PERNAS F_EMPURRAR F_CARDIO F_PUXAR F_CORE F_CARDIO'],
  ] },
  FUNCCASA4: { nome: 'Funcional em casa (4x)', modal: 'funcional', circuito: true, texto: 'Quatro treinos sem academia, com o peso do corpo e poucos materiais.', dias: [
    ['A · Pernas e glúteos', 'F_PERNAS F_PERNAS GLU_CASA F_CARDIO F_CORE'],
    ['B · Empurrar e puxar', 'F_EMPURRAR F_PUXAR F_EMPURRAR F_PUXAR F_CORE'],
    ['C · Cardio e core', 'F_CARDIO F_CARDIO F_CORE F_CORE F_CARDIO'],
    ['D · Corpo todo', 'F_PERNAS F_EMPURRAR F_PUXAR F_CARDIO F_CORE'],
  ], v: 2 },
  HIIT3: { nome: 'Intervalado HIIT (3x)', modal: 'funcional', hiit: true, texto: 'Treinos intervalados curtos e fortes, alternando esforço e recuperação.', dias: [
    ['HIIT A · Pernas', 'F_PERNAS F_CARDIO F_PERNAS F_CARDIO CARDIO_HIIT'],
    ['HIIT B · Corpo todo', 'F_EMPURRAR F_CARDIO F_PUXAR F_CARDIO CARDIO_HIIT'],
    ['HIIT C · Core e cardio', 'F_CORE F_CARDIO F_CORE F_CARDIO CARDIO_HIIT'],
  ] },
  METAB4: { nome: 'Força e metabólico (4x)', modal: 'musculacao', texto: 'Dois treinos de força de corpo inteiro e dois metabólicos com cardio no final.', dias: [
    ['A · Força, corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ POST_COMP ABS CARDIO_LISS'],
    ['B · Metabólico', 'F_PERNAS F_CARDIO F_EMPURRAR F_CARDIO F_PUXAR F_CORE'],
    ['C · Força, corpo todo', 'GLU_COMP COSTAS_VERT OMBRO_COMP PERNA_UNI CORE CARDIO_LISS'],
    ['D · Metabólico', 'F_PERNAS F_PUXAR F_CARDIO F_EMPURRAR F_CARDIO F_CORE'],
  ] },
  KB3: { nome: 'Kettlebell (3x)', modal: 'funcional', circuito: true, texto: 'Treinos com kettlebell: força, potência e condicionamento ao mesmo tempo.', dias: [
    ['A · Kettlebell', 'KB KB KB F_CORE KB'],
    ['B · Kettlebell', 'KB KB F_PERNAS KB F_CORE KB'],
    ['C · Kettlebell', 'KB KB KB F_CARDIO F_CORE KB'],
  ], v: 1 },
  CALIS3: { nome: 'Calistenia (3x)', modal: 'funcional', texto: 'Força com o peso do corpo: empurrar, puxar e agachar com progressões.', dias: [
    ['A · Empurrar', 'CALIS CALIS CALIS CALIS F_CORE'],
    ['B · Puxar e core', 'CALIS CALIS CALIS CALIS F_CORE'],
    ['C · Pernas e core', 'CALIS CALIS F_PERNAS GLU_CASA F_CORE'],
  ], v: 2 },
  TABATA3: { nome: 'Tabata (3x)', modal: 'funcional', hiit: true, texto: 'Blocos de 20 segundos fortes e 10 de descanso, em treinos de uns 25 minutos.', dias: [
    ['Tabata A', 'F_PERNAS F_CARDIO F_EMPURRAR F_CARDIO'],
    ['Tabata B', 'F_CARDIO F_PUXAR F_CARDIO F_CORE'],
    ['Tabata C', 'F_PERNAS F_CARDIO F_CORE F_CARDIO'],
  ] },
  LISSCORE4: { nome: 'Cardio e core (4x)', modal: 'funcional', texto: 'Quatro treinos de cardio contínuo em ritmo leve a moderado, com core e mobilidade.', dias: [
    ['A · Cardio contínuo', 'CARDIO_LISS F_CORE F_CORE MOB'],
    ['B · Cardio e core', 'CARDIO_LISS CARDIO_LISS F_CORE CORE'],
    ['C · Cardio leve', 'CARDIO_LISS F_CORE MOB MOB'],
    ['D · Cardio e glúteos', 'CARDIO_LISS GLU_CASA F_CORE MOB'],
  ] },
  AMRAP3: { nome: 'AMRAP e EMOM (3x)', modal: 'funcional', texto: 'Blocos de tempo: o máximo de voltas possível ou a cada minuto, para medir sua evolução.', dias: [
    ['A · AMRAP de 12 minutos', 'F_PERNAS F_EMPURRAR F_CARDIO F_CORE'],
    ['B · EMOM de 15 minutos', 'F_PUXAR F_PERNAS F_CARDIO F_CORE'],
    ['C · AMRAP de 15 minutos', 'F_PERNAS F_EMPURRAR F_PUXAR F_CARDIO'],
  ] },
  POT3: { nome: 'Potência e agilidade (3x)', modal: 'funcional', texto: 'Saltos, arremessos e movimentos explosivos, com cuidado com a técnica e o descanso.', dias: [
    ['A · Saltos', 'F_POT F_POT F_PERNAS F_CORE'],
    ['B · Arremessos e core', 'F_POT F_EMPURRAR F_PUXAR F_CORE'],
    ['C · Saltos e força', 'F_POT F_POT F_PERNAS F_CORE'],
  ] },
  RESIST3: { nome: 'Resistência muscular (3x)', modal: 'funcional', texto: 'Mais repetições e menos descanso para aguentar mais tempo de esforço.', dias: [
    ['A · Pernas e core', 'F_PERNAS F_PERNAS GLU_CASA F_CORE F_CORE'],
    ['B · Superiores', 'F_EMPURRAR F_PUXAR F_EMPURRAR F_PUXAR F_CORE'],
    ['C · Corpo todo', 'F_PERNAS F_EMPURRAR F_PUXAR F_CARDIO F_CORE'],
  ], v: 1 },
  CIRCFORCA3: { nome: 'Circuito de força (3x)', modal: 'musculacao', circuito: true, texto: 'Circuito com pesos: força e condicionamento no mesmo treino.', dias: [
    ['A · Circuito de força', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ OMBRO_COMP POST_COMP CORE'],
    ['B · Circuito de força', 'GLU_COMP COSTAS_VERT PEITO_COMP PERNA_UNI OMBRO_LAT ABS'],
    ['C · Circuito de força', 'QUAD_COMP COSTAS_HORIZ PEITO_COMP POST_COMP OMBRO_COMP CORE'],
  ] },
  // Saúde e bem-estar
  FB2S: { nome: 'Corpo todo 2x leve', modal: 'musculacao', texto: 'Dois treinos curtos e seguros por semana, com máquinas e movimentos básicos.', dias: [
    ['A · Corpo todo', 'QUAD_MAQ PEITO_MAQ COSTAS_MAQ_H CORE MOB'],
    ['B · Corpo todo', 'GLU_COMP COSTAS_MAQ_V OMBRO_MAQ CORE MOB'],
  ] },
  FB3S: { nome: 'Corpo todo 3x para o dia a dia', modal: 'musculacao', texto: 'Três treinos de corpo inteiro para ganhar força para o dia a dia.', dias: [
    ['A · Corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ CORE MOB'],
    ['B · Corpo todo', 'POST_COMP COSTAS_VERT OMBRO_COMP ABS MOB'],
    ['C · Corpo todo', 'GLU_COMP PEITO_COMP COSTAS_HORIZ CORE MOB'],
  ] },
  MOBFORCA3: { nome: 'Mobilidade e força (3x)', modal: 'musculacao', texto: 'Começa com mobilidade e termina com força: ótimo para soltar o corpo e ganhar amplitude.', dias: [
    ['A · Quadril e pernas', 'MOB MOB QUAD_COMP GLU_COMP CORE'],
    ['B · Coluna e ombros', 'MOB MOB COSTAS_HORIZ OMBRO_POST CORE'],
    ['C · Corpo todo', 'MOB MOB QUAD_COMP COSTAS_VERT PEITO_COMP'],
  ] },
  LONG2: { nome: 'Longevidade (2x)', modal: 'musculacao', texto: 'Dois treinos por semana com máquinas, equilíbrio e mobilidade. Libere com o médico antes de começar.', dias: [
    ['A · Força e equilíbrio', 'QUAD_MAQ PEITO_MAQ COSTAS_MAQ_H EQUIL MOB'],
    ['B · Força e mobilidade', 'GLU_COMP COSTAS_MAQ_V OMBRO_MAQ EQUIL MOB'],
  ] },
  EQUIL3: { nome: 'Equilíbrio e funcional (3x)', modal: 'funcional', texto: 'Treinos para equilíbrio, estabilidade e movimentos do dia a dia.', dias: [
    ['A · Equilíbrio', 'EQUIL EQUIL PERNA_UNI CORE MOB'],
    ['B · Estabilidade', 'EQUIL GLU_COMP COSTAS_HORIZ CORE MOB'],
    ['C · Força funcional', 'EQUIL QUAD_COMP PEITO_COMP COSTAS_VERT MOB'],
  ] },
  LOMBAR3: { nome: 'Core e lombar saudável (3x)', modal: 'musculacao', texto: 'Fortalece abdômen, glúteos e lombar para proteger a coluna.', dias: [
    ['A · Core', 'CORE CORE LOMBAR GLU_COMP MOB'],
    ['B · Glúteos e lombar', 'GLU_COMP LOMBAR CORE POST_COMP MOB'],
    ['C · Core e costas', 'CORE COSTAS_HORIZ LOMBAR ABS MOB'],
  ] },
  CAMINHADA3: { nome: 'Caminhada e força (3x)', modal: 'musculacao', texto: 'Caminhada para o coração e musculação leve para os músculos.', dias: [
    ['A · Caminhada e pernas', 'CARDIO_LISS QUAD_COMP GLU_COMP CORE MOB'],
    ['B · Caminhada e superiores', 'CARDIO_LISS PEITO_COMP COSTAS_HORIZ OMBRO_COMP MOB'],
    ['C · Caminhada e core', 'CARDIO_LISS POST_COMP COSTAS_VERT CORE MOB'],
  ] },
  JOELHO3: { nome: 'Joelhos e quadril fortes (3x)', modal: 'musculacao', texto: 'Fortalecimento para proteger joelhos e quadril. Se sentir dor, pare e fale com seu treinador.', dias: [
    ['A · Joelhos', 'JOELHO JOELHO JOELHO CORE MOB'],
    ['B · Quadril', 'JOELHO GLU_ISO JOELHO CORE MOB'],
    ['C · Pernas e equilíbrio', 'JOELHO EQUIL JOELHO CORE MOB'],
  ], v: 1 },
  OMBRO3: { nome: 'Ombros e escápulas saudáveis (3x)', modal: 'musculacao', texto: 'Fortalece o que estabiliza o ombro: costas, ombros posteriores e core.', dias: [
    ['A · Costas e ombros', 'OMBRO_SAUDE OMBRO_SAUDE COSTAS_HORIZ CORE MOB'],
    ['B · Postura', 'OMBRO_SAUDE COSTAS_VERT OMBRO_SAUDE LOMBAR MOB'],
    ['C · Estabilidade', 'OMBRO_SAUDE OMBRO_SAUDE COSTAS_HORIZ CORE MOB'],
  ], v: 1 },
  MOBDIA5: { nome: 'Mobilidade diária (5x curtos)', modal: 'musculacao', texto: 'Cinco roteiros curtos de mobilidade e alongamento para fazer todo dia.', dias: [
    ['Segunda · Quadril', 'MOB MOB MOB MOB'],
    ['Terça · Coluna', 'MOB MOB MOB MOB'],
    ['Quarta · Ombros', 'MOB MOB MOB MOB'],
    ['Quinta · Pernas', 'MOB MOB MOB MOB'],
    ['Sexta · Corpo todo', 'MOB MOB MOB MOB'],
  ] },
  // ---------- Modelos por foco (gênero, músculo, implementos, Hyrox, endurance) ----------
  FEMFB3: { nome: 'Feminino: corpo todo com ênfase em glúteos (3x)', modal: 'musculacao', texto: 'Três treinos de corpo inteiro com mais volume para glúteos e pernas e superiores em volume moderado.', dias: [
    ['A · Glúteos, costas e abdômen', 'GLU_FEM_COMP QUAD_V COSTAS_FOCO_V PEITO_ISO OMBRO_LAT2 ABD_FOCO'],
    ['B · Posteriores, ombros e core', 'POST_V GLU_FEM_ISO COSTAS_FOCO_H OMBRO_PH TRICEPS_V CORE_FOCO'],
    ['C · Glúteos, unilaterais e braços', 'GLU_FEM_COMP UNI_V GLU_FEM_ISO COSTAS_FOCO_V BICEPS_V ABD_FOCO'],
  ] },
  FEMINF4: { nome: 'Feminino: glúteos e pernas em 3 dias, superiores em 1 (4x)', modal: 'musculacao', texto: 'Três treinos de glúteos e pernas e um de superiores, para quem quer evoluir pernas e glúteos mais rápido.', dias: [
    ['A · Glúteos e posteriores', 'GLU_FEM_COMP POST_V GLU_FEM_ISO POST_ISO PANT'],
    ['B · Superiores', 'COSTAS_FOCO_V PEITO_COMP OMBRO_LAT2 COSTAS_FOCO_H BICEPS_V TRICEPS_V'],
    ['C · Quadríceps e glúteos', 'QUAD_V UNI_V GLU_FEM_COMP QUAD_ISO PANT ABD_FOCO'],
    ['D · Glúteos e core', 'GLU_FEM_COMP GLU_FEM_ISO UNI_V GLU_FEM_ISO CORE_FOCO'],
  ] },
  GLUTEO5: { nome: 'Glúteos em foco (5x)', modal: 'musculacao', texto: 'Quatro treinos com destaque para glúteos (pesado e volume) e um de superiores, com frequência de duas a três vezes por semana.', dias: [
    ['A · Glúteos pesado', 'GLU_FEM_COMP GLU_FEM_COMP POST_V GLU_FEM_ISO'],
    ['B · Superiores', 'COSTAS_FOCO_V OMBRO_PH PEITO_COMP COSTAS_FOCO_H BICEPS_V TRICEPS_V'],
    ['C · Quadríceps e unilaterais', 'QUAD_V UNI_V UNI_V QUAD_ISO PANT'],
    ['D · Glúteos volume', 'GLU_FEM_COMP GLU_FEM_ISO GLU_FEM_ISO GLU_FEM_ISO CORE_FOCO'],
    ['E · Posteriores e core', 'POST_V POST_ISO GLU_FEM_COMP ABD_FOCO CORE_FOCO'],
  ] },
  GLUCASA3: { nome: 'Glúteos em casa com elástico (3x)', modal: 'musculacao', texto: 'Treino de glúteos e pernas em casa, com mini band, o peso do corpo e pouco espaço.', dias: [
    ['A · Glúteos em casa', 'GLU_CASA2 GLU_CASA2 GLU_CASA2 PERNA_CASA CORE'],
    ['B · Glúteos e posteriores', 'GLU_CASA2 POST_CASA GLU_CASA2 GLU_CASA2 ABS'],
    ['C · Pernas e glúteos', 'PERNA_CASA GLU_CASA2 GLU_CASA2 PERNA_CASA CORE'],
  ] },
  ABDCORE3: { nome: 'Abdômen e core em foco (3x)', modal: 'musculacao', texto: 'Core forte e abdômen definido, junto com pernas, costas e glúteos. Não existe queima de gordura só na barriga.', dias: [
    ['A · Core e pernas', 'QUAD_COMP ABD_FOCO CORE_FOCO POST_COMP ABD_FOCO'],
    ['B · Core e superiores', 'COSTAS_HORIZ PEITO_COMP CORE_FOCO ABD_FOCO CORE_FOCO'],
    ['C · Core e glúteos', 'GLU_COMP ABD_FOCO CORE_FOCO LOMBAR ABD_FOCO'],
  ] },
  PEITO4: { nome: 'Peitoral em foco (4x)', modal: 'musculacao', texto: 'Dois treinos de peito por semana (pesado e volume), com costas, ombros e pernas para equilibrar.', dias: [
    ['A · Peito pesado e tríceps', 'PEITO_FOCO PEITO_FOCO PEITO_ISO_FOCO TRICEPS_V'],
    ['B · Costas e bíceps', 'COSTAS_FOCO_V COSTAS_FOCO_H COSTAS_DET BICEPS_V'],
    ['C · Pernas e ombros', 'QUAD_COMP POST_COMP OMBRO_PH OMBRO_LAT2 ABS'],
    ['D · Peito volume e ombros', 'PEITO_FOCO PEITO_ISO_FOCO PEITO_ISO_FOCO OMBRO_LAT2 TRICEPS_V'],
  ] },
  COSTAS4: { nome: 'Costas em foco (4x)', modal: 'musculacao', texto: 'Dois treinos de costas por semana: um de largura (puxadas) e um de espessura (remadas).', dias: [
    ['A · Costas largura e bíceps', 'COSTAS_FOCO_V COSTAS_FOCO_V COSTAS_DET BICEPS_V'],
    ['B · Peito, ombros e tríceps', 'PEITO_COMP OMBRO_PH OMBRO_LAT2 PEITO_ISO_FOCO TRICEPS_V'],
    ['C · Costas espessura e lombar', 'COSTAS_FOCO_H COSTAS_FOCO_H COSTAS_FOCO_V COSTAS_DET LOMBAR'],
    ['D · Pernas e core', 'QUAD_COMP POST_V UNI_V PANT ABD_FOCO'],
  ] },
  PHUL4: { nome: 'Potência e hipertrofia: superior e inferior (PHUL, 4x)', modal: 'musculacao', texto: 'Dois dias pesados (poucas repetições) e dois de volume, superiores e inferiores: cada músculo duas vezes por semana.', dias: [
    ['A · Superior pesado', 'PEITO_FOCO COSTAS_FOCO_H OMBRO_PH COSTAS_FOCO_V BICEPS_V TRICEPS_V', 'pesado'],
    ['B · Inferior pesado', 'QUAD_V POST_V QUAD_ISO POST_ISO PANT', 'pesado'],
    ['C · Superior volume', 'PEITO_ISO_FOCO COSTAS_FOCO_V OMBRO_LAT2 PEITO_COMP BICEPS_V TRICEPS_V', 'volume'],
    ['D · Inferior volume', 'QUAD_COMP UNI_V GLU_COMP POST_ISO PANT ABD_FOCO', 'volume'],
  ] },
  PHAT5: { nome: 'Potência e hipertrofia (PHAT, 5x)', modal: 'musculacao', texto: 'Dois dias pesados e três de volume: força nos básicos e volume alto para ombros, costas, pernas e braços.', dias: [
    ['A · Superior pesado', 'PEITO_FOCO COSTAS_FOCO_H OMBRO_PH COSTAS_FOCO_V BICEPS_V TRICEPS_V', 'pesado'],
    ['B · Inferior pesado', 'QUAD_V POST_V QUAD_ISO PANT', 'pesado'],
    ['C · Costas e ombros volume', 'COSTAS_FOCO_V COSTAS_FOCO_H OMBRO_LAT2 OMBRO_LAT2 COSTAS_DET', 'volume'],
    ['D · Inferior volume', 'QUAD_COMP UNI_V POST_ISO GLU_FEM_ISO PANT', 'volume'],
    ['E · Peito e braços volume', 'PEITO_FOCO PEITO_ISO_FOCO BICEPS_V TRICEPS_V BICEPS_V TRICEPS_V', 'volume'],
  ] },
  FBFREQ4: { nome: 'Corpo todo em alta frequência (4x)', modal: 'musculacao', texto: 'Quatro treinos curtos de corpo inteiro: cada músculo trabalha mais de duas vezes por semana com pouco volume por treino.', dias: [
    ['A · Corpo todo', 'QUAD_COMP PEITO_COMP COSTAS_HORIZ OMBRO_LAT CORE'],
    ['B · Corpo todo', 'POST_COMP COSTAS_VERT OMBRO_COMP BICEPS ABS'],
    ['C · Corpo todo', 'GLU_COMP PEITO_ISO COSTAS_HORIZ TRICEPS CORE'],
    ['D · Corpo todo', 'PERNA_UNI COSTAS_VERT PEITO_COMP OMBRO_LAT ABS'],
  ] },
  IMPL3: { nome: 'Funcional com implementos (3x)', modal: 'funcional', circuito: true, texto: 'Kettlebell, sandbag, medicine ball e corda naval: força, potência e condicionamento com o corpo todo.', dias: [
    ['A · Pernas e potência', 'IMPL_PERNAS IMPL_POT IMPL_FORCA IMPL_CORE IMPL_CARD'],
    ['B · Empurrar, puxar e core', 'IMPL_FORCA IMPL_POT IMPL_PERNAS IMPL_CORE IMPL_CARD'],
    ['C · Corpo todo', 'IMPL_POT IMPL_PERNAS IMPL_FORCA IMPL_CARD IMPL_CORE'],
  ] },
  TRX3: { nome: 'Suspensão e elástico (3x)', modal: 'funcional', texto: 'Treino com TRX, elástico e o peso do corpo: leve nas articulações e fácil de levar para qualquer lugar.', dias: [
    ['A · Pernas e core', 'TRX_LEG TRX_PUSH TRX_PULL TRX_CORE'],
    ['B · Puxar e empurrar', 'TRX_PULL TRX_LEG TRX_PUSH TRX_CORE'],
    ['C · Corpo todo', 'TRX_LEG TRX_PULL TRX_PUSH TRX_CORE TRX_LEG'],
  ] },
  HYROX4: { nome: 'Preparação para Hyrox (4x)', modal: 'funcional', circuito: true, hyrox: true, max: [5, 6, 8], texto: 'Corridas de 1 km entre estações: ergômetros, trenó, burpee, carregadas, avanços e wall ball, como na prova.', dias: [
    ['A · Corrida e ergômetros', 'HX_RUN HX_ERG HX_RUN HX_ERG HX_RUN'],
    ['B · Força de base', 'QUAD_COMP POST_COMP COSTAS_HORIZ PERNA_UNI CORE_FOCO'],
    ['C · Estações', 'HX_SLED HX_STAT HX_SLED HX_STAT HX_STAT'],
    ['D · Simulado', 'HX_RUN HX_ERG HX_RUN HX_SLED HX_RUN HX_STAT HX_RUN HX_STAT'],
  ] },
  ENDUR3: { nome: 'Endurance: base aeróbica e força (3x)', modal: 'funcional', endurance: true, texto: 'Cardio contínuo em zona confortável, um dia de ritmo com força e um treino longo, para provas e esportes de resistência.', dias: [
    ['A · Zona 2 e mobilidade', 'END_Z2 END_Z2 MOB MOB'],
    ['B · Ritmo e força', 'END_RITMO QUAD_COMP POST_COMP COSTAS_HORIZ CORE'],
    ['C · Treino longo', 'END_LONGO END_Z2 MOB'],
  ] },
};

// ---------- objetivos ----------
// [series, repetições] de cada tipo de exercício, por nível; descanso em segundos.
const OBJETIVOS = {
  hipertrofia: {
    rotulo: 'Hipertrofia',
    texto: 'Foco em ganho de massa muscular: séries de 8 a 12 repetições, perto da falha, com técnica.',
    semanas: [8, 10, 12],
    esq: [
      { C: [3, 12], S: [3, 12], I: [2, 12], A: [3, 15], F: [3, 12], descanso: { C: 90, S: 75, I: 60, A: 45, F: 60 } },
      { C: [4, 10], S: [3, 10], I: [3, 12], A: [3, 15], F: [3, 12], descanso: { C: 90, S: 75, I: 60, A: 45, F: 60 } },
      { C: [4, 8], S: [4, 10], I: [3, 12], A: [3, 15], F: [4, 12], descanso: { C: 120, S: 90, I: 60, A: 45, F: 60 } },
    ],
  },
  forca: {
    rotulo: 'Força',
    texto: 'Foco em ficar mais forte: poucas repetições nos exercícios principais, com descanso maior.',
    semanas: [6, 8, 10],
    esq: [
      { C: [3, 8], S: [3, 10], I: [2, 12], A: [3, 12], F: [3, 10], descanso: { C: 120, S: 90, I: 60, A: 45, F: 75 } },
      { C: [5, 5], S: [4, 6], I: [3, 10], A: [3, 12], F: [4, 8], descanso: { C: 150, S: 120, I: 75, A: 45, F: 90 } },
      { C: [5, 3], S: [4, 5], I: [3, 8], A: [3, 10], F: [4, 6], descanso: { C: 180, S: 150, I: 90, A: 60, F: 120 } },
    ],
  },
  emagrecimento: {
    rotulo: 'Emagrecimento',
    texto: 'Foco em gastar mais energia e manter a massa magra: repetições mais altas, descanso curto e cardio.',
    semanas: [8, 8, 8],
    esq: [
      { C: [3, 15], S: [3, 15], I: [2, 15], A: [3, 20], F: [3, 15], descanso: { C: 45, S: 45, I: 30, A: 30, F: 30 } },
      { C: [3, 12], S: [3, 15], I: [3, 15], A: [3, 20], F: [4, 15], descanso: { C: 45, S: 45, I: 30, A: 30, F: 30 } },
      { C: [4, 12], S: [4, 12], I: [3, 15], A: [4, 20], F: [4, 15], descanso: { C: 60, S: 45, I: 30, A: 30, F: 30 } },
    ],
  },
  condicionamento: {
    rotulo: 'Condicionamento',
    texto: 'Foco em fôlego, resistência e disposição: ritmo constante, pouco descanso e movimentos que juntam vários músculos.',
    semanas: [6, 8, 8],
    esq: [
      { C: [3, 12], S: [3, 12], I: [2, 15], A: [3, 20], F: [3, 12], descanso: { C: 45, S: 45, I: 30, A: 30, F: 30 } },
      { C: [4, 12], S: [3, 15], I: [3, 15], A: [3, 20], F: [4, 15], descanso: { C: 30, S: 30, I: 30, A: 30, F: 20 } },
      { C: [4, 15], S: [4, 15], I: [3, 20], A: [4, 25], F: [5, 15], descanso: { C: 30, S: 30, I: 20, A: 20, F: 20 } },
    ],
  },
  saude: {
    rotulo: 'Saúde e bem-estar',
    texto: 'Foco em saúde, postura e disposição no dia a dia: cargas leves a moderadas e movimento bem feito.',
    semanas: [8, 8, 8],
    esq: [
      { C: [2, 12], S: [2, 12], I: [2, 12], A: [2, 20], F: [2, 12], descanso: { C: 60, S: 60, I: 45, A: 45, F: 45 } },
      { C: [3, 12], S: [3, 12], I: [2, 15], A: [3, 20], F: [3, 12], descanso: { C: 60, S: 60, I: 45, A: 45, F: 45 } },
      { C: [3, 12], S: [3, 12], I: [3, 15], A: [3, 25], F: [3, 15], descanso: { C: 60, S: 60, I: 45, A: 45, F: 45 } },
    ],
  },
};

// 12 estruturas para cada objetivo e nível.
const LISTAS = {
  hipertrofia: {
    iniciante: ['FB3', 'FB2', 'CURTO3', 'MAQ3', 'CASA3', 'ABC', 'UL4', 'PPL3', 'GLU4', 'POSTURA3', 'ANTAG3', 'BRACOS4'],
    intermediario: ['FB3', 'UL4', 'PPL3', 'ABC', 'ABCD', 'ABCDE', 'GLU4', 'BRACOS4', 'MAQ3', 'CASA3', 'ANTAG3', 'PERNAS4'],
    avancado: ['UL4', 'PPL3', 'PPL6', 'ABC', 'ABCD', 'ABCDE', 'GLU4', 'BRACOS4', 'MAQ3', 'ANTAG3', 'PERNAS4', 'FB3'],
  },
  forca: {
    iniciante: ['FB3', 'FB2', 'CURTO3', 'MAQ3', 'CASA3', 'UL4', 'PPL3', 'ABC', 'SBD3', 'FORCA5X5', 'POSTURA3', 'KB3'],
    intermediario: ['FB3', 'UL4', 'PPL3', 'ABC', 'ABCD', 'SBD3', 'FORCA5X5', 'PERNAS4', 'MAQ3', 'CASA3', 'ANTAG3', 'KB3'],
    avancado: ['UL4', 'PPL3', 'ABC', 'ABCD', 'SBD3', 'FORCA5X5', 'PERNAS4', 'ANTAG3', 'BRACOS4', 'CURTO3', 'FB3', 'POT3'],
  },
  emagrecimento: {
    iniciante: ['FB3', 'CIRC3', 'CASA3', 'MAQ3', 'CURTO3', 'GLU4', 'HIIT3', 'LISSCORE4', 'FB2', 'UL4', 'ABC', 'KB3'],
    intermediario: ['FB3', 'CIRC3', 'HIIT3', 'METAB4', 'UL4', 'GLU4', 'CASA3', 'MAQ3', 'CURTO3', 'KB3', 'TABATA3', 'LISSCORE4'],
    avancado: ['CIRC3', 'HIIT3', 'METAB4', 'UL4', 'PPL3', 'GLU4', 'KB3', 'TABATA3', 'AMRAP3', 'CALIS3', 'LISSCORE4', 'ABCD'],
  },
  condicionamento: {
    iniciante: ['CIRC3', 'KB3', 'CALIS3', 'FUNCCASA4', 'HIIT3', 'LISSCORE4', 'TABATA3', 'POT3', 'RESIST3', 'FB3', 'CURTO3', 'AMRAP3'],
    intermediario: ['CIRC3', 'KB3', 'CALIS3', 'FUNCCASA4', 'HIIT3', 'LISSCORE4', 'TABATA3', 'POT3', 'RESIST3', 'AMRAP3', 'METAB4', 'CIRCFORCA3'],
    avancado: ['CIRC3', 'KB3', 'CALIS3', 'FUNCCASA4', 'HIIT3', 'LISSCORE4', 'TABATA3', 'POT3', 'RESIST3', 'AMRAP3', 'METAB4', 'CIRCFORCA3'],
  },
  saude: {
    iniciante: ['FB2S', 'FB3S', 'MOBFORCA3', 'POSTURA3', 'LONG2', 'EQUIL3', 'LOMBAR3', 'CAMINHADA3', 'JOELHO3', 'OMBRO3', 'MOBDIA5', 'CASA3'],
    intermediario: ['FB2S', 'FB3S', 'MOBFORCA3', 'POSTURA3', 'LONG2', 'EQUIL3', 'LOMBAR3', 'CAMINHADA3', 'JOELHO3', 'OMBRO3', 'MOBDIA5', 'CASA3'],
    avancado: ['FB2S', 'FB3S', 'MOBFORCA3', 'POSTURA3', 'LONG2', 'EQUIL3', 'LOMBAR3', 'CAMINHADA3', 'JOELHO3', 'OMBRO3', 'MOBDIA5', 'CASA3'],
  },
};

// Modelos por foco (gênero, músculo, implementos, Hyrox e endurance): 4 a mais em cada objetivo e nível, de 12 para 16.
const EXTRAS = {
  hipertrofia: { iniciante: ['FEMFB3', 'GLUCASA3', 'ABDCORE3', 'FBFREQ4'], intermediario: ['PEITO4', 'COSTAS4', 'FEMINF4', 'PHUL4'], avancado: ['PHAT5', 'GLUTEO5', 'PEITO4', 'COSTAS4'] },
  forca: { iniciante: ['FEMFB3', 'FBFREQ4', 'ABDCORE3', 'IMPL3'], intermediario: ['PHUL4', 'PEITO4', 'FEMINF4', 'IMPL3'], avancado: ['PHUL4', 'PHAT5', 'COSTAS4', 'IMPL3'] },
  emagrecimento: { iniciante: ['FEMFB3', 'GLUCASA3', 'IMPL3', 'TRX3'], intermediario: ['FEMINF4', 'HYROX4', 'IMPL3', 'ABDCORE3'], avancado: ['HYROX4', 'ENDUR3', 'IMPL3', 'FEMINF4'] },
  condicionamento: { iniciante: ['IMPL3', 'TRX3', 'ENDUR3', 'ABDCORE3'], intermediario: ['HYROX4', 'IMPL3', 'ENDUR3', 'TRX3'], avancado: ['HYROX4', 'IMPL3', 'ENDUR3', 'TRX3'] },
  saude: { iniciante: ['FEMFB3', 'ABDCORE3', 'TRX3', 'GLUCASA3'], intermediario: ['FEMFB3', 'ABDCORE3', 'TRX3', 'GLUCASA3'], avancado: ['FEMFB3', 'ABDCORE3', 'TRX3', 'GLUCASA3'] },
};
for (const obj of Object.keys(EXTRAS)) for (const nivel of NIVEIS) LISTAS[obj][nivel].push(...EXTRAS[obj][nivel]);

// Lacunas da biblioteca (1, 2, 5 e 6 dias, casa, máquinas, cuidados e condições): estruturas e listas em programas-lacunas.js.
const LACUNAS = require('./programas-lacunas');
Object.assign(POOLS, LACUNAS.POOLS);
Object.assign(TIPO, LACUNAS.TIPO);
Object.assign(ESTR, LACUNAS.ESTR);
for (const obj of Object.keys(LACUNAS.LISTAS)) for (const nivel of NIVEIS) LISTAS[obj][nivel].push(...LACUNAS.LISTAS[obj][nivel]);

// Quantos exercícios por dia, por nível (a lista de cada dia é cortada nesse tamanho).
const MAX_POR_DIA = [5, 6, 7];

// ---------- montagem ----------
function escolher(chave, nivelIdx, desloc, usados) {
  const lista = POOLS[chave][nivelIdx];
  for (let i = 0; i < lista.length; i++) {
    const nome = lista[(desloc + i) % lista.length];
    if (!usados.has(nome)) {
      usados.add(nome);
      return nome;
    }
  }
  return null;
}

// Séries e repetições de um exercício, olhando o sufixo do nome (segundos, minutos, metros).
function seriesDe(nome, tipo, esq, nivelIdx, obj, estr) {
  let [n, reps] = esq[tipo] || esq.S;
  const base = [30, 40, 50][nivelIdx];
  if (emSegundos(nome)) reps = base;
  else if (/\(minutos\)/.test(nome)) {
    n = 1;
    if (estr.hyrox && tipo === 'K') reps = [8, 10, 12][nivelIdx];
    else reps = tipo === 'L' ? [40, 60, 90][nivelIdx] : tipo === 'Z' ? [25, 35, 45][nivelIdx] : tipo === 'K' ? ([20, 25, 30][nivelIdx] + (obj === 'emagrecimento' ? 5 : 0)) : [1, 2, 3][nivelIdx];
    if (estr.hiit && tipo === 'K') {
      n = [4, 5, 6][nivelIdx];
      reps = 2;
    }
  } else if (/\(metros\)/.test(nome)) {
    reps = [20, 30, 40][nivelIdx];
    if (estr.hyrox) {
      // Distâncias de treino de Hyrox: a prova tem 1 km de corrida, 1 km de ski e remo, trenós de 50 m, 100 m de burpee, 200 m de carga e avanços.
      n = [2, 3, 4][nivelIdx];
      if (/Corrida de 1 km/.test(nome)) reps = [400, 600, 800][nivelIdx];
      else if (/Ski erg|Remo erg/.test(nome)) reps = [250, 400, 500][nivelIdx];
      else if (/trenó/.test(nome)) reps = [20, 25, 30][nivelIdx];
      else if (/fazendeiro/.test(nome)) reps = [40, 60, 80][nivelIdx];
    }
  }
  else if (tipo === 'K' || tipo === 'L' || tipo === 'Z') {
    n = 1;
    reps = 20;
  } else if (tipo === 'M') {
    n = 1;
    reps = 30;
  }
  if (tipo === 'M') {
    n = 2;
    reps = emSegundos(nome) || /alongamento|postura|cachorro|agachamento profundo|figura|cobra|ponte de coluna/i.test(nome) ? 30 : 10;
  }
  return Array.from({ length: n }, () => ({ reps, carga: null, feita: false }));
}

function metodoDe(nome, tipo, i, total, ctx) {
  const { obj, estr, nivelIdx } = ctx;
  if (emSegundos(nome) && tipo !== 'M') return 'isometria';
  if (/unilateral|búlgaro|Afundo|Passada/i.test(nome) && obj !== 'saude') return 'unilateral';
  if (estr.hiit && (tipo === 'F' || tipo === 'K')) return obj === 'condicionamento' && estr.nome.startsWith('Tabata') ? 'tabata' : 'intervalado';
  if (estr.nome.startsWith('AMRAP')) return i < total / 2 ? 'amrap' : 'emom';
  if (estr.circuito) return 'circuito';
  if (tipo === 'K' || tipo === 'L' || tipo === 'Z') return 'continuo';
  if (obj === 'saude' && nivelIdx === 0 && (tipo === 'C' || tipo === 'S') && i < 2) return 'tempo';
  if (obj === 'forca' && tipo === 'C' && i === 0 && nivelIdx === 2) return 'cluster';
  if (obj === 'forca' && nivelIdx > 0 && /explosivo/.test(estr.nome)) return 'explosivo';
  if (obj === 'hipertrofia' && tipo === 'I' && i === total - 1 && nivelIdx === 2) return 'dropset';
  if (obj === 'hipertrofia' && tipo === 'I' && i === total - 1 && nivelIdx === 1 && ctx.v % 2 === 0) return 'falha';
  if (obj === 'emagrecimento' && tipo === 'I' && i >= 1 && i % 2 === 1 && nivelIdx > 0) return 'superset';
  if (obj === 'condicionamento' && tipo === 'F') return 'circuito';
  return undefined;
}

function montarDia(obj, nivelIdx, estr, diaIdx, [nomeDia, slotsTexto, modo], v) {
  const ob = OBJETIVOS[obj];
  const esq = ob.esq[nivelIdx];
  const usados = new Set();
  const limite = estr.max ? estr.max[nivelIdx] : estr.dias.length > 4 || estr.nome.startsWith('Mobilidade') ? 99 : MAX_POR_DIA[nivelIdx];
  const slots = slotsTexto.split(' ').slice(0, limite);
  const exercicios = [];
  slots.forEach((slot, i) => {
    const tipo = TIPO[slot];
    const nome = escolher(slot, nivelIdx, v + diaIdx + i, usados);
    if (!nome) return;
    exercicios.push({ nome, tipo });
  });
  // Emagrecimento e saúde fecham o treino com cardio leve quando ainda não há cardio no dia.
  const total = exercicios.length;
  const ctx = { obj, estr, nivelIdx, v };
  return {
    nome: nomeDia,
    exercicios: exercicios.map(({ nome, tipo }, i) => {
      const metodo = metodoDe(nome, tipo, i, total, ctx);
      let series = seriesDe(nome, tipo, esq, nivelIdx, obj, estr);
      let descanso = esq.descanso[tipo] || (metodo === 'circuito' ? 45 : undefined);
      // Dias pesados (poucas repetições, descanso maior) e dias de volume (mais repetições nos acessórios), como no PHUL e no PHAT.
      if (modo === 'pesado' && (tipo === 'C' || tipo === 'S') && !emSegundos(nome)) {
        const r = Math.max(3, Math.round(series[0].reps * 0.55));
        series = series.map(() => ({ reps: r, carga: null, feita: false }));
        descanso = (descanso || 90) + 30;
      } else if (modo === 'volume' && (tipo === 'S' || tipo === 'I') && !emSegundos(nome)) {
        series = series.map((s) => ({ ...s, reps: s.reps + 2 }));
      }
      return {
        nome,
        series,
        descanso,
        ...(metodo ? { metodo } : {}),
      };
    }),
  };
}

function montarPrograma(obj, nivel, chaveEstr, idxLista) {
  const estr = ESTR[chaveEstr];
  const nivelIdx = NIVEIS.indexOf(nivel);
  const ob = OBJETIVOS[obj];
  const v = (estr.v || 0) + idxLista; // muda a escolha dos exercícios de programa para programa
  let dias = estr.dias.map((d, i) => montarDia(obj, nivelIdx, estr, i, d, v));
  // Emagrecimento: um treino de cardio no fim de cada dia de musculação (quando o dia não tem cardio).
  if (obj === 'emagrecimento' && estr.modal === 'musculacao' && !estr.hiit && !estr.circuito) {
    const liss = POOLS.CARDIO_LISS[nivelIdx];
    dias = dias.map((d, i) => (d.exercicios.some((e) => /\(minutos\)/.test(e.nome)) ? d : { ...d, exercicios: [...d.exercicios, { nome: liss[(v + i) % liss.length], series: [{ reps: [15, 20, 25][nivelIdx], carga: null, feita: false }], metodo: 'continuo' }] }));
  }
  const modalidade = obj === 'condicionamento' || estr.modal === 'funcional' ? 'funcional' : 'musculacao';
  const freq = dias.length;
  return {
    chave: `m:${obj}:${nivel}:${chaveEstr}`,
    nome: `${ob.rotulo}: ${estr.nome} (${ROTULO_NIVEL[nivel]})`,
    modalidade,
    objetivo: obj,
    nivel,
    semanas: ob.semanas[nivelIdx],
    descricao: `${estr.texto} ${ob.texto} ${freq === 1 ? 'Um treino' : `${freq} treinos`} para o nível ${ROTULO_NIVEL[nivel]}.`.slice(0, 300),
    dias,
  };
}

function programasMusculacao() {
  const saida = [];
  for (const obj of Object.keys(OBJETIVOS)) {
    for (const nivel of NIVEIS) {
      LISTAS[obj][nivel].forEach((chave, i) => saida.push(montarPrograma(obj, nivel, chave, i)));
    }
  }
  return saida;
}

module.exports = { programasMusculacao, OBJETIVOS, NIVEIS, POOLS, ESTR, TIPO };
