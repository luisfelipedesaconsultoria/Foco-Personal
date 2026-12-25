// Cloud Function — cadastra um aluno para o treinador que está chamando
// (treinadorId vem do próprio auth.treinadorId, nunca de um singleton
// bootstrap — cada treinador só cadastra alunos no próprio tenant).
//
// POST /api/invite-student { nome, email, telefone?, tipo?, modalidade?, genero?, dataNascimento?, fcMax?, rotina?, acesso?, gerarLink? }
//   dataNascimento (AAAA-MM-DD): a idade e a FC máxima estimada do sistema saem dela. fcMax: medida pelo personal (opcional, vale mais).
//   rotina: [{ dia: 0..6, hora: 'HH:MM' }] — dias de treino; no presencial vira atendimento semanal na agenda do personal.
//   Cria (ou atualiza) a ficha "convite enviado" e entrega o acesso, de um destes jeitos:
//     acesso: 'senha'  → cria o login com uma SENHA PROVISÓRIA (devolvida uma única vez); o aluno troca no 1º acesso.
//                        Quem já escolheu a própria senha não é tocado (`jaTemSenha: true`).
//     gerarLink: false → só cadastra e devolve o alunoId.
//     (nenhum)         → devolve o link de acesso, no endereço do app.
//   O aluno também pode concluir sozinho: pelo código do personal, ou direto pelo site digitando o e-mail
//   ("Primeiro acesso"), sem link e sem senha provisória (ver cadastro-aluno.js).
//
// Segurança: o link devolvido é uma credencial de login. Por isso a rota
// falha fechada (sem Supabase não autentica ninguém) e recusa e-mails que
// já pertencem ao admin, a um treinador ou a aluno de outro treinador —
// senão um treinador conseguiria um link para entrar na conta alheia.

const admin = require('../lib/firebase-admin');
const { contaParaConvite } = require('../lib/contas');
const { linkDeAcesso, enderecoDoApp } = require('../lib/link-acesso');
const { gerarSenhaProvisoria, temSenhaDefinitiva } = require('../lib/senha-provisoria');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');
const { registrarEvento } = require('../lib/eventos');
const { dataDeNascimento, idadeDe } = require('../lib/idade');
const { validarRotina, sincronizarRotina } = require('../lib/rotina');
const { validarTelefone } = require('../lib/telefone');
const { registrarTipo } = require('../lib/mudar-tipo');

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
  const tel = validarTelefone(telefone);
  if (tel.erro) {
    res.status(400).json({ error: tel.erro });
    return;
  }

  // Ficha de saúde e rotina (tudo opcional, conferido antes de criar qualquer conta).
  const b = req.body || {};
  const extras = {};
  if (b.genero) {
    if (!['masculino', 'feminino'].includes(b.genero)) {
      res.status(400).json({ error: 'Gênero inválido.' });
      return;
    }
    extras.genero = b.genero;
  }
  if (b.dataNascimento) {
    const d = dataDeNascimento(b.dataNascimento);
    const idade = d ? idadeDe(d) : null;
    if (!d || idade === null || idade < 10 || idade > 100) {
      res.status(400).json({ error: 'Data de nascimento inválida (a idade deve ficar entre 10 e 100 anos).' });
      return;
    }
    extras.data_nascimento = d;
    extras.idade = idade;
  }
  if (b.fcMax !== undefined && b.fcMax !== null && b.fcMax !== '') {
    const v = Math.round(Number(b.fcMax));
    if (!Number.isFinite(v) || v < 120 || v > 230) {
      res.status(400).json({ error: 'A FC máxima deve ficar entre 120 e 230 bpm.' });
      return;
    }
    extras.fc_max = v;
  }
  const presencial = tipo === 'Presencial';
  const rotinaConferida = validarRotina(b.rotina, { presencial });
  if (rotinaConferida.erro) {
    res.status(400).json({ error: rotinaConferida.erro });
    return;
  }
  if (rotinaConferida.rotina.length) {
    extras.rotina = rotinaConferida.rotina;
    extras.meta_semanal = rotinaConferida.rotina.length;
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

    const { user } = await contaParaConvite(admin, { email, nome: String(nome).trim() });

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
      telefone: tel.telefone,
      tipo: tipo === 'Presencial' ? 'presencial' : tipo === 'Avulso' ? 'avulso' : 'consultoria',
      modalidade: modalidade || null,
      firebase_uid: user.uid,
      ...extras,
    };

    let alunoId;
    if (existente) {
      // Reenvio de convite para aluno do próprio treinador: atualiza os dados
      // e NÃO mexe no status (não rebaixa um aluno já ativo para "convite enviado").
      // Campos vazios no reenvio não apagam o que já estava cadastrado.
      const atualizacao = { ...campos };
      if (!atualizacao.telefone) delete atualizacao.telefone;
      if (!atualizacao.modalidade) delete atualizacao.modalidade;
      const { error } = await supabase.from('alunos').update(atualizacao).eq('id', existente.id).eq('treinador_id', treinadorId);
      if (error) throw error;
      alunoId = existente.id;
    } else {
      const { data: novo, error } = await supabase.from('alunos').insert({ ...campos, treinador_id: treinadorId, email, status: 'convite_enviado' }).select('id').single();
      if (error) throw error;
      alunoId = novo.id;
      await registrarTipo(supabase, { treinadorId, alunoId, novo: campos.tipo, origem: 'cadastro', motivo: 'Tipo escolhido no convite' });
    }

    // Presencial com rotina: os atendimentos semanais já entram na agenda do personal.
    if (extras.rotina) {
      await sincronizarRotina(supabase, { treinadorId, alunoId, nome: String(nome).trim(), tipo: campos.tipo, rotina: extras.rotina }).catch((err) => console.warn('Rotina não sincronizada:', err.message));
    }

    // Acesso por e-mail + senha provisória: o sistema já cria o login e o personal só repassa. No primeiro acesso o aluno
    // troca por uma senha dele (a conta carrega `senhaProvisoria` até lá). Quem já escolheu a própria senha não é tocado.
    if (req.body.acesso === 'senha') {
      if (temSenhaDefinitiva(user)) {
        res.status(200).json({ success: true, uid: user.uid, alunoId, link: null, senhaProvisoria: null, jaTemSenha: true, appUrl: enderecoDoApp() });
        return;
      }
      const senhaProvisoria = gerarSenhaProvisoria();
      await admin.auth().updateUser(user.uid, { password: senhaProvisoria, displayName: String(nome).trim() });
      await admin.auth().setCustomUserClaims(user.uid, { ...(user.customClaims || {}), senhaDefinida: false, senhaProvisoria: true, senhaProvisoriaEm: Date.now() });
      await registrarEvento(supabase, 'convite_aluno_enviado', { treinadorId });
      res.status(200).json({ success: true, uid: user.uid, alunoId, link: null, senhaProvisoria, jaTemSenha: false, appUrl: enderecoDoApp() });
      return;
    }

    // "Só cadastrar": a ficha fica pronta e o personal manda o acesso depois (ou o aluno conclui sozinho com o código).
    if (req.body.gerarLink === false) {
      res.status(200).json({ success: true, uid: user.uid, alunoId, link: null });
      return;
    }

    // Link no endereço do app (o endereço vem do ambiente: o cabeçalho Host do cliente não decide para onde aponta).
    const link = await linkDeAcesso(admin, email);
    await registrarEvento(supabase, 'convite_aluno_enviado', { treinadorId });

    res.status(200).json({ success: true, uid: user.uid, alunoId, link });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
