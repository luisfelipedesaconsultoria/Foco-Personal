// Registra uma notificação para um aluno (aparece no feed dele) e tenta
// também o push. O push é best-effort: se falhar, o aviso continua no feed.
// O treinador também recebe push (check-in, pagamento, vídeo, avaliação), no aparelho
// em que ele ativou os avisos: cada aparelho serve a UMA conta (ver save-push-token).

const admin = require('./firebase-admin');
const { destinoPadrao, destinoSeguro } = require('./destinos');
const { regraAtiva } = require('./automacoes');
const { automacaoDoAluno } = require('./regras');
const { contar, registrarFalha } = require('./falhas');

const TOKEN_INVALIDO = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

// Ícone e selo da notificação no celular: a logo do Foco (endereços absolutos, o push exige https).
const APP = process.env.APP_URL || 'https://sistemafocopersonal.web.app';

// Tocar no aviso abre o app na área certa. `para` vai na URL: se o aparelho estiver conectado
// em outra conta (ex.: a do admin), o app avisa em vez de abrir uma tela que não é a do aviso.
function webpushPara(para, caminho) {
  const destino = caminho || (para === 'treinador' ? '/treinador' : para === 'admin' ? '/admin' : '/aluno');
  const url = `${APP}${destino}${destino.includes('?') ? '&' : '?'}para=${para}`;
  return { notification: { icon: `${APP}/icon-192.png`, badge: `${APP}/badge-96.png` }, fcmOptions: { link: url } };
}
const webpush = webpushPara('aluno');

// O personal escolhe quais push o app manda (Avisos e automações). `regra` é o id dessa escolha: desligada, o aviso
// continua no feed/sino e só o push deixa de sair. Sem `regra`, sempre sai.
async function regraLigada(supabase, treinadorId, regra) {
  if (!regra) return true;
  try {
    const { data } = await supabase.from('treinadores').select('automacoes').eq('id', treinadorId).maybeSingle();
    return regraAtiva(data && data.automacoes, regra);
  } catch {
    return true;
  }
}

// O aviso do aluno guarda o destino (o sino abre a mesma tela do push). Sem `caminho`, vale o padrão do tipo.
async function notificarAluno(supabase, { treinadorId, alunoId, titulo, corpo, tipo = 'aviso', caminho, regra }) {
  const { data: aluno } = await supabase.from('alunos').select('id, nome, push_token, regras').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle();
  if (!aluno) return { enviado: false };

  const destino = destinoSeguro('aluno', caminho) || destinoPadrao('aluno', tipo);
  await supabase.from('notificacoes').insert({ treinador_id: treinadorId, aluno_id: aluno.id, audience: aluno.nome, titulo, corpo, tipo, destino });

  if (!aluno.push_token) return { enviado: false };
  // O personal pode ter ligado ou desligado este aviso só para este aluno; sem exceção vale a escolha geral dele.
  const excecao = regra ? automacaoDoAluno(aluno, regra, null) : null;
  if (excecao === false || (excecao === null && !(await regraLigada(supabase, treinadorId, regra)))) return { enviado: false, desligado: true };
  try {
    await admin.messaging().send({ notification: { title: titulo, body: corpo }, data: { para: 'aluno', destino }, webpush: webpushPara('aluno', destino), token: aluno.push_token });
    return { enviado: true };
  } catch (err) {
    if (TOKEN_INVALIDO.includes(err.code)) {
      contar('push-token-invalido');
      await supabase.from('alunos').update({ push_token: null }).eq('id', aluno.id).eq('push_token', aluno.push_token);
    } else {
      registrarFalha('push-aluno', err);
    }
    return { enviado: false };
  }
}

// Push para o treinador (a notificação no painel dele é gravada por quem chama, como já era).
// Best-effort: nunca derruba a ação do aluno que gerou o aviso.
async function pushTreinador(supabase, treinadorId, { titulo, corpo, caminho = '/treinador', regra }) {
  try {
    const { data: t } = await supabase.from('treinadores').select('id, push_token, automacoes').eq('id', treinadorId).maybeSingle();
    if (!t || !t.push_token) return { enviado: false };
    if (regra && !regraAtiva(t.automacoes, regra)) return { enviado: false, desligado: true };
    try {
      const destino = destinoSeguro('treinador', caminho) || '/treinador';
      await admin.messaging().send({ notification: { title: titulo, body: corpo }, data: { para: 'treinador', destino }, webpush: webpushPara('treinador', destino), token: t.push_token });
      return { enviado: true };
    } catch (err) {
      if (TOKEN_INVALIDO.includes(err.code)) {
        contar('push-token-invalido');
        await supabase.from('treinadores').update({ push_token: null }).eq('id', t.id).eq('push_token', t.push_token);
      } else {
        registrarFalha('push-treinador', err);
      }
      return { enviado: false };
    }
  } catch (err) {
    registrarFalha('push-treinador', err);
    return { enviado: false };
  }
}

// Avisa vários alunos de uma vez (feed + push). Uma única inserção no feed e o push
// em lotes de até 500 (limite do FCM). Best-effort no push, como em notificarAluno.
async function notificarVarios(supabase, { treinadorId, alunos, titulo, corpo, tipo = 'aviso', caminho, regra }) {
  if (!alunos || !alunos.length) return { avisados: 0, push: 0, falhas: 0 };
  const destino = destinoSeguro('aluno', caminho) || destinoPadrao('aluno', tipo);
  const webpush = webpushPara('aluno', destino);
  const linhas = alunos.map((a) => ({ treinador_id: treinadorId, aluno_id: a.id, audience: a.nome, titulo, corpo, tipo, destino }));
  for (let i = 0; i < linhas.length; i += 500) {
    await supabase.from('notificacoes').insert(linhas.slice(i, i + 500));
  }

  let push = 0;
  let falhas = 0;
  if (!(await regraLigada(supabase, treinadorId, regra))) return { avisados: alunos.length, push: 0, falhas: 0, desligado: true };
  const comToken = alunos.filter((a) => a.push_token);
  for (let i = 0; i < comToken.length; i += 500) {
    const lote = comToken.slice(i, i + 500);
    try {
      const r = await admin.messaging().sendEach(lote.map((a) => ({ notification: { title: titulo, body: corpo }, data: { para: 'aluno', destino }, webpush, token: a.push_token })));
      push += r.successCount;
      const recusados = r.responses.filter((resp) => !resp.success && !(resp.error && TOKEN_INVALIDO.includes(resp.error.code)));
      if (recusados.length) {
        falhas += recusados.length;
        registrarFalha('push-lote', recusados[0].error, { recusados: recusados.length, lote: lote.length });
      }
      contar('push-token-invalido', r.responses.filter((resp) => !resp.success && resp.error && TOKEN_INVALIDO.includes(resp.error.code)).length);
      await Promise.all(
        r.responses.map((resp, j) =>
          !resp.success && resp.error && TOKEN_INVALIDO.includes(resp.error.code)
            ? supabase.from('alunos').update({ push_token: null }).eq('id', lote[j].id).eq('push_token', lote[j].push_token)
            : null
        )
      );
    } catch (err) {
      falhas += lote.length;
      registrarFalha('push-lote', err, { lote: lote.length });
    }
  }
  return { avisados: alunos.length, push, falhas };
}

// Aviso novo para o treinador (caixa de entrada + push), só se ele deixou essa regra ligada. Para eventos que antes
// não geravam aviso (aluno chegou, aluno terminou o treino).
async function avisarTreinador(supabase, treinadorId, { regra, alunoId = null, titulo, corpo, tipo, caminho }) {
  if (!(await regraLigada(supabase, treinadorId, regra))) return { enviado: false, desligado: true };
  await supabase.from('notificacoes').insert({ treinador_id: treinadorId, aluno_id: alunoId, titulo, corpo, tipo });
  return pushTreinador(supabase, treinadorId, { titulo, corpo, caminho });
}

// Push para a administração, em todos os aparelhos em que ela ligou os avisos (a conta de admin não tem linha própria no banco: os
// tokens ficam em admin_aparelhos). Best-effort: nunca derruba a ação do personal que gerou o aviso.
async function pushAdmin(supabase, { titulo, corpo, caminho = '/admin/suporte' }) {
  try {
    const { data: aparelhos } = await supabase.from('admin_aparelhos').select('token');
    const tokens = (aparelhos || []).map((a) => a.token).filter(Boolean);
    if (!tokens.length) return { enviado: false, aparelhos: 0 };
    const destino = destinoSeguro('admin', caminho) || '/admin';
    const r = await admin.messaging().sendEach(tokens.map((token) => ({ notification: { title: titulo, body: corpo }, data: { para: 'admin', destino }, webpush: webpushPara('admin', destino), token })));
    const invalidos = tokens.filter((_, i) => !r.responses[i].success && r.responses[i].error && TOKEN_INVALIDO.includes(r.responses[i].error.code));
    if (invalidos.length) await supabase.from('admin_aparelhos').delete().in('token', invalidos);
    return { enviado: r.successCount > 0, aparelhos: tokens.length };
  } catch (err) {
    registrarFalha('push-admin', err);
    return { enviado: false };
  }
}

module.exports = { notificarAluno, notificarVarios, pushTreinador, pushAdmin, avisarTreinador, regraLigada, webpush, webpushPara };
