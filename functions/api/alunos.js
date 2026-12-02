// GET  /api/alunos — roster do treinador.
// POST /api/alunos?acao=status — o treinador marca um aluno seu como ativo ou
//      inativo (aluno inativo não recebe push em grupo e sai da contagem).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');

module.exports = async (req, res) => {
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
    if (auth.role !== 'treinador') {
      res.status(403).json({ error: 'Só o treinador pode ver o roster' });
      return;
    }

    if (req.method === 'POST') {
      if (req.query.acao !== 'status') {
        res.status(400).json({ error: 'acao inválida' });
        return;
      }
      const { alunoId, status } = req.body || {};
      if (!alunoId || (status !== 'ativo' && status !== 'inativo')) {
        res.status(400).json({ error: "alunoId e status ('ativo' ou 'inativo') são obrigatórios" });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const { error } = await supabase.from('alunos').update({ status }).eq('id', alunoId).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    const { data, error } = await supabase
      .from('alunos')
      .select('id, nome, email, telefone, tipo, status, idade, peso_kg, genero, push_token')
      .eq('treinador_id', auth.treinadorId)
      .order('nome');
    if (error) throw error;

    res.status(200).json({
      alunos: (data || []).map((a) => ({
        id: a.id,
        nome: a.nome,
        email: a.email,
        telefone: a.telefone,
        tipo: a.tipo,
        status: a.status,
        idade: a.idade,
        pesoKg: a.peso_kg,
        genero: a.genero,
        pushAtivo: !!a.push_token,
      })),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
