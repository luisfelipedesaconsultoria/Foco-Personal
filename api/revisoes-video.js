// GET  /api/revisoes-video — treinador vê a fila de revisão; aluno vê os próprios envios.
// POST /api/revisoes-video — aluno envia um vídeo pra revisão.
// POST /api/revisoes-video?acao=resolver — treinador aprova/pede repetição.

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
    requireRole(auth, 'treinador', 'aluno');

    if (req.method === 'GET') {
      let query = supabase.from('revisoes_video').select('*, alunos(nome)');
      query = auth.role === 'treinador' ? query.eq('treinador_id', auth.treinadorId) : query.eq('aluno_id', auth.alunoId);
      const { data, error } = await query.order('enviado_em', { ascending: false });
      if (error) throw error;
      res.status(200).json({
        revisoes: (data || []).map((r) => ({
          id: r.id,
          alunoId: r.aluno_id,
          alunoNome: r.alunos?.nome || null,
          exercicioNome: r.exercicio_nome,
          status: r.status,
          analiseIA: r.analise_ia,
          enviadoEm: r.enviado_em,
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      if (req.query.acao === 'resolver') {
        requireRole(auth, 'treinador');
        const { id, status } = req.body || {};
        if (!id || !['aprovado', 'repetir'].includes(status)) {
          res.status(400).json({ error: 'id e status (aprovado|repetir) são obrigatórios' });
          return;
        }
        const { error } = await supabase.from('revisoes_video').update({ status }).eq('id', id).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      requireRole(auth, 'aluno');
      const { exercicioNome } = req.body || {};
      const { error } = await supabase.from('revisoes_video').insert({
        aluno_id: auth.alunoId,
        treinador_id: auth.treinadorId,
        exercicio_nome: exercicioNome || null,
        status: 'pendente',
        analise_ia: 'Análise em processamento...',
      });
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
