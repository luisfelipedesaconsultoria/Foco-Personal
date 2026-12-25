// Cadastro do aluno pela tela de login, com o código do personal (página pública /cadastro-aluno).
//
// GET  /api/cadastro-aluno?codigo=XXXXXXX — de quem é o código (só nome/marca/foto do personal e, no convite individual,
//      o que o personal já preencheu). Para a tela confirmar que é o personal certo antes de pedir o resto.
// POST /api/cadastro-aluno — { codigo, nome, telefone, email, senha, aceito: true, site } cria a conta de login (com a senha
//      escolhida) e a ficha do aluno. Com o código geral e a aprovação ligada (padrão), o aluno fica "aguardando" até o
//      personal aprovar; com convite individual, ou com a aprovação desligada, já entra ativo.
//
// Rota pública: valida tudo, responde igual para código inexistente, pausado, vencido ou usado, limita tentativas
// por endereço (tabela `tentativas_codigo`, valendo para todas as instâncias) e desfaz a conta de login se o cadastro no banco falhar.
// Um e-mail que já tem conta NUNCA é vinculado por aqui: quem sabe o código e o e-mail de outra pessoa não pode tomar
// a conta dela. Quem já tem senha entra com ela, por "Esqueci minha senha" ou pelo link do e-mail.
// Única exceção: o PRÉ-CADASTRO feito pelo próprio personal (ficha "convite enviado", conta que nunca teve senha) do
// mesmo personal do código. O aluno conclui aqui definindo a senha, desde que o WhatsApp bata com o que o personal anotou;
// a ficha do personal (nome, tipo, modalidade) é mantida e ela já entra ativa.

const crypto = require('node:crypto');
const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { registrarEvento } = require('../lib/eventos');
const { trialVencido } = require('../lib/auth-server');
const { configPlano } = require('../lib/config-plataforma');
const { avisarTreinador } = require('../lib/notificar');
const { temSenhaDefinitiva } = require('../lib/senha-provisoria');
const { idadeDe } = require('../lib/idade');
const { passouDoLimite } = require('../lib/limite-endereco');
const { FORMATOS } = require('../lib/formato-atendimento');
const { registrarTipo } = require('../lib/mudar-tipo');
const { validarCadastro, resolverCodigo, normalizarCodigo, formatoDoCodigo, regraDoCadastro, ERROS_POR_HORA, HORA_MS } = require('../lib/cadastro-aluno');

const MAX_POR_HORA = 8; // tentativas de cadastro por endereço (o limite fica na tabela: ver lib/limite-endereco.js)

const hashIp = (ip) => crypto.createHash('sha256').update(`${ip || ''}:foco-cadastro-aluno`).digest('hex').slice(0, 32);
const erro = (status, mensagem) => Object.assign(new Error(mensagem), { status });
const CODIGO_INVALIDO = 'Código inválido ou vencido. Peça um novo ao seu personal.';
const SEM_PRE_CADASTRO = 'Não encontramos um pré-cadastro com este e-mail. Se você já criou sua senha, é só entrar; se não, peça o código ao seu personal.';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const JA_EXISTE = 'Já existe uma conta com este e-mail. Entre com sua senha, use "Esqueci minha senha" ou "Receber um link por e-mail".';

// Erros de código deste endereço na última hora: passou do limite, bloqueia (contra adivinhar códigos).
async function errosRecentes(supabase, ipHash) {
  const desde = new Date(Date.now() - HORA_MS).toISOString();
  const { data } = await supabase.from('tentativas_codigo').select('id').eq('ip_hash', ipHash).eq('ok', false).gte('created_at', desde);
  return (data || []).length;
}
const anotarErro = (supabase, ipHash) => supabase.from('tentativas_codigo').insert({ ip_hash: ipHash, ok: false }).then(() => {}, () => {});

// A ficha criada pelo personal (status "convite enviado") pode ser concluída pelo aluno quando é do mesmo personal do
// código e a conta de login dela nunca teve senha nem entrou (conta criada só para o convite). Devolve { claims } ou null.
async function preCadastroDisponivel(admin, ficha, treinador) {
  if (ficha.treinador_id !== treinador.id || ficha.status !== 'convite_enviado' || !ficha.firebase_uid) return null;
  try {
    const conta = await admin.auth().getUser(ficha.firebase_uid);
    if (!conta) return null;
    const claims = conta.customClaims || {};
    // A senha provisória que o sistema criou para o aluno não conta: ele ainda pode concluir sozinho.
    return temSenhaDefinitiva(conta) ? null : { claims };
  } catch (err) {
    return null; // conta sumiu ou o Firebase não respondeu: não arrisca
  }
}

// Mesmo WhatsApp (os 8 últimos dígitos, sem DDI/DDD/nono). Se o personal não anotou o número, não há o que comparar.
function telefoneConfere(anotado, digitado) {
  const a = String(anotado || '').replace(/\D/g, '');
  if (a.length < 8) return true;
  return a.slice(-8) === String(digitado || '').replace(/\D/g, '').slice(-8);
}

// Pré-cadastro de um e-mail (feito por qualquer personal), pronto para o aluno concluir. Devolve { ficha, treinador, pre } ou null.
async function acharPreCadastro(supabase, email) {
  const { data: ficha } = await supabase.from('alunos').select('id, treinador_id, status, nome, telefone, firebase_uid').eq('email', email).maybeSingle();
  if (!ficha) return null;
  const { data: treinador } = await supabase.from('treinadores').select('*').eq('id', ficha.treinador_id).maybeSingle();
  if (!treinador) return null;
  const pre = await preCadastroDisponivel(admin, ficha, treinador);
  return pre ? { ficha, treinador, pre } : null;
}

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

    // ---------- POST ?acao=pre: este e-mail tem pré-cadastro? (aluno que entrou direto pelo site) ----------
    if (req.query && req.query.acao === 'pre') {
      if ((await errosRecentes(supabase, ip)) >= ERROS_POR_HORA) throw erro(429, 'Muitas tentativas. Tente de novo mais tarde.');
      const email = String((req.body || {}).email || '').trim().toLowerCase();
      if (!EMAIL_RE.test(email) || email.length > 200) throw erro(400, 'E-mail inválido.');
      const achado = await acharPreCadastro(supabase, email);
      if (!achado) {
        await anotarErro(supabase, ip);
        throw erro(404, SEM_PRE_CADASTRO);
      }
      res.status(200).json({ encontrado: true, personal: publico(achado.treinador), pedeTelefone: String(achado.ficha.telefone || '').replace(/\D/g, '').length >= 8 });
      return;
    }

    // ---------- POST: cadastrar ----------
    const body = req.body || {};
    // Campo escondido que só robô preenche: finge sucesso e não cria nada.
    if (body.site) {
      res.status(200).json({ success: true });
      return;
    }
    if (await passouDoLimite(supabase, ip, MAX_POR_HORA)) throw erro(429, 'Muitos cadastros deste endereço. Tente de novo mais tarde.');
    if ((await errosRecentes(supabase, ip)) >= ERROS_POR_HORA) throw erro(429, 'Muitas tentativas com código errado. Tente de novo mais tarde.');

    // Sem código: o aluno entrou direto pelo site, digitou o e-mail e o sistema achou o pré-cadastro dele.
    const porEmail = body.porEmail === true && !body.codigo;
    const v = validarCadastro(body, { porEmail });
    if (v.erro) {
      if (/Código inválido/.test(v.erro)) await anotarErro(supabase, ip);
      throw erro(400, v.erro);
    }
    const { nome, telefone, email, senha, codigo, dataNascimento, genero, formato } = v.dados;

    let treinador;
    let convite = null;
    let jaAluno = null;
    let preAchado = null;
    if (porEmail) {
      const achado = await acharPreCadastro(supabase, email);
      if (!achado) {
        await anotarErro(supabase, ip);
        throw erro(404, SEM_PRE_CADASTRO);
      }
      ({ treinador, ficha: jaAluno, pre: preAchado } = achado);
    } else {
      const r = await resolverCodigo(supabase, codigo);
      if (!r) {
        await anotarErro(supabase, ip);
        throw erro(404, CODIGO_INVALIDO);
      }
      ({ treinador, convite } = r);
    }
    await configPlano(supabase);
    if (trialVencido(treinador)) throw erro(403, 'Este personal não está aceitando novos alunos no momento. Fale com ele.');
    if (convite && convite.email && convite.email.toLowerCase() !== email) throw erro(400, 'Use o mesmo e-mail em que seu personal te convidou.');

    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (adminEmail && email === adminEmail) throw erro(409, JA_EXISTE);
    const [achadoAluno, { data: jaTreinador }] = await Promise.all([
      jaAluno ? Promise.resolve({ data: jaAluno }) : supabase.from('alunos').select('id, treinador_id, status, nome, telefone, firebase_uid').eq('email', email).maybeSingle(),
      supabase.from('treinadores').select('id').eq('email', email).maybeSingle(),
    ]);
    jaAluno = achadoAluno.data;
    if (jaTreinador) throw erro(409, JA_EXISTE);

    // Pré-cadastro: o próprio personal já cadastrou esta pessoa e ela ainda não entrou. Concluir aqui só define a senha
    // e ativa a ficha dele — não cria outra. Para não deixar quem sabe o código e o e-mail de outra pessoa tomar a
    // ficha dela, o WhatsApp digitado tem de bater com o que o personal anotou (quando ele anotou).
    if (jaAluno) {
      const pre = preAchado || (await preCadastroDisponivel(admin, jaAluno, treinador));
      if (!pre) throw erro(409, JA_EXISTE);
      if (!telefoneConfere(jaAluno.telefone, telefone)) {
        await anotarErro(supabase, ip); // adivinhar o número também conta como tentativa errada
        throw erro(400, 'O WhatsApp não confere com o que o seu personal cadastrou. Use o mesmo número que ele tem.');
      }
      // Convite individual: reserva antes de mexer na ficha (duas pessoas com o mesmo convite: só uma passa).
      if (convite) {
        const { data: tomado } = await supabase.from('convites_aluno').update({ usado_em: new Date().toISOString() }).eq('id', convite.id).is('usado_em', null).select('id');
        if (!tomado || !tomado.length) throw erro(409, 'Este convite já foi usado. Peça um novo ao seu personal.');
        conviteTomado = convite.id;
      }
      const agora = new Date().toISOString();
      // A data de nascimento do próprio aluno entra só se o personal não tiver anotado a dele.
      const dadosNasc = {};
      if (dataNascimento || genero) {
        const { data: fichaNasc } = await supabase.from('alunos').select('data_nascimento, genero').eq('id', jaAluno.id).maybeSingle();
        if (dataNascimento && (!fichaNasc || !fichaNasc.data_nascimento)) {
          dadosNasc.data_nascimento = dataNascimento;
          dadosNasc.idade = idadeDe(dataNascimento);
        }
        // O sexo que o personal anotou vale mais do que o do aluno.
        if (genero && (!fichaNasc || !fichaNasc.genero)) dadosNasc.genero = genero;
      }
      const { error: eFicha } = await supabase
        .from('alunos')
        .update({ status: 'ativo', telefone: jaAluno.telefone || telefone, cadastro_consentimento_em: agora, cadastro_origem: 'personal', ...dadosNasc })
        .eq('id', jaAluno.id)
        .eq('treinador_id', treinador.id)
        .eq('status', 'convite_enviado');
      if (eFicha) throw eFicha;
      try {
        await admin.auth().updateUser(jaAluno.firebase_uid, { password: senha, displayName: jaAluno.nome || nome });
        await admin.auth().setCustomUserClaims(jaAluno.firebase_uid, { ...(pre.claims || {}), papel: 'aluno', treinadorId: treinador.id, alunoId: jaAluno.id, senhaDefinida: true, senhaProvisoria: false });
      } catch (err) {
        // Não deixa a ficha ativa sem senha: volta ao pré-cadastro para a pessoa tentar de novo.
        await supabase.from('alunos').update({ status: 'convite_enviado' }).eq('id', jaAluno.id).then(() => {}, () => {});
        if (err.code === 'auth/invalid-password') throw erro(400, 'Senha fraca demais. Use pelo menos 8 caracteres.');
        throw err;
      }
      if (convite) await supabase.from('convites_aluno').update({ aluno_id: jaAluno.id }).eq('id', convite.id);
      conviteTomado = null; // concluído: nada a devolver
      await registrarEvento(supabase, 'aluno_cadastrado_sozinho', { treinadorId: treinador.id, alunoId: jaAluno.id });
      await avisarTreinador(supabase, treinador.id, {
        regra: 't_aluno_cadastrou',
        alunoId: jaAluno.id,
        titulo: 'Aluno concluiu o cadastro',
        corpo: `${jaAluno.nome || nome} criou a senha e já pode entrar no app.`,
        tipo: 'aluno_cadastrou',
        caminho: `/treinador/alunos/${jaAluno.id}`,
      }).catch(() => {});
      res.status(200).json({ success: true, aguardando: false, preCadastro: true, personal: publico(treinador) });
      return;
    }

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
        tipo: formato ? FORMATOS[formato].tipo : 'consultoria', // o aluno escolheu no cadastro; o personal ajusta ao aprovar
        ...(formato && FORMATOS[formato].modalidade ? { modalidade: FORMATOS[formato].modalidade } : {}),
        status: aguardando ? 'aguardando' : 'ativo',
        firebase_uid: user.uid,
        cadastro_origem: convite ? 'convite' : 'codigo',
        cadastro_consentimento_em: agora,
        ...(dataNascimento ? { data_nascimento: dataNascimento, idade: idadeDe(dataNascimento) } : {}),
        ...(genero ? { genero } : {}),
      })
      .select('id')
      .single();
    if (error) throw error;
    await registrarTipo(supabase, { treinadorId: treinador.id, alunoId: novo.id, novo: formato ? FORMATOS[formato].tipo : 'consultoria', origem: 'cadastro', motivo: aguardando ? 'Escolhido pelo aluno no cadastro' : 'Tipo do convite' });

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

module.exports = handler;
