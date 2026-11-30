// GET    /api/treinos-templates — treinador vê os próprios + os compartilhados.
// POST   /api/treinos-templates — cria um template novo.
// POST   /api/treinos-templates?duplicar=<id> — duplica um template existente (próprio ou compartilhado).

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
    requireRole(auth, 'treinador');

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('treinos_templates')
        .select('*')
        .or(`treinador_id.eq.${auth.treinadorId},compartilhado.eq.true`)
        .order('nome');
      if (error) throw error;
      res.status(200).json({
        templates: (data || []).map((t) => ({
          id: t.id,
          nome: t.nome,
          modalidade: t.modalidade,
          nivel: t.nivel,
          usos: t.usos,
          compartilhado: t.compartilhado,
          exercicios: t.exercicios || [],
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      const duplicarId = req.query.duplicar;
      if (duplicarId) {
        const { data: orig, error: origError } = await supabase.from('treinos_templates').select('*').eq('id', duplicarId).single();
        if (origError) throw origError;
        const { data, error } = await supabase
          .from('treinos_templates')
          .insert({
            treinador_id: auth.treinadorId,
            compartilhado: false,
            modalidade: orig.modalidade,
            nome: orig.nome + ' (cópia)',
            nivel: orig.nivel,
            exercicios: orig.exercicios,
          })
          .select()
          .single();
        if (error) throw error;
        res.status(200).json({ success: true, id: data.id });
        return;
      }

      const body = req.body || {};
      if (!body.nome) {
        res.status(400).json({ error: 'nome é obrigatório' });
        return;
      }
      const { data, error } = await supabase
        .from('treinos_templates')
        .insert({
          treinador_id: auth.treinadorId,
          compartilhado: false,
          modalidade: body.modalidade || null,
          nome: body.nome,
          nivel: body.nivel || null,
          exercicios: body.exercicios || [],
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
