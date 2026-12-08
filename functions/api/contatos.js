// POST /api/contatos — o treinador registra que falou com um aluno fora do app ({ alunoId, canal?, motivo? }).
// Alimenta o "último contato" da lista Atenção (WhatsApp, ligação ou conversa no atendimento).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');

const CANAIS = ['whatsapp', 'ligacao', 'presencial'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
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
    requireRole(auth, 'treinador');
    const { alunoId, canal, motivo } = req.body || {};
    if (!alunoId) {
      res.status(400).json({ error: 'alunoId é obrigatório' });
      return;
    }
    const via = canal === undefined ? 'whatsapp' : canal;
    if (!CANAIS.includes(via)) {
      res.status(400).json({ error: 'Canal inválido.' });
      return;
    }
    await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
    const { error } = await supabase.from('contatos').insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, canal: via, motivo: motivo ? String(motivo).slice(0, 60) : null });
    if (error) throw error;
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
