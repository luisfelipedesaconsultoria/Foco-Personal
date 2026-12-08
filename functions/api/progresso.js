// GET /api/progresso[?alunoId=] — a prova de progresso: o que mudou desde o primeiro registro e desde o último
// (medidas, cargas, foto antes e depois, frase de destaque). O aluno vê a própria; o treinador, a de um aluno dele.
// Tudo sai do que já existe (avaliações, evolução do corpo e séries de treino).
// POST /api/progresso?acao=avisar — o treinador manda ao aluno o aviso "veja sua evolução" ({ alunoId }).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { progressoDoAluno } = require('../lib/progresso');
const { urlFoto } = require('../lib/fotos');
const { notificarAluno } = require('../lib/notificar');

const erro = (status, msg) => Object.assign(new Error(msg), { status });

async function comLinks(comparacao) {
  if (!comparacao || !comparacao.fotos) return comparacao;
  const f = comparacao.fotos;
  const [antes, depois] = await Promise.all([urlFoto(f.antes.path), urlFoto(f.depois.path)]);
  const { path: _a, ...a } = f.antes;
  const { path: _d, ...d } = f.depois;
  return { ...comparacao, fotos: antes && depois ? { campo: f.campo, rotulo: f.rotulo, antes: { ...a, url: antes }, depois: { ...d, url: depois } } : null };
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');

    if (req.method === 'POST') {
      requireRole(auth, 'treinador');
      if (req.query.acao !== 'avisar') throw erro(400, 'Ação inválida.');
      const alunoId = req.body && req.body.alunoId;
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Veja sua evolução', corpo: 'Seu treinador separou o que mudou desde que você começou. Toque para ver.', tipo: 'progresso', caminho: '/aluno/avaliacao?aba=progresso', regra: 'avaliacao_evento' });
      await supabase.from('contatos').insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, canal: 'app', motivo: 'progresso' });
      res.status(200).json({ success: true });
      return;
    }
    if (req.method !== 'GET') throw erro(405, 'Method not allowed');

    const alunoId = auth.role === 'aluno' ? auth.alunoId : req.query.alunoId;
    if (!alunoId) throw erro(400, 'alunoId é obrigatório');
    if (auth.role === 'treinador') await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);

    const p = await progressoDoAluno(supabase, alunoId);
    const [inicio, ultima] = await Promise.all([comLinks(p.inicio), comLinks(p.ultima)]);
    res.status(200).json({ ...p, inicio, ultima });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
