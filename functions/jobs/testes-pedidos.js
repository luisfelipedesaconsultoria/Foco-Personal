// Lembrete dos testes pedidos: o aluno online que não fez os testes recebe UM lembrete 3 dias depois do pedido e outro aos 7 (nunca mais).
// Só roda para quem deixou ligada a regra `testes_lembrete` (padrão do personal e exceção por aluno).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { notificarAluno } = require('../lib/notificar');
const { trialVencido } = require('../lib/auth-server');
const { configuracao } = require('../lib/automacoes');
const { automacaoDoAluno } = require('../lib/regras');

const DIA_MS = 24 * 60 * 60 * 1000;
const PRAZOS = [3, 7]; // dias depois do envio para o 1º e o 2º lembrete

async function rodarLembretesDeTestes({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { motivo: 'Supabase não configurado' };
  const { data: pedidos } = await supabase.from('testes_pedidos').select('id, aluno_id, treinador_id, testes, lembretes, enviado_em').eq('status', 'pendente').lt('lembretes', PRAZOS.length);
  const total = { lembretes: 0 };
  for (const p of pedidos || []) {
    if (!p.enviado_em || agora - Date.parse(p.enviado_em) < PRAZOS[p.lembretes] * DIA_MS) continue;
    const [{ data: t }, { data: a }] = await Promise.all([
      supabase.from('treinadores').select('id, plano, trial_termina_em, plano_ate, automacoes, regras').eq('id', p.treinador_id).maybeSingle(),
      supabase.from('alunos').select('id, status, regras, tipo').eq('id', p.aluno_id).maybeSingle(),
    ]);
    if (!t || !a || a.status !== 'ativo' || trialVencido(t)) continue;
    const cfg = configuracao(t.automacoes);
    if (!automacaoDoAluno(a, 'testes_lembrete', cfg.ativo.testes_lembrete, t.regras)) continue;
    const faltam = (p.testes || []).filter((x) => x.estado === 'pendente').length;
    if (!faltam) continue;
    await notificarAluno(supabase, { treinadorId: p.treinador_id, alunoId: p.aluno_id, titulo: 'Seus testes estão esperando', corpo: `${faltam === 1 ? 'Falta 1 teste rápido' : `Faltam ${faltam} testes rápidos`} para o seu personal ajustar o seu treino. Leva poucos minutos.`, tipo: 'testes_pedido', caminho: '/aluno/testes', regra: 'testes_lembrete' });
    await supabase.from('testes_pedidos').update({ lembretes: p.lembretes + 1 }).eq('id', p.id);
    total.lembretes += 1;
  }
  return total;
}

module.exports = { rodarLembretesDeTestes, PRAZOS };
