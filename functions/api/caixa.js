// Caixa de entrada do treinador: o que os alunos fizeram e pede uma resposta dele
// (check-in respondido, pagamento informado, avaliação nova, diagnóstico respondido ou atualizado).
// GET  /api/caixa — itens dos últimos 30 dias, os não lidos primeiro.
// POST /api/caixa?acao=lidas — marca como lidos ({ ids? }; sem ids, todos).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

const { resolverDestino } = require('../lib/destinos');
const TIPOS = ['video_correcao', 'dor_relatada', 'checkin_recebido', 'pagamento_recebido', 'avaliacao_recebida', 'mensagem_aluno', 'chat_aluno', 'resumo_semana', 'assinatura', 'diagnostico_respondido', 'diagnostico_atualizado', 'assistente_feito'];
const DIA_MS = 24 * 60 * 60 * 1000;

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');

    if (req.method === 'GET') {
      const desde = new Date(Date.now() - 30 * DIA_MS).toISOString();
      const { data, error } = await supabase
        .from('notificacoes')
        .select('id, aluno_id, titulo, corpo, tipo, enviado_em, lido, destino')
        .eq('treinador_id', auth.treinadorId)
        .in('tipo', TIPOS)
        .gte('enviado_em', desde)
        .order('enviado_em', { ascending: false })
        .limit(50);
      if (error) throw error;
      const itens = (data || []).map((n) => ({ id: n.id, alunoId: n.aluno_id, titulo: n.titulo, corpo: n.corpo, tipo: n.tipo, enviadoEm: n.enviado_em, lido: !!n.lido, destino: resolverDestino('treinador', n) }));
      itens.sort((a, b) => Number(a.lido) - Number(b.lido));
      res.status(200).json({ itens, naoLidos: itens.filter((i) => !i.lido).length });
      return;
    }

    if (req.method === 'POST' && req.query.acao === 'lidas') {
      let q = supabase.from('notificacoes').update({ lido: true }).eq('treinador_id', auth.treinadorId).in('tipo', TIPOS);
      const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids.slice(0, 100).map(String) : null;
      if (ids) q = q.in('id', ids);
      const { error } = await q;
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
