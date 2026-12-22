// Motor de prescrição de corrida de rua: plano por prova (5 km a ultramaratona), liberação semana a semana, corridas do aluno e plano vivo.
//   GET  /api/corrida                          — aluno: o plano (a semana liberada, o treino de hoje com ritmo e FC de cada zona) ou { ativo: false }
//   GET  /api/corrida?alunoId=<id>             — personal: o plano inteiro, a carga, os alertas e o reajuste esperando o OK
//   GET  /api/corrida?acao=sugestao&alunoId=<id> — personal: o plano sugerido pela anamnese de corrida, com o motivo de cada escolha
//   GET  /api/corrida?alunoId=<id>&rascunho=1  — personal: o rascunho (ainda não publicado)
//   GET  /api/corrida?acao=desempenho[&alunoId=] — o que o aluno correu de verdade: km por semana, ritmo e FC, plano cumprido e melhores marcas (Evolução)
//   GET  /api/corrida?acao=exportar&data=AAAA-MM-DD[&alunoId=] — o treino do dia em TCX (treino estruturado para importar no relógio)
//   POST /api/corrida { acao, alunoId, ... }   — personal:
//          gerar      { prova, semanas?, dataProva?, dias?, nivel?, kmAtuais?, ... }  prévia, não grava (tudo tem padrão: poucos toques)
//          atribuir   { ...mesmos campos, modo?, ajuste?, rascunho? }                 grava e avisa o aluno (o plano anterior é encerrado); com rascunho:true só guarda, o aluno não vê
//          publicar                                                                   publica o rascunho: o aluno é avisado e o plano anterior é encerrado
//          descartar                                                                  apaga o rascunho
//          editar_semana { semana, explicacao?, nome?, nota?, rascunho? }             o texto (em primeira pessoa) e a nota da semana
//          editar_sessao { semana, id, trocarPara? | distanciaKm? | dia? | blocos? | nota?, rascunho? }  muda um treino (estímulo, km, dia, blocos e zonas)
//          liberar    { semana }                                                      abre a semana (modos "personal" e "travas")
//          configurar { modo?, ajuste? }                                              quem libera as semanas / como entram os reajustes
//          proposta   { decisao: 'aprovar' | 'dispensar' }                            responde ao reajuste do plano vivo
//          encerrar                                                                   encerra o plano
//   POST /api/corrida { acao: 'registrar', ... } — aluno: uma corrida digitada (distanciaKm, duracaoMin, esforco 1-10, fcMedia, dor, comentario)
//   POST /api/corrida { acao: 'importar', arquivo: <base64>, nome, esforco?, dor?, comentario? } — aluno: arquivo FIT, GPX ou TCX do relógio
// O cálculo está em lib/corrida-plano.js (volume e periodização), lib/corrida-carga.js (plano vivo), lib/liberacao.js (semanas)
// e lib/corrida-arquivos.js (arquivos do relógio). Este arquivo só confere quem é quem e chama.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const C = require('../lib/corrida');
const { semanaLiberavel, MODOS } = require('../lib/liberacao');
const { lerAtividade, treinoEmTcx, LIMITE_BYTES } = require('../lib/corrida-arquivos');
const { montarZonasDoAluno } = require('../lib/zonas-do-aluno');
const { hojeBR } = require('../lib/tempo');
const { sugerirPlano } = require('../lib/corrida-sugestao');
const { editarSemana, editarSessao } = require('../lib/corrida-edicao');
const { montarDesempenho } = require('../lib/corrida-desempenho');

const erro = (status, msg) => Object.assign(new Error(msg), { status });

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');
    const ehAluno = auth.role === 'aluno';
    const corpo = req.body || {};
    const alunoId = ehAluno ? auth.alunoId : req.method === 'GET' ? req.query.alunoId : corpo.alunoId;
    if (!alunoId) throw erro(400, 'alunoId é obrigatório');
    if (!ehAluno) await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
    const contexto = await C.lerAluno(supabase, alunoId);
    const { aluno } = contexto;
    const hoje = hojeBR();

    if (req.method === 'GET') {
      if (!ehAluno && req.query.acao === 'sugestao') {
        const { data: diag, error: e } = await supabase.from('diagnosticos_aluno').select('respostas').eq('aluno_id', alunoId).maybeSingle();
        if (e) throw e;
        const km = C.kmRecentes(await C.corridasDoAluno(supabase, alunoId, null), hoje);
        res.status(200).json({ success: true, ...sugerirPlano({ diagnostico: diag, aluno: { nivel: aluno.nivel, idade: aluno.idade }, kmRecentes: km, hoje }) });
        return;
      }
      if (!ehAluno && req.query.rascunho) {
        const rasc = await C.planoRascunho(supabase, alunoId);
        res.status(200).json(rasc ? await C.visaoDoPlano(supabase, rasc, contexto, { papel: 'treinador', hoje }) : { ativo: false });
        return;
      }
      const linha = await C.planoAtivo(supabase, alunoId);

      if (req.query.acao === 'desempenho') {
        res.status(200).json(montarDesempenho({ registros: await C.corridasDoAluno(supabase, alunoId, null), plano: linha ? linha.plano : null, hoje }));
        return;
      }

      if (req.query.acao === 'exportar') {
        if (!linha) throw erro(404, 'Não há plano de corrida ativo.');
        const data = String(req.query.data || hoje).slice(0, 10);
        const sessao = linha.plano.semanas.flatMap((s) => s.sessoes).find((s) => s.data === data);
        if (!sessao) throw erro(404, 'Não há treino de corrida nesse dia.');
        const zonas = await montarZonasDoAluno(supabase, aluno);
        res.status(200).json({ nome: `${sessao.nome}`.slice(0, 40), tcx: treinoEmTcx(sessao, ehAluno && !contexto.regras.cardio.zonasAluno ? [] : zonas.zonas) });
        return;
      }

      const rascunho = ehAluno ? null : await C.planoRascunho(supabase, alunoId);
      const resumoRasc = rascunho ? { id: rascunho.id, prova: rascunho.plano.prova, provaNome: rascunho.plano.provaNome, semanasTotal: rascunho.plano.semanas.length, criadoEm: rascunho.criado_em } : null;
      if (!linha) {
        res.status(200).json({ ativo: false, rascunho: resumoRasc, sugestaoKm: ehAluno ? null : C.kmRecentes(await C.corridasDoAluno(supabase, alunoId, null), hoje) });
        return;
      }
      const v = await C.visaoDoPlano(supabase, linha, contexto, { papel: ehAluno ? 'aluno' : 'treinador', hoje });
      if (ehAluno) await C.avisarSeAguardando(supabase, linha, aluno, v);
      res.status(200).json(ehAluno ? v : { ...v, rascunho: resumoRasc });
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Método não permitido' });
      return;
    }
    const acao = String(corpo.acao || '');

    if (ehAluno) {
      if (acao !== 'registrar' && acao !== 'importar') throw erro(403, 'Ação não permitida.');
      let dados = corpo;
      let origem = 'manual';
      let externoId = null;
      if (acao === 'importar') {
        const bruto = typeof corpo.arquivo === 'string' ? Buffer.from(corpo.arquivo.replace(/^data:[^,]*,/, ''), 'base64') : null;
        if (!bruto || !bruto.length) throw erro(400, 'Escolha o arquivo da corrida (FIT, GPX ou TCX).');
        if (bruto.length > LIMITE_BYTES) throw erro(413, 'Arquivo grande demais (até 6 MB).');
        const a = lerAtividade(bruto, { nome: String(corpo.nome || '').slice(0, 120) });
        if (a.erro) throw erro(400, a.erro);
        dados = { data: a.data, distanciaM: a.distanciaM, duracaoSeg: a.duracaoSeg, fcMedia: a.fcMedia, fcMax: a.fcMax, desnivelM: a.desnivelM, voltas: a.voltas, esforco: corpo.esforco, dor: corpo.dor, comentario: corpo.comentario };
        origem = a.formato;
        externoId = a.externoId;
      }
      const criada = await C.registrarCorrida(supabase, contexto, dados, { origem, externoId, hoje });
      res.status(200).json({ success: true, corrida: C.resumoCorrida(criada) });
      return;
    }

    requireRole(auth, 'treinador');
    if (acao === 'gerar') {
      const { plano, zonas } = await C.montarPlano(supabase, contexto, corpo, { hoje });
      // Os treinos da prévia já levam o ritmo e a FC das zonas do aluno (o personal vê os blocos coloridos antes de atribuir).
      plano.semanas = plano.semanas.map((s) => ({ ...s, sessoes: s.sessoes.map((x) => C.comAlvos(x, zonas.zonas)) }));
      res.status(200).json({ success: true, plano, zonas: zonas.zonas, vam: zonas.vam, vo2: zonas.vo2 });
      return;
    }
    if (acao === 'atribuir') {
      const nova = await C.atribuirPlano(supabase, contexto, corpo, { treinadorId: auth.treinadorId, hoje });
      res.status(200).json({ success: true, ...(await C.visaoDoPlano(supabase, nova, contexto, { papel: 'treinador', hoje })) });
      return;
    }

    if (acao === 'publicar' || acao === 'descartar') {
      const rasc = await C.planoRascunho(supabase, alunoId);
      if (!rasc) throw erro(404, 'Esse aluno não tem rascunho de plano de corrida.');
      if (acao === 'descartar') {
        await supabase.from('planos_corrida').update({ status: 'encerrado', atualizado_em: new Date().toISOString() }).eq('id', rasc.id);
        res.status(200).json({ success: true, rascunho: null });
        return;
      }
      const publicado = await C.publicarRascunho(supabase, rasc, contexto, { treinadorId: auth.treinadorId, hoje });
      res.status(200).json({ success: true, ...(await C.visaoDoPlano(supabase, publicado, contexto, { papel: 'treinador', hoje })) });
      return;
    }
    const emRascunho = (acao === 'editar_semana' || acao === 'editar_sessao') && corpo.rascunho === true;
    const linha = emRascunho ? await C.planoRascunho(supabase, alunoId) : await C.planoAtivo(supabase, alunoId);
    if (!linha) throw erro(404, emRascunho ? 'Esse aluno não tem rascunho de plano de corrida.' : 'Esse aluno não tem plano de corrida ativo.');
    let atual = linha;
    if (acao === 'editar_semana') atual = await C.gravarPlano(supabase, linha, editarSemana(linha.plano, corpo));
    else if (acao === 'editar_sessao') atual = await C.gravarPlano(supabase, linha, editarSessao(linha.plano, corpo));
    else if (acao === 'liberar') {
      const n = Number(corpo.semana);
      if (!semanaLiberavel(n, linha.plano.semanas.length)) throw erro(400, 'Semana inválida.');
      atual = await C.gravarPlano(supabase, linha, { ...linha.plano, liberadas: [...new Set([...(linha.plano.liberadas || []), n])].sort((a, b) => a - b) });
    } else if (acao === 'configurar') {
      const extra = {};
      if (corpo.modo !== undefined) {
        if (!MODOS.includes(corpo.modo)) throw erro(400, 'Escolha quem libera as semanas: sistema, personal ou travas.');
        extra.modo_liberacao = corpo.modo;
      }
      if (corpo.ajuste !== undefined) {
        if (!['automatico', 'aprovar'].includes(corpo.ajuste)) throw erro(400, 'O ajuste é automático ou com a sua aprovação.');
        extra.ajuste = corpo.ajuste;
      }
      if (!Object.keys(extra).length) throw erro(400, 'Nada para mudar.');
      atual = await C.gravarPlano(supabase, linha, linha.plano, extra);
    } else if (acao === 'proposta') {
      if (corpo.decisao !== 'aprovar' && corpo.decisao !== 'dispensar') throw erro(400, 'Escolha aprovar ou dispensar.');
      atual = await C.decidirProposta(supabase, linha, corpo.decisao, { hoje });
    } else if (acao === 'encerrar') {
      await supabase.from('planos_corrida').update({ status: 'encerrado', atualizado_em: new Date().toISOString() }).eq('id', linha.id);
      res.status(200).json({ success: true, ativo: false });
      return;
    } else {
      throw erro(400, 'Ação desconhecida.');
    }
    res.status(200).json({ success: true, ...(await C.visaoDoPlano(supabase, atual, contexto, { papel: 'treinador', hoje })) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Erro interno' });
    if (!err.status) console.error(err);
  }
};
