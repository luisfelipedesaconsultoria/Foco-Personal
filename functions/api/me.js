const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, trialVencido } = require('../lib/auth-server');
const admin = require('../lib/firebase-admin');
const TERMO_VERSAO = 1; // mantenha igual a api/anamnese.js

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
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

    // A conta já tem senha de verdade? O navegador não sabe dizer: quem entra
    // pelo link do convite aparece com o provedor "password" mesmo sem senha.
    // O servidor vê o hash. Se a consulta falhar, não trava a pessoa (true).
    let temSenha = true;
    let claimsAtualizadas = false;
    try {
      const conta = await admin.auth().getUser(auth.uid);
      temSenha = !!conta.passwordHash;

      // Papel e vínculo vão dentro do token de login (claims). As regras de
      // segurança da sala de cardio ao vivo leem esses campos: o aluno só
      // escreve na sala do próprio treinador e só o treinador lê a sala.
      const alvo = { papel: auth.role, treinadorId: auth.treinadorId || null, alunoId: auth.alunoId || null };
      const atuais = conta.customClaims || {};
      if (atuais.papel !== alvo.papel || (atuais.treinadorId || null) !== alvo.treinadorId || (atuais.alunoId || null) !== alvo.alunoId) {
        await admin.auth().setCustomUserClaims(auth.uid, alvo);
        claimsAtualizadas = true; // o app pede um token novo uma vez
      }
    } catch (err) {
      console.error('Falha ao consultar a conta Firebase', err.code || err.message);
    }

    if (auth.role === 'admin') {
      res.status(200).json({ role: 'admin', temSenha, claimsAtualizadas, admin: { email: auth.email } });
      return;
    }

    if (auth.role === 'treinador') {
      const { data: treinador } = await supabase.from('treinadores').select('*').eq('id', auth.treinadorId).single();
      res.status(200).json({
        role: 'treinador',
        temSenha, claimsAtualizadas,
        treinador: {
          id: treinador.id,
          nome: treinador.nome,
          marca: treinador.marca,
          plano: treinador.plano,
          trialTerminaEm: treinador.trial_termina_em,
          mensalidade: treinador.mensalidade,
          lembretesAuto: !!treinador.lembretes_auto,
          marcaCor: treinador.marca_cor || null,
          somenteLeitura: trialVencido(treinador),
          assinaturaSolicitada: !!treinador.assinatura_solicitada_em,
          pix: { chave: treinador.pix_chave || null, tipo: treinador.pix_tipo || null, cidade: treinador.pix_cidade || null },
        },
      });
      return;
    }

    const { data: aluno } = await supabase.from('alunos').select('*').eq('id', auth.alunoId).single();
    const { data: trein } = await supabase.from('treinadores').select('marca, marca_cor').eq('id', aluno.treinador_id).maybeSingle();
    const { data: termo } = await supabase.from('anamneses').select('termo_aceito, termo_versao').eq('aluno_id', auth.alunoId).maybeSingle();
    // Primeiro acesso: quem entrou pelo link do convite passa a "ativo".
    // Assim o painel do treinador deixa de mostrar o aluno como pendente.
    if (aluno.status === 'convite_enviado') {
      const { error: statusError } = await supabase.from('alunos').update({ status: 'ativo' }).eq('id', aluno.id);
      if (!statusError) aluno.status = 'ativo';
    }
    res.status(200).json({
      role: 'aluno',
      temSenha, claimsAtualizadas,
      aluno: {
        id: aluno.id,
        nome: aluno.nome,
        email: aluno.email,
        tipo: aluno.tipo,
        status: aluno.status,
        idade: aluno.idade,
        pesoKg: aluno.peso_kg,
        genero: aluno.genero,
        treinadorId: aluno.treinador_id,
        pushAtivo: !!aluno.push_token,
        metaSemanal: aluno.meta_semanal || 3,
        marca: trein ? trein.marca : null,
        marcaCor: trein ? trein.marca_cor : null,
        termoAceito: !!(termo && termo.termo_aceito && termo.termo_versao >= TERMO_VERSAO),
      },
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
