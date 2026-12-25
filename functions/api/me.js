const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, trialVencido } = require('../lib/auth-server');
const admin = require('../lib/firebase-admin');
const { contatoDe } = require('../lib/pagina');
const { registrarEvento } = require('../lib/eventos');
const { situacaoAssinatura } = require('../lib/planos');
const { vitrineDoAluno } = require('../lib/vitrine');
const { provisoriaFoiTrocada } = require('../lib/senha-provisoria');
const { efetivas, combinados, situacaoAceite } = require('../lib/regras');
const { idadeAtual, fcMaxDoAluno } = require('../lib/idade');
const { presencaLivre } = require('../lib/tipo-aluno');
const { aulaContratadaNoDia } = require('../lib/aula-contratada');
const { hojeBR } = require('../lib/tempo');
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
    const auth = await verifyRequestAuth(req, supabase, { permitirAguardando: true });

    // A conta já tem senha? O Firebase NÃO diz isso ao consultar um usuário (o `passwordHash` só
    // vem na listagem; na consulta individual chega vazio). Antes o app dependia dele e mandava
    // todo mundo criar senha em todo login. Agora o registro é nosso: a marca `senhaDefinida` nas
    // claims da conta, gravada quando a pessoa entra com e-mail e senha ou cria a senha no app
    // (o app avisa com `?senha=1`). Se a consulta falhar, não trava a pessoa (true).
    let temSenha = true;
    let provisoria = false;
    let claimsAtualizadas = false;
    let fotoAdmin = null;
    try {
      const conta = await admin.auth().getUser(auth.uid);
      const atuais = conta.customClaims || {};
      // Senha provisória (aluno cadastrado pelo personal): enquanto não trocar, conta como "sem senha" e o app leva a
      // pessoa à tela de criar a própria. Entrar com a provisória (?senha=1) NÃO libera: só a troca de verdade.
      provisoria = !!atuais.senhaProvisoria && !provisoriaFoiTrocada(conta);
      temSenha = !provisoria && (!!atuais.senhaDefinida || req.query.senha === '1' || !!conta.passwordHash);
      fotoAdmin = conta.photoURL || null;

      // Papel e vínculo vão dentro do token de login (claims). As regras de
      // segurança da sala de cardio ao vivo leem esses campos: o aluno só
      // escreve na sala do próprio treinador e só o treinador lê a sala.
      // Quem se cadastrou sozinho e espera a aprovação NÃO recebe o papel de aluno (não entra na sala de aula do personal).
      const alvo = auth.aguardando
        ? { papel: 'aguardando', treinadorId: null, alunoId: null }
        : { papel: auth.role, treinadorId: auth.treinadorId || null, alunoId: auth.alunoId || null };
      const papelMudou = atuais.papel !== alvo.papel || (atuais.treinadorId || null) !== alvo.treinadorId || (atuais.alunoId || null) !== alvo.alunoId;
      const marcarSenha = temSenha && (!atuais.senhaDefinida || !!atuais.senhaProvisoria);
      if (papelMudou || marcarSenha) {
        // Mantém as outras claims (o set substitui o conjunto inteiro).
        await admin.auth().setCustomUserClaims(auth.uid, { ...atuais, ...alvo, ...(temSenha ? { senhaDefinida: true, ...(atuais.senhaProvisoria ? { senhaProvisoria: false } : {}) } : {}) });
        if (papelMudou) claimsAtualizadas = true; // o app pede um token novo uma vez
      }
    } catch (err) {
      console.error('Falha ao consultar a conta Firebase', err.code || err.message);
    }

    if (auth.role === 'admin') {
      res.status(200).json({ role: 'admin', temSenha, claimsAtualizadas, admin: { email: auth.email, fotoUrl: fotoAdmin } });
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
          toleranciaAtrasoDias: treinador.tolerancia_atraso_dias || 0,
          regras: efetivas(treinador, null),
          gamificacao: treinador.gamificacao !== false,
          fotoUrl: treinador.foto_url || null,
          logoUrl: treinador.logo_url || null,
          planosPagamento: Array.isArray(treinador.planos_pagamento) ? treinador.planos_pagamento : [],
          vendasAtivas: treinador.vendas_ativas !== false,
          vitrine: treinador.vitrine || null,
          somenteLeitura: trialVencido(treinador),
          assinatura: situacaoAssinatura(treinador), // plano fixo: estado, dias restantes, valor, até quando vale
          pushAtivo: !!treinador.push_token,
          assinaturaSolicitada: !!treinador.assinatura_solicitada_em,
          pix: { chave: treinador.pix_chave || null, tipo: treinador.pix_tipo || null, cidade: treinador.pix_cidade || null },
        },
      });
      return;
    }

    const { data: aluno } = await supabase.from('alunos').select('*').eq('id', auth.alunoId).single();

    // Cadastrou sozinho e espera o personal aprovar: só o necessário para a tela de espera, nada do resto do app.
    if (auth.aguardando) {
      const { data: t } = await supabase.from('treinadores').select('nome, marca, marca_cor, foto_url, logo_url, pagina, vitrine').eq('id', aluno.treinador_id).maybeSingle();
      const zap = t ? contatoDe(t, t.pagina).whatsapp : '';
      res.status(200).json({
        role: 'aluno',
        aguardando: true,
        temSenha, claimsAtualizadas,
        aluno: {
          id: aluno.id,
          nome: aluno.nome,
          email: aluno.email,
          status: 'aguardando',
          marca: t ? t.marca : null,
          marcaCor: t ? t.marca_cor : null,
          treinadorNome: t ? t.nome : null,
          treinadorFotoUrl: t ? t.foto_url || null : null,
          treinadorLogoUrl: t ? t.logo_url || null : null,
          treinadorWhatsapp: zap.length >= 10 ? zap : null,
        },
      });
      return;
    }

    const { data: trein } = await supabase.from('treinadores').select('nome, marca, marca_cor, tolerancia_atraso_dias, gamificacao, foto_url, logo_url, vitrine, regras').eq('id', aluno.treinador_id).maybeSingle();
    const { data: termo } = await supabase.from('anamneses').select('termo_aceito, termo_versao').eq('aluno_id', auth.alunoId).maybeSingle();
    // Primeiro acesso: quem entrou pelo link do convite passa a "ativo".
    // Assim o painel do treinador deixa de mostrar o aluno como pendente.
    if (aluno.status === 'convite_enviado') {
      const { error: statusError } = await supabase.from('alunos').update({ status: 'ativo' }).eq('id', aluno.id);
      if (!statusError) {
        aluno.status = 'ativo';
        await registrarEvento(supabase, 'primeiro_acesso_aluno', { treinadorId: aluno.treinador_id, alunoId: aluno.id, unico: true });
      }
    }
    const regras = efetivas(trein, aluno);
    // Consultoria e avulso só têm "Cheguei" e presença no dia de uma aula avulsa contratada.
    let aulaHoje = false;
    if (!presencaLivre(aluno.tipo)) {
      try {
        aulaHoje = (await aulaContratadaNoDia(supabase, { treinadorId: aluno.treinador_id, alunoId: aluno.id, dia: hojeBR() })).contratada;
      } catch (err) {
        console.warn('Aula contratada de hoje indisponível:', err.message);
      }
    }
    res.status(200).json({
      role: 'aluno',
      temSenha, claimsAtualizadas,
      senhaProvisoria: provisoria, // entrou com a senha provisória: o app leva a pessoa a criar a própria
      aluno: {
        id: aluno.id,
        nome: aluno.nome,
        email: aluno.email,
        tipo: aluno.tipo,
        aulaHoje,
        status: aluno.status,
        idade: idadeAtual(aluno), // da data de nascimento, quando o personal cadastrou
        pesoKg: aluno.peso_kg,
        metaPesoKg: aluno.meta_peso_kg == null ? null : Number(aluno.meta_peso_kg),
        genero: aluno.genero,
        treinadorId: aluno.treinador_id,
        pushAtivo: !!aluno.push_token,
        consentimentoFotos: !!aluno.consentimento_fotos_em,
        ...fcMaxDoAluno(aluno), // fcMax (medida), fcMaxAuto (pela idade) e fcMaxEfetiva
        avaliacaoModeloId: aluno.avaliacao_modelo_id || null,
        metaSemanal: aluno.meta_semanal || 3,
        fotoUrl: aluno.foto_url || null,
        marca: trein ? trein.marca : null,
        marcaCor: trein ? trein.marca_cor : null,
        treinadorNome: trein ? trein.nome : null,
        treinadorFotoUrl: trein ? trein.foto_url || null : null,
        treinadorLogoUrl: trein ? trein.logo_url || null : null,
        vitrine: vitrineDoAluno(trein ? trein.vitrine : null),
        toleranciaAtrasoDias: regras.bloqueio.toleranciaDias,
        gamificacao: regras.gamificacao,
        regras: { bloqueio: regras.bloqueio, falta: regras.falta, treino: regras.treino, cardio: regras.cardio, movimento: regras.movimento },
        combinados: combinados(regras, aluno.tipo),
        aceiteCombinados: (({ hash, ...resto }) => resto)(situacaoAceite(regras, aluno)),
        termoAceito: !!(termo && termo.termo_aceito && termo.termo_versao >= TERMO_VERSAO),
      },
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
