// Cadastro do aluno pela tela de login, com o código do personal (página pública /cadastro-aluno).
//
// GET  /api/cadastro-aluno?codigo=XXXXXXX — de quem é o código (só nome/marca/foto do personal e, no convite individual,
//      o que o personal já preencheu). Para a tela confirmar que é o personal certo antes de pedir o resto.
// POST /api/cadastro-aluno — { codigo, nome, telefone, email, senha, aceito: true, site } cria a conta de login (com a senha
//      escolhida) e a ficha do aluno. Com o código geral e a aprovação ligada (padrão), o aluno fica "aguardando" até o
//      personal aprovar; com convite individual, ou com a aprovação desligada, já entra ativo.
//
// Rota pública: valida tudo, responde igual para código inexistente, pausado, vencido ou usado, limita tentativas
// por endereço (memória + tabela `tentativas_codigo`) e desfaz a conta de login se o cadastro no banco falhar.
// Um e-mail que já tem conta (inclusive ficha criada pelo personal) NUNCA é vinculado por aqui: quem sabe o código e o
// e-mail de outra pessoa não pode tomar o convite dela. Quem já foi cadastrado entra pelo link do e-mail ou por "Esqueci minha senha".

const crypto = require('node:crypto');
const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { registrarEvento } = require('../lib/eventos');
const { trialVencido } = require('../lib/auth-server');
const { avisarTreinador } = require('../lib/notificar');
const { validarCadastro, resolverCodigo, normalizarCodigo, formatoDoCodigo, regraDoCadastro, ERROS_POR_HORA, HORA_MS } = require('../lib/cadastro-aluno');

const MAX_POR_HORA = 8; // cadastros por endereço
const tentativas = new Map(); // ip -> { n, fim } (por instância: freio simples; o limite firme é o da tabela)

const hashIp = (ip) => crypto.createHash('sha256').update(`${ip || ''}:foco-cadastro-aluno`).digest('hex').slice(0, 32);
const erro = (status, mensagem) => Object.assign(new Error(mensagem), { status });
const CODIGO_INVALIDO = 'Código inválido ou vencido. Peça um novo ao seu personal.';
const JA_EXISTE = 'Já existe uma conta com este e-mail. Entre com sua senha, use "Esqueci minha senha" ou "Receber um link por e-mail".';

function limite(ip) {
  const agora = Date.now();
  let t = tentativas.get(ip);
  if (!t || t.fim <= agora) {
    t = { n: 0, fim: agora + HORA_MS };
    tentativas.set(ip, t);
  }
  t.n += 1;
  if (tentativas.size > 5000) for (const [k, v] of tentativas) if (v.fim <= agora) tentativas.delete(k);
  return t.n <= MAX_POR_HORA;
}

// Erros de código deste endereço na última hora: passou do limite, bloqueia (contra adivinhar códigos).
async function errosRecentes(supabase, ipHash) {
  const desde = new Date(Date.now() - HORA_MS).toISOString();
  const { data } = await supabase.from('tentativas_codigo').select('id').eq('ip_hash', ipHash).eq('ok', false).gte('created_at', desde);
  return (data || []).length;
}
const anotarErro = (supabase, ipHash) => supabase.from('tentativas_codigo').insert({ ip_hash: ipHash, ok: false }).then(() => {}, () => {});

const publico = (t) => ({ nome: t.nome, marca: t.marca || null, fotoUrl: t.foto_url || null, logoUrl: t.logo_url || null });

const handler = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  let uidCriado = null;
  let conviteTomado = null;
  try {
    const ip = hashIp(req.ip);

    // ---------- GET: de quem é este código ----------
    if (req.method === 'GET') {
      if ((await errosRecentes(supabase, ip)) >= ERROS_POR_HORA) throw erro(429, 'Muitas tentativas com código errado. Tente de novo mais tarde.');
      const codigo = normalizarCodigo(req.query && req.query.codigo);
      const r = formatoDoCodigo(codigo) ? await resolverCodigo(supabase, codigo) : null;
      if (!r) {
        await anotarErro(supabase, ip);
        throw erro(404, CODIGO_INVALIDO);
      }
      const c = r.convite;
      res.status(200).json({
        personal: publico(r.treinador),
        individual: !!c,
        previa: c ? { nome: c.nome || null, telefone: c.telefone || null, email: c.email || null } : null,
      });
      return;
    }

    // ---------- POST: cadastrar ----------
    const body = req.body || {};
    // Campo escondido que só robô preenche: finge sucesso e não cria nada.
    if (body.site) {
      res.status(200).json({ success: true });
      return;
    }
    if (!limite(req.ip || 'sem-ip')) throw erro(429, 'Muitos cadastros deste endereço. Tente de novo mais tarde.');
    if ((await errosRecentes(supabase, ip)) >= ERROS_POR_HORA) throw erro(429, 'Muitas tentativas com código errado. Tente de novo mais tarde.');

    const v = validarCadastro(body);
    if (v.erro) {
      if (/Código inválido/.test(v.erro)) await anotarErro(supabase, ip);
      throw erro(400, v.erro);
    }
    const { nome, telefone, email, senha, codigo } = v.dados;

    const r = await resolverCodigo(supabase, codigo);
    if (!r) {
      await anotarErro(supabase, ip);
      throw erro(404, CODIGO_INVALIDO);
    }
    const { treinador, convite } = r;
    if (trialVencido(treinador)) throw erro(403, 'Este personal não está aceitando novos alunos no momento. Fale com ele.');
    if (convite && convite.email && convite.email.toLowerCase() !== email) throw erro(400, 'Use o mesmo e-mail em que seu personal te convidou.');

    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (adminEmail && email === adminEmail) throw erro(409, JA_EXISTE);
    const [{ data: jaAluno }, { data: jaTreinador }] = await Promise.all([
      supabase.from('alunos').select('id').eq('email', email).maybeSingle(),
      supabase.from('treinadores').select('id').eq('email', email).maybeSingle(),
    ]);
    if (jaAluno || jaTreinador) throw erro(409, JA_EXISTE);

    // Convite individual: reserva antes de criar qualquer coisa (duas pessoas com o mesmo convite: só uma passa).
    if (convite) {
      const { data: tomado } = await supabase.from('convites_aluno').update({ usado_em: new Date().toISOString() }).eq('id', convite.id).is('usado_em', null).select('id');
      if (!tomado || !tomado.length) throw erro(409, 'Este convite já foi usado. Peça um novo ao seu personal.');
      conviteTomado = convite.id;
    }

    let user;
    try {
      user = await admin.auth().createUser({ email, password: senha, displayName: nome });
    } catch (err) {
      if (err.code === 'auth/email-already-exists') throw erro(409, JA_EXISTE);
      if (err.code === 'auth/invalid-password') throw erro(400, 'Senha fraca demais. Use pelo menos 8 caracteres.');
      if (err.code === 'auth/invalid-email') throw erro(400, 'E-mail inválido.');
      throw err;
    }
    uidCriado = user.uid;

    // Convite individual: o próprio personal escolheu a pessoa, então já entra. Código geral: segue a escolha dele.
    const aguardando = !convite && regraDoCadastro(treinador).aprovacao;
    const agora = new Date().toISOString();
    const { data: novo, error } = await supabase
      .from('alunos')
      .insert({
        treinador_id: treinador.id,
        nome,
        email,
        telefone,
        tipo: 'consultoria', // o personal ajusta ao aprovar
        status: aguardando ? 'aguardando' : 'ativo',
        firebase_uid: user.uid,
        cadastro_origem: convite ? 'convite' : 'codigo',
        cadastro_consentimento_em: agora,
      })
      .select('id')
      .single();
    if (error) throw error;

    // Papel e vínculo no token. Quem espera aprovação NÃO recebe o papel de aluno: não entra na sala de aula do personal.
    try {
      await admin.auth().setCustomUserClaims(user.uid, aguardando
        ? { papel: 'aguardando', treinadorId: null, alunoId: null, senhaDefinida: true }
        : { papel: 'aluno', treinadorId: treinador.id, alunoId: novo.id, senhaDefinida: true });
    } catch (err) {
      console.warn('Claims não gravadas no cadastro do aluno:', err.code || err.message); // o /api/me grava no primeiro acesso
    }

    if (convite) {
      await supabase.from('convites_aluno').update({ aluno_id: novo.id }).eq('id', convite.id);
      if (convite.interessado_id) await supabase.from('interessados').update({ status: 'aluno' }).eq('id', convite.interessado_id).eq('treinador_id', treinador.id);
    }
    uidCriado = null; // cadastro completo: nada a desfazer
    conviteTomado = null;

    await registrarEvento(supabase, 'aluno_cadastrado_sozinho', { treinadorId: treinador.id, alunoId: novo.id });
    // Avisa o personal (se ele não desligou o aviso). Falha no aviso não derruba o cadastro.
    await avisarTreinador(supabase, treinador.id, {
      regra: 't_aluno_cadastrou',
      alunoId: novo.id,
      titulo: aguardando ? 'Aluno novo esperando sua aprovação' : 'Aluno novo no seu app',
      corpo: aguardando ? `${nome} se cadastrou com o seu código. Aprove para ele começar.` : `${nome} se cadastrou${convite ? ' com o seu convite' : ' com o seu código'} e já pode entrar.`,
      tipo: 'aluno_cadastrou',
      caminho: aguardando ? '/treinador/atencao' : `/treinador/alunos/${novo.id}`,
    }).catch(() => {});

    res.status(200).json({ success: true, aguardando, personal: publico(treinador) });
  } catch (err) {
    // Cadastro pela metade: remove o login e devolve o convite para a pessoa poder tentar de novo.
    if (uidCriado) {
      try {
        await admin.auth().deleteUser(uidCriado);
      } catch (e) {
        console.warn('Login órfão não removido:', uidCriado, e.code || e.message);
      }
    }
    if (conviteTomado) await supabase.from('convites_aluno').update({ usado_em: null }).eq('id', conviteTomado).then(() => {}, () => {});
    res.status(err.status || 500).json({ error: err.message });
  }
};

handler.reiniciarLimite = () => tentativas.clear();
module.exports = handler;
