// GET /api/checklist — primeiros passos do treinador (guia de "comece por aqui").
// Cada item é calculado do que já existe no banco; nada é marcado à mão. Os cinco trabalhos do começo (atender e treinar, avaliar,
// comunicar, cobrar, configurar) se marcam sozinhos quando o personal usa cada função.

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
    let avaliacao = false;
    if (total) {
      // O filtro vai pelo vínculo com o aluno (sem lista de ids na URL).
      const [t, c, a] = await Promise.all([
        supabase.from('treinos_atribuidos').select('id, alunos!inner(treinador_id)', { head: true, count: 'exact' }).eq('alunos.treinador_id', auth.treinadorId),
        supabase.from('pagamentos').select('id, alunos!inner(treinador_id)', { head: true, count: 'exact' }).eq('alunos.treinador_id', auth.treinadorId),
        supabase.from('avaliacoes').select('id, alunos!inner(treinador_id)', { head: true, count: 'exact' }).eq('alunos.treinador_id', auth.treinadorId),
      ]);
      if (t.error) throw t.error;
      if (c.error) throw c.error;
      if (a.error) throw a.error;
      treinoAtribuido = (t.count || 0) > 0;
      cobranca = (c.count || 0) > 0;
      avaliacao = (a.count || 0) > 0;
    }
    // Avaliação avulsa (de quem ainda não é aluno) e vídeo para o aluno não dependem de ter aluno cadastrado.
    const [av, vd] = await Promise.all([
      supabase.from('avaliacoes_avulsas').select('id', { head: true, count: 'exact' }).eq('treinador_id', auth.treinadorId),
      supabase.from('recados_video').select('id', { head: true, count: 'exact' }).eq('treinador_id', auth.treinadorId),
    ]);
    if (av.error) throw av.error;
    if (vd.error) throw vd.error;
    avaliacao = avaliacao || (av.count || 0) > 0;
    const video = (vd.count || 0) > 0;

    res.status(200).json({
      identidade: !!(treinador && treinador.marca_cor),
      pix: !!(treinador && treinador.pix_chave),
      alunos: total,
      convitesPendentes: (alunos || []).filter((a) => a.status === 'convite_enviado').length,
      treinoAtribuido,
      cobranca,
      avaliacao,
      video,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
