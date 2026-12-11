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
  tiro: {
    nome: "Tiros (sprints)",
    resumo: "Corridas curtas em velocidade máxima com descanso completo.",
    como: ["Aqueça bem antes de começar.", "Corra a distância indicada no máximo de velocidade, com boa técnica.", "Descanse até ficar quase recuperado antes do próximo tiro."],
    quando: "Treino de velocidade e aceleração para futebol e corrida.",
    descanso: 90,
  },
};

export const CHAVES_METODO = Object.keys(METODOS);
export const metodoDe = (chave) => (chave && METODOS[chave]) || null;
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
export const nomeLimpo = (nome) => String(nome || "").replace(/\s*\((minutos|segundos|metros)\)\s*$/i, "");

// ---- Blocos: exercícios feitos em sequência (bi-set, super-set, tri-set, circuito...) ----
// Exercícios seguidos com o mesmo método de bloco formam um bloco: bi-set e super-set de 2 em 2, tri-set de 3 em 3,
// circuito, EMOM, AMRAP e tabata com todos os seguidos. Um exercício sozinho com esse método vira exercício comum.
// O aluno vê o bloco inteiro de uma vez e faz uma rodada de cada vez (rodadas = séries).
export const METODOS_BLOCO = { biset: 2, superset: 2, triset: 3, circuito: Infinity, emom: Infinity, amrap: Infinity, tabata: Infinity };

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
