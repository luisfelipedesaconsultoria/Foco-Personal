// GET  /api/exercicios — treinador vê os próprios + os compartilhados (banco
//      global mantido pelo admin); admin vê só os compartilhados.
// POST /api/exercicios — treinador cria um exercício próprio; admin cria um
//      exercício compartilhado (fica disponível pra todos os treinadores).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'admin', 'treinador');

    if (req.method === 'GET') {
      let query = supabase.from('exercicios').select('*');
      query = auth.role === 'admin' ? query.eq('compartilhado', true) : query.or(`treinador_id.eq.${auth.treinadorId},compartilhado.eq.true`);
      const { data, error } = await query.order('nome');
      if (error) throw error;
      res.status(200).json({
        exercicios: (data || []).map((e) => ({
          id: e.id,
          nome: e.nome,
          categoria: e.categoria,
          grupoMuscular: e.grupo_muscular,
          videoUrl: e.video_url,
          explicacao: e.explicacao,
          compartilhado: e.compartilhado,
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      if (!body.nome) {
        res.status(400).json({ error: 'nome é obrigatório' });
        return;
      }
      // O link de vídeo é aberto por alunos: só aceita http(s) (nada de javascript:).
      const videoUrl = body.videoUrl ? String(body.videoUrl).trim() : null;
      if (videoUrl && !/^https?:\/\/\S+$/i.test(videoUrl)) {
        res.status(400).json({ error: 'O link do vídeo precisa começar com http:// ou https://' });
        return;
      }
      const { data, error } = await supabase
        .from('exercicios')
        .insert({
          treinador_id: auth.role === 'treinador' ? auth.treinadorId : null,
          compartilhado: auth.role === 'admin',
          nome: String(body.nome).trim().slice(0, 120),
          categoria: body.categoria ? String(body.categoria).slice(0, 60) : null,
          grupo_muscular: body.grupoMuscular ? String(body.grupoMuscular).slice(0, 60) : null,
          video_url: videoUrl,
          explicacao: body.explicacao ? String(body.explicacao).slice(0, 600) : null,
        })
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
