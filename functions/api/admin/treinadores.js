// GET  /api/admin/treinadores — lista todos os treinadores da plataforma +
//      estatísticas agregadas (só o admin vê isso).
// POST /api/admin/treinadores?acao=atualizar — muda plano (trial/ativo),
//      mensalidade (em centavos) e/ou estende o trial em N dias.
// POST /api/admin/treinadores?acao=reenviar-convite — gera um link de acesso
//      novo para o treinador (o link anterior expira).

const admin = require('../../lib/firebase-admin');
const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');
const { funil } = require('../../lib/eventos');
const { painelAdmin } = require('../../lib/admin-painel');
const { PRECO_MENSAL, situacaoAssinatura, somarMeses, referenciaDoMes } = require('../../lib/planos');

const DIA_MS = 24 * 60 * 60 * 1000;

async function listar(supabase, res) {
  const { data: treinadores, error } = await supabase
    .from('treinadores')
    .select('id, nome, marca, email, plano, trial_termina_em, plano_ate, mensalidade, alunos_ativos, assinatura_solicitada_em, created_at, plano_escolhido, origem')
    .order('created_at', { ascending: false });
  if (error) throw error;

  const { data: alunos } = await supabase.from('alunos').select('treinador_id, status');
  const contagemPorTreinador = {};
  for (const a of alunos || []) {
    if (!contagemPorTreinador[a.treinador_id]) contagemPorTreinador[a.treinador_id] = { total: 0, ativos: 0 };
    contagemPorTreinador[a.treinador_id].total += 1;
    if (a.status === 'ativo') contagemPorTreinador[a.treinador_id].ativos += 1;
  }

  const lista = (treinadores || []).map((t) => ({
    id: t.id,
    nome: t.nome,
    marca: t.marca,
    email: t.email,
    plano: t.plano,
    trialTerminaEm: t.trial_termina_em,
    planoAte: t.plano_ate,
    estado: situacaoAssinatura(t).estado,
    diasRestantes: situacaoAssinatura(t).diasRestantes,
    mensalidade: t.mensalidade,
    assinaturaSolicitadaEm: t.assinatura_solicitada_em,
    planoEscolhido: t.plano_escolhido || null,
    origem: t.origem || 'convite',
    totalAlunos: contagemPorTreinador[t.id]?.total || 0,
    alunosAtivos: contagemPorTreinador[t.id]?.ativos || 0,
    createdAt: t.created_at,
  }));

  // Receita mensal recorrente: quem está com o plano em dia ou na carência (valor combinado, ou o do plano fixo).
  const mrr = lista.filter((t) => t.estado === 'ativo' || t.estado === 'em_atraso').reduce((acc, t) => acc + (t.mensalidade != null ? t.mensalidade : PRECO_MENSAL), 0);

  // Funil de uso (eventos). Se a consulta falhar, o painel continua sem ele.
  let funilEtapas = [];
  try {
    funilEtapas = await funil(supabase);
  } catch (err) {
    console.warn('Funil indisponível:', err.message);
  }

  res.status(200).json({
    funil: funilEtapas,
    treinadores: lista,
    stats: {
      totalTreinadores: lista.length,
      emTrial: lista.filter((t) => t.plano === 'trial').length,
      ativos: lista.filter((t) => t.plano === 'ativo').length,
      emAtraso: lista.filter((t) => t.estado === 'em_atraso' || t.estado === 'vencido').length,
      totalAlunos: lista.reduce((acc, t) => acc + t.totalAlunos, 0),
      mrr,
      ...painelAdmin(lista),
    },
  });
}

async function atualizar(supabase, req, res) {
  const { id, plano, mensalidade, estenderTrialDias, registrarPagamento, valor: valorPago, meses } = req.body || {};
  if (!id) {
    res.status(400).json({ error: 'id é obrigatório' });
    return;
  }
  const { data: atual, error: atualError } = await supabase.from('treinadores').select('id, plano, trial_termina_em, plano_ate, mensalidade').eq('id', id).maybeSingle();
  if (atualError) throw atualError;
  if (!atual) {
    res.status(404).json({ error: 'Treinador não encontrado' });
    return;
  }

  const campos = {};
  if (plano !== undefined) {
    if (plano !== 'trial' && plano !== 'ativo') {
      res.status(400).json({ error: "plano deve ser 'trial' ou 'ativo'" });
      return;
    }
    campos.plano = plano;
  }
  if (mensalidade !== undefined) {
    if (mensalidade === null || mensalidade === '') {
      campos.mensalidade = null;
    } else {
      const valor = Math.round(Number(mensalidade));
      if (!Number.isFinite(valor) || valor < 0 || valor > 100000000) {
        res.status(400).json({ error: 'mensalidade inválida' });
        return;
      }
      campos.mensalidade = valor;
    }
  }
  if (estenderTrialDias !== undefined && estenderTrialDias !== null && estenderTrialDias !== '') {
    const dias = Math.round(Number(estenderTrialDias));
    if (!Number.isFinite(dias) || dias < 1 || dias > 365) {
      res.status(400).json({ error: 'estenderTrialDias deve estar entre 1 e 365' });
      return;
    }
    // Estende a partir do fim do trial atual (ou de hoje, se já venceu).
    const base = Math.max(Date.now(), atual.trial_termina_em ? new Date(atual.trial_termina_em).getTime() : 0);
    campos.trial_termina_em = new Date(base + dias * DIA_MS).toISOString();
    if (campos.plano === undefined) campos.plano = 'trial';
  }
  // Ao ativar o plano pago o trial deixa de valer. Ativar "na mão" (sem registrar pagamento) não tem vencimento: é cortesia.
  if (campos.plano === 'ativo') {
    campos.trial_termina_em = null;
    campos.assinatura_solicitada_em = null; // pedido atendido
    campos.plano_ate = null;
  }
  if (campos.plano === 'trial') campos.plano_ate = null;

  // Registrar o pagamento do mês: ativa o plano e soma `meses` (1 a 12) ao fim do período pago.
  let pagamento = null;
  if (registrarPagamento === true) {
    const qtd = meses === undefined || meses === null || meses === '' ? 1 : Math.round(Number(meses));
    if (!Number.isFinite(qtd) || qtd < 1 || qtd > 12) {
      res.status(400).json({ error: 'meses deve estar entre 1 e 12' });
      return;
    }
    const padrao = campos.mensalidade !== undefined && campos.mensalidade !== null ? campos.mensalidade : atual.mensalidade != null ? atual.mensalidade : PRECO_MENSAL;
    const valor = valorPago === undefined || valorPago === null || valorPago === '' ? padrao * qtd : Math.round(Number(valorPago));
    if (!Number.isFinite(valor) || valor < 0 || valor > 100000000) {
      res.status(400).json({ error: 'valor inválido' });
      return;
    }
    // Renova a partir do fim do período atual; se já venceu, conta a partir de hoje.
    const inicio = new Date(Math.max(Date.now(), atual.plano_ate ? new Date(atual.plano_ate).getTime() : 0));
    const ate = somarMeses(inicio, qtd);
    campos.plano = 'ativo';
    campos.plano_ate = ate.toISOString();
    campos.trial_termina_em = null;
    campos.assinatura_solicitada_em = null;
    if (campos.mensalidade === undefined && atual.mensalidade == null) campos.mensalidade = PRECO_MENSAL;
    pagamento = { treinador_id: id, valor, referencia: qtd === 1 ? referenciaDoMes(inicio) : `${referenciaDoMes(inicio)} +${qtd} meses`, periodo_ate: ate.toISOString(), origem: 'manual' };
  }

  if (!Object.keys(campos).length) {
    res.status(400).json({ error: 'Nada para atualizar' });
    return;
  }

  let pagamentoId = null;
  if (pagamento) {
    const { data: criado, error: pagError } = await supabase.from('assinatura_pagamentos').insert(pagamento).select('id').single();
    if (pagError) throw pagError;
    pagamentoId = criado && criado.id;
  }
  const { error } = await supabase.from('treinadores').update(campos).eq('id', id);
  if (error) {
    if (pagamentoId) await supabase.from('assinatura_pagamentos').delete().eq('id', pagamentoId); // não deixa pagamento sem plano
    throw error;
  }
  res.status(200).json({ success: true, ...(pagamento ? { planoAte: campos.plano_ate } : {}) });
}

async function reenviarConvite(supabase, req, res) {
  const { id } = req.body || {};
  if (!id) {
    res.status(400).json({ error: 'id é obrigatório' });
    return;
  }
  const { data: treinador, error } = await supabase.from('treinadores').select('id, email').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!treinador || !treinador.email) {
    res.status(404).json({ error: 'Treinador não encontrado' });
    return;
  }
  const actionCodeSettings = {
    url: `${process.env.APP_URL || 'https://sistemafocopersonal.web.app'}/confirmando`,
    handleCodeInApp: true,
  };
  const link = await admin.auth().generateSignInWithEmailLink(treinador.email, actionCodeSettings);
  res.status(200).json({ success: true, link });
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
      await listar(supabase, res);
      return;
    }

    const acao = req.query.acao;
    if (acao === 'atualizar') {
      await atualizar(supabase, req, res);
      return;
    }
    if (acao === 'reenviar-convite') {
      await reenviarConvite(supabase, req, res);
      return;
    }
    res.status(400).json({ error: 'acao inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
