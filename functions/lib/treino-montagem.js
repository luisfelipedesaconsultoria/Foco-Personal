// Monta o treino de musculação do zero para um aluno (sem partir de um modelo pronto), a partir do perfil completo: objetivo, nível, dias por semana,
// tempo por treino, local, cuidados de saúde, idade e foco. O personal muda qualquer variável com um toque (divisão, volume, ênfase, tempo, trocar exercícios)
// e o treino é refeito. Contas puras, sem banco: a mesma entrada dá sempre o mesmo treino.
//
// O que o motor decide, nesta ordem:
//   1. Volume semanal por grupo muscular (séries duras): sobe com o nível e muda com o objetivo (Schoenfeld, Ogborn e Krieger, 2017: mais séries semanais,
//      mais hipertrofia, com retorno decrescente; ACSM, 2009: iniciante começa com poucas séries por grupo). Ênfase e foco do personal somam; idade, pausa,
//      cuidados e "menos volume" tiram.
//   2. Divisão dos dias (corpo todo, superiores e inferiores, empurrar-puxar-pernas): a que deixa cada músculo trabalhar duas vezes por semana quando os dias
//      permitem (Schoenfeld, Ogborn e Krieger, 2016: frequência de 2x por semana supera 1x na hipertrofia).
//   3. Exercícios: da biblioteca do app, pelo local (academia, máquinas, casa), pelo nível, sem os que sobrecarregam a região de cuidado do aluno
//      (lib/adaptacao.js), o principal (composto) primeiro. Iniciante repete os mesmos exercícios nos dias (aprende o movimento); os demais variam.
//   4. Séries, repetições e descanso do objetivo e do nível; depois o ajuste ao tempo por treino: tira séries e exercícios de menor prioridade até caber.

const { POOLS: POOLS_PRONTOS, TIPO, OBJETIVOS, NIVEIS } = require('./catalogo/programas-musculacao');
const { AMPLIACAO } = require('./catalogo/pools-biblioteca');
const { riscosDoExercicio } = require('./adaptacao');
const { unidadeDoNome } = require('./unidades');

// As listas do motor: as dos programas prontos (que não mudam) e, no fim de cada uma, os exercícios da biblioteca revisada.
const POOLS = Object.fromEntries(Object.entries(POOLS_PRONTOS).map(([chave, niveis]) => [chave, niveis.map((lista, i) => [...lista, ...((AMPLIACAO[chave] || [])[i] || []).filter((n) => !lista.includes(n))])]));

const OBJETIVOS_MONTAVEIS = ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude'];
const MODALIDADES_MONTAVEIS = ['musculacao', 'ambos', 'idosos', 'jovens'];
const LOCAIS = ['academia', 'maquinas', 'casa'];
const MINUTOS = [30, 45, 60, 75, 90];
const VOLUMES = ['menos', 'padrao', 'mais'];
const FATOR_VOLUME = { menos: 0.75, padrao: 1, mais: 1.25 };
const AQUECIMENTO_MIN = 5;
const TEMPO_SERIE_MIN = 0.8; // execução de uma série, em minutos
const TROCA_MIN = 1; // ajustar carga e trocar de aparelho, por exercício
const MAX_SERIES_POR_EXERCICIO = 5;
const MAX_SERIES_POR_GRUPO_NO_DIA = 10;

const GRUPOS = {
  peito: { nome: 'Peito', grande: true },
  costas: { nome: 'Costas', grande: true },
  ombros: { nome: 'Ombros', grande: false },
  biceps: { nome: 'Bíceps', grande: false },
  triceps: { nome: 'Tríceps', grande: false },
  quadriceps: { nome: 'Quadríceps', grande: true },
  posteriores: { nome: 'Posteriores da coxa', grande: true },
  gluteos: { nome: 'Glúteos', grande: true },
  panturrilha: { nome: 'Panturrilha', grande: false },
  abdomen: { nome: 'Abdômen e core', grande: false },
};
const IDS_GRUPOS = Object.keys(GRUPOS);

// Séries semanais por grupo (grande, pequeno) por nível, no hipertrofia; os outros objetivos aplicam um fator.
const SERIES_BASE = { iniciante: [8, 6], intermediario: [12, 9], avancado: [16, 12] };
const FATOR_OBJETIVO = { hipertrofia: 1, forca: 0.75, emagrecimento: 0.7, condicionamento: 0.65, saude: 0.6 };

// Cada grupo: as vagas de exercício do dia, [pool da biblioteca, tipo] na ordem de importância, por local.
const VAGAS = {
  academia: {
    peito: [['PEITO_COMP', 'C'], ['PEITO_COMP', 'S'], ['PEITO_ISO', 'I']],
    costas: [['COSTAS_VERT', 'C'], ['COSTAS_HORIZ', 'S'], ['COSTAS_ISO', 'I']],
    ombros: [['OMBRO_COMP', 'C'], ['OMBRO_LAT', 'I'], ['OMBRO_POST', 'I']],
    biceps: [['BICEPS', 'I'], ['BICEPS', 'I']],
    triceps: [['TRICEPS', 'I'], ['TRICEPS', 'I']],
    quadriceps: [['QUAD_COMP', 'C'], ['PERNA_UNI', 'S'], ['QUAD_ISO', 'I']],
    posteriores: [['POST_COMP', 'S'], ['POST_ISO', 'I']],
    gluteos: [['GLU_COMP', 'C'], ['GLU_ISO', 'I']],
    panturrilha: [['PANT', 'I']],
    abdomen: [['ABS', 'A'], ['CORE', 'A']],
  },
  maquinas: {
    peito: [['PEITO_MAQ', 'C'], ['PEITO_MAQ', 'S'], ['PEITO_ISO', 'I']],
    costas: [['COSTAS_MAQ_V', 'C'], ['COSTAS_MAQ_H', 'S'], ['COSTAS_ISO', 'I']],
    ombros: [['OMBRO_MAQ', 'C'], ['OMBRO_MAQ', 'I'], ['OMBRO_POST', 'I']],
    biceps: [['BICEPS_MAQ', 'I'], ['BICEPS_MAQ', 'I']],
    triceps: [['TRICEPS_MAQ', 'I'], ['TRICEPS_MAQ', 'I']],
    quadriceps: [['QUAD_MAQ', 'C'], ['QUAD_ISO', 'I'], ['QUAD_MAQ', 'S']],
    posteriores: [['POST_MAQ', 'S'], ['POST_MAQ', 'I']],
    gluteos: [['GLU_MAQ', 'C'], ['GLU_MAQ', 'I']],
    panturrilha: [['PANT_MAQ', 'I']],
    abdomen: [['ABS_MAQ', 'A'], ['CORE', 'A']],
  },
  casa: {
    peito: [['PEITO_CASA', 'C'], ['PEITO_CASA', 'S'], ['PEITO_CASA', 'I']],
    costas: [['COSTAS_CASA', 'C'], ['COSTAS_CASA', 'S'], ['COSTAS_CASA', 'I']],
    ombros: [['OMBRO_CASA', 'C'], ['OMBRO_CASA', 'I'], ['OMBRO_CASA', 'I']],
    biceps: [['BRACO_CASA', 'I'], ['BRACO_CASA', 'I']],
    triceps: [['BRACO_CASA', 'I'], ['BRACO_CASA', 'I']],
    quadriceps: [['PERNA_CASA', 'C'], ['PERNA_CASA', 'S'], ['PERNA_CASA', 'I']],
    posteriores: [['POST_CASA', 'S'], ['POST_CASA', 'I']],
    gluteos: [['GLU_CASA', 'C'], ['GLU_CASA', 'I']],
    panturrilha: [['PANT', 'I']],
    abdomen: [['ABS', 'A'], ['CORE', 'A']],
  },
};

// Os dias de cada divisão: o nome do dia e os grupos que ele treina.
const U = ['peito', 'costas', 'ombros', 'biceps', 'triceps'];
const L = ['quadriceps', 'posteriores', 'gluteos', 'panturrilha', 'abdomen'];
const P = ['peito', 'ombros', 'triceps'];
const PU = ['costas', 'biceps', 'abdomen'];
const LEG = ['quadriceps', 'posteriores', 'gluteos', 'panturrilha'];
const FBA = ['quadriceps', 'posteriores', 'peito', 'costas', 'ombros', 'abdomen'];
const FBB = ['gluteos', 'posteriores', 'costas', 'peito', 'biceps', 'triceps', 'panturrilha'];
const FBC = ['quadriceps', 'gluteos', 'ombros', 'costas', 'peito', 'triceps', 'biceps', 'abdomen', 'panturrilha'];
const DIVISOES = {
  fb1: { nome: 'Corpo todo (1 treino)', texto: 'Um treino com os grandes grupos musculares.', dias: [['Treino único · Corpo todo', ['quadriceps', 'posteriores', 'peito', 'costas', 'ombros', 'abdomen']]] },
  fb2: { nome: 'Corpo todo 2x', texto: 'Dois treinos de corpo inteiro: cada músculo trabalha uma ou duas vezes.', dias: [['Treino A · Corpo todo', ['quadriceps', 'posteriores', 'peito', 'costas', 'ombros', 'abdomen']], ['Treino B · Corpo todo', ['quadriceps', 'gluteos', 'peito', 'costas', 'biceps', 'triceps', 'panturrilha']]] },
  ul2: { nome: 'Superiores e inferiores 2x', texto: 'Um dia de superiores e um de inferiores.', dias: [['Superiores', U], ['Inferiores', L]] },
  fb3: { nome: 'Corpo todo 3x', texto: 'Três treinos de corpo inteiro em dias alternados: cada músculo trabalha duas ou três vezes por semana.', dias: [['Treino A · Corpo todo', FBA], ['Treino B · Corpo todo', FBB], ['Treino C · Corpo todo', FBC]] },
  ulf3: { nome: 'Superiores, inferiores e corpo todo', texto: 'Superiores, inferiores e um treino de corpo inteiro: boa frequência com 3 dias.', dias: [['Superiores', U], ['Inferiores', L], ['Corpo todo', FBC]] },
  ppl3: { nome: 'Empurrar, puxar e pernas (3x)', texto: 'Push, pull e legs em sequência: cada músculo uma vez por semana, com mais volume por treino.', dias: [['Push · Empurrar', P], ['Pull · Puxar', PU], ['Legs · Pernas', [...LEG, 'abdomen']]] },
  ul4: { nome: 'Superiores e inferiores 4x', texto: 'Superiores, inferiores, superiores, inferiores: cada músculo trabalha duas vezes por semana.', dias: [['Superiores A', U], ['Inferiores A', L], ['Superiores B', U], ['Inferiores B', L]] },
  pplf4: { nome: 'Empurrar, puxar, pernas e corpo todo', texto: 'Push, pull, legs e um treino de corpo todo para repetir os grupos pequenos.', dias: [['Push · Empurrar', P], ['Pull · Puxar', PU], ['Legs · Pernas', [...LEG, 'abdomen']], ['Corpo todo', FBC]] },
  pplul5: { nome: 'Empurrar, puxar, pernas, superiores e inferiores', texto: 'Cinco treinos: push, pull e legs, mais superiores e inferiores: boa frequência com muito volume.', dias: [['Push · Empurrar', P], ['Pull · Puxar', PU], ['Legs · Pernas', LEG], ['Superiores', U], ['Inferiores', L]] },
  ppl6: { nome: 'Empurrar, puxar e pernas 2x', texto: 'Push, pull e legs duas vezes por semana: cada músculo trabalha duas vezes, com treinos curtos e focados.', dias: [['Push A', P], ['Pull A', PU], ['Legs A', LEG], ['Push B', P], ['Pull B', PU], ['Legs B', [...LEG, 'abdomen']]] },
};
const DIVISOES_POR_DIAS = { 1: ['fb1'], 2: ['fb2', 'ul2'], 3: ['fb3', 'ulf3', 'ppl3'], 4: ['ul4', 'pplf4'], 5: ['pplul5'], 6: ['ppl6'] };

const FOCO_PARA_GRUPO = { gluteo: ['gluteos'], feminino: ['gluteos'], abdomen: ['abdomen'], peito: ['peito'], costas: ['costas'] };
const CONDICAO_PARA_REGIAO = { hernia: 'lombar', osteoporose: 'lombar' };

const limitar = (n, a, b) => Math.min(b, Math.max(a, n));
const emSegundos = (nome) => unidadeDoNome(nome) === 'seg';
const arred = (n) => Math.round(n);

// A divisão que o sistema indica: a melhor para o nível e o objetivo com esses dias.
function divisaoSugerida(dias, nivel, objetivo) {
  const opcoes = DIVISOES_POR_DIAS[dias] || DIVISOES_POR_DIAS[3];
  if (dias === 3) return nivel === 'iniciante' || objetivo !== 'hipertrofia' ? 'fb3' : 'ulf3';
  if (dias === 2) return nivel === 'iniciante' || objetivo !== 'hipertrofia' ? 'fb2' : 'ul2';
  if (dias === 4 && nivel === 'avancado' && objetivo === 'hipertrofia') return 'pplf4';
  return opcoes[0];
}

// Séries semanais de cada grupo, com os fatores do perfil. Devolve { grupo: séries } e os motivos de cada ajuste.
function volumeSemanal({ objetivo, nivel, volume, enfase, idade, pausa, conservador, modalidade }, motivos) {
  const [grande, pequeno] = SERIES_BASE[nivel];
  let fator = FATOR_OBJETIVO[objetivo] * FATOR_VOLUME[volume];
  if (idade && idade >= 60) { fator *= 0.8; motivos.push('60 anos ou mais: volume 20% menor, com mais tempo de recuperação entre os treinos.'); }
  if (modalidade === 'idosos' || modalidade === 'jovens') fator *= 0.8;
  if (pausa) { fator *= 0.7; motivos.push('Voltando de uma pausa: volume 30% menor nas primeiras semanas.'); }
  if (conservador) { fator *= 0.85; motivos.push('Esforço conservador: volume 15% menor.'); }
  const saida = {};
  for (const g of IDS_GRUPOS) {
    let s = (GRUPOS[g].grande ? grande : pequeno) * fator;
    if (enfase.includes(g)) s *= 1.35;
    saida[g] = Math.max(2, arred(s));
  }
  return saida;
}

// Escolhe o exercício da vaga: o primeiro da lista do nível que não repete no dia e não pesa na região de cuidado.
function escolherExercicio(chave, nivelIdx, desloc, usados, regioes) {
  const lista = POOLS[chave][nivelIdx];
  for (let i = 0; i < lista.length; i += 1) {
    const nome = lista[(desloc + i) % lista.length];
    if (usados.has(nome) || riscosDoExercicio(nome, regioes).length) continue;
    return nome;
  }
  return null;
}

// Repetições e descanso do exercício, pelo objetivo e pelo nível (as mesmas tabelas dos programas da biblioteca).
function prescricao(nome, tipo, objetivo, nivelIdx) {
  const esq = OBJETIVOS[objetivo].esq[nivelIdx];
  const [, reps] = esq[tipo] || esq.S;
  const base = [30, 40, 50][nivelIdx];
  return { reps: emSegundos(nome) ? base : reps, descanso: esq.descanso[tipo] || esq.descanso.S };
}

const minutosDoExercicio = (e) => e.series.length * (TEMPO_SERIE_MIN + e.descanso / 60) + TROCA_MIN;
const minutosDoDia = (exs) => AQUECIMENTO_MIN + exs.reduce((t, e) => t + minutosDoExercicio(e), 0);
const PRIORIDADE = { C: 4, S: 3, I: 2, A: 1 };

// Ajusta o dia ao tempo: tira uma série (até 2 por exercício) do que menos importa; se ainda passar, tira o exercício de menor prioridade.
function caberNoTempo(exs, limite) {
  let ajustou = false;
  const valor = (e) => PRIORIDADE[e.tipo] + (e.enfase ? 2 : 0);
  while (minutosDoDia(exs) > limite) {
    const comSerie = exs.filter((e) => e.series.length > 2).sort((a, b) => valor(a) - valor(b) || b.series.length - a.series.length);
    if (comSerie.length) {
      comSerie[0].series.pop();
      ajustou = true;
      continue;
    }
    if (exs.length <= 3) break;
    const sai = [...exs].sort((a, b) => valor(a) - valor(b))[0];
    exs.splice(exs.indexOf(sai), 1);
    ajustou = true;
  }
  return ajustou;
}

// Monta o treino. `entrada`: { objetivo, nivel, dias, local, restricoes, condicoes, idade, genero, minutos, foco, pausa, conservador, modalidade }
// `ajustes`: { divisao, volume, enfase, minutos, variar } (o que o personal mudou com um toque).
function montarTreino(entrada = {}, ajustes = {}) {
  const objetivo = OBJETIVOS_MONTAVEIS.includes(entrada.objetivo) ? entrada.objetivo : 'hipertrofia';
  const nivel = NIVEIS.includes(entrada.nivel) ? entrada.nivel : 'iniciante';
  const nivelIdx = NIVEIS.indexOf(nivel);
  const dias = limitar(Math.round(Number(entrada.dias)) || 3, 1, 6);
  const local = LOCAIS.includes(entrada.local) ? entrada.local : 'academia';
  const modalidade = MODALIDADES_MONTAVEIS.includes(entrada.modalidade) ? entrada.modalidade : 'musculacao';
  const minutos = MINUTOS.includes(Number(ajustes.minutos)) ? Number(ajustes.minutos) : MINUTOS.includes(Number(entrada.minutos)) ? Number(entrada.minutos) : nivel === 'iniciante' ? 60 : 75;
  const volume = VOLUMES.includes(ajustes.volume) ? ajustes.volume : 'padrao';
  const variar = Math.max(0, Math.round(Number(ajustes.variar)) || 0);
  const motivos = [];
  const avisos = [];

  const regioes = [...new Set([...(entrada.restricoes || []), ...(entrada.condicoes || []).map((c) => CONDICAO_PARA_REGIAO[c]).filter(Boolean)])];
  const focoGrupos = FOCO_PARA_GRUPO[entrada.foco] || [];
  const enfaseEscolhida = Array.isArray(ajustes.enfase) ? ajustes.enfase.filter((g) => IDS_GRUPOS.includes(g)) : null;
  const enfase = enfaseEscolhida || focoGrupos;

  const sugerida = divisaoSugerida(dias, nivel, objetivo);
  const divisaoId = (DIVISOES_POR_DIAS[dias] || []).includes(ajustes.divisao) ? ajustes.divisao : sugerida;
  const divisao = DIVISOES[divisaoId];
  motivos.push(`${divisao.nome}: ${divisao.texto}`);

  const semana = volumeSemanal({ objetivo, nivel, volume, enfase, idade: Number(entrada.idade) || null, pausa: !!entrada.pausa, conservador: !!entrada.conservador, modalidade }, motivos);
  if (enfase.length) motivos.push(`Ênfase em ${enfase.map((g) => GRUPOS[g].nome.toLowerCase()).join(', ')}: cerca de 35% mais séries por semana nesses grupos.`);
  motivos.push(`Volume por semana: ${SERIES_BASE[nivel][0]} séries nos grandes grupos e ${SERIES_BASE[nivel][1]} nos pequenos, no padrão do nível ${nivel === 'intermediario' ? 'intermediário' : nivel === 'avancado' ? 'avançado' : 'iniciante'}${volume !== 'padrao' ? `, ${volume === 'mais' ? '25% a mais' : '25% a menos'} por escolha sua` : ''} e ajustado ao objetivo.`);

  // Quantas vezes cada grupo aparece na semana nessa divisão.
  const frequencia = {};
  for (const [, grupos] of divisao.dias) for (const g of grupos) frequencia[g] = (frequencia[g] || 0) + 1;
  const vagas = VAGAS[local];
  const faltaSeguro = new Set();
  const ajustouTempo = [];

  const diasMontados = divisao.dias.map(([nomeDia, grupos], idxDia) => {
    const usados = new Set();
    const exs = [];
    for (const g of grupos) {
      const f = frequencia[g];
      const ocorrencia = divisao.dias.slice(0, idxDia).filter(([, gs]) => gs.includes(g)).length;
      // As séries do grupo na semana repartidas pelos dias em que ele aparece (as sobras vão para os primeiros dias).
      const sobra = semana[g] % f;
      const serieDoDia = Math.min(MAX_SERIES_POR_GRUPO_NO_DIA, Math.floor(semana[g] / f) + (ocorrencia < sobra ? 1 : 0));
      const slots = vagas[g];
      const nEx = limitar(Math.ceil(serieDoDia / 4), 1, slots.length);
      const baseSeries = Math.floor(serieDoDia / nEx);
      const resto = serieDoDia - baseSeries * nEx;
      for (let i = 0; i < nEx; i += 1) {
        const [chave, tipoVaga] = slots[i];
        // Iniciante repete os mesmos exercícios nos dias (aprende o movimento); os demais variam de um dia para o outro.
        const desloc = (nivel === 'iniciante' ? 0 : ocorrencia + idxDia) + variar + i;
        const nome = escolherExercicio(chave, nivelIdx, desloc, usados, regioes);
        if (!nome) { faltaSeguro.add(GRUPOS[g].nome); continue; }
        usados.add(nome);
        const tipo = TIPO[chave] === 'A' || tipoVaga === 'A' ? 'A' : tipoVaga;
        const { reps, descanso } = prescricao(nome, tipo, objetivo, nivelIdx);
        const n = limitar(baseSeries + (i < resto ? 1 : 0), 2, MAX_SERIES_POR_EXERCICIO);
        exs.push({ nome, grupo: g, tipo, descanso, reps, series: Array.from({ length: n }, () => ({ reps, carga: null, feita: false })), enfase: enfase.includes(g) });
      }
    }
    // Emagrecimento fecha o treino com cardio leve, se couber.
    const cardio = objetivo === 'emagrecimento' ? POOLS.CARDIO_LISS[nivelIdx][(idxDia + variar) % POOLS.CARDIO_LISS[nivelIdx].length] : null;
    if (caberNoTempo(exs, minutos - (cardio ? 15 : 0))) ajustouTempo.push(nomeDia);
    // O composto primeiro, os acessórios depois, o abdômen por último.
    exs.sort((a, b) => PRIORIDADE[b.tipo] - PRIORIDADE[a.tipo]);
    const exercicios = exs.map((e) => ({ nome: e.nome, series: e.series, descanso: e.descanso, ...(emSegundos(e.nome) ? { metodo: 'isometria' } : {}), grupo: e.grupo }));
    if (cardio) exercicios.push({ nome: cardio, series: [{ reps: [15, 20, 25][nivelIdx], carga: null, feita: false }], descanso: undefined, grupo: null });
    return { nome: nomeDia, exercicios, minutos: arred(minutosDoDia(exs) + (cardio ? 15 : 0)) };
  });

  if (ajustouTempo.length) avisos.push(`Para caber em ${minutos} minutos, tirei séries e exercícios de menor prioridade em: ${ajustouTempo.join(', ')}. Mais tempo por treino devolve o volume.`);
  if (faltaSeguro.size) avisos.push(`Não há exercício seguro na biblioteca para ${[...faltaSeguro].map((n) => n.toLowerCase()).join(' e ')} com os cuidados deste aluno: esse grupo ficou de fora em alguns treinos. Escolha um exercício à mão em “Personalizar os treinos”.`);
  if (regioes.length) motivos.push(`Cuidados com ${regioes.join(', ')}: deixei de fora os exercícios que mais sobrecarregam ${regioes.length > 1 ? 'essas regiões' : 'essa região'}.`);
  if ((entrada.condicoes || []).some((c) => ['gestante', 'cardiopatia', 'hipertensao', 'diabetes', 'cirurgia'].includes(c))) avisos.push('Há uma condição de saúde registrada: revise os exercícios e o esforço com a liberação do médico antes de atribuir.');
  motivos.push(nivel === 'iniciante' ? 'Iniciante: os mesmos exercícios em todos os dias, para aprender o movimento antes de variar.' : 'Os exercícios mudam de um dia para o outro, para o músculo ser estimulado de formas diferentes sem perder o foco.');
  motivos.push(`Repetições e descanso do objetivo ${OBJETIVOS[objetivo].rotulo.toLowerCase()}: ${OBJETIVOS[objetivo].texto.toLowerCase().replace(/\.$/, '')}.`);

  // O volume que ficou de verdade, por grupo (depois do ajuste ao tempo).
  const volumeFinal = {};
  for (const d of diasMontados) for (const e of d.exercicios) if (e.grupo) volumeFinal[e.grupo] = (volumeFinal[e.grupo] || 0) + e.series.length;
  const dadosDias = diasMontados.map(({ nome, exercicios }) => ({ nome, exercicios: exercicios.map(({ grupo, ...resto }) => (resto.descanso === undefined ? { nome: resto.nome, series: resto.series } : resto)) }));

  return {
    nome: `${OBJETIVOS[objetivo].rotulo}: ${divisao.nome} (montado para o aluno)`,
    descricao: `${divisao.texto} ${OBJETIVOS[objetivo].texto}`.slice(0, 300),
    objetivo,
    nivel,
    modalidade: objetivo === 'condicionamento' ? 'funcional' : 'musculacao',
    semanas: OBJETIVOS[objetivo].semanas[nivelIdx],
    dias: dadosDias,
    minutosPorDia: diasMontados.map((d) => d.minutos),
    volumeSemanal: Object.fromEntries(Object.entries(volumeFinal).map(([g, s]) => [g, s])),
    porque: motivos,
    avisos,
    variaveis: { divisao: divisaoId, volume, minutos, enfase, variar },
    opcoes: {
      divisoes: (DIVISOES_POR_DIAS[dias] || []).map((id) => ({ id, nome: DIVISOES[id].nome, sugerida: id === sugerida })),
      volumes: VOLUMES,
      minutos: MINUTOS,
      grupos: IDS_GRUPOS.map((id) => ({ id, nome: GRUPOS[id].nome })),
    },
  };
}

module.exports = { montarTreino, POOLS, DIVISOES, DIVISOES_POR_DIAS, GRUPOS, VAGAS, MINUTOS, VOLUMES, MODALIDADES_MONTAVEIS, OBJETIVOS_MONTAVEIS, LOCAIS, divisaoSugerida };
