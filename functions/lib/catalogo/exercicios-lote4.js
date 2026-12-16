// Quarto lote da biblioteca da plataforma: variações de musculação, funcional com implementos, Hyrox e endurance.
// Mesma linha dos outros lotes: [nome, categoria, grupo muscular, equipamento, explicação, busca em inglês para achar o vídeo].
// "(segundos)", "(minutos)" e "(metros)" no nome dizem a unidade; sem sufixo são repetições.

const LOTE4 = [
  // ---------- Musculação: peito ----------
  ['Supino reto com pausa', 'Força', 'Peito', 'Barra', 'Desça a barra até o peito e segure um segundo, sem relaxar nem rebater. Suba com força. A pausa tira o impulso e treina o ponto mais difícil do supino.', 'paused bench press'],
  ['Supino com halteres e pegada fechada (squeeze press)', 'Força', 'Peito', 'Halteres', 'Halteres juntos, apertando um contra o outro durante todo o movimento. Desça até o peito e suba mantendo a pressão. Mantém o peito ativo o tempo todo.', 'dumbbell squeeze press'],
  ['Supino declinado com halteres', 'Força', 'Peito', 'Halteres', 'Banco declinado, pés presos. Desça os halteres até a parte baixa do peito e suba sem bater um no outro. Acerta a parte de baixo do peito.', 'decline dumbbell press'],
  ['Crucifixo inclinado com halteres', 'Força', 'Peito', 'Halteres', 'Banco inclinado, cotovelos levemente dobrados. Abra os braços em arco até sentir o peito alongar e feche sem bater os halteres.', 'incline dumbbell fly'],
  ['Supino no chão com halteres (floor press)', 'Força', 'Peito', 'Halteres', 'Deitado no chão, desça os halteres até os cotovelos tocarem o piso e empurre. O chão limita a amplitude e poupa os ombros.', 'dumbbell floor press'],
  ['Flexão com mãos em anilhas (déficit)', 'Força', 'Peito', 'Peso do corpo', 'Mãos apoiadas em duas anilhas ou blocos. Desça o peito abaixo do nível das mãos para alongar mais o peito e empurre de volta com o corpo reto.', 'deficit push up'],
  ['Flexão com elástico nas costas', 'Força', 'Peito', 'Elástico', 'Passe o elástico pelas costas e prenda nas mãos. Faça a flexão normalmente: a tensão cresce no topo, onde o movimento fica mais fácil.', 'banded push up'],
  ['Crossover no banco inclinado na polia', 'Força', 'Peito', 'Polia / cabo', 'Banco inclinado entre as polias baixas. Abra e feche os braços em arco, com os cotovelos levemente dobrados, apertando a parte alta do peito.', 'incline cable fly'],

  // ---------- Musculação: costas ----------
  ['Remada Pendlay', 'Força', 'Costas', 'Barra', 'Tronco paralelo ao chão, barra parada no chão a cada repetição. Puxe a barra de uma vez até o abdômen e desça até o chão. Treina força e explosão das costas.', 'pendlay row'],
  ['Remada Meadows (landmine)', 'Força', 'Costas', 'Barra', 'Ponta da barra presa no chão, de lado para ela. Puxe a outra ponta em direção ao quadril, com o cotovelo para cima, e volte devagar.', 'meadows row'],
  ['Remada unilateral na polia em pé', 'Força', 'Costas', 'Polia / cabo', 'Polia na altura do peito, passo à frente. Puxe o cabo levando o cotovelo para trás e aperte a escápula, sem girar o tronco.', 'standing single arm cable row'],
  ['Puxada com pegada neutra estreita', 'Força', 'Costas', 'Polia / cabo', 'Pegada em V, palmas uma de frente para a outra. Puxe até o peito levando os cotovelos para baixo. Trabalha a parte baixa das costas e poupa os ombros.', 'neutral grip lat pulldown'],
  ['Pulldown com corda', 'Força', 'Costas', 'Polia / cabo', 'Em pé, corda na polia alta e braços quase esticados. Leve a corda até as coxas, com as costas contraídas, e volte devagar.', 'rope straight arm pulldown'],
  ['Barra fixa com peso', 'Força', 'Costas', 'Peso do corpo', 'Cinto com anilha ou halter entre os pés. Suba até o queixo passar a barra e desça devagar. Só para quem já faz mais de 10 barras limpas.', 'weighted pull up'],
  ['Remada com elástico', 'Força', 'Costas', 'Elástico', 'Elástico preso à frente, braços esticados. Puxe até o abdômen levando os cotovelos para trás e aperte as escápulas por um segundo.', 'resistance band seated row'],
  ['Hiperextensão com anilha', 'Força', 'Coluna', 'Outros', 'No banco de hiperextensão, segure uma anilha junto ao peito. Desça o tronco com a coluna reta e suba até alinhar o corpo, sem arquear demais.', 'weighted back extension'],

  // ---------- Musculação: ombros ----------
  ['Push press', 'Potência', 'Ombros', 'Barra', 'Barra apoiada nos ombros. Flexione levemente os joelhos e use o impulso das pernas para empurrar a barra acima da cabeça. Desça com controle.', 'push press'],
  ['Elevação lateral deitado de lado', 'Força', 'Ombros', 'Halteres', 'Deitado de lado em um banco inclinado, suba o halter até a altura do ombro com o cotovelo levemente dobrado. Mantém a tensão na parte mais difícil.', 'side lying lateral raise'],
  ['Elevação lateral na polia atrás do corpo', 'Força', 'Ombros', 'Polia / cabo', 'Polia baixa atrás do corpo, cabo cruzado. Suba o braço de lado até o ombro. O cabo mantém tensão desde a posição de baixo.', 'cable lateral raise behind back'],
  ['Remada alta com barra W', 'Força', 'Ombros', 'Barra', 'Barra W com pegada na largura dos ombros. Suba a barra até a altura do peito, cotovelos acima das mãos, sem passar do queixo.', 'ez bar upright row'],
  ['Crucifixo inverso na polia', 'Força', 'Ombros', 'Polia / cabo', 'Polias na altura dos ombros, cabos cruzados. Abra os braços para trás até alinhar com o tronco e aperte a parte de trás dos ombros.', 'cable reverse fly'],
  ['Face pull com elástico', 'Força', 'Ombros', 'Elástico', 'Elástico preso na altura do rosto. Puxe em direção à testa abrindo os cotovelos e girando os punhos para fora. Cuida do ombro e da postura.', 'band face pull'],
  ['Desenvolvimento com kettlebell de cabeça para baixo (bottoms-up)', 'Força', 'Ombros', 'Kettlebell', 'Segure o kettlebell de cabeça para baixo e empurre acima da cabeça sem deixar balançar. Exige estabilidade do ombro e firmeza no punho.', 'bottoms up kettlebell press'],

  // ---------- Musculação: braços ----------
  ['Rosca Bayesian na polia', 'Força', 'Bíceps', 'Polia / cabo', 'De costas para a polia baixa, braço atrás do corpo. Flexione o cotovelo mantendo-o parado. O bíceps trabalha alongado e fica sob tensão o tempo todo.', 'bayesian cable curl'],
  ['Rosca direta com barra W', 'Força', 'Bíceps', 'Barra', 'Barra W com pegada confortável para os punhos. Suba sem balançar o tronco e desça devagar até esticar os cotovelos.', 'ez bar curl'],
  ['Rosca Zottman', 'Força', 'Bíceps', 'Halteres', 'Suba o halter com a palma para cima, gire o punho no topo e desça com a palma para baixo. Trabalha bíceps e antebraço na mesma série.', 'zottman curl'],
  ['Rosca martelo na corda', 'Força', 'Bíceps', 'Polia / cabo', 'Corda na polia baixa, pegada neutra. Suba as mãos até os ombros mantendo os cotovelos junto ao corpo. Pega o braquial e o antebraço.', 'cable rope hammer curl'],
  ['Rosca com elástico', 'Força', 'Bíceps', 'Elástico', 'Pise no elástico e segure as pontas. Suba até os ombros com os cotovelos parados e desça devagar. Boa opção para viagem e casa.', 'resistance band bicep curl'],
  ['Extensão de tríceps acima da cabeça na polia', 'Força', 'Tríceps', 'Polia / cabo', 'De costas para a polia, corda atrás da cabeça. Estenda os cotovelos até esticar os braços. O tríceps trabalha alongado e recebe muito estímulo.', 'overhead cable triceps extension'],
  ['Extensão de tríceps unilateral com halter', 'Força', 'Tríceps', 'Halteres', 'Um halter atrás da cabeça, cotovelo apontado para cima. Estenda o braço sem abrir o cotovelo e volte devagar.', 'single arm overhead triceps extension'],
  ['Supino fechado com halteres', 'Força', 'Tríceps', 'Halteres', 'Halteres juntos e cotovelos junto ao corpo. Desça até o peito e empurre apertando o tríceps no final.', 'close grip dumbbell press'],
  ['JM press', 'Força', 'Tríceps', 'Barra', 'Meio caminho entre o supino fechado e a extensão de tríceps. Desça a barra em direção ao queixo, flexionando só os cotovelos, e suba.', 'jm press'],
  ['Tríceps na polia com pegada supinada', 'Força', 'Tríceps', 'Polia / cabo', 'Barra reta na polia alta, pegada com as palmas para cima. Estenda os cotovelos sem afastá-los do corpo. Enfatiza a cabeça medial do tríceps.', 'reverse grip triceps pushdown'],
  ['Extensão de tríceps com elástico', 'Força', 'Tríceps', 'Elástico', 'Elástico preso no alto. Estenda os cotovelos até esticar os braços e volte devagar, sem deixar os cotovelos subirem.', 'band triceps pushdown'],

  // ---------- Musculação: pernas ----------
  ['Agachamento Zercher', 'Força', 'Pernas', 'Barra', 'Barra apoiada na dobra dos cotovelos, junto ao abdômen. Agache mantendo o tronco ereto. Exige muito de core e quadríceps.', 'zercher squat'],
  ['Agachamento com calcanhares elevados', 'Força', 'Quadríceps', 'Halteres', 'Calcanhares sobre uma anilha, halter junto ao peito. O tornozelo menos exigido deixa o joelho ir à frente e trabalha mais o quadríceps.', 'heel elevated goblet squat'],
  ['Passada caminhando com halteres', 'Força', 'Pernas', 'Halteres', 'Halteres ao lado do corpo. Dê passos longos alternados, descendo o joelho de trás perto do chão e subindo sem apoiar o pé de trás.', 'walking lunges dumbbells'],
  ['Afundo com pé da frente elevado', 'Força', 'Pernas', 'Halteres', 'Pé da frente sobre uma anilha ou degrau baixo. Desça o joelho de trás e suba empurrando o calcanhar. Aumenta a amplitude e o trabalho de glúteo.', 'front foot elevated lunge'],
  ['Leg press com pés baixos', 'Força', 'Quadríceps', 'Máquina', 'Pés baixos na plataforma, na largura dos ombros. Desça até 90° e suba sem travar os joelhos. Enfatiza o quadríceps.', 'low foot placement leg press'],
  ['Subida lateral no banco (lateral step-up)', 'Força', 'Pernas', 'Halteres', 'De lado para o banco, suba com uma perna e leve a outra ao lado. Desça com controle. Trabalha glúteo médio e coxa.', 'lateral step up'],
  ['Agachamento com salto e halteres', 'Potência', 'Pernas', 'Halteres', 'Halteres leves ao lado do corpo. Agache e salte o mais alto que conseguir, aterrissando com os joelhos flexionados.', 'dumbbell jump squat'],
  ['Hack reverso', 'Força', 'Glúteos', 'Máquina', 'De frente para o apoio da máquina hack. Agache e suba empurrando o apoio com os calcanhares, sentindo os glúteos e posteriores.', 'reverse hack squat'],

  // ---------- Musculação: posteriores e glúteos ----------
  ['Levantamento terra com déficit', 'Força', 'Posterior de coxa', 'Barra', 'Em pé sobre uma anilha, puxe a barra do chão com as costas retas. O déficit aumenta o alcance e o trabalho de posteriores. Só com técnica boa no terra.', 'deficit deadlift'],
  ['Levantamento terra com pausa', 'Força', 'Posterior de coxa', 'Barra', 'Suba a barra do chão, pare dois segundos logo abaixo dos joelhos e continue. Fortalece o ponto de menor eficiência e ensina a manter as costas.', 'paused deadlift'],
  ['Nórdica assistida com elástico', 'Força', 'Posterior de coxa', 'Elástico', 'Joelhos no chão, pés presos, elástico no peito segurando a descida. Desça o tronco devagar e suba com o apoio do elástico. Prepara a nórdica completa.', 'banded nordic hamstring curl'],
  ['Flexora com bola suíça', 'Força', 'Posterior de coxa', 'Outros', 'Deitado, calcanhares sobre a bola e quadril elevado. Puxe a bola em direção ao glúteo e estenda. Trabalha posteriores e estabilidade.', 'stability ball hamstring curl'],
  ['Flexora com deslizador (slider leg curl)', 'Força', 'Posterior de coxa', 'Peso do corpo', 'Deitado com o quadril elevado e os calcanhares em deslizadores. Leve os pés em direção ao glúteo e estenda devagar.', 'slider hamstring curl'],
  ['Levantamento terra romeno unilateral com kettlebell', 'Força', 'Posterior de coxa', 'Kettlebell', 'Em uma perna só, kettlebell na mão oposta. Incline o tronco levando a outra perna para trás, costas retas, e volte. Trabalha equilíbrio e posterior.', 'single leg romanian deadlift kettlebell'],
  ['Hip thrust com mini band', 'Força', 'Glúteos', 'Barra', 'Mini band acima dos joelhos. Eleve o quadril empurrando os joelhos para fora e aperte os glúteos no topo.', 'banded hip thrust'],
  ['Hip thrust com pausa', 'Força', 'Glúteos', 'Barra', 'Suba o quadril até o topo e segure dois segundos apertando os glúteos antes de descer. A pausa aumenta o tempo sob tensão.', 'paused hip thrust'],
  ['Abdução de quadril na polia em pé', 'Força', 'Glúteos', 'Polia / cabo', 'Tornozeleira presa à polia baixa. Abra a perna de lado sem inclinar o tronco e volte devagar. Trabalha glúteo médio.', 'standing cable hip abduction'],
  ['Ponte de sapo (frog pump)', 'Força', 'Glúteos', 'Peso do corpo', 'Deitado, plantas dos pés juntas e joelhos abertos. Suba o quadril rapidamente e aperte os glúteos. Boa para volume alto e conexão com o glúteo.', 'frog pump'],
  ['Hidrante (fire hydrant) com elástico', 'Força', 'Glúteos', 'Elástico', 'Em quatro apoios com mini band acima dos joelhos. Abra o joelho de lado até a altura do quadril sem girar o tronco e volte.', 'banded fire hydrant'],
  ['Pull-through na polia', 'Força', 'Glúteos', 'Polia / cabo', 'De costas para a polia baixa, corda entre as pernas. Dobre o quadril levando-o para trás e estenda apertando os glúteos. Ensina a dobradiça do quadril.', 'cable pull through'],
  ['Coice na polia em pé com tornozeleira', 'Força', 'Glúteos', 'Polia / cabo', 'Tornozeleira na polia baixa. Estenda a perna para trás sem arquear a lombar e aperte o glúteo no final.', 'standing cable glute kickback'],
  ['Passada longa focada em glúteos', 'Força', 'Glúteos', 'Halteres', 'Passo bem largo e tronco levemente inclinado à frente. Desça e suba empurrando o calcanhar da frente. O passo longo aumenta o trabalho do glúteo.', 'glute focused lunge'],
  ['Hip thrust unilateral com halter', 'Força', 'Glúteos', 'Halteres', 'Costas apoiadas no banco, uma perna esticada e a outra com o pé no chão e o halter sobre o quadril. Suba o quadril sem girar a pelve.', 'single leg dumbbell hip thrust'],
  ['Panturrilha unilateral no degrau', 'Força', 'Panturrilha', 'Peso do corpo', 'Em um degrau, apoiado em uma perna. Desça o calcanhar além do degrau e suba na ponta do pé. Amplitude completa.', 'single leg calf raise on step'],
  ['Panturrilha sentado com halter', 'Força', 'Panturrilha', 'Halteres', 'Sentado, halter sobre o joelho. Suba os calcanhares o máximo possível e desça alongando a panturrilha.', 'seated dumbbell calf raise'],

  // ---------- Musculação: abdômen e core ----------
  ['Pallof press ajoelhado', 'Força', 'Core', 'Polia / cabo', 'De joelhos de lado para a polia. Estenda os braços à frente sem deixar o corpo girar e volte ao peito. Treina a antirrotação.', 'half kneeling pallof press'],
  ['Prancha com arrasto de anilha', 'Força', 'Core', 'Outros', 'Em prancha alta, puxe uma anilha de um lado ao outro com a mão, sem balançar o quadril. Treina estabilidade do core.', 'plank weight drag'],
  ['Elevação de pernas deitado', 'Força', 'Abdômen', 'Peso do corpo', 'Lombar colada no chão. Suba as pernas esticadas até 90° e desça devagar sem encostar no chão.', 'lying leg raise'],
  ['Abdominal reverso com elevação de quadril', 'Força', 'Abdômen', 'Peso do corpo', 'Deitado, joelhos em 90°. Eleve o quadril do chão levando os joelhos ao peito, usando o abdômen, sem balançar.', 'reverse crunch'],
  ['Prancha RKC (segundos)', 'Força', 'Core', 'Peso do corpo', 'Prancha de antebraços apertando glúteos, abdômen e punhos ao máximo, com os cotovelos puxando em direção aos pés. Segure pouco tempo com contração máxima.', 'rkc plank'],
  ['Russian twist com anilha', 'Força', 'Abdômen', 'Outros', 'Sentado com o tronco inclinado e os pés elevados, gire a anilha de um lado ao outro, levando-a ao lado do quadril.', 'weighted russian twist'],
  ['Dead bug com elástico', 'Força', 'Core', 'Elástico', 'Deitado, braços esticados segurando o elástico. Estenda braço e perna opostos devagar e volte, mantendo a lombar no chão.', 'banded dead bug'],

  // ---------- Funcional com implementos ----------
  ['Sandbag clean', 'Potência', 'Corpo todo', 'Outros', 'Do chão, puxe o saco de areia explosivamente até o peito, passando os cotovelos por baixo. Estende quadril e joelhos juntos.', 'sandbag clean'],
  ['Sandbag ao ombro (shouldering)', 'Potência', 'Corpo todo', 'Outros', 'Do chão, agache e jogue o saco de areia sobre um ombro com uma explosão das pernas. Troque o lado a cada repetição.', 'sandbag shouldering'],
  ['Afundo com sandbag no ombro', 'Força', 'Pernas', 'Outros', 'Saco de areia sobre um ombro. Faça o afundo reverso mantendo o tronco ereto. Troque de ombro na metade das repetições.', 'sandbag shoulder lunge'],
  ['Thruster com sandbag', 'Força', 'Corpo todo', 'Outros', 'Saco de areia junto ao peito. Agache e, ao subir, empurre o saco acima da cabeça em um único movimento.', 'sandbag thruster'],
  ['Slam ball com rotação', 'Potência', 'Core', 'Outros', 'Eleve a bola acima da cabeça e arremesse com força ao chão, ao lado do corpo, com rotação do tronco. Alterne os lados.', 'rotational slam ball'],
  ['Kettlebell clean', 'Potência', 'Corpo todo', 'Kettlebell', 'Do chão ou entre as pernas, puxe o kettlebell até a posição de rack no ombro sem deixar bater no antebraço. Dobradiça de quadril explosiva.', 'kettlebell clean'],
  ['Kettlebell clean and press', 'Potência', 'Corpo todo', 'Kettlebell', 'Faça o clean até o ombro e empurre o kettlebell acima da cabeça. Desça e repita do outro lado.', 'kettlebell clean and press'],
  ['Kettlebell snatch', 'Potência', 'Corpo todo', 'Kettlebell', 'Do balanço entre as pernas, leve o kettlebell acima da cabeça em um só movimento fluido e trave o braço no topo. Exige técnica: aprenda com carga leve.', 'kettlebell snatch'],
  ['Kettlebell windmill', 'Força', 'Core', 'Kettlebell', 'Kettlebell esticado acima da cabeça. Incline o tronco de lado deslizando a mão livre pela perna, olhando para o peso. Mobilidade e estabilidade.', 'kettlebell windmill'],
  ['Kettlebell halo', 'Mobilidade', 'Ombros', 'Kettlebell', 'Segure o kettlebell de cabeça para baixo e gire-o ao redor da cabeça, perto do corpo. Solta ombros e escápulas.', 'kettlebell halo'],
  ['Kettlebell swing com uma mão', 'Potência', 'Posterior de coxa', 'Kettlebell', 'Balance o kettlebell com uma mão, empurrando o quadril à frente. O tronco resiste à rotação. Troque de mão no meio da série.', 'single arm kettlebell swing'],
  ['Carregada com kettlebells em rack (metros)', 'Força', 'Core', 'Kettlebell', 'Um kettlebell em cada ombro, na posição de rack, caminhe com o tronco ereto. Trabalha core, ombros e postura.', 'double kettlebell rack carry'],
  ['Thruster com kettlebell', 'Potência', 'Corpo todo', 'Kettlebell', 'Kettlebells em rack. Agache e empurre acima da cabeça ao subir, em um só movimento contínuo.', 'kettlebell thruster'],
  ['Batida de corda naval (battle rope slam)', 'Cardio', 'Ombros', 'Outros', 'Levante as duas pontas da corda acima da cabeça e bata no chão com força, agachando levemente. Esforço de 20 a 30 segundos.', 'battle rope slams'],
  ['Agachamento landmine (landmine squat)', 'Força', 'Pernas', 'Barra', 'Ponta da barra presa no chão, segurada junto ao peito. Agache mantendo o tronco ereto. O ângulo poupa a lombar.', 'landmine squat'],
  ['Landmine press com rotação', 'Potência', 'Ombros', 'Barra', 'Barra presa no chão, empurre a ponta à frente girando o pé e o quadril. Integra pernas, core e ombro.', 'landmine rotational press'],
  ['Flexão de pernas no TRX (hamstring curl)', 'Força', 'Posterior de coxa', 'Peso do corpo', 'Deitado com os calcanhares nas alças e o quadril elevado, puxe os pés em direção ao glúteo mantendo o quadril alto.', 'trx hamstring curl'],
  ['Avanço com TRX', 'Força', 'Pernas', 'Peso do corpo', 'Pé de trás na alça, afundo com a perna da frente no chão. A alça exige estabilidade e trabalha equilíbrio.', 'trx suspended lunge'],
  ['Elevação em Y no TRX', 'Força', 'Ombros', 'Peso do corpo', 'De frente para o ponto de fixação, incline o corpo e leve os braços acima da cabeça em Y. Fortalece o trapézio inferior.', 'trx y fly'],
  ['Passe de medicine ball na parede', 'Potência', 'Peito', 'Outros', 'De frente para a parede, arremesse a bola do peito com as duas mãos e receba na volta. Potência de empurrar.', 'medicine ball chest pass'],
  ['Arremesso lateral de medicine ball', 'Potência', 'Core', 'Outros', 'De lado para a parede, gire o tronco e arremesse a bola com força, recebendo-a de volta. Potência rotacional.', 'medicine ball rotational throw'],
  ['Marreta no pneu (sledgehammer)', 'Cardio', 'Corpo todo', 'Outros', 'Com a marreta nas duas mãos, bata no pneu com todo o corpo, usando quadril e core. Alterne o lado da pegada.', 'sledgehammer tire slam'],
  ['Power clean', 'Potência', 'Corpo todo', 'Barra', 'Do chão, puxe a barra explosivamente e receba-a nos ombros com os cotovelos à frente. Exige técnica: aprenda com carga leve e supervisão.', 'power clean'],
  ['Thruster com barra', 'Potência', 'Corpo todo', 'Barra', 'Barra em rack nos ombros. Agache e empurre a barra acima da cabeça ao subir, em um movimento contínuo.', 'barbell thruster'],
  ['Carregada com barra em rack (metros)', 'Força', 'Core', 'Barra', 'Barra apoiada à frente dos ombros, caminhe com o tronco ereto. Exige core, ombros e postura.', 'front rack barbell carry'],
  ['Flexão com mãos na bola suíça', 'Força', 'Peito', 'Outros', 'Mãos sobre a bola, corpo em linha reta. Desça controlando a instabilidade e empurre sem deixar o quadril cair.', 'stability ball push up'],
  ['Pinça com anilhas (segundos)', 'Força', 'Antebraço', 'Outros', 'Duas anilhas lisas juntas, segure apertando as faces entre os dedos e o polegar. Fortalece a pegada.', 'plate pinch hold'],
  ['Subida no degrau com salto (step-up explosivo)', 'Potência', 'Pernas', 'Peso do corpo', 'Suba no degrau com uma perna e salte, trocando a perna no ar e aterrissando com a outra. Potência unilateral.', 'jumping step up'],

  // ---------- Hyrox ----------
  ['Ski erg em distância (metros)', 'Cardio', 'Corpo todo', 'Ergômetro', 'Estação do Hyrox: puxe as alças do ergômetro com o corpo todo, dobrando o quadril, em ritmo forte e sustentável. Foco no ritmo, não na explosão inicial.', 'skierg technique'],
  ['Remo ergométrico em distância (metros)', 'Cardio', 'Corpo todo', 'Ergômetro', 'Estação do Hyrox: pernas, tronco e braços em sequência. Mantenha cadência estável e evite começar rápido demais.', 'rowing machine technique 1000m'],
  ['Burpee com salto à frente (metros)', 'Cardio', 'Corpo todo', 'Peso do corpo', 'Estação do Hyrox: burpee e, ao levantar, salto longo à frente. Repita até completar a distância sem perder o ritmo.', 'burpee broad jump'],
  ['Avanço com sandbag (metros)', 'Força', 'Pernas', 'Outros', 'Estação do Hyrox: saco de areia nos ombros, avanços alternados com o joelho de trás tocando o chão. Mantenha o tronco ereto.', 'sandbag lunges hyrox'],
  ['Puxar trenó pesado com corda (metros)', 'Força', 'Costas', 'Outros', 'Estação do Hyrox: sentado ou em pé, puxe a corda mão sobre mão trazendo o trenó até você, mantendo o quadril baixo.', 'hyrox sled pull'],
  ['Corrida de 1 km em ritmo de prova (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corra um quilômetro no ritmo planejado para a prova, entre as estações. Treina manter o ritmo cansado.', 'running 1km pace hyrox'],
  ['Corrida comprometida: tiros após estação (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Logo depois de um esforço de força (trenó, wall ball), corra em ritmo de prova. Ensina o corpo a correr com as pernas cansadas.', 'compromised running hyrox'],

  // ---------- Endurance ----------
  ['Tempo run: corrida em ritmo moderado (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corrida contínua em ritmo moderadamente difícil, no limite do conforto, depois de um aquecimento. Eleva o limiar do cansaço.', 'tempo run workout'],
  ['Corrida progressiva (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Comece leve e aumente o ritmo aos poucos até terminar forte. Ensina a controlar o ritmo e a correr cansado.', 'progressive run'],
  ['Subidas repetidas (minutos)', 'Cardio', 'Pernas', 'Ao ar livre', 'Suba uma ladeira em esforço forte e desça trotando para recuperar. Fortalece pernas e melhora a economia de corrida.', 'hill repeats running'],
  ['Trote regenerativo (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corrida bem leve, de conversa fácil, depois de um dia pesado. Ajuda na recuperação sem somar muito estresse.', 'easy recovery run'],
  ['Remo em zona 2 (minutos)', 'Cardio', 'Corpo todo', 'Ergômetro', 'Remo contínuo em ritmo confortável, com boa técnica. Constrói base aeróbica com pouco impacto.', 'rowing zone 2'],
  ['Caminhada com mochila (rucking, minutos)', 'Cardio', 'Pernas', 'Ao ar livre', 'Caminhada em passo firme com uma mochila com carga leve a moderada. Constrói base aeróbica e resistência de pernas e costas.', 'rucking workout'],
];

module.exports = { LOTE4 };
