// Registra uma notificação para um aluno (aparece no feed dele) e tenta
// também o push. O push é best-effort: se falhar, o aviso continua no feed.

const admin = require('./firebase-admin');

const TOKEN_INVALIDO = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

async function notificarAluno(supabase, { treinadorId, alunoId, titulo, corpo, tipo = 'aviso' }) {
  const { data: aluno } = await supabase.from('alunos').select('id, nome, push_token').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle();
  if (!aluno) return { enviado: false };

  await supabase.from('notificacoes').insert({ treinador_id: treinadorId, aluno_id: aluno.id, audience: aluno.nome, titulo, corpo, tipo });

  if (!aluno.push_token) return { enviado: false };
  try {
    await admin.messaging().send({ notification: { title: titulo, body: corpo }, token: aluno.push_token });
    return { enviado: true };
  } catch (err) {
    if (TOKEN_INVALIDO.includes(err.code)) {
      await supabase.from('alunos').update({ push_token: null }).eq('id', aluno.id).eq('push_token', aluno.push_token);
    }
    return { enviado: false };
  }
}

module.exports = { notificarAluno };
