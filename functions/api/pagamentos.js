// GET  /api/pagamentos — aluno vê os próprios; treinador vê pendências e os
//      últimos pagos de todos os alunos dele.
// POST /api/pagamentos — treinador registra uma cobrança para um aluno seu
//      ({ alunoId, referencia, data, valor?, status? }); valor em centavos. Cobrança "pendente" bloqueia
//      os recursos do aluno até ser paga.
// POST /api/pagamentos?acao=marcar — treinador dá baixa ou reabre uma cobrança
//      ({ id, status: 'pago' | 'pendente' }).
// POST /api/pagamentos?acao=avisar — aluno avisa o treinador que já pagou uma
//      cobrança pendente ({ id }). O treinador confirma a baixa.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');

const DATA_RE = /^\d{4}-\d{2}-\d{2}$/;

function dataValida(s) {
  if (!DATA_RE.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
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

    if (req.method === 'POST') {
      // O aluno avisa que já pagou (o treinador confirma a baixa).
      if (req.query.acao === 'avisar') {
        requireRole(auth, 'aluno');
        const { id } = req.body || {};
        if (!id) {
          res.status(400).json({ error: 'id é obrigatório' });
          return;
        }
        const { data: cobranca, error: cobrancaError } = await supabase
          .from('pagamentos')
          .update({ aviso_pagamento_em: new Date().toISOString() })
          .eq('id', id)
          .eq('aluno_id', auth.alunoId)
          .eq('status', 'pendente')
          .select('referencia')
          .maybeSingle();
        if (cobrancaError) throw cobrancaError;
        if (!cobranca) {
          res.status(404).json({ error: 'Cobrança não encontrada ou já paga.' });
          return;
        }
        const { data: aluno } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
        // Aparece para o treinador (tipo "recebido" não entra no feed do aluno).
        await supabase.from('notificacoes').insert({
          treinador_id: auth.treinadorId,
          aluno_id: auth.alunoId,
          titulo: 'Aluno avisou que pagou',
          corpo: `${aluno?.nome || 'Aluno'} informou o pagamento de ${cobranca.referencia}. Confira no Pix e dê baixa em Financeiro.`,
          tipo: 'pagamento_recebido',
        });
        res.status(200).json({ success: true });
        return;
      }

      requireRole(auth, 'treinador');
      const body = req.body || {};

      if (req.query.acao === 'marcar') {
        if (!body.id || !['pago', 'pendente'].includes(body.status)) {
          res.status(400).json({ error: "id e status ('pago' ou 'pendente') são obrigatórios" });
          return;
        }
        // Só altera cobrança de aluno do próprio treinador.
        const { data: alunos } = await supabase.from('alunos').select('id').eq('treinador_id', auth.treinadorId);
        const ids = (alunos || []).map((a) => a.id);
        const { data, error } = ids.length
          ? await supabase.from('pagamentos').update({ status: body.status }).eq('id', body.id).in('aluno_id', ids).select('id')
          : { data: [], error: null };
        if (error) throw error;
        if (!data || !data.length) {
          res.status(404).json({ error: 'Cobrança não encontrada' });
          return;
        }
        res.status(200).json({ success: true });
        return;
      }

      const referencia = String(body.referencia || '').trim();
      if (!body.alunoId || !referencia || referencia.length > 60) {
        res.status(400).json({ error: 'Informe o aluno e a referência da cobrança (ex.: Dezembro/2026).' });
        return;
      }
      if (!dataValida(String(body.data || ''))) {
        res.status(400).json({ error: 'Data de vencimento inválida.' });
        return;
      }
      const status = body.status === 'pago' ? 'pago' : 'pendente';
      let valor = null;
      if (body.valor !== undefined && body.valor !== null && body.valor !== '') {
        valor = Math.round(Number(body.valor));
        if (!Number.isFinite(valor) || valor < 0 || valor > 100000000) {
          res.status(400).json({ error: 'Valor inválido.' });
          return;
        }
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, body.alunoId);
      const { error } = await supabase.from('pagamentos').insert({ aluno_id: body.alunoId, referencia, data: body.data, status, valor });
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    if (auth.role === 'treinador') {
      const { data: alunos } = await supabase.from('alunos').select('id, nome').eq('treinador_id', auth.treinadorId);
      const alunoIds = (alunos || []).map((a) => a.id);
      const nomeMap = Object.fromEntries((alunos || []).map((a) => [a.id, a.nome]));
      let pendentes = [];
      let pagos = [];
      if (alunoIds.length) {
        const [p, g] = await Promise.all([
          supabase.from('pagamentos').select('*').in('aluno_id', alunoIds).eq('status', 'pendente').order('data'),
          supabase.from('pagamentos').select('*').in('aluno_id', alunoIds).eq('status', 'pago').order('data', { ascending: false }).limit(15),
        ]);
        if (p.error) throw p.error;
        if (g.error) throw g.error;
        pendentes = p.data || [];
        pagos = g.data || [];
      }
      const mapear = (x) => ({ id: x.id, alunoId: x.aluno_id, alunoNome: nomeMap[x.aluno_id], referencia: x.referencia, data: x.data, status: x.status, valor: x.valor, avisoPagamentoEm: x.aviso_pagamento_em });
      res.status(200).json({ pendencias: pendentes.map(mapear), pagos: pagos.map(mapear) });
      return;
    }

    requireRole(auth, 'aluno');
    const { data, error } = await supabase.from('pagamentos').select('*').eq('aluno_id', auth.alunoId).order('data', { ascending: false });
    if (error) throw error;
    // Chave Pix do treinador deste aluno, para o botão "Pagar com Pix".
    const { data: trein } = await supabase.from('treinadores').select('nome, pix_chave, pix_tipo, pix_cidade').eq('id', auth.treinadorId).maybeSingle();
    res.status(200).json({
      pagamentos: (data || []).map((p) => ({
        id: p.id,
        referencia: p.referencia,
        status: p.status,
        data: p.data,
        valor: p.valor,
        avisoPagamentoEm: p.aviso_pagamento_em,
      })),
      pix: trein && trein.pix_chave ? { chave: trein.pix_chave, tipo: trein.pix_tipo, cidade: trein.pix_cidade, recebedor: trein.nome } : null,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
