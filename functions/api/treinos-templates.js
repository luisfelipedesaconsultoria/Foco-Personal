// GET    /api/treinos-templates — treinador vê os próprios + os compartilhados; o admin vê (e mantém) os compartilhados.
// POST   /api/treinos-templates — cria um template novo.
// POST   /api/treinos-templates?duplicar=<id> — duplica um template existente (próprio ou compartilhado).
// POST   /api/treinos-templates?acao=atualizar&id=<id> — edita um template PRÓPRIO.
// POST   /api/treinos-templates?acao=excluir&id=<id> — apaga um template PRÓPRIO.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { lerPaginas } = require('../lib/atividade');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

const { sanitizarDias } = require('../lib/programa');
const { garantirCatalogo } = require('../lib/catalogo');

const OBJETIVOS = ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude', 'futebol', 'corrida', 'jovens', 'idosos', 'performance', 'taf'];

// Um modelo guarda os dias do programa em `dias`; `exercicios` repete os do
// primeiro dia para quem ainda lê o formato antigo (um treino só).
function camposDoCorpo(body) {
  let dias = sanitizarDias(body.dias);
  if (!dias.length && Array.isArray(body.exercicios)) dias = sanitizarDias([{ nome: String(body.nome || '').trim(), exercicios: body.exercicios }]);
  const semanas = Math.round(Number(body.semanas));
  return {
    nome: String(body.nome || '').trim().slice(0, 120),
    modalidade: body.modalidade ? String(body.modalidade).slice(0, 40) : null,
    objetivo: OBJETIVOS.includes(body.objetivo) ? body.objetivo : null,
    nivel: body.nivel ? String(body.nivel).slice(0, 40) : null,
    descricao: body.descricao ? String(body.descricao).trim().slice(0, 300) || null : null,
    semanas: Number.isFinite(semanas) && semanas >= 1 && semanas <= 52 ? semanas : null,
    dias,
    exercicios: dias.length ? dias[0].exercicios : [],
  };
}

async function carregarProprio(supabase, auth, id) {
  const { data, error } = await supabase.from('treinos_templates').select('id, treinador_id, compartilhado').eq('id', id).maybeSingle();
  if (error) throw error;
  // Treinador: só os próprios. Admin: só os compartilhados (os de treinador não são dele).
  // Compartilhados e os de outros treinadores nunca são editáveis por um treinador.
  const meu = data && (auth.role === 'admin' ? data.compartilhado === true : data.treinador_id === auth.treinadorId);
  if (!meu) {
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
    requireRole(auth, 'treinador', 'admin');
    const souAdmin = auth.role === 'admin';

    if (req.method === 'GET') {
      await garantirCatalogo(supabase);
      // Consulta nova a cada página (o construtor do Supabase acumula filtros se for reaproveitado).
      const consulta = () => {
        const c = supabase.from('treinos_templates').select('*');
        return souAdmin ? c.eq('compartilhado', true) : c.or(`treinador_id.eq.${auth.treinadorId},compartilhado.eq.true`);
      };
      const data = await lerPaginas(() => consulta().order('nome'));
      res.status(200).json({
        templates: (data || []).map((t) => ({
          id: t.id,
          nome: t.nome,
          modalidade: t.modalidade,
          nivel: t.nivel,
          objetivo: t.objetivo || null,
          usos: t.usos,
          compartilhado: t.compartilhado,
          editavel: souAdmin ? t.compartilhado === true : t.treinador_id === auth.treinadorId,
          descricao: t.descricao || null,
          semanas: t.semanas || null,
          // Modelos antigos (sem dias) viram um programa de um dia só.
          dias: Array.isArray(t.dias) && t.dias.length ? t.dias : [{ id: 'd0', nome: t.nome, exercicios: t.exercicios || [] }],
          exercicios: t.exercicios || [],
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      const duplicarId = req.query.duplicar;
      if (duplicarId) {
        requireRole(auth, 'treinador');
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
            objetivo: orig.objetivo,
            exercicios: orig.exercicios,
            dias: orig.dias,
            semanas: orig.semanas,
            descricao: orig.descricao,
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
          const { error } = await supabase.from('treinos_templates').delete().eq('id', id);
          if (error) throw error;
          res.status(200).json({ success: true });
          return;
        }

        const campos = camposDoCorpo(req.body || {});
        if (!campos.nome) {
          res.status(400).json({ error: 'nome é obrigatório' });
          return;
        }
        if (!campos.dias.length) {
          res.status(400).json({ error: 'Inclua pelo menos um exercício.' });
          return;
        }
        const { error } = await supabase.from('treinos_templates').update(campos).eq('id', id);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      const campos = camposDoCorpo(req.body || {});
      if (!campos.nome) {
        res.status(400).json({ error: 'nome é obrigatório' });
        return;
      }
      if (!campos.dias.length) {
        res.status(400).json({ error: 'Inclua pelo menos um exercício.' });
        return;
      }
      const { data, error } = await supabase
        .from('treinos_templates')
        .insert({ treinador_id: souAdmin ? null : auth.treinadorId, compartilhado: souAdmin, ...campos })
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
