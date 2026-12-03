const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');

function mapPeriodo(p) {
  return {
    id: p.id,
    alunoId: p.aluno_id,
    label: p.label,
    peso: p.peso,
    cintura: p.cintura,
    gordura: p.gordura,
    engajamento: p.engajamento,
    pagamentoStatus: p.pagamento_status,
    ratings: p.ratings_json || {},
    quote: p.quote,
    origem: p.origem,
    notasTreinador: p.notas_treinador,
    createdAt: p.created_at,
  };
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

      const { data, error } = await supabase.from('periodos').select('*').eq('aluno_id', alunoId).order('created_at', { ascending: true });
      if (error) throw error;
      res.status(200).json({ periodos: (data || []).map(mapPeriodo) });
      return;
    }

    if (req.method === 'POST') {
      const body = req.body || {};
      const isAluno = auth.role === 'aluno';
      const alunoId = isAluno ? auth.alunoId : body.alunoId;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      if (!isAluno) await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);

      // Medidas: número dentro de uma faixa plausível, ou null (campo vazio).
      // Evita "abc", negativos e valores absurdos virando NaN nos gráficos.
      const medida = (v, max) => {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 && n <= max ? n : undefined;
      };
      const peso = medida(body.peso, 500);
      const cintura = medida(body.cintura, 400);
      const gordura = medida(body.gordura, 100);
      const engajamento = medida(body.engajamento, 100);
      if ([peso, cintura, gordura, engajamento].includes(undefined)) {
        res.status(400).json({ error: 'Medidas inválidas: use só números (peso e cintura positivos, gordura e engajamento de 0 a 100).' });
        return;
      }
      if (!isAluno && !String(body.label || '').trim()) {
        res.status(400).json({ error: 'Dê um nome ao período (ex.: Abril/2026).' });
        return;
      }

      const row = isAluno
        ? { aluno_id: alunoId, label: String(body.label || 'Registro avulso').slice(0, 60), peso, origem: 'aluno' }
        : {
            aluno_id: alunoId,
            label: String(body.label).trim().slice(0, 60),
            peso,
            cintura,
            gordura,
            engajamento,
            pagamento_status: ['pago', 'pendente'].includes(body.pagamentoStatus) ? body.pagamentoStatus : null,
            quote: body.quote ? String(body.quote).slice(0, 500) : null,
            notas_treinador: body.notasTreinador ? String(body.notasTreinador).slice(0, 1000) : null,
            origem: 'treinador',
          };

      const { data, error } = await supabase.from('periodos').insert(row).select('*').single();
      if (error) throw error;
      // O peso mais recente alimenta o cálculo de calorias do cardio.
      if (peso !== null) await supabase.from('alunos').update({ peso_kg: peso }).eq('id', alunoId);
      res.status(200).json({ periodo: mapPeriodo(data) });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
