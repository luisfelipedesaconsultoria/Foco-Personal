// Sessões de treino da musculação.
// GET  /api/treino-sessoes            estatísticas do aluno (o treinador passa ?alunoId=<id> de um aluno dele):
//                                     resumo, 12 semanas, últimas sessões, exercícios mais pesados/parciais e alertas de dor.
//                                     Cada sessão traz `revisadaEm` (quando o personal abriu ou marcou como revisada; o aluno só recebe se revisao.aluno estiver ligada).
// GET  /api/treino-sessoes?id=<id>    detalhe de uma sessão: cada exercício com o feedback e as séries feitas.
// GET  /api/treino-sessoes?aberta=1   a sessão em andamento do aluno (ou null).
// GET  /api/treino-sessoes?testes=1   histórico dos testes do aluno, por teste: { testes: [{ nome, pontos: [{ data, series, execucao, comentario }] }], sessoes }.
// GET  /api/treino-sessoes?referencias=1&itens=[{nome,valor}]   onde cada resultado cai na tabela oficial de referência (por idade e sexo do aluno);
//                                     teste sem tabela oficial volta como { referencia: false }. O aluno só recebe se o personal deixou ligada a regra testes.classificacao.
// GET  /api/treino-sessoes?acao=video-teste&sessaoId=<id>&nome=<teste>   (personal) link temporário do vídeo da execução daquele teste.
// POST /api/treino-sessoes?acao=iniciar     (aluno) abre a sessão do treino de hoje; se já houver uma aberta, devolve ela. Com { checkin } (chegada no
//                                     atendimento), o check-in também entra no check-in diário do aluno (api/checkin-diario.js).
// POST /api/treino-sessoes?acao=testes      (atendimento) registra testes: { exercicios: [{ nome, unidade, series: [{ carga, reps, valor }], execucao 1-5,
//                                     dificuldade 1-5, comentario, incompletas: [{ carga, reps, valor }] }], observacao, previstos }. Cada exercício precisa estar na
//                                     biblioteca. Vira uma sessão já encerrada, no mesmo banco das cargas, e o aluno é avisado. Dá para encerrar antes de
//                                     todos os testes (`previstos` = quantos foram escolhidos): a sessão fica "parcial", o teste sem resultado completo
//                                     guarda o que foi anotado (nota, observação, tentativa pela metade) e o que não foi feito não entra.
// POST /api/treino-sessoes?acao=descartar   (aluno) apaga a sessão aberta (ou, com { id }, o último treino registrado, até 24 h depois)
//                                     junto com as séries e feedbacks dela, e zera o progresso do dia. Para quem finalizou sem querer.
// POST /api/treino-sessoes?acao=finalizar   (aluno) fecha a sessão: { esforco (1 a 10), comentario }. Os totais saem das
//                                     séries gravadas. Treino pela metade vale: a sessão fica "parcial".

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, comoAluno, requireRole } = require('../lib/auth-server');
const { exigirAcesso } = require('../lib/bloqueio');
const { abrirSessao, registrarTestes, sanitizarTestes, foraDaBiblioteca, historicoTestes, videoDoTeste, sessaoAberta, fecharSessao, estatisticas, detalheSessao, formatarSessao } = require('../lib/sessoes');
const { pushTreinador, avisarTreinador, notificarAluno } = require('../lib/notificar');
const { conferirVideo, linkParaAssistir } = require('../lib/video-teste');
const { referenciasDoAluno } = require('../lib/referencias-testes');
const { salvarCheckinDiario } = require('../lib/checkin-diario');
const { revisoesDe, regrasDeRevisao } = require('../lib/revisoes');

const bucketDeVideos = () => require('../lib/firebase-admin').storage().bucket(process.env.STORAGE_BUCKET || undefined);

async function treinoAtual(supabase, alunoId) {
  const { data, error } = await supabase.from('treinos_atribuidos').select('*').eq('aluno_id', alunoId).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    let auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');
    // Atendimento presencial: com o cabeçalho X-Aluno-Id o treinador vê e registra como o aluno dele.
    auth = await comoAluno(supabase, auth, req);

    if (req.method === 'GET') {
      let alunoId = auth.alunoId;
      if (auth.role === 'treinador') {
        alunoId = req.query.alunoId;
        if (!alunoId) {
          res.status(400).json({ error: 'alunoId é obrigatório' });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      }

      // Vídeo da execução de um teste: só o personal (ou o atendimento dele) assiste.
      if (req.query.acao === 'video-teste') {
        if (auth.role !== 'treinador' && auth.registradoPor !== 'treinador') {
          res.status(403).json({ error: 'Só o personal assiste ao vídeo da execução dos testes.' });
          return;
        }
        const caminho = await videoDoTeste(supabase, alunoId, req.query.sessaoId, req.query.nome);
        if (!caminho) {
          res.status(404).json({ error: 'Vídeo não encontrado' });
          return;
        }
        res.status(200).json({ url: await linkParaAssistir(bucketDeVideos(), caminho) });
        return;
      }
      if (req.query.referencias) {
        let itens = [];
        try {
          itens = JSON.parse(String(req.query.itens || '[]'));
        } catch {
          res.status(400).json({ error: 'Itens inválidos.' });
          return;
        }
        res.status(200).json(await referenciasDoAluno(supabase, { alunoId, treinadorId: auth.treinadorId, comoPersonal: auth.role === 'treinador' || auth.registradoPor === 'treinador', itens }));
        return;
      }
      if (req.query.testes) {
        res.status(200).json(await historicoTestes(supabase, alunoId, { comVideo: auth.role === 'treinador' || auth.registradoPor === 'treinador' }));
        return;
      }
      if (req.query.aberta) {
        const s = await sessaoAberta(supabase, alunoId);
        res.status(200).json({ sessao: s ? formatarSessao(s) : null });
        return;
      }
      if (req.query.id) {
        const { data: s, error } = await supabase.from('treino_sessoes').select('*').eq('id', req.query.id).eq('aluno_id', alunoId).maybeSingle();
        if (error) throw error;
        if (!s) {
          res.status(404).json({ error: 'Sessão não encontrada' });
          return;
        }
        res.status(200).json(await detalheSessao(supabase, s));
        return;
      }
      const stats = await estatisticas(supabase, alunoId);
      // "Visto pelo seu personal": o personal sempre vê o selo; o aluno só vê se o personal deixou ligado (regra revisao.aluno).
      let mostrar = auth.role === 'treinador';
      if (!mostrar) {
        const [{ data: trein }, { data: alu }] = await Promise.all([supabase.from('treinadores').select('regras').eq('id', auth.treinadorId).maybeSingle(), supabase.from('alunos').select('regras').eq('id', alunoId).maybeSingle()]);
        const r = regrasDeRevisao(trein, alu);
        mostrar = r.ativa && r.aluno;
      }
      if (mostrar && Array.isArray(stats.sessoes) && stats.sessoes.length) {
        const vistas = await revisoesDe(supabase, 'treino', stats.sessoes.map((s) => s.id));
        stats.sessoes = stats.sessoes.map((s) => (vistas[s.id] ? { ...s, revisadaEm: vistas[s.id] } : s));
      }
      res.status(200).json(stats);
      return;
    }

    // POST: o aluno treina; no atendimento presencial o treinador registra em nome do aluno dele (X-Aluno-Id).
    auth = await comoAluno(supabase, auth, req);
    requireRole(auth, 'aluno');
    await exigirAcesso(supabase, auth); // mensalidade vencida (e bloqueio ligado para este aluno): não inicia nem registra treino
    const acao = req.query.acao;
    const body = req.body || {};

    if (acao === 'iniciar') {
      const treino = await treinoAtual(supabase, auth.alunoId);
      if (!treino) {
        res.status(404).json({ error: 'Nenhum treino atribuído' });
        return;
      }
      const { sessao, nova } = await abrirSessao(supabase, auth.alunoId, treino, { registradaPor: auth.registradoPor, checkin: body.checkin });
      // O check-in de chegada também vira o check-in diário do aluno (aparece no Início dele e na ficha do personal). Se falhar, o treino abre do mesmo jeito.
      if (body.checkin) await salvarCheckinDiario(supabase, auth.alunoId, body.checkin, { origem: auth.registradoPor === 'treinador' ? 'treinador' : 'aluno' }).catch((e) => console.error('checkin-diario:', e.message));
      res.status(200).json({ sessao: formatarSessao(sessao), nova });
      return;
    }

    if (acao === 'testes') {
      // Só o personal lança testes, em nome do aluno que está atendendo (X-Aluno-Id).
      if (auth.registradoPor !== 'treinador') {
        res.status(403).json({ error: 'Os testes de carga são registrados pelo personal, no atendimento.' });
        return;
      }
      const nomes = sanitizarTestes(body.exercicios).map((e) => e.nome);
      const faltando = await foraDaBiblioteca(supabase, auth.treinadorId, nomes);
      if (faltando.length) {
        res.status(400).json({ error: `Antes de testar, crie na biblioteca de exercícios: ${faltando.slice(0, 3).join(', ')}${faltando.length > 3 ? '…' : ''}.`, foraDaBiblioteca: faltando });
        return;
      }
      // Vídeo da execução: confere cada arquivo (da pasta do personal, é vídeo, tamanho ok) antes de ligar ao teste.
      for (const e of sanitizarTestes(body.exercicios)) if (e.video) await conferirVideo(bucketDeVideos(), e.video, auth.uid);
      const sessao = await registrarTestes(supabase, auth.alunoId, { exercicios: body.exercicios, observacao: body.observacao, registradaPor: 'treinador', previstos: body.previstos });
      // O aluno fica sabendo: o aviso leva direto aos testes dele em Evolução (push só se o personal deixou esse aviso ligado).
      // Só avisa quando algum teste tem resultado (os que ficaram só com anotação não entram na evolução dele).
      const qtd = sessao.exercicios_feitos;
      if (qtd > 0) await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: auth.alunoId, titulo: 'Seus testes foram registrados', corpo: `${qtd} ${qtd === 1 ? 'teste de hoje já está' : 'testes de hoje já estão'} na sua evolução. Toque para ver o que mudou.`, tipo: 'progresso', caminho: '/aluno/avaliacao?aba=testes', regra: 'avaliacao_evento' }).catch(() => {});
      res.status(200).json({ sessao: formatarSessao(sessao) });
      return;
    }

    if (acao === 'finalizar') {
      const aberta = await sessaoAberta(supabase, auth.alunoId);
      if (!aberta) {
        res.status(200).json({ sessao: null });
        return;
      }
      const treino = await treinoAtual(supabase, auth.alunoId);
      const fechada = await fecharSessao(supabase, aberta, { treinoHoje: treino && treino.treino_hoje, esforco: body.esforco, comentario: body.comentario });
      if (!fechada) {
        res.status(200).json({ sessao: null });
        return;
      }
      const detalhe = await detalheSessao(supabase, fechada);

      // Dor relatada: o treinador fica sabendo (caixa de entrada + push).
      const comDor = detalhe.exercicios.filter((e) => e.dor);
      if (comDor.length) {
        const { data: quem } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
        const nome = (quem && quem.nome) || 'Aluno';
        const lista = comDor.map((e) => `${e.nome}${e.dorLocal ? ` (${e.dorLocal})` : ''}`).join(', ').slice(0, 200);
        await supabase.from('notificacoes').insert({ treinador_id: auth.treinadorId, aluno_id: auth.alunoId, titulo: 'Aluno relatou dor no treino', corpo: `${nome} sentiu dor em: ${lista}.`, tipo: 'dor_relatada' });
        // Quando o próprio treinador está lançando o treino, não há por que avisá-lo por push.
        if (auth.registradoPor !== 'treinador') await pushTreinador(supabase, auth.treinadorId, { titulo: 'Aluno relatou dor no treino', corpo: `${nome}: ${lista}.`, caminho: `/treinador/alunos/${auth.alunoId}`, regra: 't_dor' });
      }
      // Aviso de "aluno treinou" (desligado por padrão): só quando o próprio aluno treinou, não no atendimento do personal.
      if (auth.registradoPor !== 'treinador') {
        const { data: quem } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
        await avisarTreinador(supabase, auth.treinadorId, { regra: 't_treinou', alunoId: auth.alunoId, titulo: 'Aluno treinou', corpo: `${(quem && quem.nome) || 'Aluno'} terminou ${fechada.titulo || 'o treino'}: ${fechada.series_feitas} séries.`, tipo: 'aluno_treinou', caminho: `/treinador/alunos/${auth.alunoId}` }).catch(() => {});
      }
      res.status(200).json(detalhe);
      return;
    }

    if (acao === 'descartar') {
      let alvo = null;
      if (body.id) {
        const { data: ultima, error } = await supabase.from('treino_sessoes').select('*').eq('aluno_id', auth.alunoId).order('iniciada_em', { ascending: false }).limit(1).maybeSingle();
        if (error) throw error;
        if (!ultima || ultima.id !== body.id) {
          res.status(404).json({ error: 'Só dá para desfazer o último treino registrado.' });
          return;
        }
        if (Date.now() - new Date(ultima.iniciada_em).getTime() > 24 * 3600 * 1000) {
          res.status(400).json({ error: 'Esse treino é antigo demais para desfazer.' });
          return;
        }
        alvo = ultima;
      } else {
        alvo = await sessaoAberta(supabase, auth.alunoId);
      }
      if (!alvo) {
        res.status(200).json({ success: true, descartada: false });
        return;
      }
      // As séries ficam com sessao_id nulo se só a sessão for apagada: por isso saem junto, explicitamente.
      const r1 = await supabase.from('treino_registros').delete().eq('sessao_id', alvo.id).eq('aluno_id', auth.alunoId);
      if (r1.error) throw r1.error;
      // O bracelete medido nesse treino também sai: quem descarta o treino não quer nada dele registrado.
      const rc = await supabase.from('foco_hr_sessions').delete().eq('treino_sessao_id', alvo.id).eq('aluno_id', auth.alunoId);
      if (rc.error) throw rc.error;
      const r2 = await supabase.from('treino_feedbacks').delete().eq('sessao_id', alvo.id);
      if (r2.error) throw r2.error;
      const r3 = await supabase.from('treino_sessoes').delete().eq('id', alvo.id).eq('aluno_id', auth.alunoId);
      if (r3.error) throw r3.error;
      // O dia volta a ficar como novo (nenhum exercício feito).
      const treino = await treinoAtual(supabase, auth.alunoId);
      if (treino && treino.treino_hoje) {
        const hoje = treino.treino_hoje;
        hoje.exercicios = (hoje.exercicios || []).map((e, i) => ({ ...e, concluido: false, parcial: false, atual: i === 0, series: (e.series || []).map((s) => ({ ...s, feita: false })) }));
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: hoje, updated_at: new Date().toISOString() }).eq('id', treino.id);
        if (error) throw error;
      }
      res.status(200).json({ success: true, descartada: true });
      return;
    }

    res.status(400).json({ error: 'Ação inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
