// Registra uma notificação para um aluno (aparece no feed dele) e tenta
// também o push. O push é best-effort: se falhar, o aviso continua no feed.

const admin = require('./firebase-admin');

const TOKEN_INVALIDO = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

// Ícone e selo da notificação no celular: a logo do Foco (endereços absolutos, o push exige https).
const APP = process.env.APP_URL || 'https://foco-personal-app.web.app';
// `fcmOptions.link`: tocar no aviso abre o app (e não só o navegador).
const webpush = { notification: { icon: `${APP}/icon-192.png`, badge: `${APP}/badge-96.png` }, fcmOptions: { link: `${APP}/aluno` } };

async function notificarAluno(supabase, { treinadorId, alunoId, titulo, corpo, tipo = 'aviso' }) {
  const { data: aluno } = await supabase.from('alunos').select('id, nome, push_token').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle();
  if (!aluno) return { enviado: false };

  await supabase.from('notificacoes').insert({ treinador_id: treinadorId, aluno_id: aluno.id, audience: aluno.nome, titulo, corpo, tipo });

  if (!aluno.push_token) return { enviado: false };
  try {
    await admin.messaging().send({ notification: { title: titulo, body: corpo }, webpush, token: aluno.push_token });
    return { enviado: true };
  } catch (err) {
    if (TOKEN_INVALIDO.includes(err.code)) {
      await supabase.from('alunos').update({ push_token: null }).eq('id', aluno.id).eq('push_token', aluno.push_token);
    }
    return { enviado: false };
  }
}

// Avisa vários alunos de uma vez (feed + push). Uma única inserção no feed e o push
// em lotes de até 500 (limite do FCM). Best-effort no push, como em notificarAluno.
async function notificarVarios(supabase, { treinadorId, alunos, titulo, corpo, tipo = 'aviso' }) {
  if (!alunos || !alunos.length) return { avisados: 0, push: 0 };
  const linhas = alunos.map((a) => ({ treinador_id: treinadorId, aluno_id: a.id, audience: a.nome, titulo, corpo, tipo }));
  for (let i = 0; i < linhas.length; i += 500) {
    await supabase.from('notificacoes').insert(linhas.slice(i, i + 500));
  }

  let push = 0;
  const comToken = alunos.filter((a) => a.push_token);
  for (let i = 0; i < comToken.length; i += 500) {
    const lote = comToken.slice(i, i + 500);
    try {
      const r = await admin.messaging().sendEach(lote.map((a) => ({ notification: { title: titulo, body: corpo }, webpush, token: a.push_token })));
      push += r.successCount;
      await Promise.all(
        r.responses.map((resp, j) =>
          !resp.success && resp.error && TOKEN_INVALIDO.includes(resp.error.code)
            ? supabase.from('alunos').update({ push_token: null }).eq('id', lote[j].id).eq('push_token', lote[j].push_token)
            : null
        )
      );
    } catch (err) {
      console.error('Falha no push em lote', err.code || err.message);
    }
  }
  return { avisados: alunos.length, push };
}

module.exports = { notificarAluno, notificarVarios, webpush };
