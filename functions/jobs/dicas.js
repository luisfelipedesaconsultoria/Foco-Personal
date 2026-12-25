// Dicas do personal: todo dia às 9h (Brasília), nos dias da semana que o personal marcou, cada aluno ativo recebe UMA dica
// (aviso no app e push), escolhida pelo nível e pelo objetivo dele (lib/dicas.js). Só roda para quem ligou a regra `dicas`
// (padrão do personal e exceção por aluno). Nada sai duas vezes no mesmo dia: cada envio fica em automacao_envios.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { notificarAluno } = require('../lib/notificar');
const { trialVencido } = require('../lib/auth-server');
const { configuracao } = require('../lib/automacoes');
const { automacaoDoAluno } = require('../lib/regras');
const { emLotes, lerPaginas } = require('../lib/atividade');
const { proximaDica, resumoCurto } = require('../lib/dicas');

const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
const diaBR = (ms) => fmtDia.format(new Date(ms));
const diaDaSemana = (dia) => new Date(`${dia}T12:00:00Z`).getUTCDay(); // 0 = domingo

async function rodarDicas({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { motivo: 'Supabase não configurado' };
  const hoje = diaBR(agora);
  const dow = diaDaSemana(hoje);
  const total = { dicas: 0 };

  const treinadores = await lerPaginas(() => supabase.from('treinadores').select('id, plano, trial_termina_em, plano_ate, automacoes, regras'));
  for (const t of treinadores || []) {
    if (trialVencido(t)) continue;
    const cfg = configuracao(t.automacoes);
    if (!cfg.dicasDias.includes(dow)) continue;
    const dicas = await lerPaginas(() => supabase.from('dicas_personal').select('id, titulo, corpo, niveis, objetivos, ativa, created_at').eq('treinador_id', t.id).eq('ativa', true));
    if (!dicas.length) continue;
    const todos = await lerPaginas(() => supabase.from('alunos').select('id, status, nivel, objetivo, regras, tipo').eq('treinador_id', t.id));
    const alunos = (todos || []).filter((a) => a.status === 'ativo' && automacaoDoAluno(a, 'dicas', cfg.ativo.dicas, t.regras));
    if (!alunos.length) continue;
    const envios = await emLotes(alunos.map((a) => a.id), (lote) => supabase.from('automacao_envios').select('aluno_id, chave').in('aluno_id', lote).eq('regra', 'dica'));
    for (const a of alunos) {
      const dica = proximaDica(dicas, a, envios.filter((e) => e.aluno_id === a.id), hoje);
      if (!dica) continue;
      await notificarAluno(supabase, { treinadorId: t.id, alunoId: a.id, titulo: dica.titulo, corpo: resumoCurto(dica.corpo), tipo: 'dica', caminho: `/aluno/dicas?dica=${dica.id}`, regra: 'dicas' });
      await supabase.from('automacao_envios').insert({ treinador_id: t.id, aluno_id: a.id, regra: 'dica', chave: `${hoje}|${dica.id}`, enviado_em: new Date(agora).toISOString() });
      total.dicas += 1;
    }
  }
  return total;
}

module.exports = { rodarDicas };
