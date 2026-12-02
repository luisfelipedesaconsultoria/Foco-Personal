// GET    /api/treinos-templates — treinador vê os próprios + os compartilhados.
// POST   /api/treinos-templates — cria um template novo.
// POST   /api/treinos-templates?duplicar=<id> — duplica um template existente (próprio ou compartilhado).
// POST   /api/treinos-templates?acao=atualizar&id=<id> — edita um template PRÓPRIO.
// POST   /api/treinos-templates?acao=excluir&id=<id> — apaga um template PRÓPRIO.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

const MAX_EXERCICIOS = 40;
const MAX_SERIES = 12;

function numeroOuNulo(v, max) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  return n;
}

// Normaliza a lista vinda do cliente: só guarda o que a tela do aluno usa e
// limita tamanhos, pra um template não virar um blob gigante ou malformado.
function sanitizarExercicios(lista) {
  if (!Array.isArray(lista)) return [];
  return lista.slice(0, MAX_EXERCICIOS).flatMap((e) => {
    const nome = String((e && e.nome) || '').trim().slice(0, 120);
    if (!nome) return [];
    const series = (Array.isArray(e.series) ? e.series : [])
      .slice(0, MAX_SERIES)
      .map((s) => ({
        reps: numeroOuNulo(s && s.reps, 999) ?? 10,
        carga: numeroOuNulo(s && s.carga, 999),
        feita: false,
      }));
    return [
      {
        exercicioId: e.exercicioId ? String(e.exercicioId) : undefined,
        nome,
        series: series.length ? series : [{ reps: 10, carga: null, feita: false }],
      },
    ];
  });
}

function camposDoCorpo(body) {
  return {
    nome: String(body.nome || '').trim().slice(0, 120),
    modalidade: body.modalidade ? String(body.modalidade).slice(0, 40) : null,
    nivel: body.nivel ? String(body.nivel).slice(0, 40) : null,
    exercicios: sanitizarExercicios(body.exercicios),
  };
}

async function carregarProprio(supabase, auth, id) {
  const { data, error } = await supabase.from('treinos_templates').select('id, treinador_id').eq('id', id).maybeSingle();
  if (error) throw error;
  // Compartilhados (treinador_id nulo, do admin) e de outros treinadores não são editáveis.
  if (!data || data.treinador_id !== auth.treinadorId) {
    const err = new Error('Template não encontrado');
    err.status = 404;
    throw err;
  }
  return data;
}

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
          editavel: t.treinador_id === auth.treinadorId,
          exercicios: t.exercicios || [],
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      const duplicarId = req.query.duplicar;
      if (duplicarId) {
        const { data: orig, error: origError } = await supabase.from('treinos_templates').select('*').eq('id', duplicarId).maybeSingle();
        if (origError) throw origError;
        // Só pode duplicar template próprio ou compartilhado — nunca o de outro treinador.
        if (!orig || (orig.treinador_id !== auth.treinadorId && !orig.compartilhado)) {
          res.status(404).json({ error: 'Template não encontrado' });
          return;
        }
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

      const acao = req.query.acao;
      if (acao === 'atualizar' || acao === 'excluir') {
        const id = req.query.id;
        if (!id) {
          res.status(400).json({ error: 'id é obrigatório' });
          return;
        }
        await carregarProprio(supabase, auth, id);

        if (acao === 'excluir') {
          const { error } = await supabase.from('treinos_templates').delete().eq('id', id).eq('treinador_id', auth.treinadorId);
          if (error) throw error;
          res.status(200).json({ success: true });
          return;
        }

        const campos = camposDoCorpo(req.body || {});
        if (!campos.nome) {
          res.status(400).json({ error: 'nome é obrigatório' });
          return;
        }
        const { error } = await supabase.from('treinos_templates').update(campos).eq('id', id).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      const campos = camposDoCorpo(req.body || {});
      if (!campos.nome) {
        res.status(400).json({ error: 'nome é obrigatório' });
        return;
      }
      const { data, error } = await supabase
        .from('treinos_templates')
        .insert({ treinador_id: auth.treinadorId, compartilhado: false, ...campos })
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
