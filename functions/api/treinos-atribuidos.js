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
          const { serieIndex, reps, carga } = req.body || {};
          const series = exercicios[idx].series || [];
          if (series[serieIndex]) {
            series[serieIndex] = { ...series[serieIndex], reps: reps ?? series[serieIndex].reps, carga: carga ?? series[serieIndex].carga, feita: true };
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
