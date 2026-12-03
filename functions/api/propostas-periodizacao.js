// POST /api/propostas-periodizacao            — treinador cria uma proposta.
// POST /api/propostas-periodizacao?acao=aprovar — treinador aprova a proposta.
// GET  /api/propostas-periodizacao?alunoId=<id> — histórico de propostas do aluno.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');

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
      const { alunoId } = req.query;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const { data, error } = await supabase.from('propostas_periodizacao').select('*').eq('aluno_id', alunoId).order('created_at', { ascending: false });
      if (error) throw error;
      res.status(200).json({
        propostas: (data || []).map((p) => ({ id: p.id, blocos: p.blocos, motivo: p.motivo, status: p.status, createdAt: p.created_at })),
      });
      return;
    }

    if (req.method === 'POST') {
      if (req.query.acao === 'aprovar') {
        const { id } = req.body || {};
        if (!id) {
          res.status(400).json({ error: 'id é obrigatório' });
          return;
        }
        const { data, error } = await supabase
          .from('propostas_periodizacao')
          .update({ status: 'aprovado' })
          .eq('id', id)
          .eq('treinador_id', auth.treinadorId)
          .select('id');
        if (error) throw error;
        if (!data || !data.length) {
          res.status(404).json({ error: 'Proposta não encontrada' });
          return;
        }
        res.status(200).json({ success: true });
        return;
      }

      const { alunoId, blocos, motivo } = req.body || {};
      if (!alunoId || !blocos) {
        res.status(400).json({ error: 'alunoId e blocos são obrigatórios' });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const { data, error } = await supabase
        .from('propostas_periodizacao')
        .insert({ aluno_id: alunoId, treinador_id: auth.treinadorId, blocos, motivo: motivo ? String(motivo).slice(0, 500) : null, status: 'pendente' })
        .select()
        .single();
      if (error) throw error;
      res.status(200).json({ success: true, id: data.id });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
