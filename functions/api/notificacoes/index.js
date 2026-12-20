const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth } = require('../../lib/auth-server');
const { resolverDestino } = require('../../lib/destinos');

// Avisos que o aluno gera para o treinador: nunca aparecem no feed do aluno.
// Avisos que o sistema cria PARA O PERSONAL sobre um aluno (o aluno_id aponta o aluno de quem se fala). Nunca entram no feed do aluno.
// Todo tipo novo enviado ao personal (avisarTreinador ou inserção direta em notificacoes) entra aqui: o teste notificacoes-feed.test.js confere.
const SO_DO_TREINADOR_LISTA = ['checkin_recebido', 'pagamento_recebido', 'avaliacao_recebida', 'mensagem_aluno', 'chat_aluno', 'resumo_semana', 'assinatura', 'dor_relatada', 'video_correcao', 'aluno_chegou', 'aluno_treinou', 'aluno_cadastrou', 'aluno_faltou', 'testes_feitos', 'cardio_extra', 'interessado', 'combinados_aceitos', 'diagnostico_respondido', 'diagnostico_atualizado', 'assistente_feito', 'suporte_resposta', 'semana_aguardando'];
const SO_DO_TREINADOR = `(${SO_DO_TREINADOR_LISTA.join(',')})`;

const handler = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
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

    // POST ?acao=lidas — o aluno marca os próprios avisos como lidos ({ ids? }; sem ids, todos).
    if (req.method === 'POST') {
      if (auth.role !== 'aluno' || req.query.acao !== 'lidas') {
        res.status(400).json({ error: 'Ação inválida' });
        return;
      }
      let q = supabase.from('notificacoes').update({ lido: true }).eq('aluno_id', auth.alunoId).eq('treinador_id', auth.treinadorId);
      const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids.slice(0, 100).map(String) : null;
      if (ids) q = q.in('id', ids);
      const { error } = await q;
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    if (!auth.treinadorId) {
      // Admin não tem feed (não pertence a um treinador).
      res.status(200).json({ notificacoes: [] });
      return;
    }
    // Só as 100 mais recentes: o feed não cresce sem limite e a consulta de
    // curtidas abaixo não estoura o tamanho da URL.
    let query = supabase.from('notificacoes').select('*').eq('treinador_id', auth.treinadorId).order('enviado_em', { ascending: false }).limit(100);
    if (auth.role === 'aluno') {
      // checkin_recebido é o aviso que o próprio check-in do aluno gera pro
      // treinador ver — não deve aparecer no feed de quem respondeu.
      query = query.or(`aluno_id.eq.${auth.alunoId},aluno_id.is.null`).not('tipo', 'in', SO_DO_TREINADOR);
    }
    const { data, error } = await query;
    if (error) throw error;

    const ids = (data || []).map((n) => n.id);
    let curtidasPorId = {};
    let curtiPorMim = new Set();
    if (ids.length) {
      const { data: curtidas } = await supabase.from('notificacao_curtidas').select('notificacao_id, aluno_id').in('notificacao_id', ids);
      (curtidas || []).forEach((c) => {
        curtidasPorId[c.notificacao_id] = (curtidasPorId[c.notificacao_id] || 0) + 1;
        if (auth.role === 'aluno' && c.aluno_id === auth.alunoId) curtiPorMim.add(c.notificacao_id);
      });
    }

    res.status(200).json({
      notificacoes: (data || []).map((n) => ({
        id: n.id,
        alunoId: n.aluno_id,
        audience: n.audience,
        titulo: n.titulo,
        corpo: n.corpo,
        tipo: n.tipo,
        enviadoEm: n.enviado_em,
        lido: n.lido,
        destino: resolverDestino(auth.role === 'aluno' ? 'aluno' : 'treinador', n),
        curtidas: curtidasPorId[n.id] || 0,
        curtiPorMim: curtiPorMim.has(n.id),
      })),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};

module.exports = handler;
module.exports.SO_DO_TREINADOR_LISTA = SO_DO_TREINADOR_LISTA;
