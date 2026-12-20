// Métodos de treino: o treinador escolhe um para cada exercício e o aluno vê a explicação pronta
// na hora de treinar. A lista de chaves também está em functions/lib/metodos.js (o servidor só
// aceita estas chaves); um teste confere que as duas listas são iguais.

export const METODOS = {
  normal: {
    nome: "Série tradicional",
    resumo: "Faça as repetições previstas e descanse.",
    como: ["Faça o número de repetições indicado com a técnica correta.", "Descanse o tempo indicado antes da próxima série.", "Se sobrar muita energia, aumente a carga na série seguinte."],
    quando: "Base de qualquer treino.",
    descanso: 60,
  },
  dropset: {
    nome: "Drop set",
    resumo: "Chegou perto da falha? Reduza a carga e continue, sem descanso.",
    como: ["Faça a série normal até quase não conseguir mais repetir.", "Sem descansar, reduza a carga em 20 a 30% e faça mais repetições até cansar.", "Se quiser, repita mais uma vez. Anote só a primeira carga."],
    quando: "Última série do exercício, para estimular o músculo a crescer.",
    descanso: 90,
  },
  restpause: {
    nome: "Rest-pause",
    resumo: "Pare 15 segundos e continue com a mesma carga.",
    como: ["Faça a série até quase a falha.", "Descanse de 15 a 20 segundos, respirando fundo.", "Faça mais repetições com a mesma carga. Repita uma ou duas vezes."],
    quando: "Quando a carga está pesada e você quer mais volume sem trocar o peso.",
    descanso: 120,
  },
  biset: {
    nome: "Bi-set",
    resumo: "Dois exercícios do mesmo músculo, um logo depois do outro.",
    como: ["Faça uma série do primeiro exercício.", "Sem descansar, passe para o exercício seguinte, do mesmo grupo muscular.", "Descanse só depois do segundo e repita o par."],
    quando: "Para treinar um músculo com mais intensidade em menos tempo.",
    descanso: 90,
  },
  superset: {
    nome: "Super-set",
    resumo: "Dois exercícios de músculos opostos, sem descanso entre eles.",
    como: ["Faça uma série de um exercício (por exemplo, bíceps).", "Passe direto para o exercício do músculo oposto (tríceps).", "Descanse depois do par e repita."],
    quando: "Economiza tempo sem cansar tanto, porque cada músculo descansa enquanto o outro trabalha.",
    descanso: 75,
  },
  triset: {
    nome: "Tri-set",
    resumo: "Três exercícios seguidos para o mesmo músculo.",
    como: ["Faça uma série de cada um dos três exercícios, um depois do outro.", "Descanse só no final da sequência.", "Mantenha a técnica mesmo cansado e reduza a carga se precisar."],
    quando: "Treino curto e intenso, para quem já tem boa base.",
    descanso: 120,
  },
  piramide: {
    nome: "Pirâmide crescente",
    resumo: "A carga sobe e as repetições descem a cada série.",
    como: ["Comece com uma carga leve e muitas repetições (por exemplo, 12).", "A cada série, aumente a carga e faça menos repetições (10, 8, 6).", "Descanse um pouco mais nas séries pesadas."],
    quando: "Aquece o músculo e chega a cargas altas com segurança.",
    descanso: 90,
  },
  piramideinv: {
    nome: "Pirâmide decrescente",
    resumo: "Comece pesado e reduza a carga a cada série.",
    como: ["Comece com a carga mais alta e poucas repetições (6).", "A cada série, reduza a carga e faça mais repetições (8, 10, 12).", "Faça o exercício principal com você ainda descansado."],
    quando: "Quando você quer render mais no começo do treino, com a força em dia.",
    descanso: 90,
  },
  cluster: {
    nome: "Cluster",
    resumo: "Série dividida em mini blocos com pausas curtas.",
    como: ["Divida as repetições em blocos de 2 a 3 (por exemplo, 3 + 3 + 3).", "Descanse de 10 a 20 segundos entre os blocos, com a barra apoiada.", "Use uma carga um pouco maior do que a de uma série corrida."],
    quando: "Para treinar força e potência com técnica boa até o fim.",
    descanso: 150,
  },
  preexaustao: {
    nome: "Pré-exaustão",
    resumo: "Cansa o músculo com um exercício simples antes do principal.",
    como: ["Faça primeiro um exercício que isola o músculo (por exemplo, crucifixo).", "Em seguida, faça o exercício composto (por exemplo, supino) com a carga um pouco menor.", "O músculo-alvo chega mais cansado e trabalha mais."],
    quando: "Quando o músculo-alvo fica para trás e os braços cansam antes.",
    descanso: 90,
  },
  picocontracao: {
    nome: "Pico de contração",
    resumo: "Segure o movimento por 1 a 2 segundos no ponto de maior esforço.",
    como: ["Faça a repetição normalmente.", "No ponto em que o músculo está mais contraído, pare por 1 a 2 segundos apertando.", "Volte devagar e faça a repetição seguinte."],
    quando: "Aprende a sentir o músculo certo e melhora o controle.",
    descanso: 60,
  },
  negativa: {
    nome: "Negativa (descida lenta)",
    resumo: "Suba normal e desça em 3 a 4 segundos.",
    como: ["Suba o peso de forma controlada.", "Desça contando de 3 a 4 segundos, sem deixar o peso cair.", "Use uma carga um pouco menor do que a de costume."],
    quando: "Fortalece tendões e articulações e melhora a técnica.",
    descanso: 75,
  },
  tempo: {
    nome: "Cadência controlada",
    resumo: "Controle o tempo de cada fase do movimento.",
    como: ["Desça em 3 segundos.", "Faça uma pausa de 1 segundo embaixo.", "Suba de forma firme e controlada em 1 a 2 segundos."],
    quando: "Para quem está começando ou quer mais qualidade em cada repetição.",
    descanso: 60,
  },
  unilateral: {
    nome: "Unilateral",
    resumo: "Treine um lado de cada vez.",
    como: ["Faça todas as repetições com um lado do corpo.", "Troque de lado e repita, começando pelo lado mais fraco.", "Use o mesmo número de repetições nos dois lados."],
    quando: "Corrige diferença de força entre os lados e melhora o equilíbrio.",
    descanso: 60,
  },
  falha: {
    nome: "Até a falha",
    resumo: "Repita até não conseguir mais com boa técnica.",
    como: ["Faça repetições até a técnica começar a quebrar.", "Pare no momento em que não consegue mais uma boa repetição, sem trapacear.", "Use só na última série e com segurança, de preferência em máquinas."],
    quando: "Última série de um exercício de isolamento.",
    descanso: 90,
  },
  parciais: {
    nome: "Repetições parciais (21s)",
    resumo: "7 repetições na metade de baixo, 7 na de cima e 7 completas.",
    como: ["Faça 7 repetições só na metade inicial do movimento.", "Faça 7 repetições só na metade final.", "Termine com 7 repetições completas, sem descansar."],
    quando: "Para quebrar a rotina e aumentar o tempo sob tensão em bíceps, tríceps e ombros.",
    descanso: 75,
  },
  isometria: {
    nome: "Isometria",
    resumo: "Segure a posição, sem se mexer, pelo tempo indicado.",
    como: ["Chegue à posição indicada com a técnica correta.", "Segure respirando normalmente durante o tempo indicado.", "Pare se perder a postura ou sentir dor."],
    quando: "Pranchas, agachamento na parede e treino de estabilidade.",
    descanso: 45,
  },
  explosivo: {
    nome: "Explosivo",
    resumo: "Suba o mais rápido possível e desça com controle.",
    como: ["Desça de forma controlada.", "Suba com a maior velocidade que conseguir, sem perder a técnica.", "Pare a série quando a velocidade cair. Qualidade vale mais do que quantidade."],
    quando: "Treino de potência para futebol, corrida e saltos.",
    descanso: 120,
  },
  circuito: {
    nome: "Circuito",
    resumo: "Vários exercícios em sequência, com pouco descanso.",
    como: ["Faça uma série de cada exercício, um depois do outro.", "Descanse só no fim da volta completa.", "Repita o circuito o número de voltas indicado."],
    quando: "Queima calorias e melhora o condicionamento em pouco tempo.",
    descanso: 90,
  },
  emom: {
    nome: "EMOM (a cada minuto)",
    resumo: "No início de cada minuto, faça as repetições e descanse no que sobrar.",
    como: ["Comece a contar o tempo.", "No início de cada minuto, faça o número de repetições indicado.", "Descanse até o próximo minuto começar. Vá até o fim do tempo."],
    quando: "Controla o ritmo sem precisar pensar no descanso.",
    descanso: 0,
  },
  amrap: {
    nome: "AMRAP (o máximo possível)",
    resumo: "O máximo de voltas que conseguir no tempo indicado.",
    como: ["Defina o tempo do bloco (por exemplo, 10 minutos).", "Repita a sequência de exercícios quantas vezes conseguir, com boa técnica.", "Anote o número de voltas para bater na próxima vez."],
    quando: "Mede sua evolução no condicionamento.",
    descanso: 0,
  },
  tabata: {
    nome: "Tabata",
    resumo: "20 segundos de esforço máximo e 10 de descanso, 8 vezes.",
    como: ["Trabalhe forte por 20 segundos.", "Descanse 10 segundos.", "Repita 8 vezes, quatro minutos no total."],
    quando: "Bloco rápido e intenso de condicionamento.",
    descanso: 10,
  },
  intervalado: {
    nome: "Intervalado (HIIT)",
    resumo: "Esforço forte alternado com descanso ou trote leve.",
    como: ["Faça o trecho forte durante o tempo indicado.", "Recupere andando ou trotando leve até a respiração baixar.", "Repita o número de vezes indicado, mantendo o esforço em todos os tiros."],
    quando: "Melhora o condicionamento e a queima de gordura em menos tempo.",
    descanso: 60,
  },
  continuo: {
    nome: "Contínuo",
    resumo: "Ritmo constante do começo ao fim, sem pausas.",
    como: ["Comece mais leve nos primeiros minutos.", "Mantenha um ritmo em que consiga falar frases curtas.", "Termine desacelerando aos poucos."],
    quando: "Constrói a base aeróbica e ensina o corpo a correr mais tempo.",
    descanso: 0,
  },
  giantset: {
    nome: "Série gigante",
    resumo: "Quatro ou mais exercícios para o mesmo músculo, sem descanso entre eles.",
    como: ["Faça uma série de cada exercício da sequência, um logo depois do outro.", "Troque de aparelho rápido e mantenha a técnica mesmo cansado.", "Descanse só no fim da volta completa e repita pelo número de rodadas."],
    quando: "Para esgotar um músculo em pouco tempo, em quem já domina os movimentos.",
    descanso: 120,
  },
  myoreps: {
    nome: "Myo-reps",
    resumo: "Uma série de ativação e várias mini-séries curtas, com pausas de poucos segundos.",
    como: ["Faça uma série de ativação de 12 a 20 repetições, parando perto da falha.", "Descanse de 10 a 15 segundos (cerca de 5 respirações profundas).", "Faça mini-séries de 3 a 5 repetições com a mesma carga, repetindo a pausa, até a repetição cair ou chegar a 4 a 5 mini-séries."],
    quando: "Isolamentos (rosca, elevação lateral, extensora) para juntar muito volume útil em poucos minutos.",
    descanso: 120,
  },
  dropmecanico: {
    nome: "Drop set mecânico",
    resumo: "Em vez de tirar peso, troque para uma variação mais fácil do mesmo exercício.",
    como: ["Faça a variação mais difícil até quase não conseguir (por exemplo, rosca com pegada aberta).", "Sem descansar, passe para a variação mais forte, com a mesma carga (rosca fechada ou martelo).", "Termine quando a técnica começar a quebrar."],
    quando: "Quando trocar anilhas atrapalha o ritmo, ou em exercícios de barra e halteres.",
    descanso: 90,
  },
  umemeia: {
    nome: "Uma repetição e meia",
    resumo: "Cada repetição é uma completa mais uma meia-repetição na parte mais difícil.",
    como: ["Desça até o ponto mais alongado do movimento.", "Suba só até a metade e desça de novo.", "Agora suba completo. Isso conta como uma repetição."],
    quando: "Para treinar a parte mais difícil do movimento com mais tempo sob tensão, em agachamento, supino e remada.",
    descanso: 90,
  },
  parcialalongado: {
    nome: "Parciais no alongamento",
    resumo: "Depois de falhar, continue com repetições curtas só na parte alongada do movimento.",
    como: ["Faça a série completa até não conseguir mais uma repetição inteira.", "Sem largar o peso, continue com meias-repetições só na parte em que o músculo está mais alongado.", "Pare quando não conseguir mais mexer o peso com controle."],
    quando: "Última série de isolamentos e de máquinas, para músculos que crescem com o alongamento (peito, coxa, bíceps, panturrilha).",
    descanso: 90,
  },
  pausada: {
    nome: "Repetição com pausa",
    resumo: "Pare 1 a 2 segundos na parte mais difícil de cada repetição, sem apoiar o peso.",
    como: ["Desça com controle até a posição mais baixa.", "Segure de 1 a 2 segundos sem relaxar nem rebater.", "Suba com força. Use uma carga um pouco menor do que a de uma série normal."],
    quando: "Ensina a técnica, tira o impulso e fortalece o ponto fraco do supino, do agachamento e da remada.",
    descanso: 90,
  },
  gvt: {
    nome: "Volume alemão (10 × 10)",
    resumo: "Dez séries de dez repetições com carga moderada e descanso curto.",
    como: ["Escolha uma carga que permita fazer 10 repetições nas primeiras séries, cerca de 60% do máximo.", "Faça 10 séries de 10 repetições com descansos de 60 a 90 segundos.", "Só aumente a carga quando as dez séries saírem limpas. Use em um ou dois exercícios do treino."],
    quando: "Fase curta de volume alto para quem já treina há bastante tempo e quer crescer; não é para iniciantes.",
    descanso: 75,
  },
  fst7: {
    nome: "FST-7",
    resumo: "Sete séries de 8 a 12 repetições com 30 a 45 segundos de descanso, no último exercício do músculo.",
    como: ["Faça os exercícios normais do músculo primeiro.", "No último exercício (de preferência polia ou máquina), faça 7 séries de 8 a 12 repetições.", "Descanse só de 30 a 45 segundos e busque sentir o músculo cheio."],
    quando: "Final do treino de músculos grandes, em quem já tem boa base. Método popular entre fisiculturistas, com pouca pesquisa por trás.",
    descanso: 40,
  },
  tiro: {
    nome: "Tiros (sprints)",
    resumo: "Corridas curtas em velocidade máxima com descanso completo.",
    como: ["Aqueça bem antes de começar.", "Corra a distância indicada no máximo de velocidade, com boa técnica.", "Descanse até ficar quase recuperado antes do próximo tiro."],
    quando: "Treino de velocidade e aceleração para futebol e corrida.",
    descanso: 90,
  },
  rodagem: {
    nome: "Rodagem leve",
    resumo: "Corrida fácil, em ritmo de conversa, para somar quilômetros.",
    como: ["Corra em um ritmo em que consiga conversar sem perder o fôlego.", "Mantenha o passo curto e o tronco relaxado.", "Se o ritmo apertar, diminua: o objetivo é terminar ainda com energia."],
    quando: "Base de qualquer plano de corrida: a maior parte dos treinos da semana.",
    descanso: 0,
  },
  regenerativo: {
    nome: "Regenerativo",
    resumo: "Trote muito leve para soltar as pernas depois de um treino forte.",
    como: ["Corra mais devagar do que o seu ritmo confortável.", "Mantenha os passos curtos e a respiração tranquila.", "Pare ou caminhe se sentir dor ou cansaço forte."],
    quando: "No dia seguinte a um treino forte ou a uma prova.",
    descanso: 0,
  },
  longao: {
    nome: "Longão",
    resumo: "A corrida mais longa da semana, em ritmo leve.",
    como: ["Comece bem devagar nos primeiros minutos.", "Mantenha um ritmo constante e confortável até o fim.", "Hidrate-se e, passando de 60 minutos, leve algo para comer."],
    quando: "Constrói a resistência para provas e corridas longas, uma vez por semana.",
    descanso: 0,
  },
  progressivo: {
    nome: "Progressivo",
    resumo: "Comece leve e aumente o ritmo aos poucos até terminar forte.",
    como: ["Divida o tempo em três partes.", "Na primeira, corra leve; na segunda, em ritmo moderado.", "Na última, termine forte, mas sob controle."],
    quando: "Ensina a controlar o ritmo e a correr cansado, sem sair forte demais.",
    descanso: 0,
  },
  limiar: {
    nome: "Ritmo de limiar (tempo run)",
    resumo: "Ritmo forte e sustentável, em que só dá para falar palavras soltas.",
    como: ["Aqueça por 10 minutos em ritmo leve.", "Corra o tempo indicado em ritmo forte, que você consiga manter até o fim.", "Termine com 5 a 10 minutos de trote leve."],
    quando: "Eleva o ritmo que você sustenta em provas de 10 km em diante.",
    descanso: 0,
  },
  fartlek: {
    nome: "Fartlek",
    resumo: "Troque o ritmo à vontade: acelere e depois recupere correndo.",
    como: ["Aqueça com trote leve.", "Acelere por trechos de 30 segundos a 3 minutos, escolhidos na hora (um poste, uma esquina).", "Volte ao trote até recuperar e repita até o fim do tempo."],
    quando: "Estímulo forte e divertido, sem a rigidez de um treino de pista.",
    descanso: 0,
  },
  subidas: {
    nome: "Subidas (hill repeats)",
    resumo: "Suba uma ladeira forte e desça trotando para recuperar.",
    como: ["Aqueça bem e escolha uma subida de 30 a 90 segundos.", "Suba forte, com passos curtos e o tronco levemente inclinado.", "Desça trotando devagar e repita o número de vezes indicado."],
    quando: "Ganha força de perna e economia de corrida com pouco impacto.",
    descanso: 90,
  },
  vo2: {
    nome: "Intervalos longos (VO₂ máx.)",
    resumo: "De 3 a 5 minutos fortes, com recuperação trotando.",
    como: ["Aqueça por 10 minutos.", "Corra cada bloco em ritmo muito forte e o mais regular possível.", "Recupere trotando devagar por 2 a 3 minutos e repita."],
    quando: "Aumenta o consumo máximo de oxigênio. Treino de qualidade para quem já tem base.",
    descanso: 150,
  },
  strides: {
    nome: "Aceleradas (strides)",
    resumo: "Acelerações curtas e relaxadas, até quase a velocidade máxima.",
    como: ["Faça no fim de um trote leve, em local plano.", "Acelere aos poucos por 15 a 20 segundos e solte, sem forçar.", "Caminhe até recuperar por completo e repita de 4 a 6 vezes."],
    quando: "Solta as pernas e melhora a técnica sem cansar.",
    descanso: 60,
  },
  ritmoprova: {
    nome: "Ritmo de prova",
    resumo: "Corra no ritmo que pretende manter na prova.",
    como: ["Aqueça e corra o bloco no ritmo planejado para a prova.", "Controle a passada para manter o mesmo ritmo do começo ao fim.", "Recupere trotando entre os blocos, se houver mais de um."],
    quando: "Ensina o corpo e a cabeça a sustentar o ritmo-alvo.",
    descanso: 120,
  },
  repeticoes: {
    nome: "Repetições de distância",
    resumo: "Distâncias fixas (400 m, 800 m, 1 km) em ritmo forte, com trote entre elas.",
    como: ["Aqueça por 10 minutos e faça duas ou três aceleradas.", "Corra cada repetição no mesmo ritmo, sem sair rápido demais na primeira.", "Recupere trotando ou caminhando o tempo indicado e repita."],
    quando: "Treino de pista clássico para melhorar velocidade e ritmo de prova.",
    descanso: 90,
  },
  escada: {
    nome: "Escada (pirâmide de corrida)",
    resumo: "Blocos fortes que ficam mais longos e depois mais curtos.",
    como: ["Faça blocos fortes cada vez maiores (por exemplo, 1, 2 e 3 minutos).", "Depois volte descendo a escada (2 e 1 minuto).", "Recupere trotando metade do tempo do bloco forte."],
    quando: "Deixa o treino intervalado variado e fácil de acompanhar.",
    descanso: 90,
  },
  cadencia: {
    nome: "Alta cadência",
    resumo: "Pedale leve com giro rápido, acima de 90 rotações por minuto.",
    como: ["Escolha uma marcha leve.", "Acelere a pedalada sem balançar o quadril nem sair do banco.", "Se o quadril balançar, diminua um pouco a cadência."],
    quando: "Melhora a eficiência da pedalada e poupa os joelhos.",
    descanso: 0,
  },
  forcabike: {
    nome: "Força em subida (pedal)",
    resumo: "Marcha pesada e giro lento, sentado.",
    como: ["Escolha uma subida ou aumente a carga da bicicleta.", "Pedale sentado com cadência baixa (50 a 60 rotações) e costas retas.", "Recupere pedalando leve entre os blocos."],
    quando: "Fortalece as pernas na posição de pedalada.",
    descanso: 120,
  },
  serienado: {
    nome: "Séries de nado",
    resumo: "Distâncias fixas com descanso curto na borda.",
    como: ["Nade a distância indicada em ritmo constante.", "Descanse na borda pelo tempo indicado, respirando fundo.", "Repita as séries mantendo o mesmo tempo em cada uma."],
    quando: "Constrói resistência e controle de ritmo na piscina.",
    descanso: 20,
  },
  rounds: {
    nome: "Rounds",
    resumo: "Esforço em rounds de 2 a 3 minutos, com 1 minuto de descanso.",
    como: ["Trabalhe forte durante todo o round (golpes, saco, sombra).", "Descanse 1 minuto, hidratando-se.", "Repita o número de rounds indicado, mantendo a técnica."],
    quando: "Simula o ritmo da luta e condiciona o corpo para ele.",
    descanso: 60,
  },
  sprintsrep: {
    nome: "Sprints repetidos",
    resumo: "Vários tiros curtos com pausa pequena.",
    como: ["Corra a distância indicada no máximo.", "Recupere de 15 a 30 segundos, caminhando.", "Repita todos e veja se o tempo caiu nos últimos."],
    quando: "Treina repetir piques como no jogo e recuperar rápido.",
    descanso: 20,
  },
  pliometria: {
    nome: "Pliométrico (saltos)",
    resumo: "Saltos rápidos e reativos, com contato curto no chão.",
    como: ["Aterrisse suave, com o joelho alinhado ao pé.", "Toque o chão o mínimo de tempo e salte de novo.", "Pare a série quando a altura ou a velocidade caírem."],
    quando: "Potência de pernas para futebol, corrida e saltos. Pede boa base de força.",
    descanso: 90,
  },
  agilidade: {
    nome: "Agilidade e mudança de direção",
    resumo: "Frear, virar e acelerar em percursos curtos.",
    como: ["Faça o percurso no ritmo indicado, sem cruzar os pés.", "Abaixe o quadril para frear e empurre o chão para sair.", "Recupere caminhando e repita para os dois lados."],
    quando: "Prepara para os movimentos do futebol e de outros esportes de quadra.",
    descanso: 45,
  },
  rft: {
    nome: "Rounds por tempo",
    resumo: "Complete as voltas o mais rápido possível.",
    como: ["Faça a sequência indicada uma vez, com boa técnica.", "Repita o número de voltas combinado e anote o tempo total.", "Na próxima vez, tente baixar o tempo."],
    quando: "Mede sua evolução no condicionamento, com meta clara.",
    descanso: 0,
  },
  escadareps: {
    nome: "Escada de repetições",
    resumo: "Repetições que sobem de 1 em 1 e depois descem.",
    como: ["Comece com 1 repetição, depois 2, 3, 4 e assim por diante.", "Descanse o mesmo tempo que levou para fazer cada degrau.", "Suba até o número indicado e, se quiser, desça de volta."],
    quando: "Acumula volume com qualidade em exercícios difíceis, como barra e paralelas.",
    descanso: 0,
  },
};

// Roteiro do método na tela do exercício, em UMA linha (até ~42 caracteres), já com os números da série.
// O passo a passo completo fica na explicação do método (toque na caixa). Devolve null quando não há roteiro.
const kgCurto = (n) => String(Math.round(Number(n) * 2) / 2).replace(".", ",");
export function guiaDoMetodo(chave, { carga, reps, ultimaSerie = false } = {}) {
  const c = Number(carga) > 0 ? Number(carga) : null;
  // "Na última: " só aparece nas séries anteriores; na última, o texto começa direto no que fazer.
  const f = (texto) => (ultimaSerie ? texto.charAt(0).toUpperCase() + texto.slice(1) : `Na última: ${texto}`);
  switch (chave) {
    case "dropset":
      return c ? (ultimaSerie ? `${kgCurto(c)} → ${kgCurto(c * 0.75)} → ${kgCurto(c * 0.56)} kg, sem pausa` : `Na última: ${kgCurto(c)} → ${kgCurto(c * 0.75)} → ${kgCurto(c * 0.56)} kg`) : f("perto da falha, tire 20–30% da carga");
    case "dropmecanico":
      return ultimaSerie ? "Ao falhar, passe à variação mais fácil" : "Na última: ao falhar, variação mais fácil";
    case "restpause":
      return "Quase à falha, pausa 15 s, mais reps (2×)";
    case "myoreps":
      return "Ativação 12–20, depois mini-séries de 3–5";
    case "cluster":
      return "Blocos de 2–3 reps, 15 s entre eles";
    case "parcialalongado":
      return f("ao falhar, meias-reps alongadas");
    case "parciais":
      return "7 na metade baixa, 7 na alta, 7 completas";
    case "umemeia":
      return "Desça, suba à metade, desça e suba = 1 rep";
    case "pausada":
      return "Pare 1–2 s no ponto difícil e suba forte";
    case "negativa":
      return "Suba controlado e desça em 3–4 segundos";
    case "tempo":
      return "Desça 3 s, pare 1 s embaixo, suba em 1–2 s";
    case "falha":
      return f("até a falha, sem trapacear");
    case "picocontracao":
      return "No pico, segure 1–2 s apertando o músculo";
    case "gvt":
      return "10 séries de 10, descanso de 60–90 s";
    case "fst7":
      return "7 séries de 8–12 reps, descanso de 30–45 s";
    case "unilateral":
      return "Um lado inteiro, depois o outro";
    default:
      return null;
  }
}

// ---------- O que a tela pede em cada método ----------
// Além de repetições e carga, cada método de intensidade tem o seu próprio registro, para o histórico mostrar o que o aluno fez
// de verdade: drop set pede a carga e as repetições de cada drop; rest-pause, as repetições depois de cada pausa; cluster,
// os blocos; e assim por diante. Os campos (ids) são os mesmos que o servidor aceita (functions/lib/metodos.js, CAMPOS_EXTRA).
//   aplicaEm: "ultima" = só na última série do exercício (como o texto-guia já avisa); "todas" = em toda série.
//   linha.opcional: aparece fechada, com um botão "+ ..." para abrir.   somaReps: as repetições da série viram a soma dos campos.
const arred05 = (n) => Math.round(Number(n) * 2) / 2;
const campoKg = (id, padrao) => ({ id, tipo: "kg", padrao: padrao > 0 ? padrao : null });
const campoReps = (id, padrao) => ({ id, tipo: "reps", padrao: Math.max(1, Math.round(padrao)) });
const campoSim = (id) => ({ id, tipo: "sim", padrao: true });
const metade = (n, f) => Math.max(1, Math.round((Number(n) || 8) * f));

export const CAPTURA = {
  dropset: { aplicaEm: "ultima",
    anota: "A carga e as repetições de cada drop, além da série principal.",
    linhas: ({ carga }) => [
      { rotulo: "Drop 1", campos: [campoKg("drop1_carga", arred05((carga || 0) * 0.75)), campoReps("drop1_reps", 8)] },
      { rotulo: "Drop 2", opcional: true, adicionar: "Mais um drop", campos: [campoKg("drop2_carga", arred05((carga || 0) * 0.56)), campoReps("drop2_reps", 6)] },
    ],
  },
  dropmecanico: { aplicaEm: "ultima",
    anota: "As repetições na variação mais fácil, depois da série principal.",
    linhas: () => [{ rotulo: "Variação mais fácil", campos: [campoReps("mec_reps", 6)] }],
  },
  restpause: { aplicaEm: "todas",
    anota: "As repetições que saíram depois de cada pausa, com a mesma carga.",
    linhas: ({ reps }) => [
      { rotulo: "Depois de 15 s", campos: [campoReps("mini1_reps", metade(reps, 0.4))] },
      { rotulo: "Mais 15 s", opcional: true, adicionar: "Mais uma pausa", campos: [campoReps("mini2_reps", metade(reps, 0.25))] },
    ],
  },
  myoreps: { aplicaEm: "todas",
    anota: "As repetições de cada mini-série. A série principal é a de ativação.",
    linhas: () => [
      { rotulo: "Mini-série 1", campos: [campoReps("mini1_reps", 4)] },
      { rotulo: "Mini-série 2", opcional: true, adicionar: "Mais uma mini-série", campos: [campoReps("mini2_reps", 3)] },
      { rotulo: "Mini-série 3", opcional: true, adicionar: "Mais uma mini-série", campos: [campoReps("mini3_reps", 3)] },
      { rotulo: "Mini-série 4", opcional: true, adicionar: "Mais uma mini-série", campos: [campoReps("mini4_reps", 3)] },
    ],
  },
  cluster: { aplicaEm: "todas",
    somaReps: ["bloco1_reps", "bloco2_reps", "bloco3_reps", "bloco4_reps"],
    anota: "As repetições de cada bloco. O total da série é a soma dos blocos.",
    linhas: ({ reps }) => [
      { rotulo: "Bloco 1", campos: [campoReps("bloco1_reps", metade(reps, 1 / 3))] },
      { rotulo: "Bloco 2", campos: [campoReps("bloco2_reps", metade(reps, 1 / 3))] },
      { rotulo: "Bloco 3", campos: [campoReps("bloco3_reps", metade(reps, 1 / 3))] },
      { rotulo: "Bloco 4", opcional: true, adicionar: "Mais um bloco", campos: [campoReps("bloco4_reps", 2)] },
    ],
  },
  parciais: { aplicaEm: "todas",
    somaReps: ["fase_baixo", "fase_cima", "fase_completas"],
    anota: "As repetições de cada fase do 21s. O total da série é a soma das três.",
    linhas: () => [
      { rotulo: "Metade de baixo", campos: [campoReps("fase_baixo", 7)] },
      { rotulo: "Metade de cima", campos: [campoReps("fase_cima", 7)] },
      { rotulo: "Completas", campos: [campoReps("fase_completas", 7)] },
    ],
  },
  parcialalongado: { aplicaEm: "ultima",
    anota: "As meias-repetições no alongamento, depois de falhar.",
    linhas: () => [{ rotulo: "Parciais no alongamento", campos: [campoReps("parciais_reps", 5)] }],
  },
  falha: { aplicaEm: "ultima",
    anota: "Se você chegou mesmo à falha nesta série.",
    linhas: () => [{ rotulo: "Cheguei à falha?", campos: [campoSim("falha")] }],
  },
  unilateral: { aplicaEm: "todas",
    anota: "A carga e as repetições do outro lado. A série principal é o lado mais fraco.",
    titulo: "Principal: lado mais fraco",
    linhas: ({ carga, reps }) => [{ rotulo: "Outro lado", campos: [campoKg("lado2_carga", carga), campoReps("lado2_reps", reps || 10)] }],
  },
  pausada: { aplicaEm: "todas", anota: "Se segurou a pausa em todas as repetições.", linhas: () => [{ rotulo: "Pausa em todas?", campos: [campoSim("cumpriu")] }] },
  negativa: { aplicaEm: "todas", anota: "Se desceu em 3 a 4 segundos em todas as repetições.", linhas: () => [{ rotulo: "Descida lenta em todas?", campos: [campoSim("cumpriu")] }] },
  tempo: { aplicaEm: "todas", anota: "Se manteve a cadência pedida.", linhas: () => [{ rotulo: "Cadência mantida?", campos: [campoSim("cumpriu")] }] },
  picocontracao: { aplicaEm: "todas", anota: "Se segurou a contração em todas as repetições.", linhas: () => [{ rotulo: "Segurou no pico?", campos: [campoSim("cumpriu")] }] },
  umemeia: { aplicaEm: "todas", anota: "Se fez as repetições e meia certinhas.", linhas: () => [{ rotulo: "Repetição e meia certa?", campos: [campoSim("cumpriu")] }] },
  explosivo: { aplicaEm: "todas", anota: "Se a velocidade se manteve na série toda.", linhas: () => [{ rotulo: "Velocidade mantida?", campos: [campoSim("cumpriu")] }] },
  gvt: { aplicaEm: "todas", anota: "Se a série saiu limpa, com todas as repetições boas.", linhas: () => [{ rotulo: "Série limpa?", campos: [campoSim("cumpriu")] }] },
};

// Linhas de captura do método para a série da vez (ou null quando o método não pede nada nesta série).
export function capturaDoMetodo(chave, { carga, reps, serieIdx = 0, nSeries = 1 } = {}) {
  const spec = chave ? CAPTURA[chave] : null;
  if (!spec) return null;
  if (spec.aplicaEm === "ultima" && serieIdx < nSeries - 1) return null;
  const c = Number(carga) > 0 ? Number(carga) : null;
  return { chave, titulo: spec.titulo || null, somaReps: spec.somaReps || null, linhas: spec.linhas({ carga: c, reps: Number(reps) > 0 ? Number(reps) : null }) };
}

// Valores iniciais dos campos que aparecem abertos (os das linhas opcionais ficam vazios até o aluno abrir a linha).
export function extrasIniciais(captura) {
  const extras = {};
  for (const l of captura?.linhas || []) if (!l.opcional) for (const c of l.campos) if (c.padrao != null) extras[c.id] = c.padrao;
  return extras;
}

// Só o que vale guardar: os campos da captura desta série, sem vazios.
export function extrasParaEnviar(captura, extras) {
  const ids = new Set((captura?.linhas || []).flatMap((l) => l.campos.map((c) => c.id)));
  const saida = {};
  for (const [id, v] of Object.entries(extras || {})) if (ids.has(id) && v != null && v !== "") saida[id] = v;
  return Object.keys(saida).length ? saida : null;
}

// Volume que o método acrescenta (drops, mini-séries, variação fácil, outro lado). Cluster e 21s já entram na repetição total.
export function volumeDosExtras(extras, carga) {
  if (!extras) return 0;
  const c = Number(carga) || 0;
  const n = (v) => Number(v) || 0;
  let t = 0;
  for (const i of [1, 2]) t += n(extras[`drop${i}_carga`]) * n(extras[`drop${i}_reps`]);
  for (const i of [1, 2, 3, 4]) t += n(extras[`mini${i}_reps`]) * c;
  t += n(extras.mec_reps) * c;
  t += n(extras.lado2_reps) * (extras.lado2_carga != null ? n(extras.lado2_carga) : c);
  return t;
}

// Frases curtas para o histórico ("drop 45 kg × 8", "mini-séries 4 + 3"...).
export function resumoDosExtras(extras) {
  if (!extras) return [];
  const kg = (v) => String(Math.round(Number(v) * 100) / 100).replace(".", ",");
  const saida = [];
  for (const i of [1, 2]) if (extras[`drop${i}_reps`] != null) saida.push(`drop ${extras[`drop${i}_carga`] != null ? `${kg(extras[`drop${i}_carga`])} kg × ` : ""}${extras[`drop${i}_reps`]}`);
  const lista = (prefixo, ate) => [1, 2, 3, 4].slice(0, ate).map((i) => extras[`${prefixo}${i}_reps`]).filter((v) => v != null);
  const minis = lista("mini", 4);
  if (minis.length) saida.push(`mini-séries ${minis.join(" + ")}`);
  const blocos = lista("bloco", 4);
  if (blocos.length) saida.push(`blocos ${blocos.join(" + ")}`);
  if (extras.fase_baixo != null) saida.push(`21s ${extras.fase_baixo} + ${extras.fase_cima ?? 0} + ${extras.fase_completas ?? 0}`);
  if (extras.mec_reps != null) saida.push(`variação fácil × ${extras.mec_reps}`);
  if (extras.parciais_reps != null) saida.push(`parciais × ${extras.parciais_reps}`);
  if (extras.lado2_reps != null) saida.push(`outro lado ${extras.lado2_carga != null ? `${kg(extras.lado2_carga)} kg × ` : ""}${extras.lado2_reps}`);
  if (extras.falha != null) saida.push(extras.falha ? "foi à falha" : "não foi à falha");
  if (extras.cumpriu != null) saida.push(extras.cumpriu ? "método cumprido" : "método não cumprido");
  return saida;
}

// Em que grupo cada método aparece na lista de escolha e para quem serve (o personal vê a mesma organização na prescrição).
export const GRUPOS_METODO = [
  ["intensidade", "Intensidade (mais esforço na série)", ["dropset", "dropmecanico", "restpause", "myoreps", "cluster", "falha", "parcialalongado", "parciais", "umemeia", "pausada", "negativa", "picocontracao", "isometria", "explosivo"]],
  ["bloco", "Em sequência (vários exercícios seguidos)", ["biset", "superset", "triset", "giantset", "preexaustao", "circuito"]],
  ["estrutura", "Estrutura de séries e repetições", ["piramide", "piramideinv", "gvt", "fst7", "tempo", "unilateral", "escadareps"]],
  ["condicionamento", "Condicionamento e circuitos", ["emom", "amrap", "rft", "tabata", "intervalado", "continuo"]],
  ["corrida", "Estímulos de corrida", ["rodagem", "regenerativo", "longao", "progressivo", "limiar", "fartlek", "subidas", "vo2", "repeticoes", "escada", "strides", "ritmoprova", "tiro"]],
  ["ciclismo", "Estímulos de ciclismo", ["cadencia", "forcabike"]],
  ["natacao", "Estímulos de natação", ["serienado"]],
  ["lutas", "Estímulos de luta", ["rounds"]],
  ["campo", "Futebol e agilidade", ["sprintsrep", "pliometria", "agilidade"]],
];

// Grupo de estímulos de cada modalidade (o que faz sentido para um treino de cardio dela).
const GRUPO_DA_MODALIDADE = { corrida: "corrida", ambos: "corrida", ciclismo: "ciclismo", natacao: "natacao", lutas: "lutas", futebol: "campo", jovens: "campo", performance: "campo", taf: "corrida" };

// Pelo nome do exercício, de que modalidade ele é (para mostrar primeiro os estímulos certos). Null se não der para saber.
export function modalidadeDoExercicio(nome) {
  const n = semAcentoMetodos(nome);
  if (/pedal|bicicleta|ciclismo|spinning/.test(n)) return "ciclismo";
  if (/natacao|nado|piscina|hidroginastica/.test(n)) return "natacao";
  if (/rounds de|saco de pancada|shadow|sombra|pular corda/.test(n)) return "lutas";
  if (/sprints? repetidos|zigue|shuttle|agilidade/.test(n)) return "futebol";
  if (/corrida|esteira|trote|tiros? de|tiro de|fartlek|subidas|aceleradas|educativo|longao|run-walk|ritmo de|piramide de corrida|intervalos de/.test(n)) return "corrida";
  return null;
}

// Grupos de métodos para o editor: primeiro os que servem ao exercício (cardio: os estímulos da modalidade; força: os de série),
// depois os outros. `modalidade` é a do programa, usada quando o nome do exercício não diz.
export function gruposParaExercicio(nome, modalidade) {
  const cardio = unidadeDoExercicio(nome).chave !== "reps";
  const de = (ids) => ids.map((id) => GRUPOS_METODO.find(([g]) => g === id)).filter(Boolean);
  let primeiros;
  if (cardio) {
    const grupo = GRUPO_DA_MODALIDADE[modalidadeDoExercicio(nome) || modalidade] || "corrida";
    primeiros = de([grupo, "condicionamento"]);
  } else {
    primeiros = de(["intensidade", "estrutura", "bloco"]);
  }
  const usados = new Set(primeiros.map(([g]) => g));
  return { sugeridos: primeiros, outros: GRUPOS_METODO.filter(([g]) => !usados.has(g)) };
}

// Base científica de cada método de musculação, em uma frase: o que a pesquisa mostra, sem exagero.
export const BASE_CIENTIFICA = {
  dropset: "Estudos de Fink e colegas (2018) mostram ganho de massa parecido com o de séries normais, em menos tempo.",
  dropmecanico: "Mesma lógica do drop set: continuar a série em uma variação mais fácil prolonga o esforço sem trocar anilhas.",
  restpause: "Prestes e colegas (2019) observaram ganho de força e massa semelhantes ao tradicional, com menos tempo de treino.",
  myoreps: "Método de Borge Fagerli, ainda pouco estudado; a lógica é juntar as repetições mais eficazes com pouca fadiga.",
  cluster: "Estudos de Tufano e colegas (2017) mostram que pausas curtas dentro da série mantêm a velocidade e a carga mais altas.",
  falha: "Revisões (Vieira, 2021) mostram que ir até a falha não é obrigatório para crescer, mas pode ajudar em isolamentos.",
  parcialalongado: "Estudos de Pedrosa (2022) e Kassiano (2023) mostram que treinar no alongamento rende tanto ou mais massa que a amplitude curta.",
  parciais: "Repetições parciais aumentam o tempo sob tensão; funcionam melhor como complemento do movimento completo.",
  umemeia: "Variação do treino em amplitude longa: mais tempo na parte difícil do movimento.",
  pausada: "A pausa remove o impulso elástico e melhora a técnica e a força no ponto fraco (usada em powerlifting).",
  negativa: "A fase de descida controlada gera bom estímulo e boa adaptação do tendão (Roig, 2009).",
  biset: "Treinar dois exercícios seguidos poupa tempo e eleva o gasto de energia sem perder o ganho de massa.",
  superset: "Pares de músculos opostos rendem o mesmo volume em menos tempo, sem perder desempenho (Robbins, 2010; Paz, 2017).",
  triset: "Aumenta a intensidade e o tempo sob tensão; o ganho vem do volume total, e a fadiga é maior.",
  giantset: "Muita fadiga local em pouco tempo; é uma forma de juntar volume e exige boa técnica.",
  preexaustao: "A evidência é fraca: o músculo-alvo se ativa mais, mas a carga do exercício principal cai.",
  piramide: "Boa para aquecer e subir a carga com segurança; o ganho depende do volume total, não do formato.",
  piramideinv: "Rende mais carga nas primeiras séries, com a força em dia; o ganho vem do volume total.",
  gvt: "Método de volume muito alto; funciona por mais volume, mas pede boa recuperação e não é para iniciantes.",
  fst7: "Popular entre fisiculturistas, com pouca pesquisa; funciona como volume extra de bombeamento.",
  tempo: "Controlar a cadência melhora a técnica e a qualidade de cada repetição, útil para quem está começando.",
  unilateral: "Ajuda a perceber e corrigir diferenças de força entre os lados (Bishop, 2018).",
  isometria: "Fortalece em ângulos específicos e é segura para articulações sensíveis.",
  explosivo: "Treinar com intenção de velocidade melhora potência e força (Behm e Sale, 1993).",
  picocontracao: "Aumenta o foco e o controle do músculo; o ganho extra de massa é pequeno.",
};
// "Série tradicional" não precisa de destaque na tela.
export const metodoVisivel = (chave) => (chave && chave !== "normal" ? METODOS[chave] || null : null);

// O que se faz parado por um tempo (alongamentos, postura da criança, agachamento isométrico) é medido em segundos
// mesmo sem o sufixo no nome. Esta lista precisa ser a mesma de functions/lib/unidades.js (um teste confere).
export const TEMPO_PELO_NOME = /^(alongamento(?! mundial)|postura da crianca|cobra \(|cachorro olhando|ponte de coluna|agachamento isometrico|agachamento profundo \(mobilidade\))/;
const semAcentoMetodos = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Unidade de cada exercício, pelo sufixo do nome: "(minutos)", "(segundos)", "(metros)"; o resto é repetição.
export function unidadeDoExercicio(nome) {
  const n = String(nome || "").toLowerCase();
  if (/\(.*minutos?.*\)/.test(n)) return { chave: "min", plural: "minutos", curto: "min", sem_carga: true, passo: 1 };
  if (/\(.*segundos?.*\)/.test(n) || TEMPO_PELO_NOME.test(semAcentoMetodos(n))) return { chave: "s", plural: "segundos", curto: "s", sem_carga: true, passo: 5 };
  // Distância: só tem carga quando o exercício carrega peso (fazendeiro, trenó...).
  if (/\(.*metros?.*\)/.test(n)) return { chave: "m", plural: "metros", curto: "m", sem_carga: !/fazendeiro|trenó|peso/.test(n), passo: n.includes("tiros de") ? 100 : 5 };
  return { chave: "reps", plural: "repetições", curto: "reps", sem_carga: false, passo: 1 };
}

// Nome sem o sufixo de unidade: "Esteira: corrida leve" no lugar de "... (minutos)".
export const nomeLimpo = (nome) => String(nome || "").replace(/\s*\((minutos|segundos|metros|cent[ií]metros|watts|bpm)\)\s*$/i, "");

// ---- Blocos: exercícios feitos em sequência (bi-set, super-set, tri-set, circuito...) ----
// Exercícios seguidos com o mesmo método de bloco formam um bloco: bi-set e super-set de 2 em 2, tri-set de 3 em 3,
// circuito, EMOM, AMRAP e tabata com todos os seguidos. Um exercício sozinho com esse método vira exercício comum.
// O aluno vê o bloco inteiro de uma vez e faz uma rodada de cada vez (rodadas = séries).
export const METODOS_BLOCO = { biset: 2, superset: 2, triset: 3, giantset: 6, circuito: Infinity, emom: Infinity, amrap: Infinity, tabata: Infinity };

export function agruparBlocos(exercicios = []) {
  const blocos = [];
  let i = 0;
  while (i < exercicios.length) {
    const ex = exercicios[i];
    const limite = METODOS_BLOCO[ex.metodo];
    if (!limite) {
      blocos.push({ id: ex.id, metodo: ex.metodo || null, itens: [ex], bloco: false });
      i += 1;
      continue;
    }
    const itens = [ex];
    while (i + itens.length < exercicios.length && itens.length < limite && exercicios[i + itens.length].metodo === ex.metodo) itens.push(exercicios[i + itens.length]);
    blocos.push({ id: itens.map((e) => e.id).join("+"), metodo: ex.metodo, itens, bloco: itens.length > 1 });
    i += itens.length;
  }
  return blocos.map((b) => ({ ...b, rodadas: Math.max(...b.itens.map((e) => (e.series || []).length), 0) }));
}

// ---- Mobilidade e alongamento em circuito ----
// Exercícios de mobilidade/alongamento seguidos viram um circuito só (uma volta = um de cada, descanso curto no fim da volta),
// mesmo quando o personal os incluiu à mão ou o treino foi atribuído antes desta regra. Espelha functions/lib/circuito.js
// (um teste confere que as duas listas de nomes são iguais).
export const MOBILIDADE_PELO_NOME = /^(alongamento|mobilidade|postura da crianca|cobra \(|cachorro olhando|gato-camelo|rotacao toracica|joelhos ao peito|ponte de coluna|passada do aranha|passagem da agulha|agachamento profundo|minhoca|circulos de |deslizamento na parede)/;
export const DESCANSO_ENTRE_VOLTAS = 15;

const ehMobilidadeOuAlongamento = (e) => {
  const u = unidadeDoExercicio(e.nome).chave;
  if (u === "min" || u === "m") return false;
  const c = semAcentoMetodos(e.categoria);
  if (c === "mobilidade" || c === "alongamento") return true;
  if (c) return false;
  return MOBILIDADE_PELO_NOME.test(semAcentoMetodos(e.nome));
};

export function circuitoDeMobilidade(exercicios = []) {
  const lista = exercicios.map((e) => ({ ...e }));
  const serve = (e) => !e.metodo && ehMobilidadeOuAlongamento(e);
  let i = 0;
  while (i < lista.length) {
    if (!serve(lista[i])) {
      i += 1;
      continue;
    }
    let j = i;
    while (j + 1 < lista.length && serve(lista[j + 1])) j += 1;
    if (j > i) {
      for (let k = i; k <= j; k += 1) {
        lista[k].metodo = "circuito";
        if (!lista[k].descanso) lista[k].descanso = DESCANSO_ENTRE_VOLTAS;
      }
    }
    i = j + 1;
  }
  return lista;
}

// Aplica o agrupamento ao treino que chega do servidor (dia de hoje e dias do programa).
export function treinoComMobilidadeEmCircuito(treino) {
  if (!treino) return treino;
  const hoje = treino.treinoHoje;
  const programa = treino.programa;
  return {
    ...treino,
    treinoHoje: hoje && Array.isArray(hoje.exercicios) ? { ...hoje, exercicios: circuitoDeMobilidade(hoje.exercicios) } : hoje,
    programa: programa && Array.isArray(programa.dias) ? { ...programa, dias: programa.dias.map((d) => (Array.isArray(d.exercicios) ? { ...d, exercicios: circuitoDeMobilidade(d.exercicios) } : d)) } : programa,
  };
}
