// Prova de progresso: o que mudou do primeiro registro até agora (ou desde a avaliação anterior), numa leitura só:
// medidas, cargas, foto lado a lado e uma frase de destaque. Tudo sai do que o app já guarda
// (avaliações, evolução do corpo e séries de treino): ninguém preenche nada novo.

const { diasEntre, hojeBR, diaDe, somarDias } = require('./agenda');
const { lerPaginas } = require('./atividade');

const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// `sentido`: o que é melhorar. 'menor' e 'maior' pintam de verde ou laranja; 'neutro' só mostra a mudança
// (peso e circunferência de braço ou coxa dependem do objetivo de cada aluno).
const METRICAS = [
  { chave: 'cintura', rotulo: 'Cintura', unidade: 'cm', sentido: 'menor', minimo: 1, valor: (p) => p.cintura },
  { chave: 'abdomen', rotulo: 'Abdômen', unidade: 'cm', sentido: 'menor', minimo: 1, valor: (p) => p.abdomen },
  { chave: 'gordura', rotulo: 'Gordura corporal', unidade: '%', sentido: 'menor', minimo: 0.5, valor: (p) => p.gordura },
  { chave: 'massaMagra', rotulo: 'Massa magra', unidade: 'kg', sentido: 'maior', minimo: 0.5, valor: (p) => p.massaMagra },
  { chave: 'peso', rotulo: 'Peso', unidade: 'kg', sentido: 'neutro', minimo: 0.1, valor: (p) => p.peso },
  { chave: 'braco', rotulo: 'Braço', unidade: 'cm', sentido: 'neutro', minimo: 0.5, valor: (p) => p.braco },
  { chave: 'coxa', rotulo: 'Coxa', unidade: 'cm', sentido: 'neutro', minimo: 0.5, valor: (p) => p.coxa },
];

const media = (a, b) => (a !== null && b !== null ? arred((a + b) / 2) : a !== null ? a : b);

// Um registro de avaliação vira um ponto: data, números e fotos.
function pontoDaAvaliacao(a) {
  const m = a.medidas || {};
  const r = a.resultado || {};
  return {
    id: a.id,
    data: String(a.data).slice(0, 10),
    peso: num(m.peso),
    cintura: num(m.cintura),
    abdomen: num(m.abdomen),
    gordura: num(r.gordura) ?? num(m.gordura),
    massaMagra: num(r.massaMagraKg) ?? num(m.massa_muscular),
    braco: media(num(m.braco_d), num(m.braco_e)),
    coxa: media(num(m.coxa_d), num(m.coxa_e)),
    fotos: Array.isArray(a.fotos) ? a.fotos : [],
    esquema: Array.isArray(a.esquema) ? a.esquema : null,
  };
}

// Evolução do corpo registrada fora de uma avaliação (o personal lança peso e medidas direto).
function pontoDoPeriodo(p) {
  return { id: p.id, data: String(p.created_at || '').slice(0, 10), peso: num(p.peso), cintura: num(p.cintura), abdomen: null, gordura: num(p.gordura), massaMagra: null, braco: null, coxa: null, fotos: [], esquema: null };
}

const temNumero = (p) => METRICAS.some((m) => m.valor(p) !== null);

function tempoTexto(dias) {
  if (dias < 14) return `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  if (dias < 60) return `${Math.round(dias / 7)} semanas`;
  const meses = Math.round(dias / 30);
  return `${meses} ${meses === 1 ? 'mês' : 'meses'}`;
}
const virgula = (n) => String(n).replace('.', ',');

// Epley, só até 12 repetições (igual à tela de progressão).
const umRM = (carga, reps) => (reps >= 1 && reps <= 12 && carga > 0 ? carga * (1 + reps / 30) : 0);

// Cargas: por exercício, o melhor do dia. Compara o dia de partida (último treino até `de`, ou o primeiro depois dele) com o mais recente.
function compararCargas(registros, de, hoje) {
  const porExercicio = new Map();
  const dias = new Set();
  for (const r of registros) {
    const dia = String(r.dia);
    if (dia < de || dia > hoje) continue;
    dias.add(dia);
    const nome = String(r.exercicio_nome || '').trim();
    const carga = Number(r.carga) || 0;
    const reps = Number(r.reps) || 0;
    if (!nome || carga <= 0) continue;
    const mapa = porExercicio.get(nome) || new Map();
    const d = mapa.get(dia) || { dia, carga: 0, reps: 0, e1rm: 0 };
    const e = umRM(carga, reps);
    if (e > d.e1rm || (e === 0 && d.e1rm === 0 && carga > d.carga)) Object.assign(d, { carga, reps, e1rm: e });
    mapa.set(dia, d);
    porExercicio.set(nome, mapa);
  }
  const itens = [];
  for (const [nome, mapa] of porExercicio) {
    const sessoes = [...mapa.values()].sort((a, b) => (a.dia < b.dia ? -1 : 1));
    if (sessoes.length < 2) continue;
    const valor = (s) => (s.e1rm > 0 ? s.e1rm : s.carga);
    const inicio = sessoes[0];
    const fim = sessoes[sessoes.length - 1];
    if (!(valor(inicio) > 0)) continue;
    const pct = arred(((valor(fim) - valor(inicio)) / valor(inicio)) * 100);
    itens.push({ nome, antes: { carga: inicio.carga, reps: inicio.reps, dia: inicio.dia }, depois: { carga: fim.carga, reps: fim.reps, dia: fim.dia }, variacaoPct: pct });
  }
  itens.sort((a, b) => b.variacaoPct - a.variacaoPct);
  return { itens, treinos: dias.size };
}

// Foto antes e depois na mesma posição (a de frente, quando houver).
function parDeFotos(pontos, de, ate) {
  const comFoto = pontos.filter((p) => p.fotos.length && p.data >= de && p.data <= ate);
  if (comFoto.length < 2) return null;
  const antes = comFoto[0];
  const depois = comFoto[comFoto.length - 1];
  const comuns = depois.fotos.filter((f) => antes.fotos.some((g) => g.campo === f.campo));
  if (!comuns.length) return null;
  const escolhida = comuns.find((f) => /frente|front/i.test(f.campo)) || comuns[0];
  const rotulos = Object.fromEntries(((depois.esquema || []).filter((c) => c.tipo === 'foto')).map((c) => [c.key, c.label]));
  return {
    campo: escolhida.campo,
    rotulo: rotulos[escolhida.campo] || (/frente|front/i.test(escolhida.campo) ? 'Frente' : escolhida.campo),
    antes: { data: antes.data, path: antes.fotos.find((g) => g.campo === escolhida.campo).path },
    depois: { data: depois.data, path: escolhida.path },
  };
}

function comparar(pontos, deIdx, ateIdx, registros, hoje) {
  const antes = pontos[deIdx];
  const depois = pontos[ateIdx];
  const dias = Math.max(0, diasEntre(antes.data, depois.data));
  const medidas = [];
  for (const m of METRICAS) {
    const a = m.valor(antes);
    const b = m.valor(depois);
    if (a === null || b === null) continue;
    const delta = arred(b - a, 2);
    let situacao = 'igual';
    if (Math.abs(delta) >= m.minimo) situacao = m.sentido === 'neutro' ? 'mudou' : (m.sentido === 'menor' ? delta < 0 : delta > 0) ? 'melhorou' : 'piorou';
    medidas.push({ chave: m.chave, rotulo: m.rotulo, unidade: m.unidade, antes: a, depois: b, delta, situacao });
  }
  const cargas = compararCargas(registros, antes.data, hoje);
  const fotos = parDeFotos(pontos, antes.data, depois.data);

  // Frase de destaque: a melhora que mais pesa (cada tipo de medida tem a sua escala).
  const candidatos = [];
  for (const m of medidas) {
    if (m.situacao !== 'melhorou') continue;
    const q = Math.abs(m.delta);
    if (m.chave === 'cintura' || m.chave === 'abdomen') candidatos.push({ nota: q, texto: `${m.chave === 'cintura' ? 'Sua cintura' : 'Seu abdômen'} diminuiu ${virgula(q)} cm em ${tempoTexto(dias)}.` });
    else if (m.chave === 'gordura') candidatos.push({ nota: q * 1.5, texto: `Seu percentual de gordura caiu ${virgula(q)} ${q === 1 ? 'ponto' : 'pontos'} em ${tempoTexto(dias)}.` });
    else if (m.chave === 'massaMagra') candidatos.push({ nota: q * 2, texto: `Você ganhou ${virgula(q)} kg de massa magra em ${tempoTexto(dias)}.` });
  }
  const melhorCarga = cargas.itens.find((c) => c.variacaoPct >= 5);
  if (melhorCarga) {
    candidatos.push({ nota: melhorCarga.variacaoPct / 10, texto: `Sua carga no ${melhorCarga.nome} subiu ${Math.round(melhorCarga.variacaoPct)}%: de ${virgula(melhorCarga.antes.carga)} kg para ${virgula(melhorCarga.depois.carga)} kg.` });
  }
  candidatos.sort((a, b) => b.nota - a.nota);
  let destaque = candidatos[0] ? candidatos[0].texto : null;
  if (!destaque && cargas.treinos >= 3) destaque = `${cargas.treinos} treinos feitos em ${tempoTexto(Math.max(dias, 1))}. É a constância que muda o corpo.`;
  if (!destaque) destaque = 'Seu ponto de partida está registrado. Continue: a diferença aparece na próxima avaliação.';

  return {
    de: antes.data,
    ate: depois.data,
    dias,
    medidas,
    cargas: cargas.itens.filter((c) => c.variacaoPct !== 0).slice(0, 4),
    treinos: cargas.treinos,
    fotos,
    destaque,
    melhorou: candidatos.length > 0,
  };
}

// avaliacoes: linhas de `avaliacoes` · periodos: linhas de `periodos` · registros: séries com `dia` (AAAA-MM-DD) ·
// Devolve { possui, pontos, inicio, ultima }: `inicio` compara o primeiro e o último registro; `ultima`, os dois últimos.
function montarProgresso({ avaliacoes = [], periodos = [], registros = [], hoje }) {
  const ligados = new Set(avaliacoes.map((a) => a.periodo_id).filter(Boolean));
  const pontos = [
    ...avaliacoes.map(pontoDaAvaliacao),
    ...periodos.filter((p) => !ligados.has(p.id)).map(pontoDoPeriodo),
  ]
    .filter((p) => p.data && (temNumero(p) || p.fotos.length))
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));

  const saida = { possui: pontos.length > 0, registros: pontos.length, inicio: null, ultima: null };
  if (pontos.length >= 2) {
    saida.inicio = comparar(pontos, 0, pontos.length - 1, registros, hoje);
    if (pontos.length >= 3) saida.ultima = comparar(pontos, pontos.length - 2, pontos.length - 1, registros, hoje);
  }
  return saida;
}

// Calcula a prova de progresso de um aluno (usado por esta rota e pelo aviso de "parabéns pela evolução").
async function progressoDoAluno(supabase, alunoId, agora = Date.now()) {
  const hoje = hojeBR(agora);
  const [{ data: avaliacoes, error: e1 }, { data: periodos, error: e2 }] = await Promise.all([
    supabase.from('avaliacoes').select('*').eq('aluno_id', alunoId).order('data', { ascending: true }).limit(200),
    supabase.from('periodos').select('id, peso, cintura, gordura, created_at').eq('aluno_id', alunoId).order('created_at', { ascending: true }).limit(200),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const desde = somarDias(hoje, -400);
  const series = await lerPaginas(() => supabase.from('treino_registros').select('exercicio_nome, reps, carga, created_at').eq('aluno_id', alunoId).gte('created_at', new Date(Date.parse(`${desde}T00:00:00Z`)).toISOString()).order('created_at', { ascending: true }));
  const registros = (series || []).map((r) => ({ ...r, dia: diaDe(r.created_at) }));
  return montarProgresso({ avaliacoes: avaliacoes || [], periodos: periodos || [], registros, hoje });
}

module.exports = { progressoDoAluno, montarProgresso, tempoTexto, METRICAS };
