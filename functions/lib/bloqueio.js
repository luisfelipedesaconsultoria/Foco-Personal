// Bloqueio por atraso, decidido no servidor. Valem as regras do aluno (exceção dele ou padrão do personal):
// se o bloqueio está desligado, nada trava; se está ligado, uma cobrança pendente vencida além da tolerância pausa o treino.
// Quem pagou e avisou não fica trancado esperando o personal conferir: o aviso libera o treino por PROVISORIO_HORAS, a contar do primeiro aviso
// (avisar de novo não renova). Se o personal recusa o aviso ("não recebi"), volta a pausar na hora e o aviso não libera mais aquela cobrança.
// A decisão é só do servidor: o app do aluno mostra o que vem daqui (campo `bloqueio` de /api/pagamentos), em todas as telas.

const { efetivas } = require('./regras');
const { hojeBR, somarDias } = require('./agenda');

const PROVISORIO_HORAS = 48;
const HORA_MS = 60 * 60 * 1000;

// Esta cobrança vencida está coberta por um aviso de pagamento ainda dentro do prazo e não recusado?
function emProvisorio(p, agora = Date.now()) {
  if (!p.aviso_pagamento_em || p.aviso_recusado_em) return false;
  const aviso = Date.parse(p.aviso_pagamento_em);
  return !Number.isNaN(aviso) && agora - aviso < PROVISORIO_HORAS * HORA_MS;
}

// { bloqueado, ativo, toleranciaDias, provisorio, aguardando, cobrancas: [{ id, referencia, data }] } de um aluno.
//   provisorio: o personal liberou o aviso provisório (regra); aguardando: cobranças vencidas liberadas por um aviso, à espera da conferência.
async function situacaoBloqueio(supabase, alunoId, hoje = hojeBR(), agora = Date.now()) {
  const { data: aluno } = await supabase.from('alunos').select('id, treinador_id, regras').eq('id', alunoId).maybeSingle();
  if (!aluno) return { bloqueado: false, ativo: false, toleranciaDias: 0, provisorio: false, aguardando: 0, cobrancas: [] };
  const { data: treinador } = await supabase.from('treinadores').select('id, regras, tolerancia_atraso_dias, gamificacao').eq('id', aluno.treinador_id).maybeSingle();
  const { bloqueio } = efetivas(treinador, aluno);
  const base = { toleranciaDias: bloqueio.toleranciaDias, provisorio: bloqueio.provisorio };
  if (!bloqueio.ativo) return { bloqueado: false, ativo: false, ...base, aguardando: 0, cobrancas: [] };
  // select('*'): a coluna aviso_recusado_em vem da migração 0062; sem ela, o aviso só vale como "ainda não recusado".
  const { data: pend } = await supabase.from('pagamentos').select('*').eq('aluno_id', alunoId).eq('status', 'pendente');
  const vencidas = (pend || []).filter((p) => somarDias(String(p.data).slice(0, 10), bloqueio.toleranciaDias) < hoje);
  const liberadas = bloqueio.provisorio ? vencidas.filter((p) => emProvisorio(p, agora)) : [];
  const travando = vencidas.filter((p) => !liberadas.includes(p));
  return { bloqueado: travando.length > 0, ativo: true, ...base, aguardando: liberadas.length, cobrancas: travando.map((p) => ({ id: p.id, referencia: p.referencia, data: String(p.data).slice(0, 10) })) };
}

// Barra o aluno com mensalidade vencida (402). O personal agindo em nome do aluno (atendimento presencial) nunca é barrado.
async function exigirAcesso(supabase, auth) {
  if (!auth || auth.role !== 'aluno' || auth.registradoPor === 'treinador') return;
  const s = await situacaoBloqueio(supabase, auth.alunoId);
  if (s.bloqueado) {
    const err = new Error('Seu acesso ao treino está pausado: há uma mensalidade em atraso. Regularize em Pagamentos ou fale com seu personal.');
    err.status = 402;
    err.bloqueado = true;
    throw err;
  }
}

// Mesma checagem sem lançar erro: para as leituras que respondem "vazio" em vez de falhar.
async function estaBloqueado(supabase, auth) {
  try {
    await exigirAcesso(supabase, auth);
    return false;
  } catch (err) {
    if (err.bloqueado) return true;
    throw err;
  }
}

module.exports = { situacaoBloqueio, exigirAcesso, estaBloqueado, emProvisorio, PROVISORIO_HORAS };
