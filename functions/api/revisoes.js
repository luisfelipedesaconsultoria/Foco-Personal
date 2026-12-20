// Treino revisado pelo personal, em um toque.
//   GET  /api/revisoes                       personal: { ativa, janelaDias, total, itens } sessões de alunos que ainda esperam revisão
//   POST /api/revisoes { itens: [{tipo,id}], como? }   personal: marca como revisadas ('revisado') ou abertas ('aberto', quando ele abriu a sessão)
//   POST /api/revisoes { todos: true }       personal: marca tudo o que está na fila
// A regra `revisao.ativa` (padrão do personal) liga a fila; `revisao.janelaDias` diz quantos dias uma sessão espera antes de sair sozinha.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { efetivas } = require('../lib/regras');
const { filaDeRevisao, marcarRevisadas } = require('../lib/revisoes');

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');
    const { data: trein } = await supabase.from('treinadores').select('id, regras').eq('id', auth.treinadorId).maybeSingle();
    const regra = efetivas(trein || {}, {}).revisao;

    if (req.method === 'GET') {
      if (!regra.ativa) {
        res.status(200).json({ ativa: false, janelaDias: regra.janelaDias, total: 0, itens: [] });
        return;
      }
      res.status(200).json({ ativa: true, janelaDias: regra.janelaDias, ...(await filaDeRevisao(supabase, auth.treinadorId, { janelaDias: regra.janelaDias })) });
      return;
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      let itens = body.itens;
      if (body.todos === true) itens = (await filaDeRevisao(supabase, auth.treinadorId, { janelaDias: regra.janelaDias })).itens.map((i) => ({ tipo: i.tipo, id: i.id }));
      if (!Array.isArray(itens) || !itens.length) {
        res.status(400).json({ error: 'Informe as sessões a revisar.' });
        return;
      }
      res.status(200).json({ success: true, ...(await marcarRevisadas(supabase, auth.treinadorId, itens, body.como)) });
      return;
    }

    res.status(405).json({ error: 'Método não permitido' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Erro interno' });
    if (!err.status) console.error(err);
  }
};
