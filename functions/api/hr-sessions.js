const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');
const { exigirAcesso } = require('../lib/bloqueio');
const { META_SEMANAL_MIN, CARDIO_MIN_SEG, limparZonas, limparSerie, zonasCabemNaDuracao, esforco, segundosAtivos, minutosAtivos } = require('../lib/cardio');
const { avisarTreinador } = require('../lib/notificar');
const { xpDaSessao, xpDaLinha, aulaValidaParaSessao, aulaDescartada, perfilCardio, MEDIDO_XP, MEDIDO_MIN_SEG } = require('../lib/aulas');
const { lerMeta, metaGravada, avaliarMeta, META_XP } = require('../lib/metas');
const { efetivas } = require('../lib/regras');
const { inicioDaSemana } = require('../lib/tempo');

// Quantas sessões de cardio o aluno grava por dia (freio contra encher o placar de XP).
const SESSOES_POR_DIA = 24;

// As escolhas do personal que valem para este aluno (exceção dele, senão o padrão do personal).
async function regrasDoAluno(supabase, alunoId, treinadorId) {
  const [{ data: aluno }, { data: treinador }] = await Promise.all([
    supabase.from('alunos').select('regras').eq('id', alunoId).maybeSingle(),
    supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', treinadorId).maybeSingle(),
  ]);
  return efetivas(treinador, aluno || { regras: {} });
}

// A gamificação (XP, metas, níveis) é uma escolha do personal por aluno: sem ela, a meta nem é avaliada.
async function gamificacaoLigada(supabase, alunoId, treinadorId) {
  return (await regrasDoAluno(supabase, alunoId, treinadorId)).gamificacao !== false;
}

const ID_SEGURO = /^[A-Za-z0-9_-]{1,64}$/;

const DIA_MS = 24 * 60 * 60 * 1000;

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);

    if (req.method === 'GET') {
      let alunoId = auth.role === 'aluno' ? auth.alunoId : req.query.alunoId;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      if (auth.role === 'treinador') await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const { data, error } = await supabase
        .from('foco_hr_sessions')
        .select('*')
        .eq('aluno_id', alunoId)
        .order('created_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      const sessoes = data || [];
      const perfil = await perfilCardio(supabase, alunoId);
      // Título da aula de cada sessão (para o histórico mostrar "Funcional 18h · 2º lugar").
      const aulaIds = [...new Set(sessoes.slice(0, 20).map((s) => s.aula_id).filter(Boolean))];
      const { data: aulas } = aulaIds.length ? await supabase.from('aulas').select('id, titulo').in('id', aulaIds) : { data: [] };
      const tituloDa = Object.fromEntries((aulas || []).map((a) => [a.id, a.titulo]));
      // Semana atual: minutos ativos (ver lib/cardio.js) contra a meta de 150. Soma os segundos e arredonda no fim, para sessões curtas não virarem zero.
      const inicio = inicioDaSemana();
      const daSemana = sessoes.filter((s) => new Date(s.created_at).getTime() >= inicio);
      const ativos = Math.round(daSemana.reduce((t, s) => t + segundosAtivos(s.zonas_seg, s.duracao_seg), 0) / 60);
      res.status(200).json({
        semana: { minutosAtivos: ativos, meta: META_SEMANAL_MIN, sessoes: daSemana.length, esforco: daSemana.reduce((t, s) => t + (s.esforco || 0), 0) },
        total: sessoes.length,
        zonasMax: 5,
        perfil: { xpTotal: perfil.xpTotal, aulas: perfil.aulas, podios: perfil.podios, vitorias: perfil.vitorias },
        sessoes: sessoes.slice(0, 20).map((s) => ({
          fcMax: s.fc_max || null,
          zonasSeg: Array.isArray(s.zonas_seg) ? s.zonas_seg : null,
          serie: Array.isArray(s.serie) ? s.serie : null,
          esforco: s.esforco ?? null,
          xp: xpDaLinha(s),
          aulaId: s.aula_id || null,
          aulaTitulo: s.aula_id ? tituloDa[s.aula_id] || null : null,
          posicao: s.aula_id ? perfil.posicoes[s.aula_id]?.posicao ?? null : null,
          participantes: s.aula_id ? perfil.posicoes[s.aula_id]?.participantes ?? null : null,
          minutosAtivos: minutosAtivos(s.zonas_seg, s.duracao_seg),
          meta: metaGravada(s.meta) ? { ...metaGravada(s.meta), atingida: !!s.meta_atingida } : null,
          treinoSessaoId: s.treino_sessao_id || null,
          id: s.id,
          modo: s.modo,
          roomCode: s.room_code,
          deviceName: s.device_name,
          avgBpm: s.avg_bpm,
          maxBpm: s.max_bpm,
          minBpm: s.min_bpm,
          calorias: s.calorias,
          duracaoSeg: s.duracao_seg,
          createdAt: s.created_at,
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      const isAluno = auth.role === 'aluno';
      const body = req.body || {};
      const alunoId = isAluno ? auth.alunoId : body.alunoId;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      if (!isAluno) await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      else await exigirAcesso(supabase, auth);
      // Inteiros dentro de uma faixa plausível, ou null.
      const inteiro = (v, max) => {
        if (v === null || v === undefined || v === '') return null;
        const n = Math.round(Number(v));
        return Number.isFinite(n) && n >= 0 && n <= max ? n : undefined;
      };
      const campos = {
        avg_bpm: inteiro(body.avgBpm, 250),
        max_bpm: inteiro(body.maxBpm, 250),
        min_bpm: inteiro(body.minBpm, 250),
        calorias: inteiro(body.calorias, 20000),
        duracao_seg: inteiro(body.duracaoSeg, 86400),
      };
      if (Object.values(campos).includes(undefined) || !['individual', 'turma'].includes(body.modo || 'individual')) {
        res.status(400).json({ error: 'Dados da sessão inválidos.' });
        return;
      }
      const zonasSeg = body.zonasSeg === undefined || body.zonasSeg === null ? null : limparZonas(body.zonasSeg);
      const serie = body.serie === undefined || body.serie === null ? null : limparSerie(body.serie);
      const fcMax = inteiro(body.fcMax, 240);
      if (zonasSeg && !zonasCabemNaDuracao(zonasSeg, campos.duracao_seg)) {
        res.status(400).json({ error: 'As zonas de frequência não cabem na duração da sessão.' });
        return;
      }
      if ((body.zonasSeg != null && !zonasSeg) || (body.serie != null && !serie) || fcMax === undefined || (fcMax !== null && fcMax < 100)) {
        res.status(400).json({ error: 'Zonas ou curva da frequência cardíaca inválidas.' });
        return;
      }
      // Sessão de uma aula: só vale se a aula for do personal do aluno e estiver aberta (ou tiver fechado há pouco).
      // Se não valer, a sessão é salva como individual em vez de se perder.
      const aula = body.aulaId ? await aulaValidaParaSessao(supabase, body.aulaId, auth.treinadorId) : null;
      // Aula descartada pelo personal (encerrada sem registrar): a sessão não é salva.
      if (body.aulaId && !aula && (await aulaDescartada(supabase, body.aulaId))) {
        res.status(200).json({ success: true, descartada: true, xp: 0, aulaId: null });
        return;
      }
      // Meta (gamificação): a da aula vale para todos; fora da aula vale a que o personal ou o aluno escolheu antes de começar.
      let meta = null;
      if (aula) {
        meta = metaGravada(aula.meta);
      } else {
        const lida = lerMeta(body.meta);
        if (lida.erro) {
          res.status(400).json({ error: lida.erro });
          return;
        }
        meta = lida.meta;
      }
      if (meta && !(await gamificacaoLigada(supabase, alunoId, auth.treinadorId))) meta = null;
      const avaliada = meta ? avaliarMeta(meta, { calorias: campos.calorias, zonasSeg }) : null;
      // Treino de musculação medido: os dados do bracelete ficam ligados ao treino (precisa ser do próprio aluno).
      let treinoSessaoId = null;
      if (typeof body.treinoSessaoId === 'string' && ID_SEGURO.test(body.treinoSessaoId)) {
        // Um id que não existe (ou que o banco não entende) não derruba o cardio: ele só fica sem a ligação com o treino.
        const { data: treino, error: erroTreino } = await supabase.from('treino_sessoes').select('id').eq('id', body.treinoSessaoId).eq('aluno_id', alunoId).maybeSingle();
        if (!erroTreino && treino) treinoSessaoId = treino.id;
      }
      // Cardio extra (fora de aula e fora de um treino de musculação): o personal decide se o aluno pode treinar assim por conta.
      const extra = isAluno && !aula && !treinoSessaoId;
      if (extra && !(await regrasDoAluno(supabase, alunoId, auth.treinadorId)).cardio.extra) {
        res.status(403).json({ error: 'Seu personal não liberou o cardio por conta. Fale com ele ou entre na aula ao vivo.' });
        return;
      }
      const medido = !!treinoSessaoId && (campos.duracao_seg || 0) >= MEDIDO_MIN_SEG && campos.avg_bpm != null;
      const pontos = zonasSeg ? esforco(zonasSeg) : null;
      const xp = xpDaSessao({ zonasSeg, esforcoPts: pontos, duracaoSeg: campos.duracao_seg, naAula: !!aula, metaAtingida: !!(avaliada && avaliada.atingida), treinoMedido: medido });
      // Sessão provisória do painel da aula (o personal encerrou antes do celular do aluno gravar): só vale se o aluno
      // ainda não tem sessão nesta aula; quando a do próprio aluno chega, ela substitui esta.
      const PROVISORIA = 'Painel da aula';
      if (!isAluno && aula && body.deviceName === PROVISORIA) {
        const { data: existente } = await supabase.from('foco_hr_sessions').select('id').eq('aula_id', aula.id).eq('aluno_id', alunoId).limit(1);
        if (existente && existente.length) {
          res.status(200).json({ success: true, xp: 0, aulaId: aula.id, jaExiste: true });
          return;
        }
      }
      // Freio contra encher o placar de XP: o aluno grava no máximo SESSOES_POR_DIA sessões por dia.
      if (isAluno) {
        const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
        const { data: recentes, error: erroRecentes } = await supabase.from('foco_hr_sessions').select('id').eq('aluno_id', alunoId).gte('created_at', desde).limit(SESSOES_POR_DIA);
        if (erroRecentes) throw erroRecentes;
        if (recentes && recentes.length >= SESSOES_POR_DIA) {
          res.status(429).json({ error: 'Muitas sessões gravadas hoje. Tente de novo amanhã ou fale com seu personal.' });
          return;
        }
      }
      const { error } = await supabase.from('foco_hr_sessions').insert({
        fc_max: fcMax,
        zonas_seg: zonasSeg,
        serie,
        esforco: pontos,
        xp,
        ...(meta ? { meta, meta_atingida: avaliada.atingida } : {}),
        ...(treinoSessaoId ? { treino_sessao_id: treinoSessaoId } : {}),
        aula_id: aula ? aula.id : null,
        aluno_id: alunoId,
        treinador_id: auth.treinadorId,
        modo: body.modo || 'individual',
        room_code: body.roomCode ? String(body.roomCode).slice(0, 12) : null,
        device_name: body.deviceName ? String(body.deviceName).slice(0, 80) : null,
        ...campos,
      });
      if (error) throw error;
      // A sessão do próprio aluno chegou: tira a provisória que o painel gravou no fim da aula.
      if (isAluno && aula && body.deviceName !== PROVISORIA) {
        await supabase.from('foco_hr_sessions').delete().eq('aula_id', aula.id).eq('aluno_id', alunoId).eq('device_name', PROVISORIA);
      }
      // O personal fica sabendo do cardio extra (feed + push, se ele deixou o aviso ligado): é o retorno do esforço que o aluno fez por conta.
      if (extra && (campos.duracao_seg || 0) >= CARDIO_MIN_SEG) {
        const { data: quem } = await supabase.from('alunos').select('nome').eq('id', alunoId).maybeSingle();
        const min = Math.round(campos.duracao_seg / 60);
        const partes = [`${min} min`, campos.calorias != null ? `${campos.calorias} kcal` : null, campos.avg_bpm != null ? `média ${campos.avg_bpm} bpm` : null, avaliada ? (avaliada.atingida ? 'meta batida' : 'meta não batida') : null].filter(Boolean);
        await avisarTreinador(supabase, auth.treinadorId, { regra: 't_cardio_extra', alunoId, titulo: 'Cardio extra', corpo: `${(quem && quem.nome) || 'Aluno'} treinou por conta: ${partes.join(' · ')}.`, tipo: 'cardio_extra', caminho: `/treinador/alunos/${alunoId}?aba=cardio` });
      }
      res.status(200).json({
        success: true,
        xp,
        aulaId: aula ? aula.id : null,
        aulaIgnorada: !!body.aulaId && !aula,
        meta: avaliada ? { ...avaliada, xpBonus: avaliada.atingida ? META_XP : 0 } : null,
        treinoVinculado: !!treinoSessaoId,
        treinoMedido: medido,
        medidoXp: medido ? MEDIDO_XP : 0,
      });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
