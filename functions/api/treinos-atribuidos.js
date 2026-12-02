// GET  /api/treinos-atribuidos?alunoId=<id>  — treino atual do aluno (o
//      aluno não precisa passar alunoId, usa o próprio).
// POST /api/treinos-atribuidos                — treinador atribui um treino
//      novo a um aluno (a partir de um template ou de uma lista de exercícios).
// POST /api/treinos-atribuidos?acao=marcar-serie     — aluno atualiza uma série.
// POST /api/treinos-atribuidos?acao=concluir-exercicio — aluno marca exercício como feito.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');

async function getLatest(supabase, alunoId) {
  const { data, error } = await supabase
    .from('treinos_atribuidos')
    .select('*')
    .eq('aluno_id', alunoId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// undefined = não informado; null = informado mas inválido; número = ok.
function numeroOuUndefined(v, max) {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
}

// Última sessão registrada de cada exercício: { [nome]: { data, series: [{reps, carga}] } }.
async function ultimaSessaoPorExercicio(supabase, alunoId) {
  const { data, error } = await supabase
    .from('treino_registros')
    .select('exercicio_nome, serie_index, reps, carga, created_at')
    .eq('aluno_id', alunoId)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  const resultado = {};
  for (const r of data || []) {
    const dia = r.created_at.slice(0, 10);
    const atual = resultado[r.exercicio_nome];
    if (!atual) resultado[r.exercicio_nome] = { data: dia, series: [{ serie: r.serie_index, reps: r.reps, carga: r.carga }] };
    // Só as séries do dia mais recente daquele exercício.
    else if (atual.data === dia) atual.series.push({ serie: r.serie_index, reps: r.reps, carga: r.carga });
  }
  for (const k of Object.keys(resultado)) resultado[k].series.sort((a, b) => a.serie - b.serie);
  return resultado;
}

function toClient(t) {
  if (!t) return null;
  return {
    id: t.id,
    blocoNome: t.bloco_nome,
    semanaNumero: t.semana_numero,
    semanasTotais: t.semanas_totais,
    planoSemana: t.plano_semana || [],
    treinoHoje: t.treino_hoje || {},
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
      if (req.query.acao === 'historico') {
        res.status(200).json({ ultimas: await ultimaSessaoPorExercicio(supabase, alunoId) });
        return;
      }
      const latest = await getLatest(supabase, alunoId);
      res.status(200).json({ treino: toClient(latest) });
      return;
    }

    if (req.method === 'POST') {
      const acao = req.query.acao;

      if (acao === 'marcar-serie' || acao === 'concluir-exercicio') {
        requireRole(auth, 'aluno');
        const latest = await getLatest(supabase, auth.alunoId);
        if (!latest) {
          res.status(404).json({ error: 'Nenhum treino atribuído' });
          return;
        }
        const treinoHoje = latest.treino_hoje || {};
        const exercicios = treinoHoje.exercicios || [];
        const { exercicioId } = req.body || {};
        const idx = exercicios.findIndex((e) => e.id === exercicioId);
        if (idx === -1) {
          res.status(404).json({ error: 'Exercício não encontrado no treino de hoje' });
          return;
        }

        if (acao === 'marcar-serie') {
          const { serieIndex } = req.body || {};
          // Reps e carga reais que o aluno fez (podem diferir do prescrito).
          const repsFeitas = numeroOuUndefined((req.body || {}).reps, 999);
          const cargaFeita = numeroOuUndefined((req.body || {}).carga, 999);
          if (repsFeitas === null || cargaFeita === null) {
            res.status(400).json({ error: 'Repetições e carga devem ser números válidos.' });
            return;
          }
          const series = exercicios[idx].series || [];
          const serie = series[serieIndex];
          if (serie && !serie.feita) {
            series[serieIndex] = { ...serie, reps: repsFeitas ?? serie.reps, carga: cargaFeita ?? serie.carga, feita: true };
            // Histórico para "última vez" e evolução de carga (best-effort).
            await supabase.from('treino_registros').insert({
              aluno_id: auth.alunoId,
              exercicio_nome: String(exercicios[idx].nome || '').slice(0, 120),
              serie_index: serieIndex,
              reps: series[serieIndex].reps ?? null,
              carga: series[serieIndex].carga ?? null,
            });
          }
          exercicios[idx].series = series;
        } else {
          exercicios[idx].concluido = true;
          const proximoIdx = exercicios.findIndex((e, i) => i > idx && !e.concluido);
          exercicios.forEach((e, i) => (e.atual = i === proximoIdx));
        }

        treinoHoje.exercicios = exercicios;
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: treinoHoje, updated_at: new Date().toISOString() }).eq('id', latest.id);
        if (error) throw error;
        res.status(200).json({ success: true, treino: toClient({ ...latest, treino_hoje: treinoHoje }) });
        return;
      }

      requireRole(auth, 'treinador');
      const { alunoId, blocoNome, semanaNumero, semanasTotais, planoSemana, treinoHoje, templateId } = req.body || {};
      if (!alunoId || !treinoHoje) {
        res.status(400).json({ error: 'alunoId e treinoHoje são obrigatórios' });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);

      const { data, error } = await supabase
        .from('treinos_atribuidos')
        .insert({
          aluno_id: alunoId,
          bloco_nome: blocoNome || null,
          semana_numero: semanaNumero || 1,
          semanas_totais: semanasTotais || null,
          plano_semana: planoSemana || [],
          treino_hoje: treinoHoje,
        })
        .select()
        .single();
      if (error) throw error;

      // Conta o uso do template (best-effort: falhar aqui não desfaz a atribuição).
      if (templateId) {
        const { data: tpl } = await supabase.from('treinos_templates').select('id, usos, treinador_id, compartilhado').eq('id', templateId).maybeSingle();
        if (tpl && (tpl.treinador_id === auth.treinadorId || tpl.compartilhado)) {
          await supabase.from('treinos_templates').update({ usos: (tpl.usos || 0) + 1 }).eq('id', tpl.id);
        }
      }

      res.status(200).json({ success: true, treino: toClient(data) });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
