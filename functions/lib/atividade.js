// Última atividade de cada aluno, calculada do que ele já gera: série de treino
// marcada, sessão de cardio e check-in/registro de peso. Usado pelos alertas
// de retenção (painel) e pelos lembretes automáticos (job diário).

function maisRecente(mapa, id, iso) {
  if (!iso) return;
  const t = new Date(iso).getTime();
  if (!mapa[id] || t > mapa[id]) mapa[id] = t;
}

// Retorna { ultima: { [alunoId]: timestampMs }, comTreino: Set<alunoId> }.
async function ultimaAtividade(supabase, alunoIds) {
  const ultima = {};
  const comTreino = new Set();
  if (!alunoIds.length) return { ultima, comTreino };

  const [treinos, cardio, periodos, registros] = await Promise.all([
    supabase.from('treinos_atribuidos').select('aluno_id, updated_at').in('aluno_id', alunoIds),
    supabase.from('foco_hr_sessions').select('aluno_id, created_at').in('aluno_id', alunoIds),
    supabase.from('periodos').select('aluno_id, created_at').eq('origem', 'aluno').in('aluno_id', alunoIds),
    supabase.from('treino_registros').select('aluno_id, created_at').in('aluno_id', alunoIds).order('created_at', { ascending: false }).limit(2000),
  ]);

  for (const t of treinos.data || []) {
    comTreino.add(t.aluno_id);
    // updated_at de um treino recém-atribuído é do treinador, não do aluno:
    // só conta como atividade do aluno quando há séries registradas (abaixo).
  }
  for (const c of cardio.data || []) maisRecente(ultima, c.aluno_id, c.created_at);
  for (const p of periodos.data || []) maisRecente(ultima, p.aluno_id, p.created_at);
  for (const r of registros.data || []) maisRecente(ultima, r.aluno_id, r.created_at);

  return { ultima, comTreino };
}

module.exports = { ultimaAtividade };
