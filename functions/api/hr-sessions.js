const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');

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
        .limit(20);
      if (error) throw error;
      res.status(200).json({
        sessoes: (data || []).map((s) => ({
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
      const { error } = await supabase.from('foco_hr_sessions').insert({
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
