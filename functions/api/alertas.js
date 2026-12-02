// GET /api/alertas — alunos do treinador que precisam de atenção (retenção).
// Calcula a última atividade de cada aluno a partir do que ele já gera:
// treino marcado, sessão de cardio e check-in/registro de peso. Sem migração.
//
// Regras (dias sem atividade):
//   - convite pendente há 3+ dias           -> "convite_parado"
//   - ativo sem treino atribuído            -> "sem_treino"
//   - ativo sem atividade há 7+ dias        -> "sumiu"
// Alunos inativos não geram alerta.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_SUMIDO = 7;
const DIAS_CONVITE = 3;

function maisRecente(mapa, id, iso) {
  if (!iso) return;
  const t = new Date(iso).getTime();
  if (!mapa[id] || t > mapa[id]) mapa[id] = t;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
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
    requireRole(auth, 'treinador');

    const { data: alunos, error } = await supabase
      .from('alunos')
      .select('id, nome, telefone, status, created_at')
      .eq('treinador_id', auth.treinadorId)
      .neq('status', 'inativo');
    if (error) throw error;
    if (!alunos?.length) {
      res.status(200).json({ alertas: [] });
      return;
    }

    const ids = alunos.map((a) => a.id);
    const [treinos, cardio, periodos] = await Promise.all([
      supabase.from('treinos_atribuidos').select('aluno_id, updated_at').in('aluno_id', ids),
      supabase.from('foco_hr_sessions').select('aluno_id, created_at').in('aluno_id', ids),
      supabase.from('periodos').select('aluno_id, created_at').eq('origem', 'aluno').in('aluno_id', ids),
    ]);

    const ultima = {};
    const comTreino = new Set();
    for (const t of treinos.data || []) {
      comTreino.add(t.aluno_id);
      maisRecente(ultima, t.aluno_id, t.updated_at);
    }
    for (const c of cardio.data || []) maisRecente(ultima, c.aluno_id, c.created_at);
    for (const p of periodos.data || []) maisRecente(ultima, p.aluno_id, p.created_at);

    const agora = Date.now();
    const alertas = [];
    for (const a of alunos) {
      if (a.status === 'convite_enviado') {
        const dias = Math.floor((agora - new Date(a.created_at).getTime()) / DIA_MS);
        if (dias >= DIAS_CONVITE) alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'convite_parado', dias });
        continue;
      }
      if (!comTreino.has(a.id)) {
        alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'sem_treino', dias: null });
        continue;
      }
      const ref = ultima[a.id] || new Date(a.created_at).getTime();
      const dias = Math.floor((agora - ref) / DIA_MS);
      if (dias >= DIAS_SUMIDO) alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'sumiu', dias });
    }

    // Quem sumiu há mais tempo primeiro.
    const peso = { sumiu: 0, convite_parado: 1, sem_treino: 2 };
    alertas.sort((x, y) => peso[x.tipo] - peso[y.tipo] || (y.dias || 0) - (x.dias || 0));

    res.status(200).json({ alertas });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
