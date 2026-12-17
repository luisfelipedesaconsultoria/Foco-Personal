// Ficha de saúde do aluno: o que o personal já sabe sobre o corpo dele, registrado uma vez e usado em todo lugar
// (montagem da periodização, mobilidade e alongamento, métodos, testes físicos e a lista Atenção).
//   regioes      onde há cuidado (ombro, joelho, lombar, quadril, pescoço, punho ou cotovelo, tornozelo): o mesmo vocabulário de lib/complementos.js
//   liberacao    o personal registrou que o aluno tem liberação médica ({ em: 'AAAA-MM-DD' })
//   dispensadas  regiões que a dor dos treinos sugeriu e o personal decidiu não incluir (a sugestão não volta)
// O app não diagnostica nada: só lembra o que o personal registrou. A liberação só é exigida quando o PAR-Q do aluno tem
// alerta (alguma resposta "sim"), que é a própria orientação do questionário: procurar o médico antes de intensificar.
// Guardada em alunos.saude (jsonb). Quem trava a periodização é a regra `saude.travar` do personal (desligada por padrão).

const { REGIOES, regioesDoTexto } = require('./complementos');
const { efetivas } = require('./regras');
const { hojeBR } = require('./agenda');

const DOR_MINIMA = 2; // ocorrências de dor numa região (últimos 60 dias) para sugerir incluir na ficha
const DATA = /^\d{4}-\d{2}-\d{2}$/;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const regiaoValida = (r) => typeof r === 'string' && Object.prototype.hasOwnProperty.call(REGIOES, r);
const unicas = (lista) => [...new Set((Array.isArray(lista) ? lista : []).filter(regiaoValida))];

// Lê o que está guardado (ou nada) já limpo: lista sem repetição, liberação válida ou nula.
function lerGuardada(saude) {
  const s = obj(saude);
  const l = obj(s.liberacao);
  const liberacao = typeof l.em === 'string' && DATA.test(l.em) ? { em: l.em } : null;
  return { regioes: unicas(s.regioes), liberacao, dispensadas: unicas(s.dispensadas) };
}

// Junta o que o personal mandou à ficha atual. Devolve { ficha } ou { erro }.
//   regioes: ['joelho', ...]                lista completa de cuidados (substitui a anterior)
//   liberacao: { registrada }               false apaga; true mantém a data antiga ou usa hoje
//   dispensar: 'joelho'                     para de sugerir essa região a partir da dor dos treinos
function aplicar(atual, corpo, hoje = hojeBR()) {
  const ficha = lerGuardada(atual);
  const b = obj(corpo);
  if (b.regioes !== undefined) {
    if (!Array.isArray(b.regioes) || b.regioes.length > Object.keys(REGIOES).length || !b.regioes.every(regiaoValida)) return { erro: 'Região de cuidado inválida.' };
    ficha.regioes = unicas(b.regioes);
    ficha.dispensadas = ficha.dispensadas.filter((r) => !ficha.regioes.includes(r));
  }
  if (b.liberacao !== undefined) {
    const l = obj(b.liberacao);
    if (typeof l.registrada !== 'boolean') return { erro: 'Informe se a liberação médica foi registrada.' };
    if (!l.registrada) ficha.liberacao = null;
    else ficha.liberacao = { em: ficha.liberacao ? ficha.liberacao.em : hoje };
  }
  if (b.dispensar !== undefined) {
    if (!regiaoValida(b.dispensar)) return { erro: 'Região de cuidado inválida.' };
    if (!ficha.dispensadas.includes(b.dispensar)) ficha.dispensadas.push(b.dispensar);
  }
  return { ficha };
}

// Onde o aluno relatou dor nos treinos (feedbacks com dor e o local em texto livre) e ainda não está na ficha.
// `feedbacks`: [{ dor_local }]. Cada ocorrência conta uma vez por região.
function sugerirRegioes(feedbacks, ficha, minimo = DOR_MINIMA) {
  const vezes = new Map();
  for (const f of feedbacks || []) for (const r of regioesDoTexto(f && f.dor_local)) vezes.set(r, (vezes.get(r) || 0) + 1);
  return [...vezes.entries()]
    .filter(([r, n]) => n >= minimo && !ficha.regioes.includes(r) && !ficha.dispensadas.includes(r))
    .sort((a, b) => b[1] - a[1])
    .map(([regiao, n]) => ({ regiao, rotulo: REGIOES[regiao].rotulo, vezes: n }));
}

// Situação de saúde de um aluno. `anamnese`: { termo_aceito, alerta } do PAR-Q (ou nulo); `regras`: as efetivas do aluno.
function situacao({ ficha, anamnese, regras }) {
  const parq = !anamnese || !anamnese.termo_aceito ? 'sem_resposta' : anamnese.alerta ? 'alerta' : 'sem_alerta';
  const exigeLiberacao = parq === 'alerta' && !ficha.liberacao;
  return {
    regioes: ficha.regioes,
    liberacao: ficha.liberacao,
    parq,
    exigeLiberacao,
    travado: exigeLiberacao && !!(regras && regras.saude && regras.saude.travar),
  };
}

async function situacaoDoAluno(supabase, { alunoId, treinadorId }) {
  const [{ data: aluno, error: e1 }, { data: treinador }, { data: anamnese, error: e2 }] = await Promise.all([
    supabase.from('alunos').select('id, regras, saude').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle(),
    supabase.from('treinadores').select('id, regras, tolerancia_atraso_dias').eq('id', treinadorId).maybeSingle(),
    supabase.from('anamneses').select('termo_aceito, alerta').eq('aluno_id', alunoId).maybeSingle(),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  if (!aluno) {
    const err = new Error('Aluno não encontrado');
    err.status = 404;
    throw err;
  }
  const ficha = lerGuardada(aluno.saude);
  return { ficha, ...situacao({ ficha, anamnese, regras: efetivas(treinador, aluno) }) };
}

// A ficha completa para a tela: situação + regiões que a dor dos treinos sugere incluir.
async function fichaDoAluno(supabase, { alunoId, treinadorId }) {
  const { ficha, ...sit } = await situacaoDoAluno(supabase, { alunoId, treinadorId });
  const desde = new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString();
  const { data, error } = await supabase.from('treino_feedbacks').select('dor_local').eq('aluno_id', alunoId).eq('dor', true).gte('created_at', desde).limit(200);
  if (error) throw error;
  return { ...sit, sugestoes: sugerirRegioes(data, ficha) };
}

async function salvarFicha(supabase, { alunoId, treinadorId, corpo }) {
  const { data: aluno, error } = await supabase.from('alunos').select('id, saude').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle();
  if (error) throw error;
  if (!aluno) {
    const err = new Error('Aluno não encontrado');
    err.status = 404;
    throw err;
  }
  const r = aplicar(aluno.saude, corpo);
  if (r.erro) {
    const err = new Error(r.erro);
    err.status = 400;
    throw err;
  }
  const { error: e2 } = await supabase.from('alunos').update({ saude: r.ficha }).eq('id', alunoId).eq('treinador_id', treinadorId);
  if (e2) throw e2;
  return fichaDoAluno(supabase, { alunoId, treinadorId });
}

// Antes de periodizar: com a regra ligada, PAR-Q com alerta e sem liberação registrada trava (409 com o motivo).
// Só lê a ficha (alunos.saude) quando a regra está ligada e o PAR-Q tem alerta: com a regra desligada, que é o padrão,
// periodizar não depende de nada novo no banco.
async function exigirLiberacao(supabase, { alunoId, treinadorId }) {
  const [{ data: aluno }, { data: treinador }] = await Promise.all([
    supabase.from('alunos').select('id, regras').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle(),
    supabase.from('treinadores').select('id, regras').eq('id', treinadorId).maybeSingle(),
  ]);
  if (!aluno || !efetivas(treinador, aluno).saude.travar) return;
  const { data: anamnese } = await supabase.from('anamneses').select('termo_aceito, alerta').eq('aluno_id', alunoId).maybeSingle();
  if (!anamnese || !anamnese.termo_aceito || !anamnese.alerta) return;
  const { data: ficha } = await supabase.from('alunos').select('saude').eq('id', alunoId).maybeSingle();
  if (lerGuardada(ficha && ficha.saude).liberacao) return;
  const err = new Error('O questionário de saúde (PAR-Q) deste aluno tem alerta e a liberação médica ainda não foi registrada. Registre a liberação na ficha de saúde do aluno para periodizar.');
  err.status = 409;
  throw err;
}

module.exports = { REGIOES, lerGuardada, aplicar, sugerirRegioes, situacao, situacaoDoAluno, fichaDoAluno, salvarFicha, exigirLiberacao };
