// GET  /api/exercicios — treinador vê os próprios + os compartilhados (banco
//      global mantido pelo admin); admin vê só os compartilhados.
// POST /api/exercicios — treinador cria um exercício próprio; admin cria um
//      exercício compartilhado (fica disponível pra todos os treinadores).
// POST /api/exercicios?acao=atualizar&id=<id> — edita um exercício PRÓPRIO
//      (o admin edita os compartilhados). Serve para colocar o vídeo do YouTube.
// POST /api/exercicios?acao=excluir&id=<id> — apaga um exercício próprio.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { linkSeguro } = require('../lib/programa');

// Monta os campos enviados e válidos. Devolve { campos } ou { erro }.
function camposDoCorpo(body, parcial) {
  const campos = {};
  if (!parcial || body.nome !== undefined) {
    const nome = String(body.nome || '').trim().slice(0, 120);
    if (!nome) return { erro: 'nome é obrigatório' };
    campos.nome = nome;
  }
  if (body.categoria !== undefined) campos.categoria = body.categoria ? String(body.categoria).slice(0, 60) : null;
  if (body.grupoMuscular !== undefined) campos.grupo_muscular = body.grupoMuscular ? String(body.grupoMuscular).slice(0, 60) : null;
  if (body.explicacao !== undefined) campos.explicacao = body.explicacao ? String(body.explicacao).slice(0, 600) : null;
  if (body.videoUrl !== undefined) {
    // O link de vídeo é aberto por alunos: só aceita http(s) (nada de javascript:).
    const texto = body.videoUrl ? String(body.videoUrl).trim() : '';
    if (texto && !linkSeguro(texto)) return { erro: 'O link do vídeo precisa começar com http:// ou https://' };
    campos.video_url = texto || null;
  }
  return { campos };
}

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
          editavel: auth.role === 'admin' ? e.compartilhado : e.treinador_id === auth.treinadorId,
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      const acao = req.query.acao;
      if (acao === 'atualizar' || acao === 'excluir') {
        const id = req.query.id;
        if (!id) {
          res.status(400).json({ error: 'id é obrigatório' });
          return;
        }
        const { data: atual, error: lerErro } = await supabase.from('exercicios').select('id, treinador_id, compartilhado').eq('id', id).maybeSingle();
        if (lerErro) throw lerErro;
        const meu = atual && (auth.role === 'admin' ? atual.compartilhado : atual.treinador_id === auth.treinadorId);
        if (!meu) {
          res.status(404).json({ error: 'Exercício não encontrado' });
          return;
        }
        if (acao === 'excluir') {
          const { error } = await supabase.from('exercicios').delete().eq('id', id);
          if (error) throw error;
          res.status(200).json({ success: true });
          return;
        }
        const { campos, erro } = camposDoCorpo(req.body || {}, true);
        if (erro) {
          res.status(400).json({ error: erro });
          return;
        }
        const { error } = await supabase.from('exercicios').update(campos).eq('id', id);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      const { campos, erro } = camposDoCorpo(req.body || {}, false);
      if (erro) {
        res.status(400).json({ error: erro });
        return;
      }
      const { data, error } = await supabase
        .from('exercicios')
        .insert({ treinador_id: auth.role === 'treinador' ? auth.treinadorId : null, compartilhado: auth.role === 'admin', ...campos })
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
