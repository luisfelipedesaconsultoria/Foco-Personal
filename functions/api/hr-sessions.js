const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');
const { exigirAcesso } = require('../lib/bloqueio');
const { META_SEMANAL_MIN, limparZonas, limparSerie, esforco, minutosAtivos } = require('../lib/cardio');
const { xpDaSessao, xpDaLinha, aulaValidaParaSessao, aulaDescartada, perfilCardio } = require('../lib/aulas');

const DIA_MS = 24 * 60 * 60 * 1000;
// Segunda-feira 00:00 (Brasília) da semana de agora, como instante.
function inicioDaSemana(agora = Date.now()) {
  const br = new Date(agora - 3 * 60 * 60 * 1000);
  const dow = (br.getUTCDay() + 6) % 7;
  return Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate() - dow) + 3 * 60 * 60 * 1000;
}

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
      // Semana atual: minutos ativos (Z2-Z3 valem 1, Z4-Z5 valem 2) contra a meta de 150.
      const inicio = inicioDaSemana();
      const daSemana = sessoes.filter((s) => new Date(s.created_at).getTime() >= inicio);
      const ativos = daSemana.reduce((t, s) => t + (Array.isArray(s.zonas_seg) ? minutosAtivos(s.zonas_seg) : 0), 0);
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
          minutosAtivos: Array.isArray(s.zonas_seg) ? minutosAtivos(s.zonas_seg) : null,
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
      const pontos = zonasSeg ? esforco(zonasSeg) : null;
      const xp = xpDaSessao({ zonasSeg, esforcoPts: pontos, duracaoSeg: campos.duracao_seg, naAula: !!aula });
      const { error } = await supabase.from('foco_hr_sessions').insert({
        fc_max: fcMax,
        zonas_seg: zonasSeg,
        serie,
        esforco: pontos,
        xp,
        aula_id: aula ? aula.id : null,
        aluno_id: alunoId,
        treinador_id: auth.treinadorId,
        modo: body.modo || 'individual',
        room_code: body.roomCode ? String(body.roomCode).slice(0, 12) : null,
        device_name: body.deviceName ? String(body.deviceName).slice(0, 80) : null,
        ...campos,
      });
      if (error) throw error;
      res.status(200).json({ success: true, xp, aulaId: aula ? aula.id : null, aulaIgnorada: !!body.aulaId && !aula });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
