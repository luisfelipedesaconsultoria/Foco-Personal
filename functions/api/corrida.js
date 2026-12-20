// Motor de prescrição de corrida de rua: plano por prova (5 km a ultramaratona), liberação semana a semana, corridas do aluno e plano vivo.
//   GET  /api/corrida                          — aluno: o plano (a semana liberada, o treino de hoje com ritmo e FC de cada zona) ou { ativo: false }
//   GET  /api/corrida?alunoId=<id>             — personal: o plano inteiro, a carga, os alertas e o reajuste esperando o OK
//   GET  /api/corrida?acao=exportar&data=AAAA-MM-DD[&alunoId=] — o treino do dia em TCX (treino estruturado para importar no relógio)
//   POST /api/corrida { acao, alunoId, ... }   — personal:
//          gerar      { prova, semanas?, dataProva?, dias?, nivel?, kmAtuais?, ... }  prévia, não grava (tudo tem padrão: poucos toques)
//          atribuir   { ...mesmos campos, modo?, ajuste? }                            grava e avisa o aluno (o plano anterior é encerrado)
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
      const linha = await C.planoAtivo(supabase, alunoId);

      if (req.query.acao === 'exportar') {
        if (!linha) throw erro(404, 'Não há plano de corrida ativo.');
        const data = String(req.query.data || hoje).slice(0, 10);
        const sessao = linha.plano.semanas.flatMap((s) => s.sessoes).find((s) => s.data === data);
        if (!sessao) throw erro(404, 'Não há treino de corrida nesse dia.');
        const zonas = await montarZonasDoAluno(supabase, aluno);
        res.status(200).json({ nome: `${sessao.nome}`.slice(0, 40), tcx: treinoEmTcx(sessao, ehAluno && !contexto.regras.cardio.zonasAluno ? [] : zonas.zonas) });
        return;
      }

      if (!linha) {
        res.status(200).json({ ativo: false, sugestaoKm: ehAluno ? null : C.kmRecentes(await C.corridasDoAluno(supabase, alunoId, null), hoje) });
        return;
      }
      const v = await C.visaoDoPlano(supabase, linha, contexto, { papel: ehAluno ? 'aluno' : 'treinador', hoje });
      if (ehAluno) await C.avisarSeAguardando(supabase, linha, aluno, v);
      res.status(200).json(v);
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
      res.status(200).json({ success: true, plano, zonas: zonas.zonas, vam: zonas.vam, vo2: zonas.vo2 });
      return;
    }
    if (acao === 'atribuir') {
      const nova = await C.atribuirPlano(supabase, contexto, corpo, { treinadorId: auth.treinadorId, hoje });
      res.status(200).json({ success: true, ...(await C.visaoDoPlano(supabase, nova, contexto, { papel: 'treinador', hoje })) });
      return;
    }

    const linha = await C.planoAtivo(supabase, alunoId);
    if (!linha) throw erro(404, 'Esse aluno não tem plano de corrida ativo.');
    let atual = linha;
    if (acao === 'liberar') {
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
