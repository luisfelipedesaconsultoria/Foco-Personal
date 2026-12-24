// Assistente do personal, "fazer sozinho": todo dia às 9h (Brasília) o app envia, no nome do personal, só o que ele deixou em "Sozinho":
// acolhimento, retomada, marco da meta e dica pelo diagnóstico (comunicação de baixo risco). Agenda e renovação de ciclo nunca saem daqui.
// No máximo UMA mensagem por aluno por dia (a mais urgente) e, no fim, um resumo para o personal ver o que foi enviado.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { lerPaginas } = require('../lib/atividade');
const { trialVencido } = require('../lib/auth-server');
const { avisarTreinador } = require('../lib/notificar');
const { carregar, executar, AUTOMATICOS } = require('../lib/assistente');

const ROTULO = { acolhimento: 'boas-vindas', abandono: 'retomada', marco: 'marco da meta', dicas: 'dica' };
const primeiroNome = (nome) => String(nome || '').split(' ')[0];

async function rodarAssistente({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { motivo: 'Supabase não configurado' };
  const total = { enviados: 0, treinadores: 0 };
  const treinadores = await lerPaginas(() => supabase.from('treinadores').select('id, plano, trial_termina_em, plano_ate'));
  for (const t of treinadores || []) {
    if (trialVencido(t)) continue;
    try {
      const { itens, alunos } = await carregar(supabase, t.id, agora);
      const feitos = [];
      const jaHoje = new Set();
      for (const item of itens) {
        if (item.modo !== 'sozinho' || !AUTOMATICOS.includes(item.tipo) || jaHoje.has(item.alunoId)) continue;
        jaHoje.add(item.alunoId);
        await executar(supabase, { treinadorId: t.id, item, aluno: alunos.find((a) => a.id === item.alunoId), agora });
        feitos.push(item);
      }
      if (!feitos.length) continue;
      total.enviados += feitos.length;
      total.treinadores += 1;
      const lista = feitos.slice(0, 4).map((i) => `${primeiroNome(i.nome)} (${ROTULO[i.tipo]})`).join(', ');
      await avisarTreinador(supabase, t.id, {
        regra: 't_assistente',
        titulo: feitos.length === 1 ? 'O assistente enviou 1 mensagem' : `O assistente enviou ${feitos.length} mensagens`,
        corpo: `${lista}${feitos.length > 4 ? ` e mais ${feitos.length - 4}` : ''}. Foram as ações que você deixou em "Sozinho".`,
        tipo: 'assistente_feito',
        caminho: '/treinador/preparado',
      });
    } catch (err) {
      console.error('assistente falhou para', t.id, err.message);
    }
  }
  return total;
}

module.exports = { rodarAssistente };
