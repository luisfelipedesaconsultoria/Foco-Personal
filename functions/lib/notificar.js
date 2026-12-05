// Registra uma notificação para um aluno (aparece no feed dele) e tenta
// também o push. O push é best-effort: se falhar, o aviso continua no feed.
// O treinador também recebe push (check-in, pagamento, vídeo, avaliação), no aparelho
// em que ele ativou os avisos: cada aparelho serve a UMA conta (ver save-push-token).

const admin = require('./firebase-admin');
const { destinoPadrao, destinoSeguro } = require('./destinos');

const TOKEN_INVALIDO = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

// Ícone e selo da notificação no celular: a logo do Foco (endereços absolutos, o push exige https).
const APP = process.env.APP_URL || 'https://foco-personal-app.web.app';

// Tocar no aviso abre o app na área certa. `para` vai na URL: se o aparelho estiver conectado
// em outra conta (ex.: a do admin), o app avisa em vez de abrir uma tela que não é a do aviso.
function webpushPara(para, caminho) {
  const destino = caminho || (para === 'treinador' ? '/treinador' : '/aluno');
  const url = `${APP}${destino}${destino.includes('?') ? '&' : '?'}para=${para}`;
  return { notification: { icon: `${APP}/icon-192.png`, badge: `${APP}/badge-96.png` }, fcmOptions: { link: url } };
}
const webpush = webpushPara('aluno');

// O aviso do aluno guarda o destino (o sino abre a mesma tela do push). Sem `caminho`, vale o padrão do tipo.
async function notificarAluno(supabase, { treinadorId, alunoId, titulo, corpo, tipo = 'aviso', caminho }) {
  const { data: aluno } = await supabase.from('alunos').select('id, nome, push_token').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle();
  if (!aluno) return { enviado: false };

  const destino = destinoSeguro('aluno', caminho) || destinoPadrao('aluno', tipo);
  await supabase.from('notificacoes').insert({ treinador_id: treinadorId, aluno_id: aluno.id, audience: aluno.nome, titulo, corpo, tipo, destino });

  if (!aluno.push_token) return { enviado: false };
  try {
    await admin.messaging().send({ notification: { title: titulo, body: corpo }, data: { para: 'aluno', destino }, webpush: webpushPara('aluno', destino), token: aluno.push_token });
    return { enviado: true };
  } catch (err) {
    if (TOKEN_INVALIDO.includes(err.code)) {
      await supabase.from('alunos').update({ push_token: null }).eq('id', aluno.id).eq('push_token', aluno.push_token);
    }
    return { enviado: false };
  }
}

// Push para o treinador (a notificação no painel dele é gravada por quem chama, como já era).
// Best-effort: nunca derruba a ação do aluno que gerou o aviso.
async function pushTreinador(supabase, treinadorId, { titulo, corpo, caminho = '/treinador' }) {
  try {
    const { data: t } = await supabase.from('treinadores').select('id, push_token').eq('id', treinadorId).maybeSingle();
    if (!t || !t.push_token) return { enviado: false };
    try {
      const destino = destinoSeguro('treinador', caminho) || '/treinador';
      await admin.messaging().send({ notification: { title: titulo, body: corpo }, data: { para: 'treinador', destino }, webpush: webpushPara('treinador', destino), token: t.push_token });
      return { enviado: true };
    } catch (err) {
      if (TOKEN_INVALIDO.includes(err.code)) {
        await supabase.from('treinadores').update({ push_token: null }).eq('id', t.id).eq('push_token', t.push_token);
      }
      return { enviado: false };
    }
  } catch (err) {
    console.error('Falha no push do treinador', err.code || err.message);
    return { enviado: false };
  }
}

// Avisa vários alunos de uma vez (feed + push). Uma única inserção no feed e o push
// em lotes de até 500 (limite do FCM). Best-effort no push, como em notificarAluno.
async function notificarVarios(supabase, { treinadorId, alunos, titulo, corpo, tipo = 'aviso', caminho }) {
  if (!alunos || !alunos.length) return { avisados: 0, push: 0 };
  const destino = destinoSeguro('aluno', caminho) || destinoPadrao('aluno', tipo);
  const webpush = webpushPara('aluno', destino);
  const linhas = alunos.map((a) => ({ treinador_id: treinadorId, aluno_id: a.id, audience: a.nome, titulo, corpo, tipo, destino }));
  for (let i = 0; i < linhas.length; i += 500) {
    await supabase.from('notificacoes').insert(linhas.slice(i, i + 500));
  }

  let push = 0;
  const comToken = alunos.filter((a) => a.push_token);
  for (let i = 0; i < comToken.length; i += 500) {
    const lote = comToken.slice(i, i + 500);
    try {
      const r = await admin.messaging().sendEach(lote.map((a) => ({ notification: { title: titulo, body: corpo }, data: { para: 'aluno', destino }, webpush, token: a.push_token })));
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

module.exports = { notificarAluno, notificarVarios, pushTreinador, webpush, webpushPara };
