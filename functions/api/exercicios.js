// GET  /api/exercicios — treinador vê os próprios ("meus exercícios") + os da plataforma
//      (banco global mantido pelo admin); admin vê só os da plataforma.
// POST /api/exercicios — treinador cria um exercício próprio; admin cria um da plataforma
//      (fica disponível pra todos os treinadores).
// POST /api/exercicios?acao=atualizar&id=<id> — edita um exercício.
//      · treinador, exercício PRÓPRIO: altera.
//      · treinador, exercício da PLATAFORMA: o original não muda; nasce a "minha versão"
//        (cópia ligada ao original por origem_id) que substitui o original só para ele.
//      · admin: altera os da plataforma.
// POST /api/exercicios?acao=excluir&id=<id> — apaga. O treinador só apaga o que é dele (apagar a
//      "minha versão" devolve o exercício original); os da plataforma só o admin apaga.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { lerPaginas } = require('../lib/atividade');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { linkSeguro } = require('../lib/programa');
const { garantirCatalogo, MANUAL } = require('../lib/catalogo');

const EQUIPAMENTOS = ['Barra', 'Halteres', 'Máquina', 'Polia / cabo', 'Kettlebell', 'Elástico', 'Peso do corpo', 'Ergômetro', 'Ao ar livre', 'Outros'];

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
  if (body.equipamento !== undefined) {
    if (body.equipamento && !EQUIPAMENTOS.includes(body.equipamento)) return { erro: 'Equipamento inválido.' };
    campos.equipamento = body.equipamento || null;
  }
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
    const souAdmin = auth.role === 'admin';

    if (req.method === 'GET') {
      // Primeira abertura depois de uma versão nova: traz os exercícios, vídeos e programas do catálogo.
      await garantirCatalogo(supabase);
      // Consulta nova a cada página (o construtor do Supabase acumula filtros se for reaproveitado).
      const query = () => {
        const q = supabase.from('exercicios').select('*');
        return souAdmin ? q.eq('compartilhado', true) : q.or(`treinador_id.eq.${auth.treinadorId},compartilhado.eq.true`);
      };
      // A biblioteca (plataforma + as cópias do personal) cresce: lê por páginas para não parar nas 1000 primeiras.
      const lista = await lerPaginas(() => query().order('nome'));
      // O original some da biblioteca de quem tem a própria versão dele.
      const substituidos = new Set(souAdmin ? [] : lista.filter((e) => e.treinador_id === auth.treinadorId && e.origem_id).map((e) => e.origem_id));
      res.status(200).json({
        exercicios: lista
          .filter((e) => !substituidos.has(e.id))
          .map((e) => ({
            id: e.id,
            nome: e.nome,
            categoria: e.categoria,
            grupoMuscular: e.grupo_muscular,
            equipamento: e.equipamento || null,
            videoUrl: e.video_url,
            explicacao: e.explicacao,
            compartilhado: e.compartilhado,
            meu: !souAdmin && e.treinador_id === auth.treinadorId,
            minhaVersao: !souAdmin && e.treinador_id === auth.treinadorId && !!e.origem_id,
            editavel: souAdmin ? e.compartilhado : e.treinador_id === auth.treinadorId,
            criadoEm: e.created_at,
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
        const { data: atual, error: lerErro } = await supabase.from('exercicios').select('*').eq('id', id).maybeSingle();
        if (lerErro) throw lerErro;
        const meu = !!atual && (souAdmin ? atual.compartilhado : atual.treinador_id === auth.treinadorId);
        const daPlataforma = !!atual && !!atual.compartilhado && !souAdmin;
        if (!atual || (!meu && !daPlataforma)) {
          res.status(404).json({ error: 'Exercício não encontrado' });
          return;
        }

        if (acao === 'excluir') {
          if (!meu) {
            res.status(403).json({ error: 'Os exercícios da plataforma não podem ser apagados. Você pode criar a sua versão.' });
            return;
          }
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
        if (meu) {
          // Vídeo trocado pelo admin à mão: o catálogo automático não sobrescreve mais.
          if (souAdmin && campos.video_url !== undefined) campos.catalogo_versao = MANUAL;
          const { error } = await supabase.from('exercicios').update(campos).eq('id', id);
          if (error) throw error;
          res.status(200).json({ success: true, id });
          return;
        }
        // Treinador editando um exercício da plataforma: cria (ou atualiza) a versão dele.
        const { data: jaTem } = await supabase.from('exercicios').select('id').eq('treinador_id', auth.treinadorId).eq('origem_id', atual.id).maybeSingle();
        if (jaTem) {
          const { error } = await supabase.from('exercicios').update(campos).eq('id', jaTem.id);
          if (error) throw error;
          res.status(200).json({ success: true, id: jaTem.id, versao: true });
          return;
        }
        const { data: nova, error } = await supabase
          .from('exercicios')
          .insert({
            treinador_id: auth.treinadorId,
            compartilhado: false,
            origem_id: atual.id,
            nome: atual.nome,
            categoria: atual.categoria,
            grupo_muscular: atual.grupo_muscular,
            equipamento: atual.equipamento,
            video_url: atual.video_url,
            explicacao: atual.explicacao,
            ...campos,
          })
          .select()
          .single();
        if (error) throw error;
        res.status(200).json({ success: true, id: nova.id, versao: true });
        return;
      }

      const { campos, erro } = camposDoCorpo(req.body || {}, false);
      if (erro) {
        res.status(400).json({ error: erro });
        return;
      }
      const { data, error } = await supabase
        .from('exercicios')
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
