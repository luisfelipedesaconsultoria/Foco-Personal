// Quinto lote da biblioteca da plataforma: mais estímulos de corrida (principalmente), ciclismo, agilidade e lutas.
// Mesma linha dos outros lotes: [nome, categoria, grupo muscular, equipamento, explicação, busca em inglês para achar o vídeo].
// "(segundos)", "(minutos)" e "(metros)" no nome dizem a unidade; sem sufixo são repetições.

const LOTE5 = [
  // ---------- Corrida: começo e base ----------
  ['Corrida e caminhada: 1 min corre, 2 min caminha (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Alterne um minuto de trote leve com dois de caminhada rápida. Ideal para quem está começando a correr: o corpo se adapta sem estourar o fôlego.', 'run walk intervals beginners'],
  ['Corrida e caminhada: 3 min corre, 1 min caminha (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Três minutos de trote confortável e um de caminhada. Etapa seguinte do começo: o tempo correndo aumenta e a caminhada vira só recuperação.', 'run walk 3 1 intervals'],
  ['Corrida contínua de 30 minutos (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Meia hora de trote sem parar, em ritmo de conversa. Marco clássico de quem começa a correr: vá devagar para conseguir terminar.', 'steady easy run outdoors'],
  ['Corrida em trilha (minutos)', 'Cardio', 'Pernas', 'Ao ar livre', 'Corra em terreno irregular, com subidas e descidas, olhando alguns passos à frente. Trabalha equilíbrio, tornozelos e pernas, e pede ritmo mais lento que no asfalto.', 'trail running technique'],
  ['Corrida na areia (minutos)', 'Cardio', 'Pernas', 'Ao ar livre', 'Trote em areia firme, perto da água. O piso macio poupa o impacto e exige mais das panturrilhas e do pé: comece com pouco tempo.', 'running on sand workout'],
  ['Esteira: corrida inclinada (minutos)', 'Cardio', 'Pernas', 'Máquina', 'Corra na esteira com 2 a 5% de inclinação, em ritmo moderado. Simula a subida, ativa mais glúteos e panturrilhas e deixa o esforço mais forte sem aumentar a velocidade.', 'treadmill incline run workout'],

  // ---------- Corrida: variações de ritmo ----------
  ['Corrida: fartlek (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corra variando o ritmo de forma livre: acelere até um poste ou esquina, depois volte ao trote até recuperar. Dá estímulo forte sem a rigidez de um treino de pista.', 'fartlek running workout'],
  ['Pirâmide de corrida (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Esforços fortes de 1, 2, 3 minutos e de volta a 2 e 1, com trote leve entre eles. A subida e a descida da escada deixam o treino curto e variado.', 'running pyramid workout'],
  ['Intervalos de 3 minutos fortes (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Três minutos em ritmo forte, em que só dá para dizer poucas palavras, e dois de trote leve. Treino clássico para elevar o consumo máximo de oxigênio.', 'vo2 max intervals 3 minutes running'],
  ['Intervalos de 1 minuto forte e 1 leve (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Um minuto em ritmo forte e um minuto de trote leve, repetidos. Porta de entrada dos intervalados: o descanso curto ensina a recuperar correndo.', 'running intervals 1 minute on off'],
  ['Corrida em ritmo de 5 km (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corra no ritmo que pretende manter em uma prova de 5 km, com aquecimento antes e trote leve depois. Ajuda a sentir o ritmo certo.', '5k race pace workout'],
  ['Corrida em ritmo de 10 km (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Blocos corridos no ritmo planejado para os 10 km, um pouco mais leve que o de 5 km. Constrói a confiança de segurar o ritmo por mais tempo.', '10k race pace workout'],
  ['Corrida em ritmo de meia maratona (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Blocos longos no ritmo que você quer manter em 21 km: firme, mas controlado. Treina a regularidade e o consumo de energia na prova.', 'half marathon pace workout'],
  ['Longão com final forte (minutos)', 'Cardio', 'Cardio', 'Ao ar livre', 'Corrida longa em ritmo leve, acelerando nos últimos quilômetros. Ensina a terminar forte com as pernas já cansadas.', 'progressive long run strong finish'],

  // ---------- Corrida: tiros e repetições ----------
  ['Aceleradas progressivas: strides (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Acelere aos poucos por cerca de 80 a 100 metros até quase a velocidade máxima, relaxado, e volte caminhando. Soltam as pernas e melhoram a técnica sem cansar.', 'running strides drill'],
  ['Tiros de 100 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Cem metros em velocidade alta, com boa técnica, e recuperação caminhando. Desenvolve velocidade e potência com pouco desgaste.', '100m sprint repeats'],
  ['Tiros de 300 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Trezentos metros em ritmo forte e recuperação trotando. Fica entre o tiro curto e a volta de pista: ótimo para ganhar velocidade sustentada.', '300m repeats running'],
  ['Tiros de 600 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Um pouco mais que uma volta e meia de pista em ritmo forte, com recuperação trotando. Mantenha o mesmo tempo em todas as repetições.', '600m repeats running workout'],
  ['Tiros de 1.200 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Três voltas de pista em ritmo de prova de 5 a 10 km e recuperação trotando. Treina a manter o ritmo por mais tempo, com controle.', '1200m repeats running'],
  ['Tiros de 1.600 m (metros)', 'Cardio', 'Cardio', 'Ao ar livre', 'Uma milha em ritmo firme e sustentável, com recuperação trotando. Para quem já tem boa base e quer ganhar resistência de velocidade.', 'mile repeats running workout'],

  // ---------- Corrida: técnica ----------
  ['Educativo: passada larga (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Passos longos e elásticos, empurrando o chão para trás e mantendo o tronco alto. Trabalha amplitude de passada e glúteos, em baixa velocidade.', 'running drill long stride'],
  ['Educativo: elevação de joelho com deslocamento (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Eleve os joelhos alternando as pernas, avançando em ritmo curto e rápido, com braços em oposição. Melhora a frequência de passadas.', 'high knees running drill'],
  ['Trote e educativos de corrida (minutos)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Trote leve intercalado com skipping, anfersen e passada larga. Serve de aquecimento antes dos treinos fortes e ajuda a aprender a técnica.', 'running warm up drills'],

  // ---------- Ciclismo ----------
  ['Pedal em alta cadência (minutos)', 'Cardio', 'Pernas', 'Ao ar livre', 'Pedale leve com a cadência alta, acima de 90 rotações por minuto, sem balançar o quadril. Melhora a eficiência da pedalada e poupa os joelhos.', 'high cadence cycling drill'],
  ['Pedal de força em subida (minutos)', 'Força', 'Pernas', 'Ao ar livre', 'Suba sentado, com carga alta e cadência baixa, entre 50 e 60 rotações. Fortalece as pernas na posição de pedalada. Mantenha as costas retas.', 'seated hill climb cycling'],
  ['Pedal intervalado 4 x 4 (minutos)', 'Cardio', 'Pernas', 'Ao ar livre', 'Quatro minutos em esforço forte e três de pedal leve, repetidos. Eleva o condicionamento e o limiar de esforço de quem pedala.', '4x4 minute cycling intervals'],
  ['Pedal no limiar (minutos)', 'Cardio', 'Pernas', 'Ao ar livre', 'Blocos longos em ritmo forte, mas sustentável, em que a conversa fica curta. Treino-chave para segurar velocidade por mais tempo.', 'cycling threshold intervals'],

  // ---------- Futebol e agilidade ----------
  ['Sprints repetidos de 30 m (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Vários tiros de 30 metros no máximo, com poucos segundos de pausa. Simula os piques repetidos do jogo e treina recuperar rápido entre eles.', 'repeated sprint ability 30m'],
  ['Corrida em zigue-zague com cones (metros)', 'Agilidade', 'Pernas', 'Outros', 'Corra desviando de cones alinhados, com passos curtos, quadril baixo e olhar à frente. Treina a mudança de direção em velocidade.', 'cone zigzag agility drill'],
  ['Teste de agilidade 5-10-5: shuttle (metros)', 'Agilidade', 'Pernas', 'Ao ar livre', 'Saia do centro, corra 5 metros para um lado, 10 para o outro e volte ao centro. Treina frear, mudar de direção e acelerar.', '5-10-5 pro agility shuttle'],

  // ---------- Lutas ----------
  ['Rounds de sombra: shadow boxing (minutos)', 'Cardio', 'Corpo todo', 'Peso do corpo', 'Golpes e deslocamento no ar, como se houvesse um adversário. Treine a técnica, a respiração e o movimento de pernas em rounds com descanso curto.', 'shadow boxing rounds'],
  ['Rounds de saco de pancada (minutos)', 'Cardio', 'Corpo todo', 'Outros', 'Combinações de golpes no saco, com intensidade alta e pausa curta entre os rounds. Condiciona braços, ombros e pernas e treina a explosão.', 'heavy bag rounds workout'],
  ['Pular corda em rounds (minutos)', 'Cardio', 'Panturrilha', 'Outros', 'Rounds de pulos leves na ponta dos pés, trocando o ritmo a cada minuto. Melhora a coordenação, o fôlego e a leveza do deslocamento.', 'jump rope boxing rounds'],
];

module.exports = { LOTE5 };
