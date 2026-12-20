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

  // ---------- Crianças e jovens (PROESP-Br, FITNESSGRAM, Eurofit) ----------
  "Arremesso de medicine ball 2 kg (PROESP-Br)": medida({
    serve: "Mede a potência de braços e tronco de crianças e adolescentes (protocolo do PROESP-Br). Compare com o próprio aluno ao longo do ano.",
    material: ["Medicine ball de 2 kg", "Trena ou fita métrica fixa no chão, a partir da parede", "Parede lisa para encostar as costas"],
    preparo: ["Marque o zero da fita na parede e estenda-a em linha reta no chão.", "Aluno sentado com as costas e a cabeça encostadas na parede, joelhos estendidos e bola junto ao peito."],
    passos: ["Mostre o gesto: arremesso com as duas mãos, em ângulo de cerca de 45°, sem tirar as costas da parede.", "O aluno arremessa o mais longe que conseguir.", "Meça do zero até o ponto do primeiro toque da bola no chão.", "Faça 2 tentativas e registre a melhor."],
    registro: "Lance a melhor distância das 2 tentativas, em centímetros.",
    cuidados: ["Tirar as costas da parede ou levantar o quadril do chão invalida a tentativa.", "Use sempre a mesma bola de 2 kg: bolas diferentes mudam o resultado."],
    parar: `Dor no ombro ou nas costas ao arremessar: encerre. ${PARAR_PADRAO}`,
  }),
  "Teste do quadrado 4x4 m (segundos)": emTempo({
    serve: "Mede agilidade e mudança de direção em crianças e adolescentes (PROESP-Br). Quanto menor o tempo, melhor.",
    material: ["4 cones nos vértices de um quadrado de 4 m de lado", "Cronômetro (o do app, nesta tela)", "Piso plano e antiderrapante"],
    preparo: ["Marque o quadrado de 4 m x 4 m com cones nos cantos.", "Aquecimento de 3 minutos com corridas curtas e mudanças de direção.", "Mostre o percurso: diagonal, lado, diagonal e lado, tocando um cone em cada deslocamento."],
    passos: ["Aluno em pé atrás da linha de saída, num canto.", "Ao sinal, corre até o canto oposto (diagonal) e toca o cone.", "Segue para o cone ao lado, depois na outra diagonal, e volta ao ponto de partida tocando cada cone.", "Cronômetro para quando o aluno toca o cone de partida de novo. Confira a descrição completa no manual do PROESP-Br."],
    registro: "Lance o tempo da melhor das 2 tentativas, em segundos, com duas casas decimais.",
    cuidados: ["Não tocar o cone ou cortar o caminho invalida a tentativa.", "Piso escorregadio muda o resultado: use o mesmo local sempre."],
    parar: `Tropeço, escorregão ou dor no tornozelo: encerre. ${PARAR_PADRAO}`,
    tentativas: "2 tentativas, com descanso completo; vale a menor.",
  }),
  "Teste de Léger: vai-e-vem de 20 m (estágios)": medida({
    serve: "Mede a capacidade aeróbica pelo vai-e-vem de 20 m no ritmo de bipes que aceleram (Léger, 1988; versão PACER do FITNESSGRAM). Muito usado com crianças e adolescentes.",
    material: ["Duas linhas paralelas a 20 m uma da outra", "Áudio oficial do teste (bipes) e caixa de som", "Piso plano e antiderrapante", "Ficha de voltas"],
    preparo: [LIBERACAO, "Explique: a cada bipe o aluno tem de pisar na linha oposta; o ritmo acelera a cada minuto (estágio).", "Aquecimento de 5 minutos de trote leve e mobilidade."],
    passos: ["Inicie o áudio e dê a largada junto com o primeiro bipe.", "O aluno corre de uma linha à outra, pisando na linha antes do bipe seguinte.", "Quem chegar antes do bipe espera; quem não chegar recebe um aviso.", "Ao falhar em chegar à linha 2 vezes seguidas, o teste termina para ele.", "Anote o último estágio completo."],
    registro: "Lance o último estágio COMPLETO (número do estágio em que o aluno parou). O app mostra a velocidade desse estágio.",
    cuidados: ["Dar a curva sem pisar na linha invalida a volta.", "Áudio com velocidade errada invalida o teste: confira o áudio com uma volta de treino."],
    parar: `Tontura, náusea, dor no peito ou falta de ar fora do normal: encerre e deixe o aluno sentado e hidratado. ${PARAR_PADRAO}`,
  }),
  "Força de preensão manual (dinamômetro)": medida({
    serve: "Mede a força de aperto da mão, um indicador geral de força muscular. É usada em crianças (Eurofit), atletas e idosos (EWGSOP2).",
    material: ["Dinamômetro de mão calibrado", "Cadeira sem braços (ou em pé, sempre igual)"],
    preparo: ["Ajuste a empunhadura para que a articulação do meio dos dedos fique em ângulo reto.", "Posição: sentado, ombro junto ao corpo, cotovelo a 90° e antebraço neutro; o braço não toca o corpo."],
    passos: ["Aluno aperta o máximo possível por 3 a 5 segundos, sem balançar o braço.", "Alterne as mãos com 1 minuto de descanso entre as tentativas.", "Faça 3 tentativas em cada mão.", "Registre a melhor tentativa da mão mais forte."],
    registro: "Lance a MELHOR tentativa, em quilos, com uma casa decimal. Anote na observação qual mão foi.",
    cuidados: ["Mudar a posição do braço entre as datas muda o resultado.", "Apertar prendendo a respiração eleva a pressão: peça para respirar normalmente."],
    parar: `Dor no punho, cotovelo ou ombro: encerre. ${PARAR_PADRAO}`,
  }),
  "Barra fixa: suspensão com queixo acima (segundos)": emTempo({
    serve: "Mede a resistência isométrica de braços e costas. É a prova de barra das mulheres em concursos (PF e PRF) e do FITNESSGRAM, e serve como versão mais fácil da barra fixa.",
    material: ["Barra fixa firme", "Caixa ou banco para o aluno subir até a posição", "Cronômetro (o do app, nesta tela)", "Ajudante para dar o apoio inicial"],
    preparo: ["Pegada por cima (pronada), na largura dos ombros.", "Combine a regra do edital ou do protocolo: queixo acima da barra, sem encostar nela.", "Aquecimento: 2 séries curtas de suspensão."],
    passos: ["Com o apoio da caixa, o aluno sobe até o queixo ficar acima da barra.", "Tire o apoio e inicie o cronômetro.", "Pare o cronômetro quando o queixo descer abaixo da barra ou o aluno soltar.", "Lance o tempo em segundos."],
    registro: "Lance o tempo sustentado com o queixo acima da barra, em segundos.",
    cuidados: ["Apoiar o queixo na barra, balançar ou esticar o pescoço invalida o tempo.", "Para concursos, confirme no edital se o queixo pode encostar na barra."],
    parar: `Dor no ombro, cotovelo ou mão: solte a barra com apoio e encerre. ${PARAR_PADRAO}`,
    tentativas: "Uma tentativa por data (o teste é exaustivo); se o edital permitir mais, repita depois de 5 minutos.",
  }),

  // ---------- Idosos (Senior Fitness Test, CDC STEADI, EWGSOP2) ----------
  "Rosca de braço com peso (30 s)": repsEmTempo({
    serve: "Mede a força de braços para atividades do dia a dia, como carregar sacolas (Senior Fitness Test, Rikli & Jones).",
    material: ["Halter de 2,3 kg para mulheres e 3,6 kg para homens", "Cadeira firme, sem braços", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Aluno sentado, costas retas, pés no chão, braço dominante estendido ao lado do corpo.", "Mostre o movimento: o cotovelo fica junto ao corpo, o antebraço sobe até o ombro e desce até estender."],
    passos: ["Inicie o cronômetro de 30 segundos e dê a voz de largada.", "O aluno faz o máximo de roscas completas, com o cotovelo colado ao corpo.", "Se o tempo acabar com o braço a meio caminho, conte como completa.", "Lance o total quando o relógio zerar."],
    cuidados: ["Balançar o cotovelo ou o tronco para subir o peso não conta.", "Mudar o peso do halter entre as datas invalida a comparação."],
    parar: `Dor no cotovelo ou no ombro: encerre. ${PARAR_PADRAO}`,
    segundos: 30,
  }),
  "Marcha estacionária de 2 minutos (passos)": repsEmTempo({
    serve: "Mede a resistência aeróbica de forma segura e sem pista (Senior Fitness Test, Rikli & Jones). É a alternativa à caminhada de 6 minutos quando falta espaço.",
    material: ["Fita ou marca na parede", "Cronômetro (o do app, nesta tela)", "Cadeira por perto para segurança"],
    preparo: [LIBERACAO, "Marque na parede a altura do ponto médio entre a patela e o osso do quadril (crista ilíaca), em pé, para cada aluno.", "Explique que não é para correr: é marchar no lugar no ritmo possível."],
    passos: ["Inicie o cronômetro de 2 minutos e dê a voz de largada.", "O aluno marcha no lugar, elevando os joelhos até a altura marcada.", "Conte só as vezes em que o joelho DIREITO chega à marca.", "Ele pode parar e descansar, mas o relógio continua; lance o total ao final."],
    cuidados: ["Joelho que não chega à marca não conta.", "Use sempre a mesma altura de marca para o mesmo aluno."],
    parar: `Tontura, dor no peito ou falta de ar fora do normal: encerre e sente o aluno. ${PARAR_PADRAO}`,
    segundos: 120,
  }),
  "Timed Up and Go (segundos)": emTempo({
    serve: "Mede mobilidade e risco de queda (Podsiadlo & Richardson, 1991). No CDC STEADI, 12 segundos ou mais indica risco de queda.",
    material: ["Cadeira firme, com encosto, encostada na parede", "Cone ou marca a 3 metros da cadeira", "Cronômetro (o do app, nesta tela)", "Calçado habitual do aluno (e bengala ou andador, se usar)"],
    preparo: ["Aluno sentado com as costas no encosto e as mãos nas coxas.", "Explique: ao sinal, levantar, andar até a marca no passo habitual e seguro, dar a volta, voltar e sentar."],
    passos: ["Faça 1 tentativa de treino sem cronometrar.", "Ao sinal, inicie o cronômetro quando o aluno começar a levantar.", "Fique ao lado do aluno durante todo o percurso, sem ajudar.", "Pare o cronômetro quando as costas encostarem no encosto."],
    registro: "Lance o tempo do percurso, em segundos com uma casa decimal. Anote na observação se usou bengala ou andador.",
    cuidados: ["Mudar o calçado ou o auxílio de marcha entre as datas muda o resultado.", "Não peça para correr: o passo é o habitual e seguro."],
    parar: `Tontura ao levantar, desequilíbrio ou dor: encerre e sente o aluno. ${PARAR_PADRAO}`,
    tentativas: "1 tentativa de treino e 1 valendo; se precisar repetir, descanse 2 minutos.",
  }),
  "Equilíbrio em 4 estágios (CDC STEADI)": medida({
    serve: "Mede o equilíbrio estático em 4 posições cada vez mais difíceis (CDC STEADI). Não segurar a posição tandem por 10 segundos indica risco aumentado de queda.",
    material: ["Piso firme e antiderrapante", "Cronômetro (o do app, na tela de Aplicar)", "Parede ou barra por perto para segurança, sem apoiar"],
    preparo: ["Fique ao lado do aluno, com a mão perto do braço, sem tocá-lo.", "Mostre as 4 posições: 1) pés juntos; 2) semi-tandem (calcanhar de um pé encostando no dedão do outro); 3) tandem (um pé na frente do outro, em linha); 4) um pé só."],
    passos: ["Aluno em pé, mãos livres, olhando para a frente.", "Para cada posição, cronometre 10 segundos.", "Só passe à posição seguinte se o aluno segurou os 10 segundos sem apoio.", "Encerre ao falhar em uma posição (moveu os pés, apoiou-se ou precisou de ajuda) ou ao completar as 4."],
    registro: "Lance quantas posições completou por 10 segundos, de 0 a 4. Anote na observação em qual posição falhou.",
    cuidados: ["Ajudar com a mão invalida a posição.", "Olhos abertos em todas as posições."],
    parar: `Perda de equilíbrio com risco de queda: segure o aluno e encerre. ${PARAR_PADRAO}`,
    comparar: COMPARAR_PADRAO,
  }),
  "Sentar e levantar 5 vezes (segundos)": emTempo({
    serve: "Mede a força de pernas pelo tempo de 5 subidas da cadeira (SPPB, Guralnik 1994). No EWGSOP2, mais de 15 segundos indica baixa força muscular.",
    material: ["Cadeira firme, sem braços, cerca de 43 cm de altura", "Parede para encostar a cadeira", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Encoste a cadeira na parede.", "Aluno sentado, costas retas, braços cruzados no peito e pés no chão.", "Faça 1 subida de treino."],
    passos: ["Ao sinal, inicie o cronômetro e o aluno levanta e senta 5 vezes, o mais rápido possível.", "Cada subida deve terminar com o quadril e os joelhos estendidos.", "Conte em voz alta.", "Pare o cronômetro quando o aluno sentar na 5ª vez."],
    registro: "Lance o tempo das 5 subidas, em segundos com uma casa decimal.",
    cuidados: ["Usar as mãos para se apoiar invalida o teste.", "Se não conseguir completar sem apoio, anote na observação e não lance tempo."],
    parar: `Tontura ao levantar ou dor no joelho: encerre. ${PARAR_PADRAO}`,
    tentativas: "Uma tentativa valendo, depois de 1 de treino.",
  }),
  "Velocidade de marcha de 4 m (segundos)": emTempo({
    serve: "Mede a função física pela velocidade de caminhada (SPPB, Guralnik 1994). No EWGSOP2, 0,8 m/s ou menos (cerca de 5 s ou mais para 4 m) indica desempenho físico reduzido.",
    material: ["Corredor plano de 6 metros com marcas no chão: 1 m, 5 m (o trecho de 4 m fica entre elas)", "Cronômetro (o do app, nesta tela)", "Auxílio de marcha habitual, se usar"],
    preparo: ["Aluno parte parado, atrás da primeira marca (1 m antes do início do trecho).", "Explique: caminhar no passo habitual, sem acelerar nem frear no trecho de medida."],
    passos: ["Ao sinal, o aluno caminha o trecho todo.", "Inicie o cronômetro quando o primeiro pé cruzar a marca do início dos 4 m.", "Pare o cronômetro quando o primeiro pé cruzar a marca final.", "Acompanhe ao lado, sem puxar o aluno."],
    registro: "Lance o menor tempo das 2 tentativas, em segundos com duas casas decimais. O app mostra a velocidade em m/s.",
    cuidados: ["Cronometrar só a parte de 4 m: arranque e freada ficam de fora.", "Usar o mesmo auxílio de marcha em todas as datas."],
    parar: `Dor, tontura ou risco de queda: encerre. ${PARAR_PADRAO}`,
    tentativas: "2 tentativas, com descanso entre elas; vale a menor.",
  }),

  // ---------- Performance (atletas) ----------
  "Yo-Yo IR1: distância total (metros)": medida({
    serve: "Mede a capacidade de repetir esforços intensos com recuperação curta, típica de esportes coletivos (Bangsbo, Iaia & Krustrup, 2008). O app estima o VO2 máx. pela fórmula do protocolo.",
    material: ["Três cones: um na linha de partida, um a 20 m e um a 5 m atrás da linha de partida (zona de recuperação)", "Áudio oficial do Yo-Yo IR1 e caixa de som", "Piso plano, de preferência o do esporte do atleta", "Ficha para anotar os níveis"],
    preparo: [LIBERACAO, "Aquecimento específico de 10 minutos com corridas progressivas e mudanças de direção.", "Explique o formato: corre 20 m (ida) e 20 m (volta) no ritmo do bipe e faz 10 s de trote ativo no espaço de 5 m."],
    passos: ["Inicie o áudio e libere o atleta no primeiro bipe.", "A cada bipe o atleta deve estar sobre a linha; o ritmo sobe de nível em nível.", "O primeiro aviso vem quando ele chegar atrasado; o teste termina no segundo aviso (ou se ele parar).", "Some a distância total completada (cada ida e volta = 40 m)."],
    registro: "Lance a distância total em metros: some as idas e voltas completas (cada ida e volta vale 40 m) até o último bipe cumprido.",
    cuidados: ["Pisar antes da linha ou antes do bipe não vale a ida.", "Usar o mesmo calçado, piso e horário em todas as datas."],
    parar: `Tontura, náusea, dor no peito ou perda de coordenação: encerre. ${PARAR_PADRAO}`,
  }),
  "30-15 IFT: velocidade final (km/h)": medida({
    serve: "Mede a velocidade final do teste intermitente 30-15 (Buchheit, 2008), que serve de base para prescrever intervalados por esporte e por atleta.",
    material: ["Campo ou quadra com 40 m demarcados (linhas a 0, 20 e 40 m)", "Áudio do 30-15 IFT e caixa de som", "Cones para marcar as zonas de 3 m", "Cronômetro do áudio"],
    preparo: [LIBERACAO, "Aquecimento específico de 10 minutos, com 2 aceleradas de 40 m.", "Explique: corre ida e volta de 40 m por 30 s no ritmo do bipe, depois caminha 15 s; a velocidade sobe 0,5 km/h a cada estágio."],
    passos: ["Inicie o áudio e dê a largada.", "Durante os 30 s, o atleta deve estar dentro da zona de 3 m de cada linha quando soar o bipe.", "Nos 15 s de pausa, caminha até a linha seguinte.", "O teste termina quando o atleta falha em chegar à zona em 3 bipes seguidos."],
    registro: "Lance a velocidade em km/h do último estágio COMPLETO (o número informado no áudio).",
    cuidados: ["Piso e calçado mudando entre as datas atrapalham a comparação.", "Não dê dicas de ritmo: o áudio conduz o teste."],
    parar: `Tontura, náusea ou dor no peito: encerre. ${PARAR_PADRAO}`,
  }),
  "Teste de Illinois (segundos)": emTempo({
    serve: "Mede agilidade em curso de 10 x 5 m com slalom (Getchell, 1979). Muito usado em esportes coletivos.",
    material: ["8 cones: 4 nos cantos do retângulo de 10 m x 5 m e 4 alinhados no centro, a 3,3 m uns dos outros", "Cronômetro (o do app, nesta tela)", "Piso plano e antiderrapante"],
    preparo: ["Marque o retângulo: cones de largada/chegada nos cantos e 4 cones no eixo central a 3,3 m entre eles.", "Aquecimento de 8 minutos, com mudanças de direção."],
    passos: ["Atleta deitado de bruços na linha de largada, mãos ao lado dos ombros.", "Ao sinal, levanta e corre ao longo do retângulo.", "Faz o slalom de ida e de volta entre os cones centrais e termina na linha de chegada.", "Pare o cronômetro quando o atleta cruzar a linha de chegada."],
    registro: "Lance o menor tempo das 2 tentativas, em segundos com duas casas decimais.",
    cuidados: ["Derrubar ou deixar de contornar um cone invalida a tentativa.", "Mudar o piso entre as datas altera o resultado."],
    parar: `Dor no tornozelo, joelho ou queda: encerre. ${PARAR_PADRAO}`,
    tentativas: "2 tentativas, com descanso completo; vale a menor.",
  }),
  "Sprint de 30 m: tempo (segundos)": emTempo({
    serve: "Mede aceleração e velocidade máxima em 30 metros. Fotocélulas dão o melhor resultado; cronômetro manual serve para acompanhar o próprio atleta.",
    material: ["30 m demarcados em piso plano", "Cones nas linhas de largada e chegada", "Fotocélulas (ideal) ou cronômetro (o do app, nesta tela)", "Piso e calçado sempre iguais"],
    preparo: ["Aquecimento de 10 minutos com 3 aceleradas progressivas.", "Combine a largada: em pé, com um pé atrás da linha, sempre do mesmo jeito."],
    passos: ["O atleta assume a posição de largada.", "Ao sinal, corre 30 m em velocidade máxima.", "Cronometre até o tronco cruzar a linha de chegada.", "Descanse 3 minutos ou mais entre as tentativas."],
    registro: "Lance o melhor tempo (o menor), em segundos com duas casas decimais.",
    cuidados: ["Mudar o tipo de largada entre as datas invalida a comparação.", "Cronômetro manual erra por décimos: use sempre o mesmo avaliador."],
    parar: `Dor na parte de trás da coxa ou na panturrilha: encerre na hora. ${PARAR_PADRAO}`,
    tentativas: "3 tentativas, com descanso de 3 minutos ou mais; vale a menor.",
  }),
  "Salto sem contramovimento (squat jump)": medida({
    serve: "Mede a força explosiva pura das pernas, saindo de uma posição parada (Bosco, Luhtanen & Komi, 1983). Comparado ao salto com contramovimento, mostra o quanto o atleta usa o ciclo de alongamento-encurtamento.",
    material: ["Tapete de salto, plataforma ou aplicativo de vídeo com câmera lenta", "Piso firme e plano", "Fita métrica ou parede marcada, se não houver equipamento"],
    preparo: ["Aquecimento de 8 minutos e 3 saltos progressivos.", "Mãos na cintura durante todo o teste, para isolar a força das pernas."],
    passos: ["O atleta agacha até cerca de 90° e para por 2 segundos, sem balançar.", "Salta o mais alto possível, sem descer antes de subir.", "Caia no mesmo lugar, com os joelhos estendidos no voo.", "Faça 3 tentativas com 1 minuto de descanso e registre a melhor altura."],
    registro: "Lance a melhor altura das 3 tentativas, em centímetros com uma casa decimal.",
    cuidados: ["Descer antes de subir (contramovimento) invalida o salto.", "Dobrar os joelhos no ar infla a altura: peça para estender."],
    parar: `Dor no joelho, tornozelo ou lombar: encerre. ${PARAR_PADRAO}`,
  }),
  "Salto unilateral em distância (single hop)": medida({
    serve: "Compara a função das duas pernas em um salto em distância (Noyes et al., 1991). Depois de lesão, um índice de simetria (perna lesionada ÷ outra) de 90% ou mais é um dos critérios de retorno ao esporte (Grindem et al., 2016).",
    material: ["Fita métrica fixa no chão, de 3 m", "Piso firme e antiderrapante", "Linha de partida marcada"],
    preparo: ["Aquecimento de 8 minutos, com saltos progressivos nas duas pernas.", "Combine a perna que começa e mantenha a mesma ordem.", "Mãos na cintura durante todo o teste."],
    passos: ["O atleta fica em uma perna só, com o dedão atrás da linha.", "Salta o mais longe que conseguir e cai na mesma perna, sem encostar a outra perna nem as mãos.", "Meça do dedão do pé na saída até o calcanhar do pé na chegada.", "Faça 3 saltos por perna com descanso entre eles."],
    registro: "Lance a melhor distância da perna MAIS FRACA, em centímetros. Na observação, anote também a da outra perna e calcule o índice (fraca ÷ forte x 100).",
    cuidados: ["Cair em duas pernas ou perder o equilíbrio invalida o salto.", "Atleta sem liberação do médico para o retorno ao esporte não faz este teste."],
    parar: `Dor, instabilidade ou sensação de falseio no joelho: encerre. ${PARAR_PADRAO}`,
  }),

  // ---------- Concursos (TAF) ----------
  "Nado de 50 m: tempo (segundos)": emTempo({
    serve: "Mede a velocidade de natação em 50 m, prova de vários editais de concursos (por exemplo, PF 2021). Compare com o índice do edital do concurso do aluno.",
    material: ["Piscina de 25 m (2 piscinas) com raias demarcadas", "Cronômetro (o do app, nesta tela)", "Salva-vidas ou profissional de natação na borda"],
    preparo: [LIBERACAO, "Confirme no edital: a saída (de dentro ou de fora da água), o estilo permitido e se pode apoiar no fundo ou na borda.", "Aquecimento de 200 a 400 m em ritmo leve e 2 tiros curtos."],
    passos: ["O aluno assume a posição de saída combinada.", "Ao sinal, nada os 50 m na máxima velocidade, no estilo permitido.", "Cronometre até o aluno tocar a borda na chegada.", "Descanse pelo menos 10 minutos antes de repetir."],
    registro: "Lance o menor tempo, em segundos com duas casas decimais (1 min 05 s = 65,00).",
    cuidados: ["Apoiar-se no fundo ou na raia, ou trocar de estilo, pode invalidar a prova no edital.", "A piscina também importa: confira se é de 25 m ou de 50 m."],
    parar: `Cansaço extremo, cãibra ou falta de ar fora do normal: tire o aluno da água. ${PARAR_PADRAO}`,
    tentativas: "Até 2 tentativas, com 10 minutos ou mais de descanso; vale a menor.",
  }),
  "Shuttle run 9,14 m com blocos (segundos)": emTempo({
    serve: "Mede velocidade e agilidade com troca de direção: é a prova de shuttle run do edital da PRF 2021 (Anexo III).",
    material: ["2 blocos de madeira de 5 x 5 x 10 cm (cerca de 200 g cada)", "Fita para marcar 2 linhas a 9,14 m uma da outra", "Piso plano e não escorregadio, com 6 m antes da largada e 2 m depois da chegada", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Marque as linhas (mínimo de 2 cm de largura e 1 m de comprimento) a 9,14 m.", "Os 2 blocos ficam a 10 cm da parte externa da linha oposta, separados 30 cm entre si.", "Posição inicial: pé da frente próximo à linha de partida, sem tocá-la."],
    passos: ["Ao sinal, o candidato corre até a outra linha, ultrapassa-a com ao menos um pé e pega UM bloco.", "Volta à linha de partida e deposita o bloco no chão (não pode jogar), tocando o solo com um pé além da linha.", "Sem parar, repete com o segundo bloco.", "O tempo é travado quando o segundo bloco e um pé tocam o solo no local."],
    registro: "Lance o tempo em segundos com duas casas decimais.",
    cuidados: ["Jogar o bloco, pisar na linha ou largar antes do sinal anula a tentativa (edital).", "Cada bloco precisa baixar o centro de gravidade: abaixar para depositar, não soltar de pé."],
    parar: `Dor no joelho ou tornozelo, ou queda: encerre. ${PARAR_PADRAO}`,
    tentativas: "Até 2 tentativas, com 5 minutos ou mais de descanso (como no edital).",
  }),
  "Abdominal supra em 3 minutos": repsEmTempo({
    serve: "Mede a resistência abdominal pelo abdominal supra em 3 minutos, prova do concurso de admissão do Exército (EsPCEx 2026/27, IRCAM EB60-IR-15.001).",
    material: ["Colchonete ou piso firme", "Ajudante para segurar os pés, se necessário", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Posição: deitado de costas, joelhos flexionados a cerca de 90° e pés no solo, braços cruzados sobre o peito.", "Confira no edital como contar a repetição (a linha de partida e a de chegada)."],
    passos: ["Inicie o cronômetro de 3 minutos e dê a voz de largada.", "O aluno sobe o tronco até as escápulas saírem do chão e desce de novo.", "Conte em voz alta só as repetições completas e sem interrupção do movimento.", "Quando o tempo acabar, lance o total."],
    cuidados: ["Puxar o pescoço com as mãos ou descer sem tocar as escápulas no chão não conta.", "Parar o movimento pode encerrar a prova no edital."],
    parar: `Dor na lombar ou no pescoço: encerre. ${PARAR_PADRAO}`,
    segundos: 180,
  }),
  "Abdominal remador em 1 minuto": repsEmTempo({
    serve: "Mede a resistência abdominal pelo abdominal remador em 1 minuto, prova comum em concursos de corpos de bombeiros militares. Os índices mudam de estado para estado, então confira o edital.",
    material: ["Colchonete ou piso firme", "Cronômetro (o do app, nesta tela)"],
    preparo: ["Posição inicial: deitado de costas, pernas estendidas e braços estendidos atrás da cabeça.", "Confira no edital o que vale a repetição: normalmente, mãos aos tornozelos e retorno completo."],
    passos: ["Inicie o cronômetro de 1 minuto e dê a voz de largada.", "O aluno flexiona o tronco e o quadril, leva os joelhos ao peito e as mãos aos tornozelos.", "Retorna à posição inicial com as costas e os calcanhares no chão.", "Conte em voz alta só as repetições completas."],
    cuidados: ["Não tocar nos tornozelos ou não retornar à posição inicial não conta.", "Cada edital define a forma exata: treine o mesmo padrão da prova."],
    parar: `Dor na lombar: encerre. ${PARAR_PADRAO}`,
    segundos: 60,
  }),
  "Corrida de 2.000 m: tempo (segundos)": emTempo({
    serve: "Mede a resistência aeróbica em 2.000 m, prova de concursos de bombeiros e teste de campo para atletas.",
    material: ["Pista de 400 m (5 voltas) ou percurso plano medido", "Cronômetro (o do app, nesta tela)", "Ajudante para contar as voltas"],
    preparo: [LIBERACAO, "Aquecimento de 8 a 10 minutos, com 2 aceleradas.", "Combine o ritmo: forte e constante, sem largar rápido demais."],
    passos: ["Inicie o cronômetro na largada.", "O aluno corre as 5 voltas sem parar; informe o tempo parcial a cada volta.", "Pare o cronômetro ao cruzar a linha de chegada.", "Lance o tempo total em segundos (8 min 30 s = 510)."],
    registro: "Lance o tempo total, em segundos.",
    cuidados: ["Mudar de pista ou de percurso entre as datas invalida a comparação.", "Sem acompanhante correndo junto, se o edital proibir."],
    parar: `Tontura, dor no peito ou falta de ar fora do normal: encerre. ${PARAR_PADRAO}`,
    tentativas: "Uma tentativa por data.",
  }),

  // ---------- Versões adaptadas ----------
  "Flexão de joelhos": repsLivres({
    serve: "Versão adaptada da flexão para quem ainda não faz a completa (CSEP-PATH, flexão modificada). Não compare o número com o da flexão padrão.",
    material: ["Piso firme e antiderrapante", "Colchonete para os joelhos", "Opcional: um punho fechado ou almofada para marcar a profundidade"],
    preparo: ["Posição: joelhos apoiados, mãos um pouco mais abertas que os ombros, corpo alinhado dos joelhos à cabeça.", "Combine a profundidade: peito a um punho do chão."],
    passos: ["O aluno assume a posição com os cotovelos estendidos.", "Desce até a profundidade combinada e sobe estendendo os cotovelos.", "Conte em voz alta só as repetições completas.", "Encerre na primeira repetição sem técnica (quadril dobrado ou amplitude curta)."],
    cuidados: ["Quadril dobrado ou amplitude curta não contam.", "Se o aluno evoluir para a flexão padrão, comece um novo histórico: os números não se comparam."],
    parar: `Dor no punho ou no ombro: encerre. ${PARAR_PADRAO}`,
  }),
  "Flexão inclinada (mãos elevadas)": repsLivres({
    serve: "Versão adaptada da flexão com menos carga, apoiando as mãos num banco. Não compare o número com o da flexão padrão.",
    material: ["Banco firme e estável (não deslizante)", "Piso antiderrapante"],
    preparo: ["Combine a altura do banco e use sempre a mesma.", "Posição: mãos no banco na largura um pouco maior que os ombros, corpo em linha reta dos pés à cabeça."],
    passos: ["O aluno parte com os cotovelos estendidos.", "Desce até o peito quase tocar a borda do banco e sobe estendendo os cotovelos.", "Conte em voz alta só as repetições completas.", "Encerre na primeira repetição sem técnica."],
    cuidados: ["Quadril caindo, amplitude curta ou banco escorregando invalidam a repetição.", "Mudar a altura do banco entre as datas invalida a comparação."],
    parar: `Dor no punho ou no ombro: encerre. ${PARAR_PADRAO}`,
  }),
  "Remada invertida": repsLivres({
    serve: "Versão adaptada da barra fixa: o aluno puxa o peito até uma barra baixa, com menos carga. Não compare o número com o da barra fixa.",
    material: ["Barra firme na altura do quadril (rack ou smith)", "Piso antiderrapante"],
    preparo: ["Pegada por cima, na largura dos ombros; calcanhares no chão e corpo em linha reta.", "Combine a altura da barra e use sempre a mesma."],
    passos: ["O aluno parte pendurado, com os braços estendidos e o corpo alinhado.", "Puxa o peito até encostar na barra e desce estendendo por completo os braços.", "Conte em voz alta só as repetições completas.", "Encerre na primeira repetição sem técnica (quadril caindo ou amplitude curta)."],
    cuidados: ["Quadril caindo ou peito que não toca a barra não conta.", "Dobrar mais as pernas para facilitar muda o protocolo: use sempre o mesmo ângulo."],
    parar: `Dor no ombro, cotovelo ou mão: encerre. ${PARAR_PADRAO}`,
  }),
  "Prancha abdominal com joelhos apoiados (segundos)": emTempo({
    serve: "Versão adaptada da prancha para quem ainda não segura a padrão. Mede a resistência isométrica do core. Não compare o tempo com o da prancha padrão.",
    material: ["Colchonete", "Cronômetro (o do app, nesta tela)", "Espelho ou vídeo lateral, se possível"],
    preparo: ["Posição: antebraços e joelhos no chão, cotovelos sob os ombros, corpo alinhado dos joelhos à cabeça.", "Peça para contrair glúteo e abdômen antes de começar."],
    passos: ["O aluno assume a posição e você inicia o cronômetro.", "Corrija a postura no máximo 1 vez, com uma instrução curta.", "Pare o cronômetro quando o quadril cair, subir demais ou o aluno desistir.", "Lance o tempo em segundos."],
    registro: "Lance o tempo segurado, em segundos.",
    cuidados: ["Segurar com o quadril fora de linha infla o resultado.", "Quando o aluno evoluir para a prancha padrão, comece um novo histórico."],
    parar: `Dor na lombar, nos ombros ou nos joelhos: encerre. ${PARAR_PADRAO}`,
    tentativas: "Uma única tentativa por data.",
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
