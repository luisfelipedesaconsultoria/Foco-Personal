// Guia de aplicação dos testes físicos, para o personal conduzir cada teste do mesmo jeito em toda rodada.
// PADRÃO: todo teste (do catálogo ou criado pelo personal) tem a mesma ficha, na mesma ordem:
//   serve     Para que serve o teste e como ler o resultado
//   material  O que separar antes
//   preparo   O que combinar e aquecer (marcação de pista, aquecimento, instruções ao aluno)
//   passos    Como aplicar, um passo por linha (o personal vai marcando na tela)
//   registro  Qual número lançar e como
//   cuidados  Erros comuns que invalidam o teste
//   parar     Quando interromper por segurança
//   comparar  Como repetir nas próximas vezes para o resultado ser comparável
//   tempo     Relógio do teste, quando existe: { tipo: "regressiva", segundos } (o teste acaba no tempo) ou
//             { tipo: "progressiva" } (cronômetro: o tempo marcado vira o resultado)
// Sem dependências: dá para conferir a ficha de todos os testes com `node scripts/verificar-guias.mjs`.

const PARAR_PADRAO = "Dor aguda, tontura, falta de ar fora do normal, enjoo ou perda de controle do movimento: encerre o teste e registre o motivo na observação.";
const COMPARAR_PADRAO = "Repita no mesmo horário do dia, com o mesmo aquecimento, o mesmo equipamento ou local e o mesmo descanso entre tentativas. Se mudar alguma coisa, anote na observação.";

// ---------- Famílias (mesma estrutura, detalhes de cada exercício) ----------

// Testes de carga: peso × repetições; o app estima a força máxima (1RM) sem pedir o máximo de verdade.
function carga({ serve, material, tecnica, alvo, maximo, seguranca, extraCuidados = [] }) {
  return {
    serve: serve || "Mede a força que o aluno consegue produzir no exercício. O app estima o 1RM (a carga de 1 repetição) a partir do peso e das repetições, então não é preciso levantar o máximo de verdade. Compare sempre com o próprio aluno.",
    material,
    preparo: [
      "Explique o objetivo: uma série forte e limpa, não até a falha.",
      "Aquecimento específico: 1 série leve de 10 repetições, depois 5 repetições com cerca de 60% e 3 repetições com cerca de 80% da carga que você espera usar.",
      "Combine a amplitude do movimento (profundidade, toque no peito, etc.) e use sempre a mesma.",
    ],
    passos: [
      `Escolha a carga de teste: a que o aluno move ${alvo} repetições firmes. Na dúvida, comece mais leve.`,
      `Técnica: ${tecnica}`,
      "O aluno faz a série e para na primeira repetição com técnica ruim, ou ao chegar no alvo.",
      `Fez mais de ${maximo} repetições? Aumente a carga de 5% a 10% e repita depois de 3 minutos. Fez menos que o alvo? Reduza a carga.`,
      "No máximo 3 tentativas, com 3 minutos de descanso entre elas.",
    ],
    registro: "Lance a carga e as repetições da MELHOR série. O app calcula o 1RM estimado (vale até 12 repetições; acima disso o resultado perde precisão).",
    cuidados: ["Repetição com técnica ruim, quicar a barra ou pedir ajuda para subir não conta.", "Amplitude diferente de uma data para outra invalida a comparação.", ...extraCuidados],
    parar: seguranca ? `${seguranca} ${PARAR_PADRAO}` : PARAR_PADRAO,
    comparar: COMPARAR_PADRAO,
    tempo: null,
  };
}

// Máximo de repetições (peso do corpo) sem tempo definido.
function repsLivres({ serve, material, preparo, passos, cuidados, parar }) {
  return { serve, material, preparo, passos, registro: "Lance o número de repetições COMPLETAS, feitas sem parar. Uma única tentativa.", cuidados, parar: parar || PARAR_PADRAO, comparar: COMPARAR_PADRAO, tempo: null };
}

// Máximo de repetições dentro de um tempo fixo: o relógio é do teste.
function repsEmTempo({ serve, material, preparo, passos, cuidados, segundos, registro, parar }) {
  return { serve, material, preparo, passos, registro: registro || "Quando o relógio zerar, conte as repetições completas e lance o número.", cuidados, parar: parar || PARAR_PADRAO, comparar: COMPARAR_PADRAO, tempo: { tipo: "regressiva", segundos } };
}

// Resultado em tempo (segundos, minutos): o cronômetro marca e o tempo vira o resultado.
function emTempo({ serve, material, preparo, passos, cuidados, registro, parar, tentativas = "Até 3 tentativas, com descanso completo entre elas; vale a melhor (a menor)." }) {
  return { serve, material, preparo, passos: [...passos, tentativas], registro, cuidados, parar: parar || PARAR_PADRAO, comparar: COMPARAR_PADRAO, tempo: { tipo: "progressiva" } };
}

// Resultado em distância, altura ou outra medida, sem relógio.
function medida({ serve, material, preparo, passos, registro, cuidados, parar, comparar }) {
  return { serve, material, preparo, passos, registro, cuidados, parar: parar || PARAR_PADRAO, comparar: comparar || COMPARAR_PADRAO, tempo: null };
}

// Prova de resistência com duração fixa e distância ou potência como resultado.
function provaDeTempo({ serve, material, preparo, passos, registro, cuidados, parar, segundos }) {
  return { serve, material, preparo, passos, registro, cuidados, parar: parar || PARAR_PADRAO, comparar: COMPARAR_PADRAO, tempo: { tipo: "regressiva", segundos } };
}

const LIBERACAO = "Alunos sedentários, com cardiopatia, pressão alta ou sem liberação médica: não faça este teste sem avaliação prévia (use o PAR-Q ou a orientação do médico).";

// ---------- Fichas por teste (a chave é o nome do exercício na biblioteca) ----------

export const GUIAS = {
  "Agachamento livre": carga({
    material: ["Barra e anilhas", "Rack com travas de segurança na altura certa", "Colete de segurança ou ajudante, se não houver travas"],
    tecnica: "pés na largura dos ombros, barra firme nas costas, desça até a profundidade combinada (coxa paralela ao chão ou mais) mantendo coluna neutra e joelhos alinhados com os pés, e suba sem perder o tronco.",
    alvo: "3 a 8", maximo: 10, seguranca: "Dor no joelho, na lombar ou perda do alinhamento: solte a barra nas travas.",
  }),
  "Supino reto com barra": carga({
    material: ["Banco reto e barra com anilhas", "Rack com suporte", "Ajudante para auxiliar na saída e na chegada (obrigatório)"],
    tecnica: "escápulas firmes no banco, pés no chão, barra até o meio do peito sem quicar e sem tirar o quadril do banco, empurre até estender os cotovelos.",
    alvo: "3 a 8", maximo: 10, seguranca: "Sem ajudante, não faça a série perto da falha.",
  }),
  "Levantamento terra": carga({
    material: ["Barra e anilhas (de preferência de borracha)", "Superfície firme e plana", "Magnésio ou munhequeira, se o aluno usar"],
    tecnica: "barra junto às canelas, coluna neutra, peito aberto; empurre o chão com os pés e estenda quadril e joelhos juntos; trave em pé e devolva a barra sob controle.",
    alvo: "3 a 6", maximo: 8, seguranca: "Coluna arredondando: pare a série na hora e não insista.",
    extraCuidados: ["Cada repetição começa parada no chão; sem tocar e voltar para ganhar impulso."],
  }),
  "Remada curvada com barra": carga({
    material: ["Barra e anilhas", "Espelho ou vídeo lateral, se possível"],
    tecnica: "tronco inclinado e firme (cerca de 45°), barra puxada até o abdômen sem impulso do tronco, ombros para trás no topo e descida controlada.",
    alvo: "5 a 8", maximo: 10, seguranca: "Lombar sem firmeza: reduza a carga antes de continuar.",
    extraCuidados: ["Balançar o tronco para subir a barra não conta."],
  }),
  "Desenvolvimento com halteres": carga({
    material: ["Par de halteres", "Banco com encosto (ou em pé, sempre do mesmo jeito)"],
    tecnica: "halteres na altura dos ombros, empurre acima da cabeça sem arquear a lombar até estender os cotovelos e desça controlando.",
    alvo: "5 a 8", maximo: 10, seguranca: "Ombro doendo ou lombar arqueando demais: pare.",
    extraCuidados: ["Lance o peso de CADA halter, não a soma dos dois."],
  }),
  "Leg press 45°": carga({
    material: ["Leg press 45° com travas", "Anilhas contadas e conferidas (o carrinho tem peso próprio)"],
    tecnica: "pés na largura dos ombros, desça até cerca de 90° nos joelhos sem descolar o quadril do banco, suba sem travar os joelhos no topo.",
    alvo: "5 a 10", maximo: 12, seguranca: "Quadril saindo do banco ou joelhos para dentro: reduza a carga.",
    extraCuidados: ["Combine se o peso do carrinho entra na conta e faça sempre igual."],
  }),
  "Puxada frontal": carga({
    material: ["Polia alta com barra", "Apoio de coxas ajustado"],
    tecnica: "peito aberto, barra até a altura do queixo, cotovelos para baixo e para trás, volta controlada sem balançar o tronco.",
    alvo: "6 a 10", maximo: 12, seguranca: "Ombro com dor ao puxar: reduza a amplitude e a carga.",
    extraCuidados: ["Usar o corpo para dar impulso não conta."],
  }),
  "Hip thrust com barra": carga({
    material: ["Banco firme, barra com anilhas e protetor de barra", "Tapete antiderrapante para os pés"],
    tecnica: "escápulas apoiadas na borda do banco, queixo para o peito, suba até alinhar quadril e tronco, segure 1 segundo e desça sem encostar o quadril no chão.",
    alvo: "5 a 10", maximo: 12, seguranca: "Lombar hiperestendendo no topo: reduza a carga.",
    extraCuidados: ["Subir arqueando a lombar em vez de usar o glúteo não conta."],
  }),

  "Flexão de braço": repsLivres({
    serve: "Mede a resistência de peito, ombros, tríceps e core com o peso do corpo. O que importa é o número de repetições boas, não o esforço total.",
    material: ["Piso firme e antiderrapante", "Opcional: um punho fechado ou uma almofada no chão para marcar a profundidade"],
    preparo: ["Mostre a posição: mãos um pouco mais abertas que os ombros, corpo em linha reta dos pés à cabeça.", "Combine a profundidade: peito a um punho do chão.", "Aquecimento: 8 flexões fáceis (pode ser com os joelhos apoiados)."],
    passos: ["O aluno assume a posição com cotovelos estendidos.", "Desce até a profundidade combinada e sobe estendendo os cotovelos, sem pausa longa.", "Conte em voz alta apenas as repetições completas.", "Encerre na primeira repetição sem técnica (quadril caindo, amplitude curta) ou quando o aluno parar."],
    cuidados: ["Quadril caindo ou subindo demais, amplitude curta ou cotovelos sem estender não contam.", "Descansar com o joelho no chão encerra o teste (a não ser que o protocolo seja com joelhos apoiados, sempre igual)."],
  }),
  "Barra fixa": repsLivres({
    serve: "Mede a força de costas e braços em relação ao peso do corpo, um bom termômetro de progresso na calistenia e no treino de força.",
    material: ["Barra fixa firme", "Caixa ou banco para alcançar a barra", "Magnésio, se o aluno usar"],
    preparo: ["Combine a pegada (por cima, na largura dos ombros) e use sempre a mesma.", "Aquecimento: 2 séries curtas com poucas repetições ou com ajuda de elástico."],
    passos: ["O aluno parte pendurado, com os cotovelos estendidos e sem balanço.", "Sobe até o queixo passar a barra e desce até estender os braços por completo.", "Conte em voz alta só as repetições completas.", "Encerre quando o aluno soltar a barra, balançar para ganhar impulso ou não completar a repetição."],
    cuidados: ["Balanço de pernas ou quadril (kipping) não conta.", "Queixo que não passa a barra e braços que não estendem embaixo não contam."],
    parar: `Dor aguda no ombro, no cotovelo ou na mão: solte a barra e encerre. ${PARAR_PADRAO}`,
  }),
  "Mergulho nas paralelas": repsLivres({
    serve: "Mede a resistência de peito, ombros e tríceps com o peso do corpo. Exige boa mobilidade de ombro, por isso a técnica vale mais que a quantidade.",
    material: ["Paralelas firmes na largura dos ombros", "Caixa para subir na posição inicial"],
    preparo: ["Combine a profundidade (cotovelos a cerca de 90°) e use sempre a mesma.", "Aquecimento: 2 séries curtas, ou mergulho com apoio de elástico."],
    passos: ["O aluno parte com os braços estendidos e os ombros afastados das orelhas.", "Desce até a profundidade combinada e sobe estendendo os cotovelos.", "Conte em voz alta só as repetições completas.", "Encerre ao perder a técnica ou quando o aluno parar."],
    cuidados: ["Ombros subindo até as orelhas, amplitude curta ou impulso das pernas não contam."],
    parar: `Dor no ombro na parte baixa do movimento: encerre. ${PARAR_PADRAO}`,
  }),
  "Abdominal completo (sit-up)": repsEmTempo({
    serve: "Mede a resistência do abdômen em 1 minuto. Compare sempre o mesmo protocolo: o número muda muito com a posição dos pés e dos braços.",
    material: ["Colchonete", "Ajudante ou apoio para segurar os pés", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Combine a posição: joelhos dobrados, pés fixos, braços cruzados no peito.", "Aquecimento: 10 repetições leves e mobilidade de quadril."],
    passos: ["Inicie o cronômetro de 1 minuto e dê a voz de largada.", "O aluno sobe até os cotovelos tocarem os joelhos e desce até as escápulas encostarem no chão.", "Conte em voz alta só as repetições completas.", "Quando o tempo acabar, o aluno para e você lança o total."],
    cuidados: ["Puxar o pescoço com as mãos, subir sem encostar o cotovelo no joelho ou não descer até o chão não contam."],
    segundos: 60,
  }),
  "Burpee": repsEmTempo({
    serve: "Mede o condicionamento do corpo todo em alta intensidade, em 1 minuto. Bom para funcional, lutas e esportes coletivos.",
    material: ["Piso antiderrapante com espaço livre", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Combine o padrão de uma repetição: agachar, apoiar as mãos, jogar os pés para trás, peito no chão, voltar e saltar com palmas acima da cabeça.", "Aquecimento: 5 burpees em ritmo leve."],
    passos: ["Inicie o cronômetro de 1 minuto e dê a voz de largada.", "Conte em voz alta só as repetições completas, com peito no chão e salto no final.", "Incentive ritmo constante: partir rápido demais derruba o resultado no fim.", "Quando o tempo acabar, o aluno para e você lança o total."],
    cuidados: ["Sem tocar o peito no chão ou sem salto final não conta."],
    parar: `Dor no pulso ou no joelho na hora do salto: encerre. ${PARAR_PADRAO}`,
    segundos: 60,
  }),
  "Sentar e levantar da cadeira (30 s)": repsEmTempo({
    serve: "Mede a força de pernas e a autonomia para atividades do dia a dia (levantar da cadeira, subir escada). É muito usado com iniciantes e público mais velho.",
    material: ["Cadeira firme, sem braços, com cerca de 43 cm de altura", "Parede para encostar a cadeira", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Encoste a cadeira na parede para ela não deslizar.", "Mostre o movimento: costas retas, pés apoiados no chão na largura dos ombros, braços cruzados sobre o peito.", "Faça 1 ou 2 repetições de treino, se o aluno quiser."],
    passos: ["Inicie o cronômetro de 30 segundos e dê a voz de largada.", "O aluno levanta até ficar completamente em pé e senta de volta.", "Conte em voz alta só as subidas completas.", "Se o aluno estiver no meio da subida quando o tempo acabar, conte como repetição feita."],
    cuidados: ["Usar as mãos para se apoiar encerra o teste.", "Levantar sem estender o quadril por completo não conta."],
    parar: `Tontura ao levantar ou dor no joelho: encerre. ${PARAR_PADRAO}`,
    segundos: 30,
  }),
  "Golpes no saco em 1 minuto": repsEmTempo({
    serve: "Mede o condicionamento específico de lutas: quantos golpes limpos o aluno sustenta em 1 minuto.",
    material: ["Saco de pancada firme", "Luvas e bandagem", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Combine os golpes (por exemplo, jab e direto alternados) e a distância do saco.", "Aquecimento: 2 rounds leves de 1 minuto."],
    passos: ["Inicie o cronômetro de 1 minuto e dê a voz de largada.", "O aluno golpeia em guarda, alternando os golpes combinados.", "Conte só os golpes que acertam o saco com técnica.", "Quando o tempo acabar, o aluno para e você lança o total."],
    cuidados: ["Golpe no ar, sem guarda ou sem rotação do quadril não conta.", "Mudar o tipo de golpe entre datas invalida a comparação."],
    segundos: 60,
  }),
  "Prancha abdominal (segundos)": emTempo({
    serve: "Mede a resistência isométrica do core: quanto tempo o aluno mantém o tronco alinhado. Útil para acompanhar a estabilidade da coluna.",
    material: ["Colchonete", "Cronômetro (o do app, nesta tela)", "Espelho ou vídeo lateral, se possível"],
    preparo: ["Combine a posição: antebraços no chão, cotovelos sob os ombros, pés juntos, corpo em linha reta.", "Peça para contrair glúteo e abdômen antes de começar."],
    passos: ["O aluno assume a posição e você inicia o cronômetro.", "Corrija a postura no máximo 1 vez, com uma instrução curta.", "Pare o cronômetro quando o quadril cair, subir demais ou o aluno desistir.", "Lance o tempo em segundos."],
    registro: "Lance o tempo segurado, em segundos.",
    cuidados: ["Segurar com o quadril fora de linha infla o resultado: pare o cronômetro na primeira quebra de postura que ele não corrigir.", "Respiração presa também atrapalha: peça para respirar normalmente."],
    parar: `Dor na lombar ou nos ombros: encerre. ${PARAR_PADRAO}`,
    tentativas: "Uma única tentativa por data (o teste é exaustivo).",
  }),
  "Prancha lateral (segundos)": emTempo({
    serve: "Mede a resistência dos oblíquos e a estabilidade lateral do tronco. Compara os dois lados e mostra assimetrias.",
    material: ["Colchonete", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Combine a posição: cotovelo sob o ombro, pés empilhados, quadril elevado e corpo em linha reta.", "Decida o lado que começa e mantenha a mesma ordem sempre."],
    passos: ["O aluno assume a posição e você inicia o cronômetro.", "Pare quando o quadril cair ou o aluno desistir.", "Descanse 2 minutos e repita do outro lado.", "Lance o MENOR tempo dos dois lados (o lado mais fraco)."],
    registro: "Lance o menor tempo entre os dois lados, em segundos. Anote na observação qual lado foi o mais fraco.",
    cuidados: ["Quadril caindo, tronco girando ou apoio da mão livre no chão encerram o lado."],
    parar: `Dor no ombro de apoio: encerre. ${PARAR_PADRAO}`,
    tentativas: "Uma tentativa por lado; use o cronômetro de novo para o segundo lado e lance o menor tempo.",
  }),

  "Salto vertical com contramovimento": medida({
    serve: "Mede a potência de pernas, que ajuda em corrida, saltos e esportes de explosão. O resultado é a altura do salto, em centímetros.",
    material: ["Parede lisa, fita métrica e giz (ou tapete de salto, ou app de medição de salto)", "Régua de salto, se tiver"],
    preparo: ["Aquecimento: 5 minutos leves e 3 saltos progressivos (50%, 75% e 90% do esforço).", "Combine o padrão: com balanço dos braços (protocolo de Sargent) ou mãos na cintura. Use sempre o mesmo.", "Meça o alcance em pé: dedos na parede, calcanhares no chão, e marque."],
    passos: ["O aluno fica de lado para a parede, agacha rápido (contramovimento) e salta o mais alto que conseguir.", "No ponto mais alto, toca a parede com os dedos marcados de giz.", "Meça a distância entre a marca em pé e a marca do salto.", "Faça 3 tentativas com 1 minuto de descanso e lance a melhor."],
    registro: "Lance a diferença entre a marca do salto e a marca em pé, em centímetros (casas decimais valem), da melhor tentativa.",
    cuidados: ["Dar passo antes de saltar, tirar o calcanhar do chão antes do salto ou aterrissar longe de onde saltou invalida a tentativa."],
    parar: `Dor no joelho ou no tornozelo na aterrissagem: encerre. ${PARAR_PADRAO}`,
  }),
  "Salto horizontal (broad jump)": medida({
    serve: "Mede a potência horizontal de pernas e quadril. Resultado: a distância do salto, em centímetros.",
    material: ["Fita métrica fixa no chão", "Linha de partida marcada com fita", "Piso antiderrapante e plano"],
    preparo: ["Aquecimento: 5 minutos leves e 2 saltos progressivos.", "Mostre a posição: pés paralelos na largura dos ombros, atrás da linha."],
    passos: ["O aluno balança os braços, agacha e salta para a frente com os dois pés ao mesmo tempo.", "Ele precisa aterrissar estável, sem cair para trás nem apoiar a mão.", "Meça da linha de partida até o calcanhar mais próximo dela.", "Faça 3 tentativas com 1 minuto de descanso e lance a melhor."],
    registro: "Lance a distância da melhor tentativa válida, em centímetros.",
    cuidados: ["Passo antes do salto, pés separados na decolagem ou aterrissagem instável (mão no chão, cair para trás) invalida a tentativa."],
    parar: `Dor no joelho, no quadril ou no tornozelo ao aterrissar: encerre. ${PARAR_PADRAO}`,
  }),
  "Arremesso de medicine ball acima da cabeça": medida({
    serve: "Mede a potência do corpo todo, da perna ao ombro. Resultado: a distância do arremesso, em metros.",
    material: ["Medicine ball: 3 kg para mulheres e 5 kg para homens (use sempre o mesmo peso)", "Fita métrica no chão e espaço livre à frente", "Linha de arremesso marcada"],
    preparo: ["Aquecimento de ombros e quadril, com 3 arremessos progressivos.", "Mostre a técnica: pés na largura dos ombros, bola atrás da cabeça, arremesso para a frente e para cima, em arco."],
    passos: ["O aluno fica atrás da linha, flexiona joelhos e quadril e arremessa a bola com as duas mãos, acima da cabeça.", "Marque o ponto onde a bola toca o chão pela primeira vez.", "Meça da linha até esse ponto.", "Faça 3 tentativas com 1 minuto de descanso e lance a melhor."],
    registro: "Lance a distância da melhor tentativa válida, em metros (0,5 vale).",
    cuidados: ["Pisar na linha, arremessar com um braço só ou fazer passo antes invalida a tentativa."],
    parar: `Dor no ombro ou na lombar: encerre. ${PARAR_PADRAO}`,
  }),

  "Shuttle run 5-10-5": emTempo({
    serve: "Mede a agilidade e a capacidade de frear e mudar de direção em curta distância. Quanto menor o tempo, melhor.",
    material: ["3 linhas paralelas no chão (centro, 5 m para cada lado) com fita ou cones", "Cronômetro (o do app, nesta tela)", "Piso antiderrapante"],
    preparo: ["Marque as linhas: o centro e duas linhas a 5 m para a direita e a 5 m para a esquerda (ou 5 e 10 jardas, como no padrão do NFL; use sempre a mesma medida).", "Aquecimento: 5 minutos leves e 2 repetições em 70% da velocidade."],
    passos: ["O aluno parte da linha central, em posição de 3 apoios.", "Na largada ele corre e toca a linha da direita com a mão, depois corre e toca a da esquerda.", "Depois volta e cruza a linha central. Pare o cronômetro nesse momento.", "Lance o tempo em segundos, com 2 casas decimais."],
    registro: "Lance o menor tempo, em segundos.",
    cuidados: ["Não tocar a linha com a mão ou o pé invalida a tentativa. Largada diferente (muito para trás) altera o tempo."],
    parar: `Dor no tornozelo ou no joelho na hora de frear: encerre. ${PARAR_PADRAO}`,
    tentativas: "Até 3 tentativas, com 2 a 3 minutos de descanso completo; vale a melhor (a menor). Comece sempre pelo mesmo lado.",
  }),
  "Circuito de cones em T (T-drill)": emTempo({
    serve: "Mede a agilidade em três direções: correr para a frente, deslocar de lado e voltar de costas. Quanto menor o tempo, melhor.",
    material: ["4 cones", "Fita métrica", "Cronômetro (o do app, nesta tela)", "Piso antiderrapante"],
    preparo: ["Monte o T: cone A na partida, cone B a 9 m à frente, cones C e D a 4,5 m de cada lado do cone B.", "Aquecimento: 5 minutos leves e 2 passagens lentas pelo circuito."],
    passos: ["O aluno corre do cone A ao cone B e toca na base dele.", "Desloca-se de lado até o cone C, toca, vai de lado até o D, toca, e volta de lado ao B.", "Volta de costas até o A. Pare o cronômetro ao cruzar o A.", "Lance o tempo em segundos, com 2 casas decimais."],
    registro: "Lance o menor tempo, em segundos.",
    cuidados: ["Cruzar os pés no deslocamento lateral, não tocar a base de um cone ou virar o corpo na volta de costas invalida a tentativa."],
    parar: `Dor no tornozelo ou no joelho nas mudanças de direção: encerre. ${PARAR_PADRAO}`,
    tentativas: "Até 3 tentativas, com 2 a 3 minutos de descanso; vale a melhor (a menor).",
  }),
  "Sprint de 20 m: tempo (segundos)": emTempo({
    serve: "Mede a aceleração e a velocidade em curta distância. Quanto menor o tempo, melhor.",
    material: ["Pista ou piso plano com 20 m demarcados (linhas de partida e chegada)", "Cronômetro (o do app, nesta tela) ou fotocélula, se tiver", "Cones nas duas linhas"],
    preparo: ["Marque a distância com fita métrica e use sempre a mesma pista.", "Aquecimento completo: 10 minutos leves, educativos de corrida e 2 a 3 acelerações progressivas."],
    passos: ["O aluno parte em pé, pé da frente atrás da linha de partida.", "Você dá a voz de largada e inicia o cronômetro quando o aluno se mexer.", "Pare o cronômetro quando o peito dele cruzar a linha de chegada.", "Lance o tempo em segundos, com 2 casas decimais."],
    registro: "Lance o menor tempo, em segundos.",
    cuidados: ["Cronometragem manual erra em décimos: use sempre a mesma pessoa e o mesmo método.", "Vento forte ou piso escorregadio invalida a comparação: anote na observação."],
    parar: `Dor na parte de trás da coxa: encerre na hora. ${PARAR_PADRAO}`,
    tentativas: "Até 3 tentativas, com 2 a 3 minutos de descanso completo; vale a melhor (a menor).",
  }),

  "Teste de Cooper: corrida de 12 minutos (metros)": provaDeTempo({
    serve: "Mede a distância percorrida em 12 minutos de corrida, que o app converte em uma estimativa de VO2 máximo, um bom indicador do condicionamento aeróbico. Compare sempre com o próprio aluno.",
    material: ["Pista de atletismo (400 m) ou trajeto plano com distância medida", "Cones a cada 100 m, se for rua", "Cronômetro (o do app, nesta tela)", "Água para depois do teste"],
    preparo: [LIBERACAO, "Aquecimento: 10 minutos de trote leve e mobilidade, mais 2 acelerações curtas.", "Explique: correr o mais longe possível em 12 minutos, de forma constante, sem sair muito rápido. Pode caminhar se precisar."],
    passos: ["Inicie o cronômetro de 12 minutos e dê a voz de largada.", "Marque as voltas de cada aluno e avise o tempo a cada 3 minutos.", "No final dos 12 minutos, o aluno para onde estiver.", "Meça a distância total (voltas × tamanho da volta mais a parcial) e lance em metros."],
    registro: "Lance a distância total percorrida em metros.",
    cuidados: ["Pista com tamanho errado ou voltas contadas errado distorcem o resultado: confira a medida do percurso.", "Sair rápido demais derruba a segunda metade: lembre o aluno do ritmo constante."],
    parar: `Dor no peito, tontura, falta de ar intensa, enjoo ou palidez: pare o teste imediatamente e chame o socorro se não melhorar. ${PARAR_PADRAO}`,
    segundos: 720,
  }),
  "Corrida de 1 km: tempo (segundos)": emTempo({
    serve: "Mede o ritmo de corrida em esforço forte numa distância curta. Quanto menor o tempo, melhor. O app mostra o ritmo médio em min/km.",
    material: ["Trajeto plano de 1 km medido (pista ou GPS conferido)", "Cronômetro (o do app, nesta tela)"],
    preparo: [LIBERACAO, "Aquecimento: 10 minutos de trote leve e 2 acelerações curtas.", "Combine a estratégia: esforço forte e constante, sem arrancar demais no começo."],
    passos: ["Inicie o cronômetro na largada e acompanhe o aluno.", "Pare o cronômetro quando o aluno cruzar a marca de 1 km.", "Lance o tempo total em segundos (4 min 30 s = 270).", "Use o mesmo trajeto em todas as datas."],
    registro: "Lance o tempo total em segundos.",
    cuidados: ["Trajeto com subida ou vento forte muda o resultado: anote na observação.", "Distância medida pelo relógio do aluno pode divergir; prefira um trajeto marcado."],
    parar: `Dor no peito, tontura ou falta de ar intensa: pare imediatamente. ${PARAR_PADRAO}`,
    tentativas: "Uma única tentativa por data (o esforço é máximo).",
  }),
  "Corrida de 5 km: tempo (minutos)": emTempo({
    serve: "Mede a resistência de corrida numa prova de referência. Quanto menor o tempo, melhor. O app mostra o ritmo médio em min/km.",
    material: ["Trajeto plano de 5 km medido (pista ou GPS conferido)", "Cronômetro (o do app, nesta tela)", "Água ao longo do percurso, se necessário"],
    preparo: [LIBERACAO, "Aquecimento: 10 minutos de trote leve e 2 acelerações.", "Combine a estratégia: esforço forte e constante, sem sair acima do ritmo que o aluno consegue manter."],
    passos: ["Inicie o cronômetro na largada.", "Informe o tempo parcial a cada quilômetro.", "Pare o cronômetro quando o aluno cruzar a marca de 5 km.", "Lance o tempo total em minutos (27 min 30 s = 27,5)."],
    registro: "Lance o tempo total em minutos, com decimal (27,5 = 27 min 30 s).",
    cuidados: ["Percurso com subidas, calor forte ou vento forte muda o resultado: anote na observação."],
    parar: `Dor no peito, tontura ou falta de ar intensa: pare imediatamente. ${PARAR_PADRAO}`,
    tentativas: "Uma única tentativa por data.",
  }),
  "Caminhada de 6 minutos (metros)": provaDeTempo({
    serve: "Mede a capacidade aeróbica de forma segura, ideal para iniciantes, sedentários e público mais velho. Resultado: distância caminhada em 6 minutos.",
    material: ["Corredor plano de 30 m, com cones nas pontas", "Cronômetro (o do app, nesta tela)", "Cadeira ao lado do percurso para descanso, se precisar"],
    preparo: [LIBERACAO, "Explique: caminhar o mais rápido que conseguir, sem correr, indo e voltando entre os cones. Pode parar e descansar, mas o tempo continua correndo.", "Sem aquecimento intenso: o aluno descansa sentado por 10 minutos antes."],
    passos: ["Inicie o cronômetro de 6 minutos e dê a voz de largada.", "Conte as voltas de 30 m e dê incentivo neutro a cada minuto (por exemplo, \"está indo bem, continue\").", "No final, o aluno para onde estiver.", "Some as voltas completas e a parcial e lance em metros."],
    registro: "Lance a distância total em metros (voltas × 30 m mais a parcial).",
    cuidados: ["Acompanhar andando junto puxa o ritmo do aluno: fique parado e use sempre o mesmo incentivo."],
    parar: `Dor no peito, falta de ar intensa, tontura, suor frio ou dor nas pernas: pare e sente o aluno. ${PARAR_PADRAO}`,
    segundos: 360,
  }),
  "Bike: teste de 20 minutos (watts)": provaDeTempo({
    serve: "Mede a potência média que o ciclista sustenta por 20 minutos. Cerca de 95% desse valor estima o limiar funcional (FTP), a base das zonas de treino.",
    material: ["Bicicleta com medidor de potência (rolo, ergômetro ou potenciômetro)", "Ventilador e toalha", "Garrafa de água"],
    preparo: [LIBERACAO, "Aquecimento: cerca de 20 minutos progressivos, com 3 esforços curtos de 1 minuto.", "Combine a estratégia: entrar em esforço forte e constante, sem queimar tudo no começo."],
    passos: ["Inicie o cronômetro de 20 minutos e peça ao aluno para começar o esforço.", "Acompanhe a potência a cada 5 minutos, sem forçar o ritmo.", "No final, o aluno desacelera com 5 a 10 minutos leves.", "Lance a potência média dos 20 minutos."],
    registro: "Lance a potência média do teste, em watts.",
    cuidados: ["Ajuste da bike (altura do selim) diferente entre datas e calor muito diferente alteram o resultado."],
    parar: `Dor no peito, tontura ou falta de ar fora do normal: pare e deixe o aluno recuperar. ${PARAR_PADRAO}`,
    segundos: 1200,
  }),
  "Nado de 400 m: tempo (segundos)": emTempo({
    serve: "Mede a resistência de nado em esforço forte. Quanto menor o tempo, melhor.",
    material: ["Piscina com a medida conhecida (25 ou 50 m)", "Cronômetro (o do app, nesta tela)", "Ajudante para contar as voltas, se possível"],
    preparo: [LIBERACAO, "Aquecimento: 200 a 300 m leves, com 2 a 4 tiros curtos.", "Combine o estilo de nado e use sempre o mesmo."],
    passos: ["Inicie o cronômetro na largada.", "Conte as piscinas e avise quando faltarem 100 m.", "Pare o cronômetro quando o aluno tocar a parede no 400 m.", "Lance o tempo em segundos (6 min 30 s = 390)."],
    registro: "Lance o tempo total em segundos.",
    cuidados: ["Apoiar-se na borda ou parar no meio do trajeto soma tempo mas não invalida: anote na observação."],
    parar: `Cãibra forte, tontura ou falta de ar fora do normal: pare e saia da água. ${PARAR_PADRAO}`,
    tentativas: "Uma única tentativa por data.",
  }),
  "Nado de 12 minutos (metros)": provaDeTempo({
    serve: "Mede a resistência de nado: a distância que o aluno percorre em 12 minutos, em ritmo constante.",
    material: ["Piscina com a medida conhecida (25 ou 50 m)", "Cronômetro (o do app, nesta tela)", "Ajudante para contar as voltas"],
    preparo: [LIBERACAO, "Aquecimento: 200 a 300 m leves.", "Combine o estilo de nado e use sempre o mesmo."],
    passos: ["Inicie o cronômetro de 12 minutos e dê a voz de largada.", "Conte as piscinas completas e avise o tempo a cada 3 minutos.", "No final, o aluno para onde estiver; estime a parcial da última piscina.", "Lance a distância total em metros."],
    registro: "Lance a distância total em metros (voltas × tamanho da piscina mais a parcial).",
    cuidados: ["Contagem errada de voltas é o erro mais comum: use um ajudante ou um contador."],
    parar: `Cãibra forte, tontura ou falta de ar fora do normal: pare e saia da água. ${PARAR_PADRAO}`,
    segundos: 720,
  }),
  "Teste do degrau: pulso após 1 minuto (bpm)": {
    serve: "Mede a recuperação do coração depois de um esforço padronizado. Quanto menor o pulso 1 minuto depois, melhor a recuperação.",
    material: ["Degrau ou caixa com cerca de 40 cm", "Metrônomo (96 batimentos por minuto, ou 88 para mulheres)", "Cronômetro (o do app, nesta tela)", "Cadeira para o aluno sentar depois"],
    preparo: [LIBERACAO, "Mostre o movimento: sobe com um pé, sobe com o outro, desce com um, desce com o outro, no ritmo do metrônomo.", "Combine como medir o pulso: dois dedos no pescoço ou no punho, ou um monitor de frequência."],
    passos: ["Inicie o cronômetro de 3 minutos e o metrônomo, e o aluno começa a subir e descer o degrau.", "Quando o tempo acabar, o aluno senta imediatamente.", "Espere 1 minuto exato e meça o pulso por 15 segundos, multiplicando por 4 (ou leia no monitor).", "Lance o pulso em batimentos por minuto."],
    registro: "Lance a frequência cardíaca 1 minuto depois do teste, em batimentos por minuto.",
    cuidados: ["Perder o ritmo do metrônomo, ou medir o pulso antes ou depois de 1 minuto, invalida o resultado."],
    parar: `Tontura, falta de ar intensa ou dor no peito: encerre e sente o aluno. ${PARAR_PADRAO}`,
    comparar: COMPARAR_PADRAO,
    tempo: { tipo: "regressiva", segundos: 180 },
  },

  "Sentar e alcançar (centímetros)": medida({
    serve: "Mede a flexibilidade da parte de trás das coxas e da lombar. O resultado é a leitura da régua do banco, em centímetros.",
    material: ["Banco de Wells (caixa com régua; a marca de 23 cm fica na linha dos pés) ou fita no chão com a linha dos pés definida", "Piso firme"],
    preparo: ["Aquecimento leve de 5 minutos, sem alongamento estático pesado antes.", "Combine a posição: descalço, pernas esticadas, pés encostados na caixa, joelhos sem dobrar."],
    passos: ["O aluno senta com os pés na caixa e uma mão sobre a outra.", "Ele desliza as mãos para a frente, devagar, sem balanço, o mais longe que conseguir e segura 2 segundos.", "Leia a régua na ponta dos dedos.", "Faça 3 tentativas e lance a melhor."],
    registro: "Lance a leitura da régua em centímetros, da melhor tentativa. No banco de Wells, a marca de 23 cm é a linha dos pés, então números abaixo de 23 indicam que não chegou nos pés.",
    cuidados: ["Balançar, dobrar os joelhos ou deslocar as mãos uma na frente da outra invalida a tentativa."],
    parar: `Dor aguda na lombar ou atrás da coxa: encerre. ${PARAR_PADRAO}`,
  }),
  "Dorsiflexão de tornozelo na parede (centímetros)": medida({
    serve: "Mede a mobilidade do tornozelo, que influencia agachamento, corrida e prevenção de lesões. Resultado: quanto o pé pode se afastar da parede com o joelho ainda encostando, sem levantar o calcanhar.",
    material: ["Parede lisa", "Fita métrica no chão, perpendicular à parede", "Fita para marcar a posição do pé"],
    preparo: ["Descalço, com o pé apoiado sobre a fita métrica, dedão alinhado com o centro do calcanhar.", "Teste os dois lados; comece sempre pelo mesmo."],
    passos: ["O aluno posiciona o pé numa distância da parede e leva o joelho até encostar nela, mantendo o calcanhar no chão.", "Se encostar sem esforço, afaste o pé alguns centímetros e repita.", "A medida válida é a maior distância em que o joelho ainda encosta com o calcanhar no chão.", "Meça do dedão à parede, nos dois lados."],
    registro: "Lance a medida do PIOR lado, em centímetros. Anote na observação a diferença entre os lados.",
    cuidados: ["Calcanhar levantando, joelho abrindo para dentro ou apoiar a mão na parede invalida a tentativa."],
    parar: `Dor no tornozelo (principalmente na frente): encerre. ${PARAR_PADRAO}`,
  }),
  "Alcance das mãos atrás das costas (centímetros)": medida({
    serve: "Mede a mobilidade dos ombros (rotação e alongamento). Quanto menor a distância entre as mãos, melhor a mobilidade.",
    material: ["Fita métrica ou régua longa", "Espelho ou um ajudante para medir"],
    preparo: ["Aquecimento leve de ombros.", "Combine a posição: em pé, uma mão por cima do ombro, descendo pelas costas, e a outra por baixo, subindo, procurando se encontrar."],
    passos: ["O aluno faz o movimento e tenta aproximar as mãos pelas costas.", "Meça a distância entre as pontas dos dedos médios.", "Repita do outro lado (trocando a mão de cima).", "Faça 2 tentativas por lado."],
    registro: "Lance o PIOR lado (a maior distância), em centímetros. Se as mãos se tocarem, lance 0,1 (o app não aceita zero). Anote na observação qual lado foi o mais fraco.",
    cuidados: ["Girar o tronco ou inclinar o corpo para ajudar as mãos a se aproximar invalida a tentativa."],
    parar: `Dor no ombro: encerre. ${PARAR_PADRAO}`,
  }),
  "Equilíbrio unipodal (segundos)": emTempo({
    serve: "Mede o equilíbrio e a estabilidade de tornozelo e quadril. Importante para prevenção de quedas e de lesões.",
    material: ["Piso firme e antiderrapante, sem objetos por perto", "Cronômetro (o do app, nesta tela)", "Parede por perto para segurança, sem encostar"],
    preparo: ["Descalço, olhos abertos, mãos na cintura, olhando para um ponto fixo à frente.", "Combine o pé de apoio e teste os dois lados."],
    passos: ["O aluno levanta um pé, com o joelho dobrado e sem encostar na outra perna.", "Inicie o cronômetro ao tirar o pé do chão.", "Pare o cronômetro quando o pé levantado tocar o chão, o pé de apoio sair do lugar ou as mãos saírem da cintura.", "Repita com a outra perna; o limite é 60 segundos por lado."],
    registro: "Lance o MENOR tempo entre os dois pés (o lado mais fraco), em segundos. Anote qual foi.",
    cuidados: ["Pular no lugar para se reequilibrar ou apoiar o pé na perna de apoio invalida a tentativa."],
    parar: `Tontura ou perda de equilíbrio com risco de queda: encerre e fique ao lado do aluno. ${PARAR_PADRAO}`,
    tentativas: "Uma tentativa por pé (até 60 segundos); lance o menor tempo.",
  }),
};

// ---------- Ficha de qualquer exercício como teste (inclusive o que o personal criou) ----------

const GUIA_GENERICO_CARGA = carga({
  serve: "Teste de carga definido por você. Compare o resultado só com o do próprio aluno, nas próximas datas.",
  material: ["O equipamento do exercício, do mesmo jeito em todas as datas", "Ajudante ou travas de segurança, quando o exercício pedir"],
  tecnica: "siga a execução descrita na biblioteca (vídeo e explicação) e use sempre a mesma amplitude.",
  alvo: "3 a 8", maximo: 10,
});

const GUIA_GENERICO_VALOR = (unidade) => ({
  serve: "Teste definido por você. Compare o resultado só com o do próprio aluno, nas próximas datas.",
  material: ["O que o exercício pede (veja o vídeo e a explicação na biblioteca)", "Cronômetro ou fita métrica, conforme a unidade"],
  preparo: ["Combine o protocolo antes de começar e escreva na explicação do exercício, para repetir igual.", "Aquecimento adequado ao esforço do teste."],
  passos: ["Explique ao aluno o que será medido e como.", "Aplique o teste seguindo a execução da biblioteca.", "Meça com o mesmo instrumento de sempre.", "Se for possível, repita até 3 vezes com descanso e use a melhor."],
  registro: `Lance o resultado em ${unidade}.`,
  cuidados: ["Mudar o protocolo entre as datas invalida a comparação: se mudar, anote na observação."],
  parar: PARAR_PADRAO,
  comparar: COMPARAR_PADRAO,
  tempo: null,
});

// A ficha de um teste: a do catálogo ou, para um exercício criado pelo personal, uma ficha-padrão pela medida.
export function guiaDoTeste(def) {
  const g = GUIAS[def.nome];
  if (g) return g;
  if (def.medida === "carga") return GUIA_GENERICO_CARGA;
  return GUIA_GENERICO_VALOR({ s: "segundos", min: "minutos", m: "metros", cm: "centímetros", W: "watts", bpm: "batimentos por minuto", reps: "repetições", golpes: "golpes" }[def.unidade] || "a unidade combinada");
}

// Os blocos da ficha, na ordem e com os rótulos do padrão (a tela mostra exatamente isto).
export const ABAS_DO_GUIA = [
  { id: "preparar", rotulo: "Preparar" },
  { id: "aplicar", rotulo: "Aplicar" },
  { id: "registrar", rotulo: "Registrar" },
];

// Texto do relógio mm:ss.
export const mmss = (seg) => {
  const s = Math.max(0, Math.round(seg));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
