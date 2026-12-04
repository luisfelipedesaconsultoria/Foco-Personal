const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');
const { META_SEMANAL_MIN, limparZonas, limparSerie, esforco, minutosAtivos } = require('../lib/cardio');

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
      // Semana atual: minutos ativos (Z2-Z3 valem 1, Z4-Z5 valem 2) contra a meta de 150.
      const inicio = inicioDaSemana();
      const daSemana = sessoes.filter((s) => new Date(s.created_at).getTime() >= inicio);
      const ativos = daSemana.reduce((t, s) => t + (Array.isArray(s.zonas_seg) ? minutosAtivos(s.zonas_seg) : 0), 0);
      res.status(200).json({
        semana: { minutosAtivos: ativos, meta: META_SEMANAL_MIN, sessoes: daSemana.length, esforco: daSemana.reduce((t, s) => t + (s.esforco || 0), 0) },
        total: sessoes.length,
        zonasMax: 5,
        sessoes: sessoes.slice(0, 20).map((s) => ({
          fcMax: s.fc_max || null,
          zonasSeg: Array.isArray(s.zonas_seg) ? s.zonas_seg : null,
          serie: Array.isArray(s.serie) ? s.serie : null,
          esforco: s.esforco ?? null,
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
      const { error } = await supabase.from('foco_hr_sessions').insert({
        fc_max: fcMax,
        zonas_seg: zonasSeg,
        serie,
        esforco: zonasSeg ? esforco(zonasSeg) : null,
        aluno_id: alunoId,
        treinador_id: auth.treinadorId,
        modo: body.modo || 'individual',
        room_code: body.roomCode ? String(body.roomCode).slice(0, 12) : null,
        device_name: body.deviceName ? String(body.deviceName).slice(0, 80) : null,
        ...campos,
      });
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
