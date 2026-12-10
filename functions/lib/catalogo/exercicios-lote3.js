// Terceiro lote da biblioteca da plataforma: calistenia, ciclismo, natação e lutas.
// Mesma linha dos outros lotes: [nome, categoria, grupo muscular, equipamento, explicação, busca em inglês para achar o vídeo].
// "(segundos)", "(minutos)" e "(metros)" no nome dizem a unidade; sem sufixo são repetições.

const BRUTO = [
  // ---------- Calistenia: barra e puxadas ----------
  ['Barra fixa pegada aberta', 'Força', 'Costas', 'Barra fixa', 'Mãos bem mais largas que os ombros, palmas para frente. Puxe o peito em direção à barra levando os cotovelos para baixo e desça até esticar os braços, sem balançar.', 'wide grip pull up'],
  ['Barra fixa supinada (chin-up)', 'Força', 'Bíceps', 'Barra fixa', 'Palmas viradas para você, mãos na largura dos ombros. Suba até o queixo passar a barra e desça devagar, com o corpo parado.', 'chin up'],
  ['Barra fixa com pausa no topo', 'Força', 'Costas', 'Barra fixa', 'Suba até o queixo passar a barra e segure por dois segundos antes de descer. A pausa tira o impulso e treina a força no ponto mais difícil.', 'pull up with pause at top'],
  ['Barra fixa negativa', 'Força', 'Costas', 'Barra fixa', 'Suba com um salto ou um degrau até o queixo passar a barra e desça o mais devagar que conseguir, em 3 a 5 segundos. Ótimo para quem ainda não faz a barra completa.', 'negative pull up'],
  ['Barra fixa com escápulas (scapular pull-up)', 'Força', 'Costas', 'Barra fixa', 'Pendurado com os braços esticados, puxe só as escápulas para baixo e para trás, levantando o corpo poucos centímetros. Ensina o início correto da barra.', 'scapular pull up'],
  ['Pendurado na barra (segundos)', 'Força', 'Antebraço', 'Barra fixa', 'Mãos na largura dos ombros, braços esticados e ombros ativos, sem encolher. Segure o tempo todo e respire. Fortalece pegada e ombros.', 'dead hang'],
  ['Remada invertida com pés elevados', 'Força', 'Costas', 'Barra fixa', 'Deitado sob a barra baixa com os pés em um banco e o corpo em linha reta. Puxe o peito até a barra e desça sem soltar o quadril.', 'feet elevated inverted row'],
  ['Barra fixa em L (L-sit pull-up)', 'Força', 'Costas', 'Barra fixa', 'Faça a barra com as pernas esticadas à frente, na altura do quadril. Mantenha as pernas paradas durante todo o movimento.', 'l-sit pull up'],
  ['Barra fixa explosiva (pull-up até o peito)', 'Potência', 'Costas', 'Barra fixa', 'Puxe com força para levar o peito até a barra, o mais rápido que conseguir, e desça com controle. Prepara o muscle-up.', 'explosive pull up chest to bar'],
  ['Muscle-up na barra', 'Potência', 'Corpo todo', 'Barra fixa', 'Puxada explosiva seguida de uma transição por cima da barra e de um empurrão até esticar os braços. Só tente depois de dominar a barra explosiva e o mergulho.', 'bar muscle up'],
  ['Elevação de pernas na barra com joelhos estendidos', 'Força', 'Abdômen', 'Barra fixa', 'Pendurado, suba as pernas esticadas até a altura do quadril sem balançar e desça devagar. Contraia o abdômen o tempo todo.', 'hanging straight leg raise'],
  ['Front lever com joelhos dobrados (segundos)', 'Força', 'Costas', 'Barra fixa', 'Pendurado, puxe o corpo até ficar horizontal, de costas para o chão e com os joelhos dobrados junto ao peito. Braços esticados e costas ativas.', 'tuck front lever'],
  ['Bandeira humana: progressão com joelhos (segundos)', 'Força', 'Core', 'Barra fixa', 'Agarrado a um poste ou barra vertical, mão de cima puxando e a de baixo empurrando, mantenha o corpo lateral e os joelhos dobrados. Treina os oblíquos e o ombro.', 'human flag tuck progression'],

  // ---------- Calistenia: empurrar ----------
  ['Flexão de joelhos', 'Força', 'Peito', 'Peso do corpo', 'Apoiado nos joelhos com o corpo reto do joelho à cabeça. Desça até o peito quase tocar o chão e empurre. Boa porta de entrada para a flexão completa.', 'knee push up'],
  ['Flexão inclinada (mãos elevadas)', 'Força', 'Peito', 'Peso do corpo', 'Mãos em um banco ou degrau e corpo em linha reta. Desça o peito até a borda e empurre. Quanto mais alto o apoio, mais fácil.', 'incline push up'],
  ['Flexão arqueiro (archer push-up)', 'Força', 'Peito', 'Peso do corpo', 'Mãos bem abertas. Desça levando o corpo para um lado enquanto o braço oposto fica esticado, e volte. Alterne os lados. Prepara a flexão com um braço só.', 'archer push up'],
  ['Flexão com palmas (clap push-up)', 'Potência', 'Peito', 'Peso do corpo', 'Desça e empurre com força suficiente para as mãos saírem do chão, bata palmas e receba com os cotovelos flexionados.', 'clap push up'],
  ['Flexão hindu', 'Força', 'Ombros', 'Peso do corpo', 'Partindo do cachorro olhando para baixo, mergulhe o peito rente ao chão e suba em arco até a extensão do tronco, voltando pelo mesmo caminho.', 'hindu push up'],
  ['Flexão em pseudo planche', 'Força', 'Ombros', 'Peso do corpo', 'Mãos viradas para os pés ao lado da cintura e corpo inclinado à frente. Faça a flexão mantendo a inclinação. Fortalece ombros e punhos.', 'pseudo planche push up'],
  ['Parada de mão na parede (segundos)', 'Força', 'Ombros', 'Peso do corpo', 'De costas ou de frente para a parede, suba os pés e fique em equilíbrio com o corpo alinhado. Empurre o chão para longe e mantenha o abdômen firme.', 'wall handstand hold'],
  ['Flexão de parada de mão na parede (handstand push-up)', 'Força', 'Ombros', 'Peso do corpo', 'Na parada de mão com os pés na parede, desça a cabeça até quase tocar o chão e empurre de volta. Comece pela versão com apoio de caixa se for preciso.', 'wall handstand push up'],
  ['Mergulho na barra reta (bar dip)', 'Força', 'Peito', 'Barra fixa', 'Apoiado sobre a barra com os braços esticados, desça o corpo até os cotovelos formarem 90° e empurre de volta. Fortalece a transição do muscle-up.', 'straight bar dip'],
  ['L-sit nas paralelas (segundos)', 'Força', 'Core', 'Paralelas', 'Apoiado nas paralelas com os braços esticados, mantenha as pernas esticadas à frente na altura do quadril. Ombros baixos e abdômen firme.', 'parallette l-sit'],
  ['Mergulho nas paralelas com pausa', 'Força', 'Tríceps', 'Paralelas', 'Desça até os cotovelos formarem 90° e segure por dois segundos antes de empurrar. Corpo reto e ombros longe das orelhas.', 'paused parallel bar dips'],

  // ---------- Calistenia: pernas e corpo ----------
  ['Agachamento pistola (pistol squat)', 'Força', 'Pernas', 'Peso do corpo', 'Em uma perna só, desça com a outra esticada à frente e suba sem apoio. Calcanhar no chão e joelho alinhado ao pé. Comece pela versão assistida.', 'pistol squat'],
  ['Agachamento sissy (sissy squat)', 'Força', 'Quadríceps', 'Peso do corpo', 'Em pé, apoie as mãos em algo firme, incline o corpo para trás e dobre os joelhos levando-os à frente com os calcanhares levantados. Isola o quadríceps.', 'sissy squat'],
  ['Agachamento com salto e aterrissagem silenciosa', 'Potência', 'Pernas', 'Peso do corpo', 'Agache, salte o mais alto que conseguir e receba com os joelhos flexionados, sem barulho. Treina potência e aterrissagem segura.', 'jump squat soft landing'],
  ['Afundo caminhando', 'Força', 'Pernas', 'Peso do corpo', 'Dê um passo longo, desça até o joelho de trás quase tocar o chão e suba levando a outra perna à frente. Tronco ereto e passos iguais.', 'walking lunge bodyweight'],
  ['Ponte de coluna (ponte alta)', 'Mobilidade', 'Coluna', 'Peso do corpo', 'Deitado de costas, mãos ao lado da cabeça e pés no chão. Empurre o corpo para cima em arco, esticando braços e pernas. Faça com cuidado e só até onde a lombar permitir.', 'wall bridge back mobility'],
  ['Caminhada do caranguejo (metros)', 'Força', 'Corpo todo', 'Peso do corpo', 'Mãos e pés no chão, barriga para cima e quadril elevado. Ande à frente e para trás mantendo o quadril alto.', 'crab walk exercise'],
  ['Caminhada do pato (metros)', 'Força', 'Pernas', 'Peso do corpo', 'Em agachamento profundo, ande para a frente alternando os pés, com o tronco ereto e o peso nos calcanhares.', 'duck walk exercise'],
  ['Subida de parede em prancha (wall walk)', 'Força', 'Ombros', 'Peso do corpo', 'Em prancha com os pés na parede, ande com as mãos em direção à parede enquanto os pés sobem, até ficar quase em parada de mão. Desça pelo mesmo caminho.', 'wall walk'],
  ['Burpee com flexão', 'Força', 'Corpo todo', 'Peso do corpo', 'Do burpee, desça até o peito tocar o chão, suba, traga os pés e salte. Mantenha o ritmo e o corpo alinhado na flexão.', 'burpee with push up'],

  // ---------- Ciclismo ----------
  ['Pedal de base em zona 2 (minutos)', 'Cardio', 'Cardio', 'Bicicleta', 'Pedal contínuo em ritmo em que dá para conversar, cadência entre 80 e 95 rpm. Constrói a base aeróbica sem fadiga excessiva.', 'cycling zone 2 training'],
  ['Pedal longo de resistência (minutos)', 'Cardio', 'Cardio', 'Bicicleta', 'Pedal longo em ritmo leve a moderado, com hidratação e alimentação ao longo do percurso. Prepara o corpo para provas e passeios longos.', 'long endurance bike ride'],
  ['Pedal de recuperação (minutos)', 'Cardio', 'Cardio', 'Bicicleta', 'Pedal bem leve, cadência confortável e sem esforço, para soltar as pernas depois de um dia difícil.', 'easy recovery bike ride'],
  ['Intervalos no limiar no pedal (minutos)', 'Cardio', 'Cardio', 'Bicicleta', 'Blocos de 8 a 12 minutos em ritmo forte e sustentável, com descanso leve entre eles. Eleva o ritmo que você consegue manter.', 'cycling threshold intervals'],
  ['Tiros curtos de pedal (sprints) (minutos)', 'Cardio', 'Pernas', 'Bicicleta', 'Sprints de 10 a 20 segundos em esforço máximo, seguidos de pedal bem leve para recuperar. Desenvolvem potência e velocidade.', 'cycling sprint intervals'],
  ['Pedal em subida com cadência baixa (minutos)', 'Cardio', 'Pernas', 'Bicicleta', 'Em subida ou carga alta, cadência de 50 a 60 rpm sentado, com tronco firme. Treina a força específica das pernas.', 'low cadence cycling strength'],
  ['Pedal com cadência alta (minutos)', 'Cardio', 'Pernas', 'Bicicleta', 'Cadência de 100 a 115 rpm com carga leve, sem balançar o quadril. Melhora a técnica e a eficiência da pedalada.', 'high cadence cycling drill'],
  ['Pedalada com uma perna (minutos)', 'Cardio', 'Pernas', 'Bicicleta', 'Pedale com uma perna de cada vez, alguns minutos para cada lado, com a outra apoiada. Corrige a pedalada e fortalece o ponto morto.', 'single leg cycling drill'],
  ['Rolo de treino em intervalos (minutos)', 'Cardio', 'Cardio', 'Ergômetro', 'Bicicleta no rolo ou ergométrica, alternando esforços fortes e descansos leves. Bom para dias de chuva e treino controlado.', 'indoor cycling interval workout'],
  ['Agachamento com pausa de três segundos', 'Força', 'Pernas', 'Barra', 'Desça controlado, pare por três segundos embaixo e suba com força. Fortalece o ponto mais fraco do agachamento e protege o joelho.', 'pause squat'],
  ['Prancha com alcance (segundos)', 'Força', 'Core', 'Peso do corpo', 'Em prancha, estenda um braço à frente sem girar o quadril e volte, alternando. Estabiliza o tronco, importante para pedalar sem dor lombar.', 'plank reach'],
  ['Gato-camelo em pé', 'Mobilidade', 'Coluna', 'Peso do corpo', 'Mãos nos joelhos, arredonde e estenda a coluna devagar. Alivia a lombar e o pescoço depois de muito tempo na bicicleta.', 'standing cat cow'],

  // ---------- Natação (dentro d’água) ----------
  ['Natação: nado costas (minutos)', 'Cardio', 'Corpo todo', 'Piscina', 'Nado de barriga para cima, braçadas alternadas e pernada constante. Mantenha o quadril alto e a cabeça parada.', 'backstroke swimming technique'],
  ['Natação: nado peito (minutos)', 'Cardio', 'Corpo todo', 'Piscina', 'Braçada em coração e pernada em tesoura simultânea, com respiração a cada ciclo. Ritmo constante e deslize no final.', 'breaststroke swimming'],
  ['Natação: nado borboleta (minutos)', 'Cardio', 'Corpo todo', 'Piscina', 'Ondulação do corpo, braçadas simultâneas e duas pernadas por ciclo. Exige técnica: comece com poucas repetições de 25 m.', 'butterfly swimming technique'],
  ['Natação: pernada de crawl com prancha (metros)', 'Cardio', 'Pernas', 'Piscina', 'Segure a prancha à frente e bata as pernas do quadril, com os pés relaxados. Fortalece as pernas e melhora o posicionamento do corpo.', 'kick drill with kickboard'],
  ['Natação: educativo com pull buoy (metros)', 'Cardio', 'Costas', 'Piscina', 'Com o pull buoy entre as coxas, nade só com os braços. Foco na braçada e no rolamento do corpo.', 'pull buoy swimming drill'],
  ['Natação: educativo de pegada (catch-up) (metros)', 'Cardio', 'Ombros', 'Piscina', 'Uma mão só começa a braçada depois que a outra encosta à frente. Melhora o alcance e a sincronização.', 'catch up drill freestyle'],
  ['Natação: respiração bilateral (metros)', 'Cardio', 'Corpo todo', 'Piscina', 'Respire a cada três braçadas, alternando os lados. Equilibra o nado e a musculatura do pescoço.', 'bilateral breathing freestyle'],
  ['Natação: tiros de 25 metros (metros)', 'Cardio', 'Corpo todo', 'Piscina', 'Séries de 25 m em velocidade alta, com descanso na borda até recuperar a respiração. Desenvolve velocidade e potência no nado.', 'swim sprint 25m'],
  ['Natação: série de 100 metros (metros)', 'Cardio', 'Corpo todo', 'Piscina', 'Séries de 100 m em ritmo constante e descanso curto entre elas. Constrói a resistência específica para o nado.', 'swim 100m repeats'],
  ['Natação: nado contínuo (minutos)', 'Cardio', 'Corpo todo', 'Piscina', 'Nade sem parar em ritmo confortável, contando as braçadas. Base aeróbica e técnica em prova longa.', 'continuous swimming workout'],

  // ---------- Natação (preparação fora d’água) ----------
  ['Rotação externa de ombro com elástico', 'Força', 'Ombros', 'Elástico', 'Cotovelo junto ao corpo e dobrado a 90°. Gire o antebraço para fora sem afastar o cotovelo e volte devagar. Protege o manguito rotador do nadador.', 'shoulder external rotation band'],
  ['Rotação interna de ombro com elástico', 'Força', 'Ombros', 'Elástico', 'Cotovelo junto ao corpo e dobrado a 90°. Gire o antebraço para dentro e volte devagar. Equilibra o ombro depois da rotação externa.', 'shoulder internal rotation band'],
  ['Elevação em Y, T e W no banco', 'Força', 'Costas', 'Halteres', 'Deitado de bruços sobre o banco inclinado, abra os braços em Y, depois em T e em W com halteres leves. Fortalece a parte posterior do ombro e as escápulas.', 'prone y t w raises'],
  ['Flexão escapular (scapular push-up)', 'Força', 'Ombros', 'Peso do corpo', 'Em prancha com os braços esticados, afunde e afaste as escápulas sem dobrar os cotovelos. Fortalece o serrátil, importante para a braçada.', 'scapular push up'],
  ['Puxada com elástico simulando a braçada', 'Força', 'Costas', 'Elástico', 'Elástico preso no alto, braços esticados à frente. Puxe em arco até a coxa com o cotovelo alto, imitando a braçada do crawl.', 'band straight arm pulldown swimmers'],
  ['Posição hidrodinâmica no solo (segundos)', 'Força', 'Core', 'Peso do corpo', 'Deitado de bruços ou de costas, braços esticados acima da cabeça, bíceps junto às orelhas e corpo todo alongado. Segure sem arquear a lombar.', 'streamline position dryland'],
  ['Alongamento de peito do pé e tornozelo (segundos)', 'Alongamento', 'Tornozelos', 'Peso do corpo', 'Ajoelhado, sente sobre os calcanhares com o peito do pé no chão. Aumenta a flexibilidade do tornozelo, o que melhora a pernada.', 'ankle plantar flexion stretch swimmers'],
  ['Alongamento de ombro por cima da cabeça (segundos)', 'Alongamento', 'Ombros', 'Peso do corpo', 'Braço esticado acima da cabeça, apoie a palma na parede e gire o tronco para o lado oposto. Amplitude para a fase de recuperação da braçada.', 'overhead shoulder stretch swimmers'],

  // ---------- Lutas ----------
  ['Combinação jab-direto-gancho de sombra (minutos)', 'Cardio', 'Corpo todo', 'Peso do corpo', 'Em guarda, solte jab, direto e gancho em sequência, girando o quadril e voltando à guarda. Rounds de 2 a 3 minutos.', 'jab cross hook shadow boxing'],
  ['Deslocamento e esquiva de boxe (minutos)', 'Cardio', 'Pernas', 'Peso do corpo', 'Em guarda, movimente-se para frente, para trás e para os lados com passos curtos, esquivando para os lados. Mantenha os joelhos flexionados.', 'boxing footwork and slip drill'],
  ['Muay thai de sombra (minutos)', 'Cardio', 'Corpo todo', 'Peso do corpo', 'Combine socos, chutes, joelhadas e cotoveladas no ar, com giro do quadril em cada golpe. Rounds de 3 minutos.', 'muay thai shadow boxing'],
  ['Chute baixo no saco (minutos)', 'Cardio', 'Pernas', 'Saco de pancada', 'Giro do quadril e do pé de apoio, atingindo a coxa do adversário com a canela. Mantenha a guarda alta e volte à posição.', 'muay thai low kick heavy bag'],
  ['Joelhadas no saco (minutos)', 'Cardio', 'Core', 'Saco de pancada', 'Agarre o saco com as duas mãos e puxe para baixo enquanto sobe o joelho com o quadril à frente, alternando as pernas.', 'muay thai knee strikes heavy bag'],
  ['Rounds no saco de pancada (minutos)', 'Cardio', 'Corpo todo', 'Saco de pancada', 'Rounds de 3 minutos com um minuto de descanso, alternando combinações de socos e chutes. Mantenha a técnica mesmo cansado.', 'heavy bag workout round'],
  ['Treino de manopla (minutos)', 'Cardio', 'Corpo todo', 'Manoplas', 'Em dupla, o parceiro segura as manoplas e chama combinações. Golpes rápidos e precisos, com o tronco girando.', 'boxing mitt work'],
  ['Fuga de quadril (metros)', 'Força', 'Core', 'Peso do corpo', 'Deitado de costas, empurre o pé no chão, afaste o quadril de lado e dobre o corpo em arco, alternando os lados. Fundamental no jiu-jitsu.', 'bjj hip escape shrimp drill'],
  ['Ponte e rolamento (bridge and roll)', 'Força', 'Core', 'Peso do corpo', 'Deitado de costas, empurre os pés, eleve o quadril e role sobre o ombro para o lado, saindo por cima. Troque de lado.', 'bjj upa bridge and roll'],
  ['Levantada técnica (technical stand-up)', 'Força', 'Corpo todo', 'Peso do corpo', 'Do chão, apoie uma mão e um pé, levante o quadril, passe a perna por trás e fique em guarda em pé sem perder a distância.', 'bjj technical stand up'],
  ['Rolamento de queda (breakfall)', 'Força', 'Corpo todo', 'Peso do corpo', 'Aprenda a cair sem se machucar: queixo no peito, braço batendo no chão e rolamento pelo ombro. Treine devagar, em colchão.', 'judo breakfall ukemi'],
  ['Isometria de pescoço com a mão (segundos)', 'Força', 'Pescoço', 'Peso do corpo', 'Empurre a cabeça contra a mão, de frente, de lado e de trás, sem deixar a cabeça se mexer. Fortalece o pescoço com segurança.', 'neck isometric exercise'],
  ['Arremesso de medicine ball no chão (slam ball)', 'Potência', 'Corpo todo', 'Medicine ball', 'Levante a bola acima da cabeça e arremesse com força no chão, agachando, e recolha para repetir. Potência e condicionamento.', 'slam ball'],
  ['Virada de pneu (tire flip)', 'Potência', 'Corpo todo', 'Pneu', 'Agache com as mãos sob o pneu, empurre com as pernas e vire-o girando as mãos para a frente. Costas retas o tempo todo.', 'tire flip'],
  ['Carregada de sandbag no ombro (metros)', 'Força', 'Corpo todo', 'Sandbag', 'Com o saco de areia sobre o ombro, caminhe em ritmo firme com o tronco ereto e o abdômen contraído. Troque de ombro na metade.', 'sandbag carry shoulder'],
  ['Agachamento com sandbag', 'Força', 'Pernas', 'Sandbag', 'Abrace o saco de areia junto ao peito, agache até as coxas ficarem paralelas ao chão e suba com o tronco ereto. A carga instável exige o abdômen.', 'sandbag bear hug squat'],
  ['Remada com corda naval alternada (minutos)', 'Cardio', 'Ombros', 'Corda naval', 'Ondas alternadas com as duas cordas, em semi-agachamento. Esforço de 20 a 30 segundos com descanso curto.', 'battle rope alternating waves'],
  ['Pegada com toalha na barra (segundos)', 'Força', 'Antebraço', 'Barra fixa', 'Pendure uma toalha na barra e segure as pontas com as duas mãos, ficando pendurado. Fortalece a pegada usada em lutas de agarre.', 'towel hang grip strength'],
  ['Sprawl e tiro (minutos)', 'Cardio', 'Corpo todo', 'Peso do corpo', 'Corra, faça um sprawl, levante e volte a correr em sequência. Treina a mudança entre queda e velocidade.', 'sprawl sprint drill mma conditioning'],
];

// O equipamento usa só os valores que a biblioteca já oferece no filtro.
const EQUIPAMENTO = { 'Barra fixa': 'Peso do corpo', Paralelas: 'Peso do corpo', Bicicleta: 'Ao ar livre', Piscina: 'Ao ar livre', 'Saco de pancada': 'Outros', Manoplas: 'Outros', 'Medicine ball': 'Outros', Pneu: 'Outros', Sandbag: 'Outros', 'Corda naval': 'Outros' };
const LOTE3 = BRUTO.map(([nome, cat, grupo, equip, expl, busca]) => [nome, cat, grupo, EQUIPAMENTO[equip] || equip, expl, busca]);

module.exports = { LOTE3 };
