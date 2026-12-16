// Exercícios que existem para os TESTES do atendimento (src/lib/testes.js): comparar o aluno com ele mesmo ao longo dos meses.
// Todo teste usa um exercício da biblioteca; os que já existiam (agachamento, flexão, salto...) ficam como estão e
// os que faltavam entram aqui, compartilhados com todos os personais.
// Linha: [nome, categoria, grupo muscular, equipamento, explicação, busca em inglês para achar o vídeo].
// O sufixo do nome diz a unidade: "(segundos)", "(minutos)" e "(metros)"; os demais ("(centímetros)", "(watts)", "(bpm)", "(30 s)")
// são só informativos: quem mede é o próprio teste.

const TESTES = [
  ['Teste de Cooper: corrida de 12 minutos (metros)', 'Cardio', 'Corpo todo', 'Ao ar livre', 'Em pista ou rua plana e medida, corra o mais longe que conseguir em 12 minutos, em ritmo constante. Anote a distância total em metros. Aqueça 5 minutos antes e termine caminhando.', 'cooper test 12 minute run'],
  ['Corrida de 1 km: tempo (segundos)', 'Cardio', 'Corpo todo', 'Ao ar livre', 'Percurso plano de 1 km, aquecido. Corra o mais rápido que conseguir sem estourar no começo e anote o tempo total em segundos. Quanto menor o tempo, melhor.', '1 km time trial running'],
  ['Corrida de 5 km: tempo (minutos)', 'Cardio', 'Corpo todo', 'Ao ar livre', 'Percurso plano de 5 km, aquecido. Corra em esforço forte e constante e anote o tempo total em minutos (pode usar vírgula: 27,5). Quanto menor o tempo, melhor.', '5k time trial pacing'],
  ['Caminhada de 6 minutos (metros)', 'Cardio', 'Corpo todo', 'Ao ar livre', 'Em um corredor ou pista plana, ande o mais rápido que conseguir, sem correr, durante 6 minutos. Anote a distância total em metros. Bom para iniciantes e quem retoma os treinos.', 'six minute walk test'],
  ['Sprint de 20 m: tempo (segundos)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Largada parada em pé, atrás da linha. Corra 20 metros com o máximo de velocidade e cronometre até cruzar a linha de chegada. Descanse bem entre as tentativas. Quanto menor o tempo, melhor.', '20 meter sprint test'],
  ['Sentar e alcançar (centímetros)', 'Mobilidade', 'Posterior de coxa', 'Outros', 'Sentado no chão com as pernas esticadas e os pés apoiados na caixa, leve as mãos o mais longe possível sem dobrar os joelhos. Anote quantos centímetros passou da linha dos pés (negativo não vale: anote 0).', 'sit and reach test'],
  ['Dorsiflexão de tornozelo na parede (centímetros)', 'Mobilidade', 'Tornozelos', 'Peso do corpo', 'Em pé, de frente para a parede, leve o joelho até encostar nela sem levantar o calcanhar. Afaste o pé aos poucos e anote a maior distância (em cm) da ponta do dedão à parede em que ainda consegue.', 'knee to wall ankle dorsiflexion test'],
  ['Alcance das mãos atrás das costas (centímetros)', 'Mobilidade', 'Ombros', 'Peso do corpo', 'Uma mão passa por cima do ombro e outra por baixo, tentando se encontrar atrás das costas. Meça a distância entre os dedos em centímetros (0 se encostarem). Repita para o outro lado e anote o pior lado.', 'apley scratch test shoulder mobility'],
  ['Sentar e levantar da cadeira (30 s)', 'Força', 'Pernas', 'Peso do corpo', 'Braços cruzados no peito e costas retas. Em 30 segundos, levante e sente da cadeira o maior número de vezes, completando cada subida. Conte só as repetições completas.', '30 second chair stand test'],
  ['Bike: teste de 20 minutos (watts)', 'Cardio', 'Pernas', 'Ergômetro', 'Depois de aquecer, pedale 20 minutos no maior esforço constante que conseguir. Anote a potência média em watts (ou a carga média da bicicleta). Serve de base para as zonas de treino do ciclismo.', '20 minute ftp test cycling'],
  ['Nado de 400 m: tempo (segundos)', 'Cardio', 'Corpo todo', 'Outros', 'Depois de aquecer, nade 400 metros em esforço forte e constante, no estilo de preferência, e anote o tempo total em segundos. Quanto menor o tempo, melhor.', '400 m swim time trial'],
  ['Nado de 12 minutos (metros)', 'Cardio', 'Corpo todo', 'Outros', 'Nade sem parar durante 12 minutos, no estilo de preferência, e anote a distância total em metros (conte as piscinas). Mantenha o ritmo constante do começo ao fim.', '12 minute swim test'],
  ['Teste do degrau: pulso após 1 minuto (bpm)', 'Cardio', 'Pernas', 'Outros', 'Suba e desça um degrau de 40 cm por 3 minutos, no ritmo combinado (24 ciclos por minuto). Pare, sente e meça o pulso 1 minuto depois. Pulso mais baixo mostra recuperação melhor.', 'step test heart rate recovery'],
  ['Golpes no saco em 1 minuto', 'Potência', 'Corpo todo', 'Outros', 'Em guarda, golpeie o saco o mais rápido que conseguir durante 1 minuto, alternando jab e direto, com técnica. Conte só os golpes que acertam o saco com controle.', 'heavy bag punches one minute test'],
];

module.exports = { TESTES };
