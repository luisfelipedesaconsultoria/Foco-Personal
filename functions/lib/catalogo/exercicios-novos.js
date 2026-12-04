// Exercícios novos da biblioteca da plataforma (compartilhados com todos os treinadores).
// Linha: [nome, categoria, grupo muscular, equipamento, explicação, busca em inglês para achar o vídeo].
// O sufixo do nome diz a unidade: "(segundos)", "(minutos)" e "(metros)"; sem sufixo são repetições.
// Mantenha os nomes únicos: a sincronização (lib/catalogo/index.js) só cria o que ainda não existe.

const NOVOS = [
  // ---------- Peito ----------
  ['Supino inclinado na máquina', 'Força', 'Peito', 'Máquina', 'Banco ajustado para as pegadas ficarem na altura da parte alta do peito. Empurre sem tirar as costas do encosto e volte devagar, sentindo o peito alongar.', 'incline chest press machine'],
  ['Supino convergente (chest press articulado)', 'Força', 'Peito', 'Máquina', 'Pegadas na altura do meio do peito. Empurre os braços para frente fazendo as mãos se aproximarem e aperte o peito no final, sem travar os cotovelos.', 'plate loaded chest press machine'],
  ['Supino no smith', 'Força', 'Peito', 'Máquina', 'Banco alinhado sob a barra. Desça até o meio do peito com os cotovelos a 45° e empurre em linha reta, destravando a barra antes de começar.', 'smith machine bench press'],
  ['Crucifixo na máquina articulada', 'Força', 'Peito', 'Máquina', 'Cotovelos na altura dos ombros e peito aberto. Feche os braços à frente e volte devagar, sem soltar o peso.', 'chest fly machine'],
  ['Crossover baixo-alto na polia', 'Força', 'Peito', 'Polia / cabo', 'Polias baixas, tronco levemente inclinado. Suba os braços em arco até a altura do queixo apertando a parte alta do peito.', 'low to high cable fly'],
  ['Crossover alto-baixo na polia', 'Força', 'Peito', 'Polia / cabo', 'Polias altas, passo à frente. Desça os braços em arco até o umbigo e aperte a parte baixa do peito no final.', 'high to low cable fly'],
  ['Flexão com pés elevados', 'Força', 'Peito', 'Peso do corpo', 'Pés apoiados em um banco e corpo em linha reta. Desça até o peito quase tocar o chão e empurre sem deixar o quadril cair.', 'decline push up'],
  ['Mergulho nas paralelas', 'Força', 'Peito', 'Peso do corpo', 'Tronco levemente inclinado à frente para pegar o peito. Desça até os cotovelos formarem 90° e suba sem balançar.', 'chest dips'],
  ['Supino com pegada neutra e halteres', 'Força', 'Peito', 'Halteres', 'Palmas de frente uma para a outra e cotovelos próximos ao corpo. Desça com controle e suba sem bater os halteres, poupando os ombros.', 'neutral grip dumbbell bench press'],

  // ---------- Costas ----------
  ['Puxada articulada (máquina)', 'Força', 'Costas', 'Máquina', 'Peito aberto e ombros baixos. Puxe as pegadas levando os cotovelos para baixo e aperte as costas por um segundo antes de voltar devagar.', 'plate loaded lat pulldown machine'],
  ['Remada alta articulada (high row)', 'Força', 'Costas', 'Máquina', 'Peito apoiado no encosto. Puxe as pegadas em direção ao peito levando os cotovelos para trás e aperte as escápulas.', 'high row machine'],
  ['Remada baixa articulada', 'Força', 'Costas', 'Máquina', 'Peito apoiado e coluna neutra. Puxe levando os cotovelos rente ao corpo até o abdômen e volte devagar, sem soltar o peso.', 'plate loaded low row machine'],
  ['Remada T (barra T)', 'Força', 'Costas', 'Barra', 'Tronco inclinado, coluna neutra e peito aberto. Puxe a barra até o peito levando os cotovelos para trás, sem impulso.', 't bar row'],
  ['Remada apoiada no peito com halteres', 'Força', 'Costas', 'Halteres', 'Peito apoiado em um banco inclinado. Puxe os halteres levando os cotovelos para trás e aperte as escápulas, sem tirar o peito do banco.', 'chest supported dumbbell row'],
  ['Remada unilateral na polia', 'Força', 'Costas', 'Polia / cabo', 'Tronco firme e quadril alinhado. Puxe a pegada até a lateral do abdômen com o cotovelo rente ao corpo e volte alongando as costas.', 'single arm cable row'],
  ['Puxada unilateral na polia', 'Força', 'Costas', 'Polia / cabo', 'Sentado com o tronco firme, puxe a pegada até a altura do ombro levando o cotovelo para baixo e para o lado. Volte devagar.', 'single arm lat pulldown'],
  ['Barra fixa assistida (máquina)', 'Força', 'Costas', 'Máquina', 'Ajuste o contrapeso para conseguir fazer repetições limpas. Suba até o queixo passar da barra e desça com controle.', 'assisted pull up machine'],
  ['Barra fixa pegada neutra', 'Força', 'Costas', 'Peso do corpo', 'Palmas de frente uma para a outra. Comece com os braços estendidos, suba até o queixo passar da barra e desça devagar.', 'neutral grip pull up'],
  ['Remada com barra pegada supinada', 'Força', 'Costas', 'Barra', 'Tronco inclinado e coluna neutra. Puxe a barra até o abdômen com os cotovelos rentes ao corpo e aperte as costas no final.', 'underhand barbell row'],

  // ---------- Ombros ----------
  ['Elevação lateral na máquina', 'Força', 'Ombros', 'Máquina', 'Apoios na altura dos cotovelos. Abra os braços até a altura dos ombros sem encolher e volte devagar.', 'lateral raise machine'],
  ['Crucifixo inverso na máquina', 'Força', 'Ombros', 'Máquina', 'Peito apoiado no encosto. Abra os braços para trás apertando a parte de trás dos ombros e volte devagar.', 'rear delt fly machine'],
  ['Desenvolvimento no smith', 'Força', 'Ombros', 'Máquina', 'Banco quase reto e barra na altura do queixo. Empurre acima da cabeça sem arquear a lombar e desça com controle.', 'smith machine shoulder press'],
  ['Elevação lateral inclinada com halter', 'Força', 'Ombros', 'Halteres', 'Deitado de lado em um banco inclinado, suba o halter até a altura do ombro com o cotovelo levemente flexionado e desça devagar.', 'incline lateral raise'],
  ['Desenvolvimento com kettlebell', 'Força', 'Ombros', 'Kettlebell', 'Kettlebell apoiado no antebraço, punho firme. Empurre acima da cabeça com o abdômen contraído e desça controlando.', 'kettlebell overhead press'],
  ['Landmine press', 'Força', 'Ombros', 'Barra', 'Em pé ou ajoelhado, empurre a ponta da barra para frente e para cima, acompanhando o arco. Poupa o ombro e trabalha o core.', 'landmine press'],

  // ---------- Bíceps e tríceps ----------
  ['Rosca scott na máquina', 'Força', 'Bíceps', 'Máquina', 'Braços apoiados e axilas coladas ao banco. Suba até contrair o bíceps e desça devagar, sem soltar o peso embaixo.', 'preacher curl machine'],
  ['Rosca inclinada com halteres', 'Força', 'Bíceps', 'Halteres', 'Banco a 45° e braços soltos para trás. Suba girando o punho e desça alongando bem o bíceps, sem balançar.', 'incline dumbbell curl'],
  ['Rosca spider', 'Força', 'Bíceps', 'Halteres', 'Peito apoiado em um banco inclinado e braços soltos à frente. Suba sem balançar e aperte o bíceps no topo.', 'spider curl'],
  ['Rosca inversa com barra', 'Força', 'Antebraço', 'Barra', 'Pegada por cima, cotovelos fixos ao lado do corpo. Suba a barra sem dobrar os punhos e desça com controle.', 'reverse curl barbell'],
  ['Rosca de punho', 'Força', 'Antebraço', 'Halteres', 'Antebraços apoiados no banco, palmas para cima. Dobre os punhos subindo o halter e desça devagar. Fortalece a pegada.', 'wrist curl'],
  ['Tríceps na máquina (extensão sentado)', 'Força', 'Tríceps', 'Máquina', 'Cotovelos apoiados e costas no encosto. Estenda os braços por completo e volte devagar até a posição inicial.', 'triceps extension machine'],
  ['Tríceps francês na polia (corda)', 'Força', 'Tríceps', 'Polia / cabo', 'De costas para a polia, corda atrás da cabeça. Estenda os braços à frente mantendo os cotovelos fixos e volte alongando.', 'overhead cable triceps extension'],
  ['Tríceps unilateral na polia', 'Força', 'Tríceps', 'Polia / cabo', 'Cotovelo colado ao corpo, pegada por cima. Estenda o braço para baixo até travar e volte devagar.', 'single arm cable triceps pushdown'],
  ['Mergulho em banco com pés elevados', 'Força', 'Tríceps', 'Peso do corpo', 'Mãos no banco atrás do corpo e pés elevados em outro banco. Desça até 90° nos cotovelos e empurre de volta.', 'bench dips feet elevated'],

  // ---------- Pernas: quadríceps ----------
  ['Agachamento pêndulo (pendulum squat)', 'Força', 'Quadríceps', 'Máquina', 'Costas apoiadas e pés na plataforma. Desça o mais fundo que conseguir controlando o movimento e suba empurrando o chão. Pega bem o quadríceps.', 'pendulum squat machine'],
  ['Agachamento em V (V-squat)', 'Força', 'Quadríceps', 'Máquina', 'Ombros nos apoios e costas retas. Desça até as coxas ficarem paralelas ao chão e suba sem travar os joelhos.', 'v squat machine'],
  ['Agachamento belt squat', 'Força', 'Quadríceps', 'Máquina', 'Carga presa ao quadril, sem peso na coluna. Desça com o tronco ereto e suba empurrando o chão. Ótimo para quem tem a lombar sensível.', 'belt squat'],
  ['Leg press horizontal', 'Força', 'Quadríceps', 'Máquina', 'Costas apoiadas e pés na largura dos ombros. Desça até 90° nos joelhos e empurre sem travar no topo.', 'horizontal leg press'],
  ['Leg press unilateral', 'Força', 'Quadríceps', 'Máquina', 'Um pé na plataforma, quadril colado no encosto. Desça devagar até 90° e suba empurrando pelo calcanhar. Corrige diferença entre as pernas.', 'single leg press'],
  ['Cadeira extensora unilateral', 'Força', 'Quadríceps', 'Máquina', 'Costas apoiadas. Estenda um joelho de cada vez, segure um segundo no alto e desça devagar.', 'single leg extension machine'],
  ['Agachamento frontal com barra', 'Força', 'Quadríceps', 'Barra', 'Barra apoiada na frente dos ombros, cotovelos altos. Desça com o tronco ereto e suba empurrando o chão. Pede boa mobilidade.', 'front squat'],
  ['Agachamento com halteres', 'Força', 'Quadríceps', 'Halteres', 'Halteres ao lado do corpo, pés na largura dos ombros. Quadril para trás e para baixo, peito aberto, e suba empurrando o chão.', 'dumbbell squat'],
  ['Agachamento caixa (box squat)', 'Força', 'Quadríceps', 'Barra', 'Sente de leve no caixote, com o quadril para trás, e suba sem se jogar. Ajuda a controlar a profundidade e a técnica.', 'box squat'],
  ['Afundo reverso com halteres', 'Força', 'Quadríceps', 'Halteres', 'Dê um passo para trás e desça o joelho de trás perto do chão, com o tronco ereto. Suba empurrando pelo pé da frente. Mais gentil com o joelho.', 'reverse lunge dumbbell'],
  ['Afundo lateral', 'Força', 'Pernas', 'Halteres', 'Passo largo para o lado, quadril para trás e perna de apoio flexionada. Empurre o chão para voltar. Trabalha adutores e glúteos.', 'lateral lunge'],
  ['Cossack squat', 'Força', 'Pernas', 'Peso do corpo', 'Pés bem afastados. Desça de lado sobre uma perna mantendo a outra estendida e o calcanhar no chão, depois alterne. Mobilidade e força.', 'cossack squat'],

  // ---------- Pernas: posterior e glúteos ----------
  ['Cadeira flexora unilateral', 'Força', 'Posterior de coxa', 'Máquina', 'Sentado, uma perna de cada vez. Flexione o joelho puxando o calcanhar para baixo e volte devagar, sem soltar o peso.', 'single leg curl machine'],
  ['Mesa flexora em pé', 'Força', 'Posterior de coxa', 'Máquina', 'Em pé, apoie o corpo e flexione um joelho levando o calcanhar ao glúteo. Desça devagar sem balançar o quadril.', 'standing leg curl machine'],
  ['Nórdica (Nordic hamstring)', 'Força', 'Posterior de coxa', 'Peso do corpo', 'Joelhos no chão e tornozelos presos. Desça o tronco para frente o mais devagar possível, mantendo o quadril estendido. Previne lesão de posterior.', 'nordic hamstring curl'],
  ['Stiff unilateral com halter', 'Força', 'Posterior de coxa', 'Halteres', 'Em um pé só, incline o tronco levando o halter rente à perna e a outra perna para trás. Volte apertando o glúteo. Equilíbrio e posterior.', 'single leg romanian deadlift'],
  ['Levantamento terra com trap bar', 'Força', 'Corpo todo', 'Barra', 'Dentro da barra hexagonal, peito aberto e coluna neutra. Empurre o chão estendendo quadril e joelhos juntos. Mais seguro que a barra reta.', 'trap bar deadlift'],
  ['Levantamento terra sumô', 'Força', 'Corpo todo', 'Barra', 'Pés bem afastados e pegada por dentro das pernas. Peito aberto, empurre o chão e estenda o quadril no final. Foco em glúteos e adutores.', 'sumo deadlift'],
  ['Good morning com barra', 'Força', 'Posterior de coxa', 'Barra', 'Barra nas costas e joelhos levemente flexionados. Leve o quadril para trás inclinando o tronco com a coluna neutra e volte contraindo o glúteo.', 'barbell good morning'],
  ['Hip thrust na máquina', 'Força', 'Glúteos', 'Máquina', 'Costas apoiadas e carga sobre o quadril. Suba o quadril até alinhar com o tronco e aperte o glúteo por um segundo antes de descer.', 'hip thrust machine'],
  ['Hip thrust unilateral', 'Força', 'Glúteos', 'Peso do corpo', 'Costas no banco e uma perna estendida. Suba o quadril apertando o glúteo da perna de apoio, sem girar o tronco.', 'single leg hip thrust'],
  ['Glúteo na máquina (kickback)', 'Força', 'Glúteos', 'Máquina', 'Apoie o peito e estenda uma perna para trás contra a resistência, apertando o glúteo no final. Volte devagar sem arquear a lombar.', 'glute kickback machine'],
  ['Hiperextensão reversa (reverse hyper)', 'Força', 'Glúteos', 'Máquina', 'Deitado de bruços no aparelho, suba as pernas até alinhar com o tronco apertando glúteos e lombar. Desça com controle.', 'reverse hyperextension'],
  ['Clamshell com elástico (concha)', 'Força', 'Glúteos', 'Elástico', 'Deitado de lado, joelhos dobrados e elástico acima deles. Abra o joelho de cima sem girar o quadril e volte devagar. Ativa o glúteo médio.', 'banded clamshell'],
  ['Monster walk com mini band', 'Força', 'Glúteos', 'Elástico', 'Elástico acima dos joelhos ou tornozelos, joelhos levemente flexionados. Caminhe em diagonal mantendo a tensão e o quadril baixo.', 'monster walk band'],
  ['Elevação de quadril com pé no banco', 'Força', 'Glúteos', 'Peso do corpo', 'Pé de apoio no banco, costas no chão. Suba o quadril apertando o glúteo e desça sem encostar no chão.', 'single leg glute bridge'],

  // ---------- Panturrilha e tornozelo ----------
  ['Panturrilha em pé na máquina', 'Força', 'Panturrilha', 'Máquina', 'Ombros nos apoios e ponta dos pés na plataforma. Suba o máximo que conseguir, segure um segundo e desça alongando.', 'standing calf raise machine'],
  ['Panturrilha unilateral com halter', 'Força', 'Panturrilha', 'Halteres', 'Em um pé só na beirada do degrau, segurando um apoio. Suba o máximo, segure e desça alongando bem.', 'single leg calf raise'],
  ['Panturrilha burrinho', 'Força', 'Panturrilha', 'Máquina', 'Tronco inclinado à frente e carga sobre o quadril. Suba na ponta dos pés e desça alongando a panturrilha.', 'donkey calf raise'],
  ['Elevação de tibial (tibial raise)', 'Força', 'Tornozelos', 'Peso do corpo', 'Costas na parede e pés à frente. Suba as pontas dos pés mantendo os calcanhares no chão. Protege as canelas de corredores.', 'tibialis raise'],

  // ---------- Core ----------
  ['Abdominal na máquina', 'Força', 'Abdômen', 'Máquina', 'Segure as pegadas junto ao peito e flexione o tronco contraindo o abdômen. Volte devagar sem soltar o peso.', 'ab crunch machine'],
  ['Elevação de pernas no apoio (cadeira romana)', 'Força', 'Abdômen', 'Peso do corpo', 'Costas no encosto e antebraços nos apoios. Suba os joelhos ou as pernas sem balançar e desça devagar.', 'captain chair leg raise'],
  ['Abdominal canivete (V-up)', 'Força', 'Abdômen', 'Peso do corpo', 'Deitado, leve braços e pernas ao mesmo tempo em direção um ao outro formando um V. Desça com controle sem relaxar.', 'v up exercise'],
  ['Hollow hold (segundos)', 'Força', 'Core', 'Peso do corpo', 'Deitado, lombar colada no chão. Eleve ombros e pernas esticadas e segure a posição de banana com o abdômen contraído.', 'hollow body hold'],
  ['Pallof press', 'Força', 'Core', 'Polia / cabo', 'De lado para a polia, mãos junto ao peito. Estenda os braços à frente resistindo à rotação e volte. Core anti-rotação, ótimo para o esporte.', 'pallof press'],
  ['Lenhador na polia (wood chop)', 'Força', 'Core', 'Polia / cabo', 'Gire o tronco levando a pegada da polia alta para o lado oposto do quadril, com os braços quase estendidos e o quadril firme.', 'cable wood chop'],
  ['Prancha Copenhagen (segundos)', 'Força', 'Adutores', 'Peso do corpo', 'Apoie o lado de fora do joelho em um banco e a perna de cima em outro, corpo reto. Segure o quadril elevado. Fortalece os adutores e previne lesão na virilha.', 'copenhagen plank'],
  ['Equilíbrio unipodal (segundos)', 'Força', 'Tornozelos', 'Peso do corpo', 'Em um pé só, joelho levemente flexionado e quadril firme. Segure sem apoiar o outro pé. Treina o tornozelo e previne entorses.', 'single leg balance exercise'],
  ['Prancha com elevação de perna (segundos)', 'Força', 'Core', 'Peso do corpo', 'Na posição de prancha, eleve uma perna de cada vez sem girar o quadril, mantendo o corpo em linha reta.', 'plank leg lift'],
  ['Prancha com arrasto (segundos)', 'Força', 'Core', 'Peso do corpo', 'Em prancha alta, leve uma mão à outra em movimentos curtos sem balançar o quadril. Pés mais afastados deixam mais fácil.', 'plank shoulder tap'],
  ['Rotação com medicine ball na parede', 'Força', 'Core', 'Outros', 'De lado para a parede, gire o tronco arremessando a bola com força e pegue de volta. Treina a potência de rotação do chute e da corrida.', 'medicine ball rotational throw wall'],
  ['Abdominal infra no solo (reverso)', 'Força', 'Abdômen', 'Peso do corpo', 'Deitado, joelhos flexionados. Suba o quadril do chão levando os joelhos ao peito, sem usar impulso, e desça devagar.', 'reverse crunch'],

  // ---------- Corpo todo e funcional ----------
  ['Thruster com halteres', 'Cardio', 'Corpo todo', 'Halteres', 'Agache com os halteres nos ombros e, ao subir, empurre-os acima da cabeça num só movimento fluido. Condicionamento e força.', 'dumbbell thruster'],
  ['Turkish get-up', 'Força', 'Corpo todo', 'Kettlebell', 'Do chão até em pé com o peso estendido acima da cabeça, em etapas controladas. Começa leve: o mais importante é a técnica.', 'turkish get up'],
  ['Remada landmine', 'Força', 'Costas', 'Barra', 'Barra presa em um canto, tronco inclinado e coluna neutra. Puxe a ponta da barra até o peito levando os cotovelos para trás.', 'landmine row'],
  ['Rotação landmine', 'Força', 'Core', 'Barra', 'Em pé, segure a ponta da barra e gire o tronco de um lado ao outro em arco, com os braços estendidos e o quadril firme.', 'landmine rotation'],
  ['Caminhada com peso em uma mão (suitcase carry)', 'Força', 'Core', 'Halteres', 'Segure um peso só de um lado e caminhe sem inclinar o tronco, com o abdômen firme. Força o core a resistir à inclinação.', 'suitcase carry'],
  ['Arremesso de kettlebell (swing americano)', 'Cardio', 'Corpo todo', 'Kettlebell', 'Empurre o quadril para frente e leve o kettlebell até acima da cabeça. Controle a descida e repita sem perder a postura.', 'american kettlebell swing'],
  ['Empurrar trenó (metros)', 'Potência', 'Pernas', 'Outros', 'Mãos nas hastes, tronco inclinado e passos curtos e fortes. Empurre o trenó pela distância indicada. Base da aceleração de futebol e corrida.', 'sled push'],
  ['Puxar trenó de costas (metros)', 'Potência', 'Pernas', 'Outros', 'De costas para o trenó, segure a corda e caminhe para trás com passos firmes. Fortalece quadríceps e protege os joelhos.', 'backward sled drag'],
  ['Remada no TRX', 'Força', 'Costas', 'Peso do corpo', 'Segure as alças, corpo em linha reta e inclinado para trás. Puxe o peito até as mãos e volte devagar. Quanto mais inclinado, mais difícil.', 'trx row'],
  ['Flexão no TRX', 'Força', 'Peito', 'Peso do corpo', 'Mãos nas alças suspensas e corpo em linha reta. Desça até o peito passar das mãos e empurre de volta. Pede estabilidade de ombros e core.', 'trx push up'],
  ['Agachamento no TRX', 'Força', 'Quadríceps', 'Peso do corpo', 'Segure as alças para se equilibrar e desça o mais fundo que conseguir, com o peito aberto e o calcanhar no chão.', 'trx squat'],

  // ---------- Potência e pliometria (futebol e corrida) ----------
  ['Salto em profundidade (drop jump)', 'Potência', 'Pernas', 'Outros', 'Desça de uma caixa baixa e, assim que tocar o chão, salte o mais alto possível. Contato rápido com o chão. Para quem já tem base de força.', 'drop jump'],
  ['Salto horizontal (broad jump)', 'Potência', 'Pernas', 'Peso do corpo', 'Agache, balance os braços e salte para frente o mais longe possível, aterrissando suave com os joelhos flexionados.', 'standing broad jump'],
  ['Salto lateral (skater jump)', 'Potência', 'Pernas', 'Peso do corpo', 'Salte de lado de uma perna para a outra, como um patinador, aterrissando suave e estabilizando antes do próximo salto.', 'skater jumps'],
  ['Salto sobre barreiras', 'Potência', 'Pernas', 'Outros', 'Salte sobre barreiras baixas em sequência, com os dois pés e contato curto no chão. Ritmo constante e tronco ereto.', 'hurdle hops'],
  ['Salto unilateral (single leg hop)', 'Potência', 'Pernas', 'Peso do corpo', 'Em uma perna só, salte para frente e aterrisse na mesma perna, estabilizando o joelho. Prepara tornozelo e joelho para o jogo.', 'single leg hop'],
  ['Saltitos de corrida: bounding (metros)', 'Potência', 'Pernas', 'Ao ar livre', 'Corrida em passadas longas e saltadas, projetando o corpo à frente a cada passo. Desenvolve potência de passada.', 'bounding drill running'],
  ['Pogo jump (saltitos curtos)', 'Potência', 'Panturrilha', 'Peso do corpo', 'Saltitos rápidos com os joelhos quase estendidos, saltando só pelo tornozelo. Melhora a rigidez do tendão e a economia de corrida.', 'pogo jumps'],
  ['Salto em caixa unilateral', 'Potência', 'Pernas', 'Outros', 'Em uma perna só, salte sobre a caixa baixa e aterrisse firme. Desça andando. Força explosiva e controle do joelho.', 'single leg box jump'],
  ['Arremesso de medicine ball acima da cabeça', 'Potência', 'Corpo todo', 'Outros', 'Segure a bola atrás da cabeça e arremesse para frente com força usando o corpo todo. Treina a potência do arremesso lateral.', 'overhead medicine ball throw'],
  ['Salto vertical com contramovimento', 'Potência', 'Pernas', 'Peso do corpo', 'Agache rápido balançando os braços e salte o mais alto possível. Aterrisse suave e recomece com calma entre as repetições.', 'countermovement jump'],
  ['Agachamento com salto na barra hex', 'Potência', 'Pernas', 'Barra', 'Com a barra hexagonal leve, desça e salte explosivamente. Aterrisse com os joelhos macios e comece de novo com calma.', 'trap bar jump'],
  ['Clean pendurado (hang clean)', 'Potência', 'Corpo todo', 'Barra', 'Barra na altura dos joelhos, estenda quadril e joelhos com força e puxe a barra até os ombros. Peça orientação ao treinador antes.', 'hang power clean'],

  // ---------- Agilidade e velocidade ----------
  ['Tiro de aceleração (metros)', 'Agilidade', 'Corpo todo', 'Ao ar livre', 'Saída parada, tronco inclinado à frente e passos curtos e fortes que vão ficando mais longos. Esforço máximo na distância indicada.', 'acceleration sprint 20 meters'],
  ['Tiro de velocidade máxima (metros)', 'Agilidade', 'Corpo todo', 'Ao ar livre', 'Acelere por alguns passos e mantenha a velocidade máxima na distância indicada, relaxando ombros e rosto. Descanse bem entre os tiros.', 'maximum speed sprint'],
  ['Corrida em subida (segundos)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Suba uma rampa em esforço forte com passos curtos e tronco levemente inclinado. Volte caminhando para recuperar. Força e velocidade.', 'hill sprints'],
  ['Escada de agilidade (minutos)', 'Agilidade', 'Corpo todo', 'Outros', 'Passos rápidos e curtos dentro dos quadrados da escada, com os pés leves e olhar à frente. Varie os padrões a cada série.', 'agility ladder drills'],
  ['Circuito de cones em T (T-drill)', 'Agilidade', 'Corpo todo', 'Outros', 'Corra para frente, desloque-se de lado até os cones das pontas e volte de costas. Mudanças de direção rápidas com o quadril baixo.', 't drill agility'],
  ['Shuttle run 5-10-5', 'Agilidade', 'Corpo todo', 'Outros', 'Saída de lado, toque a linha à direita, corra até a da esquerda e volte ao centro. Treina frenagem e mudança de direção.', '5 10 5 shuttle drill'],
  ['Corrida lateral: shuffle (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Passos laterais rápidos, quadril baixo e pés sem cruzar. Mude de direção ao sinal. Treina a defesa e a marcação.', 'lateral shuffle drill'],
  ['Skipping A: passada alta (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Eleve o joelho à altura do quadril e pise sob o corpo com o pé ativo, braços em oposição. Educativo básico de corrida.', 'a skip running drill'],
  ['Skipping B: educativo de corrida (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Eleve o joelho, estenda a perna à frente e puxe o pé de volta ao chão sob o quadril. Melhora a mecânica da passada.', 'b skip running drill'],
  ['Anfersen: calcanhar no glúteo (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Corrida curta levando os calcanhares ao glúteo a cada passo, com o tronco ereto. Educativo para a fase de recuperação da passada.', 'butt kicks running drill'],
  ['Acelerações progressivas: strides (metros)', 'Agilidade', 'Corpo todo', 'Ao ar livre', 'Aumente a velocidade aos poucos ao longo de uns 80 m, chegando perto do ritmo forte sem sprintar. Relaxe e volte caminhando.', 'running strides'],
  ['Mini barreiras: passadas rápidas (minutos)', 'Agilidade', 'Pernas', 'Outros', 'Passe pelas mini barreiras com passos rápidos, um pé entre cada. Foco em frequência e contato curto com o chão.', 'mini hurdle drills'],

  // ---------- Corrida: treinos ----------
  ['Corrida contínua moderada (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Ritmo constante e confortável, em que ainda dá para falar frases curtas. Passos curtos, tronco ereto e braços relaxados a 90°.', 'steady running form'],
  ['Corrida no limiar (tempo run, minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Ritmo forte e sustentável, em que só dá para falar palavras soltas. Aqueça antes e mantenha a regularidade até o fim do bloco.', 'tempo run'],
  ['Corrida de recuperação (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Trote bem leve, mais lento do que o seu ritmo confortável. Serve para recuperar e soltar as pernas depois de um treino forte.', 'easy recovery run'],
  ['Corrida longa (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Ritmo leve e constante por mais tempo que o normal. Hidrate-se, controle a respiração e não saia forte demais.', 'long run'],
  ['Tiros de 200 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corra 200 m em esforço forte e recupere caminhando ou trotando até a respiração baixar. Mantenha o mesmo tempo em todos os tiros.', '200m repeats track'],
  ['Tiros de 400 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corra uma volta de pista em ritmo forte e recupere trotando bem leve. Tente manter o mesmo tempo em todas as repetições.', '400m repeats track'],
  ['Tiros de 800 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Duas voltas de pista em ritmo forte e sustentável, com recuperação trotando. Não saia rápido demais na primeira repetição.', '800m repeats'],
  ['Tiros de 1 km (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Mil metros em ritmo de prova de 5 a 10 km, com recuperação trotando. Mantenha a regularidade entre as repetições.', '1000m repeats'],
  ['Fartlek (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Alterne trechos fortes e leves sem relógio rígido, de acordo com o percurso e a sensação. Divertido e eficiente para o condicionamento.', 'fartlek run'],
  ['Corrida em ritmo de prova (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corra na velocidade que pretende manter na prova. Ajuda a ajustar o ritmo e a ganhar confiança no dia.', 'race pace run'],
  ['Corrida intervalada na esteira (minutos)', 'Cardio', 'Cardio', 'Máquina', 'Alterne um minuto forte e um leve, ajustando a velocidade da esteira. Segure nos apoios só para subir e descer.', 'treadmill interval run'],
  ['Corrida em esteira inclinada (minutos)', 'Cardio', 'Cardio', 'Máquina', 'Inclinação de 3 a 6% em ritmo moderado, sem se segurar nas barras. Simula subidas e fortalece panturrilhas e glúteos.', 'treadmill incline run'],
  ['Corrida na água ou piscina (minutos)', 'Cardio', 'Cardio', 'Outros', 'Corrida em águas profundas com colete, sem impacto. Mantenha a postura alta e os joelhos altos. Boa para recuperar.', 'aqua jogging deep water running'],

  // ---------- Cardio indoor e HIIT ----------
  ['Simulador de escada (minutos)', 'Cardio', 'Pernas', 'Máquina', 'Postura ereta, sem apoiar o peso nas mãos. Passos completos e ritmo constante. Alto gasto calórico com baixo impacto.', 'stair climber machine'],
  ['Ski erg (minutos)', 'Cardio', 'Corpo todo', 'Máquina', 'Puxe as alças de cima para baixo usando o tronco e as pernas, como num esqui. Ritmo constante e abdômen firme.', 'ski erg technique'],
  ['Assault bike (minutos)', 'Cardio', 'Corpo todo', 'Máquina', 'Pedale e empurre as alavancas ao mesmo tempo, em esforço alto. Ótimo para intervalados de alta intensidade.', 'air bike intervals'],
  ['Pular corda com salto duplo (minutos)', 'Cardio', 'Corpo todo', 'Outros', 'Saltos curtos e rápidos, passando a corda duas vezes por salto quando conseguir. Coordenação e condicionamento.', 'double unders jump rope'],
  ['Agachamento com arremesso de bola (wall ball)', 'Cardio', 'Corpo todo', 'Outros', 'Agache segurando a bola e, ao subir, arremesse na parede acima da cabeça. Pegue e repita em ritmo contínuo.', 'wall ball'],
  ['Remada com kettlebell em prancha', 'Força', 'Costas', 'Kettlebell', 'Em prancha alta com as mãos em halteres ou kettlebells, puxe um peso de cada vez sem girar o quadril.', 'renegade row'],
  ['Subida de degrau rápida (minutos)', 'Cardio', 'Pernas', 'Outros', 'Suba e desça do degrau em ritmo contínuo, alternando as pernas. Pise por inteiro no degrau e mantenha o tronco ereto.', 'step ups fast cardio'],

  // ---------- Mobilidade ----------
  ['Alongamento de flexores do quadril (couch stretch)', 'Mobilidade', 'Quadril', 'Peso do corpo', 'Joelho de trás no chão e o pé apoiado na parede ou banco. Empurre o quadril à frente até sentir a frente da coxa alongar.', 'couch stretch'],
  ['Alongamento de adutores (borboleta)', 'Mobilidade', 'Adutores', 'Peso do corpo', 'Sentado com as solas dos pés juntas, deixe os joelhos caírem para os lados e incline o tronco à frente com a coluna reta.', 'butterfly stretch'],
  ['Mobilidade de quadril em rotação (hip airplane)', 'Mobilidade', 'Quadril', 'Peso do corpo', 'Em uma perna só, incline o tronco e gire o quadril abrindo e fechando. Melhora mobilidade e estabilidade do quadril.', 'hip airplane'],
  ['Alongamento de tibial e canela', 'Mobilidade', 'Tornozelos', 'Peso do corpo', 'Ajoelhado, com o peito do pé no chão, sente de leve sobre os calcanhares até sentir a frente da canela alongar. Sem forçar.', 'tibialis anterior stretch'],
  ['Alongamento de iliotibial (cruzado em pé)', 'Mobilidade', 'Quadril', 'Peso do corpo', 'Cruze uma perna atrás da outra e incline o tronco para o lado oposto até sentir a lateral do quadril alongar.', 'it band stretch standing'],
  ['Mobilidade de coluna torácica no rolo', 'Mobilidade', 'Coluna', 'Outros', 'Deitado com o rolo atrás das costas e as mãos na nuca, estenda a coluna sobre o rolo e desloque-o devagar. Respire fundo.', 'thoracic extension foam roller'],
  ['Caminhada do urso (bear crawl, metros)', 'Mobilidade', 'Corpo todo', 'Peso do corpo', 'Em quatro apoios com os joelhos fora do chão, avance mão e pé opostos juntos mantendo as costas retas. Mobiliza ombros e core.', 'bear crawl'],
  ['Passada do aranha (spiderman) com rotação', 'Mobilidade', 'Quadril', 'Peso do corpo', 'Passo largo à frente em posição de afundo com as mãos no chão. Gire o tronco levando o braço ao teto e alterne. Aquece quadril e coluna.', 'spiderman lunge with rotation'],
];

module.exports = { NOVOS };
