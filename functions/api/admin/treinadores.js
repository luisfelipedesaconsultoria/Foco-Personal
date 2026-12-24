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
const { linkDeAcesso } = require('../../lib/link-acesso');
const { painelAdmin } = require('../../lib/admin-painel');
const { situacaoAssinatura, somarMeses, referenciaDoMes } = require('../../lib/planos');
const { configPlano } = require('../../lib/config-plataforma');
const { registrarAuditoria } = require('../../lib/auditoria');
const { pushTreinador } = require('../../lib/notificar');

const DIA_MS = 24 * 60 * 60 * 1000;
const reais = (c) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`;
const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

async function listar(supabase, res) {
  const { data: treinadores, error } = await supabase
    .from('treinadores')
    .select('id, nome, marca, email, plano, trial_termina_em, plano_ate, mensalidade, alunos_ativos, assinatura_solicitada_em, created_at, plano_escolhido, origem')
    .order('created_at', { ascending: false });
  if (error) throw error;
  const cfg = await configPlano(supabase);

  const { data: alunos } = await supabase.from('alunos').select('treinador_id, status');
  const contagemPorTreinador = {};
  for (const a of alunos || []) {
    if (!contagemPorTreinador[a.treinador_id]) contagemPorTreinador[a.treinador_id] = { total: 0, ativos: 0 };
    contagemPorTreinador[a.treinador_id].total += 1;
    if (a.status === 'ativo') contagemPorTreinador[a.treinador_id].ativos += 1;
  }

  const lista = (treinadores || []).map((t) => {
    const s = situacaoAssinatura(t, Date.now(), cfg);
    return {
    id: t.id,
    nome: t.nome,
    marca: t.marca,
    email: t.email,
    plano: t.plano,
    trialTerminaEm: t.trial_termina_em,
    planoAte: t.plano_ate,
    estado: s.estado,
    diasRestantes: s.diasRestantes,
    mensalidade: t.mensalidade,
    assinaturaSolicitadaEm: t.assinatura_solicitada_em,
    assinaturaRecusada: !!t.assinatura_recusada_em,
    planoEscolhido: t.plano_escolhido || null,
    origem: t.origem || 'convite',
    totalAlunos: contagemPorTreinador[t.id]?.total || 0,
    alunosAtivos: contagemPorTreinador[t.id]?.ativos || 0,
    createdAt: t.created_at,
    };
  });

  // Receita mensal recorrente: quem está com o plano em dia ou na carência (valor combinado, ou o do plano fixo).
  const mrr = lista.filter((t) => t.estado === 'ativo' || t.estado === 'em_atraso').reduce((acc, t) => acc + (t.mensalidade != null ? t.mensalidade : cfg.preco), 0);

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

async function atualizar(supabase, req, res, auth) {
  const { id, plano, mensalidade, estenderTrialDias, registrarPagamento, recusarPedido, valor: valorPago, meses } = req.body || {};
  if (!id) {
    res.status(400).json({ error: 'id é obrigatório' });
    return;
  }
  const { data: atual, error: atualError } = await supabase.from('treinadores').select('id, nome, marca, plano, trial_termina_em, plano_ate, mensalidade').eq('id', id).maybeSingle();
  if (atualError) throw atualError;
  if (!atual) {
    res.status(404).json({ error: 'Treinador não encontrado' });
    return;
  }

  // Não encontrou o pagamento do pedido: o painel do treinador volta a só consulta e ele é avisado. Se o dinheiro chegar, é só registrar o pagamento.
  if (recusarPedido === true) {
    const { data: pedido } = await supabase.from('treinadores').select('assinatura_solicitada_em, assinatura_recusada_em').eq('id', id).maybeSingle();
    if (!pedido || !pedido.assinatura_solicitada_em) {
      res.status(404).json({ error: 'Este treinador não tem pedido de assinatura aberto.' });
      return;
    }
    if (!pedido.assinatura_recusada_em) {
      const { error } = await supabase.from('treinadores').update({ assinatura_recusada_em: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      const nome = atual.marca || atual.nome;
      await pushTreinador(supabase, id, { titulo: 'Pagamento não localizado', corpo: 'Não encontramos o pagamento da sua assinatura. Confira o Pix ou fale com o suporte.', caminho: '/treinador/plano' }).catch(() => {});
      await registrarAuditoria(supabase, { acao: 'pedido', alvoId: id, alvoNome: nome, resumo: `Pedido de assinatura de ${nome} recusado: pagamento não localizado`, por: auth.email });
    }
    res.status(200).json({ success: true });
    return;
  }

  const cfg = await configPlano(supabase);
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
    campos.assinatura_recusada_em = null;
    campos.assinatura_avisada_em = null;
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
    const padrao = campos.mensalidade !== undefined && campos.mensalidade !== null ? campos.mensalidade : atual.mensalidade != null ? atual.mensalidade : cfg.preco;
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
    campos.assinatura_recusada_em = null;
    campos.assinatura_avisada_em = null;
    if (campos.mensalidade === undefined && atual.mensalidade == null) campos.mensalidade = cfg.preco;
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

  // Registro de ações: uma linha por pedido, com o que de fato mudou.
  const nome = atual.marca || atual.nome;
  const notas = [];
  if (campos.mensalidade !== undefined && campos.mensalidade !== atual.mensalidade) notas.push(`mensalidade ${atual.mensalidade != null ? reais(atual.mensalidade) : 'padrão'} → ${campos.mensalidade != null ? reais(campos.mensalidade) : 'padrão'}`);
  let acao = null;
  let resumo = '';
  if (pagamento) {
    acao = 'pagamento';
    resumo = `Pagamento de ${reais(pagamento.valor)} (${pagamento.referencia}) de ${nome}; plano vale até ${dia(campos.plano_ate)}`;
  } else if (campos.trial_termina_em && estenderTrialDias) {
    acao = 'trial';
    resumo = `Teste de ${nome} estendido em ${Math.round(Number(estenderTrialDias))} dia(s), até ${dia(campos.trial_termina_em)}`;
  } else if (campos.plano && campos.plano !== atual.plano) {
    acao = 'plano';
    resumo = campos.plano === 'ativo' ? `${nome} ativado sem vencimento (cortesia)` : `${nome} voltou para o teste`;
  } else if (notas.length) {
    acao = 'mensalidade';
    resumo = `${nome}: ${notas.shift()}`;
  }
  if (acao) await registrarAuditoria(supabase, { acao, alvoId: id, alvoNome: nome, resumo: [resumo, ...notas].join('; '), por: auth.email });
  res.status(200).json({ success: true, ...(pagamento ? { planoAte: campos.plano_ate } : {}) });
}

async function reenviarConvite(supabase, req, res, auth) {
  const { id } = req.body || {};
  if (!id) {
    res.status(400).json({ error: 'id é obrigatório' });
    return;
  }
  const { data: treinador, error } = await supabase.from('treinadores').select('id, nome, marca, email').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!treinador || !treinador.email) {
    res.status(404).json({ error: 'Treinador não encontrado' });
    return;
  }
  const link = await linkDeAcesso(admin, treinador.email);
  await registrarAuditoria(supabase, { acao: 'link', alvoId: id, alvoNome: treinador.marca || treinador.nome, resumo: `Novo link de acesso gerado para ${treinador.marca || treinador.nome}`, por: auth.email });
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
      await atualizar(supabase, req, res, auth);
      return;
    }
    if (acao === 'reenviar-convite') {
      await reenviarConvite(supabase, req, res, auth);
      return;
    }
    res.status(400).json({ error: 'acao inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
