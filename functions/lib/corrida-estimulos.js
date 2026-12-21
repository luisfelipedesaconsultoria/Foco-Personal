// Catálogo da corrida: os estímulos de treino (cada um com um interruptor), os modelos de periodização e as regras que ligam os dois.
// O texto científico de cada escolha (por que, com que fonte) mora no front (src/lib/corridaCatalogo.js); um teste confere que os ids são os mesmos.
// Aqui ficam só o que o motor precisa: o id, o nome, a frase do "para quê" (usada na explicação da semana, em primeira pessoa) e os substitutos.

// Estímulos que o personal liga e desliga. `nucleo`: não dá para desligar (todo plano tem). `antigo`: já fazia parte do motor antes dos interruptores.
const ESTIMULOS = [
  { id: 'leve', nome: 'Rodagem leve', nucleo: true, antigo: true, como: 'a rodagem leve', paraQue: 'construir base aeróbia sem custo de recuperação' },
  { id: 'recuperacao', nome: 'Recuperação', antigo: true, como: 'o trote de recuperação', paraQue: 'soltar as pernas depois de um treino forte' },
  { id: 'longao', nome: 'Longão', nucleo: true, antigo: true, como: 'o longão', paraQue: 'aumentar a resistência e treinar o corpo para o tempo de prova' },
  { id: 'longao_progressivo', nome: 'Longão progressivo', como: 'o longão progressivo', paraQue: 'aprender a terminar forte, com as pernas já cansadas' },
  { id: 'longao_parcelado', nome: 'Longão parcelado', como: 'o longão em dois dias', paraQue: 'acumular tempo de pé sem o impacto de uma única sessão enorme' },
  { id: 'limiar', nome: 'Tempo run (limiar)', antigo: true, como: 'o limiar', paraQue: 'sustentar um ritmo firme por mais tempo' },
  { id: 'cruise', nome: 'Limiar intervalado', como: 'o limiar intervalado', paraQue: 'acumular mais tempo no limiar, com pausas curtas que deixam o treino mais gostoso' },
  { id: 'progressivo', nome: 'Corrida progressiva', como: 'a corrida progressiva', paraQue: 'ensinar o corpo a acelerar aos poucos e a controlar o início' },
  { id: 'moderado', nome: 'Ritmo moderado', antigo: true, como: 'o ritmo moderado', paraQue: 'construir resistência com um custo menor que o limiar' },
  { id: 'intervalado', nome: 'Intervalado (VO2máx)', antigo: true, como: 'o intervalado', paraQue: 'elevar o seu consumo máximo de oxigênio' },
  { id: 'piramide', nome: 'Intervalado em pirâmide', como: 'a pirâmide', paraQue: 'treinar o ritmo forte em tempos diferentes, sem a monotonia dos tiros iguais' },
  { id: 'tiros', nome: 'Tiros curtos', antigo: true, como: 'os tiros curtos', paraQue: 'melhorar a economia de corrida e a velocidade' },
  { id: 'fartlek', nome: 'Fartlek', antigo: true, como: 'o fartlek', paraQue: 'brincar com o ritmo e variar a intensidade sem cronometrar demais' },
  { id: 'subidas', nome: 'Subidas curtas', antigo: true, como: 'as subidas curtas', paraQue: 'ganhar força de corrida com pouco impacto' },
  { id: 'ladeira', nome: 'Ladeira (repetições longas)', como: 'a ladeira', paraQue: 'unir força e resistência em subidas de 2 minutos' },
  { id: 'ritmo', nome: 'Ritmo de prova', antigo: true, como: 'o ritmo de prova', paraQue: 'aprender o ritmo exato que vamos usar na prova' },
  { id: 'strides', nome: 'Educativos e estímulos', antigo: true, como: 'os estímulos curtos no fim da rodagem', paraQue: 'soltar a passada e manter a técnica' },
];
const IDS = ESTIMULOS.map((e) => e.id);
const ANTIGOS = ESTIMULOS.filter((e) => e.antigo).map((e) => e.id);
const NUCLEO = ESTIMULOS.filter((e) => e.nucleo).map((e) => e.id);
const POR_ID = Object.fromEntries(ESTIMULOS.map((e) => [e.id, e]));

// Quando um estímulo está desligado, o motor usa o primeiro substituto ligado (nesta ordem). Sem nenhum ligado, o treino vira rodagem leve.
const ALTERNATIVAS = {
  limiar: ['limiar', 'cruise', 'progressivo', 'moderado', 'fartlek'],
  cruise: ['cruise', 'limiar', 'progressivo', 'moderado'],
  progressivo: ['progressivo', 'limiar', 'moderado', 'cruise'],
  moderado: ['moderado', 'progressivo', 'limiar'],
  intervalado: ['intervalado', 'piramide', 'ladeira', 'fartlek'],
  piramide: ['piramide', 'intervalado', 'fartlek'],
  tiros: ['tiros', 'subidas', 'ladeira'],
  subidas: ['subidas', 'tiros', 'ladeira', 'fartlek'],
  ladeira: ['ladeira', 'subidas', 'intervalado', 'fartlek'],
  fartlek: ['fartlek', 'progressivo', 'moderado'],
  ritmo: ['ritmo', 'limiar', 'moderado', 'progressivo'],
};
// Quando há variedade ligada, o mesmo treino de qualidade se alterna entre estes (semana a semana), para o plano não ficar repetitivo.
const VARIACAO = { limiar: ['limiar', 'cruise', 'progressivo'], intervalado: ['intervalado', 'piramide'], subidas: ['subidas', 'ladeira'] };

// Os estímulos que valem para um plano. `escolhidos` (id -> verdadeiro/falso) vem do personal; sem ele, vale só o que o motor já usava
// (os planos antigos e os testes não mudam). Os de núcleo nunca saem. Padrão de quem escolhe: tudo ligado, o longão parcelado só nas provas longas.
function estimulosAtivos(escolhidos, prova) {
  if (!escolhidos || typeof escolhidos !== 'object') return { ativos: new Set(ANTIGOS), variedade: false };
  const ativos = new Set(NUCLEO);
  for (const id of IDS) {
    const padrao = id === 'longao_parcelado' ? ['55k', 'ultra'].includes(prova) : true;
    if (escolhidos[id] === undefined ? padrao : !!escolhidos[id]) ativos.add(id);
  }
  return { ativos, variedade: true };
}

// Confere o que veio do personal. Devolve { valor } (só ids conhecidos, valores verdadeiro/falso) ou { erro }.
function lerEstimulos(bruto) {
  if (bruto === undefined || bruto === null) return { valor: undefined };
  if (typeof bruto !== 'object' || Array.isArray(bruto)) return { erro: 'Os estímulos vêm como uma lista de ligado ou desligado.' };
  const valor = {};
  for (const [id, v] of Object.entries(bruto)) {
    if (!IDS.includes(id)) return { erro: `Estímulo desconhecido: ${String(id).slice(0, 30)}.` };
    if (typeof v !== 'boolean') return { erro: 'Cada estímulo é ligado ou desligado.' };
    valor[id] = v;
  }
  return { valor };
}

// O treino de qualidade pedido pela fase (`q`), já trocado pelo que está ligado (e variado). Devolve o id do treino ou null (vira rodagem leve).
function resolverQualidade(q, { ativos, variedade }, indice = 0) {
  const var_ = variedade ? VARIACAO[q] : null;
  if (var_) {
    const lista = var_.filter((x) => ativos.has(x));
    if (lista.length) return lista[indice % lista.length];
  }
  const lista = ALTERNATIVAS[q] || [q];
  return lista.find((x) => ativos.has(x)) || null;
}

// ---------- modelos de periodização ----------
// Cada modelo reparte as semanas de construção em três fases (os ids de fase são os mesmos do motor: base, desenvolvimento, especifico);
// o que muda é a ordem, o tamanho de cada uma e o nome que o aluno vê. O polimento e a prova vêm depois, em todos.
const MODELOS = {
  classica: { nome: 'Clássica (linear)', rotulos: { base: 'Base', desenvolvimento: 'Desenvolvimento', especifico: 'Específico' }, notas: {
    base: 'Construir volume com treinos leves e pouca qualidade. O corpo se adapta antes de a intensidade subir.',
    desenvolvimento: 'Entra a qualidade: limiar e intervalados melhoram a velocidade que você sustenta.',
    especifico: 'Treinos parecidos com a prova: ritmo de prova e longões mais longos, no volume mais alto do plano.' } },
  lydiard: { nome: 'Lydiard (base longa, subidas, anaeróbio)', rotulos: { base: 'Base aeróbia', desenvolvimento: 'Subidas', especifico: 'Anaeróbio e afinação' }, notas: {
    base: 'Muito volume em ritmo confortável, sem qualidade: é o alicerce de tudo o que vem depois.',
    desenvolvimento: 'As subidas dão força de corrida antes de qualquer tiro de velocidade.',
    especifico: 'Agora a velocidade: intervalados e ritmo de prova sobre a base que construímos.' } },
  blocos: { nome: 'Em blocos (acumulação, transmutação, realização)', rotulos: { base: 'Acumulação', desenvolvimento: 'Transmutação', especifico: 'Realização' }, notas: {
    base: 'Bloco de acumulação: volume e técnica, com um único estímulo leve por semana.',
    desenvolvimento: 'Bloco de transmutação: o volume vira qualidade, com dois treinos fortes por semana quando a rotina deixa.',
    especifico: 'Bloco de realização: tudo o que foi acumulado vira ritmo de prova.' } },
  reversa: { nome: 'Reversa (intensidade primeiro, volume depois)', rotulos: { base: 'Volume', desenvolvimento: 'Intensidade', especifico: 'Específico' }, notas: {
    base: 'Agora o volume sobe, já com a velocidade que ganhamos no começo.',
    desenvolvimento: 'Começamos pela intensidade, com pouco volume: boa para quem já tem base e tem pouco tempo.',
    especifico: 'Treinos parecidos com a prova, no volume mais alto do plano.' } },
  ondulatoria: { nome: 'Ondulatória (semanas que alternam volume e intensidade)', rotulos: { base: 'Semana de volume', desenvolvimento: 'Semana de intensidade', especifico: 'Específico' }, notas: {
    base: 'Semana de volume: mais quilômetros leves e pouca qualidade.',
    desenvolvimento: 'Semana de intensidade: um pouco menos de quilômetros e um treino forte a mais.',
    especifico: 'Treinos parecidos com a prova, no volume mais alto do plano.' } },
};
const MODELOS_IDS = Object.keys(MODELOS);

// A fase de cada semana de construção (B semanas), segundo o modelo.
function fasesDasSemanas(B, modelo = 'classica') {
  const rep = (id, n) => Array.from({ length: Math.max(0, n) }, () => id);
  const classico = (pb, pd) => {
    const base = Math.max(2, Math.round(B * pb));
    const des = Math.round(B * pd);
    return [...rep('base', base), ...rep('desenvolvimento', des), ...rep('especifico', B - base - des)];
  };
  switch (modelo) {
    case 'lydiard': return classico(0.45, 0.25);
    case 'reversa': {
      const des = Math.max(2, Math.round(B * 0.3));
      const base = Math.round(B * 0.4);
      return [...rep('desenvolvimento', des), ...rep('base', base), ...rep('especifico', B - des - base)];
    }
    case 'ondulatoria': {
      const esp = Math.max(2, Math.round(B * 0.3));
      const ondas = [];
      for (let i = 0; i < B - esp; i += 1) ondas.push(i % 2 === 0 ? 'base' : 'desenvolvimento');
      return [...ondas, ...rep('especifico', esp)];
    }
    case 'blocos': {
      const real = Math.max(2, Math.round(B * 0.2));
      const fases = [];
      while (fases.length < B - real) {
        for (const [id, n] of [['base', 3], ['desenvolvimento', 2]]) for (let i = 0; i < n && fases.length < B - real; i += 1) fases.push(id);
      }
      return [...fases, ...rep('especifico', B - fases.length)];
    }
    default: return classico(0.35, 0.35);
  }
}

// Treinos fortes que o modelo pede por fase (antes de trocar pelo que está ligado). Devolve null quando o modelo não muda a regra clássica.
// `i`: posição da semana dentro da fase (0, 1, 2...). `nSess`: dias de corrida da semana.
function qualidadesDoModelo(modelo, fase, { nivel, nSess, i, longa }) {
  const intermediarioOuMais = nivel !== 'iniciante';
  if (modelo === 'lydiard') {
    if (fase === 'base') return [];
    if (fase === 'desenvolvimento') return nivel === 'avancado' && nSess >= 5 ? ['subidas', 'tiros'] : ['subidas'];
    return null;
  }
  if (modelo === 'blocos') {
    if (fase === 'base') return intermediarioOuMais ? ['fartlek'] : [];
    if (fase === 'desenvolvimento') return intermediarioOuMais && nSess >= 5 ? ['limiar', longa ? 'subidas' : 'intervalado'] : [i % 2 === 0 ? 'limiar' : 'intervalado'];
    return null;
  }
  if (modelo === 'reversa') {
    if (fase === 'desenvolvimento') return intermediarioOuMais && nSess >= 4 ? ['intervalado', 'limiar'] : [i % 2 === 0 ? 'fartlek' : 'limiar'];
    if (fase === 'base') return intermediarioOuMais ? ['fartlek'] : [];
    return null;
  }
  if (modelo === 'ondulatoria') {
    if (fase === 'base') return intermediarioOuMais ? ['fartlek'] : [];
    if (fase === 'desenvolvimento') return intermediarioOuMais && nSess >= 4 ? ['limiar', 'intervalado'] : ['limiar'];
    return null;
  }
  return null;
}

module.exports = { ESTIMULOS, IDS, ANTIGOS, NUCLEO, POR_ID, ALTERNATIVAS, VARIACAO, MODELOS, MODELOS_IDS, estimulosAtivos, lerEstimulos, resolverQualidade, fasesDasSemanas, qualidadesDoModelo };
