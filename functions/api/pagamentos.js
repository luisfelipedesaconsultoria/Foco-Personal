// GET  /api/pagamentos — aluno vê os próprios; treinador vê pendências e os
//      últimos pagos de todos os alunos dele.
// POST /api/pagamentos — treinador registra uma cobrança para um aluno seu
//      ({ alunoId, referencia, data, valor, status? }); valor obrigatório, em centavos. Cobrança "pendente" bloqueia
//      os recursos do aluno até ser paga. Responde com o id da cobrança criada.
// POST /api/pagamentos?acao=cancelar — treinador desfaz uma cobrança que acabou de criar ({ id }): só a manual, ainda pendente,
//      sem aviso do aluno e nos primeiros minutos (lib/cobranca.js: podeDesfazer). Depois disso o caminho é Reabrir.
// POST /api/pagamentos?acao=marcar — treinador dá baixa ou reabre uma cobrança
//      ({ id, status: 'pago' | 'pendente' }).
// GET  /api/pagamentos?acao=exportar&de=AAAA-MM-DD&ate=AAAA-MM-DD — treinador: todas as cobranças do período
//      (vencimento), para planilha do contador. GET ?acao=recibo&id=<id> — recibo de uma cobrança paga
//      (treinador: de aluno dele; aluno: a dele).
// POST /api/pagamentos?acao=prorrogar — treinador dá mais prazo a uma cobrança pendente ({ id, dias }): empurra o vencimento
//      (e o dia em que o app pausaria o treino do aluno) e avisa o aluno.
// POST /api/pagamentos?acao=avisar — aluno avisa o treinador que já pagou uma
//      cobrança pendente ({ id }). O treinador confirma a baixa. O primeiro aviso libera o treino por até 48h (lib/bloqueio.js)
//      enquanto o personal confere; avisar de novo não renova. Responde { success, liberado, liberadoAte }.
// POST /api/pagamentos?acao=recusar — treinador não encontrou o pagamento que o aluno avisou ({ id }): o treino volta a pausar na
//      hora, o aviso não libera mais aquela cobrança e o aluno é avisado. Se o dinheiro chegar depois, é só dar baixa.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { pushTreinador, notificarAluno } = require('../lib/notificar');
const { registrarEvento } = require('../lib/eventos');
const { situacaoBloqueio, PROVISORIO_HORAS } = require('../lib/bloqueio');
const { hojeBR, limitesDoMes } = require('../lib/tempo');
const { somarDias } = require('../lib/agenda');
const { ultimasCobrancas, situacaoDaCobranca, sugerirCobrancas, podeDesfazer, PRORROGAR_MAX_DIAS } = require('../lib/cobranca');
const { efetivas } = require('../lib/regras');
const { lerPaginas } = require('../lib/atividade');

const DATA_RE = /^\d{4}-\d{2}-\d{2}$/;

function dataValida(s) {
  if (!DATA_RE.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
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
    const auth = await verifyRequestAuth(req, supabase);

    if (req.method === 'POST') {
      // O aluno avisa que já pagou (o treinador confirma a baixa).
      if (req.query.acao === 'avisar') {
        requireRole(auth, 'aluno');
        const { id } = req.body || {};
        if (!id) {
          res.status(400).json({ error: 'id é obrigatório' });
          return;
        }
        const { data: cobranca, error: cobrancaError } = await supabase
          .from('pagamentos')
          .select('*')
          .eq('id', id)
          .eq('aluno_id', auth.alunoId)
          .eq('status', 'pendente')
          .maybeSingle();
        if (cobrancaError) throw cobrancaError;
        if (!cobranca) {
          res.status(404).json({ error: 'Cobrança não encontrada ou já paga.' });
          return;
        }
        if (cobranca.aviso_recusado_em) {
          res.status(409).json({ error: 'Seu personal não encontrou esse pagamento. Fale com ele para conferir.' });
          return;
        }
        const agora = Date.now();
        // Avisar de novo não renova o prazo do desbloqueio provisório: vale o primeiro aviso.
        const respostaDoAviso = async () => {
          const s = await situacaoBloqueio(supabase, auth.alunoId, hojeBR(), agora);
          const liberado = s.aguardando > 0 && !s.bloqueado;
          const inicio = Date.parse(cobranca.aviso_pagamento_em || new Date(agora).toISOString());
          res.status(200).json({ success: true, liberado, liberadoAte: liberado ? new Date(inicio + PROVISORIO_HORAS * 3600 * 1000).toISOString() : null });
        };
        if (cobranca.aviso_pagamento_em) {
          await respostaDoAviso();
          return;
        }
        const { error: avisoError } = await supabase.from('pagamentos').update({ aviso_pagamento_em: new Date(agora).toISOString() }).eq('id', cobranca.id);
        if (avisoError) throw avisoError;
        cobranca.aviso_pagamento_em = new Date(agora).toISOString();
        const { data: aluno } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
        // Aparece para o treinador (tipo "recebido" não entra no feed do aluno).
        await supabase.from('notificacoes').insert({
          treinador_id: auth.treinadorId,
          aluno_id: auth.alunoId,
          titulo: 'Aluno avisou que pagou',
          corpo: `${aluno?.nome || 'Aluno'} informou o pagamento de ${cobranca.referencia}. Confira no Pix e dê baixa em Financeiro.`,
          tipo: 'pagamento_recebido',
        });
        await pushTreinador(supabase, auth.treinadorId, { titulo: 'Aluno avisou que pagou', corpo: `${aluno?.nome || 'Aluno'} informou o pagamento de ${cobranca.referencia}.`, caminho: '/treinador/financeiro', regra: 't_pagamento_informado' });
        await respostaDoAviso();
        return;
      }

      requireRole(auth, 'treinador');
      const body = req.body || {};

      if (req.query.acao === 'marcar') {
        if (!body.id || !['pago', 'pendente'].includes(body.status)) {
          res.status(400).json({ error: "id e status ('pago' ou 'pendente') são obrigatórios" });
          return;
        }
        // Só altera cobrança de aluno do próprio treinador (o filtro vai pelo vínculo com o aluno,
        // sem montar uma lista de ids na URL).
        const { data: alvo, error: alvoError } = await supabase
          .from('pagamentos')
          .select('id, aluno_id, referencia, alunos!inner(treinador_id)')
          .eq('id', String(body.id))
          .eq('alunos.treinador_id', auth.treinadorId)
          .maybeSingle();
        if (alvoError) throw alvoError;
        if (!alvo) {
          res.status(404).json({ error: 'Cobrança não encontrada' });
          return;
        }
        const { error } = await supabase.from('pagamentos').update({ status: body.status, pago_em: body.status === 'pago' ? new Date().toISOString() : null }).eq('id', alvo.id);
        if (error) throw error;
        if (body.status === 'pago') {
          await registrarEvento(supabase, 'cobranca_paga', { treinadorId: auth.treinadorId });
          // O aluno recebe a confirmação e o toque abre os pagamentos (com o recibo).
          await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: alvo.aluno_id, titulo: 'Pagamento confirmado', corpo: `Recebemos ${alvo.referencia || 'sua mensalidade'}. Obrigado!`, tipo: 'cobranca', caminho: '/aluno/pagamentos', regra: 'pagamento_confirmado' }).catch(() => {});
        }
        res.status(200).json({ success: true });
        return;
      }

      if (req.query.acao === 'recusar') {
        if (!body.id) {
          res.status(400).json({ error: 'id é obrigatório' });
          return;
        }
        const { data: alvo, error: alvoError } = await supabase
          .from('pagamentos')
          .select('*, alunos!inner(treinador_id)')
          .eq('id', String(body.id))
          .eq('alunos.treinador_id', auth.treinadorId)
          .maybeSingle();
        if (alvoError) throw alvoError;
        if (!alvo || alvo.status !== 'pendente' || !alvo.aviso_pagamento_em) {
          res.status(404).json({ error: 'Não há aviso de pagamento pendente nesta cobrança.' });
          return;
        }
        if (!alvo.aviso_recusado_em) {
          const { error } = await supabase.from('pagamentos').update({ aviso_recusado_em: new Date().toISOString() }).eq('id', alvo.id);
          if (error) throw error;
          await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: alvo.aluno_id, titulo: 'Pagamento não localizado', corpo: `Seu personal não encontrou o pagamento de ${alvo.referencia || 'sua mensalidade'}. Fale com ele para conferir.`, tipo: 'cobranca', caminho: '/aluno/pagamentos' }).catch(() => {});
        }
        res.status(200).json({ success: true });
        return;
      }

      if (req.query.acao === 'cancelar') {
        if (!body.id) {
          res.status(400).json({ error: 'id é obrigatório' });
          return;
        }
        const { data: alvo, error: alvoError } = await supabase
          .from('pagamentos')
          .select('id, status, origem, aviso_pagamento_em, created_at, alunos!inner(treinador_id)')
          .eq('id', String(body.id))
          .eq('alunos.treinador_id', auth.treinadorId)
          .maybeSingle();
        if (alvoError) throw alvoError;
        if (!alvo) {
          res.status(404).json({ error: 'Cobrança não encontrada' });
          return;
        }
        const pode = podeDesfazer(alvo, Date.now());
        if (!pode.ok) {
          res.status(409).json({ error: pode.erro });
          return;
        }
        // O filtro de status repete a regra no próprio comando: se o aluno foi baixado agora há pouco, nada é apagado.
        const { error } = await supabase.from('pagamentos').delete().eq('id', alvo.id).eq('status', 'pendente');
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      if (req.query.acao === 'prorrogar') {
        const dias = Number(body.dias);
        if (!body.id || !Number.isInteger(dias) || dias < 1 || dias > PRORROGAR_MAX_DIAS) {
          res.status(400).json({ error: `Informe a cobrança e quantos dias de prazo (de 1 a ${PRORROGAR_MAX_DIAS}).` });
          return;
        }
        const { data: alvo, error: alvoError } = await supabase
          .from('pagamentos')
          .select('id, aluno_id, referencia, data, status, alunos!inner(treinador_id)')
          .eq('id', String(body.id))
          .eq('alunos.treinador_id', auth.treinadorId)
          .maybeSingle();
        if (alvoError) throw alvoError;
        if (!alvo || alvo.status !== 'pendente') {
          res.status(404).json({ error: 'Cobrança pendente não encontrada' });
          return;
        }
        // Atrasada: conta a partir de hoje (senão o prazo novo já nasceria vencido); a vencer: soma ao vencimento atual.
        const base = String(alvo.data).slice(0, 10) > hojeBR() ? String(alvo.data).slice(0, 10) : hojeBR();
        const novaData = somarDias(base, dias);
        const { error } = await supabase.from('pagamentos').update({ data: novaData }).eq('id', alvo.id);
        if (error) throw error;
        await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: alvo.aluno_id, titulo: 'Mais prazo para a mensalidade', corpo: `Seu personal deu mais prazo: ${alvo.referencia || 'sua mensalidade'} agora vence em ${novaData.split('-').reverse().join('/')}.`, tipo: 'cobranca' });
        res.status(200).json({ success: true, data: novaData });
        return;
      }

      const referencia = String(body.referencia || '').trim();
      if (!body.alunoId || !referencia || referencia.length > 60) {
        res.status(400).json({ error: 'Informe o aluno e a referência da cobrança (ex.: Dezembro/2026).' });
        return;
      }
      if (!dataValida(String(body.data || ''))) {
        res.status(400).json({ error: 'Data de vencimento inválida.' });
        return;
      }
      const status = body.status === 'pago' ? 'pago' : 'pendente';
      // Cobrança sem valor não gera Pix nem entra na conta do mês: o valor é obrigatório (centavos, maior que zero).
      const valor = Math.round(Number(body.valor));
      if (body.valor === undefined || body.valor === null || body.valor === '' || !Number.isFinite(valor) || valor <= 0 || valor > 100000000) {
        res.status(400).json({ error: 'Informe o valor da cobrança.' });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, body.alunoId);
      const { data: criada, error } = await supabase.from('pagamentos').insert({ aluno_id: body.alunoId, referencia, data: body.data, status, valor, origem: 'manual', pago_em: status === 'pago' ? new Date().toISOString() : null }).select('id').single();
      if (error) throw error;
      await registrarEvento(supabase, 'cobranca_criada', { treinadorId: auth.treinadorId });
      res.status(200).json({ success: true, id: criada && criada.id });
      return;
    }

    // Recibo de uma cobrança paga: o treinador (de aluno dele) ou o próprio aluno.
    if (req.query.acao === 'recibo') {
      requireRole(auth, 'treinador', 'aluno');
      const id = String(req.query.id || '');
      if (!id) {
        res.status(400).json({ error: 'id é obrigatório' });
        return;
      }
      let q = supabase.from('pagamentos').select('*, alunos!inner(nome, treinador_id)').eq('id', id).eq('status', 'pago');
      q = auth.role === 'treinador' ? q.eq('alunos.treinador_id', auth.treinadorId) : q.eq('aluno_id', auth.alunoId);
      const { data: p, error } = await q.maybeSingle();
      if (error) throw error;
      if (!p) {
        res.status(404).json({ error: 'Recibo não encontrado: a cobrança precisa estar paga.' });
        return;
      }
      const tid = auth.role === 'treinador' ? auth.treinadorId : auth.treinadorId;
      const { data: t } = await supabase.from('treinadores').select('nome, marca, pix_chave').eq('id', tid).maybeSingle();
      res.status(200).json({
        recibo: {
          id: p.id,
          numero: String(p.id).slice(0, 8).toUpperCase(),
          alunoNome: p.alunos && p.alunos.nome,
          referencia: p.referencia,
          vencimento: p.data,
          valor: p.valor,
          pagoEm: p.pago_em || p.data,
          treinadorNome: t && t.nome,
          marca: t && t.marca,
        },
      });
      return;
    }

    // Exportação para o contador (CSV é montado no app a partir destas linhas).
    if (req.query.acao === 'exportar') {
      requireRole(auth, 'treinador');
      const de = String(req.query.de || '');
      const ate = String(req.query.ate || '');
      if (!dataValida(de) || !dataValida(ate) || de > ate) {
        res.status(400).json({ error: 'Período inválido.' });
        return;
      }
      // Lido por páginas: o banco corta em 1000 linhas por consulta, e um ano de cobranças de uma carteira grande passa disso.
      const data = await lerPaginas(() =>
        supabase
          .from('pagamentos')
          .select('*, alunos!inner(nome, treinador_id)')
          .eq('alunos.treinador_id', auth.treinadorId)
          .gte('data', de)
          .lt('data', new Date(Date.parse(`${ate}T12:00:00Z`) + 86400000).toISOString().slice(0, 10))
          .order('data')
      );
      res.status(200).json({ linhas: (data || []).map((x) => ({ aluno: x.alunos && x.alunos.nome, referencia: x.referencia, vencimento: x.data, valor: x.valor, status: x.status, pagoEm: x.pago_em || null, origem: x.origem || 'manual' })) });
      return;
    }

    if (auth.role === 'treinador') {
      // O filtro vai pelo vínculo com o aluno: funciona para qualquer quantidade de alunos.
      const doTreinador = () => supabase.from('pagamentos').select('*, alunos!inner(nome, treinador_id, regras)').eq('alunos.treinador_id', auth.treinadorId);
      const [p, g] = await Promise.all([
        doTreinador().eq('status', 'pendente').order('data'),
        doTreinador().eq('status', 'pago').order('data', { ascending: false }).limit(15),
      ]);
      if (p.error) throw p.error;
      if (g.error) throw g.error;
      const pendentes = p.data || [];
      const pagos = g.data || [];
      const mapear = (x) => ({ id: x.id, alunoId: x.aluno_id, alunoNome: x.alunos && x.alunos.nome, referencia: x.referencia, data: x.data, status: x.status, valor: x.valor, avisoPagamentoEm: x.aviso_pagamento_em, avisoRecusadoEm: x.aviso_recusado_em || null });
      // Números do painel: recebido no mês (cobranças pagas com vencimento neste mês), a receber e atrasado.
      // O mês e o "hoje" são os de Brasília (o servidor roda em UTC e, depois das 21h, já estaria no dia seguinte).
      const { inicioMes, inicioProx } = limitesDoMes();
      const mes = await doTreinador().eq('status', 'pago').gte('data', inicioMes).lt('data', inicioProx);
      if (mes.error) throw mes.error;
      const soma = (lista) => lista.reduce((t, x) => t + (x.valor || 0), 0);
      const hojeIso = hojeBR();
      const atrasadas = pendentes.filter((x) => String(x.data).slice(0, 10) < hojeIso);
      const doMes = pendentes.filter((x) => String(x.data).slice(0, 10) >= inicioMes && String(x.data).slice(0, 10) < inicioProx);
      // Saúde do caixa: mês anterior, próximos 7 dias, aguardando baixa, recorrência e quem está sem mensalidade.
      const [anoAtual, mesAtual] = inicioMes.split('-').map(Number);
      const inicioAnterior = new Date(Date.UTC(anoAtual, mesAtual - 2, 1)).toISOString().slice(0, 10);
      const anterior = await doTreinador().eq('status', 'pago').gte('data', inicioAnterior).lt('data', inicioMes);
      if (anterior.error) throw anterior.error;
      // Cada pendência já vem com a decisão pronta: grupo (atrasada, vencendo, adiante), quando o app pausa o aluno e há quantos dias foi cobrado.
      const agoraMs = Date.now();
      const [{ data: trein }, cobradas] = await Promise.all([
        supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', auth.treinadorId).maybeSingle(),
        ultimasCobrancas(supabase, auth.treinadorId, agoraMs),
      ]);
      const comDecisao = (x) => ({ ...mapear(x), ...situacaoDaCobranca(x, { hoje: hojeIso, treinador: trein || {}, aluno: x.alunos, cobradas, agora: agoraMs }) });
      const { data: ativos } = await supabase.from('alunos').select('id, nome, mensalidade_valor, status, dia_vencimento, cobranca_auto, intervalo_meses, regras').eq('treinador_id', auth.treinadorId).eq('status', 'ativo');
      const comMensalidade = (ativos || []).filter((a) => a.mensalidade_valor != null && a.mensalidade_valor > 0);
      const mrr = comMensalidade.reduce((t, a) => t + a.mensalidade_valor, 0);
      const alunosAtrasados = new Set(atrasadas.map((x) => x.aluno_id)).size;
      const resumo = {
        recebidoMesAnterior: soma(anterior.data || []),
        vencendoDias: efetivas(trein || {}, null).cobranca.vencendoDias,
        mrr,
        ticketMedio: comMensalidade.length ? Math.round(mrr / comMensalidade.length) : 0,
        alunosComMensalidade: comMensalidade.length,
        alunosSemMensalidade: (ativos || []).length - comMensalidade.length,
        alunosAtrasados,
        inadimplenciaPct: comMensalidade.length ? Math.round((alunosAtrasados / comMensalidade.length) * 100) : 0,
        previstoMes: soma(mes.data || []) + soma(doMes),
        recebidoMes: soma(mes.data || []),
        aReceber: soma(pendentes),
        atrasado: soma(atrasadas),
        qtdAtrasadas: atrasadas.length,
      };
      const semCobranca = sugerirCobrancas({ alunos: ativos || [], pagosNoMes: new Set((mes.data || []).map((x) => x.aluno_id)), pendentes: new Set(pendentes.map((x) => x.aluno_id)), hoje: hojeIso, treinador: trein || {} });
      res.status(200).json({ pendencias: pendentes.map(comDecisao), pagos: pagos.map(mapear), resumo, semCobranca });
      return;
    }

    requireRole(auth, 'aluno');
    const { data, error } = await supabase.from('pagamentos').select('*').eq('aluno_id', auth.alunoId).order('data', { ascending: false });
    if (error) throw error;
    // Chave Pix do treinador deste aluno, para o botão "Pagar com Pix".
    const { data: trein } = await supabase.from('treinadores').select('nome, pix_chave, pix_tipo, pix_cidade').eq('id', auth.treinadorId).maybeSingle();
    res.status(200).json({
      pagamentos: (data || []).map((p) => ({
        id: p.id,
        referencia: p.referencia,
        status: p.status,
        data: p.data,
        valor: p.valor,
        avisoPagamentoEm: p.aviso_pagamento_em,
        avisoRecusadoEm: p.aviso_recusado_em || null,
      })),
      pix: trein && trein.pix_chave ? { chave: trein.pix_chave, tipo: trein.pix_tipo, cidade: trein.pix_cidade, recebedor: trein.nome } : null,
      // O que o personal combinou com este aluno e se o treino está pausado agora (o app mostra o aviso na hora).
      bloqueio: await situacaoBloqueio(supabase, auth.alunoId),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
