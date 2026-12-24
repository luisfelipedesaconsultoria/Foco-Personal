// Avisos da assinatura do próprio treinador (roda no job diário das 9h, junto dos lembretes).
//
// Um aviso por situação e por período (não repete se o job rodar de novo ou perder um dia):
//   trial_acabando  — o teste termina em até 2 dias
//   trial_vencido   — o teste terminou
//   plano_vencendo  — o mês pago termina em até 3 dias
//   plano_atraso    — o mês pago venceu e está na carência
//   plano_vencido   — a carência acabou: painel só para consulta
// O aviso aparece na caixa de entrada do treinador e vai por push, se ele ativou. Os alunos nunca recebem estes avisos.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { lerPaginas } = require('../lib/atividade');
const { pushTreinador, pushAdmin } = require('../lib/notificar');
const { resumoDiarioAdmin } = require('../lib/admin-painel');
const { situacaoAssinatura, PRECO_MENSAL, CARENCIA_DIAS } = require('../lib/planos');

const reais = (centavos) => `R$ ${(centavos / 100).toFixed(2).replace('.', ',')}`;
const dia = (iso) => String(iso).slice(0, 10);

// Decide qual aviso (se algum) a situação pede. `chave` identifica o período, para não repetir.
function avisoDaSituacao(s) {
  const preco = reais(s.valor != null ? s.valor : PRECO_MENSAL);
  switch (s.estado) {
    case 'trial':
      if (s.diasRestantes != null && s.diasRestantes <= 2 && s.trialTerminaEm)
        return { regra: 'trial_acabando', chave: dia(s.trialTerminaEm), titulo: 'Seu teste está acabando', corpo: `${Math.max(s.diasRestantes, 0) === 1 ? 'Falta 1 dia' : `Faltam ${Math.max(s.diasRestantes, 0)} dias`}. Assine por ${preco}/mês para continuar cadastrando alunos e montando treinos.` };
      return null;
    case 'trial_vencido':
      return { regra: 'trial_vencido', chave: dia(s.trialTerminaEm), titulo: 'Seu teste terminou', corpo: `O painel ficou só para consulta. Assine por ${preco}/mês para voltar a cadastrar e alterar. Seus alunos continuam com acesso.` };
    case 'ativo':
      if (s.diasRestantes != null && s.diasRestantes <= 3 && s.planoAte)
        return { regra: 'plano_vencendo', chave: dia(s.planoAte), titulo: 'Sua assinatura vence em breve', corpo: `Seu mês pago termina em ${Math.max(s.diasRestantes, 0)} dia(s). Renove por ${preco} para não interromper.` };
      return null;
    case 'em_atraso':
      return { regra: 'plano_atraso', chave: dia(s.planoAte), titulo: 'Assinatura em atraso', corpo: `Seu mês pago venceu. Você tem ${CARENCIA_DIAS} dias de carência com tudo liberado. Renove por ${preco}.` };
    case 'vencido':
      return { regra: 'plano_vencido', chave: dia(s.planoAte), titulo: 'Assinatura vencida', corpo: `O painel ficou só para consulta. Renove por ${preco} para voltar a cadastrar e alterar. Seus alunos continuam com acesso.` };
    default:
      return null;
  }
}

async function avisarAssinaturas({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { motivo: 'Supabase não configurado' };
  const total = { avisos: 0 };
  const treinadores = await lerPaginas(() => supabase.from('treinadores').select('id, plano, trial_termina_em, plano_ate, mensalidade, assinatura_solicitada_em'));
  const itens = [];
  for (const t of treinadores || []) {
    const situacao = situacaoAssinatura(t, agora);
    itens.push({ estado: situacao.estado, diasRestantes: situacao.diasRestantes, pedido: !!t.assinatura_solicitada_em });
    const aviso = avisoDaSituacao(situacao);
    if (!aviso) continue;
    // Já avisou neste período? (a tabela de envios guarda o treinador sem aluno)
    const { data: feito } = await supabase.from('automacao_envios').select('id').eq('treinador_id', t.id).eq('regra', aviso.regra).eq('chave', aviso.chave).limit(1);
    if (feito && feito.length) continue;
    const { error } = await supabase.from('automacao_envios').insert({ treinador_id: t.id, aluno_id: null, regra: aviso.regra, chave: aviso.chave, enviado_em: new Date(agora).toISOString() });
    if (error) continue;
    await supabase.from('notificacoes').insert({ treinador_id: t.id, aluno_id: null, audience: 'Assinatura', titulo: aviso.titulo, corpo: aviso.corpo, tipo: 'assinatura' });
    await pushTreinador(supabase, t.id, { titulo: aviso.titulo, corpo: aviso.corpo, caminho: '/treinador/plano' });
    total.avisos += 1;
  }
  // Um resumo só para a administração, no mesmo horário dos avisos aos treinadores.
  const resumo = resumoDiarioAdmin(itens);
  if (resumo) {
    await pushAdmin(supabase, resumo);
    total.resumoAdmin = true;
  }
  return total;
}

module.exports = { avisarAssinaturas, avisoDaSituacao };
