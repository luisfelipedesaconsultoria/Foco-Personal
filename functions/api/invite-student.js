// Cloud Function — cadastra um aluno para o treinador que está chamando
// (treinadorId vem do próprio auth.treinadorId, nunca de um singleton
// bootstrap — cada treinador só cadastra alunos no próprio tenant).
//
// Segurança: o link devolvido é uma credencial de login. Por isso a rota
// falha fechada (sem Supabase não autentica ninguém) e recusa e-mails que
// já pertencem ao admin, a um treinador ou a aluno de outro treinador —
// senão um treinador conseguiria um link para entrar na conta alheia.

const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');
const { registrarEvento } = require('../lib/eventos');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MODALIDADES = ['musculacao', 'corrida', 'ambos'];

function conflito(res, mensagem) {
  res.status(409).json({ error: mensagem });
}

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

  let auth;
  try {
    auth = await verifyRequestAuth(req, supabase);
  } catch (err) {
    res.status(err.status || 401).json({ error: err.message });
    return;
  }
  if (auth.role !== 'treinador') {
    res.status(403).json({ error: 'Só o treinador pode cadastrar alunos' });
    return;
  }
  const treinadorId = auth.treinadorId;

  const { nome, telefone, tipo, modalidade } = req.body || {};
  const email = String((req.body || {}).email || '').trim().toLowerCase();

  if (!nome || !String(nome).trim() || !email) {
    res.status(400).json({ error: 'nome e email são obrigatórios' });
    return;
  }
  if (!EMAIL_RE.test(email) || email.length > 160) {
    res.status(400).json({ error: 'E-mail inválido' });
    return;
  }
  if (String(nome).trim().length > 120) {
    res.status(400).json({ error: 'Nome longo demais (até 120 caracteres).' });
    return;
  }
  if (modalidade && !MODALIDADES.includes(modalidade)) {
    res.status(400).json({ error: 'Modalidade inválida.' });
    return;
  }

  try {
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (adminEmail && email === adminEmail) {
      conflito(res, 'Este e-mail já está em uso na plataforma.');
      return;
    }

    const { data: treinadorMesmoEmail } = await supabase.from('treinadores').select('id').eq('email', email).maybeSingle();
    if (treinadorMesmoEmail) {
      conflito(res, 'Este e-mail já está em uso na plataforma.');
      return;
    }

    const { data: existente } = await supabase.from('alunos').select('id, treinador_id').eq('email', email).maybeSingle();
    if (existente && existente.treinador_id !== treinadorId) {
      conflito(res, 'Este e-mail já está cadastrado em outra conta.');
      return;
    }

    let user;
    try {
      user = await admin.auth().createUser({ email, displayName: String(nome).trim() });
    } catch (err) {
      if (err.code === 'auth/email-already-exists') {
        user = await admin.auth().getUserByEmail(email);
      } else {
        throw err;
      }
    }

    // Conta Firebase já existente: não pode estar ligada a outro treinador
    // nem a aluno de outro treinador (e-mail pode ter sido trocado de caixa).
    const [{ data: treinadorPorUid }, { data: alunoPorUid }] = await Promise.all([
      supabase.from('treinadores').select('id').eq('firebase_uid', user.uid).maybeSingle(),
      supabase.from('alunos').select('id, treinador_id').eq('firebase_uid', user.uid).maybeSingle(),
    ]);
    if (treinadorPorUid || (alunoPorUid && alunoPorUid.treinador_id !== treinadorId)) {
      conflito(res, 'Este e-mail já está em uso na plataforma.');
      return;
    }

    const campos = {
      nome: String(nome).trim(),
      telefone: telefone ? String(telefone).trim().slice(0, 30) : null,
      tipo: tipo === 'Presencial' ? 'presencial' : 'consultoria',
      modalidade: modalidade || null,
      firebase_uid: user.uid,
    };

    if (existente) {
      // Reenvio de convite para aluno do próprio treinador: atualiza os dados
      // e NÃO mexe no status (não rebaixa um aluno já ativo para "convite enviado").
      // Campos vazios no reenvio não apagam o que já estava cadastrado.
      const atualizacao = { ...campos };
      if (!atualizacao.telefone) delete atualizacao.telefone;
      if (!atualizacao.modalidade) delete atualizacao.modalidade;
      const { error } = await supabase.from('alunos').update(atualizacao).eq('id', existente.id).eq('treinador_id', treinadorId);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('alunos').insert({ ...campos, treinador_id: treinadorId, email, status: 'convite_enviado' });
      if (error) throw error;
    }

    const actionCodeSettings = {
      // Endereço fixo: o cabeçalho Host vem do cliente e não pode decidir para onde o link aponta.
      url: `${process.env.APP_URL || 'https://foco-personal-app.web.app'}/confirmando`,
      handleCodeInApp: true,
    };
    const link = await admin.auth().generateSignInWithEmailLink(email, actionCodeSettings);
    await registrarEvento(supabase, 'convite_aluno_enviado', { treinadorId });

    res.status(200).json({ success: true, uid: user.uid, link });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
