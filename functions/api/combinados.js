// Aceite dos combinados: o personal pede e o aluno confirma ("li e concordo"), com data e o texto que ele leu.
// GET  /api/combinados[?alunoId=] — o aluno vê o que vale para ele e se já aceitou; o treinador, o de um aluno dele.
// POST /api/combinados — o aluno aceita ({ hash }: a impressão digital do texto que ele leu; se o personal mudou
//      alguma regra enquanto isso, o aceite é recusado e ele lê de novo).
// POST /api/combinados?acao=pedir — o treinador pede ao aluno que leia e confirme ({ alunoId }).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { efetivas, combinados, situacaoAceite } = require('../lib/regras');
const { notificarAluno } = require('../lib/notificar');

const erro = (status, msg) => Object.assign(new Error(msg), { status });

async function situacao(supabase, alunoId) {
  const { data: aluno } = await supabase.from('alunos').select('id, nome, treinador_id, tipo, regras, combinados_aceite').eq('id', alunoId).maybeSingle();
  if (!aluno) throw erro(404, 'Aluno não encontrado');
  const { data: trein } = await supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', aluno.treinador_id).maybeSingle();
  const ef = efetivas(trein, aluno);
  return { aluno, itens: combinados(ef, aluno.tipo), ...situacaoAceite(ef, aluno) };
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
    const souAluno = auth.role === 'aluno';

    if (req.method === 'GET') {
      const alunoId = souAluno ? auth.alunoId : req.query.alunoId;
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      if (!souAluno) await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const { aluno, ...s } = await situacao(supabase, alunoId);
      res.status(200).json(s);
      return;
    }
    if (req.method !== 'POST') throw erro(405, 'Method not allowed');

    if (req.query.acao === 'pedir') {
      requireRole(auth, 'treinador');
      const alunoId = req.body && req.body.alunoId;
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const s = await situacao(supabase, alunoId);
      if (!s.itens.length) throw erro(400, 'Nenhuma regra vale para este aluno: não há o que confirmar.');
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Seus combinados com o personal', corpo: 'Leia as regras combinadas e confirme que está de acordo.', tipo: 'combinados', caminho: '/aluno/perfil' });
      await supabase.from('contatos').insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, canal: 'app', motivo: 'combinados' });
      res.status(200).json({ success: true });
      return;
    }

    requireRole(auth, 'aluno');
    const s = await situacao(supabase, auth.alunoId);
    if (!s.exigido) throw erro(400, 'Seu personal não pediu a confirmação dos combinados.');
    if (!req.body || req.body.hash !== s.hash) throw erro(409, 'Os combinados mudaram. Leia de novo antes de confirmar.');
    const registro = { em: new Date().toISOString(), hash: s.hash, itens: s.itens.map((c) => ({ id: c.id, titulo: c.titulo, texto: c.texto })) };
    const { error } = await supabase.from('alunos').update({ combinados_aceite: registro }).eq('id', auth.alunoId);
    if (error) throw error;
    await supabase.from('notificacoes').insert({
      treinador_id: auth.treinadorId,
      aluno_id: auth.alunoId,
      titulo: 'Combinados confirmados',
      corpo: `${s.aluno.nome} leu e confirmou os combinados.`,
      tipo: 'combinados_aceitos',
      destino: `/treinador/alunos/${auth.alunoId}?aba=combinados`,
    });
    res.status(200).json({ success: true, em: registro.em });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
