// Catálogo-fonte do conteúdo inicial (exercícios e programas). Daqui saem:
//   - videos.json  (node supabase/seed/buscar-videos.mjs)  links do YouTube verificados
//   - 0012_programas_conteudo.sql  (node supabase/seed/gerar-migracao.mjs)
//
// Exercício: [nome, categoria, grupo, dica, busca no YouTube]
// Os 58 primeiros já existem (migração 0011): para eles só importa a busca.

export const existentes = [
  ['Supino reto com barra', 'supino reto com barra execução correta'],
  ['Supino reto com halteres', 'supino reto com halteres execução correta'],
  ['Supino inclinado com halteres', 'supino inclinado com halteres execução correta'],
  ['Crucifixo com halteres', 'crucifixo reto com halteres execução correta'],
  ['Crossover na polia', 'crossover na polia peitoral execução'],
  ['Flexão de braço', 'flexão de braço execução correta iniciante'],
  ['Puxada frontal', 'puxada frontal na polia execução correta'],
  ['Remada curvada com barra', 'remada curvada com barra execução correta'],
  ['Remada baixa na polia', 'remada baixa na polia execução correta'],
  ['Remada unilateral com halter', 'remada unilateral serrote com halter execução'],
  ['Barra fixa', 'barra fixa como fazer execução correta'],
  ['Levantamento terra romeno', 'levantamento terra romeno execução correta'],
  ['Desenvolvimento com halteres', 'desenvolvimento com halteres ombro execução correta'],
  ['Elevação lateral', 'elevação lateral com halteres execução correta'],
  ['Elevação frontal', 'elevação frontal com halteres execução correta'],
  ['Crucifixo inverso', 'crucifixo inverso com halteres deltoide posterior execução'],
  ['Encolhimento com halteres', 'encolhimento de ombros trapézio com halteres execução'],
  ['Rosca direta com barra', 'rosca direta com barra execução correta'],
  ['Rosca alternada com halteres', 'rosca alternada com halteres execução correta'],
  ['Rosca martelo', 'rosca martelo execução correta'],
  ['Tríceps corda na polia', 'tríceps corda na polia execução correta'],
  ['Tríceps testa', 'tríceps testa execução correta'],
  ['Mergulho no banco', 'mergulho no banco tríceps execução correta'],
  ['Agachamento livre', 'agachamento livre execução correta'],
  ['Agachamento com barra', 'agachamento com barra execução correta'],
  ['Agachamento búlgaro', 'agachamento búlgaro execução correta'],
  ['Leg press 45°', 'leg press 45 execução correta'],
  ['Cadeira extensora', 'cadeira extensora execução correta'],
  ['Afundo com halteres', 'afundo com halteres execução correta'],
  ['Passada (avanço)', 'passada avanço execução correta'],
  ['Mesa flexora', 'mesa flexora execução correta'],
  ['Stiff com halteres', 'stiff com halteres execução correta'],
  ['Elevação pélvica', 'elevação pélvica hip thrust execução correta'],
  ['Ponte de glúteos', 'ponte de glúteos execução correta'],
  ['Abdução de quadril na máquina', 'cadeira abdutora glúteo execução correta'],
  ['Coice na polia', 'coice de glúteo na polia execução correta'],
  ['Panturrilha em pé', 'panturrilha em pé execução correta'],
  ['Panturrilha sentado', 'panturrilha sentado execução correta'],
  ['Prancha abdominal (segundos)', 'prancha abdominal execução correta'],
  ['Abdominal supra', 'abdominal supra execução correta'],
  ['Abdominal infra (elevação de pernas)', 'abdominal infra elevação de pernas execução correta'],
  ['Prancha lateral (segundos)', 'prancha lateral execução correta'],
  ['Russian twist', 'russian twist abdominal oblíquo execução'],
  ['Burpee', 'burpee como fazer execução correta'],
  ['Polichinelo', 'polichinelo como fazer execução correta'],
  ['Mountain climber', 'mountain climber escalador execução correta'],
  ['Agachamento com salto', 'agachamento com salto execução correta'],
  ['Kettlebell swing', 'kettlebell swing execução correta'],
  ['Corda de pular (minutos)', 'pular corda como pular técnica iniciante'],
  ['Esteira: caminhada rápida (minutos)', 'caminhada rápida na esteira técnica postura'],
  ['Esteira: corrida leve (minutos)', 'técnica de corrida postura passada iniciante'],
  ['Bicicleta ergométrica (minutos)', 'bicicleta ergométrica como regular banco postura'],
  ['Remo ergométrico (minutos)', 'remo ergométrico técnica correta'],
  ['Alongamento de posterior de coxa', 'alongamento posterior de coxa como fazer'],
  ['Alongamento de quadríceps', 'alongamento de quadríceps como fazer'],
  ['Alongamento de peitoral na parede', 'alongamento de peitoral na parede como fazer'],
  ['Mobilidade de quadril (90/90)', 'mobilidade de quadril 90/90 como fazer'],
  ['Gato-camelo', 'gato camelo exercício coluna como fazer'],
];

// Exercícios novos desta migração.
export const novos = [
  // Peito
  ['Supino inclinado com barra', 'Força', 'Peito', 'Banco a 30°. Desça a barra até a parte alta do peito, com os cotovelos a 45° do tronco, e empurre sem arquear demais a lombar.', 'supino inclinado com barra execução correta'],
  ['Supino declinado', 'Força', 'Peito', 'Prenda bem as pernas no apoio. Desça a barra até a parte baixa do peito e empurre em linha reta. Peça ajuda de alguém nas cargas altas.', 'supino declinado execução correta'],
  ['Supino na máquina', 'Força', 'Peito', 'Ajuste o banco para que as pegadas fiquem na altura do meio do peito. Empurre sem tirar as costas do encosto e volte devagar.', 'supino na máquina execução correta'],
  ['Peck deck (voador)', 'Força', 'Peito', 'Costas apoiadas e cotovelos na altura dos ombros. Feche os braços à frente apertando o peito e volte devagar, sem soltar o peso.', 'voador peck deck execução correta'],
  ['Pullover com halter', 'Força', 'Peito', 'Deitado no banco, segure um halter com as duas mãos. Leve-o para trás da cabeça com os braços quase estendidos e volte até acima do peito.', 'pullover com halter execução correta'],
  ['Flexão diamante', 'Força', 'Tríceps', 'Mãos juntas formando um losango sob o peito. Cotovelos rentes ao corpo na descida. Apoie os joelhos se precisar.', 'flexão diamante execução correta'],
  ['Flexão pike (ombros)', 'Força', 'Ombros', 'Corpo em "V" invertido, quadril alto. Desça a cabeça entre as mãos e empurre de volta. Trabalha os ombros sem equipamento.', 'flexão pike ombros execução'],
  // Costas
  ['Puxada supinada', 'Força', 'Costas', 'Pegada com as palmas viradas para você, na largura dos ombros. Puxe a barra até o queixo, com o peito aberto e o tronco firme.', 'puxada supinada pulley execução correta'],
  ['Puxada com triângulo', 'Força', 'Costas', 'Pegada neutra com o triângulo. Puxe até a altura do peito levando os cotovelos para trás, sem balançar o tronco.', 'puxada com triângulo pulley execução'],
  ['Remada cavalinho', 'Força', 'Costas', 'Tronco inclinado e coluna neutra, com o peito aberto. Puxe a barra em direção ao abdômen e aperte as escápulas no final.', 'remada cavalinho execução correta'],
  ['Remada na máquina', 'Força', 'Costas', 'Peito apoiado no encosto. Puxe as pegadas levando os cotovelos para trás e aperte as costas por um segundo antes de voltar.', 'remada na máquina sentado execução correta'],
  ['Pulldown com braços retos', 'Força', 'Costas', 'Em pé diante da polia alta, braços quase estendidos. Leve a barra até as coxas, usando as costas e não os braços.', 'pulldown braços retos polia execução correta'],
  ['Levantamento terra', 'Força', 'Costas', 'Barra rente às pernas, coluna neutra, peito aberto. Empurre o chão com os pés e estenda quadril e joelhos juntos. Comece leve e aprenda a técnica.', 'levantamento terra execução correta iniciante'],
  ['Hiperextensão lombar', 'Força', 'Lombar', 'No banco romano, desça o tronco com a coluna reta e suba até alinhar com as pernas. Não hiperestenda a lombar no topo.', 'hiperextensão lombar banco romano execução correta'],
  ['Remada invertida', 'Força', 'Costas', 'Deitado sob uma barra baixa, corpo em linha reta. Puxe o peito até a barra com os cotovelos rentes ao corpo. Dobre os joelhos para facilitar.', 'remada invertida barra baixa execução correta'],
  ['Superman (extensão lombar no solo)', 'Força', 'Lombar', 'Deitado de bruços, eleve braços e pernas juntos, segure um segundo e desça devagar. Olhe para o chão e não force o pescoço.', 'exercício superman lombar execução correta'],
  // Ombros
  ['Desenvolvimento militar com barra', 'Força', 'Ombros', 'Em pé, abdômen firme e glúteos contraídos. Empurre a barra acima da cabeça passando rente ao rosto, sem arquear a lombar.', 'desenvolvimento militar com barra execução correta'],
  ['Desenvolvimento Arnold', 'Força', 'Ombros', 'Comece com as palmas voltadas para você e gire o punho enquanto empurra os halteres para cima. Desça girando de volta, com controle.', 'desenvolvimento arnold execução correta'],
  ['Desenvolvimento na máquina', 'Força', 'Ombros', 'Costas no encosto e pegadas na altura dos ombros. Empurre para cima sem travar os cotovelos e desça devagar.', 'desenvolvimento ombro na máquina execução correta'],
  ['Elevação lateral na polia', 'Força', 'Ombros', 'De lado para a polia baixa, puxe o cabo com o braço de fora até a altura do ombro. A tensão constante trabalha bem o deltoide.', 'elevação lateral na polia execução correta'],
  ['Face pull', 'Força', 'Ombros', 'Polia na altura do rosto, corda. Puxe em direção à testa abrindo os cotovelos. Excelente para a parte de trás dos ombros e a postura.', 'face pull execução correta'],
  // Bíceps e tríceps
  ['Rosca scott', 'Força', 'Bíceps', 'Braços apoiados no banco scott. Desça até quase estender o cotovelo e suba sem tirar os braços do apoio. Controle a descida.', 'rosca scott execução correta'],
  ['Rosca concentrada', 'Força', 'Bíceps', 'Sentado, cotovelo apoiado na parte interna da coxa. Suba o halter girando o punho e aperte o bíceps no topo.', 'rosca concentrada execução correta'],
  ['Rosca na polia', 'Força', 'Bíceps', 'Cotovelos colados ao corpo e tronco parado. Suba a barra da polia baixa até a altura dos ombros e desça devagar.', 'rosca direta na polia execução correta'],
  ['Tríceps francês com halter', 'Força', 'Tríceps', 'Segure um halter com as duas mãos acima da cabeça. Desça atrás da nuca flexionando só os cotovelos e estenda de volta.', 'tríceps francês com halter execução correta'],
  ['Tríceps coice', 'Força', 'Tríceps', 'Tronco inclinado e braço colado ao corpo. Estenda o cotovelo levando o halter para trás e volte devagar.', 'tríceps coice com halter execução correta'],
  ['Tríceps na polia com barra reta', 'Força', 'Tríceps', 'Cotovelos fixos ao lado do corpo. Empurre a barra para baixo até estender os braços e volte até 90° sem levantar os ombros.', 'tríceps pulley barra reta execução correta'],
  ['Supino fechado', 'Força', 'Tríceps', 'Pegada na largura dos ombros, cotovelos rentes ao corpo. Desça até o peito e empurre, concentrando a força nos tríceps.', 'supino fechado tríceps execução correta'],
  // Pernas e glúteos
  ['Agachamento sumô', 'Força', 'Quadríceps', 'Pés bem afastados e pontas para fora. Desça com o tronco ereto, joelhos na direção dos pés, e suba empurrando o chão. Pega glúteos e parte interna.', 'agachamento sumô execução correta'],
  ['Agachamento goblet', 'Força', 'Quadríceps', 'Segure um halter ou kettlebell junto ao peito. Desça com o tronco ereto e os cotovelos entre os joelhos. Ótimo para aprender o agachamento.', 'agachamento goblet execução correta'],
  ['Agachamento no smith', 'Força', 'Quadríceps', 'Pés um pouco à frente da barra. Desça até as coxas ficarem paralelas ao chão, com o tronco firme, e suba sem travar os joelhos.', 'agachamento no smith execução correta'],
  ['Hack machine', 'Força', 'Quadríceps', 'Costas apoiadas e pés na plataforma na largura dos ombros. Desça até 90° nos joelhos e empurre sem travar no topo.', 'agachamento hack machine execução correta'],
  ['Cadeira flexora', 'Força', 'Posterior de coxa', 'Sentado, ajuste o apoio logo acima do calcanhar. Flexione os joelhos puxando o peso para baixo e volte devagar, sem tirar o quadril do banco.', 'cadeira flexora execução correta'],
  ['Cadeira abdutora', 'Força', 'Glúteos', 'Sentado com o tronco levemente inclinado à frente. Abra as pernas contra a resistência e volte devagar. Foco no glúteo médio.', 'cadeira abdutora execução correta'],
  ['Cadeira adutora', 'Força', 'Adutores', 'Sentado, costas apoiadas. Feche as pernas contra a resistência e volte com controle, sem soltar o peso.', 'cadeira adutora execução correta'],
  ['Subida no banco (step-up)', 'Força', 'Quadríceps', 'Suba no banco empurrando com a perna da frente, sem impulso da de trás. Desça devagar. Use halteres para aumentar a carga.', 'step up subida no banco execução correta'],
  ['Stiff com barra', 'Força', 'Posterior de coxa', 'Joelhos levemente flexionados, coluna neutra. Leve o quadril para trás descendo a barra rente às pernas até sentir o posterior alongar.', 'stiff com barra execução correta'],
  ['Agachamento isométrico na parede', 'Força', 'Quadríceps', 'Costas na parede e coxas paralelas ao chão, joelhos a 90°. Segure o tempo indicado respirando normalmente.', 'agachamento isométrico na parede cadeirinha execução'],
  ['Hip thrust com barra', 'Força', 'Glúteos', 'Costas apoiadas no banco e barra sobre o quadril. Empurre o quadril para cima até alinhar com o tronco e aperte o glúteo no topo.', 'hip thrust com barra execução correta'],
  ['Extensão de quadril em quatro apoios', 'Força', 'Glúteos', 'Em quatro apoios, abdômen firme. Estenda uma perna para trás e para cima sem arquear a lombar, apertando o glúteo.', 'glute kickback quatro apoios extensão de quadril execução'],
  ['Caminhada lateral com mini band', 'Força', 'Glúteos', 'Elástico acima dos joelhos, joelhos levemente flexionados. Dê passos laterais mantendo a tensão no elástico e o quadril baixo.', 'caminhada lateral com mini band elástico glúteo execução'],
  ['Ponte de glúteos unilateral', 'Força', 'Glúteos', 'Deitado, uma perna estendida e a outra com o pé no chão. Suba o quadril apertando o glúteo da perna de apoio, sem girar o tronco.', 'ponte de glúteos unilateral execução correta'],
  ['Panturrilha no leg press', 'Força', 'Panturrilha', 'Apenas a ponta dos pés na plataforma. Empurre com os dedos estendendo os tornozelos e volte alongando bem a panturrilha.', 'panturrilha no leg press execução correta'],
  ['Agachamento pistol assistido', 'Força', 'Quadríceps', 'Segure em um apoio e agache em uma perna só, com a outra estendida à frente. Desça só até onde controlar e suba empurrando o chão.', 'agachamento pistol assistido como fazer progressão'],
  // Abdômen e core
  ['Abdominal bicicleta', 'Força', 'Abdômen', 'Deitado, mãos atrás da cabeça. Leve o cotovelo ao joelho oposto alternando os lados, em ritmo controlado, sem puxar o pescoço.', 'abdominal bicicleta execução correta'],
  ['Abdominal na polia (crunch com corda)', 'Força', 'Abdômen', 'Ajoelhado diante da polia alta, segure a corda junto à cabeça. Flexione o tronco levando os cotovelos aos joelhos, sem puxar com os braços.', 'abdominal na polia alta ajoelhado execução correta'],
  ['Elevação de joelhos suspenso', 'Força', 'Abdômen', 'Pendurado na barra ou no apoio de antebraços. Suba os joelhos até o peito com o abdômen contraído, sem balançar.', 'elevação de joelhos suspenso abdominal execução'],
  ['Dead bug', 'Força', 'Abdômen', 'Deitado, braços para cima e joelhos a 90°. Estenda braço e perna opostos mantendo a lombar colada no chão. Alterne os lados devagar.', 'dead bug exercício core execução correta'],
  ['Bird dog', 'Força', 'Core', 'Em quatro apoios, estenda um braço e a perna oposta, mantendo o tronco estável. Segure um segundo e troque. Ótimo para a lombar.', 'bird dog exercício core execução correta'],
  ['Roda abdominal', 'Força', 'Abdômen', 'Ajoelhado, role a roda à frente com o abdômen contraído e volte sem deixar a lombar afundar. Vá só até onde controlar.', 'roda abdominal execução correta iniciante'],
  ['Prancha com toque no ombro', 'Força', 'Core', 'Na posição de flexão, toque um ombro com a mão oposta alternando, sem girar o quadril. Pés mais afastados deixam mais fácil.', 'prancha com toque no ombro execução correta'],
  ['Caminhada do fazendeiro (metros)', 'Força', 'Corpo todo', 'Segure um peso em cada mão, peito aberto e abdômen firme. Caminhe em passos curtos sem inclinar o tronco. Fortalece pegada e core.', 'caminhada do fazendeiro farmer walk execução correta'],
  // Funcional e cardio
  ['Salto no caixote (box jump)', 'Cardio', 'Pernas', 'Salte com os dois pés caindo suave sobre o caixote, joelhos flexionados. Desça andando para poupar os joelhos.', 'box jump salto no caixote execução correta'],
  ['Joelho alto (corrida estacionária)', 'Cardio', 'Corpo todo', 'Corra no lugar levando os joelhos à altura do quadril, com o tronco ereto e os braços acompanhando o ritmo.', 'joelho alto corrida estacionária high knees execução'],
  ['Battle rope (cordas navais)', 'Cardio', 'Corpo todo', 'Joelhos flexionados e abdômen firme. Faça ondas alternadas com as cordas usando os ombros e o corpo todo.', 'battle rope cordas navais execução'],
  ['Arremesso de medicine ball', 'Cardio', 'Corpo todo', 'Erga a bola acima da cabeça e arremesse contra o chão com força usando o corpo todo, agachando junto. Pegue-a de volta com cuidado.', 'medicine ball slam arremesso execução correta'],
  ['Elíptico (minutos)', 'Cardio', 'Cardio', 'Postura ereta, mãos nas alças e passada fluida. Ajuste a resistência para conseguir manter o ritmo sem ofegar demais.', 'elíptico como usar postura correta'],
  ['Esteira: tiros de velocidade (minutos)', 'Cardio', 'Cardio', 'Aqueça antes. Alterne trechos curtos em velocidade forte com trechos de recuperação caminhando. Segure nos apoios só para subir e descer.', 'treino de tiros na esteira hiit como fazer'],
  ['Esteira: caminhada inclinada (minutos)', 'Cardio', 'Cardio', 'Inclinação de 6 a 10%, sem se segurar nas barras. Passos firmes e tronco ereto. Queima bastante com baixo impacto.', 'caminhada inclinada na esteira como fazer'],
  ['Corrida ao ar livre: trote (minutos)', 'Cardio', 'Cardio', 'Ritmo em que dá para conversar. Passos curtos, tronco ereto, olhar à frente e braços relaxados a 90°.', 'como correr corrida leve ritmo conversa iniciante'],
  ['Caminhada ao ar livre (minutos)', 'Cardio', 'Cardio', 'Passo firme, postura ereta e braços soltos. Use calçado confortável e hidrate-se.', 'caminhada ao ar livre técnica postura passo'],
  // Mobilidade e alongamento
  ['Alongamento de glúteo (figura 4)', 'Mobilidade', 'Glúteos', 'Deitado, cruze o tornozelo sobre o joelho oposto e puxe a coxa de baixo em direção ao peito. Mantenha o tempo indicado respirando fundo.', 'alongamento de glúteo figura 4 como fazer'],
  ['Alongamento de panturrilha', 'Mobilidade', 'Panturrilha', 'Mãos na parede, uma perna atrás com o calcanhar no chão. Incline o corpo à frente até sentir a panturrilha alongar.', 'alongamento de panturrilha na parede como fazer'],
  ['Alongamento de ombro (braço cruzado)', 'Mobilidade', 'Ombros', 'Leve um braço esticado à frente do peito e puxe-o com o outro. Mantenha os ombros baixos e relaxados.', 'alongamento de ombro braço cruzado como fazer'],
  ['Alongamento de tríceps', 'Mobilidade', 'Tríceps', 'Dobre um braço atrás da cabeça e empurre o cotovelo com a outra mão. Coluna reta e sem tensionar o pescoço.', 'alongamento de tríceps como fazer'],
  ['Postura da criança', 'Mobilidade', 'Coluna', 'Ajoelhado, sente nos calcanhares e estenda os braços à frente apoiando a testa no chão. Respire fundo e relaxe a lombar.', 'postura da criança yoga como fazer'],
  ['Cachorro olhando para baixo', 'Mobilidade', 'Corpo todo', 'Mãos e pés no chão, quadril alto em "V" invertido. Empurre o chão e alongue posterior de coxa, ombros e costas.', 'cachorro olhando para baixo yoga como fazer'],
  ['Rotação torácica (livro aberto)', 'Mobilidade', 'Coluna', 'Deitado de lado com os joelhos dobrados, abra o braço de cima girando o tronco e acompanhando com o olhar. Volte devagar.', 'rotação torácica livro aberto open book mobilidade'],
  ['Mobilidade de tornozelo', 'Mobilidade', 'Tornozelos', 'Pé de apoio no chão, leve o joelho à frente sem levantar o calcanhar. Aumente a distância da parede aos poucos.', 'mobilidade de tornozelo joelho na parede como fazer'],
  ['Mobilidade de ombro com bastão', 'Mobilidade', 'Ombros', 'Segure um bastão com pegada larga e leve-o da frente do corpo para trás passando acima da cabeça, com os braços estendidos.', 'mobilidade de ombro com bastão como fazer'],
  ['Cobra (extensão de coluna)', 'Mobilidade', 'Coluna', 'Deitado de bruços, apoie as mãos e eleve o peito sem forçar a lombar, mantendo o quadril no chão. Respire fundo.', 'postura da cobra yoga extensão de coluna como fazer'],
  ['Agachamento profundo (mobilidade)', 'Mobilidade', 'Quadril', 'Agache o mais fundo que conseguir mantendo os calcanhares no chão, cotovelos empurrando os joelhos para fora. Respire e relaxe.', 'agachamento profundo mobilidade quadril como fazer'],
  ['Liberação com rolo de espuma', 'Mobilidade', 'Corpo todo', 'Role devagar sobre o músculo, parando 20 a 30 segundos nos pontos mais sensíveis. Evite rolar sobre articulações e a lombar.', 'liberação miofascial com rolo de espuma como fazer'],
];

// Programas e treinos. Linha: [exercício, séries, repetições (ou segundos/minutos)].
// Programa: dias = [[nome do dia, [linhas]]]. Treino avulso: um único dia.
// descanso: segundos entre séries (opcional por programa).
export const programas = [
  // ---------- Programas com vários dias ----------
  {
    nome: 'Full body 3x na semana (iniciante)', modalidade: 'musculacao', nivel: 'iniciante', semanas: 8,
    descricao: 'Três treinos de corpo inteiro por semana, em dias alternados. Ideal para aprender os movimentos e ganhar base.',
    dias: [
      ['Treino A · Corpo todo', [['Agachamento livre', 3, 12], ['Supino reto com halteres', 3, 10], ['Remada baixa na polia', 3, 12], ['Desenvolvimento com halteres', 3, 10], ['Prancha abdominal (segundos)', 3, 30]]],
      ['Treino B · Corpo todo', [['Leg press 45°', 3, 12], ['Puxada frontal', 3, 12], ['Flexão de braço', 3, 10], ['Elevação lateral', 3, 12], ['Ponte de glúteos', 3, 15], ['Abdominal supra', 3, 15]]],
      ['Treino C · Corpo todo', [['Afundo com halteres', 3, 10], ['Supino inclinado com halteres', 3, 10], ['Remada unilateral com halter', 3, 12], ['Stiff com halteres', 3, 12], ['Rosca alternada com halteres', 2, 12], ['Tríceps corda na polia', 2, 12]]],
    ],
  },
  {
    nome: 'ABC clássico (hipertrofia)', modalidade: 'musculacao', nivel: 'intermediario', semanas: 10,
    descricao: 'Divisão em três treinos: peito e tríceps, costas e bíceps, pernas e ombros. Rode A, B e C ao longo da semana.',
    dias: [
      ['A · Peito e tríceps', [['Supino reto com barra', 4, 10], ['Supino inclinado com halteres', 3, 10], ['Crucifixo com halteres', 3, 12], ['Tríceps testa', 3, 10], ['Tríceps corda na polia', 3, 12]]],
      ['B · Costas e bíceps', [['Puxada frontal', 4, 10], ['Remada curvada com barra', 3, 10], ['Remada baixa na polia', 3, 12], ['Rosca direta com barra', 3, 10], ['Rosca martelo', 3, 12]]],
      ['C · Pernas e ombros', [['Agachamento com barra', 4, 10], ['Leg press 45°', 3, 12], ['Mesa flexora', 3, 12], ['Panturrilha em pé', 4, 15], ['Desenvolvimento com halteres', 3, 10], ['Elevação lateral', 3, 12]]],
    ],
  },
  {
    nome: 'ABCD (hipertrofia)', modalidade: 'musculacao', nivel: 'intermediario', semanas: 10,
    descricao: 'Quatro treinos por semana com mais volume por grupo muscular: peito e tríceps, costas e bíceps, pernas, ombros e abdômen.',
    dias: [
      ['A · Peito e tríceps', [['Supino reto com barra', 4, 8], ['Supino inclinado com halteres', 4, 10], ['Crossover na polia', 3, 12], ['Tríceps testa', 3, 10], ['Tríceps na polia com barra reta', 3, 12]]],
      ['B · Costas e bíceps', [['Barra fixa', 4, 8], ['Remada curvada com barra', 4, 10], ['Puxada com triângulo', 3, 12], ['Rosca direta com barra', 3, 10], ['Rosca alternada com halteres', 3, 12]]],
      ['C · Pernas', [['Agachamento com barra', 4, 8], ['Leg press 45°', 4, 12], ['Cadeira extensora', 3, 12], ['Mesa flexora', 3, 12], ['Panturrilha em pé', 4, 15]]],
      ['D · Ombros e abdômen', [['Desenvolvimento militar com barra', 4, 8], ['Elevação lateral', 4, 12], ['Crucifixo inverso', 3, 12], ['Encolhimento com halteres', 3, 12], ['Abdominal infra (elevação de pernas)', 3, 15], ['Prancha abdominal (segundos)', 3, 40]]],
    ],
  },
  {
    nome: 'ABCDE (um grupo por dia)', modalidade: 'musculacao', nivel: 'avancado', semanas: 12,
    descricao: 'Cinco treinos, um grupo muscular em destaque por dia. Para quem já treina há bastante tempo e tem tempo para a rotina.',
    dias: [
      ['A · Peito', [['Supino reto com barra', 4, 8], ['Supino inclinado com barra', 4, 10], ['Supino declinado', 3, 10], ['Crucifixo com halteres', 3, 12], ['Crossover na polia', 3, 15]]],
      ['B · Costas', [['Barra fixa', 4, 8], ['Remada curvada com barra', 4, 10], ['Remada cavalinho', 3, 10], ['Puxada com triângulo', 3, 12], ['Pulldown com braços retos', 3, 15]]],
      ['C · Pernas', [['Agachamento com barra', 5, 8], ['Leg press 45°', 4, 12], ['Cadeira extensora', 3, 15], ['Stiff com barra', 4, 10], ['Mesa flexora', 3, 12], ['Panturrilha em pé', 5, 15]]],
      ['D · Ombros e trapézio', [['Desenvolvimento militar com barra', 4, 8], ['Elevação lateral', 4, 12], ['Elevação frontal', 3, 12], ['Crucifixo inverso', 3, 15], ['Encolhimento com halteres', 4, 12]]],
      ['E · Braços', [['Rosca direta com barra', 4, 10], ['Rosca scott', 3, 10], ['Rosca martelo', 3, 12], ['Tríceps testa', 4, 10], ['Tríceps corda na polia', 3, 12], ['Tríceps francês com halter', 3, 12]]],
    ],
  },
  {
    nome: 'Superiores e inferiores 4x', modalidade: 'musculacao', nivel: 'intermediario', semanas: 8,
    descricao: 'Quatro dias: superiores, inferiores, superiores, inferiores. Cada músculo é treinado duas vezes por semana.',
    dias: [
      ['Superiores A', [['Supino reto com barra', 4, 8], ['Remada curvada com barra', 4, 8], ['Desenvolvimento com halteres', 3, 10], ['Puxada frontal', 3, 10], ['Rosca direta com barra', 2, 12], ['Tríceps corda na polia', 2, 12]]],
      ['Inferiores A', [['Agachamento com barra', 4, 8], ['Stiff com halteres', 3, 10], ['Leg press 45°', 3, 12], ['Mesa flexora', 3, 12], ['Panturrilha em pé', 4, 15], ['Prancha abdominal (segundos)', 3, 40]]],
      ['Superiores B', [['Supino inclinado com halteres', 4, 10], ['Puxada supinada', 4, 10], ['Elevação lateral', 3, 12], ['Remada baixa na polia', 3, 12], ['Rosca martelo', 2, 12], ['Tríceps testa', 2, 12]]],
      ['Inferiores B', [['Agachamento búlgaro', 3, 10], ['Levantamento terra romeno', 4, 8], ['Cadeira extensora', 3, 12], ['Elevação pélvica', 3, 12], ['Panturrilha sentado', 4, 15], ['Abdominal infra (elevação de pernas)', 3, 15]]],
    ],
  },
  {
    nome: 'Empurrar, puxar e pernas (PPL)', modalidade: 'musculacao', nivel: 'intermediario', semanas: 8,
    descricao: 'Push (peito, ombros, tríceps), Pull (costas, bíceps) e Legs (pernas). Rode em sequência, três ou seis dias na semana.',
    dias: [
      ['Push · Empurrar', [['Supino reto com barra', 4, 8], ['Supino inclinado com halteres', 3, 10], ['Desenvolvimento com halteres', 3, 10], ['Elevação lateral', 3, 12], ['Tríceps corda na polia', 3, 12]]],
      ['Pull · Puxar', [['Barra fixa', 4, 8], ['Remada curvada com barra', 4, 10], ['Remada baixa na polia', 3, 12], ['Face pull', 3, 15], ['Rosca direta com barra', 3, 10], ['Rosca martelo', 3, 12]]],
      ['Legs · Pernas', [['Agachamento com barra', 4, 8], ['Leg press 45°', 3, 12], ['Stiff com halteres', 3, 10], ['Cadeira extensora', 3, 12], ['Mesa flexora', 3, 12], ['Panturrilha em pé', 4, 15]]],
    ],
  },
  {
    nome: 'Glúteos e pernas 4x', modalidade: 'musculacao', nivel: 'intermediario', semanas: 8,
    descricao: 'Foco em glúteos e pernas, com um dia de superiores e core para equilibrar. Quatro treinos por semana.',
    dias: [
      ['A · Glúteos', [['Hip thrust com barra', 4, 10], ['Agachamento sumô', 3, 12], ['Coice na polia', 3, 15], ['Cadeira abdutora', 3, 15], ['Extensão de quadril em quatro apoios', 3, 15]]],
      ['B · Superiores e core', [['Puxada frontal', 3, 12], ['Supino reto com halteres', 3, 12], ['Desenvolvimento com halteres', 3, 10], ['Remada baixa na polia', 3, 12], ['Prancha abdominal (segundos)', 3, 40], ['Dead bug', 3, 10]]],
      ['C · Posterior e glúteos', [['Levantamento terra romeno', 4, 10], ['Stiff com halteres', 3, 12], ['Mesa flexora', 3, 12], ['Agachamento búlgaro', 3, 10], ['Ponte de glúteos unilateral', 3, 12]]],
      ['D · Pernas e cardio leve', [['Leg press 45°', 4, 12], ['Passada (avanço)', 3, 12], ['Cadeira extensora', 3, 15], ['Panturrilha em pé', 4, 15], ['Esteira: caminhada inclinada (minutos)', 1, 15]]],
    ],
  },
  {
    nome: 'Em casa, sem equipamento (3x)', modalidade: 'funcional', nivel: 'iniciante', semanas: 6,
    descricao: 'Três treinos com o peso do corpo, para fazer em casa sem nenhum material.',
    dias: [
      ['A · Pernas e glúteos', [['Agachamento livre', 4, 15], ['Afundo com halteres', 3, 10], ['Ponte de glúteos', 4, 15], ['Agachamento isométrico na parede', 3, 30], ['Panturrilha em pé', 3, 20]]],
      ['B · Peito, ombros e braços', [['Flexão de braço', 4, 8], ['Flexão pike (ombros)', 3, 8], ['Mergulho no banco', 3, 10], ['Prancha com toque no ombro', 3, 20], ['Superman (extensão lombar no solo)', 3, 12]]],
      ['C · Core e cardio', [['Polichinelo', 4, 40], ['Mountain climber', 4, 30], ['Abdominal bicicleta', 3, 20], ['Prancha abdominal (segundos)', 3, 40], ['Dead bug', 3, 10], ['Burpee', 3, 8]]],
    ],
  },
  {
    nome: 'Emagrecimento: força e cardio (4x)', modalidade: 'ambos', nivel: 'intermediario', semanas: 8,
    descricao: 'Dois treinos de força de corpo inteiro, um de intervalado e um cardio contínuo com core. Boa combinação para queimar gordura mantendo massa magra.',
    dias: [
      ['A · Força, corpo todo', [['Agachamento goblet', 3, 12], ['Supino reto com halteres', 3, 12], ['Remada unilateral com halter', 3, 12], ['Stiff com halteres', 3, 12], ['Desenvolvimento com halteres', 3, 12], ['Prancha abdominal (segundos)', 3, 40]]],
      ['B · Intervalado (HIIT)', [['Polichinelo', 4, 40], ['Agachamento com salto', 4, 15], ['Mountain climber', 4, 30], ['Burpee', 4, 10], ['Joelho alto (corrida estacionária)', 4, 30]]],
      ['C · Força, corpo todo', [['Leg press 45°', 3, 12], ['Puxada frontal', 3, 12], ['Flexão de braço', 3, 10], ['Afundo com halteres', 3, 12], ['Elevação lateral', 3, 12], ['Abdominal bicicleta', 3, 20]]],
      ['D · Cardio e core', [['Esteira: caminhada inclinada (minutos)', 1, 30], ['Bicicleta ergométrica (minutos)', 1, 15], ['Dead bug', 3, 10], ['Prancha lateral (segundos)', 3, 30], ['Russian twist', 3, 20]]],
    ],
  },
  {
    nome: 'Funcional 3x (condicionamento)', modalidade: 'funcional', nivel: 'intermediario', semanas: 6,
    descricao: 'Circuitos funcionais para força, explosão e condicionamento. Descanse pouco entre os exercícios do circuito.',
    dias: [
      ['A · Circuito de força', [['Agachamento goblet', 4, 12], ['Kettlebell swing', 4, 15], ['Flexão de braço', 4, 10], ['Remada invertida', 3, 10], ['Caminhada do fazendeiro (metros)', 3, 30]]],
      ['B · Explosão', [['Salto no caixote (box jump)', 4, 8], ['Arremesso de medicine ball', 4, 10], ['Battle rope (cordas navais)', 4, 30], ['Burpee', 4, 10], ['Corda de pular (minutos)', 3, 2]]],
      ['C · Core e mobilidade', [['Prancha abdominal (segundos)', 3, 40], ['Bird dog', 3, 10], ['Abdominal bicicleta', 3, 20], ['Agachamento profundo (mobilidade)', 2, 30], ['Rotação torácica (livro aberto)', 2, 10]]],
    ],
  },
  {
    nome: 'Calistenia iniciante (3x)', modalidade: 'funcional', nivel: 'iniciante', semanas: 8,
    descricao: 'Aprenda os movimentos básicos de calistenia: empurrar, puxar e agachar com o peso do corpo. Use progressões mais fáceis quando precisar.',
    dias: [
      ['A · Empurrar', [['Flexão de braço', 4, 8], ['Flexão diamante', 3, 6], ['Flexão pike (ombros)', 3, 6], ['Mergulho no banco', 3, 10], ['Prancha abdominal (segundos)', 3, 30]]],
      ['B · Puxar', [['Barra fixa', 4, 4], ['Remada invertida', 4, 8], ['Superman (extensão lombar no solo)', 3, 12], ['Elevação de joelhos suspenso', 3, 8], ['Dead bug', 3, 10]]],
      ['C · Pernas e core', [['Agachamento livre', 4, 15], ['Agachamento pistol assistido', 3, 5], ['Afundo com halteres', 3, 10], ['Ponte de glúteos unilateral', 3, 10], ['Abdominal infra (elevação de pernas)', 3, 12]]],
    ],
  },
  {
    nome: 'Saúde e longevidade (2x, iniciante 50+)', modalidade: 'musculacao', nivel: 'iniciante', semanas: 8,
    descricao: 'Dois treinos curtos e seguros por semana, com máquinas e movimentos básicos, equilíbrio e mobilidade. Libere com o médico antes de começar.',
    dias: [
      ['A · Força e equilíbrio', [['Agachamento isométrico na parede', 3, 20], ['Supino na máquina', 2, 12], ['Remada na máquina', 2, 12], ['Leg press 45°', 2, 12], ['Bird dog', 2, 8], ['Alongamento de peitoral na parede', 2, 30]]],
      ['B · Força e mobilidade', [['Subida no banco (step-up)', 2, 10], ['Puxada frontal', 2, 12], ['Desenvolvimento na máquina', 2, 12], ['Ponte de glúteos', 2, 12], ['Gato-camelo', 2, 10], ['Alongamento de posterior de coxa', 2, 30]]],
    ],
  },
  {
    nome: 'Corrida 5 km · Fase 1 (semanas 1 e 2)', modalidade: 'corrida', nivel: 'iniciante', semanas: 2,
    descricao: 'Começo da série para correr 5 km: intervalos de 1 minuto correndo e 2 minutos caminhando. Faça 3 vezes por semana, com um dia de descanso entre elas.',
    dias: [
      ['Dia 1 · Intervalado 1:2', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 8, 1], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de posterior de coxa', 2, 30]]],
      ['Dia 2 · Intervalado 1:2', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 8, 1], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de panturrilha', 2, 30]]],
      ['Dia 3 · Intervalado 1:2', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 8, 1], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de quadríceps', 2, 30]]],
    ],
  },
  {
    nome: 'Corrida 5 km · Fase 2 (semanas 3 e 4)', modalidade: 'corrida', nivel: 'iniciante', semanas: 2,
    descricao: 'Segunda fase: trechos de 3 a 5 minutos correndo, com 2 minutos de caminhada entre eles.',
    dias: [
      ['Dia 1 · 3 min correndo', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 5, 3], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de posterior de coxa', 2, 30]]],
      ['Dia 2 · 4 min correndo', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 4, 4], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de panturrilha', 2, 30]]],
      ['Dia 3 · 5 min correndo', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 3, 5], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de quadríceps', 2, 30]]],
    ],
  },
  {
    nome: 'Corrida 5 km · Fase 3 (semanas 5 e 6)', modalidade: 'corrida', nivel: 'iniciante', semanas: 2,
    descricao: 'Terceira fase: trechos longos, de 8 a 15 minutos correndo, com pouca pausa entre eles.',
    dias: [
      ['Dia 1 · 8 min correndo', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 3, 8], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de posterior de coxa', 2, 30]]],
      ['Dia 2 · 10 min correndo', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 2, 10], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de panturrilha', 2, 30]]],
      ['Dia 3 · 15 min correndo', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 2, 15], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de quadríceps', 2, 30]]],
    ],
  },
  {
    nome: 'Corrida 5 km · Fase 4 (semanas 7 e 8)', modalidade: 'corrida', nivel: 'iniciante', semanas: 2,
    descricao: 'Última fase: corrida contínua de 20 a 30 minutos, chegando aos 5 km. Mantenha o ritmo em que dá para conversar.',
    dias: [
      ['Dia 1 · 20 min contínuos', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 1, 20], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de posterior de coxa', 2, 30]]],
      ['Dia 2 · 25 min contínuos', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: corrida leve (minutos)', 1, 25], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de panturrilha', 2, 30]]],
      ['Dia 3 · 30 min (5 km)', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Corrida ao ar livre: trote (minutos)', 1, 30], ['Caminhada ao ar livre (minutos)', 1, 5], ['Alongamento de quadríceps', 2, 30]]],
    ],
  },
  {
    nome: 'Mobilidade e recuperação (2 dias)', modalidade: 'musculacao', nivel: 'iniciante', semanas: 4,
    descricao: 'Dois roteiros de mobilidade para os dias de descanso ou depois do treino: quadril e pernas, coluna e ombros.',
    dias: [
      ['Quadril e pernas', [['Agachamento profundo (mobilidade)', 2, 30], ['Mobilidade de quadril (90/90)', 2, 10], ['Alongamento de glúteo (figura 4)', 2, 30], ['Alongamento de posterior de coxa', 2, 30], ['Alongamento de quadríceps', 2, 30], ['Mobilidade de tornozelo', 2, 10]]],
      ['Coluna e ombros', [['Gato-camelo', 2, 10], ['Postura da criança', 2, 30], ['Rotação torácica (livro aberto)', 2, 10], ['Mobilidade de ombro com bastão', 2, 10], ['Alongamento de peitoral na parede', 2, 30], ['Alongamento de ombro (braço cruzado)', 2, 30], ['Cobra (extensão de coluna)', 2, 20]]],
    ],
  },

  // ---------- Treinos avulsos ----------
  {
    nome: 'Corpo todo em 30 minutos', modalidade: 'musculacao', nivel: 'iniciante', semanas: null,
    descricao: 'Treino curto de corpo inteiro para os dias corridos.',
    dias: [['Corpo todo', [['Agachamento goblet', 3, 12], ['Flexão de braço', 3, 10], ['Remada unilateral com halter', 3, 12], ['Ponte de glúteos', 3, 15], ['Prancha abdominal (segundos)', 3, 30]]]],
  },
  {
    nome: 'Peito e tríceps (treino avulso)', modalidade: 'musculacao', nivel: 'intermediario', semanas: null,
    dias: [['Peito e tríceps', [['Supino reto com barra', 4, 10], ['Supino inclinado com halteres', 3, 10], ['Peck deck (voador)', 3, 12], ['Tríceps na polia com barra reta', 3, 12], ['Tríceps coice', 3, 12]]]],
  },
  {
    nome: 'Costas e bíceps (treino avulso)', modalidade: 'musculacao', nivel: 'intermediario', semanas: null,
    dias: [['Costas e bíceps', [['Puxada frontal', 4, 10], ['Remada na máquina', 3, 12], ['Remada unilateral com halter', 3, 12], ['Rosca scott', 3, 10], ['Rosca martelo', 3, 12]]]],
  },
  {
    nome: 'Pernas completas (treino avulso)', modalidade: 'musculacao', nivel: 'intermediario', semanas: null,
    dias: [['Pernas completas', [['Agachamento com barra', 4, 10], ['Leg press 45°', 4, 12], ['Cadeira extensora', 3, 12], ['Cadeira flexora', 3, 12], ['Panturrilha no leg press', 4, 15]]]],
  },
  {
    nome: 'Ombros e trapézio (treino avulso)', modalidade: 'musculacao', nivel: 'intermediario', semanas: null,
    dias: [['Ombros e trapézio', [['Desenvolvimento Arnold', 4, 10], ['Elevação lateral na polia', 3, 12], ['Elevação frontal', 3, 12], ['Crucifixo inverso', 3, 15], ['Encolhimento com halteres', 4, 12]]]],
  },
  {
    nome: 'Abdômen e core em 15 minutos', modalidade: 'funcional', nivel: 'iniciante', semanas: null,
    dias: [['Core', [['Dead bug', 3, 10], ['Prancha abdominal (segundos)', 3, 40], ['Abdominal bicicleta', 3, 20], ['Prancha lateral (segundos)', 2, 30], ['Bird dog', 2, 10]]]],
  },
  {
    nome: 'Circuito funcional de 30 minutos', modalidade: 'funcional', nivel: 'intermediario', semanas: null,
    dias: [['Circuito', [['Agachamento goblet', 4, 12], ['Kettlebell swing', 4, 15], ['Flexão de braço', 4, 10], ['Remada invertida', 4, 10], ['Mountain climber', 4, 30], ['Prancha abdominal (segundos)', 3, 40]]]],
  },
  {
    nome: 'Cardio: tiros na esteira (20 min)', modalidade: 'corrida', nivel: 'intermediario', semanas: null,
    dias: [['Tiros na esteira', [['Esteira: caminhada rápida (minutos)', 1, 5], ['Esteira: tiros de velocidade (minutos)', 8, 1], ['Esteira: caminhada rápida (minutos)', 1, 5], ['Alongamento de panturrilha', 2, 30]]]],
  },
  {
    nome: 'Aquecimento geral (8 minutos)', modalidade: 'funcional', nivel: 'iniciante', semanas: null,
    dias: [['Aquecimento', [['Polichinelo', 2, 30], ['Gato-camelo', 1, 10], ['Rotação torácica (livro aberto)', 1, 10], ['Agachamento profundo (mobilidade)', 1, 20], ['Mobilidade de ombro com bastão', 1, 10]]]],
  },
  {
    nome: 'Alongamento pós-treino (10 minutos)', modalidade: 'musculacao', nivel: 'iniciante', semanas: null,
    dias: [['Alongamento', [['Alongamento de quadríceps', 2, 30], ['Alongamento de posterior de coxa', 2, 30], ['Alongamento de panturrilha', 2, 30], ['Alongamento de peitoral na parede', 2, 30], ['Alongamento de ombro (braço cruzado)', 2, 30], ['Alongamento de tríceps', 2, 30], ['Postura da criança', 1, 40]]]],
  },
];
