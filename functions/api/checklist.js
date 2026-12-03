// GET /api/checklist — primeiros passos do treinador (guia de "comece por aqui").
// Cada item é calculado do que já existe no banco; nada é marcado à mão.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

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
    requireRole(auth, 'treinador');

    const [{ data: treinador }, { data: alunos }] = await Promise.all([
      supabase.from('treinadores').select('pix_chave, marca_cor').eq('id', auth.treinadorId).maybeSingle(),
      supabase.from('alunos').select('id, status').eq('treinador_id', auth.treinadorId),
    ]);
    const total = (alunos || []).length;

    let treinoAtribuido = false;
    let cobranca = false;
    if (total) {
      // O filtro vai pelo vínculo com o aluno (sem lista de ids na URL).
      const [t, c] = await Promise.all([
        supabase.from('treinos_atribuidos').select('id, alunos!inner(treinador_id)', { head: true, count: 'exact' }).eq('alunos.treinador_id', auth.treinadorId),
        supabase.from('pagamentos').select('id, alunos!inner(treinador_id)', { head: true, count: 'exact' }).eq('alunos.treinador_id', auth.treinadorId),
      ]);
      if (t.error) throw t.error;
      if (c.error) throw c.error;
      treinoAtribuido = (t.count || 0) > 0;
      cobranca = (c.count || 0) > 0;
    }

    res.status(200).json({
      identidade: !!(treinador && treinador.marca_cor),
      pix: !!(treinador && treinador.pix_chave),
      alunos: total,
      convitesPendentes: (alunos || []).filter((a) => a.status === 'convite_enviado').length,
      treinoAtribuido,
      cobranca,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
