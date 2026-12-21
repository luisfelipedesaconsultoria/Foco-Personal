// Motor de prescrição de corrida de rua: monta o plano de semanas de um aluno para uma prova (5 km a ultramaratona).
// Contas puras, sem banco: a mesma entrada dá sempre o mesmo plano (testável e auditável).
//
// O que o motor decide:
//   - Duração: o personal escolhe de 8 a 30 semanas; sem escolha, vale a ideal da prova (ou as semanas até a data da prova).
//   - Volume semanal (km): parte do que o aluno corre de verdade, sobe no máximo `progressao`% por semana (5, 8 ou 10), alivia 25% a cada
//     4 semanas (a cada 3 para 50+ e iniciantes) e faz o polimento nas últimas 1 a 3 semanas, tirando volume e mantendo a intensidade.
//   - Fases: base, desenvolvimento, específico, polimento e prova.
//   - Sessões (cada uma com blocos que apontam para uma ZONA, Z1 a Z5, e não para um ritmo fixo: o ritmo e a FC saem das zonas do aluno
//     na hora de mostrar, então um teste novo corrige o plano sozinho): leve, recuperação, longão, limiar, intervalado, repetição (tiros),
//     fartlek, subidas, ritmo de prova, corrida e caminhada (iniciante), teste (Cooper), ativação e prova.
//   - Limites por sessão (Daniels): limiar até 10% do volume semanal, intervalado até 8% (máx. 10 km), repetição até 5% (máx. 8 km), longão
//     até ~30% do volume e até o tempo máximo da prova.
//   - Distribuição (Seiler, 2010): cerca de 80% do tempo em Z1-Z2. "Polarizado" evita Z3 nos treinos de qualidade; "piramidal" usa Z3.
//     (O ritmo de prova das provas longas, de 21 km em diante, é Z3 em qualquer distribuição: é o treino específico da prova.)
//   - Dias: 48 h entre treinos fortes, o longão no fim de semana e nada forte logo antes do longão, no dia do treino de pernas ou no dia seguinte.

const { PROVAS, ORDEM, SEMANAS, distanciaDa, metasDaProva, previsaoMin } = require('./corrida-provas');
const { zonasDeRitmo } = require('./zonas-corrida');
const { estimulosAtivos, lerEstimulos, resolverQualidade, fasesDasSemanas, qualidadesDoModelo, MODELOS, MODELOS_IDS } = require('./corrida-estimulos');
const { explicarSemana } = require('./corrida-explicacao');

const PROGRESSOES = [5, 8, 10];
const DISTRIBUICOES = ['polarizado', 'piramidal'];
const VAM_ESTIMADA = { iniciante: 11.5, intermediario: 14.5, avancado: 17.5 }; // só para converter km em minutos quando o aluno ainda não tem VAM
const MAX_SESSOES = { iniciante: 4, intermediario: 5, avancado: 6 };
const INICIO_MIN_KM = { iniciante: 8, intermediario: 15, avancado: 25 };
const NOME_COOPER = 'Teste de Cooper: corrida de 12 minutos (metros)';
// Corrida e caminhada de quem começa do zero: [minutos correndo, minutos caminhando] por etapa (intervalos crescentes).
const CAMINHADA_CORRIDA = [[1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [8, 1], [10, 1]];
const KMH_CAMINHADA = 5.5;
const ULTIMA_ETAPA = CAMINHADA_CORRIDA.length - 1;
const ENTRADAS = ['zero', 'retorno', 'regular']; // como o aluno entra: do zero (corrida e caminhada), voltando de lesão (ainda mais devagar) ou já correndo
const AMBICOES = { conservador: 0.85, ideal: 1, ousado: 1.1 }; // quanto do volume e do longão de referência da prova o plano busca
const fracaoDoLongao = (nSess) => (nSess >= 5 ? 0.36 : nSess === 4 ? 0.4 : 0.45); // a maior fatia do volume da semana que o longão pode ter
const ROTULO_FASE = { base: 'Base', desenvolvimento: 'Desenvolvimento', especifico: 'Específico', polimento: 'Polimento', prova: 'Semana da prova' };
const ORIGENS = ['sugerido', 'automatico', 'manual'];

const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;
const limitar = (n, a, b) => Math.min(b, Math.max(a, n));

// ---------- datas (sempre texto AAAA-MM-DD, em UTC, sem horário) ----------
const DIA_MS = 86400000;
const paraTempo = (iso) => Date.parse(`${iso}T00:00:00Z`);
const paraIso = (t) => new Date(t).toISOString().slice(0, 10);
const somar = (iso, dias) => paraIso(paraTempo(iso) + dias * DIA_MS);
const diaDaSemana = (iso) => ((new Date(paraTempo(iso)).getUTCDay() + 6) % 7) + 1; // 1 = segunda ... 7 = domingo
const segundaDe = (iso) => somar(iso, 1 - diaDaSemana(iso));
const dataValida = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(paraTempo(v));
const distCirc = (a, b) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b));
const diaAntes = (d) => ((d + 5) % 7) + 1;
const diaDepois = (d) => (d % 7) + 1;

// ---------- ritmos para converter distância em tempo ----------
function criarRitmos(vamKmh, nivel) {
  const z = zonasDeRitmo(vamKmh > 0 ? vamKmh : VAM_ESTIMADA[nivel] || 14);
  const pace = [null, ...z.map((x, i) => (i === 0 ? Math.round(x.maisRapido * 1.1) : Math.round((x.maisRapido + x.maisLento) / 2)))];
  return (zona) => pace[limitar(Math.round(zona), 1, 5)];
}

const minDaPausa = (p) => (p.min != null ? p.min : p.seg != null ? p.seg / 60 : 0);

// Mede um bloco nas zonas do aluno: { min, km }. Bloco contínuo tem `km` ou `min`; repetido tem `reps` com `metros`, `min` ou `seg` e uma `pausa`.
function medir(b, ritmo) {
  const pz = ritmo(b.zona || 2);
  if (b.papel === 'caminhada_corrida') {
    const ciclos = Math.max(1, Math.round(b.totalMin / (b.correr + b.caminhar)));
    const corre = ciclos * b.correr;
    const anda = ciclos * b.caminhar;
    return { min: corre + anda, km: (corre * 60) / ritmo(2) + (anda / 60) * KMH_CAMINHADA };
  }
  if (b.reps) {
    const p = b.pausa || {};
    let tReps;
    let kmReps;
    if (b.metros) {
      kmReps = (b.reps * b.metros) / 1000;
      tReps = (kmReps * pz) / 60;
    } else {
      tReps = b.reps * (b.min != null ? b.min : (b.seg || 0) / 60);
      kmReps = (tReps * 60) / pz;
    }
    const nPausas = Math.max(0, b.reps - 1);
    const pMin = minDaPausa(p);
    const kmPausa = p.tipo === 'caminhada' ? (nPausas * pMin * KMH_CAMINHADA) / 60 : (nPausas * pMin * 60) / ritmo(p.zona || 1);
    return { min: tReps + nPausas * pMin, km: kmReps + kmPausa };
  }
  if (b.km != null) return { min: (b.km * pz) / 60, km: b.km };
  return { min: b.min, km: (b.min * 60) / pz };
}

// Fecha uma sessão: soma distância, duração e o tempo em cada zona (zonasMin[0] = Z1 ... zonasMin[4] = Z5).
function fechar(sessao, ritmo) {
  let min = 0;
  let km = 0;
  const zonasMin = [0, 0, 0, 0, 0];
  const zi = (z) => limitar((z || 2) - 1, 0, 4);
  for (const b of sessao.blocos) {
    const m = medir(b, ritmo);
    min += m.min;
    km += m.km;
    if (b.papel === 'caminhada_corrida') zonasMin[1] += m.min;
    else if (b.reps) {
      const p = b.pausa || {};
      const tPausa = minDaPausa(p) * Math.max(0, b.reps - 1);
      zonasMin[zi(p.zona || 1)] += tPausa;
      zonasMin[zi(b.zona)] += m.min - tPausa;
    } else zonasMin[zi(b.zona)] += m.min;
  }
  return { ...sessao, distanciaKm: arred(km), duracaoMin: Math.round(min), zonasMin: zonasMin.map((x) => arred(x)) };
}

// ---------- blocos e sessões ----------
const aquec = (km = 2) => ({ papel: 'aquecimento', zona: 2, km });
const volta = (km = 1.5) => ({ papel: 'volta', zona: 1, km });
const estimulos = (reps = 5) => ({ papel: 'estimulo', zona: 5, reps, seg: 20, pausa: { zona: 1, seg: 60, tipo: 'trote' }, nota: 'Aceleradas curtas, soltas, sem forçar. Descanse bem entre elas.' });

const S = (tipo, nome, zona, esforco, blocos, extra = {}) => ({ tipo, nome, zona, esforco, blocos, ...extra });

const sLeve = (km, comEstimulos = false) => S('leve', 'Corrida leve', 2, [3, 4], [{ papel: 'principal', zona: 2, km: arred(km) }, ...(comEstimulos ? [estimulos(5)] : [])], { nota: 'Conforto: dá para conversar. A maior parte do plano é assim.' });
const sRecuperacao = (km) => S('recuperacao', 'Recuperação', 1, [2, 3], [{ papel: 'principal', zona: 1, km: arred(km) }], { nota: 'Bem devagar, só para soltar as pernas depois do treino forte.' });
function sLongao(km, { ritmoKm = 0, caminhar = false, doisDias = false } = {}) {
  const blocos = ritmoKm > 0.5 ? [{ papel: 'principal', zona: 2, km: arred(km - ritmoKm) }, { papel: 'ritmo', zona: 3, km: arred(ritmoKm) }] : [{ papel: 'principal', zona: 2, km: arred(km) }];
  let nota = 'Constante e confortável. Treine água e alimentação como na prova.';
  if (doisDias) nota = 'Primeiro dia do longão em dois dias: o segundo vem com as pernas cansadas, de propósito. Caminhe nas subidas.';
  else if (caminhar) nota = 'Caminhe nas subidas e nos postos de água: faz parte da estratégia. Treine a alimentação da prova.';
  else if (ritmoKm > 0.5) nota = 'Termine os últimos quilômetros no ritmo de prova.';
  return S('longao', 'Longão', 2, [4, 5], blocos, { nota });
}
function sLimiar(workMin) {
  const partes = workMin >= 28 ? 2 : 1;
  const bloco = partes === 1 ? { papel: 'principal', zona: 4, min: Math.round(workMin) } : { papel: 'principal', zona: 4, reps: 2, min: Math.round(workMin / 2), pausa: { zona: 1, min: 3, tipo: 'trote' } };
  return S('limiar', 'Limiar', 4, [7, 8], [aquec(2), bloco, volta(1.5)], { nota: 'Forte, mas controlado: só palavras soltas. Se não conseguir terminar, vá mais devagar.' });
}
const sModerado = (workMin) => S('moderado', 'Ritmo moderado', 3, [5, 6], [aquec(2), { papel: 'principal', zona: 3, min: Math.round(workMin) }, volta(1.5)], { nota: 'Firme e controlado, só frases curtas. Constrói resistência sem o custo de um treino de limiar.' });
function sIntervalado(workKm, repM) {
  const reps = limitar(Math.round((workKm * 1000) / repM), 3, 8);
  const pausaMin = Math.max(1.5, arred((((repM / 1000) * 330) / 60) * 0.75, 1)); // trote ≈ 75% do tempo do tiro
  return S('intervalado', 'Intervalado', 5, [8, 9], [aquec(2.5), { papel: 'principal', zona: 5, reps, metros: repM, pausa: { zona: 1, min: pausaMin, tipo: 'trote' } }, volta(1.5)], { nota: 'Tiros fortes de 3 a 5 minutos, com trote entre eles. Os últimos devem ser tão rápidos quanto os primeiros.' });
}
function sTiros(workKm, repM) {
  const reps = limitar(Math.round((workKm * 1000) / repM), 6, 12);
  return S('repeticao', 'Tiros curtos', 5, [8, 9], [aquec(2.5), estimulos(4), { papel: 'principal', zona: 5, reps, metros: repM, pausa: { zona: 1, min: 1.5, tipo: 'caminhada' } }, volta(1.5)], { nota: 'Rápidos e relaxados, com recuperação quase completa. Servem para a economia de corrida.' });
}
// Fartlek que cresce de semana a semana (k = 0, 1, 2...): mais acelerações, cada vez mais longas e firmes. É o estímulo intervalado de quem está começando.
function sFartlek(km, k = 0) {
  const reps = limitar(4 + k, 4, 10);
  const dur = k < 3 ? 0.5 : k < 7 ? 1 : 1.5;
  const zona = k < 4 ? 3 : 4;
  const txt = dur === 0.5 ? '30 segundos' : dur === 1 ? '1 minuto' : '1 minuto e meio';
  return S('fartlek', 'Fartlek progressivo', 2, [5, 6], [aquec(1.5), { papel: 'principal', zona, reps, min: dur, pausa: { zona: 2, min: arred(dur * 2, 1), tipo: 'trote' } }, { papel: 'principal', zona: 2, km: arred(Math.max(1, km - 4)) }, volta(1)], { nota: `Brincadeira de ritmo: ${reps} acelerações de ${txt}, com trote leve entre elas. Sem cronometrar demais: a cada semana ficam um pouco mais longas.` });
}
const sSubidas = (reps) => S('subidas', 'Subidas', 5, [7, 8], [aquec(2.5), { papel: 'principal', zona: 5, reps, seg: 40, pausa: { zona: 1, seg: 120, tipo: 'caminhada' } }, volta(1.5)], { nota: 'Suba forte e curto, desça caminhando. Força de corrida com pouco impacto.' });
function sCruise(workMin) {
  const reps = limitar(Math.round(workMin / 5), 3, 6);
  return S('cruise', 'Limiar intervalado', 4, [7, 8], [aquec(2), { papel: 'principal', zona: 4, reps, min: Math.max(3, Math.round(workMin / reps)), pausa: { zona: 1, min: 1, tipo: 'trote' } }, volta(1.5)], { nota: 'Blocos firmes de limiar com um minuto de trote entre eles: o mesmo benefício do limiar contínuo, com mais conforto.' });
}
function sProgressivo(km) {
  const total = limitar(km, 5, 14);
  const z4 = arred(Math.max(1, total * 0.2));
  const z3 = arred(total * 0.3);
  return S('progressivo', 'Corrida progressiva', 3, [5, 6], [aquec(1.5), { papel: 'principal', zona: 2, km: arred(total - z3 - z4) }, { papel: 'progressivo', zona: 3, km: z3 }, { papel: 'progressivo', zona: 4, km: z4 }, volta(1.5)], { nota: 'Comece bem leve e acelere a cada bloco. Termine firme, mas controlado.' });
}
function sPiramide(workMin) {
  const passos = workMin >= 13 ? [2, 3, 4, 3, 2] : [1, 2, 3, 2, 1];
  const blocos = [aquec(2.5)];
  passos.forEach((m, i) => {
    blocos.push({ papel: 'principal', zona: 5, min: m });
    if (i < passos.length - 1) blocos.push({ papel: 'pausa', zona: 1, min: Math.max(1, arred(m / 2)) });
  });
  blocos.push(volta(1.5));
  return S('piramide', 'Intervalado em pirâmide', 5, [8, 9], blocos, { nota: `Tiros de ${passos.join(', ')} minutos, subindo e descendo. Metade do tempo de trote entre eles.` });
}
const sLadeira = (reps) => S('ladeira', 'Ladeira', 4, [7, 8], [aquec(2.5), { papel: 'principal', zona: 4, reps, min: 2, pausa: { zona: 1, min: 2, tipo: 'trote na descida' } }, volta(1.5)], { nota: 'Suba firme por 2 minutos em uma ladeira de inclinação moderada e volte trotando. Passada curta e tronco alto.' });
function sLongaoProgressivo(km) {
  const fim = arred(Math.min(km * 0.35, 8));
  return S('longao', 'Longão progressivo', 2, [5, 6], [{ papel: 'principal', zona: 2, km: arred(km - fim) }, { papel: 'progressivo', zona: 3, km: fim }], { nota: 'Comece bem confortável e termine os últimos quilômetros em ritmo moderado, com as pernas já cansadas.' });
}
function sRitmoProva(prova, workKm) {
  let bloco;
  if (prova === '5k') bloco = { papel: 'principal', zona: 5, reps: limitar(Math.round(workKm), 3, 6), metros: 1000, pausa: { zona: 1, min: 2.5, tipo: 'trote' } };
  else if (prova === '10k' || prova === '15k') bloco = { papel: 'principal', zona: 4, reps: limitar(Math.round(workKm / 2), 2, 5), metros: 2000, pausa: { zona: 1, min: 2.5, tipo: 'trote' } };
  else bloco = { papel: 'principal', zona: PROVAS[prova].zonaProva, km: arred(Math.max(3, workKm)) };
  return S('ritmo', 'Ritmo de prova', bloco.zona, [6, 7], [aquec(2.5), bloco, volta(2)], { nota: 'Aprenda o ritmo da sua prova: firme e constante, sem sair mais rápido do que vai manter.' });
}
function sCorridaCaminhada(etapa, totalMin) {
  const [correr, caminhar] = CAMINHADA_CORRIDA[limitar(etapa, 0, CAMINHADA_CORRIDA.length - 1)];
  return S('caminhada_corrida', 'Corrida e caminhada', 2, [3, 4], [{ papel: 'aquecimento', zona: 1, min: 5, nota: 'Caminhada' }, { papel: 'caminhada_corrida', zona: 2, correr, caminhar, totalMin }, { papel: 'volta', zona: 1, min: 5, nota: 'Caminhada' }], { nota: `Corra ${correr} min e caminhe ${caminhar} min, de novo e de novo. Sem pressa: o objetivo é terminar bem.` });
}
const sTeste = () => S('teste', 'Teste de Cooper (12 min)', 5, [9, 10], [aquec(2.5), { papel: 'teste', zona: 5, min: 12, nota: 'O máximo que conseguir manter por 12 minutos, de forma constante.' }, volta(1.5)], { nota: 'Corra o mais longe que conseguir em 12 minutos e anote a distância. O app ajusta as suas zonas com o resultado.', teste: { nome: NOME_COOPER, minutos: 12 } });
const sAtivacao = () => S('ativacao', 'Ativação', 2, [3, 4], [{ papel: 'principal', zona: 2, min: 25 }, estimulos(4)], { nota: 'Treino curto para soltar o corpo antes da prova.' });
const sShakeout = () => S('shakeout', 'Trote de véspera', 1, [2, 3], [{ papel: 'principal', zona: 1, min: 15 }], { nota: 'Só para soltar. Prepare o equipamento e durma bem.' });
const sProva = (prova, km, zona) => S('prova', `Prova: ${PROVAS[prova].nome.split(' (')[0]}${prova === 'ultra' ? ` (${km} km)` : ''}`, zona, [7, 9], [aquec(prova === 'ultra' || prova === '55k' ? 0.5 : 1.5), { papel: 'prova', zona, km }], { nota: 'Largue no ritmo planejado e guarde energia para o fim. Hidrate e alimente-se como treinou.' });

// Os minutos de limiar de uma semana (Daniels: até 10% do volume, no máximo 10 km).
const minutosDeLimiar = (V, prog, nivel, ritmo) => Math.round((limitar(Math.min(V * 0.1, 10) * prog, nivel === 'iniciante' ? 1.2 : 1.8, 10) * ritmo(4)) / 60);

// Monta o treino de qualidade `q` para uma semana de volume V, com os limites de Daniels. `prog`: quanto do caminho até o pico (0,6 a 1).
function construirQualidade(q, { V, prog, k, par, ehPolimento, ritmo }) {
  switch (q) {
    case 'limiar': return sLimiar(minutosDeLimiar(V, prog, par.nivel, ritmo));
    case 'cruise': return sCruise(minutosDeLimiar(V, prog, par.nivel, ritmo));
    case 'intervalado': return sIntervalado(limitar(Math.min(V * 0.08, 10) * prog, 1.6, 10), prog < 0.75 ? 800 : prog < 0.9 ? 1000 : 1200);
    case 'piramide': return sPiramide(Math.round((limitar(Math.min(V * 0.08, 10) * prog, 1.6, 10) * ritmo(5)) / 60));
    case 'tiros': return sTiros(limitar(Math.min(V * 0.05, 8) * prog, 1.2, 8), 300);
    case 'moderado': return sModerado((limitar(V * 0.14 * prog, 2.5, 12) * ritmo(3)) / 60);
    case 'progressivo': return sProgressivo(limitar(V * 0.18 * prog, 5, 14));
    case 'fartlek': return sFartlek(Math.max(5, V * 0.18), Math.floor(k / 2));
    case 'subidas': return sSubidas(limitar(5 + Math.floor(k / 2), 5, 10));
    case 'ladeira': return sLadeira(limitar(4 + Math.floor(k / 3), 4, 8));
    default: return sRitmoProva(par.prova, ehPolimento ? Math.max(2, V * 0.1) : limitar(V * (['5k', '10k', '15k'].includes(par.prova) ? 0.12 : 0.22) * prog, 3, par.prova === '42k' ? 14 : par.prova === 'ultra' ? 12 : 10));
  }
}

// ---------- distribuição dos dias da semana ----------
function escolherDias(dias, nivel, diaLongao, doisDias = false) {
  const max = MAX_SESSOES[nivel] || 5;
  // Na ultra, sábado e domingo juntos formam o longão em dois dias; sem os dois, o longão é no último dia do fim de semana.
  const longao = diaLongao && dias.includes(diaLongao) ? diaLongao : doisDias && dias.includes(6) && dias.includes(7) ? 6 : dias.includes(7) ? 7 : dias.includes(6) ? 6 : Math.max(...dias);
  let ficam = [...dias];
  while (ficam.length > max) {
    // Tira o dia mais "apertado" (o mais perto de outro treino), nunca o longão.
    let pior = null;
    let menor = 99;
    for (const d of ficam.filter((x) => x !== longao)) {
      const m = Math.min(...ficam.filter((x) => x !== d).map((x) => distCirc(d, x)));
      if (m < menor) {
        menor = m;
        pior = d;
      }
    }
    ficam = ficam.filter((x) => x !== pior);
  }
  return { dias: ficam.sort((a, b) => a - b), longao };
}

// Os 3 dias de quem começa do zero: o longão e os dois outros mais afastados entre si e dele.
function tresDias(dias, longao) {
  const outros = dias.filter((d) => d !== longao);
  let melhor = outros.slice(0, 2);
  let pontos = -1;
  for (let i = 0; i < outros.length; i += 1) {
    for (let j = i + 1; j < outros.length; j += 1) {
      const p = Math.min(distCirc(outros[i], outros[j]), distCirc(outros[i], longao), distCirc(outros[j], longao));
      if (p > pontos) { pontos = p; melhor = [outros[i], outros[j]]; }
    }
  }
  return [...melhor, longao].sort((a, b) => a - b);
}

// Combinações de `q` dias dentre `pool`.
function combinacoes(pool, q) {
  if (q === 0) return [[]];
  const saida = [];
  pool.forEach((d, i) => { for (const resto of combinacoes(pool.slice(i + 1), q - 1)) saida.push([d, ...resto]); });
  return saida;
}

// Escolhe os dias dos treinos fortes: 48 h entre eles, nunca no dia de perna (nem no seguinte) e, enquanto houver como, nem no dia antes
// nem no dia depois do longão. Sem como, prefere ter MENOS treinos fortes a colocar dois colados.
function escolherFortes(dias, longao, q, pernas) {
  const candidatos = dias.filter((d) => d !== longao && !pernas.has(d));
  for (let qq = q; qq >= 1; qq -= 1) {
    for (const afrouxar of [0, 1, 2]) {
      const pool = candidatos.filter((d) => (afrouxar === 0 ? d !== diaAntes(longao) && d !== diaDepois(longao) : afrouxar === 1 ? d !== diaAntes(longao) : true));
      let melhor = null;
      let pontos = -1;
      for (const c of combinacoes(pool, qq)) {
        const todos = [...c, longao];
        let minimo = 9;
        for (let i = 0; i < todos.length; i += 1) for (let j = i + 1; j < todos.length; j += 1) minimo = Math.min(minimo, distCirc(todos[i], todos[j]));
        if (minimo < 2) continue;
        const p = minimo * 100 + c.reduce((t, d) => t + distCirc(d, longao), 0);
        if (p > pontos) { pontos = p; melhor = c; }
      }
      if (melhor) return melhor;
    }
  }
  return [];
}

// Papel de cada dia: 'longao', 'qualidade', 'recuperacao' ou 'leve'.
function papeisDosDias({ dias, longao, qualidades, diasPernas }) {
  const papeis = { [longao]: 'longao' };
  const pernas = new Set(diasPernas.flatMap((d) => [d, diaDepois(d)]));
  for (const d of escolherFortes(dias, longao, qualidades, pernas)) papeis[d] = 'qualidade';
  let recuperacoes = 0;
  const maxRec = dias.length >= 5 ? 2 : 1;
  for (const d of dias) {
    if (papeis[d]) continue;
    const ontem = diaAntes(d);
    const depoisDeForte = dias.includes(ontem) && (papeis[ontem] === 'qualidade' || papeis[ontem] === 'longao');
    if (depoisDeForte && recuperacoes < maxRec) {
      papeis[d] = 'recuperacao';
      recuperacoes += 1;
    } else papeis[d] = 'leve';
  }
  return papeis;
}

// ---------- curva de volume ----------
// Volume semanal: sobe até `progressao`% por semana, alivia 25% a cada `aliviar` semanas e faz o polimento no fim.
// `fixos`: volumes já definidos das primeiras semanas (corrida e caminhada). `pisos`: o volume mínimo de cada semana para caber o longão planejado.
// Devolve { semanas: [{ vol, descarga, polimento, prova }], topo }.
const ehDescarga = (i, B, aliviar, nFixos) => aliviar > 0 && (i + 1) % aliviar === 0 && i + 1 < B - 1 && B >= 5 && i >= nFixos;

function curvaDeVolume({ total, taper, v0, pico, progressao, aliviar, fixos = [], pisos = [] }) {
  const B = Math.max(1, total - taper);
  const semanas = [];
  let nivel = v0;
  for (let i = 0; i < B; i += 1) {
    const descarga = ehDescarga(i, B, aliviar, fixos.length);
    let vol;
    if (i < fixos.length) {
      vol = fixos[i];
      nivel = Math.max(nivel, vol);
    } else if (descarga) vol = Math.max(INICIO_MIN_KM.iniciante * 0.75, nivel * 0.75);
    else if (i === 0) vol = v0;
    else {
      nivel = Math.min(pico, nivel * (1 + progressao / 100));
      vol = nivel;
    }
    if (i >= fixos.length && pisos[i] && vol < pisos[i]) {
      vol = pisos[i];
      if (!descarga) nivel = Math.max(nivel, vol);
    }
    semanas.push({ vol: arred(vol), descarga });
  }
  const topo = Math.max(...semanas.filter((s) => !s.descarga).map((s) => s.vol));
  const fatores = taper === 1 ? [null] : taper === 2 ? [0.7, null] : [0.8, 0.6, null];
  for (const f of fatores) semanas.push({ vol: f == null ? null : arred(topo * f), descarga: false, polimento: true, prova: f == null });
  return { semanas, topo };
}

// ---------- parâmetros ----------
// Lê e valida o que o personal escolheu. Devolve { valor } ou { erro }. `hoje` e `padroes` (regras do personal) vêm de fora para a conta ser pura.
function lerParametros(corpo, { hoje, padroes = {}, vamKmh = null, idade = null, kmAtuaisSugerido = null, perfil = {} } = {}) {
  const c = corpo || {};
  if (!PROVAS[c.prova]) return { erro: 'Escolha a prova: 5 km, 10 km, 15 km, 21 km, 30 km, 42 km, 55 km ou ultramaratona.' };
  const prova = c.prova;
  const nivel = ['iniciante', 'intermediario', 'avancado'].includes(c.nivel) ? c.nivel : 'intermediario';
  const dias = [...new Set((Array.isArray(c.dias) ? c.dias : []).map(Number).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))].sort((a, b) => a - b);
  if (dias.length < 3) return { erro: 'Escolha pelo menos 3 dias da semana para correr.' };
  let semanas = null;
  if (c.semanas !== undefined && c.semanas !== null && c.semanas !== '') {
    semanas = Number(c.semanas);
    if (!Number.isInteger(semanas) || semanas < SEMANAS.min || semanas > SEMANAS.max) return { erro: `A duração do plano vai de ${SEMANAS.min} a ${SEMANAS.max} semanas.` };
  }
  let dataProva = null;
  if (c.dataProva) {
    if (!dataValida(c.dataProva)) return { erro: 'Data da prova inválida.' };
    if (c.dataProva <= hoje) return { erro: 'A data da prova precisa ser no futuro.' };
    dataProva = c.dataProva;
  }
  const km = c.kmAtuais === undefined || c.kmAtuais === null || c.kmAtuais === '' ? kmAtuaisSugerido : Number(c.kmAtuais);
  if (km !== null && (!Number.isFinite(km) || km < 0 || km > 250)) return { erro: 'Quilômetros por semana inválidos.' };
  const progressao = PROGRESSOES.includes(Number(c.progressao)) ? Number(c.progressao) : PROGRESSOES.includes(padroes.progressao) ? padroes.progressao : 8;
  const distribuicao = DISTRIBUICOES.includes(c.distribuicao) ? c.distribuicao : DISTRIBUICOES.includes(padroes.distribuicao) ? padroes.distribuicao : 'polarizado';
  const diaLongao = dias.includes(Number(c.diaLongao)) ? Number(c.diaLongao) : null;
  const diasPernas = [...new Set((Array.isArray(c.diasPernas) ? c.diasPernas : []).map(Number).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7))];
  const alvo = c.tempoAlvoMin === undefined || c.tempoAlvoMin === null || c.tempoAlvoMin === '' ? null : Number(c.tempoAlvoMin);
  if (alvo !== null && (!Number.isFinite(alvo) || alvo < 10 || alvo > 6000)) return { erro: 'Tempo-alvo inválido (em minutos).' };
  const ultraKm = prova === 'ultra' ? distanciaDa('ultra', c.ultraKm) : null;
  // Filtros da periodização (o personal escolhe; sem escolha, valem o modelo clássico e os padrões do motor).
  const modelo = c.modelo === undefined || c.modelo === null || c.modelo === '' ? 'classica' : c.modelo;
  if (!MODELOS_IDS.includes(modelo)) return { erro: 'Escolha um modelo de periodização da lista.' };
  const est = lerEstimulos(c.estimulos);
  if (est.erro) return { erro: est.erro };
  const opcional = (v) => (v === undefined || v === null || v === '' ? null : Number(v));
  const qualidadesMax = opcional(c.qualidades);
  if (qualidadesMax !== null && (!Number.isInteger(qualidadesMax) || qualidadesMax < 0 || qualidadesMax > 2)) return { erro: 'Treinos fortes por semana: de 0 a 2.' };
  const aliviarCada = opcional(c.aliviar);
  if (aliviarCada !== null && ![3, 4].includes(aliviarCada)) return { erro: 'A semana de alívio vem a cada 3 ou 4 semanas.' };
  const taperSemanas = opcional(c.taper);
  if (taperSemanas !== null && (!Number.isInteger(taperSemanas) || taperSemanas < 1 || taperSemanas > 3)) return { erro: 'O polimento dura de 1 a 3 semanas.' };
  const origem = ORIGENS.includes(c.origem) ? c.origem : 'automatico';
  // Como o aluno entra e o que o plano busca: o personal escolhe; o que ele não escolher vem do perfil do aluno (anamnese, testes e corridas).
  const entrada = ENTRADAS.includes(c.entrada) ? c.entrada : ENTRADAS.includes(perfil.entrada) ? perfil.entrada : null;
  const estagioEscolhido = opcional(c.estagio);
  if (estagioEscolhido !== null && (!Number.isInteger(estagioEscolhido) || estagioEscolhido < 0 || estagioEscolhido > ULTIMA_ETAPA)) return { erro: `A etapa de corrida e caminhada vai de 0 a ${ULTIMA_ETAPA}.` };
  const estagio = estagioEscolhido !== null ? { valor: estagioEscolhido, escolhido: true } : Number.isInteger(perfil.estagio) ? { valor: perfil.estagio, escolhido: false } : null;
  const picoKm = opcional(c.picoKm);
  if (picoKm !== null && (!Number.isFinite(picoKm) || picoKm < 10 || picoKm > 250)) return { erro: 'O volume de pico vai de 10 a 250 km por semana.' };
  const longaoKm = opcional(c.longaoKm);
  if (longaoKm !== null && (!Number.isFinite(longaoKm) || longaoKm < 3 || longaoKm > 80)) return { erro: 'O maior longão vai de 3 a 80 km.' };
  const ambicao = AMBICOES[c.ambicao] ? c.ambicao : null; // sem escolha: "ideal" (e "conservador" para quem volta de lesão)
  const longaoAtualKm = Number.isFinite(Number(perfil.longaoAtualKm)) && Number(perfil.longaoAtualKm) > 0 ? Number(perfil.longaoAtualKm) : null;
  const progressaoFixa = PROGRESSOES.includes(Number(c.progressao)); // o personal escolheu a progressão: ela vale como teto do volume
  return { valor: { prova, ultraKm, nivel, entrada, estagio, progressaoFixa, picoKm, longaoKm, ambicao, longaoAtualKm, dias, semanas, dataProva, kmAtuais: km, progressao, distribuicao, diaLongao, diasPernas, tempoAlvoMin: alvo, vamKmh: vamKmh > 0 ? vamKmh : null, idade: Number.isFinite(Number(idade)) && idade !== null ? Number(idade) : null, hoje, modelo, estimulos: est.valor, qualidadesMax, aliviarCada, taperSemanas, origem } };
}

// Datas do plano: de qual segunda ele começa, quantas semanas tem e quando é a prova.
function calendario(par) {
  const prova = PROVAS[par.prova];
  const primeira = diaDaSemana(par.hoje) <= 3 ? segundaDe(par.hoje) : somar(segundaDe(par.hoje), 7); // de quinta em diante, começa na segunda seguinte
  let semanas = par.semanas;
  let inicio = primeira;
  let dataProva = par.dataProva;
  const avisos = [];
  if (dataProva) {
    const segProva = segundaDe(dataProva);
    const ate = Math.round((paraTempo(segProva) - paraTempo(primeira)) / (7 * DIA_MS)) + 1;
    if (semanas == null) semanas = ate;
    else if (semanas < ate) inicio = somar(segProva, -7 * (semanas - 1));
    else if (semanas > ate) {
      semanas = ate;
      avisos.push(`A prova é em ${ate} semanas: o plano ficou com essa duração.`);
    }
    if (semanas < SEMANAS.min) {
      semanas = SEMANAS.min;
      inicio = somar(segProva, -7 * (semanas - 1));
      avisos.push(`Faltam menos de ${SEMANAS.min} semanas para a prova: o plano foi montado com ${SEMANAS.min} e já começa na semana atual do calendário.`);
    }
    if (semanas > SEMANAS.max) {
      semanas = SEMANAS.max;
      inicio = somar(segProva, -7 * (semanas - 1));
    }
  } else {
    if (semanas == null) semanas = prova.semanas[1];
    dataProva = somar(inicio, 7 * (semanas - 1) + 6); // sem data marcada: a prova fica no domingo da última semana
  }
  return { inicio, semanas, dataProva, avisos };
}

// A semana de alívio vem a cada quantas semanas: o personal escolhe (3 ou 4); senão 3 para iniciantes e 50+, 4 para os demais.
const aliviarDe = (par) => par.aliviarCada || (par.nivel === 'iniciante' || par.entrada === 'retorno' || (par.idade && par.idade >= 50) ? 3 : 4);

// ---------- entrada do aluno e longão ----------
// Como o aluno entra no plano. O personal escolhe (entrada); sem escolha vale o perfil (anamnese) e, por último, a regra antiga:
// iniciante que corre menos de 6 km por semana começa do zero nas provas de 5 e 10 km.
function entradaDe(par, kmBase) {
  if (ENTRADAS.includes(par.entrada)) return par.entrada;
  return par.nivel === 'iniciante' && kmBase < 6 && ['5k', '10k'].includes(par.prova) ? 'zero' : 'regular';
}

// Em que etapa da corrida e caminhada o aluno começa: o personal escolhe; senão vale o teste (VAM) e o que ele conseguiu correr seguido.
// Quem volta de lesão nunca começa acima da etapa 2 por conta própria do sistema.
function estagioInicial(par, entrada) {
  if (entrada === 'regular') return 0;
  if (par.estagio && par.estagio.escolhido) return par.estagio.valor;
  const v = par.vamKmh;
  const porTeste = v ? (v < 9 ? 1 : v < 10.5 ? 3 : v < 12 ? 5 : 6) : null;
  const porRelato = par.estagio ? par.estagio.valor : null;
  const dosDois = [porTeste, porRelato].filter((x) => x !== null);
  const e = dosDois.length ? Math.min(...dosDois) : 0; // na dúvida, a etapa mais leve dos dois
  return limitar(entrada === 'retorno' ? Math.min(e, 2) : e, 0, ULTIMA_ETAPA);
}

// Quantas semanas dura a corrida e caminhada: menos para quem já começa numa etapa adiantada, mais para quem volta de lesão.
function semanasDaCaminhada(entrada, estagio0, semanas) {
  if (entrada === 'regular') return 0;
  const restantes = ULTIMA_ETAPA - estagio0 + 1;
  const base = Math.round(semanas * (entrada === 'retorno' ? 0.55 : 0.45));
  return limitar(Math.round((base * restantes) / CAMINHADA_CORRIDA.length), restantes >= 6 ? 4 : 3, Math.max(3, Math.floor(semanas * 0.6)));
}

// O longão semana a semana: parte do que o aluno consegue hoje, sobe até o alvo (no máximo `passoMax` km por semana), cai 25% nas semanas de alívio
// e chega ao alvo cerca de 3 semanas de construção antes do polimento. Devolve { L: [km por semana de construção], maximo }.
function trajetoriaDoLongao({ B, aliviar, nFixos, fixosL, inicio, alvo, passoMax }) {
  const subidas = [];
  for (let i = nFixos; i < B; i += 1) if (!ehDescarga(i, B, aliviar, nFixos)) subidas.push(i);
  const passos = Math.max(1, subidas.length - 3);
  const passo = limitar((alvo - inicio) / passos, 0.4, passoMax);
  const L = [];
  let ultimo = inicio;
  let j = 0;
  for (let i = 0; i < B; i += 1) {
    if (i < nFixos) {
      L.push(fixosL[i]);
      continue;
    }
    if (ehDescarga(i, B, aliviar, nFixos)) {
      L.push(arred(Math.max(3, ultimo * 0.75)));
      continue;
    }
    ultimo = inicio >= alvo ? alvo : Math.min(alvo, inicio + passo * (nFixos > 0 ? j + 1 : j));
    j += 1;
    L.push(arred(ultimo));
  }
  return { L, maximo: Math.max(...L) };
}

// ---------- viabilidade ----------
// "Dá para chegar lá?": compara a base, as semanas e o tempo-alvo com o que a prova pede.
// Devolve { nivel: 'viavel'|'apertado'|'nao_recomendado', motivos, alternativas, ... }.
function viabilidade(par, cal, dim = null) {
  const p = PROVAS[par.prova];
  const nomeCurto = p.nome.split(' (')[0];
  const motivos = [];
  let gravidade = 0; // 0 viável, 1 apertado, 2 não recomendado
  const subir = (g) => { gravidade = Math.max(gravidade, g); };
  const metas = metasDaProva(par.prova, par.nivel, par.ultraKm);
  const aliviar = aliviarDe(par);
  const v0 = Math.max(par.kmAtuais == null ? INICIO_MIN_KM[par.nivel] : par.kmAtuais, INICIO_MIN_KM.iniciante);
  const curva = curvaDeVolume({ total: cal.semanas, taper: Math.min(par.taperSemanas || p.taper, Math.max(1, cal.semanas - 4)), v0, pico: 999, progressao: par.progressao, aliviar });
  const alcancavel = dim ? Math.round(dim.picoKm) : Math.round(curva.topo);
  const necessario = par.prova === 'ultra' ? Math.round(p.picoMin * Math.min(1.3, (par.ultraKm || 80) / 80)) : p.picoMin;

  if (cal.semanas < p.semanas[0]) {
    subir(p.semanas[0] - cal.semanas >= 4 ? 2 : 1);
    motivos.push(`${cal.semanas} semanas é pouco para ${nomeCurto}: o recomendado é a partir de ${p.semanas[0]}.`);
  }
  if (par.kmAtuais != null && par.kmAtuais < p.entradaKm * 0.55 && !['5k', '10k'].includes(par.prova)) {
    subir(2);
    motivos.push(`Hoje o aluno corre ${arred(par.kmAtuais)} km por semana; ${nomeCurto} pede uma base de cerca de ${p.entradaKm} km antes de começar.`);
  } else if (par.kmAtuais != null && par.kmAtuais < p.entradaKm * 0.8 && par.prova !== '5k') {
    subir(1);
    motivos.push(`A base de ${arred(par.kmAtuais)} km por semana está abaixo dos ${p.entradaKm} km que ${nomeCurto} pede para começar.`);
  }
  if (alcancavel < necessario) {
    subir(alcancavel < necessario * 0.8 ? 2 : 1);
    motivos.push(`Subindo ${par.progressao}% por semana, o volume chega a ${alcancavel} km; a prova pede ao menos ${necessario} km no pico.`);
  }
  if (dim && dim.longaoReal < dim.longaoNecessario) {
    subir(dim.longaoReal < dim.longaoNecessario * 0.8 ? 2 : 1);
    motivos.push(`O maior longão do plano chega a ${arred(dim.longaoReal)} km; ${nomeCurto} pede cerca de ${dim.longaoNecessario} km. Mais semanas ou um longão maior resolvem.`);
  }
  const diasMin = par.prova === '55k' || par.prova === 'ultra' ? 5 : par.prova === '42k' ? 4 : 3;
  if (par.dias.length < diasMin) {
    subir(1);
    motivos.push(`Com ${par.dias.length} dias por semana é difícil encaixar o volume que ${nomeCurto} pede: o ideal são ${diasMin} dias ou mais.`);
  }
  if (par.idade != null && par.idade < p.idadeMin) {
    subir(2);
    motivos.push(`${nomeCurto} não é indicada abaixo de ${p.idadeMin} anos sem decisão do personal e do responsável.`);
  }
  if (par.idade != null && par.idade >= 65 && ['42k', '55k', 'ultra'].includes(par.prova)) {
    subir(1);
    motivos.push('Aos 65 anos ou mais, provas longas pedem liberação médica e um plano mais conservador.');
  }
  const previsto = previsaoMin(par.prova, par.vamKmh, par.ultraKm);
  if (par.tempoAlvoMin && previsto) {
    const r = par.tempoAlvoMin / previsto;
    if (r < 0.9) {
      subir(2);
      motivos.push(`O tempo-alvo está bem abaixo do que as zonas do aluno indicam hoje (cerca de ${previsto} min).`);
    } else if (r < 0.97) {
      subir(1);
      motivos.push(`O tempo-alvo é mais rápido que o previsto hoje (cerca de ${previsto} min): vai exigir evolução.`);
    }
  }
  const alternativas = [];
  if (gravidade > 0) {
    if (cal.semanas < p.semanas[0]) alternativas.push({ tipo: 'semanas', semanas: p.semanas[0], texto: `Usar ${p.semanas[0]} semanas (a prova mais para a frente).` });
    for (let j = ORDEM.indexOf(par.prova) - 1; j >= 0; j -= 1) {
      const menor = PROVAS[ORDEM[j]];
      if (menor.picoMin <= alcancavel && (par.kmAtuais == null || par.kmAtuais >= menor.entradaKm * 0.55 || ORDEM[j] === '5k')) {
        alternativas.push({ tipo: 'prova', prova: ORDEM[j], texto: `Fazer ${menor.nome.split(' (')[0]} agora e deixar ${nomeCurto} para depois.` });
        break;
      }
    }
  }
  return { nivel: ['viavel', 'apertado', 'nao_recomendado'][gravidade], motivos, alternativas, picoAlcancavelKm: alcancavel, picoNecessarioKm: necessario, picoIdealKm: metas.picoKm, previsaoMin: previsto, semanasRecomendadas: p.semanas, semanasEscolhidas: cal.semanas };
}

// ---------- o gerador ----------
const NOTA_FASE = {
  base: 'Construir volume com treinos leves e pouca qualidade. O corpo se adapta antes de a intensidade subir.',
  desenvolvimento: 'Entra a qualidade: limiar e intervalados melhoram a velocidade que você sustenta.',
  especifico: 'Treinos parecidos com a prova: ritmo de prova e longões mais longos, no volume mais alto do plano.',
  polimento: 'O volume cai e a intensidade fica: o corpo chega descansado e afiado.',
  prova: 'Semana da prova: pouco treino, muito sono e hidratação.',
};

function tipoDaSemana({ i, B, fase, descarga, polimento, prova }) {
  if (prova) return 'prova';
  if (polimento) return 'polimento';
  if (descarga) return 'leve';
  if (i >= B - 3 && fase === 'especifico') return 'pico';
  return fase === 'base' ? 'base' : 'progressao';
}

// Treinos fortes da semana (no máximo 2). Na semana de polimento e na da prova, um treino de ritmo curto mantém a intensidade.
function qualidadesDaSemana({ fase, tipo, par, indiceNaFase, nSess }) {
  const longa = ['21k', '30k', '42k', '55k', 'ultra'].includes(par.prova);
  const piramidal = par.distribuicao === 'piramidal';
  if (tipo === 'polimento') return ['ritmo'];
  const doModelo = qualidadesDoModelo(par.modelo, fase, { nivel: par.nivel, nSess, i: indiceNaFase, longa });
  if (doModelo) return doModelo;
  if (par.prova === 'ultra' || par.prova === '55k') {
    if (fase === 'base') return [];
    return fase === 'desenvolvimento' ? ['limiar'] : [indiceNaFase % 2 === 0 ? 'ritmo' : 'limiar'];
  }
  // Iniciante: o estímulo é intervalado e cresce aos poucos (fartlek progressivo e limiar em blocos curtos), nunca o treino contínuo de quem já corre há anos.
  if (fase === 'base') return par.nivel === 'iniciante' ? ['fartlek'] : [indiceNaFase % 2 === 0 ? 'fartlek' : 'subidas'];
  if (fase === 'desenvolvimento') {
    if (par.nivel === 'iniciante') return [indiceNaFase % 2 === 0 ? 'fartlek' : 'cruise'];
    const q = [longa || indiceNaFase % 2 === 0 ? 'limiar' : 'intervalado'];
    if (par.nivel === 'avancado' && nSess >= 5) q.push(piramidal ? 'ritmo' : longa ? 'subidas' : 'tiros');
    return q;
  }
  const q = ['ritmo'];
  if (par.nivel !== 'iniciante' && nSess >= 5) q.push(longa || piramidal ? 'limiar' : 'intervalado');
  else if (par.nivel === 'avancado' && nSess >= 4) q.push(longa || piramidal ? 'limiar' : 'intervalado');
  return q;
}

// Põe o teste de campo no lugar de um treino da semana (o primeiro que combina com `preferir`).
function colocarTeste(sessoes, preferir, ritmo) {
  const i = sessoes.findIndex((s) => preferir.includes(s.tipo));
  const alvo = i >= 0 ? i : sessoes.findIndex((s) => s.tipo === 'leve' || s.tipo === 'caminhada_corrida');
  if (alvo >= 0) sessoes[alvo] = { dia: sessoes[alvo].dia, ...fechar(sTeste(), ritmo) };
}

// Os números de uma semana, somados das sessões (volume, tempo, longão, tempo em cada zona e a distribuição leve/moderado/forte).
function agregarSemana(sessoes) {
  const zonasMin = [0, 1, 2, 3, 4].map((z) => arred(sessoes.reduce((t, s) => t + ((s.zonasMin || [])[z] || 0), 0)));
  const totalMin = zonasMin.reduce((t, x) => t + x, 0) || 1;
  return {
    volumeKm: arred(sessoes.reduce((t, s) => t + s.distanciaKm, 0)),
    duracaoMin: Math.round(sessoes.reduce((t, s) => t + s.duracaoMin, 0)),
    longaoKm: arred(sessoes.filter((s) => s.tipo === 'longao').reduce((t, s) => Math.max(t, s.distanciaKm), 0)),
    zonasMin,
    distribuicao: { leve: Math.round(((zonasMin[0] + zonasMin[1]) / totalMin) * 100), moderado: Math.round((zonasMin[2] / totalMin) * 100), forte: Math.round(((zonasMin[3] + zonasMin[4]) / totalMin) * 100) },
  };
}

// O resumo do plano inteiro (pico, maior longão, total e a distribuição média). `fases`: quantas semanas tem cada fase (ou null: recalcula).
function resumoDoPlano(semanas, fases = null) {
  const treinadas = semanas.filter((s) => s.fase !== 'prova');
  const z = [0, 1, 2, 3, 4].map((i) => treinadas.reduce((t, s) => t + s.zonasMin[i], 0));
  const totZ = z.reduce((a, b) => a + b, 0) || 1;
  const contagem = fases || semanas.reduce((m, s) => ({ ...m, [s.fase]: (m[s.fase] || 0) + 1 }), {});
  return {
    picoKm: Math.max(...semanas.map((s) => s.volumeKm)),
    longaoMaxKm: Math.max(...semanas.map((s) => s.longaoKm)),
    kmTotal: Math.round(semanas.reduce((t, s) => t + s.volumeKm, 0)),
    fases: contagem,
    distribuicaoMedia: { leve: Math.round(((z[0] + z[1]) / totZ) * 100), moderado: Math.round((z[2] / totZ) * 100), forte: Math.round(((z[3] + z[4]) / totZ) * 100) },
  };
}

function gerarPlano(par, opcoes = {}) {
  const prova = PROVAS[par.prova];
  const cal = calendario(par);
  const ritmo = criarRitmos(par.vamKmh, par.nivel);
  const metas = metasDaProva(par.prova, par.nivel, par.ultraKm);
  const distProva = distanciaDa(par.prova, par.ultraKm);
  const aliviar = aliviarDe(par);
  const taper = Math.min(par.taperSemanas || prova.taper, Math.max(1, cal.semanas - 4));
  const est = estimulosAtivos(par.estimulos, par.prova);
  const modeloDef = MODELOS[par.modelo] || MODELOS.classica;
  // Longão em dois dias seguidos: nos planos antigos só na ultra; com os interruptores, quando o personal liga (42 km em diante).
  const parcelado = est.variedade ? est.ativos.has('longao_parcelado') && ['42k', '55k', 'ultra'].includes(par.prova) : par.prova === 'ultra';
  const { dias, longao } = escolherDias(par.dias, par.nivel, par.diaLongao, parcelado);
  const nSess = dias.length;
  const diaProva = diaDaSemana(cal.dataProva);

  // Quem ainda não corre o mínimo (ou volta de lesão) começa com corrida e caminhada: etapa e duração vêm do teste, do relato do aluno e da escolha do personal.
  const kmBase = par.kmAtuais == null ? INICIO_MIN_KM[par.nivel] : par.kmAtuais;
  const entrada = entradaDe(par, kmBase);
  const caminhada = entrada !== 'regular';
  const estagio0 = estagioInicial(par, entrada);
  const etapasCaminhada = semanasDaCaminhada(entrada, estagio0, cal.semanas);
  const etapasRestantes = ULTIMA_ETAPA - estagio0 + 1;
  const passoCaminhada = (n) => Math.min(ULTIMA_ETAPA, estagio0 + Math.floor(((n - 1) * etapasRestantes) / Math.max(1, etapasCaminhada)));
  const fatorTempo = entrada === 'retorno' ? 0.8 : 1;
  const minCaminhada = (n, longo) => Math.round((longo ? 40 + Math.min(20, n * 3) : 30 + Math.min(10, n * 2)) * fatorTempo);
  // Quem começa do zero treina 3 vezes por semana (o longão e dois dias bem separados), mesmo que tenha mais dias livres.
  const diasCaminhada = caminhada ? tresDias(dias, longao) : dias;
  const sessoesCaminhada = (n) => diasCaminhada.map((d) => {
    const s = sCorridaCaminhada(passoCaminhada(n), minCaminhada(n, d === longao));
    return { dia: d, ...fechar(d === longao ? { ...s, tipo: 'longao', nome: 'Longão (corrida e caminhada)' } : s, ritmo) };
  });
  const fixos = [];
  const fixosL = [];
  for (let n = 1; n <= etapasCaminhada; n += 1) {
    const ss = sessoesCaminhada(n);
    fixos.push(arred(ss.reduce((t, s) => t + s.distanciaKm, 0)));
    fixosL.push(ss.filter((s) => s.tipo === 'longao').reduce((m, s) => Math.max(m, s.distanciaKm), 0));
  }
  if (caminhada) cal.avisos.push(entrada === 'retorno'
    ? 'Retorno de lesão: o plano começa devagar, com corrida e caminhada, sem treinos fortes e sem aceleradas nas primeiras semanas, e o volume sobe no máximo 5% por semana. Confirme a liberação do médico ou do fisioterapeuta antes de começar.'
    : `Aluno começando a correr: as ${etapasCaminhada} primeiras semanas alternam corrida e caminhada (etapa inicial ${estagio0 + 1} de ${CAMINHADA_CORRIDA.length}) e só depois vêm as corridas contínuas. O teste de Cooper ajusta o ritmo.`);

  // O que o plano busca: o personal escolhe o longão e o volume de pico; sem escolha vale a referência da prova no perfil do aluno (e o que cabe nas semanas).
  const B = cal.semanas - taper;
  const fracLongao = fracaoDoLongao(nSess);
  const tetoLongaoMin = par.nivel === 'iniciante' && prova.longaoMaxMin > 180 ? 180 : prova.longaoMaxMin;
  const tetoLongaoKm = (tetoLongaoMin * 60) / ritmo(2);
  const ambicao = AMBICOES[par.ambicao || (entrada === 'retorno' ? 'conservador' : 'ideal')];
  const longaoAlvo = par.longaoKm || Math.min(Math.round(metas.longaoKm * ambicao), tetoLongaoKm);
  const longaoInicial = caminhada ? Math.max(fixosL[fixosL.length - 1], 3) : limitar(Math.max(par.longaoAtualKm || 0, kmBase * 0.35), 3, 14);
  // Quanto o longão pode crescer por semana: o ritmo seguro do nível; se o personal escolheu o longão, o plano chega lá mesmo que peça mais (e o motor avisa).
  const passoSeguro = { iniciante: 1.2, intermediario: 1.8, avancado: 2.5 }[par.nivel] * (prova.km >= 21 ? 1.4 : 1) * (entrada === 'retorno' ? 0.7 : 1);
  const passoMax = par.longaoKm ? Math.max(passoSeguro, prova.km >= 21 ? 3 : 2.5) : passoSeguro;
  const trajLongao = trajetoriaDoLongao({ B, aliviar, nFixos: fixos.length, fixosL, inicio: longaoInicial, alvo: longaoAlvo, passoMax });
  // Com a progressão escolhida pelo personal, o volume respeita esse teto (e o longão acompanha). Sem escolha, ou se ele pediu um longão ou volume de pico, o volume sobe o que for preciso para caber o longão.
  const pisar = (!par.progressaoFixa && entrada !== 'retorno') || !!par.longaoKm || !!par.picoKm;
  const pisos = pisar ? trajLongao.L.map((l) => arred(l / fracLongao)) : [];
  const v0 = Math.max(caminhada ? fixos[0] : INICIO_MIN_KM.iniciante, kmBase);
  const picoAlvo = par.picoKm || Math.max(Math.round(metas.picoKm * ambicao), Math.ceil(trajLongao.maximo / fracLongao));
  const passosDeVolume = Math.max(1, B - fixos.length - Math.floor(B / aliviar) - 1);
  const progressaoBase = entrada === 'retorno' && !par.progressaoFixa ? Math.min(par.progressao, 5) : par.progressao; // voltando de lesão: no máximo 5% por semana, salvo escolha do personal
  const taxa = par.picoKm ? limitar(Math.ceil(((picoAlvo / v0) ** (1 / passosDeVolume) - 1) * 100), progressaoBase, 20) : progressaoBase;
  const { semanas: curva, topo } = curvaDeVolume({ total: cal.semanas, taper, v0, pico: Math.max(picoAlvo, v0, ...fixos), progressao: taxa, aliviar, fixos, pisos });
  const semanaTeste = caminhada ? etapasCaminhada + 1 : !par.vamKmh ? 1 : null;
  const meio = Math.round(B / 2);
  const idxReteste = prova.km >= 10 && B >= 10 ? curva.findIndex((s, i) => s.descarga && i + 1 >= meio) : -1;
  const semanaReteste = idxReteste >= 0 ? idxReteste + 1 : null;
  const fases = fasesDasSemanas(B, par.modelo);

  const semanas = [];
  const fasesContagem = {};
  let longaoPico = 0;

  for (let k = 0; k < cal.semanas; k += 1) {
    const n = k + 1;
    const c = curva[k];
    const inicio = somar(cal.inicio, 7 * k);
    const ehProva = !!c.prova;
    const ehPolimento = !!c.polimento && !ehProva;
    const fase = ehProva ? 'prova' : ehPolimento ? 'polimento' : fases[k];
    fasesContagem[fase] = (fasesContagem[fase] || 0) + 1;
    const tipo = tipoDaSemana({ i: k, B, fase, descarga: c.descarga, polimento: ehPolimento, prova: ehProva });
    let sessoes = [];

    if (ehProva) {
      const antes = dias.filter((d) => d < diaProva);
      if (antes.length >= 2) sessoes.push({ dia: antes[antes.length - 2], ...fechar(sAtivacao(), ritmo) });
      const ultimo = antes[antes.length - 1];
      if (ultimo != null && (antes.length < 2 || diaProva - ultimo === 1)) sessoes.push({ dia: ultimo, ...fechar(diaProva - ultimo === 1 ? sShakeout() : sAtivacao(), ritmo) });
      sessoes.push({ dia: diaProva, ...fechar(sProva(par.prova, arred(distProva), prova.zonaProva), ritmo) });
    } else if (caminhada && n <= etapasCaminhada) {
      sessoes.push(...sessoesCaminhada(n));
    } else {
      const iFase = fases.slice(0, k).filter((f) => f === fase).length;
      let quals = qualidadesDaSemana({ fase, tipo, par, indiceNaFase: Math.max(0, iFase), nSess });
      if (par.distribuicao === 'piramidal') quals = quals.map((q) => (q === 'intervalado' || q === 'tiros' ? 'moderado' : q));
      quals = quals.map((q, j) => resolverQualidade(q, est, iFase + j)).filter(Boolean); // troca pelo que está ligado (e varia de semana a semana)
      if (par.qualidadesMax != null) quals = quals.slice(0, par.qualidadesMax);
      if (entrada === 'retorno' && n <= etapasCaminhada + 2) quals = []; // voltando de lesão: sem treino forte até a corrida ficar contínua
      if (n === semanaTeste && par.nivel === 'iniciante') quals = []; // na semana do teste de Cooper, o teste é o treino forte
      if (c.descarga) quals = quals.slice(0, 1);
      quals = quals.slice(0, Math.max(0, nSess - 2));
      const papeis = papeisDosDias({ dias, longao, qualidades: quals.length, diasPernas: par.diasPernas });
      const doisDias = parcelado && fase === 'especifico' && !c.descarga && par.nivel !== 'iniciante' && dias.includes(diaDepois(longao)) && papeis[diaDepois(longao)] !== 'qualidade';
      if (doisDias) papeis[diaDepois(longao)] = 'longao2';
      quals = quals.slice(0, dias.filter((d) => papeis[d] === 'qualidade').length);
      const V = arred(c.vol * ((par.fatores && par.fatores[n]) || 1)); // o plano vivo pode ajustar semanas à frente (par.fatores)

      // Longão: vem da trajetória planejada (sobe até o alvo, cai na semana de alívio) e acompanha o polimento.
      const L = ehPolimento ? Math.max(5, longaoPico * (V / topo)) : Math.max(3, Math.min(trajLongao.L[k], V * fracLongao));
      if (!c.descarga && !ehPolimento) longaoPico = Math.max(longaoPico, L);

      // Treinos de qualidade, dentro dos limites de Daniels.
      const prog = limitar((k + 1) / Math.max(1, B), 0.6, 1);
      const feitos = quals.map((q) => construirQualidade(q, { V, prog, k, par, ehPolimento, ritmo })).map((s) => fechar(s, ritmo));
      const totalQ = feitos.reduce((t, s) => t + s.distanciaKm, 0);

      const leves = dias.filter((d) => papeis[d] === 'leve' || papeis[d] === 'recuperacao');
      const minLeve = par.nivel === 'iniciante' ? 2.5 : 3.5;
      const restante = Math.max(leves.length * minLeve, V - L - totalQ);
      const porLeve = leves.length ? Math.min(restante / leves.length, L * 0.85) : 0;
      const ritmoNoLongao = !ehPolimento && !c.descarga && fase === 'especifico' && ['21k', '30k', '42k'].includes(par.prova) ? Math.min(L * 0.4, par.nivel === 'iniciante' ? 4 : 10) : 0;
      const progressivo = est.variedade && est.ativos.has('longao_progressivo') && fase === 'especifico' && !c.descarga && !ehPolimento && !doisDias && !ritmoNoLongao && k % 2 === 0;
      const longo = fechar(progressivo ? sLongaoProgressivo(L) : sLongao(doisDias ? L * 0.6 : L, { ritmoKm: ritmoNoLongao, caminhar: par.prova === 'ultra' || par.prova === '55k', doisDias }), ritmo);
      const longo2 = doisDias ? fechar({ ...sLongao(L * 0.4, { caminhar: true }), nome: 'Longão · dia 2', nota: 'Segundo dia do longão: as pernas já chegam cansadas. Mantenha o ritmo leve e a alimentação em dia.' }, ritmo) : null;
      let q = 0;
      let jaTemEstimulos = false;
      for (const d of dias) {
        const p = papeis[d];
        if (p === 'longao') sessoes.push({ dia: d, ...longo });
        else if (p === 'longao2') sessoes.push({ dia: d, ...longo2 });
        else if (p === 'qualidade') sessoes.push({ dia: d, ...feitos[q++] });
        else if (p === 'recuperacao') sessoes.push({ dia: d, ...fechar(sRecuperacao(Math.max(2.5, porLeve * 0.8)), ritmo) });
        else {
          const comEstimulos = est.ativos.has('strides') && fase !== 'base' && !ehPolimento && !jaTemEstimulos && entrada !== 'retorno';
          jaTemEstimulos = jaTemEstimulos || comEstimulos;
          sessoes.push({ dia: d, ...fechar(sLeve(Math.max(minLeve, porLeve), comEstimulos), ritmo) });
        }
      }
    }

    // Testes de campo: no começo (quem ainda não tem VAM) e no meio do plano (reteste), no lugar de um treino.
    if (!ehProva && n === semanaTeste) colocarTeste(sessoes, ['leve', 'caminhada_corrida'], ritmo);
    else if (!ehProva && n === semanaReteste) colocarTeste(sessoes, ['limiar', 'intervalado'], ritmo);

    sessoes = sessoes.sort((a, b) => a.dia - b.dia).map((s, i) => ({ id: `s${n}-${i + 1}`, ...s, data: somar(inicio, s.dia - 1) }));
    const agg = agregarSemana(sessoes);
    const faseNome = ehProva || ehPolimento ? ROTULO_FASE[fase] : modeloDef.rotulos[fase];
    semanas.push({
      n,
      inicio,
      fase,
      faseNome,
      tipo,
      nome: ehProva ? 'Semana da prova' : ehPolimento ? `Polimento ${n - B}` : c.descarga ? 'Semana de alívio' : faseNome,
      nota: c.descarga ? 'Semana mais leve para o corpo assimilar o treino. O volume cai 25%.' : ehProva || ehPolimento ? NOTA_FASE[fase] : modeloDef.notas[fase],
      alvoKm: c.vol == null ? agg.volumeKm : arred(c.vol * ((par.fatores && par.fatores[n]) || 1)),
      ...agg,
      sessoes,
    });
  }
  // Cada semana ganha a explicação em primeira pessoa (o personal pode reescrever).
  semanas.forEach((s, i) => { s.explicacao = explicarSemana({ semana: s, anteriorKm: i > 0 ? semanas[i - 1].volumeKm : null, total: cal.semanas }); });

  return {
    versao: 1,
    prova: par.prova,
    provaNome: prova.nome,
    distanciaKm: arred(distProva),
    dataProva: cal.dataProva,
    inicio: cal.inicio,
    semanasTotal: cal.semanas,
    diaProva,
    parametros: { ...par, semanas: cal.semanas, dias, diaLongao: longao, caminhada, taper, entrada, estagioInicial: caminhada ? estagio0 : null, longaoAlvoKm: arred(longaoAlvo), picoAlvoKm: picoAlvo },
    viabilidade: viabilidade(par, cal, { picoKm: topo, longaoReal: trajLongao.maximo, longaoNecessario: Math.round(metas.longaoKm * 0.8) }),
    avisos: cal.avisos,
    resumo: resumoDoPlano(semanas, fasesContagem),
    semanas,
    ajustes: opcoes.ajustes || [],
  };
}

module.exports = { construirQualidade, sLongaoProgressivo, sLeve, sRecuperacao, sLongao, sRitmoProva, agregarSemana, resumoDoPlano, ORIGENS, fechar, PROGRESSOES, DISTRIBUICOES, NOME_COOPER, ROTULO_FASE, CAMINHADA_CORRIDA, lerParametros, calendario, curvaDeVolume, viabilidade, gerarPlano, medir, criarRitmos, somar, segundaDe, diaDaSemana, dataValida, paraTempo };
