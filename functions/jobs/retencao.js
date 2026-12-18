// Limpeza diária do que só ocupa espaço. Só apaga o que ninguém mais usa:
//  - avisos (notificacoes) JÁ LIDOS com mais de 180 dias (as curtidas saem junto, em cascata);
//  - registros de envio das automações (automacao_envios) com mais de 500 dias. Eles só existem para não avisar
//    duas vezes a mesma coisa; as chaves repetem no máximo uma vez por ano (aniversário), então 500 dias é folga.
// NÃO mexe em séries de treino, sessões de cardio, avaliações nem pagamentos: são o histórico do aluno.
// Apaga em lotes e limita o trabalho por rodada para nunca estourar o tempo da função.

const { getSupabaseAdmin } = require('../lib/supabase-admin');

const DIA_MS = 24 * 3600 * 1000;
const AVISOS_LIDOS_DIAS = 180;
const ENVIOS_DIAS = 500;
const LOTE = 500;
const MAX_LOTES = 20;

async function apagarEmLotes(montarBusca, tabela, supabase) {
  let apagados = 0;
  for (let i = 0; i < MAX_LOTES; i += 1) {
    const { data, error } = await montarBusca().limit(LOTE);
    if (error) throw error;
    const ids = (data || []).map((r) => r.id);
    if (!ids.length) break;
    const { error: e2 } = await supabase.from(tabela).delete().in('id', ids);
    if (e2) throw e2;
    apagados += ids.length;
    if (ids.length < LOTE) break;
  }
  return apagados;
}

async function limparAntigos({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { avisos: 0, envios: 0 };
  const limiteAvisos = new Date(agora - AVISOS_LIDOS_DIAS * DIA_MS).toISOString();
  const limiteEnvios = new Date(agora - ENVIOS_DIAS * DIA_MS).toISOString();
  const avisos = await apagarEmLotes(() => supabase.from('notificacoes').select('id').eq('lido', true).lt('enviado_em', limiteAvisos), 'notificacoes', supabase);
  const envios = await apagarEmLotes(() => supabase.from('automacao_envios').select('id').lt('enviado_em', limiteEnvios), 'automacao_envios', supabase);
  return { avisos, envios };
}

// Tentativas de cadastro e erros de código por endereço (tabela tentativas_codigo): só valem pela última hora; guarda 2 dias de folga.
const TENTATIVAS_DIAS = 2;
async function limparTentativas({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { tentativas: 0 };
  const limite = new Date(agora - TENTATIVAS_DIAS * DIA_MS).toISOString();
  return { tentativas: await apagarEmLotes(() => supabase.from('tentativas_codigo').select('id').lt('created_at', limite), 'tentativas_codigo', supabase) };
}

module.exports = { limparAntigos, limparTentativas, AVISOS_LIDOS_DIAS, ENVIOS_DIAS, TENTATIVAS_DIAS };
