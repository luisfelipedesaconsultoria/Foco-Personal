// GET /api/progressao — progressão de carga e de treino de um aluno: por exercício (melhor carga,
// repetições, 1RM estimado por sessão, recorde, tendência), volume por semana e recordes recentes.
// O aluno vê a própria; o treinador passa ?alunoId=<id> (de um aluno dele).
// Calculado em cima do que o aluno já registra (treino_registros): sem nada novo para preencher.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { lerPaginas } = require('../lib/atividade');

const TZ = 'America/Sao_Paulo';
const DIA_MS = 24 * 60 * 60 * 1000;
const fmtData = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const diaBR = (v) => fmtData.format(new Date(v));
const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;

function inicioSemana(dia) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const somarDias = (dia, n) => {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Fórmula de Epley: carga × (1 + repetições / 30). Só vale para séries de até 12 repetições.
const umRM = (carga, reps) => (reps >= 1 && reps <= 12 && carga > 0 ? carga * (1 + reps / 30) : 0);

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
    requireRole(auth, 'aluno', 'treinador');
    let alunoId = auth.alunoId;
    if (auth.role === 'treinador') {
      alunoId = req.query.alunoId;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
    }

    const desde = new Date(Date.now() - 400 * DIA_MS).toISOString();
    // Uma linha por série registrada: em 400 dias passa de 1000 (o corte do banco), então lê por páginas.
    const data = await lerPaginas(() =>
      supabase
        .from('treino_registros')
        .select('exercicio_nome, reps, carga, created_at')
        .eq('aluno_id', alunoId)
        .gte('created_at', desde)
        .order('created_at', { ascending: false })
    );

    // exercício -> dia -> melhor série (maior 1RM estimado; sem 1RM, a maior carga) e volume do dia.
    const porExercicio = new Map();
    const semanas = new Map();
    const diasTreino = new Set();
    for (const r of data || []) {
      const nome = String(r.exercicio_nome || '').trim();
      if (!nome) continue;
      const dia = diaBR(r.created_at);
      const reps = Number(r.reps) || 0;
      const carga = Number(r.carga) || 0;
      diasTreino.add(dia);
      const sem = inicioSemana(dia);
      const s = semanas.get(sem) || { inicio: sem, dias: new Set(), series: 0, volumeKg: 0 };
      s.dias.add(dia);
      s.series += 1;
      s.volumeKg += reps * carga;
      semanas.set(sem, s);

      const dias = porExercicio.get(nome) || new Map();
      const d = dias.get(dia) || { dia, carga: 0, reps: 0, volumeKg: 0, e1rm: 0, series: 0 };
      d.series += 1;
      d.volumeKg += reps * carga;
      const e = umRM(carga, reps);
      if (e > d.e1rm || (e === 0 && d.e1rm === 0 && carga > d.carga)) {
        d.carga = carga;
        d.reps = reps;
        d.e1rm = e;
      }
      dias.set(dia, d);
      porExercicio.set(nome, dias);
    }

    const hoje = diaBR(Date.now());
    const exercicios = [...porExercicio.entries()].map(([nome, dias]) => {
      const sessoes = [...dias.values()].sort((a, b) => (a.dia < b.dia ? -1 : 1));
      const valor = (s) => (s.e1rm > 0 ? s.e1rm : s.carga);
      const melhor = sessoes.reduce((m, s) => (valor(s) > valor(m) ? s : m), sessoes[0]);
      const primeira = sessoes[0];
      const ultima = sessoes[sessoes.length - 1];
      let variacaoPct = null;
      let tendencia = 'novo';
      if (sessoes.length >= 2 && valor(primeira) > 0) {
        variacaoPct = arred(((valor(ultima) - valor(primeira)) / valor(primeira)) * 100);
        const recentes = sessoes.slice(-2).reduce((t, s) => t + valor(s), 0) / Math.min(2, sessoes.length);
        const iniciais = sessoes.slice(0, 2).reduce((t, s) => t + valor(s), 0) / Math.min(2, sessoes.length);
        tendencia = recentes > iniciais * 1.02 ? 'subindo' : recentes < iniciais * 0.97 ? 'caindo' : 'estavel';
      }
      return {
        nome,
        vezes: sessoes.length,
        ultimoDia: ultima.dia,
        diasDesdeUltimo: Math.round((Date.parse(`${hoje}T12:00:00Z`) - Date.parse(`${ultima.dia}T12:00:00Z`)) / DIA_MS),
        recorde: { dia: melhor.dia, carga: melhor.carga, reps: melhor.reps, e1rm: arred(melhor.e1rm) },
        primeira: { dia: primeira.dia, carga: primeira.carga, reps: primeira.reps },
        ultima: { dia: ultima.dia, carga: ultima.carga, reps: ultima.reps },
        variacaoPct,
        tendencia,
        sessoes: sessoes.slice(-20).map((s) => ({ dia: s.dia, carga: s.carga, reps: s.reps, e1rm: arred(s.e1rm), volumeKg: Math.round(s.volumeKg) })),
      };
    });
    exercicios.sort((a, b) => (a.ultimoDia < b.ultimoDia ? 1 : a.ultimoDia > b.ultimoDia ? -1 : b.vezes - a.vezes));

    // Recorde novo: o melhor 1RM do exercício foi batido nos últimos 14 dias, com histórico para comparar.
    const limite = somarDias(hoje, -14);
    const recordesRecentes = exercicios
      .filter((e) => e.vezes >= 2 && e.recorde.dia >= limite && e.recorde.carga > 0)
      .map((e) => ({ nome: e.nome, dia: e.recorde.dia, carga: e.recorde.carga, reps: e.recorde.reps }))
      .slice(0, 8);

    // 12 semanas, da mais antiga para a atual (semanas sem treino contam como zero).
    const semAtual = inicioSemana(hoje);
    const semanasSaida = [];
    for (let i = 11; i >= 0; i--) {
      const ini = somarDias(semAtual, -7 * i);
      const s = semanas.get(ini);
      semanasSaida.push({ inicio: ini, dias: s ? s.dias.size : 0, series: s ? s.series : 0, volumeKg: s ? Math.round(s.volumeKg) : 0 });
    }

    const volume30 = (data || []).reduce((t, r) => (Date.parse(r.created_at) >= Date.now() - 30 * DIA_MS ? t + (r.reps || 0) * (r.carga || 0) : t), 0);
    const volumeAnt30 = (data || []).reduce((t, r) => {
      const ms = Date.parse(r.created_at);
      return ms < Date.now() - 30 * DIA_MS && ms >= Date.now() - 60 * DIA_MS ? t + (r.reps || 0) * (r.carga || 0) : t;
    }, 0);

    res.status(200).json({
      totais: { treinos: diasTreino.size, exercicios: exercicios.length, volume30Kg: Math.round(volume30), volumeAnterior30Kg: Math.round(volumeAnt30), melhorando: exercicios.filter((e) => e.tendencia === 'subindo').length, parados: exercicios.filter((e) => e.tendencia === 'estavel' || e.tendencia === 'caindo').length },
      exercicios: exercicios.slice(0, 40),
      recordesRecentes,
      semanas: semanasSaida,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
