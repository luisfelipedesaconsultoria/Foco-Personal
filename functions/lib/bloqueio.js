// Bloqueio por atraso, decidido no servidor. Valem as regras do aluno (exceção dele ou padrão do personal):
// se o bloqueio está desligado, nada trava; se está ligado, uma cobrança pendente vencida além da tolerância pausa o treino.
// O app do aluno também calcula (para mostrar a tela de aviso na hora); aqui é a garantia de que não dá para contornar.

const { efetivas } = require('./regras');
const { hojeBR, somarDias } = require('./agenda');

// { bloqueado, ativo, toleranciaDias, cobrancas: [{ id, referencia, data }] } de um aluno.
async function situacaoBloqueio(supabase, alunoId, hoje = hojeBR()) {
  const { data: aluno } = await supabase.from('alunos').select('id, treinador_id, regras').eq('id', alunoId).maybeSingle();
  if (!aluno) return { bloqueado: false, ativo: false, toleranciaDias: 0, cobrancas: [] };
  const { data: treinador } = await supabase.from('treinadores').select('id, regras, tolerancia_atraso_dias, gamificacao').eq('id', aluno.treinador_id).maybeSingle();
  const { bloqueio } = efetivas(treinador, aluno);
  if (!bloqueio.ativo) return { bloqueado: false, ativo: false, toleranciaDias: bloqueio.toleranciaDias, cobrancas: [] };
  const { data: pend } = await supabase.from('pagamentos').select('id, referencia, data').eq('aluno_id', alunoId).eq('status', 'pendente');
  const vencidas = (pend || []).filter((p) => somarDias(String(p.data).slice(0, 10), bloqueio.toleranciaDias) < hoje);
  return { bloqueado: vencidas.length > 0, ativo: true, toleranciaDias: bloqueio.toleranciaDias, cobrancas: vencidas.map((p) => ({ id: p.id, referencia: p.referencia, data: String(p.data).slice(0, 10) })) };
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

module.exports = { situacaoBloqueio, exigirAcesso, estaBloqueado };
