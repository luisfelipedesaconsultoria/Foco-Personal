// Cadastro de treinador sem convite (página pública /comecar).
//
// GET  /api/cadastro-treinador — planos e dias de teste (sem login), para a tela de cadastro.
// POST /api/cadastro-treinador — { nome, marca?, email, senha, plano, aceito: true } cria a conta
//      (Firebase Auth com a senha escolhida), a linha em `treinadores` com teste grátis de 7 dias
//      e marca a senha como definida. Depois a tela entra com e-mail e senha.
//
// Rota pública: valida tudo, recusa e-mails que já são de admin, aluno ou treinador, limita
// tentativas por IP e desfaz a conta de login se o cadastro no banco falhar.

const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { registrarEvento } = require('../lib/eventos');
const { TRIAL_DIAS, PRECO_MENSAL, PLANOS, idsValidos } = require('../lib/planos');

const DIA_MS = 24 * 60 * 60 * 1000;
const MAX_POR_HORA = 8;
const tentativas = new Map(); // ip -> { n, fim } (por instância: freio para abuso simples)

function limite(ip) {
  const agora = Date.now();
  let t = tentativas.get(ip);
  if (!t || t.fim <= agora) {
    t = { n: 0, fim: agora + 60 * 60 * 1000 };
    tentativas.set(ip, t);
  }
  t.n += 1;
  if (tentativas.size > 5000) for (const [k, v] of tentativas) if (v.fim <= agora) tentativas.delete(k);
  return t.n <= MAX_POR_HORA;
}

function erro(status, mensagem) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

const handler = async (req, res) => {
  if (req.method === 'GET') {
    res.status(200).json({ trialDias: TRIAL_DIAS, preco: PRECO_MENSAL, planos: PLANOS });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  let uidCriado = null;
  try {
    const body = req.body || {};
    // Campo escondido que só robô preenche: finge sucesso e não cria nada.
    if (body.site) {
      res.status(200).json({ success: true });
      return;
    }
    if (!limite(req.ip || 'sem-ip')) throw erro(429, 'Muitos cadastros deste endereço. Tente de novo mais tarde.');

    const nome = String(body.nome || '').trim();
    const marca = String(body.marca || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const senha = String(body.senha || '');
    const plano = String(body.plano || PLANOS[0].id); // plano único: a tela não precisa mais mandar
    if (!nome || nome.length > 120) throw erro(400, 'Digite seu nome (até 120 caracteres).');
    if (marca.length > 120) throw erro(400, 'O nome da marca é longo demais (até 120 caracteres).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw erro(400, 'E-mail inválido.');
    if (senha.length < 8 || senha.length > 128) throw erro(400, 'A senha precisa ter de 8 a 128 caracteres.');
    if (!idsValidos().includes(plano)) throw erro(400, 'Escolha um plano.');
    if (body.aceito !== true) throw erro(400, 'Aceite a política de privacidade para continuar.');

    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (adminEmail && email === adminEmail) throw erro(409, 'Já existe uma conta com este e-mail. Entre com sua senha.');
    const [{ data: aluno }, { data: treinador }] = await Promise.all([
      supabase.from('alunos').select('id').eq('email', email).maybeSingle(),
      supabase.from('treinadores').select('id').eq('email', email).maybeSingle(),
    ]);
    if (aluno || treinador) throw erro(409, 'Já existe uma conta com este e-mail. Entre com sua senha ou use "Esqueci minha senha".');

    let user;
    try {
      user = await admin.auth().createUser({ email, password: senha, displayName: nome });
    } catch (err) {
      if (err.code === 'auth/email-already-exists') throw erro(409, 'Já existe uma conta com este e-mail. Entre com sua senha ou use "Esqueci minha senha".');
      if (err.code === 'auth/invalid-password') throw erro(400, 'Senha fraca demais. Use pelo menos 8 caracteres.');
      if (err.code === 'auth/invalid-email') throw erro(400, 'E-mail inválido.');
      throw err;
    }
    uidCriado = user.uid;

    const agora = Date.now();
    const { data: novo, error } = await supabase
      .from('treinadores')
      .insert({
        nome,
        email,
        marca: marca || null,
        plano: 'trial',
        mensalidade: PRECO_MENSAL,
        trial_termina_em: new Date(agora + TRIAL_DIAS * DIA_MS).toISOString(),
        firebase_uid: user.uid,
        plano_escolhido: plano,
        origem: 'cadastro',
        termos_aceitos_em: new Date(agora).toISOString(),
      })
      .select('id')
      .single();
    if (error) throw error;

    // Papel e vínculo no token + marca de senha definida (a pessoa escolheu a senha agora).
    try {
      await admin.auth().setCustomUserClaims(user.uid, { papel: 'treinador', treinadorId: novo.id, alunoId: null, senhaDefinida: true });
    } catch (err) {
      console.warn('Claims não gravadas no cadastro:', err.code || err.message); // o /api/me grava no primeiro acesso
    }
    uidCriado = null; // cadastro completo: nada a desfazer
    await registrarEvento(supabase, 'treinador_cadastrado', { treinadorId: novo.id });

    res.status(200).json({ success: true, trialDias: TRIAL_DIAS });
  } catch (err) {
    // Cadastro pela metade (login criado, banco falhou): remove o login para a pessoa poder tentar de novo.
    if (uidCriado) {
      try {
        await admin.auth().deleteUser(uidCriado);
      } catch (e) {
        console.warn('Login órfão não removido:', uidCriado, e.code || e.message);
      }
    }
    res.status(err.status || 500).json({ error: err.message });
  }
};

handler.reiniciarLimite = () => tentativas.clear();
module.exports = handler;
