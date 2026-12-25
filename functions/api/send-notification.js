// Cloud Function — envia push (FCM) e registra a notificação. Endpoint real:
// /api/send-notification (via rewrite do Firebase Hosting pra Cloud Functions).
//
// Destinatários: ou `alunoId` (aluno específico, sempre do próprio treinador)
// ou `audience` com um dos grupos fixos abaixo. Nunca por nome — nome repetido
// ou digitado errado antes virava aviso para todos os alunos — e nunca com
// tokens vindos do cliente.

const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');
const { webpushPara } = require('../lib/notificar');
const { destinoSeguro, destinoPadrao } = require('../lib/destinos');

const GRUPOS = ['Todos os alunos', 'Somente presencial', 'Somente consultoria online', 'Somente avulso'];
const TIPOS = ['aviso', 'conquista', 'checkin', 'relatorio'];
const TOKEN_INVALIDO = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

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
    if (auth.role !== 'treinador') {
      res.status(403).json({ error: 'Só o treinador pode enviar notificações' });
      return;
    }
    const treinadorId = auth.treinadorId;

    const { title, body, audience, alunoId, type, destino: destinoPedido } = req.body || {};
    if (typeof title !== 'string' || typeof body !== 'string' || !title.trim() || !body.trim()) {
      res.status(400).json({ error: 'title e body são obrigatórios' });
      return;
    }
    if (title.length > 120 || body.length > 500) {
      res.status(400).json({ error: 'Título (até 120) ou mensagem (até 500 caracteres) longos demais' });
      return;
    }

    // Para onde o toque no aviso leva: o que o treinador escolheu (só caminho interno do aluno) ou o padrão do tipo.
    const tipoFinal = TIPOS.includes(type) ? type : 'aviso';
    const destino = destinoSeguro('aluno', destinoPedido) || destinoPadrao('aluno', tipoFinal);

    let query = supabase.from('alunos').select('id, nome, tipo, push_token').eq('treinador_id', treinadorId).not('status', 'in', '(inativo,aguardando)');
    if (alunoId) {
      query = query.eq('id', alunoId);
    } else if (GRUPOS.includes(audience)) {
      if (audience === 'Somente presencial') query = query.eq('tipo', 'presencial');
      if (audience === 'Somente consultoria online') query = query.eq('tipo', 'consultoria');
      if (audience === 'Somente avulso') query = query.eq('tipo', 'avulso');
    } else {
      res.status(400).json({ error: 'Destinatários inválidos' });
      return;
    }

    const { data: alvos, error: alvosError } = await query;
    if (alvosError) throw alvosError;
    if (!alvos || alvos.length === 0) {
      res.status(404).json({ error: 'Nenhum aluno encontrado para esses destinatários.' });
      return;
    }

    const { error: insertError } = await supabase.from('notificacoes').insert({
      treinador_id: treinadorId,
      aluno_id: alunoId ? alvos[0].id : null,
      audience: alunoId ? alvos[0].nome : audience,
      titulo: title.trim(),
      corpo: body.trim(),
      tipo: tipoFinal,
      destino,
    });
    if (insertError) throw insertError;

    const comToken = alvos.filter((a) => a.push_token);
    if (comToken.length === 0) {
      res.status(200).json({
        success: true,
        sent: 0,
        failed: 0,
        total: alvos.length,
        warning: 'Aviso salvo no feed, mas nenhum aluno ativou o push ainda — ninguém recebeu no celular.',
      });
      return;
    }

    // O FCM aceita até 500 tokens por chamada: envia em lotes (treinador sem limite de alunos).
    let enviados = 0;
    let falhas = 0;
    for (let i = 0; i < comToken.length; i += 500) {
      const lote = comToken.slice(i, i + 500);
      const response = await admin.messaging().sendEachForMulticast({
        notification: { title: title.trim(), body: body.trim() },
        data: { para: 'aluno', destino },
        webpush: webpushPara('aluno', destino),
        tokens: lote.map((a) => a.push_token),
      });
      enviados += response.successCount;
      falhas += response.failureCount;
      // Limpa tokens que o FCM disse que não existem mais (app desinstalado, etc.)
      await Promise.all(
        response.responses.map((r, j) =>
          !r.success && r.error && TOKEN_INVALIDO.includes(r.error.code)
            ? supabase.from('alunos').update({ push_token: null }).eq('id', lote[j].id).eq('push_token', lote[j].push_token)
            : null
        )
      );
    }

    res.status(200).json({ success: true, sent: enviados, failed: falhas, total: alvos.length });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
