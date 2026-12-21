// Financeiro da plataforma (só o admin).
// GET  /api/admin/financeiro                    — resumo (recebido no mês, vencimentos, atrasos, últimos 6 meses) e os últimos pagamentos.
// GET  /api/admin/financeiro?treinadorId=…      — só os pagamentos desse treinador (com os estornos).
// POST /api/admin/financeiro?acao=estornar      — { pagamentoId, motivo }: desfaz o pagamento mais recente do treinador e volta o vencimento.

const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');
const { situacaoAssinatura } = require('../../lib/planos');
const { configPlano } = require('../../lib/config-plataforma');
const { resumoFinanceiro, planejarEstorno, limparMotivo } = require('../../lib/financeiro-admin');
const { registrarAuditoria } = require('../../lib/auditoria');

const LIMITE_PAGAMENTOS = 500;
const COLUNAS = 'id, treinador_id, valor, referencia, periodo_ate, origem, pago_em';
const reais = (c) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`;
const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

// Junta o estorno (se houver) a cada pagamento.
async function comEstornos(supabase, pagamentos) {
  const ids = pagamentos.map((p) => p.id);
  const { data: estornos } = ids.length ? await supabase.from('assinatura_estornos').select('pagamento_id, motivo, criado_em').in('pagamento_id', ids) : { data: [] };
  const porPagamento = new Map((estornos || []).map((e) => [e.pagamento_id, e]));
  return pagamentos.map((p) => {
    const e = porPagamento.get(p.id);
    return { id: p.id, treinadorId: p.treinador_id, valor: p.valor, referencia: p.referencia, periodoAte: p.periodo_ate, origem: p.origem, pagoEm: p.pago_em, estornado: !!e, estornoMotivo: e ? e.motivo : null, estornadoEm: e ? e.criado_em : null };
  });
}

async function listar(supabase, req, res) {
  const treinadorId = req.query && req.query.treinadorId;
  if (treinadorId) {
    const { data, error } = await supabase.from('assinatura_pagamentos').select(COLUNAS).eq('treinador_id', treinadorId).order('pago_em', { ascending: false }).limit(24);
    if (error) throw error;
    res.status(200).json({ pagamentos: await comEstornos(supabase, data || []) });
    return;
  }

  const cfg = await configPlano(supabase);
  const [{ data: treinadores, error: e1 }, { data: pagos, error: e2 }] = await Promise.all([
    supabase.from('treinadores').select('id, nome, marca, email, plano, trial_termina_em, plano_ate, mensalidade'),
    supabase.from('assinatura_pagamentos').select(COLUNAS).order('pago_em', { ascending: false }).limit(LIMITE_PAGAMENTOS),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const agora = Date.now();
  const lista = (treinadores || []).map((t) => ({ id: t.id, nome: t.nome, marca: t.marca, email: t.email, planoAte: t.plano_ate, mensalidade: t.mensalidade, estado: situacaoAssinatura(t, agora, cfg).estado }));
  const quem = new Map((treinadores || []).map((t) => [t.id, t.marca || t.nome || t.email || 'Treinador']));
  const pagamentos = (await comEstornos(supabase, pagos || [])).map((p) => ({ ...p, treinador: quem.get(p.treinadorId) || 'Treinador removido' }));
  res.status(200).json({ resumo: resumoFinanceiro({ treinadores: lista, pagamentos, agora, precoPadrao: cfg.preco }), pagamentos });
}

async function estornar(supabase, req, res, auth) {
  const { pagamentoId } = req.body || {};
  if (!pagamentoId) {
    res.status(400).json({ error: 'pagamentoId é obrigatório' });
    return;
  }
  const motivo = limparMotivo((req.body || {}).motivo);
  const { data: pagamento, error } = await supabase.from('assinatura_pagamentos').select(COLUNAS).eq('id', pagamentoId).maybeSingle();
  if (error) throw error;
  if (!pagamento) {
    res.status(404).json({ error: 'Pagamento não encontrado.' });
    return;
  }
  const [{ data: doTreinador }, { data: treinador }] = await Promise.all([
    supabase.from('assinatura_pagamentos').select(COLUNAS).eq('treinador_id', pagamento.treinador_id),
    supabase.from('treinadores').select('id, nome, marca, plano, plano_ate').eq('id', pagamento.treinador_id).maybeSingle(),
  ]);
  const lista = await comEstornos(supabase, doTreinador || []);
  const plano = planejarEstorno((doTreinador || []).map((p) => ({ ...p, estornado: lista.find((x) => x.id === p.id).estornado })), pagamentoId);

  // Só mexe no vencimento de quem está com o plano pago; quem voltou para o teste só tem o pagamento marcado.
  const mexePlano = !!treinador && treinador.plano === 'ativo';
  const { error: erroEstorno } = await supabase.from('assinatura_estornos').insert({
    pagamento_id: pagamentoId,
    treinador_id: pagamento.treinador_id,
    valor: pagamento.valor,
    motivo,
    plano_ate_antes: treinador ? treinador.plano_ate : null,
    plano_ate_depois: mexePlano ? plano.planoAte : treinador ? treinador.plano_ate : null,
  });
  if (erroEstorno) throw erroEstorno;
  if (mexePlano) {
    const { error: erroPlano } = await supabase.from('treinadores').update({ plano_ate: plano.planoAte }).eq('id', pagamento.treinador_id);
    if (erroPlano) {
      await supabase.from('assinatura_estornos').delete().eq('pagamento_id', pagamentoId); // não deixa estorno sem o plano ajustado
      throw erroPlano;
    }
  }
  const nome = treinador ? treinador.marca || treinador.nome : null;
  await registrarAuditoria(supabase, {
    acao: 'estorno',
    alvoId: pagamento.treinador_id,
    alvoNome: nome,
    resumo: `Estorno de ${reais(pagamento.valor)} (${pagamento.referencia}) de ${nome || 'treinador'}${mexePlano ? `; plano passa a vencer em ${dia(plano.planoAte)}` : ''}. Motivo: ${motivo}`,
    detalhes: { pagamentoId, valor: pagamento.valor, motivo },
    por: auth.email,
  });
  res.status(200).json({ success: true, planoAte: mexePlano ? plano.planoAte : null });
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'admin');
    if (req.method === 'GET') {
      await listar(supabase, req, res);
      return;
    }
    if (req.query.acao === 'estornar') {
      await estornar(supabase, req, res, auth);
      return;
    }
    res.status(400).json({ error: 'acao inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
