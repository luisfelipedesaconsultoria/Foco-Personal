// GET /api/admin/treinadores — lista todos os treinadores da plataforma +
// estatísticas agregadas (só o admin vê isso).

const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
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

    const { data: treinadores, error } = await supabase
      .from('treinadores')
      .select('id, nome, marca, email, plano, trial_termina_em, mensalidade, alunos_ativos, created_at')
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
      mensalidade: t.mensalidade,
      totalAlunos: contagemPorTreinador[t.id]?.total || 0,
      alunosAtivos: contagemPorTreinador[t.id]?.ativos || 0,
      createdAt: t.created_at,
    }));

    const mrr = lista.filter((t) => t.plano === 'ativo').reduce((acc, t) => acc + (t.mensalidade || 0), 0);

    res.status(200).json({
      treinadores: lista,
      stats: {
        totalTreinadores: lista.length,
        emTrial: lista.filter((t) => t.plano === 'trial').length,
        ativos: lista.filter((t) => t.plano === 'ativo').length,
        totalAlunos: lista.reduce((acc, t) => acc + t.totalAlunos, 0),
        mrr,
      },
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
