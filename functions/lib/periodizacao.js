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

const MAX_SEMANAS = 16;
const MIN_SEMANAS = 3;
const DIA_MS = 24 * 60 * 60 * 1000;
const TIPOS = ['base', 'progressao', 'pico', 'leve'];
const AJUSTES = ['automatico', 'aprovar'];

const ROTULO_TIPO = { base: 'Adaptação', progressao: 'Progressão', pico: 'Pico', leve: 'Semana leve' };

const limitar = (n, min, max) => Math.min(max, Math.max(min, n));
const arred5 = (n) => Math.round(n * 2) / 2; // de 0,5 em 0,5 kg
const inteiro = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);

// Exercícios medidos em tempo ou distância não entram na prescrição de repetições.
const emTempoOuDistancia = (nome) => /\((minutos|segundos|metros)\)/i.test(String(nome || ''));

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
};

const lista = () => Object.values(MODELOS);

// ---------- montar e validar ----------

function gerarSemanas(chave, semanas) {
  const m = MODELOS[chave];
  if (!m) return [];
  const total = limitar(inteiro(semanas) || m.semanasPadrao, MIN_SEMANAS, MAX_SEMANAS);
  return m.gerar(total).map((s, i) => ({ ...s, n: i + 1 }));
}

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
  return {
    modelo: MODELOS[p.modelo] ? p.modelo : 'personalizada',
    nome: String(p.nome || (MODELOS[p.modelo] && MODELOS[p.modelo].nome) || 'Periodização personalizada').trim().slice(0, 80),
    inicio,
    sessoesPorSemana: freq != null && freq >= 1 && freq <= 7 ? freq : null,
    ajuste: AJUSTES.includes(p.ajuste) ? p.ajuste : 'automatico',
    semanas,
    aprovados: (existente && existente.aprovados) || {},
    dispensados: (existente && existente.dispensados) || {},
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
  const parado = ultima != null ? Math.floor((agora - ultima) / DIA_MS) : Math.floor((agora - (Date.parse(periodizacao.inicio) || agora)) / DIA_MS);
  const pausaAgora = ultima != null && agora - ultima >= 14 * DIA_MS;
  const retorno = pausaAgora || (retornoDesde != null && sessoesDepoisDaPausa < 3);
  const fim = w >= total;
  return { indice: Math.min(w, Math.max(0, total - 1)), total, fim, retorno, diasParado: parado, sessoesNaSemana: n, metaSessoes: meta, atrasado: parado >= 8 && !retorno };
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
    if (emTempoOuDistancia(e.nome)) return e;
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
    return { ...e, series, faixa: f || undefined, rir: ef.rir != null ? ef.rir : undefined };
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
    sessoesNaSemana: estado.sessoesNaSemana,
    metaSessoes: estado.metaSessoes,
  };
}

// ---------- ajuste de carga pelo feedback ----------

// ultimas: { [nome]: { series: [{ serie, reps, carga }], melhor: { carga } } }
// feedbacks: { [nome]: [mais novo, ...] } com { dificuldade 1-5, dor, dor_local, parcial, sessao_id }
// Devolve { [nome]: { cargaAtual, cargaSugerida, acao: 'subir'|'manter'|'reduzir'|'trocar', motivo, sessaoId } }
function sugerirCargas({ exercicios, ultimas, feedbacks = {}, leve = false }) {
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
      const sobe = arred5(Math.max(atual + 1, atual * (f1 && f1.dificuldade <= 2 ? 1.075 : 1.05)));
      saida[ex.nome] = { ...base, cargaSugerida: sobe, acao: 'subir', motivo: `Você fechou todas as séries${ex.faixa ? ' no topo da faixa' : ''}${f1 && f1.dificuldade <= 2 ? ' e achou fácil' : ''}: dá para subir.` };
    }
  }
  return saida;
}

// ---------- recomendação ----------

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const nivelValido = (n) => (NIVEIS.includes(n) ? n : 'iniciante');

// Escolhe a periodização pelo perfil. Devolve a recomendada, as alternativas e o porquê.
function recomendarModelo({ objetivo, nivel, dias, idade, pausa, restricoes } = {}) {
  const nv = nivelValido(nivel);
  const freq = limitar(inteiro(dias) || 3, 1, 7);
  const motivos = [];
  let escolha;
  if (pausa) {
    escolha = 'retorno';
    motivos.push('Ficou um tempo sem treinar: recomeçar mais leve evita dor e lesão.');
  } else if (objetivo === 'saude' || (idade && idade >= 60) || (restricoes && restricoes.length && nv === 'iniciante')) {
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
    .filter((x) => x.chave !== escolha && x.niveis.includes(nv) && (x.chave === 'retorno' || x.objetivos.includes(objetivo) || objetivo == null))
    .map((x) => x.chave);
  return { modelo: escolha, motivos, alternativas };
}

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Ordena os treinos da biblioteca pelo perfil: objetivo, nível, número de dias, local e restrições.
function rankearTreinos(templates, { objetivo, nivel, dias, local, restricoes = [], modalidade = 'musculacao' } = {}) {
  const freq = inteiro(dias) || 3;
  const pesos = (restricoes || []).map(semAcento);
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
    if (modalidade && t.modalidade === modalidade) pontos += 1;
    else if (modalidade === 'musculacao' && t.modalidade && t.modalidade !== 'musculacao' && t.modalidade !== 'funcional') pontos -= 6;
    if (local === 'casa') { if (nome.includes('casa')) { pontos += 3; porque.push('feito para casa'); } else if (nome.includes('maquina')) pontos -= 3; }
    if (local === 'maquinas') { if (nome.includes('maquina')) { pontos += 3; porque.push('só máquinas'); } if (nome.includes('casa')) pontos -= 3; }
    if (pesos.includes('joelho') && nome.includes('joelho')) { pontos += 4; porque.push('protege os joelhos'); }
    if (pesos.includes('lombar') && (nome.includes('lombar') || nome.includes('postura'))) { pontos += 4; porque.push('cuida da lombar'); }
    if (pesos.includes('ombro') && nome.includes('ombro')) { pontos += 3; porque.push('cuida dos ombros'); }
    out.push({ id: t.id, nome: t.nome, pontos, porque, dias: nDias, nivel: t.nivel || null, objetivo: t.objetivo || null });
  }
  return out.sort((a, b) => b.pontos - a.pontos).slice(0, 6);
}

// ---------- treino curto ----------

// Versão de ~20 minutos do treino de hoje: os quatro primeiros exercícios, com no máximo 3 séries nos dois
// principais e 2 nos demais. Só vale para hoje (o programa não muda).
function versaoCurta(treino) {
  const exs = (treino.exercicios || []).slice(0, 4).map((e, i) => {
    const tempo = emTempoOuDistancia(e.nome);
    const maxSeries = tempo ? (e.series || []).length : i < 2 ? 3 : 2;
    return { ...e, atual: i === 0, series: (e.series || []).slice(0, Math.max(1, maxSeries)).map((s) => ({ ...s, feita: false })) };
  });
  return { ...treino, exercicios: exs, curto: true };
}

module.exports = {
  MODELOS, lista, gerarSemanas, sanitizarPeriodizacao, sanitizarSemana, calcularSemana, aplicarPrescricao, resumoParaAluno,
  sugerirCargas, recomendarModelo, rankearTreinos, versaoCurta, emTempoOuDistancia, ROTULO_TIPO, MAX_SEMANAS, MIN_SEMANAS,
};
