// Periodização: como o treino evolui semana a semana (séries, repetições, esforço e cargas).
//
//   Treino    = o que fazer (A, B, C...). Vale em qualquer dia; a fila só sugere o próximo.
//   Periodização = a regra de evolução, guardada em programa.periodizacao do treino atribuído (sem tabela nova).
//   Calendário = só sugere. A semana do ciclo avança por sessões feitas (ou por 7 dias com atividade), nunca pelo
//                calendário puro: quem faltou continua de onde parou e quem volta de uma pausa recomeça mais leve.
//
// A semana de um ciclo é um conjunto de ajustes sobre o treino-base:
//   { n, nome, tipo: 'base'|'progressao'|'pico'|'leve', series: -3..+4 (diferença sobre as séries do treino),
//     reps: [min, max], repsAcc: [min, max] (acessórios), rir: 0..5 (repetições na reserva), nota, dias?: [...] }
// `dias` (opcional) varia o ajuste por treino do programa (ondulatória diária: pesado, médio, leve).

const { ESPORTIVAS, nomeDa } = require('./modalidades');
const { lerLiberacao, aplicarLiberacao, ROTULO_MOTIVO } = require('./liberacao');

// Modalidades que aceitam treinos uma da outra quando falta treino da própria.
const PARENTES = { musculacao: ['funcional'], funcional: ['musculacao', 'calistenia'], calistenia: ['funcional'], ambos: ['musculacao', 'corrida'], jovens: ['funcional', 'calistenia'], idosos: ['funcional', 'musculacao'], performance: ['musculacao', 'funcional'], taf: ['calistenia', 'corrida'] };

// Modelos feitos para um público: só aparecem como alternativa quando a modalidade escolhida é a desse público.
const PUBLICO_DO_MODELO = { jovens_desenvolvimento: 'jovens', idosos_forca_potencia: 'idosos', performance_macrociclo: 'performance', performance_potencia: 'performance', taf_preparacao: 'taf' };

const MAX_SEMANAS = 16;
const MIN_SEMANAS = 3;
const DIA_MS = 24 * 60 * 60 * 1000;
const TIPOS = ['base', 'progressao', 'pico', 'leve'];
const AJUSTES = ['automatico', 'aprovar'];

const ROTULO_TIPO = { base: 'Adaptação', progressao: 'Progressão', pico: 'Pico', leve: 'Semana leve' };

const limitar = (n, min, max) => Math.min(max, Math.max(min, n));
const arred5 = (n) => Math.round(n * 2) / 2; // de 0,5 em 0,5 kg
const inteiro = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);
// Texto livre do personal: mantém as quebras de linha, tira o excesso de espaços e limita o tamanho.
const textoLivre = (v, max) => {
  const t = String(v == null ? '' : v).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
  return t || null;
};

// Exercícios medidos em tempo ou distância não entram na prescrição de repetições.
const { emTempoOuDistancia } = require('./unidades');
const { semMetodosIntensos } = require('./metodos-auto');

// ---------- semanas de cada modelo ----------

const S = (nome, tipo, campos = {}) => ({ nome, tipo, series: 0, reps: null, repsAcc: null, rir: null, ...campos });

// RIR cai do início ao fim do ciclo (mais perto da falha só quando o corpo já se adaptou).
const rirNaSemana = (i, total, de, ate) => (total <= 1 ? de : Math.round(de + ((ate - de) * i) / (total - 1)));

function semanasProgressaoSimples(total) {
  const out = [];
  for (let i = 0; i < total; i++) {
    if (i < 2) out.push(S('Aprender os movimentos', 'base', { reps: [10, 15], repsAcc: [12, 15], rir: 4, nota: 'Foque na técnica. Carga leve, sem chegar perto da falha.' }));
    else if (i === total - 1 && total >= 6) out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 12], repsAcc: [10, 15], rir: 4, nota: 'Menos séries para o corpo assimilar o ciclo.' }));
    else out.push(S('Subir carga aos poucos', 'progressao', { reps: [8, 12], repsAcc: [10, 15], rir: i < 4 ? 3 : 2, nota: 'Quando fizer o topo das repetições em todas as séries, suba a carga.' }));
  }
  return out;
}

function semanasVolume(total) {
  const trabalho = Math.max(2, total - 1);
  const subidas = [0, 0, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
  const out = [];
  for (let i = 0; i < trabalho; i++) {
    out.push(S(i === 0 ? 'Ponto de partida' : i === trabalho - 1 ? 'Volume máximo' : 'Mais volume', i === trabalho - 1 ? 'pico' : i === 0 ? 'base' : 'progressao', {
      series: subidas[i],
      reps: [8, 12],
      repsAcc: [10, 15],
      rir: rirNaSemana(i, trabalho, 3, 1),
      nota: i === trabalho - 1 ? 'Semana mais exigente do ciclo. Capriche no sono e na alimentação.' : null,
    }));
  }
  out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 12], repsAcc: [10, 15], rir: 4, nota: 'Recupera e prepara o próximo ciclo.' }));
  return out;
}

function semanasOndulatoria(total) {
  const dias = (rir, leveSeries = 0) => [
    { reps: [4, 6], repsAcc: [6, 8], rir, series: leveSeries },
    { reps: [8, 10], repsAcc: [10, 12], rir, series: leveSeries },
    { reps: [12, 15], repsAcc: [12, 15], rir, series: leveSeries },
  ];
  const out = [];
  for (let i = 0; i < total; i++) {
    const leve = (i + 1) % 4 === 0 || i === total - 1;
    if (leve) out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 10], repsAcc: [10, 12], rir: 4, dias: dias(4, -1), nota: 'Mesma estrutura, menos séries e longe da falha.' }));
    else {
      const rir = i % 4 === 0 ? 3 : i % 4 === 1 ? 2 : 1;
      out.push(S(i % 4 === 2 ? 'Mais perto do limite' : 'Pesado, médio e leve', i % 4 === 2 ? 'pico' : 'progressao', { reps: [8, 10], repsAcc: [10, 12], rir, dias: dias(rir), nota: 'Cada treino da semana tem uma intensidade: pesado, médio e leve.' }));
    }
  }
  return out;
}

function semanasLinear(total) {
  const blocos = [
    { nome: 'Base com mais repetições', reps: [12, 15], repsAcc: [12, 15], tipo: 'base' },
    { nome: 'Hipertrofia', reps: [8, 12], repsAcc: [10, 12], tipo: 'progressao' },
    { nome: 'Força', reps: [4, 6], repsAcc: [6, 8], tipo: 'pico' },
  ];
  const tam = Math.max(1, Math.floor(total / 3));
  const out = [];
  for (let i = 0; i < total; i++) {
    const b = blocos[Math.min(2, Math.floor(i / tam))];
    const dentro = i - Math.min(2, Math.floor(i / tam)) * tam;
    out.push(S(b.nome, b.tipo, { reps: b.reps, repsAcc: b.repsAcc, rir: limitar(3 - dentro, 1, 3), nota: dentro === 0 ? 'Começo de uma nova fase: menos repetições e mais carga.' : null }));
  }
  return out;
}

function semanasForcaOndas(total) {
  const onda = [
    S('Onda: base', 'progressao', { reps: [5, 6], repsAcc: [8, 10], rir: 3, nota: 'Carga firme, longe da falha.' }),
    S('Onda: mais pesado', 'progressao', { reps: [3, 5], repsAcc: [8, 10], rir: 2 }),
    S('Onda: pico', 'pico', { reps: [1, 3], repsAcc: [6, 8], rir: 1, nota: 'Semana mais pesada. Só com técnica perfeita.' }),
    S('Semana leve', 'leve', { series: -1, reps: [5, 6], repsAcc: [8, 10], rir: 4, nota: 'Descarrega e prepara a próxima onda.' }),
  ];
  return Array.from({ length: total }, (_, i) => ({ ...onda[i % 4] }));
}

function semanasRetorno(total) {
  const base = [
    S('Reintrodução', 'leve', { series: -1, reps: [12, 15], repsAcc: [12, 15], rir: 4, nota: 'Volta com calma: o corpo perde um pouco de adaptação em pausas longas.' }),
    S('Reintrodução 2', 'base', { series: -1, reps: [10, 15], repsAcc: [12, 15], rir: 3 }),
    S('Quase de volta', 'progressao', { reps: [8, 12], repsAcc: [10, 15], rir: 3 }),
    S('De volta ao ritmo', 'progressao', { reps: [8, 12], repsAcc: [10, 15], rir: 2 }),
  ];
  return Array.from({ length: total }, (_, i) => ({ ...base[Math.min(i, base.length - 1)] }));
}

function semanasCondicionamento(total) {
  const out = [];
  for (let i = 0; i < total; i++) {
    if (i === 5 && total >= 7) out.push(S('Semana leve', 'leve', { series: -1, reps: [12, 15], repsAcc: [12, 15], rir: 4, nota: 'Mesmo circuito, ritmo mais leve.' }));
    else if (i < 2) out.push(S('Pegar o ritmo', 'base', { reps: [15, 20], repsAcc: [15, 20], rir: 3, nota: 'Descanso curto entre os exercícios (20 a 40 segundos).' }));
    else out.push(S(i >= total - 2 ? 'Mais intenso' : 'Progressão do circuito', i >= total - 2 ? 'pico' : 'progressao', { series: i >= 4 ? 1 : 0, reps: [12, 18], repsAcc: [12, 18], rir: i >= total - 2 ? 1 : 2 }));
  }
  return out;
}

function semanasSaude(total) {
  const out = [];
  for (let i = 0; i < total; i++) {
    const leve = (i + 1) % 4 === 0;
    if (leve) out.push(S('Semana tranquila', 'leve', { series: -1, reps: [10, 15], repsAcc: [10, 15], rir: 4, nota: 'Um respiro a cada quatro semanas.' }));
    else out.push(S(i < 4 ? 'Construir o hábito' : 'Ganhar força com segurança', i < 4 ? 'base' : 'progressao', { reps: [10, 15], repsAcc: [10, 15], rir: i < 4 ? 4 : 3, nota: i === 0 ? 'Duas a três vezes por semana já fazem diferença.' : null }));
  }
  return out;
}

// Três fases de trás para frente: começa pesado e vai para mais repetições (força, hipertrofia, resistência).
function semanasLinearReversa(total) {
  const blocos = [
    { nome: 'Força: poucas repetições', reps: [4, 6], repsAcc: [6, 8], tipo: 'progressao', rir: 2 },
    { nome: 'Hipertrofia', reps: [8, 12], repsAcc: [10, 12], tipo: 'progressao', rir: 2 },
    { nome: 'Resistência muscular', reps: [15, 20], repsAcc: [15, 20], tipo: 'base', rir: 2 },
  ];
  const tam = Math.max(1, Math.floor(total / 3));
  const out = [];
  for (let i = 0; i < total; i++) {
    const f = Math.min(2, Math.floor(i / tam));
    const dentro = i - f * tam;
    const b = blocos[f];
    out.push(S(b.nome, b.tipo, { reps: b.reps, repsAcc: b.repsAcc, rir: limitar(b.rir + (dentro === 0 ? 1 : 0), 1, 4), nota: dentro === 0 ? 'Começo de uma nova fase: as repetições mudam e a carga se ajusta.' : null }));
  }
  return out;
}

// Cada semana tem uma intensidade: pesada, média e leve, em ciclos de três.
function semanasOndulatoriaSemanal(total) {
  const out = [];
  for (let i = 0; i < total; i++) {
    const ultima = i === total - 1 && total >= 6;
    const f = i % 3;
    if (ultima) out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 10], repsAcc: [10, 12], rir: 4, nota: 'Recupera antes de começar outro ciclo.' }));
    else if (f === 0) out.push(S('Semana pesada', 'pico', { reps: [4, 6], repsAcc: [6, 8], rir: 2, nota: 'Menos repetições e mais carga. Descanse bem entre as séries.' }));
    else if (f === 1) out.push(S('Semana média', 'progressao', { reps: [8, 10], repsAcc: [10, 12], rir: 2 }));
    else out.push(S('Semana de repetições', 'base', { reps: [12, 15], repsAcc: [12, 15], rir: 3, nota: 'Carga mais leve e mais repetições. Foque no controle do movimento.' }));
  }
  return out;
}

// Acumulação (volume), transformação (intensidade) e realização (pico), com uma semana leve no fim.
function semanasBlocos(total) {
  const trabalho = Math.max(3, total - 1);
  const acum = Math.max(1, Math.round(trabalho * 0.4));
  const trans = Math.max(1, Math.round(trabalho * 0.35));
  const out = [];
  for (let i = 0; i < trabalho; i++) {
    if (i < acum) {
      out.push(S(i === 0 ? 'Acumulação: construir volume' : 'Acumulação: mais volume', 'base', { series: i === 0 ? 0 : 1, reps: [10, 15], repsAcc: [12, 15], rir: 3, nota: i === 0 ? 'Fase de volume: mais séries e carga moderada.' : null }));
    } else if (i < acum + trans) {
      const k = i - acum;
      out.push(S(k === 0 ? 'Transformação: mais carga' : 'Transformação: mais perto do limite', 'progressao', { series: 0, reps: [6, 8], repsAcc: [8, 10], rir: k === 0 ? 3 : 2, nota: k === 0 ? 'Fase de intensidade: menos repetições e carga maior.' : null }));
    } else {
      const k = i - acum - trans;
      out.push(S(k === 0 ? 'Realização: carga alta' : 'Realização: pico', 'pico', { series: -1, reps: [3, 5], repsAcc: [6, 8], rir: k === 0 ? 2 : 1, nota: k === 0 ? 'Fase de pico: poucas repetições, técnica firme e bom descanso.' : 'Semana mais pesada do ciclo. Só com técnica perfeita.' }));
    }
  }
  out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 12], repsAcc: [10, 15], rir: 4, nota: 'Recupera e prepara o próximo ciclo.' }));
  return out;
}

// Metade do ciclo em volume e metade em intensidade, com semana leve no fim.
function semanasAcumulacaoIntensificacao(total) {
  const trabalho = Math.max(2, total - 1);
  const meio = Math.ceil(trabalho / 2);
  const out = [];
  for (let i = 0; i < trabalho; i++) {
    if (i < meio) out.push(S(i === 0 ? 'Acumulação: volume' : 'Acumulação: mais séries', 'base', { series: Math.min(2, i), reps: [10, 12], repsAcc: [12, 15], rir: 3, nota: i === 0 ? 'Primeira metade: mais séries e carga moderada.' : null }));
    else {
      const k = i - meio;
      out.push(S(k === 0 ? 'Intensificação: mais carga' : 'Intensificação: perto do limite', k === trabalho - meio - 1 ? 'pico' : 'progressao', { series: 0, reps: [5, 8], repsAcc: [8, 10], rir: k === 0 ? 3 : 1, nota: k === 0 ? 'Segunda metade: menos repetições e carga maior.' : null }));
    }
  }
  out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 12], repsAcc: [10, 15], rir: 4, nota: 'Recupera antes do próximo ciclo.' }));
  return out;
}

// Repetições fixas; o que muda é o esforço que o aluno deixa de reserva, semana a semana.
function semanasAutorregulada(total) {
  const rirs = [3, 3, 2, 2, 1];
  const out = [];
  for (let i = 0; i < total; i++) {
    const leve = (i + 1) % 5 === 0 || i === total - 1;
    if (leve) out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 12], repsAcc: [10, 15], rir: 4, nota: 'Mesmo treino, mais folga. Recupera para o ciclo seguinte.' }));
    else out.push(S(`Esforço: ${rirs[i % 5]} na reserva`, i % 5 >= 3 ? 'pico' : 'progressao', { reps: [8, 12], repsAcc: [10, 15], rir: rirs[i % 5], nota: i === 0 ? 'Use a carga que deixe essa quantidade de repetições na reserva. Se estiver mais fácil ou mais difícil, ajuste na hora.' : null }));
  }
  return out;
}

// Poucas séries, esforço alto, e a progressão vem da carga. Para quem tem pouco tempo.
function semanasDoseMinima(total) {
  const out = [];
  for (let i = 0; i < total; i++) {
    if ((i + 1) % 6 === 0 || (i === total - 1 && total >= 6)) out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 12], repsAcc: [10, 12], rir: 4, nota: 'Mesmos exercícios, menos esforço.' }));
    else out.push(S(i < 2 ? 'Pegar o jeito' : 'Poucas séries, bem feitas', i < 2 ? 'base' : 'progressao', { series: -1, reps: [8, 12], repsAcc: [10, 12], rir: i < 2 ? 3 : 1, nota: i === 0 ? 'Poucas séries por exercício: cada uma vale. Foque em chegar perto do limite com técnica boa.' : null }));
  }
  return out;
}

// Geral, específica e competitiva: da base ao pico e à manutenção.
function semanasPreparacaoEsportiva(total) {
  const trabalho = Math.max(3, total - 1);
  const geral = Math.max(1, Math.round(trabalho * 0.4));
  const comp = Math.max(1, Math.round(trabalho * 0.2));
  const out = [];
  for (let i = 0; i < trabalho; i++) {
    if (i < geral) out.push(S(i === 0 ? 'Preparação geral' : 'Geral: mais volume', 'base', { series: i === 0 ? 0 : 1, reps: [10, 15], repsAcc: [12, 15], rir: 3, nota: i === 0 ? 'Base: força geral e resistência para suportar a fase seguinte.' : null }));
    else if (i < trabalho - comp) {
      const k = i - geral;
      out.push(S(k === 0 ? 'Preparação específica' : 'Específica: força e potência', k === trabalho - comp - geral - 1 ? 'pico' : 'progressao', { reps: [4, 6], repsAcc: [6, 8], rir: k === 0 ? 3 : 2, nota: k === 0 ? 'Cargas altas e movimentos explosivos, perto do que o esporte pede.' : null }));
    } else out.push(S('Fase competitiva: manter', 'leve', { series: -1, reps: [3, 5], repsAcc: [6, 8], rir: 3, nota: 'Menos volume, mantendo a força. O descanso é parte do plano.' }));
  }
  out.push(S('Semana leve', 'leve', { series: -1, reps: [8, 12], repsAcc: [10, 12], rir: 4, nota: 'Recupera antes do próximo ciclo.' }));
  return out;
}

// Esforço máximo, esforço dinâmico e repetições: três treinos por semana, cada um com sua função.
function semanasConjugada(total) {
  const dias = (rir, series = 0) => [
    { reps: [1, 3], repsAcc: [6, 8], rir, series },
    { reps: [3, 5], repsAcc: [8, 10], rir: Math.min(5, rir + 2), series: series + 1 },
    { reps: [8, 12], repsAcc: [10, 15], rir: Math.min(5, rir + 1), series },
  ];
  const out = [];
  for (let i = 0; i < total; i++) {
    const leve = (i + 1) % 4 === 0 || i === total - 1;
    if (leve) out.push(S('Semana leve', 'leve', { series: -1, reps: [3, 5], repsAcc: [8, 10], rir: 4, dias: dias(4, -1), nota: 'Mesma estrutura, bem longe do limite.' }));
    else out.push(S(i % 4 === 2 ? 'Mais perto do máximo' : 'Máximo, dinâmico e repetições', i % 4 === 2 ? 'pico' : 'progressao', { reps: [3, 5], repsAcc: [8, 10], rir: i % 4 === 0 ? 2 : 1, dias: dias(i % 4 === 0 ? 2 : 1), nota: 'Treino 1: carga máxima. Treino 2: velocidade com carga média. Treino 3: repetições.' }));
  }
  return out;
}

// ---------- públicos e provas: crianças e jovens, idosos, atletas e concursos (TAF) ----------

// Semana em que cai cada fase: `limites` são frações acumuladas do total de semanas de trabalho (a soma nunca passa do total).
const faseDa = (i, trabalho, limites) => {
  const k = limites.findIndex((f) => i < Math.round(trabalho * f));
  return k === -1 ? limites.length : k;
};

// Crianças e jovens: técnica primeiro, esforço sempre com repetições na reserva (nunca até a falha) e semana leve a cada quatro.
function semanasJovens(total) {
  const out = [];
  for (let i = 0; i < total; i++) {
    if ((i + 1) % 4 === 0) out.push(S('Semana leve', 'leve', { series: -1, reps: [10, 15], repsAcc: [10, 15], rir: 4, nota: 'Mais brincadeira e menos carga. Descansar também faz o corpo crescer.' }));
    else if (i < 2) out.push(S('Aprender a técnica', 'base', { series: -1, reps: [10, 15], repsAcc: [10, 15], rir: 4, nota: i === 0 ? 'Técnica primeiro: carga leve, um adulto qualificado por perto e o movimento bem feito.' : null }));
    else out.push(S(i < 5 ? 'Construir a base' : 'Mais desafio', 'progressao', { reps: [8, 12], repsAcc: [10, 15], rir: i < 5 ? 3 : 2, nota: i === 2 ? 'Quando as séries ficarem fáceis com boa técnica, aumente um pouco a carga.' : null }));
  }
  return out;
}

// Idosos: adaptação e equilíbrio, força com segurança e depois força com velocidade (potência), com uma semana tranquila a cada quatro.
function semanasIdosos(total) {
  const out = [];
  for (let i = 0; i < total; i++) {
    if ((i + 1) % 4 === 0) out.push(S('Semana tranquila', 'leve', { series: -1, reps: [10, 15], repsAcc: [10, 15], rir: 4, nota: 'Mesmos exercícios, esforço menor. A recuperação é parte do ganho.' }));
    else if (i < 2) out.push(S('Adaptação e equilíbrio', 'base', { series: -1, reps: [12, 15], repsAcc: [12, 15], rir: 4, nota: i === 0 ? 'Sem pressa: levantar da cadeira, equilíbrio e movimentos do dia a dia, sempre com apoio por perto.' : null }));
    else if (i < 5) out.push(S('Força com segurança', 'progressao', { reps: [8, 12], repsAcc: [10, 15], rir: 3 }));
    else out.push(S('Força e potência', 'progressao', { reps: [6, 10], repsAcc: [8, 12], rir: 3, nota: i === 5 ? 'Suba rápido e desça devagar (uns 3 segundos), com carga moderada: potência protege contra quedas.' : null }));
  }
  return out;
}

// Atleta, macrociclo: geral, específica (força máxima), pré-competitiva (potência), competitiva (manter) e transição ativa no fim.
function semanasPerformanceMacro(total) {
  const trabalho = total - 1;
  const out = [];
  for (let i = 0; i < trabalho; i++) {
    const fase = faseDa(i, trabalho, [0.3, 0.6, 0.8]);
    const k = i - [0, Math.round(trabalho * 0.3), Math.round(trabalho * 0.6), Math.round(trabalho * 0.8)][fase];
    if (fase === 0) out.push(S(k === 0 ? 'Geral: base e volume' : 'Geral: mais volume', 'base', { series: k === 0 ? 0 : 1, reps: [8, 12], repsAcc: [10, 15], rir: 3, nota: k === 0 ? 'Fase geral: massa e resistência de força para suportar as cargas das fases seguintes.' : null }));
    else if (fase === 1) out.push(S(k === 0 ? 'Específica: força máxima' : 'Específica: cargas altas', 'progressao', { reps: [3, 6], repsAcc: [6, 8], rir: k === 0 ? 3 : 2, nota: k === 0 ? 'Cargas altas nos movimentos principais. Qualidade antes de quantidade.' : null }));
    else if (fase === 2) out.push(S(k === 0 ? 'Pré-competitiva: potência' : 'Pré-competitiva: velocidade', 'pico', { series: -1, reps: [3, 5], repsAcc: [5, 8], rir: 3, nota: k === 0 ? 'Menos séries e mais intenção: mover a carga o mais rápido possível, perto do gesto do esporte.' : null }));
    else out.push(S('Competitiva: manter', 'leve', { series: -1, reps: [3, 5], repsAcc: [6, 8], rir: 3, nota: k === 0 ? 'Poucas séries para manter a força e chegar descansado. Ajuste ao calendário de jogos ou provas.' : null }));
  }
  out.push(S('Transição ativa', 'leve', { series: -1, reps: [10, 15], repsAcc: [10, 15], rir: 5, nota: 'Movimento leve e variado antes do próximo macrociclo.' }));
  return out;
}

// Atleta, força para potência: força-base, conversão em potência e realização, com a última semana leve.
function semanasPerformancePotencia(total) {
  const trabalho = total - 1;
  const out = [];
  for (let i = 0; i < trabalho; i++) {
    const fase = faseDa(i, trabalho, [0.4, 0.8]);
    const k = i - [0, Math.round(trabalho * 0.4), Math.round(trabalho * 0.8)][fase];
    if (fase === 0) out.push(S(k === 0 ? 'Força-base' : 'Força-base: subindo carga', 'progressao', { reps: [4, 6], repsAcc: [6, 8], rir: k === 0 ? 3 : 2, nota: k === 0 ? 'Agachar, puxar e empurrar pesado. A força máxima sustenta a potência.' : null }));
    else if (fase === 1) out.push(S(k === 0 ? 'Conversão em potência' : 'Potência: mais velocidade', 'progressao', { series: -1, reps: [3, 5], repsAcc: [5, 8], rir: 3, nota: k === 0 ? 'Carga moderada, movimento explosivo. Use saltos e arremessos nos exercícios de apoio.' : null }));
    else out.push(S(k === 0 ? 'Realização' : 'Realização: pico', 'pico', { series: -1, reps: [2, 4], repsAcc: [4, 6], rir: 3, nota: k === 0 ? 'Poucas repetições, qualidade máxima de cada uma. É o momento de testar saltos e sprints.' : null }));
  }
  out.push(S('Semana leve', 'leve', { series: -1, reps: [6, 8], repsAcc: [8, 10], rir: 4, nota: 'Descarga antes do próximo ciclo.' }));
  return out;
}

// Concursos (TAF): adaptação às provas, volume específico com simulado a cada três semanas, afinação e a semana da prova (polimento).
function semanasTAF(total) {
  const afinacao = total >= 10 ? 2 : total >= 6 ? 1 : 0;
  const trabalho = total - 1 - afinacao;
  const adaptacao = Math.max(1, Math.round(trabalho * 0.25));
  const out = [];
  for (let i = 0; i < trabalho; i++) {
    const k = i - adaptacao;
    if (i < adaptacao) out.push(S(i === 0 ? 'Adaptação às provas' : 'Adaptação: mais volume', 'base', { reps: [10, 15], repsAcc: [12, 15], rir: 3, nota: i === 0 ? 'Aprenda o padrão de cada prova do edital (flexão, barra, abdominal, corrida) e monte a base aeróbica.' : null }));
    else if ((k + 1) % 3 === 0) out.push(S('Semana de simulado', 'pico', { reps: [6, 12], repsAcc: [10, 15], rir: 1, nota: 'Faça a bateria do edital como no dia da prova, compare com o mínimo e registre em Testes.' }));
    else out.push(S(k === 0 ? 'Volume específico' : 'Volume específico: subindo', 'progressao', { series: k >= 3 ? 1 : 0, reps: [12, 20], repsAcc: [12, 18], rir: 2, nota: k === 0 ? 'Séries submáximas das provas, sempre no padrão que o fiscal aceita (amplitude completa).' : null }));
  }
  for (let j = 0; j < afinacao; j++) out.push(S('Afinação', 'leve', { series: -1, reps: [6, 10], repsAcc: [8, 12], rir: 3, nota: j === 0 ? 'Menos volume, mesma intensidade nas provas. Corpo fresco para o dia.' : null }));
  out.push(S('Semana da prova', 'leve', { series: -1, reps: [5, 8], repsAcc: [8, 10], rir: 4, nota: 'Polimento: pouco volume, bom sono e alimentação. Chegue descansado.' }));
  return out;
}

// ---------- catálogo ----------

const MODELOS = {
  progressao_simples: {
    chave: 'progressao_simples',
    nome: 'Progressão simples (dupla progressão)',
    resumo: 'Mesmas séries o ciclo todo. Primeiro sobem as repetições; quando todas as séries chegam ao topo da faixa, sobe a carga.',
    comoFunciona: ['Semanas 1 e 2 para aprender os movimentos, longe da falha.', 'Depois, a faixa é 8 a 12 repetições: ao completar o topo em todas as séries, a carga sobe um pouco.', 'A última semana é leve para assimilar o ciclo.'],
    paraQuem: 'Iniciantes e quem está voltando aos treinos. A melhor porta de entrada: simples de seguir e de ajustar.',
    evitar: 'Avançados que já estagnaram nessa lógica tendem a precisar de variação de intensidade.',
    evidencia: { nivel: 'forte', texto: 'Sobrecarga progressiva é o princípio mais bem estabelecido do treino de força (ACSM, 2009).' },
    niveis: ['iniciante', 'intermediario'], objetivos: ['saude', 'hipertrofia', 'emagrecimento', 'forca'], diasSemana: [2, 4],
    semanasPadrao: 8, semanasOpcoes: [6, 8, 10, 12],
    estruturas: ['corpo todo', 'máquinas', 'abc'], gerar: semanasProgressaoSimples,
  },
  volume_progressivo: {
    chave: 'volume_progressivo',
    nome: 'Volume progressivo com semana leve',
    resumo: 'Começa com o volume que você consegue recuperar e soma séries a cada poucas semanas, chegando mais perto da falha. Fecha com uma semana leve.',
    comoFunciona: ['Cada semana de trabalho tem a mesma faixa (8 a 12 repetições), com mais séries e menos repetições na reserva.', 'O volume sobe até o ponto mais alto tolerável e então vem a semana leve.', 'No ciclo seguinte, recomeça um pouco acima do ponto anterior.'],
    paraQuem: 'Intermediários e avançados que querem ganhar massa muscular e treinam 3 a 6 vezes por semana.',
    evitar: 'Quem dorme pouco, tem agenda instável ou está em déficit calórico grande: o volume extra não será recuperado.',
    evidencia: { nivel: 'moderada', texto: 'Mais séries por semana tendem a render mais hipertrofia até certo ponto (Schoenfeld et al., 2017). Os valores exatos de cada pessoa variam; por isso é ajustável.' },
    niveis: ['intermediario', 'avancado'], objetivos: ['hipertrofia'], diasSemana: [3, 6],
    semanasPadrao: 6, semanasOpcoes: [5, 6, 7, 8],
    estruturas: ['superiores e inferiores', 'empurrar', 'abc', 'abcd', 'abcde'], gerar: semanasVolume,
  },
  ondulatoria_diaria: {
    chave: 'ondulatoria_diaria',
    nome: 'Ondulatória diária (pesado, médio e leve)',
    resumo: 'Cada treino da semana tem uma intensidade diferente: um pesado (4 a 6), um médio (8 a 10) e um leve (12 a 15 repetições).',
    comoFunciona: ['Os treinos do programa alternam entre pesado, médio e leve, na ordem em que aparecem.', 'A cada quatro semanas há uma semana leve.', 'Trabalha força e hipertrofia ao mesmo tempo.'],
    paraQuem: 'Intermediários que treinam 3 a 5 vezes por semana e querem variar o estímulo sem trocar todos os exercícios.',
    evitar: 'Iniciantes (a variação de intensidade atrapalha o aprendizado) e quem treina menos de 3 vezes por semana.',
    evidencia: { nivel: 'moderada', texto: 'Estudos de revisão mostram ganhos de força semelhantes ou levemente melhores que modelos lineares (Harries et al., 2015; Williams et al., 2017). Não é obrigatório, é uma boa opção.' },
    niveis: ['intermediario', 'avancado'], objetivos: ['forca', 'hipertrofia'], diasSemana: [3, 5],
    semanasPadrao: 8, semanasOpcoes: [4, 8, 12],
    estruturas: ['corpo todo', 'superiores e inferiores', 'empurrar'], gerar: semanasOndulatoria,
  },
  linear_classica: {
    chave: 'linear_classica',
    nome: 'Linear clássica (de mais repetições para mais carga)',
    resumo: 'Três fases: base com repetições altas, hipertrofia e força. A carga sobe e as repetições descem ao longo do ciclo.',
    comoFunciona: ['Fase 1: 12 a 15 repetições para construir base.', 'Fase 2: 8 a 12 repetições, o terreno da hipertrofia.', 'Fase 3: 4 a 6 repetições, com cargas altas e técnica firme.'],
    paraQuem: 'Quem vai competir ou quer um objetivo claro de força ao final de um ciclo de 9 a 12 semanas.',
    evitar: 'Quem tem pouco tempo de treino na base: pule direto para a progressão simples.',
    evidencia: { nivel: 'moderada', texto: 'Funciona bem, mas não supera de forma clara outros modelos quando o volume é igual (Harries et al., 2015).' },
    niveis: ['intermediario', 'avancado'], objetivos: ['forca', 'hipertrofia'], diasSemana: [3, 5],
    semanasPadrao: 9, semanasOpcoes: [9, 12],
    estruturas: ['corpo todo', 'abc', 'agachamento'], gerar: semanasLinear,
  },
  forca_ondas: {
    chave: 'forca_ondas',
    nome: 'Força em ondas de 4 semanas',
    resumo: 'Ondas de quatro semanas: base, mais pesado, pico e semana leve. Cada onda recomeça um pouco acima da anterior.',
    comoFunciona: ['Semana 1: 5 a 6 repetições, longe da falha.', 'Semana 2: 3 a 5 repetições. Semana 3: 1 a 3 repetições (pico).', 'Semana 4: leve, para descarregar e começar outra onda com carga maior.'],
    paraQuem: 'Avançados focados em força máxima (agachamento, supino, terra) que já dominam a técnica.',
    evitar: 'Iniciantes, quem tem dor articular ou técnica ainda instável. Repetições muito baixas exigem controle.',
    evidencia: { nivel: 'limitada', texto: 'Baseada em prática de treinadores de força. Há pouca comparação direta em estudos. Use com acompanhamento.' },
    niveis: ['avancado'], objetivos: ['forca'], diasSemana: [3, 5],
    semanasPadrao: 8, semanasOpcoes: [4, 8, 12],
    estruturas: ['agachamento', 'força 5x5', 'superiores e inferiores'], gerar: semanasForcaOndas,
  },
  retorno: {
    chave: 'retorno',
    nome: 'Retorno após pausa',
    resumo: 'Quatro semanas para reconstruir a base: menos séries no começo, esforço longe da falha e subida gradual.',
    comoFunciona: ['Semana 1: uma série a menos, 12 a 15 repetições, bem longe da falha.', 'Semanas 2 e 3: volta o volume e a carga sobe aos poucos.', 'Semana 4: ritmo normal.'],
    paraQuem: 'Quem ficou mais de duas semanas sem treinar, voltou de lesão liberada ou de uma fase corrida.',
    evitar: 'Quem não parou: não precisa e perde estímulo.',
    evidencia: { nivel: 'moderada', texto: 'A força se mantém por algumas semanas, mas a tolerância ao volume cai: voltar gradualmente reduz dor e risco (consenso de prática).' },
    niveis: ['iniciante', 'intermediario', 'avancado'], objetivos: ['saude', 'hipertrofia', 'emagrecimento', 'forca', 'condicionamento'], diasSemana: [2, 5],
    semanasPadrao: 4, semanasOpcoes: [3, 4, 5],
    estruturas: ['corpo todo', 'máquinas'], gerar: semanasRetorno,
  },
  condicionamento_circuito: {
    chave: 'condicionamento_circuito',
    nome: 'Condicionamento em circuito',
    resumo: 'Circuitos com repetições altas e descanso curto. Progride em densidade (mais voltas e menos pausa) e não em carga máxima.',
    comoFunciona: ['Semanas 1 e 2: 15 a 20 repetições e descanso curto para pegar o ritmo.', 'Depois sobe uma série e fica mais perto do limite nas duas últimas semanas.', 'Uma semana leve no meio do ciclo, quando o ciclo é longo.'],
    paraQuem: 'Emagrecimento, condicionamento geral e quem tem pouco tempo e quer gastar energia.',
    evitar: 'Foco em força máxima ou hipertrofia avançada: o circuito limita a carga.',
    evidencia: { nivel: 'moderada', texto: 'Treino em circuito melhora condicionamento e composição corporal em adultos, junto com déficit calórico (ACSM, 2009).' },
    niveis: ['iniciante', 'intermediario', 'avancado'], objetivos: ['emagrecimento', 'condicionamento'], diasSemana: [3, 5],
    semanasPadrao: 8, semanasOpcoes: [6, 8, 10],
    estruturas: ['circuito', 'funcional', 'hiit', 'metabólico'], gerar: semanasCondicionamento,
  },
  saude_longevidade: {
    chave: 'saude_longevidade',
    nome: 'Saúde e longevidade',
    resumo: 'Poucas séries, esforço confortável e semana tranquila a cada quatro. O objetivo é manter o hábito e ganhar força com segurança.',
    comoFunciona: ['Duas a três vezes por semana, 10 a 15 repetições, sempre com boa reserva.', 'O esforço sobe devagar depois do primeiro mês.', 'A cada quatro semanas uma semana tranquila.'],
    paraQuem: 'Idosos, iniciantes com restrições, quem retoma com liberação médica e quem quer saúde acima de estética.',
    evitar: 'Quem busca desempenho: o esforço é intencionalmente conservador.',
    evidencia: { nivel: 'forte', texto: 'Duas sessões de força por semana reduzem risco de queda, perda muscular e mortalidade (OMS, 2020).' },
    niveis: ['iniciante', 'intermediario'], objetivos: ['saude'], diasSemana: [2, 3],
    semanasPadrao: 12, semanasOpcoes: [8, 12, 16],
    estruturas: ['longevidade', 'corpo todo 2x', 'saúde', 'dia a dia', 'equilíbrio'], gerar: semanasSaude,
  },
  linear_reversa: {
    chave: 'linear_reversa',
    nome: 'Linear reversa (de pesado para mais repetições)',
    resumo: 'Faz o caminho contrário da linear clássica: começa com poucas repetições e carga alta e termina com muitas repetições e carga menor, desenvolvendo resistência muscular.',
    comoFunciona: ['Fase 1: 4 a 6 repetições com cargas altas.', 'Fase 2: 8 a 12 repetições, o terreno da hipertrofia.', 'Fase 3: 15 a 20 repetições, com carga menor e muito controle.'],
    paraQuem: 'Quem já tem boa base de força e quer terminar o ciclo com resistência muscular e condicionamento, como atletas de esportes de longa duração ou quem busca definição.',
    evitar: 'Iniciantes e quem tem técnica instável: a fase pesada vem logo no começo.',
    evidencia: { nivel: 'limitada', texto: 'Estudos pequenos mostram resultados parecidos com a linear clássica em força e em massa, com ligeira vantagem em resistência (Prestes et al., 2009). É uma alternativa de variação.' },
    niveis: ['intermediario', 'avancado'], objetivos: ['hipertrofia', 'condicionamento', 'emagrecimento'], diasSemana: [3, 5],
    semanasPadrao: 9, semanasOpcoes: [9, 12],
    estruturas: ['corpo todo', 'abc', 'superiores e inferiores'], gerar: semanasLinearReversa,
  },
  ondulatoria_semanal: {
    chave: 'ondulatoria_semanal',
    nome: 'Ondulatória semanal (pesada, média e de repetições)',
    resumo: 'A intensidade muda de semana em semana: uma semana pesada (4 a 6), uma média (8 a 10) e uma de repetições (12 a 15), em ciclos de três.',
    comoFunciona: ['Semana pesada: menos repetições e mais carga.', 'Semana média: o meio-termo para hipertrofia.', 'Semana de repetições: carga menor, mais repetições e foco no controle.', 'Fecha com uma semana leve quando o ciclo é longo.'],
    paraQuem: 'Quem treina 2 a 4 vezes por semana e prefere manter o mesmo treino a semana toda, variando o estímulo só entre as semanas.',
    evitar: 'Iniciantes e quem treina com muita variação de agenda: a semana boa pode ser perdida.',
    evidencia: { nivel: 'moderada', texto: 'Modelos ondulatórios (diários ou semanais) rendem ganhos de força e massa semelhantes ou levemente melhores que o linear (Harries et al., 2015; Williams et al., 2017).' },
    niveis: ['intermediario', 'avancado'], objetivos: ['forca', 'hipertrofia'], diasSemana: [2, 4],
    semanasPadrao: 9, semanasOpcoes: [6, 9, 12],
    estruturas: ['corpo todo', 'superiores e inferiores', 'abc'], gerar: semanasOndulatoriaSemanal,
  },
  blocos: {
    chave: 'blocos',
    nome: 'Em blocos (acumulação, transformação e realização)',
    resumo: 'O ciclo é dividido em três blocos com um objetivo cada: acumular volume, transformar em carga e realizar o pico. Fecha com uma semana leve.',
    comoFunciona: ['Acumulação: mais séries e carga moderada (10 a 15 repetições).', 'Transformação: menos repetições (6 a 8) e carga maior.', 'Realização: 3 a 5 repetições, menos séries e esforço máximo.', 'Semana leve para assimilar o ciclo.'],
    paraQuem: 'Avançados que treinam 3 a 6 vezes por semana e querem um pico de força ou desempenho numa data (prova, competição, avaliação).',
    evitar: 'Iniciantes e quem tem agenda instável: o bloco depende de seguir a ordem das semanas.',
    evidencia: { nivel: 'moderada', texto: 'A periodização em blocos é usada em esportes de alto rendimento e mostra boa transferência para desempenho em atletas treinados (Issurin, 2010). Para o público geral, a evidência é menor.' },
    niveis: ['intermediario', 'avancado'], objetivos: ['forca', 'hipertrofia'], diasSemana: [3, 6],
    semanasPadrao: 12, semanasOpcoes: [8, 12, 16],
    estruturas: ['abc', 'abcd', 'superiores e inferiores', 'agachamento'], gerar: semanasBlocos,
  },
  acumulacao_intensificacao: {
    chave: 'acumulacao_intensificacao',
    nome: 'Dois blocos (acumulação e intensificação)',
    resumo: 'Versão simples da periodização em blocos: a primeira metade acumula volume e a segunda aumenta a carga e a intensidade. Fecha com semana leve.',
    comoFunciona: ['Primeira metade: 10 a 12 repetições, com séries a mais.', 'Segunda metade: 5 a 8 repetições, carga maior e mais perto do limite.', 'Semana leve no final.'],
    paraQuem: 'Intermediários que querem ganhar massa e depois converter em força, sem a complexidade de três blocos.',
    evitar: 'Iniciantes e quem tem pouco tempo de treino: use a progressão simples.',
    evidencia: { nivel: 'moderada', texto: 'Separar uma fase de volume e outra de intensidade é uma prática comum, com respaldo em revisões sobre periodização (Rhea e Alderman, 2004; Williams et al., 2017).' },
    niveis: ['intermediario', 'avancado'], objetivos: ['hipertrofia', 'forca'], diasSemana: [3, 5],
    semanasPadrao: 8, semanasOpcoes: [6, 8, 10],
    estruturas: ['abc', 'superiores e inferiores', 'corpo todo'], gerar: semanasAcumulacaoIntensificacao,
  },
  autorregulada: {
    chave: 'autorregulada',
    nome: 'Autorregulada (por esforço, repetições na reserva)',
    resumo: 'As repetições ficam fixas (8 a 12) e o que muda é o esforço: quantas repetições o aluno deixa na reserva. A carga se ajusta conforme o dia dele.',
    comoFunciona: ['Cada semana tem um alvo de esforço: 3, 3, 2, 2 e 1 repetição na reserva.', 'O aluno escolhe a carga que deixa essa reserva, e ajusta na hora se o dia está mais fácil ou mais difícil.', 'A cada cinco semanas há uma semana leve.'],
    paraQuem: 'Intermediários e avançados com boa percepção de esforço, que dormem e se alimentam de forma irregular e precisam de um treino que se adapte ao dia.',
    evitar: 'Iniciantes: ainda não sabem estimar quantas repetições sobram.',
    evidencia: { nivel: 'moderada', texto: 'Treinos baseados em esforço percebido e repetições na reserva mostram ganhos de força semelhantes ao de percentuais fixos (Helms et al., 2016; Graham e Cleather, 2021).' },
    niveis: ['intermediario', 'avancado'], objetivos: ['hipertrofia', 'forca', 'saude'], diasSemana: [2, 5],
    semanasPadrao: 10, semanasOpcoes: [5, 10, 15],
    estruturas: ['corpo todo', 'abc', 'superiores e inferiores'], gerar: semanasAutorregulada,
  },
  dose_minima: {
    chave: 'dose_minima',
    nome: 'Dose mínima (pouco tempo)',
    resumo: 'Poucas séries por exercício, esforço alto e progressão pela carga. O objetivo é manter ganhos com o mínimo de tempo na academia.',
    comoFunciona: ['Uma série a menos do que o treino-base, sempre perto do limite.', 'A carga sobe quando o aluno fecha as repetições previstas.', 'A cada seis semanas, uma semana leve.'],
    paraQuem: 'Quem treina 2 ou 3 vezes por semana, tem pouco tempo ou está numa fase corrida da vida e quer continuar evoluindo.',
    evitar: 'Quem busca o máximo de hipertrofia: um volume mais alto tende a render mais.',
    evidencia: { nivel: 'moderada', texto: 'Poucas séries perto da falha mantêm e até aumentam a força e a massa em curto prazo (Ralston et al., 2017; Schoenfeld et al., 2019). O ganho máximo pede mais volume.' },
    niveis: ['iniciante', 'intermediario', 'avancado'], objetivos: ['saude', 'hipertrofia', 'forca', 'emagrecimento'], diasSemana: [2, 3],
    semanasPadrao: 8, semanasOpcoes: [6, 8, 12],
    estruturas: ['corpo todo', 'máquinas', 'saúde'], gerar: semanasDoseMinima,
  },
  preparacao_esportiva: {
    chave: 'preparacao_esportiva',
    nome: 'Preparação esportiva (geral, específica e competitiva)',
    resumo: 'Para quem treina para uma prova ou temporada: começa com base geral, passa por força e potência específicas e chega ao período competitivo mantendo a força.',
    comoFunciona: ['Fase geral: volume e condicionamento de base.', 'Fase específica: cargas altas e movimentos explosivos, 4 a 6 repetições.', 'Fase competitiva: menos volume, mantendo a força.', 'Semana leve no final.'],
    paraQuem: 'Atletas amadores e quem treina musculação para melhorar em um esporte (corrida, futebol, lutas, crossfit) com data de prova ou temporada.',
    evitar: 'Quem não tem um alvo com data: nesse caso, use a progressão simples ou o volume progressivo.',
    evidencia: { nivel: 'limitada', texto: 'Modelo clássico de periodização esportiva (Bompa e Haff, 2009). Muito usado, mas os estudos comparativos são limitados e variam por esporte.' },
    niveis: ['intermediario', 'avancado'], objetivos: ['forca', 'condicionamento'], diasSemana: [2, 4],
    semanasPadrao: 12, semanasOpcoes: [8, 12, 16],
    estruturas: ['corpo todo', 'funcional', 'agachamento'], gerar: semanasPreparacaoEsportiva,
  },
  conjugada: {
    chave: 'conjugada',
    nome: 'Conjugada (esforço máximo, dinâmico e repetições)',
    resumo: 'Em cada semana, os treinos têm funções diferentes: um de carga máxima, um de velocidade com carga média e um de repetições. Todos os métodos são trabalhados juntos.',
    comoFunciona: ['Treino 1: carga máxima (1 a 3 repetições).', 'Treino 2: movimento rápido com carga média, mais séries.', 'Treino 3: repetições (8 a 12) para volume e hipertrofia.', 'A cada quatro semanas, uma semana leve.'],
    paraQuem: 'Avançados focados em força, que treinam 3 ou 4 vezes por semana e dominam a técnica dos movimentos principais.',
    evitar: 'Iniciantes, quem tem lesão ou instabilidade e quem treina menos de 3 vezes por semana.',
    evidencia: { nivel: 'limitada', texto: 'Baseada na prática de treinadores de força. Há pouquíssimos estudos científicos sobre esse modelo. Use com acompanhamento.' },
    niveis: ['avancado'], objetivos: ['forca'], diasSemana: [3, 4],
    semanasPadrao: 8, semanasOpcoes: [4, 8, 12],
    estruturas: ['agachamento', 'força 5x5', 'superiores e inferiores'], gerar: semanasConjugada,
  },
  jovens_desenvolvimento: {
    chave: 'jovens_desenvolvimento',
    nome: 'Crianças e jovens (desenvolvimento)',
    resumo: 'Técnica primeiro, cargas leves a moderadas e sempre repetições na reserva. Força, coordenação e hábito de treinar crescendo juntos.',
    comoFunciona: ['Semanas 1 e 2: aprender a técnica com carga leve e 10 a 15 repetições.', 'Depois, 8 a 12 repetições, aumentando a carga só quando a técnica está boa.', 'Nunca vai até a falha: o esforço fica sempre com 2 ou mais repetições na reserva.', 'A cada quatro semanas, uma semana leve.'],
    paraQuem: 'Crianças e adolescentes (até 17 anos), de iniciantes a jovens que já treinam, com acompanhamento de um profissional.',
    evitar: 'Cargas máximas, falha e treino de hipertrofia como foco. O esforço e o volume têm limite de segurança que o personal não altera.',
    evidencia: { nivel: 'forte', texto: 'O treino de força supervisionado é seguro e eficaz para crianças e adolescentes: melhora a força e o desempenho motor e reduz lesões esportivas (Faigenbaum et al., NSCA, 2009; Lloyd et al., consenso internacional, 2014).' },
    niveis: ['iniciante', 'intermediario', 'avancado'], objetivos: ['saude', 'condicionamento', 'forca'], diasSemana: [2, 3],
    semanasPadrao: 8, semanasOpcoes: [6, 8, 12],
    estruturas: ['jovens', 'corpo todo', 'coordenação'], gerar: semanasJovens,
    protegido: { rirMinimo: 2, seriesMax: 1, motivo: 'Para crianças e jovens, o esforço (mínimo de 2 repetições na reserva), as repetições e o volume têm limite de segurança.' },
  },
  idosos_forca_potencia: {
    chave: 'idosos_forca_potencia',
    nome: 'Idosos: força, equilíbrio e potência',
    resumo: 'Adaptação e equilíbrio, força com segurança e, por fim, movimentos rápidos com carga moderada (potência), que protegem contra quedas.',
    comoFunciona: ['Semanas 1 e 2: equilíbrio e movimentos do dia a dia, 12 a 15 repetições.', 'Depois 8 a 12 repetições para ganhar força com boa reserva.', 'Na fase final, subir rápido e descer devagar (6 a 10 repetições): potência para reagir e não cair.', 'A cada quatro semanas, uma semana tranquila.'],
    paraQuem: 'Pessoas com 60 anos ou mais, ativas ou sedentárias, que querem manter a autonomia, a força das pernas e o equilíbrio.',
    evitar: 'Quem não tem liberação médica. O esforço fica sempre com reserva: o personal não pode deixá-lo próximo da falha.',
    evidencia: { nivel: 'forte', texto: 'Exercício com equilíbrio reduz quedas em idosos (Sherrington et al., Cochrane, 2019), e o treino de força com potência em carga moderada é recomendado para a função física (Fragala et al., NSCA, 2019).' },
    niveis: ['iniciante', 'intermediario', 'avancado'], objetivos: ['saude', 'forca'], diasSemana: [2, 3],
    semanasPadrao: 12, semanasOpcoes: [8, 12, 16],
    estruturas: ['idosos', 'equilíbrio', 'saúde'], gerar: semanasIdosos,
    protegido: { rirMinimo: 3, seriesMax: 1, motivo: 'Para idosos, o esforço (mínimo de 3 repetições na reserva), as repetições e o volume têm limite de segurança.' },
  },
  performance_macrociclo: {
    chave: 'performance_macrociclo',
    nome: 'Atleta: macrociclo (geral, específica, pré-competitiva, competitiva e transição)',
    resumo: 'Cinco fases do ciclo anual ou da temporada: base de volume, força máxima, potência, manutenção na competição e transição ativa.',
    comoFunciona: ['Geral: 8 a 12 repetições, volume crescente.', 'Específica: força máxima, 3 a 6 repetições.', 'Pré-competitiva: potência e velocidade, menos séries.', 'Competitiva: manter a força com pouco volume.', 'Transição ativa na última semana.'],
    paraQuem: 'Atletas amadores e de rendimento que têm calendário de competições e treinam em fases.',
    evitar: 'Quem não tem uma data-alvo: use a progressão simples ou o volume progressivo.',
    evidencia: { nivel: 'limitada', texto: 'Estrutura clássica da periodização esportiva (Bompa e Haff, 2009). Muito usada com atletas, mas os estudos comparando periodizações são limitados e variam por esporte.' },
    niveis: ['iniciante', 'intermediario', 'avancado'], objetivos: ['forca', 'condicionamento'], diasSemana: [3, 5],
    semanasPadrao: 16, semanasOpcoes: [12, 16],
    estruturas: ['performance', 'atleta', 'fases'], gerar: semanasPerformanceMacro,
  },
  performance_potencia: {
    chave: 'performance_potencia',
    nome: 'Atleta: força para potência',
    resumo: 'Primeiro força-base com cargas altas, depois conversão em potência com carga moderada e intenção explosiva, e por fim realização no pico.',
    comoFunciona: ['Força-base: 4 a 6 repetições, cargas altas.', 'Conversão: 3 a 5 repetições rápidas, menos séries.', 'Realização: 2 a 4 repetições de máxima qualidade, momento de testar saltos e sprints.', 'Última semana leve.'],
    paraQuem: 'Atletas de esportes de campo, quadra e luta, e quem treina saltos, sprints e arremessos, que já dominam a técnica das cargas altas.',
    evitar: 'Iniciantes e quem tem lesão em andamento: as cargas altas pedem técnica e histórico de treino.',
    evidencia: { nivel: 'moderada', texto: 'A força máxima sustenta a potência e a velocidade em atletas (Suchomel, Nimphius e Stone, 2016), e treinar força antes de potência é a lógica da periodização em blocos (Issurin, 2010).' },
    niveis: ['intermediario', 'avancado'], objetivos: ['forca', 'condicionamento'], diasSemana: [2, 4],
    semanasPadrao: 8, semanasOpcoes: [8, 12],
    estruturas: ['performance', 'potência', 'saltos'], gerar: semanasPerformancePotencia,
  },
  taf_preparacao: {
    chave: 'taf_preparacao',
    nome: 'Concursos (TAF): preparação para a prova física',
    resumo: 'Adapta às provas do edital, soma volume específico, faz simulado a cada três semanas e termina em afinação e polimento para o dia da prova.',
    comoFunciona: ['Adaptação: o padrão de cada prova e a base aeróbica.', 'Volume específico: séries submáximas das provas, subindo aos poucos.', 'A cada três semanas, um simulado da bateria do edital.', 'Afinação e semana da prova: menos volume, mesma intensidade.'],
    paraQuem: 'Candidatos de concursos com teste de aptidão física (polícias, bombeiros, forças armadas, guardas), de qualquer nível.',
    evitar: 'Quem ainda não tem o edital: conheça as provas e os índices antes, porque variam por concurso e por ano.',
    evidencia: { nivel: 'moderada', texto: 'Reduzir o volume nas 1 a 2 semanas antes da prova, mantendo a intensidade, melhora o desempenho (Bosquet et al., 2007), e o treino deve imitar o que a prova cobre (princípio da especificidade, ACSM, 2009).' },
    niveis: ['iniciante', 'intermediario', 'avancado'], objetivos: ['condicionamento', 'forca', 'emagrecimento'], diasSemana: [3, 5],
    semanasPadrao: 12, semanasOpcoes: [8, 12, 16],
    estruturas: ['taf', 'concurso', 'provas'], gerar: semanasTAF,
  },
};

// Família (para agrupar na tela) e a explicação em linguagem de aluno: por que o ciclo é assim.
const EXTRAS = {
  progressao_simples: { familia: 'Linear', paraAluno: 'Seu ciclo é simples de propósito: as séries ficam as mesmas e você sobe as repetições primeiro e a carga depois. Assim você aprende os movimentos, ganha confiança e evolui sem se machucar.' },
  linear_classica: { familia: 'Linear', paraAluno: 'Seu ciclo tem três fases: primeiro mais repetições para criar base, depois repetições médias para ganhar massa e por fim poucas repetições com carga alta para ganhar força.' },
  linear_reversa: { familia: 'Linear', paraAluno: 'Seu ciclo começa pesado, com poucas repetições, e vai terminando com mais repetições e carga menor. Primeiro força, depois massa e por fim resistência muscular.' },
  ondulatoria_diaria: { familia: 'Ondulatória', paraAluno: 'Cada treino da semana tem uma intensidade: um pesado, um médio e um leve. Variar o estímulo ajuda a ganhar força e massa ao mesmo tempo e evita que o corpo estagne.' },
  ondulatoria_semanal: { familia: 'Ondulatória', paraAluno: 'Seu treino é o mesmo, mas a intensidade muda a cada semana: uma pesada, uma média e uma de mais repetições. Essa variação mantém o corpo respondendo.' },
  conjugada: { familia: 'Ondulatória', paraAluno: 'Cada treino da semana tem uma função: um com carga máxima, um com velocidade e um com repetições. Trabalhar tudo junto desenvolve força de várias formas.' },
  volume_progressivo: { familia: 'Blocos e fases', paraAluno: 'A cada poucas semanas entra uma série a mais e você chega mais perto do limite. Quando o corpo já está no máximo que consegue recuperar, vem uma semana leve para você assimilar.' },
  forca_ondas: { familia: 'Blocos e fases', paraAluno: 'Seu ciclo vai em ondas de quatro semanas: começa firme, fica mais pesado, chega ao pico e depois descarrega. A onda seguinte recomeça um pouco acima da anterior.' },
  blocos: { familia: 'Blocos e fases', paraAluno: 'Seu ciclo tem três fases: primeiro acumula volume, depois transforma em carga e por fim chega ao pico. A semana leve no final ajuda você a assimilar.' },
  acumulacao_intensificacao: { familia: 'Blocos e fases', paraAluno: 'Seu ciclo tem duas metades: na primeira você faz mais séries, na segunda aumenta a carga e a intensidade. A semana leve no fim fecha o ciclo.' },
  preparacao_esportiva: { familia: 'Blocos e fases', paraAluno: 'Seu treino acompanha a preparação para a sua prova ou temporada: primeiro base geral, depois força específica e, perto da data, manutenção para você chegar descansado.' },
  autorregulada: { familia: 'Esforço e tempo', paraAluno: 'As repetições são as mesmas, e o que muda é o esforço pedido. Você escolhe a carga pela sensação do dia, deixando sempre algumas repetições na reserva.' },
  dose_minima: { familia: 'Esforço e tempo', paraAluno: 'Seu treino é enxuto: poucas séries por exercício, bem feitas e perto do limite. É o suficiente para você continuar evoluindo gastando pouco tempo.' },
  retorno: { familia: 'Momentos da vida', paraAluno: 'Depois de uma pausa o corpo precisa de tempo para se readaptar. Por isso começamos leve e a carga volta aos poucos.' },
  condicionamento_circuito: { familia: 'Momentos da vida', paraAluno: 'Seu treino é em circuito: repetições altas, descanso curto e foco em gastar energia e melhorar o condicionamento. A progressão vem de mais voltas e menos pausa.' },
  saude_longevidade: { familia: 'Momentos da vida', paraAluno: 'O foco do seu ciclo é manter o hábito e ganhar força com segurança. O esforço é confortável e a cada quatro semanas há uma semana mais tranquila.' },
  jovens_desenvolvimento: { familia: 'Públicos e provas', paraAluno: 'Seu treino ensina o movimento certo primeiro e a carga vem depois, aos poucos. Você nunca precisa ir até o limite: o importante é aprender, ficar mais forte e gostar de treinar.' },
  idosos_forca_potencia: { familia: 'Públicos e provas', paraAluno: 'Seu ciclo começa com equilíbrio e movimentos do dia a dia, ganha força com segurança e termina com exercícios mais rápidos que ajudam a reagir e evitar quedas. A cada quatro semanas, uma semana mais tranquila.' },
  performance_macrociclo: { familia: 'Públicos e provas', paraAluno: 'Seu treino segue as fases da temporada: primeiro volume, depois força máxima, depois potência e, na competição, manutenção para chegar descansado. Por último, uma semana de transição.' },
  performance_potencia: { familia: 'Públicos e provas', paraAluno: 'Seu ciclo primeiro constrói força com cargas altas e depois transforma essa força em velocidade e explosão. No fim, poucas repetições com a melhor qualidade possível.' },
  taf_preparacao: { familia: 'Públicos e provas', paraAluno: 'Seu treino acompanha a preparação para a prova física: aprende o padrão de cada prova, soma volume, faz simulados e termina com menos volume para você chegar descansado ao dia.' },
};
for (const [chave, extra] of Object.entries(EXTRAS)) Object.assign(MODELOS[chave], extra);

const FAMILIAS = ['Linear', 'Ondulatória', 'Blocos e fases', 'Esforço e tempo', 'Momentos da vida', 'Públicos e provas'];


const lista = () => Object.values(MODELOS);

// ---------- montar e validar ----------

// As semanas de um modelo com as variáveis do personal aplicadas: { semanas, avisos, variaveis }.
function gerarCiclo(chave, semanas, variaveis) {
  const m = MODELOS[chave];
  if (!m) return { semanas: [], avisos: [], variaveis: lerVariaveis(variaveis) };
  const total = limitar(inteiro(semanas) || m.semanasPadrao, MIN_SEMANAS, MAX_SEMANAS);
  const base = m.gerar(total).map((s, i) => ({ ...s, n: i + 1 }));
  const r = aplicarVariaveis(base, variaveis);
  return m.protegido ? protegerCiclo(r, base, m.protegido) : r;
}

// Modelos para crianças e idosos têm teto de esforço, de repetições e de volume: o que o personal pedir nas variáveis não passa disso.
function protegerCiclo(r, base, { rirMinimo, seriesMax, motivo }) {
  let mudou = false;
  const trava = (d, b) => {
    const rir = d.rir != null ? Math.max(rirMinimo, d.rir) : d.rir;
    const series = d.series != null ? Math.min(seriesMax, d.series) : d.series;
    if (rir !== d.rir || series !== d.series) mudou = true;
    return { ...d, rir, series };
  };
  const semanas = r.semanas.map((s, i) => {
    const t = trava(s);
    const reps = base[i].reps;
    if (s.reps && reps && (s.reps[0] !== reps[0] || s.reps[1] !== reps[1])) mudou = true;
    return { ...t, reps: reps ? [...reps] : t.reps, repsAcc: base[i].repsAcc ? [...base[i].repsAcc] : t.repsAcc, dias: t.dias ? t.dias.map((d) => trava(d)) : t.dias };
  });
  return { ...r, semanas, avisos: mudou ? [...r.avisos, motivo] : r.avisos };
}

function gerarSemanas(chave, semanas, variaveis) {
  return gerarCiclo(chave, semanas, variaveis).semanas;
}

// ---------- variáveis que o personal escolhe ----------

// O personal pode ajustar o modelo sem editar semana por semana:
//   volume: séries a menos ou a mais em todas as semanas de trabalho;
//   esforco: repetições na reserva (conservador = +1, intenso = -1);
//   reps: foco das repetições (força, hipertrofia ou resistência), só nos modelos sem intensidade por treino;
//   leve: de quantas em quantas semanas entra uma semana leve (0 = sem semana leve; null = como o modelo define).
const VOLUMES = ['menos', 'padrao', 'mais'];
const ESFORCOS = ['conservador', 'padrao', 'intenso'];
const FOCOS_REPS = {
  forca: { reps: [3, 6], repsAcc: [6, 8], rotulo: 'Força (3 a 6 repetições)' },
  hipertrofia: { reps: [8, 12], repsAcc: [10, 15], rotulo: 'Hipertrofia (8 a 12 repetições)' },
  resistencia: { reps: [15, 20], repsAcc: [15, 20], rotulo: 'Resistência (15 a 20 repetições)' },
};
const INTERVALOS_LEVE = [3, 4, 5, 6];

function lerVariaveis(v) {
  const o = v && typeof v === 'object' ? v : {};
  const leveBruto = o.leve === 'nenhuma' ? 0 : o.leve === null || o.leve === undefined || o.leve === '' ? null : Number(o.leve);
  return {
    volume: VOLUMES.includes(o.volume) ? o.volume : 'padrao',
    esforco: ESFORCOS.includes(o.esforco) ? o.esforco : 'padrao',
    reps: FOCOS_REPS[o.reps] ? o.reps : null,
    leve: leveBruto === 0 ? 0 : INTERVALOS_LEVE.includes(leveBruto) ? leveBruto : null,
  };
}

const clonar = (s) => ({ ...s, dias: s.dias ? s.dias.map((d) => ({ ...d })) : s.dias });

function semanaLeveDe(ref) {
  return S('Semana leve', 'leve', {
    series: -1,
    reps: [8, 12],
    repsAcc: [10, 15],
    rir: 4,
    dias: ref.dias ? ref.dias.map((d) => ({ ...d, series: -1, rir: 4 })) : undefined,
    nota: 'Semana leve: menos séries e longe da falha, para o corpo assimilar.',
  });
}

// Aplica as variáveis às semanas do modelo. Devolve { semanas, avisos } (avisos: o que não pôde ser aplicado).
function aplicarVariaveis(semanas, bruto) {
  const v = lerVariaveis(bruto);
  const avisos = [];
  let out = (semanas || []).map(clonar);

  if (v.leve !== null) {
    // 1) as semanas leves do modelo viram semanas normais (repetem a anterior); 2) entram as do intervalo escolhido.
    const sem = [];
    out.forEach((s, i) => sem.push(s.tipo === 'leve' && i > 0 ? { ...clonar(sem[i - 1]), nota: null } : s));
    out = sem;
    if (v.leve > 0) out = out.map((s, i) => ((i + 1) % v.leve === 0 && i > 0 ? { ...semanaLeveDe(out[i - 1]), nome: 'Semana leve' } : s));
  }

  const dv = v.volume === 'mais' ? 1 : v.volume === 'menos' ? -1 : 0;
  const de = v.esforco === 'conservador' ? 1 : v.esforco === 'intenso' ? -1 : 0;
  const foco = v.reps ? FOCOS_REPS[v.reps] : null;
  const temDias = out.some((s) => s.dias && s.dias.length);
  if (foco && temDias) avisos.push('O foco de repetições não se aplica a este tipo: ele já define a intensidade de cada treino da semana.');

  out = out.map((s) => {
    if (s.tipo === 'leve') return s;
    const ajusta = (d) => ({ ...d, series: d.series != null ? limitar(d.series + dv, -3, 4) : d.series, rir: d.rir != null ? limitar(d.rir + de, 0, 5) : d.rir });
    const novo = { ...s, series: limitar((s.series || 0) + dv, -3, 4), rir: s.rir != null ? limitar(s.rir + de, 0, 5) : s.rir, dias: s.dias ? s.dias.map(ajusta) : s.dias };
    if (foco && !(s.dias && s.dias.length)) {
      novo.reps = [...foco.reps];
      novo.repsAcc = [...foco.repsAcc];
    }
    return novo;
  });
  return { semanas: out.map((s, i) => ({ ...s, n: i + 1 })), avisos, variaveis: v };
}

// ---------- o ciclo visto pelo aluno ----------

const FASE_TEXTO = {
  base: 'Fase de base: o foco é aprender os movimentos e construir volume com carga moderada. Ainda não é hora de buscar o limite.',
  progressao: 'Fase de progressão: a carga e o esforço sobem aos poucos. Quando fechar todas as séries no topo da faixa, suba a carga.',
  pico: 'Fase de pico: são as semanas mais exigentes do ciclo. Capriche na técnica, no sono e na alimentação.',
  leve: 'Semana leve: o esforço é menor de propósito, para o corpo assimilar tudo o que você construiu.',
};

function metaDaSemana(s) {
  const faixas = [];
  const juntar = (f) => {
    const t = faixaTxt(f);
    if (t && !faixas.includes(t)) faixas.push(t);
  };
  if (s.dias && s.dias.length) s.dias.forEach((d) => juntar(d.reps || s.reps));
  else juntar(s.reps);
  const partes = [];
  if (faixas.length) partes.push(`${faixas.join(' · ')} repetições`);
  if (s.rir != null) partes.push(s.rir === 0 ? 'até a falha' : `${s.rir} na reserva`);
  return partes.join(' · ');
}

// Todas as semanas do ciclo, para o aluno ver onde está: o que já fez, a atual e as próximas.
function resumoCiclo(periodizacao, estado) {
  const total = (periodizacao.semanas || []).length;
  return (periodizacao.semanas || []).map((s, i) => ({
    n: i + 1,
    nome: s.nome,
    tipo: s.tipo,
    rotuloTipo: ROTULO_TIPO[s.tipo] || 'Semana',
    meta: metaDaSemana(s),
    estado: estado.fim || i < estado.indice ? 'feita' : i === estado.indice ? 'atual' : 'proxima',
    ultima: i === total - 1,
  }));
}

// "Onde você está": a explicação da fase em que o aluno está agora.
function faseDoAluno(periodizacao, estado) {
  const semana = periodizacao.semanas[Math.min(estado.indice, periodizacao.semanas.length - 1)];
  if (estado.retorno) return { titulo: 'Voltando com calma', texto: 'Você ficou um tempo sem treinar. Por isso o treino está mais leve e a carga volta aos poucos.' };
  return { titulo: semana.nome, texto: FASE_TEXTO[semana.tipo] || FASE_TEXTO.progressao };
}

// Texto sugerido para o "por que assim": a explicação do modelo e os motivos da escolha (sem os avisos para o personal).
function porqueSugerido(modelo, motivos = []) {
  const m = typeof modelo === 'string' ? MODELOS[modelo] : modelo;
  if (!m) return '';
  const extra = (motivos || []).filter((x) => x && !/^Atenção/.test(x) && !/^Você escolheu/.test(x)).slice(0, 2);
  return [m.paraAluno || m.resumo, ...extra].join(' ').slice(0, 600);
}

// O que a tela do personal precisa para listar e explicar cada tipo.
const publico = (m) => ({
  chave: m.chave,
  nome: m.nome,
  familia: m.familia || null,
  resumo: m.resumo,
  comoFunciona: m.comoFunciona,
  paraQuem: m.paraQuem,
  evitar: m.evitar,
  evidencia: m.evidencia,
  paraAluno: m.paraAluno || null,
  niveis: m.niveis,
  objetivos: m.objetivos,
  diasSemana: m.diasSemana,
  semanasPadrao: m.semanasPadrao,
  semanasOpcoes: m.semanasOpcoes,
});


function faixa(v) {
  if (!Array.isArray(v) || v.length !== 2) return null;
  const a = inteiro(v[0]);
  const b = inteiro(v[1]);
  if (a == null || b == null || a < 1 || b > 60) return null;
  return a <= b ? [a, b] : [b, a];
}

function ajusteDoDia(d) {
  if (!d || typeof d !== 'object') return null;
  const rir = inteiro(d.rir);
  const series = inteiro(d.series);
  return {
    reps: faixa(d.reps),
    repsAcc: faixa(d.repsAcc),
    rir: rir != null && rir >= 0 && rir <= 5 ? rir : null,
    series: series != null ? limitar(series, -3, 4) : 0,
  };
}

function sanitizarSemana(s, i) {
  const base = ajusteDoDia(s) || { reps: null, repsAcc: null, rir: null, series: 0 };
  const dias = Array.isArray(s && s.dias) ? s.dias.slice(0, 7).map(ajusteDoDia).filter(Boolean) : [];
  return {
    n: i + 1,
    nome: String((s && s.nome) || `Semana ${i + 1}`).trim().slice(0, 40) || `Semana ${i + 1}`,
    tipo: TIPOS.includes(s && s.tipo) ? s.tipo : 'progressao',
    ...base,
    nota: s && s.nota ? String(s.nota).trim().slice(0, 160) || null : null,
    dias: dias.length ? dias : null,
  };
}

// Aceita o que vem do app. `existente` preserva o que só o servidor mexe (aprovações de carga, dispensados, início).
function sanitizarPeriodizacao(p, existente = null) {
  if (!p || typeof p !== 'object') return null;
  const semanas = (Array.isArray(p.semanas) ? p.semanas : []).slice(0, MAX_SEMANAS).map(sanitizarSemana);
  if (semanas.length < 1) return null;
  const inicio = p.inicio && !Number.isNaN(Date.parse(p.inicio)) ? new Date(p.inicio).toISOString() : (existente && existente.inicio) || new Date().toISOString();
  const freq = inteiro(p.sessoesPorSemana);
  const livre = (campo) => (p[campo] === undefined && existente ? existente[campo] || null : textoLivre(p[campo], 600));
  return {
    modelo: MODELOS[p.modelo] ? p.modelo : 'personalizada',
    nome: String(p.nome || (MODELOS[p.modelo] && MODELOS[p.modelo].nome) || 'Periodização personalizada').trim().slice(0, 80),
    inicio,
    sessoesPorSemana: freq != null && freq >= 1 && freq <= 7 ? freq : null,
    ajuste: AJUSTES.includes(p.ajuste) ? p.ajuste : 'automatico',
    semanas,
    liberacao: lerLiberacao(p.liberacao, existente && existente.liberacao),
    aprovados: (existente && existente.aprovados) || {},
    dispensados: (existente && existente.dispensados) || {},
    orientacao: livre('orientacao'),
    porque: livre('porque'),
    variaveis: p.variaveis === undefined ? (existente && existente.variaveis) || null : p.variaveis ? lerVariaveis(p.variaveis) : null,
  };
}

// ---------- em que semana o aluno está ----------

// `sessoes`: sessões fechadas do aluno neste programa, da mais antiga para a mais nova ({ iniciada_em }).
// A semana avança ao cumprir a maior parte das sessões previstas, ou ao fim de 7 dias COM atividade. Semana sem
// treino não conta: quem falta fica na mesma semana. Pausa de 14 dias ou mais ativa o modo retorno.
function calcularSemana(periodizacao, sessoes, { agora = Date.now(), dias = 3 } = {}) {
  const total = (periodizacao.semanas || []).length;
  const freq = periodizacao.sessoesPorSemana || dias || 3;
  const meta = Math.max(1, Math.min(5, Math.round(freq * 0.75)));
  let w = 0;
  let ini = Date.parse(periodizacao.inicio) || agora;
  let n = 0;
  let ultima = null;
  let retornoDesde = null;
  let sessoesDepoisDaPausa = 0;
  for (const s of sessoes || []) {
    const t = Date.parse(s.iniciada_em);
    if (!Number.isFinite(t) || t < ini - DIA_MS) continue;
    if (ultima != null && t - ultima >= 14 * DIA_MS) {
      retornoDesde = t;
      sessoesDepoisDaPausa = 0;
    }
    while (t >= ini + 7 * DIA_MS) {
      if (n > 0) {
        w += 1;
        ini += 7 * DIA_MS;
        n = 0;
      } else {
        ini = t;
      }
    }
    n += 1;
    sessoesDepoisDaPausa += 1;
    ultima = t;
    if (n >= meta) {
      w += 1;
      ini = t;
      n = 0;
    }
  }
  while (agora >= ini + 7 * DIA_MS && n > 0) {
    w += 1;
    ini += 7 * DIA_MS;
    n = 0;
  }
  // Quem libera a próxima semana (regra `liberacao`): sistema (sozinho), personal ou travas. Nos dois últimos, a semana pode ficar segurada.
  const lib = periodizacao.liberacao;
  let natural = Math.min(w, Math.max(0, total - 1));
  let seguraEm = null;
  const lista = sessoes || [];
  const ult = lista[lista.length - 1];
  if (lib && lib.modo === 'travas' && ult) {
    const penult = lista[lista.length - 2];
    const motivo = ult.dor ? 'dor' : ult.pesado && penult && penult.pesado ? 'pesado' : null;
    if (motivo) seguraEm = { motivo, indice: calcularSemana({ ...periodizacao, liberacao: null }, lista.slice(0, -1), { agora: Date.parse(ult.iniciada_em) || agora, dias }).indice }; // a semana em que aquele treino aconteceu
  }
  const trava = lib ? aplicarLiberacao({ modo: lib.modo, natural: w >= total ? total - 1 : natural, tipos: (periodizacao.semanas || []).map((s) => s.tipo), liberadas: lib.liberadas, segurar: seguraEm }) : null;
  const aguardando = !!(trava && trava.aguardando);
  const parado = ultima != null ? Math.floor((agora - ultima) / DIA_MS) : Math.floor((agora - (Date.parse(periodizacao.inicio) || agora)) / DIA_MS);
  const pausaAgora = ultima != null && agora - ultima >= 14 * DIA_MS;
  const retorno = pausaAgora || (retornoDesde != null && sessoesDepoisDaPausa < 3);
  const fim = w >= total && !aguardando;
  return { indice: aguardando ? trava.indice : natural, total, fim, retorno, diasParado: parado, sessoesNaSemana: n, metaSessoes: meta, atrasado: parado >= 8 && !retorno, aguardando, motivoAguardo: aguardando ? trava.motivo : null, proximaSemana: aguardando ? trava.proxima : null };
}

// ---------- aplicar a semana ao treino do dia ----------

const faixaTxt = (f) => (f ? (f[0] === f[1] ? `${f[0]}` : `${f[0]} a ${f[1]}`) : null);

// Ajuste efetivo da semana para o treino `diaIndex` (varia por treino na ondulatória). `retorno` suaviza qualquer semana.
function ajusteEfetivo(semana, diaIndex, retorno = false) {
  const d = semana.dias && semana.dias.length ? semana.dias[diaIndex % semana.dias.length] : null;
  const ef = {
    reps: (d && d.reps) || semana.reps,
    repsAcc: (d && d.repsAcc) || semana.repsAcc || (d && d.reps) || semana.reps,
    rir: d && d.rir != null ? d.rir : semana.rir,
    series: d && d.series != null ? d.series : semana.series || 0,
  };
  if (retorno) {
    ef.series = Math.min(ef.series, -1);
    ef.rir = Math.max(ef.rir == null ? 4 : ef.rir, 4);
    if (!ef.reps || ef.reps[0] < 10) ef.reps = [10, 15];
    if (!ef.repsAcc || ef.repsAcc[0] < 10) ef.repsAcc = [10, 15];
  }
  return ef;
}

// Treino do dia com a prescrição da semana: número de séries, faixa de repetições e esforço (RIR).
// Os dois primeiros exercícios do treino são os principais; o resto usa a faixa dos acessórios.
function aplicarPrescricao(treino, periodizacao, estado, diaIndex = 0) {
  if (!treino || !periodizacao || !periodizacao.semanas || !periodizacao.semanas.length) return treino;
  const semana = periodizacao.semanas[Math.min(estado.indice, periodizacao.semanas.length - 1)];
  const ef = ajusteEfetivo(semana, diaIndex, estado.retorno);
  let principais = 0;
  const exercicios = (treino.exercicios || []).map((e, i) => {
    // Mobilidade, alongamento e cardio não entram na prescrição da semana nem contam como exercício principal.
    if (e.tipoComplemento || emTempoOuDistancia(e.nome)) return e;
    const principal = principais < 2;
    principais += 1;
    const f = principal ? ef.reps : ef.repsAcc;
    const base = e.series || [];
    const qtd = limitar((base.length || 1) + (ef.series || 0), 1, 12);
    const ultima = base.length ? base[base.length - 1] : { reps: 10, carga: null };
    const series = Array.from({ length: qtd }, (_, k) => {
      const origem = base[k] || ultima;
      return { reps: f ? f[0] : origem.reps, carga: origem.carga ?? null, feita: false };
    });
    const comMetodo = semana.tipo === 'leve' ? semMetodosIntensos(e) : e;
    return { ...comMetodo, series, faixa: f || undefined, rir: ef.rir != null ? ef.rir : undefined };
  });
  return {
    ...treino,
    exercicios,
    semanaPeriodizacao: estado.indice + 1,
    retornoPeriodizacao: !!estado.retorno,
  };
}

// Texto curto para o aluno entender a semana (sem teoria).
function resumoParaAluno(periodizacao, estado, diaIndex = 0) {
  const semana = periodizacao.semanas[Math.min(estado.indice, periodizacao.semanas.length - 1)];
  const ef = ajusteEfetivo(semana, diaIndex, estado.retorno);
  const partes = [];
  if (ef.reps) partes.push(`${faixaTxt(ef.reps)} repetições`);
  if (ef.rir != null) partes.push(ef.rir === 0 ? 'até a falha' : `deixe ${ef.rir} ${ef.rir === 1 ? 'repetição' : 'repetições'} na reserva`);
  return {
    semana: estado.indice + 1,
    total: estado.total,
    nome: estado.retorno ? 'Voltando com calma' : semana.nome,
    tipo: estado.retorno ? 'leve' : semana.tipo,
    rotuloTipo: estado.retorno ? 'Retorno' : ROTULO_TIPO[semana.tipo] || 'Semana',
    meta: partes.join(' · '),
    nota: estado.retorno ? 'Você ficou um tempo sem treinar. Esta semana é mais leve para o corpo se readaptar.' : semana.nota || null,
    fim: estado.fim,
    atrasado: estado.atrasado,
    aguardando: !!estado.aguardando,
    aguardandoTexto: estado.aguardando ? ROTULO_MOTIVO[estado.motivoAguardo] || null : null,
    sessoesNaSemana: estado.sessoesNaSemana,
    metaSessoes: estado.metaSessoes,
  };
}

// ---------- ajuste de carga pelo feedback ----------

// ultimas: { [nome]: { series: [{ serie, reps, carga }], melhor: { carga } } }
// feedbacks: { [nome]: [mais novo, ...] } com { dificuldade 1-5, dor, dor_local, parcial, sessao_id }
// Devolve { [nome]: { cargaAtual, cargaSugerida, acao: 'subir'|'manter'|'reduzir'|'trocar', motivo, sessaoId } }
// travas (escolha do personal, lib/regras.js): { historicoMinimo, tetoSalto } limitam só o aumento; reduzir, manter e trocar nunca são travados.
function sugerirCargas({ exercicios, ultimas, feedbacks = {}, leve = false, travas = {} }) {
  const historicoMinimo = travas.historicoMinimo || 1;
  const tetoSalto = travas.tetoSalto || 0;
  const saida = {};
  for (const ex of exercicios || []) {
    const ultima = ultimas && ultimas[ex.nome];
    if (!ultima || !ultima.series || !ultima.series.length) continue;
    const prescritas = ex.series || [];
    if (!prescritas.length) continue;
    const cargas = ultima.series.map((s) => Number(s.carga)).filter((c) => Number.isFinite(c) && c > 0);
    if (!cargas.length) continue;
    const atual = Math.max(...cargas);
    const fbs = (feedbacks && feedbacks[ex.nome]) || [];
    const f1 = fbs[0] || null;
    const f2 = fbs[1] || null;
    const topo = ex.faixa ? ex.faixa[1] : prescritas[0].reps || 0;
    const completou = ultima.series.length >= prescritas.length && prescritas.every((_, i) => ultima.series[i] && ultima.series[i].reps >= (ex.faixa ? topo : prescritas[i].reps || 0));
    const sessaoId = (f1 && f1.sessao_id) || null;
    const base = { cargaAtual: atual, sessaoId, quando: ultima.quando || null };
    const menos = (pct) => Math.max(0.5, arred5(atual * (1 - pct)));

    if (f1 && f1.dor) {
      saida[ex.nome] = { ...base, cargaSugerida: menos(0.1), acao: 'trocar', motivo: `Dor${f1.dor_local ? ` (${String(f1.dor_local).toLowerCase()})` : ''} no último treino: reduza a carga e considere trocar o exercício.` };
    } else if (f1 && f1.parcial && f2 && f2.parcial) {
      saida[ex.nome] = { ...base, cargaSugerida: menos(0.075), acao: 'reduzir', motivo: 'Você parou antes do fim nos dois últimos treinos: carga um pouco menor.' };
    } else if (f1 && f1.dificuldade >= 5 && f2 && f2.dificuldade >= 4) {
      saida[ex.nome] = { ...base, cargaSugerida: menos(0.05), acao: 'reduzir', motivo: 'Ficou no limite ou pesado duas vezes seguidas: carga um pouco menor.' };
    } else if (f1 && f1.dificuldade >= 5) {
      saida[ex.nome] = { ...base, cargaSugerida: atual, acao: 'manter', motivo: 'Ficou no limite: repita a carga até ficar mais tranquilo.' };
    } else if (f1 && f1.parcial) {
      saida[ex.nome] = { ...base, cargaSugerida: atual, acao: 'manter', motivo: 'Você encerrou antes do fim: repita a carga.' };
    } else if (completou && leve) {
      saida[ex.nome] = { ...base, cargaSugerida: atual, acao: 'manter', motivo: 'Semana leve: mantenha a carga.' };
    } else if (completou && !(f1 && f1.dificuldade === 4)) {
      let sobe = arred5(Math.max(atual + 1, atual * (f1 && f1.dificuldade <= 2 ? 1.075 : 1.05)));
      const motivoSobe = `Você fechou todas as séries${ex.faixa ? ' no topo da faixa' : ''}${f1 && f1.dificuldade <= 2 ? ' e achou fácil' : ''}: dá para subir.`;
      const faltam = historicoMinimo - (ultima.sessoes == null ? historicoMinimo : ultima.sessoes);
      // Teto: o salto não passa de tetoSalto% da carga atual (de 0,5 em 0,5 kg, para baixo).
      const limite = tetoSalto ? Math.floor((atual * (1 + tetoSalto / 100)) * 2) / 2 : null;
      if (faltam > 0) {
        saida[ex.nome] = { ...base, cargaSugerida: atual, acao: 'manter', motivo: `${faltam === 1 ? 'Falta 1 treino' : `Faltam ${faltam} treinos`} com este exercício para o app sugerir aumento: repita a carga.` };
      } else if (limite !== null && limite <= atual) {
        saida[ex.nome] = { ...base, cargaSugerida: atual, acao: 'manter', motivo: `O menor aumento passaria do teto de ${tetoSalto}% que você definiu: repita a carga.` };
      } else if (limite !== null && sobe > limite) {
        saida[ex.nome] = { ...base, cargaSugerida: limite, acao: 'subir', motivo: `${motivoSobe} Aumento limitado ao teto de ${tetoSalto}%.` };
      } else {
        saida[ex.nome] = { ...base, cargaSugerida: sobe, acao: 'subir', motivo: motivoSobe };
      }
    }
  }
  return saida;
}

// ---------- recomendação ----------

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const nivelValido = (n) => (NIVEIS.includes(n) ? n : 'iniciante');

// Escolhe a periodização pelo perfil. Devolve a recomendada, as alternativas e o porquê.
function recomendarModelo({ objetivo, nivel, dias, idade, pausa, restricoes, tipo, modalidade, conservador = false } = {}) {
  const nv = nivelValido(nivel);
  const freq = limitar(inteiro(dias) || 3, 1, 7);
  const motivos = [];
  let escolha;
  if (tipo && MODELOS[tipo]) {
    escolha = tipo;
    motivos.push(`Você escolheu ${MODELOS[tipo].nome}.`);
    if (objetivo && !MODELOS[tipo].objetivos.includes(objetivo)) motivos.push('Atenção: este tipo costuma ser usado para outros objetivos; confira se combina com o aluno.');
  } else if (modalidade === 'jovens' || (idade && idade > 0 && idade < 18)) {
    escolha = 'jovens_desenvolvimento';
    motivos.push(modalidade !== 'jovens' ? 'Menor de 18 anos: técnica primeiro, com o esforço sempre na reserva.' : 'Crianças e jovens: técnica primeiro, com o esforço sempre na reserva.');
  } else if (modalidade === 'taf' && !pausa) {
    escolha = 'taf_preparacao';
    motivos.push('Concurso com teste físico: adapta às provas do edital, faz simulados e termina com polimento.');
  } else if (modalidade === 'performance' && !pausa) {
    escolha = nv !== 'iniciante' && objetivo === 'forca' ? 'performance_potencia' : 'performance_macrociclo';
    motivos.push(escolha === 'performance_potencia' ? 'Atleta com foco em força: força-base, depois conversão em potência e realização.' : 'Atleta: o macrociclo organiza a temporada em fases, da base à competição.');
  } else if (modalidade === 'idosos' && !pausa) {
    escolha = nv === 'iniciante' ? 'saude_longevidade' : 'idosos_forca_potencia';
    motivos.push(nv === 'iniciante' ? 'Idoso iniciante: primeiro o hábito e a segurança, com esforço confortável.' : 'Idoso que já treina: força, equilíbrio e potência com carga moderada.');
  } else if (modalidade && ESPORTIVAS.includes(modalidade) && !pausa && nv !== 'iniciante' && freq <= 4) {
    escolha = 'preparacao_esportiva';
    motivos.push(`${nomeDa(modalidade)}: a preparação por fases (base, força específica e período competitivo) combina com a modalidade.`);
  } else if (pausa) {
    escolha = 'retorno';
    motivos.push('Ficou um tempo sem treinar: recomeçar mais leve evita dor e lesão.');
  } else if (objetivo === 'saude' || (idade && idade >= 60) || ((conservador || (restricoes && restricoes.length)) && nv === 'iniciante')) {
    escolha = 'saude_longevidade';
    motivos.push(idade && idade >= 60 ? 'Acima dos 60 anos o foco é força funcional com segurança.' : objetivo === 'saude' ? 'Objetivo de saúde: esforço confortável e constância.' : 'Há restrições: esforço conservador.');
  } else if (objetivo === 'emagrecimento' || objetivo === 'condicionamento') {
    escolha = nv === 'iniciante' && objetivo === 'emagrecimento' ? 'progressao_simples' : 'condicionamento_circuito';
    motivos.push(escolha === 'progressao_simples' ? 'Iniciante: aprender o movimento e ganhar força já acelera o gasto energético.' : 'Circuito com descanso curto eleva o gasto e o condicionamento.');
  } else if (nv === 'iniciante') {
    escolha = 'progressao_simples';
    motivos.push('Nível iniciante: a progressão simples é a mais segura e a mais fácil de acompanhar.');
  } else if (objetivo === 'forca') {
    escolha = nv === 'avancado' && freq >= 3 ? 'forca_ondas' : freq >= 3 ? 'ondulatoria_diaria' : 'linear_classica';
    motivos.push(escolha === 'forca_ondas' ? 'Avançado com foco em força: ondas permitem picos e descarga.' : escolha === 'ondulatoria_diaria' ? 'Variar a intensidade na semana mantém o estímulo sem trocar tudo.' : 'Com poucos dias por semana, fases lineares são mais simples.');
  } else {
    escolha = freq >= 4 || nv === 'avancado' ? 'volume_progressivo' : 'ondulatoria_diaria';
    motivos.push(escolha === 'volume_progressivo' ? 'Hipertrofia com boa frequência: subir o volume por fases e descarregar rende mais.' : 'Com 3 dias por semana, alternar pesado, médio e leve distribui bem o estímulo.');
  }
  const m = MODELOS[escolha];
  if (!m.niveis.includes(nv)) motivos.push('Atenção: este modelo foi pensado para outros níveis; revise antes de atribuir.');
  if (freq < m.diasSemana[0] || freq > m.diasSemana[1]) motivos.push(`Atenção: o modelo funciona melhor com ${m.diasSemana[0]} a ${m.diasSemana[1]} treinos por semana.`);
  const alternativas = lista()
    .filter((x) => x.chave !== escolha && x.niveis.includes(nv) && (!PUBLICO_DO_MODELO[x.chave] || PUBLICO_DO_MODELO[x.chave] === modalidade) && (x.chave === 'retorno' || x.objetivos.includes(objetivo) || objetivo == null))
    .map((x) => x.chave);
  return { modelo: escolha, motivos, alternativas };
}

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Ordena os treinos da biblioteca pelo perfil: objetivo, nível, número de dias, local e restrições.
// Focos opcionais do personal ao escolher o modelo: palavras do nome do treino que combinam com cada um.
const FOCOS_TREINO = {
  feminino: { rotulo: 'Feminino', palavras: ['feminino'] },
  gluteo: { rotulo: 'Glúteos', palavras: ['gluteos em foco', 'gluteos em casa', 'gluteos e pernas', 'feminino'] },
  abdomen: { rotulo: 'Abdômen e core', palavras: ['abdomen e core', 'core e lombar'] },
  peito: { rotulo: 'Peitoral', palavras: ['peitoral em foco', 'phul', 'phat'] },
  costas: { rotulo: 'Costas', palavras: ['costas em foco', 'costas e postura', 'phul', 'phat'] },
  implementos: { rotulo: 'Funcional com implementos', palavras: ['implementos', 'kettlebell', 'suspensao'] },
  hyrox: { rotulo: 'Hyrox', palavras: ['hyrox'] },
  endurance: { rotulo: 'Endurance', palavras: ['endurance', 'base aerobica'] },
};

// Quanto dura um treino da biblioteca, em média: cerca de 8 minutos por exercício (séries e descanso), sem contar mobilidade e alongamento.
const MIN_POR_EXERCICIO = 8;
function minutosEstimados(t) {
  const dias = (t.dias || []).filter((d) => Array.isArray(d && d.exercicios));
  if (!dias.length) return null;
  const qtd = dias.map((d) => d.exercicios.filter((e) => !e.tipoComplemento).length);
  return Math.round((qtd.reduce((a, b) => a + b, 0) / qtd.length) * MIN_POR_EXERCICIO);
}

// Cuidados com uma região do corpo: palavras do nome do treino que mostram que ele foi pensado para ela.
const CUIDADOS_TREINO = {
  joelho: { palavras: ['joelho'], pontos: 4, porque: 'protege os joelhos' },
  lombar: { palavras: ['lombar', 'postura', 'hernia'], pontos: 4, porque: 'cuida da lombar' },
  ombro: { palavras: ['ombro'], pontos: 3, porque: 'cuida dos ombros' },
  quadril: { palavras: ['quadril'], pontos: 4, porque: 'cuida do quadril' },
  punho: { palavras: ['punho', 'cotovelo'], pontos: 4, porque: 'poupa punho e cotovelo' },
  tornozelo: { palavras: ['tornozelo'], pontos: 4, porque: 'poupa tornozelo e pés' },
  pescoco: { palavras: ['pescoco', 'trapezio'], pontos: 4, porque: 'alivia pescoço e trapézio' },
};

// Treinos feitos para uma situação específica: só sobem para quem está nela e descem para os demais (não são para todo mundo).
// Gestante, osteoporose (e 60 anos ou mais), hérnia, pressão alta e diabetes, retorno de pausa e pós-cirurgia.
const TREINOS_ESPECIAIS = [
  { palavras: ['gestante'], porque: 'feito para gestante', vale: (a) => a.condicoes.includes('gestante') },
  { palavras: ['osteoporose', 'maturidade ativa'], porque: 'feito para osteoporose e 60 anos ou mais', vale: (a) => a.condicoes.includes('osteoporose') || a.idade >= 60 },
  { palavras: ['hernia de disco'], porque: 'feito para hérnia de disco', vale: (a) => a.condicoes.includes('hernia') },
  { palavras: ['pressao alta e diabetes'], porque: 'feito para pressão alta e diabetes', vale: (a) => ['hipertensao', 'diabetes', 'cardiopatia'].some((c) => a.condicoes.includes(c)) },
  { palavras: ['retorno apos pausa'], porque: 'feito para retomar depois de uma pausa', vale: (a) => a.pausa || a.condicoes.includes('cirurgia') },
  { palavras: ['jovens:', 'jovens atletas:'], porque: 'feito para crianças e jovens', vale: (a) => a.modalidade === 'jovens' || (a.idade > 0 && a.idade < 18) },
  { palavras: ['idosos:'], porque: 'feito para 60 anos ou mais', vale: (a) => a.modalidade === 'idosos' || a.idade >= 60 },
];

function rankearTreinos(templates, { objetivo, nivel, dias, local, restricoes = [], modalidade = 'musculacao', foco = null, genero = null, minutos = null, pausa = false, condicoes = [], idade = null } = {}) {
  const freq = inteiro(dias) || 3;
  const pesos = (restricoes || []).map(semAcento);
  const aluno = { condicoes: (condicoes || []).map(semAcento), pausa: !!pausa, idade: Number(idade) || 0, modalidade };
  const out = [];
  for (const t of templates || []) {
    const nome = semAcento(t.nome);
    const nDias = (t.dias || []).length || 1;
    let pontos = 0;
    const porque = [];
    if (objetivo && t.objetivo === objetivo) { pontos += 4; porque.push('objetivo igual'); }
    if (nivel && t.nivel === nivel) { pontos += 3; porque.push('mesmo nível'); }
    const dif = Math.abs(nDias - freq);
    if (dif === 0) { pontos += 4; porque.push(`${nDias} treinos por semana`); } else pontos -= dif * 2;
    // A modalidade escolhida pelo personal manda: treino da mesma modalidade sobe, de outra desce (funcional e calistenia são parentes).
    if (modalidade && t.modalidade) {
      if (t.modalidade === modalidade) { pontos += 6; porque.push('é da modalidade escolhida'); }
      else if (PARENTES[modalidade] && PARENTES[modalidade].includes(t.modalidade)) pontos -= 1;
      else pontos -= 8;
    }
    if (local === 'casa') { if (nome.includes('casa')) { pontos += 3; porque.push('feito para casa'); } else if (nome.includes('maquina')) pontos -= 3; }
    if (local === 'maquinas') { if (nome.includes('maquina')) { pontos += 3; porque.push('só máquinas'); } if (nome.includes('casa')) pontos -= 3; }
    for (const [regiao, c] of Object.entries(CUIDADOS_TREINO)) {
      if (!c.palavras.some((p) => nome.includes(p))) continue;
      if (pesos.includes(regiao)) { pontos += c.pontos; porque.push(c.porque); } else pontos -= 2;
    }
    for (const e of TREINOS_ESPECIAIS) {
      if (!e.palavras.some((p) => nome.includes(p))) continue;
      if (e.vale(aluno)) { pontos += 8; porque.push(e.porque); } else pontos -= 6;
    }
    const f = foco && Object.prototype.hasOwnProperty.call(FOCOS_TREINO, foco) ? FOCOS_TREINO[foco] : null;
    if (f && f.palavras.some((p) => nome.includes(p))) { pontos += 7; porque.push(`foco: ${f.rotulo.toLowerCase()}`); }
    if (genero === 'feminino' && nome.includes('feminino')) { pontos += 2; porque.push('pensado para o público feminino'); }
    // Tempo que o aluno tem por treino: o que cabe sobe, o que estoura desce.
    const duracao = minutos ? minutosEstimados(t) : null;
    if (duracao) {
      if (duracao <= minutos) { pontos += 2; porque.push(`cabe em ${minutos} min`); } else if (duracao > minutos * 1.25) { pontos -= 3; porque.push(`pode passar de ${minutos} min`); }
    }
    out.push({ id: t.id, nome: t.nome, pontos, porque, dias: nDias, nivel: t.nivel || null, objetivo: t.objetivo || null });
  }
  return out.sort((a, b) => b.pontos - a.pontos).slice(0, 6);
}

// ---------- treino curto ----------

// Versão de ~20 minutos do treino de hoje: os quatro primeiros exercícios, com no máximo 3 séries nos dois
// principais e 2 nos demais. Só vale para hoje (o programa não muda).
function versaoCurta(treino) {
  // O treino curto é só o treino: sem mobilidade, alongamento e cardio (quem tem pouco tempo vai direto ao principal).
  const exs = (treino.exercicios || []).filter((e) => !e.tipoComplemento).slice(0, 4).map((e, i) => {
    const tempo = emTempoOuDistancia(e.nome);
    const maxSeries = tempo ? (e.series || []).length : i < 2 ? 3 : 2;
    return { ...e, atual: i === 0, series: (e.series || []).slice(0, Math.max(1, maxSeries)).map((s) => ({ ...s, feita: false })) };
  });
  return { ...treino, exercicios: exs, curto: true };
}

module.exports = {
  MODELOS, lista, gerarSemanas, sanitizarPeriodizacao, sanitizarSemana, calcularSemana, aplicarPrescricao, resumoParaAluno,
  sugerirCargas, recomendarModelo, rankearTreinos, FOCOS_TREINO, versaoCurta, emTempoOuDistancia, ROTULO_TIPO, MAX_SEMANAS, MIN_SEMANAS,
  gerarCiclo, aplicarVariaveis, lerVariaveis, resumoCiclo, faseDoAluno, porqueSugerido, publico, FAMILIAS, FOCOS_REPS, INTERVALOS_LEVE,
};
