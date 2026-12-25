// Presença do dia: quem treinou, para o personal conferir e marcar com um toque.
// GET  /api/presenca[?dia=AAAA-MM-DD]   { dia, presentes: [{ alunoId, origem, origens, manual, quando }] }
//        A presença sai sozinha do treino, cardio, aula ao vivo e atendimento do aluno naquele dia; as marcadas à mão
//        pelo personal entram junto (origem "manual").
// POST /api/presenca?acao=cheguei       (aluno) "Cheguei": marca a presença de hoje e avisa o personal (se ele deixou ligado).
// POST /api/presenca                    { alunoId, dia?, presente: true|false }  marca ou tira a marca manual.
//        Só dias de hoje para trás. Tirar a marca não apaga a presença automática (ela vem do que o aluno fez).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { avisarTreinador } = require('../lib/notificar');
const { presencasDoDia, dataValida, hojeBR } = require('../lib/agenda');
const { tipoDe, presencaLivre } = require('../lib/tipo-aluno');
const { aulaContratadaNoDia } = require('../lib/aula-contratada');

// Presença só existe para o aluno presencial ou no dia de uma aula avulsa contratada (consultoria e avulso).
async function podeTerPresenca(supabase, { treinadorId, alunoId, tipo, dia }) {
  if (presencaLivre(tipo)) return true;
  return (await aulaContratadaNoDia(supabase, { treinadorId, alunoId, dia })).contratada;
}
const MENSAGEM_SEM_AULA = 'Presença vale para quem treina presencial ou no dia de uma aula avulsa contratada.';
// O que conta como presença de quem NÃO é presencial: aula marcada, chegada ou marcação do personal. Treino feito em casa não é presença.
const ORIGENS_EXPLICITAS = ['atendimento', 'aula', 'chegada', 'manual'];

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const UUID = /^[A-Za-z0-9_-]{1,60}$/; // formato do id; quem não é do personal cai no 404 da conferência de dono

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
    const hoje = hojeBR();

    // O aluno avisa que chegou: a presença de hoje fica marcada e o personal sabe que ele está lá.
    if (req.method === 'POST' && req.query.acao === 'cheguei') {
      requireRole(auth, 'aluno');
      const { data: eu } = await supabase.from('alunos').select('tipo').eq('id', auth.alunoId).maybeSingle();
      if (!(await podeTerPresenca(supabase, { treinadorId: auth.treinadorId, alunoId: auth.alunoId, tipo: eu && eu.tipo, dia: hoje }))) throw erro(403, MENSAGEM_SEM_AULA);
      const { data: ja, error: e0 } = await supabase.from('presencas').select('id').eq('aluno_id', auth.alunoId).eq('dia', hoje).maybeSingle();
      if (e0) throw e0;
      if (ja) {
        res.status(200).json({ success: true, jaTinha: true });
        return;
      }
      const { error } = await supabase.from('presencas').insert({ treinador_id: auth.treinadorId, aluno_id: auth.alunoId, dia: hoje, origem: 'aluno' });
      if (error && error.code !== '23505') throw error;
      if (!error) {
        const { data: quem } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
        await avisarTreinador(supabase, auth.treinadorId, { regra: 't_chegou', alunoId: auth.alunoId, titulo: 'Aluno chegou', corpo: `${(quem && quem.nome) || 'Aluno'} chegou para o treino.`, tipo: 'aluno_chegou', caminho: `/treinador/atendimento/${auth.alunoId}` }).catch(() => {});
      }
      res.status(200).json({ success: true, jaTinha: !!error });
      return;
    }

    requireRole(auth, 'treinador');

    if (req.method === 'GET') {
      const dia = req.query.dia || hoje;
      if (!dataValida(dia)) throw erro(400, 'Dia inválido.');
      const { data: alunos, error } = await supabase.from('alunos').select('id, tipo').eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      const mapa = await presencasDoDia(supabase, auth.treinadorId, dia, (alunos || []).map((a) => a.id));
      const tipos = new Map((alunos || []).map((a) => [a.id, tipoDe(a)]));
      const presentes = Object.entries(mapa)
        .map(([alunoId, p]) => ({ alunoId, ...p }))
        .filter((p) => tipos.get(p.alunoId) === 'presencial' || p.origens.some((o) => ORIGENS_EXPLICITAS.includes(o)));
      res.status(200).json({ dia, hoje, presentes });
      return;
    }

    const b = req.body || {};
    const dia = b.dia || hoje;
    if (!dataValida(dia)) throw erro(400, 'Dia inválido.');
    if (dia > hoje) throw erro(400, 'Não dá para marcar presença de um dia que ainda não chegou.');
    if (!UUID.test(String(b.alunoId || ''))) throw erro(400, 'Aluno inválido.');
    if (typeof b.presente !== 'boolean') throw erro(400, 'Diga se o aluno esteve presente.');
    await assertAlunoDoTreinador(supabase, auth.treinadorId, b.alunoId);
    if (b.presente) {
      const { data: quem } = await supabase.from('alunos').select('tipo').eq('id', b.alunoId).maybeSingle();
      if (!(await podeTerPresenca(supabase, { treinadorId: auth.treinadorId, alunoId: b.alunoId, tipo: quem && quem.tipo, dia }))) throw erro(403, MENSAGEM_SEM_AULA);
    }

    const { data: existente, error: e1 } = await supabase.from('presencas').select('id').eq('aluno_id', b.alunoId).eq('dia', dia).maybeSingle();
    if (e1) throw e1;
    if (b.presente && !existente) {
      const { error } = await supabase.from('presencas').insert({ treinador_id: auth.treinadorId, aluno_id: b.alunoId, dia });
      if (error && error.code !== '23505') throw error; // 23505: dois toques seguidos, já está marcada
    } else if (!b.presente && existente) {
      const { error } = await supabase.from('presencas').delete().eq('aluno_id', b.alunoId).eq('dia', dia).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
    }
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Erro interno' });
  }
};
