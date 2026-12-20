// Testes físicos do atendimento: o personal mede o aluno e compara com ele mesmo ao longo dos meses.
// Todo teste usa um exercício DA BIBLIOTECA (mesmo nome, com vídeo e explicação); o que muda é como o resultado é medido:
//   · "carga"  : peso × repetições (o app estima a força máxima, o 1RM);
//   · "reps"   : máximo de repetições (peso do corpo, ou dentro de um tempo combinado);
//   · "valor"  : um número em segundos, metros, centímetros, watts... (tempo de prova, distância, altura de salto);
//                `melhor` diz se subir ou descer é melhorar.
// Tudo é gravado no mesmo banco das cargas (treino_registros), então "última vez", recordes e relatórios enxergam os testes.
import { unidadeDoExercicio } from "./metodos";

export const GRUPOS = [
  { id: "forca", nome: "Força", curto: "Força" },
  { id: "resistencia", nome: "Resistência muscular", curto: "Resistência" },
  { id: "potencia", nome: "Potência", curto: "Potência" },
  { id: "agilidade", nome: "Agilidade e velocidade", curto: "Agilidade" },
  { id: "cardio", nome: "Cardio", curto: "Cardio" },
  { id: "mobilidade", nome: "Mobilidade e equilíbrio", curto: "Mobilidade" },
];

const CARGA = "Quanto peso você move em poucas repetições. O app estima a sua força máxima (1RM) para comparar mês a mês, sem precisar levantar o máximo de verdade.";

// nome = nome do exercício na biblioteca. `o` = o que o teste mostra (aparece para o aluno); `como` = como aplicar (para o personal).
export const TESTES = [
  { nome: "Agachamento livre", grupo: "forca", medida: "carga", o: CARGA, como: "Aqueça e escolha uma carga para 3 a 8 repetições firmes, com a profundidade combinada. Lance a carga e as repetições da melhor série." },
  { nome: "Supino reto com barra", grupo: "forca", medida: "carga", o: CARGA, como: "Escápulas firmes no banco, barra até o meio do peito, sem quicar. Escolha uma carga para 3 a 8 repetições e lance a melhor série." },
  { nome: "Levantamento terra", grupo: "forca", medida: "carga", o: CARGA, como: "Coluna neutra e barra junto ao corpo. Escolha uma carga para 3 a 6 repetições com técnica firme e lance a melhor série." },
  { nome: "Remada curvada com barra", grupo: "forca", medida: "carga", o: CARGA, como: "Tronco firme e inclinado, puxe a barra ao abdômen sem impulso. Escolha uma carga para 5 a 8 repetições." },
  { nome: "Desenvolvimento com halteres", grupo: "forca", medida: "carga", o: CARGA, como: "Sentado ou em pé, empurre os halteres acima da cabeça sem arquear. Escolha uma carga para 5 a 8 repetições (peso de cada halter)." },
  { nome: "Leg press 45°", grupo: "forca", medida: "carga", o: CARGA, como: "Pés na largura dos ombros, desça até 90° sem tirar o quadril do banco. Escolha uma carga para 5 a 10 repetições." },
  { nome: "Puxada frontal", grupo: "forca", medida: "carga", o: CARGA, como: "Peito aberto, barra até a altura do queixo, sem balançar o tronco. Escolha uma carga para 6 a 10 repetições." },
  { nome: "Hip thrust com barra", grupo: "forca", medida: "carga", o: CARGA, como: "Costas apoiadas no banco, suba até alinhar o quadril ao tronco e segure 1 s. Escolha uma carga para 5 a 10 repetições." },

  { nome: "Flexão de braço", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantas flexões você faz sem parar, com boa técnica. Mostra a resistência de peito, ombros, tríceps e core.", como: "Corpo alinhado, peito quase no chão. Conte só as repetições completas e pare na primeira que perder a técnica." },
  { nome: "Barra fixa", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantas barras você faz sem parar. É um bom termômetro da força relativa das costas e dos braços (peso do corpo).", como: "Pegada na largura dos ombros, queixo acima da barra, descida completa. Conte só as repetições completas." },
  { nome: "Mergulho nas paralelas", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantos mergulhos você faz sem parar. Mostra a resistência de peito e tríceps com o peso do corpo.", como: "Ombros afastados das orelhas, desça até 90° no cotovelo e suba estendendo. Conte só as repetições completas." },
  { nome: "Abdominal completo (sit-up)", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantos abdominais você faz em 1 minuto. Mostra a resistência do abdômen.", como: "Cronometre 1 minuto, pés apoiados, subida completa até os cotovelos tocarem os joelhos. Conte as repetições completas." },
  { nome: "Burpee", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantos burpees você faz em 1 minuto. Mostra o condicionamento do corpo todo em alta intensidade.", como: "Cronometre 1 minuto. Peito no chão e salto com palmas acima da cabeça em cada repetição. Conte as completas." },
  { nome: "Sentar e levantar da cadeira (30 s)", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantas vezes você levanta de uma cadeira em 30 segundos. Mostra a força e a autonomia das pernas no dia a dia.", como: "Cadeira firme (cerca de 43 cm), braços cruzados no peito. Conte as subidas completas em 30 segundos." },
  { nome: "Golpes no saco em 1 minuto", grupo: "resistencia", medida: "reps", unidade: "golpes", o: "Quantos golpes você acerta no saco em 1 minuto. Mostra o condicionamento específico das lutas.", como: "Cronometre 1 minuto, em guarda, alternando jab e direto com técnica. Conte só os golpes que acertam o saco." },
  { nome: "Prancha abdominal (segundos)", grupo: "resistencia", medida: "valor", unidade: "s", melhor: "maior", casas: 0, o: "Quanto tempo você segura a prancha com o corpo alinhado. Mostra a resistência do core.", como: "Cotovelos sob os ombros, quadril alinhado. Pare o cronômetro quando o quadril cair ou subir. Lance o tempo em segundos." },
  { nome: "Prancha lateral (segundos)", grupo: "resistencia", medida: "valor", unidade: "s", melhor: "maior", casas: 0, o: "Quanto tempo você segura a prancha de lado. Mostra a resistência dos oblíquos e a estabilidade do tronco.", como: "Cotovelo sob o ombro, quadril alto. Cronometre cada lado e lance o menor tempo (o lado mais fraco)." },

  { nome: "Salto vertical com contramovimento", grupo: "potencia", medida: "valor", unidade: "cm", melhor: "maior", casas: 1, o: "A altura do seu salto. Mostra a potência das pernas, que ajuda em corrida, futebol e em qualquer movimento explosivo.", como: "Marque a altura do alcance em pé e a do salto na parede (ou use um tapete de salto). Lance a diferença em cm da melhor de 3 tentativas." },
  { nome: "Salto horizontal (broad jump)", grupo: "potencia", medida: "valor", unidade: "cm", melhor: "maior", casas: 0, o: "A distância do seu salto para a frente. Mostra a potência de pernas e quadril.", como: "Largada parada, pés atrás da linha, impulsione com os braços. Meça do calcanhar mais próximo da linha. Lance a melhor de 3 tentativas em cm." },
  { nome: "Arremesso de medicine ball acima da cabeça", grupo: "potencia", medida: "valor", unidade: "m", melhor: "maior", casas: 1, o: "A distância do seu arremesso. Mostra a potência do corpo todo, de pernas a ombros.", como: "Bola de 3 kg (mulheres) ou 5 kg (homens), em pé, arremesso com as duas mãos. Meça a distância até o primeiro toque, em metros. Melhor de 3." },

  { nome: "Shuttle run 5-10-5", grupo: "agilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo que você leva para mudar de direção em corrida curta. Quanto menor o tempo, melhor a agilidade.", como: "Saída no centro, toque a linha de 5 m à direita, depois a de 10 m à esquerda e volte ao centro. Cronometre em segundos (melhor de 3)." },
  { nome: "Circuito de cones em T (T-drill)", grupo: "agilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo que você leva para correr, deslocar de lado e voltar de costas num circuito em T. Quanto menor, melhor.", como: "Cones em T: 9 m à frente, depois 4,5 m para cada lado. Frente, lateral para os dois lados e volta de costas. Cronometre (melhor de 3)." },
  { nome: "Sprint de 20 m: tempo (segundos)", grupo: "agilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo que você leva para correr 20 metros em velocidade máxima. Quanto menor, melhor a aceleração.", como: "Largada em pé atrás da linha, 20 m demarcados. Cronometre até cruzar a linha (melhor de 3, com descanso completo)." },

  { nome: "Teste de Cooper: corrida de 12 minutos (metros)", grupo: "cardio", medida: "valor", unidade: "m", melhor: "maior", casas: 0, o: "A distância que você corre em 12 minutos. Dela o app estima o seu VO2 máximo, um bom indicador do condicionamento aeróbico.", como: "Pista ou rua plana e medida. Corra o mais longe possível em 12 minutos, em ritmo constante, e lance a distância total em metros." },
  { nome: "Corrida de 1 km: tempo (segundos)", grupo: "cardio", medida: "valor", unidade: "s", melhor: "menor", casas: 0, o: "O tempo que você leva para correr 1 km. Quanto menor, melhor o seu ritmo.", como: "Percurso plano de 1 km, aquecido, sem estourar no começo. Lance o tempo total em segundos." },
  { nome: "Corrida de 5 km: tempo (minutos)", grupo: "cardio", medida: "valor", unidade: "min", melhor: "menor", casas: 2, o: "O tempo que você leva para correr 5 km. Quanto menor, melhor a sua resistência de corrida.", como: "Percurso plano de 5 km, esforço forte e constante. Lance o tempo total em minutos (27,5 = 27 min 30 s)." },
  { nome: "Caminhada de 6 minutos (metros)", grupo: "cardio", medida: "valor", unidade: "m", melhor: "maior", casas: 0, o: "A distância que você caminha em 6 minutos. Mostra a capacidade aeróbica de forma segura, ótimo para quem está começando.", como: "Corredor ou pista plana, caminhada rápida sem correr por 6 minutos. Lance a distância total em metros." },
  { nome: "Bike: teste de 20 minutos (watts)", grupo: "cardio", medida: "valor", unidade: "W", melhor: "maior", casas: 0, o: "A potência média que você sustenta pedalando por 20 minutos. É a base para as zonas de treino do ciclismo.", como: "Depois de aquecer, 20 minutos no maior esforço constante. Lance a potência média em watts." },
  { nome: "Nado de 400 m: tempo (segundos)", grupo: "cardio", medida: "valor", unidade: "s", melhor: "menor", casas: 0, o: "O tempo que você leva para nadar 400 m. Quanto menor, melhor a sua resistência no nado.", como: "Depois de aquecer, 400 m em esforço forte e constante no estilo de preferência. Lance o tempo em segundos." },
  { nome: "Nado de 12 minutos (metros)", grupo: "cardio", medida: "valor", unidade: "m", melhor: "maior", casas: 0, o: "A distância que você nada em 12 minutos. Mostra a resistência aeróbica no nado.", como: "Nade sem parar por 12 minutos em ritmo constante e lance a distância total em metros." },
  { nome: "Teste do degrau: pulso após 1 minuto (bpm)", grupo: "cardio", medida: "valor", unidade: "bpm", melhor: "menor", casas: 0, o: "Seu pulso 1 minuto depois do esforço. Quanto mais baixo, melhor a recuperação do coração.", como: "Degrau de 40 cm por 3 minutos (24 ciclos por minuto). Sente e meça o pulso 1 minuto depois. Lance em batimentos por minuto." },

  { nome: "Sentar e alcançar (centímetros)", grupo: "mobilidade", medida: "valor", unidade: "cm", melhor: "maior", casas: 1, o: "Até onde suas mãos chegam com as pernas esticadas. Mostra a flexibilidade da parte de trás das pernas e da lombar.", como: "Pés na caixa, joelhos esticados, mãos sobrepostas. Banco de Wells: lance a leitura da régua (a marca de 23 cm é a linha dos pés). Melhor de 3." },
  { nome: "Dorsiflexão de tornozelo na parede (centímetros)", grupo: "mobilidade", medida: "valor", unidade: "cm", melhor: "maior", casas: 1, o: "A distância máxima do pé à parede em que o joelho ainda encosta sem levantar o calcanhar. Mostra a mobilidade do tornozelo.", como: "Joelho encosta na parede, calcanhar no chão. Afaste o pé aos poucos e meça do dedão à parede. Lance o pior lado." },
  { nome: "Alcance das mãos atrás das costas (centímetros)", grupo: "mobilidade", medida: "valor", unidade: "cm", melhor: "menor", casas: 1, o: "A distância entre as mãos atrás das costas. Quanto menor, melhor a mobilidade dos ombros.", como: "Uma mão por cima do ombro, outra por baixo. Meça a distância entre os dedos (se encostarem, lance 0,1). Lance o pior lado." },
  { nome: "Equilíbrio unipodal (segundos)", grupo: "mobilidade", medida: "valor", unidade: "s", melhor: "maior", casas: 0, o: "Quanto tempo você fica em um pé só sem se apoiar. Mostra o equilíbrio e a estabilidade do tornozelo e do quadril.", como: "Olhos abertos, mãos na cintura, sem apoio. Cronometre cada pé e lance o menor tempo (até 60 s)." },
  // ---- Crianças e jovens (PROESP-Br, FITNESSGRAM, Eurofit) ----
  { nome: "Arremesso de medicine ball 2 kg (PROESP-Br)", grupo: "potencia", medida: "valor", unidade: "cm", melhor: "maior", casas: 0, o: "A distância do arremesso de uma bola de 2 kg. Mostra a potência de braços e tronco em crianças e adolescentes.", como: "Sentado com as costas na parede, bola de 2 kg junto ao peito, arremesso com as duas mãos sem tirar as costas da parede. Meça até o primeiro toque, em cm (melhor de 2)." },
  { nome: "Teste do quadrado 4x4 m (segundos)", grupo: "agilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo para tocar os quatro cantos de um quadrado, mudando de direção. Quanto menor, melhor a agilidade.", como: "Quadrado de 4 m de lado, cones nos cantos. Saída em pé num canto; corra na diagonal e nos lados tocando cada cone. Cronometre em segundos (melhor de 2)." },
  { nome: "Teste de Léger: vai-e-vem de 20 m (estágios)", grupo: "cardio", medida: "valor", unidade: "estágios", melhor: "maior", casas: 0, o: "Até que estágio você aguenta correr de um lado a outro, no ritmo dos bipes que aceleram. Mostra a capacidade aeróbica.", como: "Duas linhas a 20 m, áudio do teste (bipes). Pare quando o aluno não chegar à linha 2 vezes seguidas. Lance o último estágio completo." },
  { nome: "Força de preensão manual (dinamômetro)", grupo: "forca", medida: "valor", unidade: "kg", melhor: "maior", casas: 1, o: "A força de aperto da mão. É um indicador geral de força e de saúde, de crianças a idosos.", como: "Dinamômetro de mão ajustado, em pé ou sentado, cotovelo a 90°. Aperte o máximo por 3 a 5 s. Lance a melhor de 3 tentativas da mão mais forte, em kg." },
  { nome: "Barra fixa: suspensão com queixo acima (segundos)", grupo: "resistencia", medida: "valor", unidade: "s", melhor: "maior", casas: 0, o: "Quanto tempo você sustenta o queixo acima da barra. Mostra a resistência de braços e costas, sem precisar de repetições.", como: "Suba até o queixo ultrapassar a barra (com ajuda do apoio) e solte o apoio. Cronometre até o queixo descer abaixo da barra. Lance os segundos." },
  // ---- Idosos (Senior Fitness Test, CDC STEADI, EWGSOP2) ----
  { nome: "Rosca de braço com peso (30 s)", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantas roscas você faz em 30 segundos. Mostra a força de braços para carregar sacolas e pegar objetos.", como: "Sentado, halter de 2,3 kg (mulheres) ou 3,6 kg (homens), braço junto ao corpo. Conte as flexões completas do cotovelo em 30 segundos." },
  { nome: "Marcha estacionária de 2 minutos (passos)", grupo: "cardio", medida: "reps", unidade: "passos", o: "Quantos passos você dá marchando no lugar em 2 minutos. Mostra a resistência aeróbica de forma segura, sem precisar de pista.", como: "Marque a altura entre a patela e o osso do quadril na parede. Conte as vezes que o joelho direito chega à marca em 2 minutos." },
  { nome: "Timed Up and Go (segundos)", grupo: "mobilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 1, o: "O tempo para levantar da cadeira, andar 3 metros, voltar e sentar. Mostra mobilidade e risco de queda: quanto menor, melhor.", como: "Cadeira firme e cone a 3 m. Ao sinal, levante, ande até o cone, volte e sente. Cronometre em segundos, no passo habitual (uma tentativa de treino e uma valendo)." },
  { nome: "Equilíbrio em 4 estágios (CDC STEADI)", grupo: "mobilidade", medida: "valor", unidade: "estágios", melhor: "maior", casas: 0, o: "Quantas posições de equilíbrio você segura por 10 segundos, cada uma mais difícil. Mostra o risco de queda.", como: "Pés juntos, semi-tandem, tandem e um pé só, 10 s cada, sem apoio. Lance quantos estágios completou (0 a 4)." },
  { nome: "Sentar e levantar 5 vezes (segundos)", grupo: "resistencia", medida: "valor", unidade: "s", melhor: "menor", casas: 1, o: "O tempo para levantar da cadeira 5 vezes seguidas. Mostra a força de pernas: quanto menor, melhor.", como: "Cadeira firme, braços cruzados no peito. Cronometre 5 subidas completas o mais rápido possível. Lance o tempo em segundos." },
  { nome: "Velocidade de marcha de 4 m (segundos)", grupo: "mobilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo para andar 4 metros no passo habitual. Mostra a função física: quanto menor, melhor.", como: "Percurso de 4 m com 1 m extra antes e depois. Cronometre do primeiro passo após a linha até cruzar os 4 m. Melhor de 2, em segundos." },
  // ---- Performance (atletas) ----
  { nome: "Yo-Yo IR1: distância total (metros)", grupo: "cardio", medida: "valor", unidade: "m", melhor: "maior", casas: 0, o: "A distância total corrida no vai-e-vem com recuperação curta. Mostra a capacidade de repetir esforços intensos, como num jogo.", como: "Duas linhas a 20 m, áudio do Yo-Yo IR1 e 10 s de trote entre as corridas. Encerre após 2 falhas na linha. Lance a distância total em metros." },
  { nome: "30-15 IFT: velocidade final (km/h)", grupo: "cardio", medida: "valor", unidade: "km/h", melhor: "maior", casas: 1, o: "A velocidade do último estágio do teste intermitente 30-15. Serve para prescrever treino intervalado individualizado.", como: "30 s de corrida em vai-e-vem de 40 m ao ritmo do áudio e 15 s de pausa, com a velocidade subindo a cada estágio. Lance a velocidade do último estágio completo." },
  { nome: "Teste de Illinois (segundos)", grupo: "agilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo num circuito de 10 x 5 m com slalom entre cones. Mostra agilidade e controle de direção.", como: "Deitado de bruços na linha de saída. No sinal, levante e percorra o circuito padrão com 4 cones no centro. Cronometre em segundos (melhor de 2)." },
  { nome: "Sprint de 30 m: tempo (segundos)", grupo: "agilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo para correr 30 metros em velocidade máxima. Mostra aceleração e velocidade.", como: "Largada em pé atrás da linha, 30 m demarcados, de preferência com fotocélulas. Melhor de 3, com descanso completo." },
  { nome: "Salto sem contramovimento (squat jump)", grupo: "potencia", medida: "valor", unidade: "cm", melhor: "maior", casas: 1, o: "A altura do salto saindo parado, sem descer antes. Mostra a força explosiva pura das pernas.", como: "Agache a 90° por 2 s, mãos na cintura, e salte sem descer antes. Use tapete de salto ou aplicativo de vídeo. Lance a melhor de 3, em cm." },
  { nome: "Salto unilateral em distância (single hop)", grupo: "potencia", medida: "valor", unidade: "cm", melhor: "maior", casas: 0, o: "A distância saltando e caindo em uma perna só. Compara os lados para decidir o retorno ao esporte depois de lesão.", como: "Em uma perna só, mãos na cintura, salte o mais longe e caia firme na mesma perna. Meça do dedão ao calcanhar. Lance a melhor de 3 da perna MAIS FRACA." },
  // ---- Concursos (TAF) ----
  { nome: "Nado de 50 m: tempo (segundos)", grupo: "cardio", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo para nadar 50 metros em velocidade. É prova de vários concursos públicos.", como: "Piscina de 25 m, saída de dentro ou de fora conforme o edital, sem apoio. Cronometre o tempo total em segundos." },
  { nome: "Shuttle run 9,14 m com blocos (segundos)", grupo: "agilidade", medida: "valor", unidade: "s", melhor: "menor", casas: 2, o: "O tempo para buscar dois blocos a 9,14 m e colocá-los no ponto de partida. É a prova de velocidade do TAF da PRF.", como: "Duas linhas a 9,14 m, dois blocos de madeira atrás de uma delas. Pegue um, volte e deposite no chão; repita com o outro. Cronometre em segundos (2 tentativas)." },
  { nome: "Abdominal supra em 3 minutos", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantos abdominais supra você faz em 3 minutos. É a prova de abdômen do concurso do Exército.", como: "Deitado, joelhos dobrados, braços cruzados no peito, sobe só até as escápulas saírem do chão. Conte as repetições completas em 3 minutos." },
  { nome: "Abdominal remador em 1 minuto", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Quantas repetições do abdominal remador você faz em 1 minuto. Prova comum nos concursos de bombeiros.", como: "Deitado, braços estendidos atrás da cabeça. Ao subir, encolha as pernas e leve as mãos aos tornozelos; volte à posição inicial. Conte as completas em 60 s." },
  { nome: "Corrida de 2.000 m: tempo (segundos)", grupo: "cardio", medida: "valor", unidade: "s", melhor: "menor", casas: 0, o: "O tempo para correr 2.000 metros. Aparece em concursos de bombeiros e é um teste de campo para atletas.", como: "Pista de 400 m (5 voltas) ou percurso plano medido. Corra o mais rápido possível sem parar e lance o tempo total em segundos." },
  // ---- Versões adaptadas ----
  { nome: "Flexão de joelhos", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Versão adaptada da flexão, com os joelhos no chão. Para quem ainda não faz a flexão completa. Não compare com o teste padrão.", como: "Joelhos apoiados, corpo alinhado dos joelhos à cabeça, peito quase no chão. Conte só as completas e pare na primeira que perder a técnica." },
  { nome: "Flexão inclinada (mãos elevadas)", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Versão adaptada da flexão, com as mãos num banco. Reduz a carga. Não compare com o teste padrão.", como: "Mãos no banco firme, corpo em linha reta, peito até a borda do banco. Use sempre a mesma altura. Conte só as completas." },
  { nome: "Remada invertida", grupo: "resistencia", medida: "reps", unidade: "reps", o: "Versão adaptada da barra fixa, puxando o peito até uma barra baixa. Reduz a carga. Não compare com o teste padrão.", como: "Barra na altura do quadril, calcanhares no chão, corpo reto. Puxe o peito até a barra e desça estendendo os braços. Conte só as completas." },
  { nome: "Prancha abdominal com joelhos apoiados (segundos)", grupo: "resistencia", medida: "valor", unidade: "s", melhor: "maior", casas: 0, o: "Versão adaptada da prancha, com os joelhos no chão. Não compare com o teste padrão.", como: "Antebraços e joelhos no chão, corpo alinhado dos joelhos à cabeça. Pare o cronômetro quando o quadril cair ou subir. Lance os segundos." },
];

const POR_NOME = new Map(TESTES.map((t) => [t.nome, t]));

// ---------- Para quem é o teste (filtro do menu) ----------
// Cada público lista os testes na ordem em que costumam ser usados. Um teste pode estar em mais de um público.
export const PUBLICOS = [
  { id: "criancas", nome: "Crianças e jovens", curto: "Jovens", detalhe: "PROESP-Br, FITNESSGRAM e Eurofit" },
  { id: "idosos", nome: "Idosos", curto: "Idosos", detalhe: "Senior Fitness Test, CDC STEADI e EWGSOP2" },
  { id: "performance", nome: "Performance (atletas)", curto: "Performance", detalhe: "Testes de campo para esporte" },
  { id: "taf", nome: "Concursos (TAF)", curto: "Concursos", detalhe: "Provas dos editais de concursos públicos" },
];

export const TESTES_DO_PUBLICO = {
  criancas: ["Sentar e alcançar (centímetros)", "Abdominal completo (sit-up)", "Caminhada de 6 minutos (metros)", "Arremesso de medicine ball 2 kg (PROESP-Br)", "Salto horizontal (broad jump)", "Teste do quadrado 4x4 m (segundos)", "Sprint de 20 m: tempo (segundos)", "Teste de Léger: vai-e-vem de 20 m (estágios)", "Barra fixa: suspensão com queixo acima (segundos)", "Flexão de braço", "Força de preensão manual (dinamômetro)", "Equilíbrio unipodal (segundos)"],
  idosos: ["Sentar e levantar da cadeira (30 s)", "Rosca de braço com peso (30 s)", "Marcha estacionária de 2 minutos (passos)", "Caminhada de 6 minutos (metros)", "Timed Up and Go (segundos)", "Equilíbrio em 4 estágios (CDC STEADI)", "Equilíbrio unipodal (segundos)", "Sentar e levantar 5 vezes (segundos)", "Velocidade de marcha de 4 m (segundos)", "Força de preensão manual (dinamômetro)", "Alcance das mãos atrás das costas (centímetros)", "Sentar e alcançar (centímetros)"],
  performance: ["Sprint de 20 m: tempo (segundos)", "Sprint de 30 m: tempo (segundos)", "Shuttle run 5-10-5", "Circuito de cones em T (T-drill)", "Teste de Illinois (segundos)", "Salto vertical com contramovimento", "Salto sem contramovimento (squat jump)", "Salto horizontal (broad jump)", "Salto unilateral em distância (single hop)", "Arremesso de medicine ball acima da cabeça", "Yo-Yo IR1: distância total (metros)", "30-15 IFT: velocidade final (km/h)", "Teste de Cooper: corrida de 12 minutos (metros)", "Corrida de 2.000 m: tempo (segundos)", "Agachamento livre", "Supino reto com barra", "Levantamento terra", "Hip thrust com barra", "Prancha lateral (segundos)", "Força de preensão manual (dinamômetro)"],
  taf: ["Teste de Cooper: corrida de 12 minutos (metros)", "Barra fixa", "Barra fixa: suspensão com queixo acima (segundos)", "Flexão de braço", "Abdominal completo (sit-up)", "Abdominal supra em 3 minutos", "Abdominal remador em 1 minuto", "Salto horizontal (broad jump)", "Shuttle run 9,14 m com blocos (segundos)", "Nado de 50 m: tempo (segundos)", "Corrida de 2.000 m: tempo (segundos)"],
};

// Baterias prontas: um toque marca o conjunto de testes que a fonte (ou o edital) define.
export const BATERIAS = [
  { id: "proesp", publico: "criancas", nome: "PROESP-Br", detalhe: "7 testes do Projeto Esporte Brasil", testes: ["Sentar e alcançar (centímetros)", "Abdominal completo (sit-up)", "Caminhada de 6 minutos (metros)", "Arremesso de medicine ball 2 kg (PROESP-Br)", "Salto horizontal (broad jump)", "Teste do quadrado 4x4 m (segundos)", "Sprint de 20 m: tempo (segundos)"] },
  { id: "rikli", publico: "idosos", nome: "Senior Fitness Test", detalhe: "Rikli & Jones: força, resistência, mobilidade", testes: ["Sentar e levantar da cadeira (30 s)", "Rosca de braço com peso (30 s)", "Marcha estacionária de 2 minutos (passos)", "Alcance das mãos atrás das costas (centímetros)", "Timed Up and Go (segundos)", "Caminhada de 6 minutos (metros)"] },
  { id: "queda", publico: "idosos", nome: "Risco de queda", detalhe: "CDC STEADI: 3 testes rápidos", testes: ["Timed Up and Go (segundos)", "Sentar e levantar da cadeira (30 s)", "Equilíbrio em 4 estágios (CDC STEADI)"] },
  { id: "sarcopenia", publico: "idosos", nome: "Sarcopenia", detalhe: "EWGSOP2: preensão, cadeira e marcha", testes: ["Força de preensão manual (dinamômetro)", "Sentar e levantar 5 vezes (segundos)", "Velocidade de marcha de 4 m (segundos)"] },
  { id: "campo", publico: "performance", nome: "Bateria de campo", detalhe: "Velocidade, agilidade, saltos e resistência", testes: ["Sprint de 20 m: tempo (segundos)", "Teste de Illinois (segundos)", "Salto vertical com contramovimento", "Salto horizontal (broad jump)", "Yo-Yo IR1: distância total (metros)"] },
  { id: "retorno", publico: "performance", nome: "Retorno ao esporte", detalhe: "Compara os lados após lesão", testes: ["Salto unilateral em distância (single hop)", "Salto vertical com contramovimento", "Salto sem contramovimento (squat jump)", "Equilíbrio unipodal (segundos)", "Força de preensão manual (dinamômetro)"] },
  { id: "pf2021", publico: "taf", nome: "PF 2021", detalhe: "Edital nº 1/2021: 4 provas", testes: ["Barra fixa", "Barra fixa: suspensão com queixo acima (segundos)", "Salto horizontal (broad jump)", "Nado de 50 m: tempo (segundos)", "Teste de Cooper: corrida de 12 minutos (metros)"] },
  { id: "prf2021", publico: "taf", nome: "PRF 2021", detalhe: "Edital nº 1/2021: 5 provas", testes: ["Barra fixa", "Barra fixa: suspensão com queixo acima (segundos)", "Shuttle run 9,14 m com blocos (segundos)", "Salto horizontal (broad jump)", "Abdominal completo (sit-up)", "Teste de Cooper: corrida de 12 minutos (metros)"] },
  { id: "espcex", publico: "taf", nome: "EsPCEx 2026/27", detalhe: "Exército: 4 provas, apto ou inapto", testes: ["Teste de Cooper: corrida de 12 minutos (metros)", "Barra fixa", "Flexão de braço", "Abdominal supra em 3 minutos"] },
  { id: "bombeiros", publico: "taf", nome: "Bombeiros", detalhe: "Provas mais comuns; os índices variam por estado", testes: ["Teste de Cooper: corrida de 12 minutos (metros)", "Flexão de braço", "Abdominal remador em 1 minuto", "Barra fixa", "Barra fixa: suspensão com queixo acima (segundos)", "Corrida de 2.000 m: tempo (segundos)", "Nado de 50 m: tempo (segundos)"] },
];

// Versão adaptada de um teste: o personal troca o padrão pela adaptada com um toque. Não são comparáveis entre si.
export const ADAPTADOS = {
  "Flexão de braço": ["Flexão de joelhos", "Flexão inclinada (mãos elevadas)"],
  "Barra fixa": ["Remada invertida", "Barra fixa: suspensão com queixo acima (segundos)"],
  "Prancha abdominal (segundos)": ["Prancha abdominal com joelhos apoiados (segundos)"],
  "Equilíbrio unipodal (segundos)": ["Equilíbrio em 4 estágios (CDC STEADI)"],
  "Caminhada de 6 minutos (metros)": ["Marcha estacionária de 2 minutos (passos)"],
  "Teste de Cooper: corrida de 12 minutos (metros)": ["Caminhada de 6 minutos (metros)"],
  "Abdominal completo (sit-up)": ["Abdominal supra em 3 minutos"],
  "Sentar e levantar da cadeira (30 s)": ["Sentar e levantar 5 vezes (segundos)"],
};
export const adaptadosDe = (nome) => ADAPTADOS[nome] || [];
// O teste padrão de que uma versão adaptada deriva (para o botão "voltar ao teste padrão").
export const padraoDe = (nome) => Object.keys(ADAPTADOS).find((p) => ADAPTADOS[p].includes(nome)) || null;

// De onde vem cada protocolo. Só entra fonte que existe e que o teste segue; sem fonte, é protocolo de campo comum.
export const FONTES_DOS_TESTES = {
  "Sentar e alcançar (centímetros)": "PROESP-Br 2021 (Gaya et al.)",
  "Abdominal completo (sit-up)": "PROESP-Br 2021; edital PRF 2021 (Anexo III)",
  "Caminhada de 6 minutos (metros)": "PROESP-Br 2021; Rikli & Jones (Senior Fitness Test)",
  "Arremesso de medicine ball 2 kg (PROESP-Br)": "PROESP-Br 2021 (Gaya et al.)",
  "Salto horizontal (broad jump)": "PROESP-Br 2021; editais PF e PRF 2021",
  "Teste do quadrado 4x4 m (segundos)": "PROESP-Br 2021 (Gaya et al.)",
  "Sprint de 20 m: tempo (segundos)": "PROESP-Br 2021 (Gaya et al.)",
  "Teste de Léger: vai-e-vem de 20 m (estágios)": "Léger et al., J Sports Sci 1988",
  "Barra fixa: suspensão com queixo acima (segundos)": "FITNESSGRAM; editais PF e PRF 2021",
  "Flexão de braço": "CSEP-PATH; edital EsPCEx 2026/27",
  "Força de preensão manual (dinamômetro)": "Eurofit; Roberts et al., Age Ageing 2011; EWGSOP2 2019",
  "Sentar e levantar da cadeira (30 s)": "CDC STEADI 2017; Rikli & Jones",
  "Rosca de braço com peso (30 s)": "Rikli & Jones, Senior Fitness Test (2013)",
  "Marcha estacionária de 2 minutos (passos)": "Rikli & Jones, Senior Fitness Test (2013)",
  "Timed Up and Go (segundos)": "Podsiadlo & Richardson, JAGS 1991; CDC STEADI",
  "Equilíbrio em 4 estágios (CDC STEADI)": "CDC STEADI 2017",
  "Sentar e levantar 5 vezes (segundos)": "Guralnik et al., J Gerontol 1994 (SPPB); EWGSOP2 2019",
  "Velocidade de marcha de 4 m (segundos)": "Guralnik et al., J Gerontol 1994 (SPPB); EWGSOP2 2019",
  "Yo-Yo IR1: distância total (metros)": "Bangsbo, Iaia & Krustrup, Sports Med 2008",
  "30-15 IFT: velocidade final (km/h)": "Buchheit, J Strength Cond Res 2008",
  "Teste de Illinois (segundos)": "Getchell, Physical Fitness: A Way of Life, 1979",
  "Salto sem contramovimento (squat jump)": "Bosco, Luhtanen & Komi, Eur J Appl Physiol 1983",
  "Salto unilateral em distância (single hop)": "Noyes et al., Am J Sports Med 1991; Grindem et al., Br J Sports Med 2016",
  "Teste de Cooper: corrida de 12 minutos (metros)": "Cooper, JAMA 1968; editais PF, PRF e EsPCEx",
  "Barra fixa": "Editais PF, PRF 2021 e EsPCEx 2026/27",
  "Abdominal supra em 3 minutos": "Edital EsPCEx 2026/27 (EB60-IR-15.001)",
  "Abdominal remador em 1 minuto": "Editais de bombeiros militares (CBMES, CBMSC e outros)",
  "Nado de 50 m: tempo (segundos)": "Edital PF 2021 (Anexo III)",
  "Shuttle run 9,14 m com blocos (segundos)": "Edital PRF 2021 (Anexo III)",
  "Corrida de 2.000 m: tempo (segundos)": "Editais de bombeiros militares",
  "Flexão de joelhos": "CSEP-PATH (flexão modificada)",
};
export const fonteDoTeste = (nome) => FONTES_DOS_TESTES[nome] || null;

// Os públicos a que um teste pertence (para mostrar a etiqueta e filtrar).
export const publicosDoTeste = (nome) => PUBLICOS.filter((p) => TESTES_DO_PUBLICO[p.id].includes(nome)).map((p) => p.id);

// Testes sugeridos para cada modalidade do aluno (a modalidade é a do cadastro: musculação, funcional, corrida...).
export const SUGESTOES = {
  musculacao: ["Agachamento livre", "Supino reto com barra", "Levantamento terra", "Remada curvada com barra", "Desenvolvimento com halteres", "Flexão de braço", "Prancha abdominal (segundos)", "Salto vertical com contramovimento"],
  funcional: ["Agachamento livre", "Flexão de braço", "Prancha abdominal (segundos)", "Sentar e levantar da cadeira (30 s)", "Burpee", "Salto vertical com contramovimento", "Equilíbrio unipodal (segundos)", "Shuttle run 5-10-5"],
  calistenia: ["Barra fixa", "Flexão de braço", "Mergulho nas paralelas", "Prancha abdominal (segundos)", "Prancha lateral (segundos)", "Abdominal completo (sit-up)"],
  corrida: ["Teste de Cooper: corrida de 12 minutos (metros)", "Corrida de 1 km: tempo (segundos)", "Corrida de 5 km: tempo (minutos)", "Salto vertical com contramovimento", "Agachamento livre", "Equilíbrio unipodal (segundos)", "Dorsiflexão de tornozelo na parede (centímetros)"],
  ciclismo: ["Bike: teste de 20 minutos (watts)", "Leg press 45°", "Agachamento livre", "Sentar e alcançar (centímetros)", "Prancha abdominal (segundos)"],
  natacao: ["Nado de 400 m: tempo (segundos)", "Nado de 12 minutos (metros)", "Alcance das mãos atrás das costas (centímetros)", "Puxada frontal", "Prancha abdominal (segundos)", "Flexão de braço"],
  lutas: ["Golpes no saco em 1 minuto", "Burpee", "Flexão de braço", "Abdominal completo (sit-up)", "Salto vertical com contramovimento", "Shuttle run 5-10-5", "Teste de Cooper: corrida de 12 minutos (metros)"],
  futebol: ["Sprint de 20 m: tempo (segundos)", "Shuttle run 5-10-5", "Circuito de cones em T (T-drill)", "Salto vertical com contramovimento", "Salto horizontal (broad jump)", "Teste de Cooper: corrida de 12 minutos (metros)", "Agachamento livre"],
  ambos: ["Agachamento livre", "Supino reto com barra", "Teste de Cooper: corrida de 12 minutos (metros)", "Corrida de 5 km: tempo (minutos)", "Salto vertical com contramovimento", "Prancha abdominal (segundos)"],
};
export const SUGESTAO_PADRAO = ["Agachamento livre", "Supino reto com barra", "Levantamento terra", "Remada curvada com barra", "Desenvolvimento com halteres", "Leg press 45°", "Puxada frontal", "Barra fixa"];
export const sugeridosPara = (modalidade) => SUGESTOES[modalidade] || SUGESTAO_PADRAO;

// Definição de qualquer exercício como teste: a do catálogo ou, para um exercício que o personal criou, deduzida do nome
// (sufixo "(segundos)", "(minutos)", "(metros)" ou carga × repetições).
export function protocolo(nome) {
  const pronto = POR_NOME.get(nome);
  if (pronto) return pronto;
  const un = unidadeDoExercicio(nome);
  if (un.chave === "s") return { nome, grupo: null, medida: "valor", unidade: "s", melhor: "maior", casas: 0, o: "Um teste que você mesmo vai repetir: compare o resultado com o das próximas vezes.", como: "Siga a execução da biblioteca e lance o tempo em segundos." };
  if (un.chave === "min") return { nome, grupo: null, medida: "valor", unidade: "min", melhor: "maior", casas: 1, o: "Um teste que você mesmo vai repetir: compare o resultado com o das próximas vezes.", como: "Siga a execução da biblioteca e lance o tempo em minutos." };
  if (un.chave === "m") return { nome, grupo: null, medida: "valor", unidade: "m", melhor: "maior", casas: 0, o: "Um teste que você mesmo vai repetir: compare o resultado com o das próximas vezes.", como: "Siga a execução da biblioteca e lance a distância em metros." };
  return { nome, grupo: null, medida: "carga", o: CARGA, como: "Escolha uma carga para poucas repetições com boa técnica e lance a melhor série." };
}

// ---------- números ----------
const arred = (n, c) => Math.round(n * 10 ** c) / 10 ** c;
export const num = (v) => {
  const n = Number(String(v ?? "").trim().replace(/\./g, (m, i, s) => (/,/.test(s) ? "" : m)).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
export const fmt = (n, casas = 0) => arred(Number(n), casas).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: casas });

// 1RM estimado (Epley), válido até 12 repetições.
export const umRM = (carga, reps) => (carga > 0 && reps >= 1 && reps <= 12 ? carga * (1 + reps / 30) : 0);

const UNIDADE_ROTULO = { s: "s", m: "m", cm: "cm", min: "min", W: "W", bpm: "bpm", reps: "reps", golpes: "golpes", kg: "kg", "km/h": "km/h", passos: "passos", estágios: "estágios" };

// A série como o servidor devolve: { reps, carga, valor? }. O "valor" da série (o resultado daquela tentativa):
export const valorDaSerie = (def, s) => (def.medida === "valor" ? (s.valor != null ? Number(s.valor) : Number(s.reps)) : def.medida === "reps" ? Number(s.reps) : umRM(Number(s.carga), Number(s.reps)) || Number(s.carga) || 0);

// O resultado do teste numa data: a melhor das tentativas (a maior, ou a menor quando descer é melhorar).
export function resultadoDoPonto(def, ponto) {
  const valores = (ponto.series || []).map((s) => valorDaSerie(def, s)).filter((v) => Number.isFinite(v) && v > 0);
  if (!valores.length) return null;
  return def.medida === "valor" && def.melhor === "menor" ? Math.min(...valores) : Math.max(...valores);
}

// "80 kg" (carga: 1RM estimado), "32 reps", "5,85 s", "2.650 m"...
export function textoResultado(def, v) {
  if (v == null) return "—";
  if (def.medida === "carga") return `${fmt(v, 1)} kg`;
  if (def.medida === "reps") return `${fmt(v, 0)} ${def.unidade || "reps"}`;
  return `${fmt(v, def.casas ?? 1)} ${UNIDADE_ROTULO[def.unidade] || def.unidade || ""}`.trim();
}

// O que foi feito (para o personal ver o que lançou): "80 kg × 8", "32 reps", "5,85 s".
export function textoSerie(def, s) {
  if (def.medida === "carga") return `${fmt(s.carga, 2)} kg × ${s.reps}`;
  const v = valorDaSerie(def, s);
  return textoResultado(def, v);
}

const NOME_UNIDADE = { s: "segundos", m: "metros", cm: "centímetros", min: "minutos", W: "watts", bpm: "batimentos por minuto", reps: "repetições", golpes: "golpes", kg: "quilos", "km/h": "quilômetros por hora", passos: "passos", estágios: "estágios" };
// Como o resultado é medido, em poucas palavras (linha de apoio da lista de testes).
export function descricaoMedida(def) {
  if (def.medida === "carga") return "peso × repetições";
  if (def.medida === "reps") return "máximo de repetições";
  return `${NOME_UNIDADE[def.unidade] || def.unidade} · ${def.melhor === "menor" ? "menor" : "maior"} é melhor`;
}

// A frase que explica a direção: para o aluno entender o que é "melhorar".
export const dicaDeMelhora = (def) => (def.medida === "valor" && def.melhor === "menor" ? "Quanto menor, melhor." : "Quanto maior, melhor.");

// Compara dois resultados. `melhorou`: true / false / null (igual ou sem base).
export function comparar(def, antes, depois) {
  if (antes == null || depois == null || antes <= 0) return { pct: null, melhorou: null, texto: null };
  const menorMelhor = def.medida === "valor" && def.melhor === "menor";
  const bruto = ((depois - antes) / antes) * 100;
  const pct = arred(Math.abs(bruto), 1);
  if (pct === 0) return { pct: 0, melhorou: null, texto: "Igual ao teste anterior" };
  const melhorou = menorMelhor ? bruto < 0 : bruto > 0;
  return { pct, melhorou, texto: `${melhorou ? "Melhorou" : "Caiu"} ${fmt(pct, 1)}% em relação ao teste anterior` };
}

// Leitura extra de alguns testes (estimativas conhecidas). Devolve linhas { rotulo, texto } ou [].
export function leituras(def, v) {
  if (v == null) return [];
  if (def.nome.startsWith("Teste de Cooper")) {
    const vo2 = (v - 504.9) / 44.73;
    return vo2 > 0 ? [{ rotulo: "VO2 máx. estimado", texto: `${fmt(vo2, 1)} ml/kg/min` }] : [];
  }
  if (def.nome.startsWith("Corrida de 1 km") && v > 0) return [{ rotulo: "Ritmo médio", texto: `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, "0")} min/km` }];
  if (def.nome.startsWith("Teste de Léger") && v > 0) return [{ rotulo: "Velocidade do último estágio", texto: `${fmt(8 + 0.5 * v, 1)} km/h` }];
  if (def.nome.startsWith("Yo-Yo IR1") && v > 0) return [{ rotulo: "VO2 máx. estimado", texto: `${fmt(v * 0.0084 + 36.4, 1)} ml/kg/min` }];
  if (def.nome.startsWith("Velocidade de marcha de 4 m") && v > 0) return [{ rotulo: "Velocidade média", texto: `${fmt(4 / v, 2)} m/s` }];
  if (def.nome.startsWith("Corrida de 5 km") && v > 0) {
    const s = (v * 60) / 5;
    return [{ rotulo: "Ritmo médio", texto: `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")} min/km` }];
  }
  return [];
}

// Passo dos botões − / + da tela de teste, por unidade.
export const passoDoValor = (def) => (def.medida === "reps" ? 1 : def.unidade === "W" || def.unidade === "bpm" ? 5 : def.unidade === "kg" || def.unidade === "km/h" ? 0.5 : def.unidade === "m" ? (def.casas ? 0.5 : 10) : def.unidade === "cm" ? (def.casas ? 0.5 : 1) : def.unidade === "min" ? 0.5 : def.casas >= 1 ? 0.1 : 1);

// Busca de exercício da biblioteca (sem acento, sem caixa).
export const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
