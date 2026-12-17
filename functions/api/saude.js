// Ficha de saúde do aluno (só o personal dele). Registrada uma vez, usada na montagem da periodização, nos
// complementos, nos testes físicos e na lista Atenção. Regras em lib/saude.js.
// GET  /api/saude?alunoId=<id>   — { regioes, liberacao, parq, exigeLiberacao, travado, sugestoes }
// POST /api/saude                — { alunoId, regioes?, liberacao?: { registrada }, dispensar? } e devolve a ficha nova
// É dado de saúde: o aluno não acessa esta rota (ele só responde o PAR-Q em /api/anamnese).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { fichaDoAluno, salvarFicha } = require('../lib/saude');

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
      const { alunoId } = req.query;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      res.status(200).json(await fichaDoAluno(supabase, { alunoId, treinadorId: auth.treinadorId }));
      return;
    }

    if (req.method === 'POST') {
      const { alunoId, ...corpo } = req.body || {};
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      res.status(200).json(await salvarFicha(supabase, { alunoId, treinadorId: auth.treinadorId, corpo }));
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
