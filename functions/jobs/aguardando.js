// Lembrete de aluno aguardando aprovação (D5): o personal recebe UM aviso quando alguém espera a aprovação dele há mais de 24 horas.
// Sem coluna nova: o job roda uma vez por dia (9h), então só vale quem se cadastrou na janela de 24 a 48 horas atrás, e cada aluno cai nela uma única vez.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { pushTreinador } = require('../lib/notificar');
const { trialVencido } = require('../lib/auth-server');

const HORA_MS = 60 * 60 * 1000;

async function rodarAguardando({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { motivo: 'Supabase não configurado' };
  const de = new Date(agora - 48 * HORA_MS).toISOString();
  const ate = new Date(agora - 24 * HORA_MS).toISOString();
  const { data: esperando } = await supabase.from('alunos').select('id, treinador_id, nome, created_at').eq('status', 'aguardando').gte('created_at', de).lt('created_at', ate);
  const porTreinador = new Map();
  for (const a of esperando || []) porTreinador.set(a.treinador_id, [...(porTreinador.get(a.treinador_id) || []), a]);
  const total = { avisos: 0 };
  for (const [treinadorId, lista] of porTreinador) {
    const { data: t } = await supabase.from('treinadores').select('id, plano, trial_termina_em, plano_ate').eq('id', treinadorId).maybeSingle();
    if (!t || trialVencido(t)) continue;
    const corpo = lista.length === 1 ? `${lista[0].nome} espera a sua aprovação há mais de 1 dia.` : `${lista.length} alunos esperam a sua aprovação há mais de 1 dia.`;
    await pushTreinador(supabase, treinadorId, { titulo: 'Aluno esperando aprovação', corpo, caminho: '/treinador/atencao' });
    total.avisos += 1;
  }
  return total;
}

module.exports = { rodarAguardando };
