// Vendas avulsas do personal: aula avulsa e pacote de aulas (regras e contas em lib/vendas.js).
// GET  /api/vendas[?alunoId=|avaliadoId=] — as vendas (mais novas primeiro) com o saldo de cada pacote e um resumo:
//      { ativo, vendas: [{ id, tipo, titulo, pessoa: { tipo: 'aluno'|'avaliado', id, nome }, quantidade, valorHora, desconto, valorTotal, data,
//        validadeEm, status, pagoEm, usadas, saldo, situacao, obs }], resumo: { aReceber, recebidoMes, pacotesAbertos, aulasRestantes } }.
//      Valores em centavos. `usadas`, `saldo` e `situacao` só existem em pacote ('aberto' | 'acabou' | 'vencido').
// POST /api/vendas — registra uma venda: { alunoId | avaliadoId, tipo: 'aula'|'pacote', planoId?, quantidade?, valorHora?, desconto?: { tipo: 'pct'|'reais', valor },
//      validadeDias?, pago? }. Para aluno cadastrado, a venda recebida também vira uma cobrança paga (recibo e Contabilidade).
// POST /api/vendas?acao=pagar    { id } — dá baixa no recebimento de uma venda pendente.
// POST /api/vendas?acao=ajustar  { id, delta: 1 | -1 } — o personal soma uma aula dada (extra) ou desfaz uma baixa do pacote.
// POST /api/vendas?acao=excluir  { id } — apaga uma venda pendente (a recebida, só nos primeiros minutos, para desfazer engano).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { hojeBR, limitesDoMes } = require('../lib/tempo');
const { limparVenda, saldoDosPacotes, diasDeAula, receber } = require('../lib/vendas');

const DESFAZER_MINUTOS = 30;
const CAMPOS = 'id, aluno_id, avaliado_id, tipo, titulo, quantidade, valor_hora, desconto, valor_total, data, validade_em, status, pago_em, pagamento_id, ajuste_aulas, obs, created_at';

// Saldo dos pacotes dados: aluno cadastrado usa as presenças dele; avaliado só o ajuste manual do personal.
async function saldos(supabase, pacotes, hoje) {
  const porAluno = {};
  const avulsos = [];
  for (const p of pacotes) (p.aluno_id ? (porAluno[p.aluno_id] = porAluno[p.aluno_id] || []) : avulsos).push(p);
  const mapa = {};
  const alunoIds = Object.keys(porAluno);
  const desde = pacotes.reduce((m, p) => (p.data < m ? p.data : m), hoje);
  const dias = alunoIds.length ? await diasDeAula(supabase, alunoIds, desde) : {};
  for (const id of alunoIds) Object.assign(mapa, saldoDosPacotes(porAluno[id], dias[id] || [], hoje));
  Object.assign(mapa, saldoDosPacotes(avulsos, [], hoje));
  return mapa;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');
    const hoje = hojeBR();
    const { data: treinador } = await supabase.from('treinadores').select('planos_pagamento, vendas_ativas').eq('id', auth.treinadorId).maybeSingle();
    const ativo = !treinador || treinador.vendas_ativas !== false;

    if (req.method === 'GET') {
      let consulta = supabase.from('vendas_avulsas').select(CAMPOS).eq('treinador_id', auth.treinadorId).order('data', { ascending: false }).order('created_at', { ascending: false }).limit(300);
      if (req.query.alunoId) consulta = consulta.eq('aluno_id', String(req.query.alunoId));
      if (req.query.avaliadoId) consulta = consulta.eq('avaliado_id', String(req.query.avaliadoId));
      const { data: linhas, error } = await consulta;
      if (error) throw error;
      const lista = linhas || [];
      const alunoIds = [...new Set(lista.map((v) => v.aluno_id).filter(Boolean))];
      const avaliadoIds = [...new Set(lista.map((v) => v.avaliado_id).filter(Boolean))];
      const [alunos, avaliados] = await Promise.all([
        alunoIds.length ? supabase.from('alunos').select('id, nome').in('id', alunoIds) : { data: [] },
        avaliadoIds.length ? supabase.from('avaliados').select('id, nome').in('id', avaliadoIds) : { data: [] },
      ]);
      const nomeAluno = Object.fromEntries((alunos.data || []).map((a) => [a.id, a.nome]));
      const nomeAvaliado = Object.fromEntries((avaliados.data || []).map((a) => [a.id, a.nome]));
      const mapa = await saldos(supabase, lista.filter((v) => v.tipo === 'pacote'), hoje);
      const { inicioMes, inicioProx } = limitesDoMes();

      let aReceber = 0;
      let recebidoMes = 0;
      let pacotesAbertos = 0;
      let aulasRestantes = 0;
      const vendas = lista.map((v) => {
        if (v.status === 'pendente') aReceber += v.valor_total;
        else if (v.pago_em && String(v.pago_em).slice(0, 10) >= inicioMes && String(v.pago_em).slice(0, 10) < inicioProx) recebidoMes += v.valor_total;
        const s = v.tipo === 'pacote' ? mapa[v.id] : null;
        if (s && s.situacao === 'aberto') {
          pacotesAbertos += 1;
          aulasRestantes += s.saldo;
        }
        return {
          id: v.id,
          tipo: v.tipo,
          titulo: v.titulo,
          pessoa: v.aluno_id ? { tipo: 'aluno', id: v.aluno_id, nome: nomeAluno[v.aluno_id] || 'Aluno' } : { tipo: 'avaliado', id: v.avaliado_id, nome: nomeAvaliado[v.avaliado_id] || 'Avaliado' },
          quantidade: v.quantidade,
          valorHora: v.valor_hora,
          desconto: v.desconto,
          valorTotal: v.valor_total,
          data: v.data,
          validadeEm: v.validade_em,
          status: v.status,
          pagoEm: v.pago_em,
          usadas: s ? s.usadas : null,
          saldo: s ? s.saldo : null,
          situacao: s ? s.situacao : null,
          obs: v.obs,
        };
      });
      res.status(200).json({ success: true, ativo, vendas, resumo: { aReceber, recebidoMes, pacotesAbertos, aulasRestantes } });
      return;
    }

    const body = req.body || {};

    if (req.query.acao === 'pagar' || req.query.acao === 'ajustar' || req.query.acao === 'excluir') {
      if (!body.id) {
        res.status(400).json({ error: 'id é obrigatório' });
        return;
      }
      const { data: venda, error } = await supabase.from('vendas_avulsas').select(CAMPOS).eq('id', String(body.id)).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (error) throw error;
      if (!venda) {
        res.status(404).json({ error: 'Venda não encontrada' });
        return;
      }

      if (req.query.acao === 'pagar') {
        if (venda.status !== 'pago') await receber(supabase, venda);
        res.status(200).json({ success: true });
        return;
      }

      if (req.query.acao === 'ajustar') {
        const delta = Number(body.delta);
        if (venda.tipo !== 'pacote' || (delta !== 1 && delta !== -1)) {
          res.status(400).json({ error: 'Só dá para ajustar as aulas de um pacote (delta 1 ou -1).' });
          return;
        }
        const atual = (await saldos(supabase, [venda], hoje))[venda.id];
        if (delta === 1 && atual.saldo <= 0) {
          res.status(400).json({ error: 'Este pacote já usou todas as aulas.' });
          return;
        }
        if (delta === -1 && atual.usadas <= 0) {
          res.status(400).json({ error: 'Este pacote ainda não tem aula dada para desfazer.' });
          return;
        }
        const { error: e2 } = await supabase.from('vendas_avulsas').update({ ajuste_aulas: (venda.ajuste_aulas || 0) + delta }).eq('id', venda.id);
        if (e2) throw e2;
        res.status(200).json({ success: true });
        return;
      }

      // excluir
      const minutos = (Date.now() - Date.parse(venda.created_at)) / 60000;
      if (venda.status === 'pago' && minutos > DESFAZER_MINUTOS) {
        res.status(400).json({ error: `Uma venda já recebida só pode ser apagada nos primeiros ${DESFAZER_MINUTOS} minutos.` });
        return;
      }
      const { error: e3 } = await supabase.from('vendas_avulsas').delete().eq('id', venda.id);
      if (e3) throw e3;
      if (venda.pagamento_id) await supabase.from('pagamentos').delete().eq('id', venda.pagamento_id);
      res.status(200).json({ success: true });
      return;
    }

    if (!ativo) {
      res.status(403).json({ error: 'As vendas avulsas estão desligadas no seu Perfil.' });
      return;
    }
    const alunoId = body.alunoId ? String(body.alunoId) : null;
    const avaliadoId = body.avaliadoId ? String(body.avaliadoId) : null;
    if (!!alunoId === !!avaliadoId) {
      res.status(400).json({ error: 'Escolha para quem é a venda: um aluno ou um avaliado.' });
      return;
    }
    if (alunoId) await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
    else {
      const { data: av } = await supabase.from('avaliados').select('id').eq('id', avaliadoId).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!av) {
        res.status(404).json({ error: 'Avaliado não encontrado' });
        return;
      }
    }
    const r = limparVenda(body, { catalogo: Array.isArray(treinador && treinador.planos_pagamento) ? treinador.planos_pagamento : [], hoje });
    if (r.erro) {
      res.status(400).json({ error: r.erro });
      return;
    }
    const { data: criada, error } = await supabase.from('vendas_avulsas').insert({ ...r.linha, treinador_id: auth.treinadorId, aluno_id: alunoId, avaliado_id: avaliadoId, status: 'pendente', pago_em: null, ajuste_aulas: 0 }).select(CAMPOS).single();
    if (error) throw error;
    if (r.linha.status === 'pago') await receber(supabase, criada);
    res.status(200).json({ success: true, id: criada.id });
  } catch (e) {
    console.error('Erro em /api/vendas:', e.message);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erro interno' });
  }
};
