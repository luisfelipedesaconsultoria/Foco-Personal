// GET /api/resumo — números da semana de um aluno: dias treinados, séries,
// volume, sequência de semanas, cardio, peso. O aluno vê o próprio; o
// treinador passa ?alunoId=<id> (de um aluno dele). Alimenta o cartão "Hoje"
// do aluno e o "Resumo da semana" que o treinador manda pelo WhatsApp.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { xpDaLinha } = require('../lib/aulas');
const { lerPaginas } = require('../lib/atividade');
const { diasComCardio } = require('../lib/cardio');
const { lerCheckins, resumoCheckins } = require('../lib/checkin-diario');
const { hojeBR, inicioDaSemana } = require('../lib/tempo');

const TZ = 'America/Sao_Paulo';
const DIA_MS = 24 * 60 * 60 * 1000;
const fmtData = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

// "2026-12-03" no fuso de Brasília.
const diaBR = (dateOrMs) => fmtData.format(new Date(dateOrMs));

// Segunda-feira da semana do dia (string AAAA-MM-DD), em UTC puro para a conta de calendário.
function inicioSemana(dia) {
  const d = new Date(`${dia}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // segunda = 0
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

function somarDias(dia, n) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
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
    const [registros, cardio, periodos, aluno, checkins, corridas] = await Promise.all([
      // Por páginas: passa de 1000 séries em 400 dias e o banco corta aí.
      lerPaginas(() => supabase.from('treino_registros').select('exercicio_nome, reps, carga, created_at').eq('aluno_id', alunoId).gte('created_at', desde).order('created_at', { ascending: false })).then((data) => ({ data, error: null })),
      supabase.from('foco_hr_sessions').select('avg_bpm, calorias, duracao_seg, created_at, xp, esforco, zonas_seg, aula_id').eq('aluno_id', alunoId).gte('created_at', desde),
      supabase.from('periodos').select('peso, cintura, created_at').eq('aluno_id', alunoId).order('created_at', { ascending: false }).limit(12),
      supabase.from('alunos').select('nome').eq('id', alunoId).maybeSingle(),
      // Check-in diário (do aluno ou da chegada no atendimento): gráfico "Rotina" do Início. Sem a tabela nova, vale só o das sessões.
      lerCheckins(supabase, alunoId),
      // Corridas do plano de corrida: contam como dia de treino na sequência, na semana e no XP.
      supabase.from('corridas_registradas').select('data, distancia_m').eq('aluno_id', alunoId).gte('data', diaBR(desde)),
    ]);
    for (const r of [registros, cardio, periodos, corridas]) if (r.error) throw r.error;

    const hoje = diaBR(Date.now());
    const semanaAtual = inicioSemana(hoje);
    const semanaAnterior = somarDias(semanaAtual, -7);

    // Dias com treino (por semana) e totais da semana atual e da anterior.
    const diasPorSemana = {};
    let seriesSemana = 0;
    let volumeSemana = 0;
    let volumeAnterior = 0;
    for (const r of registros.data || []) {
      const dia = diaBR(r.created_at);
      const sem = inicioSemana(dia);
      (diasPorSemana[sem] = diasPorSemana[sem] || new Set()).add(dia);
      const volume = (r.reps || 0) * (r.carga || 0);
      if (sem === semanaAtual) {
        seriesSemana += 1;
        volumeSemana += volume;
      } else if (sem === semanaAnterior) {
        volumeAnterior += volume;
      }
    }

    // A corrida conta como dia de treino (um dia com musculação e corrida vale um dia só).
    const diasDeCorrida = new Set();
    let corridaKmSemana = 0;
    let corridasSemana = 0;
    let corridaXp = 0;
    for (const c of corridas.data || []) {
      const km = Number(c.distancia_m) / 1000;
      const sem = inicioSemana(c.data);
      (diasPorSemana[sem] = diasPorSemana[sem] || new Set()).add(c.data);
      diasDeCorrida.add(c.data);
      corridaXp += Math.min(400, Math.round(km * 10)); // 10 XP por km, no máximo 400 por corrida
      if (sem === semanaAtual) { corridaKmSemana += km; corridasSemana += 1; }
    }

    // Sequência: semanas seguidas com pelo menos 1 treino ou 1 cardio de 10 minutos. A semana atual só
    // quebra a sequência quando acabar sem treino (ainda dá tempo de treinar).
    const ativas = {};
    for (const [sem, dias] of Object.entries(diasPorSemana)) ativas[sem] = dias.size;
    for (const dia of diasComCardio(cardio.data, diaBR)) { const sem = inicioSemana(dia); ativas[sem] = (ativas[sem] || 0) + 1; }
    let semanasSeguidas = 0;
    let cursor = ativas[semanaAtual] ? semanaAtual : semanaAnterior;
    while (ativas[cursor]) {
      semanasSeguidas += 1;
      cursor = somarDias(cursor, -7);
    }

    const totalSessoes = new Set([...(registros.data || []).map((r) => diaBR(r.created_at)), ...diasDeCorrida]).size;
    const inicio7 = Date.now() - 7 * DIA_MS;
    const cardio7 = (cardio.data || []).filter((c) => new Date(c.created_at).getTime() >= inicio7);
    const com = (periodos.data || []).filter((p) => p.peso != null);

    res.status(200).json({
      nome: aluno.data ? aluno.data.nome : null,
      semana: {
        diasTreinados: diasPorSemana[semanaAtual]?.size || 0,
        datasTreinadas: [...(diasPorSemana[semanaAtual] || [])].sort(),
        diasSemanaAnterior: diasPorSemana[semanaAnterior]?.size || 0,
        series: seriesSemana,
        volumeKg: Math.round(volumeSemana),
        volumeAnteriorKg: Math.round(volumeAnterior),
        corrida: { km: Math.round(corridaKmSemana * 10) / 10, corridas: corridasSemana },
        cardioSessoes: cardio7.length,
        cardioKcal: cardio7.reduce((a, c) => a + (c.calorias || 0), 0),
        cardioMinutos: Math.round(cardio7.reduce((a, c) => a + (c.duracao_seg || 0), 0) / 60),
        checkins: resumoCheckins(checkins, { inicioSemana: hojeBR(inicioDaSemana()) }),
      },
      semanasSeguidas,
      cardioXp: (cardio.data || []).reduce((t, c) => t + xpDaLinha(c), 0),
      corridaXp,
      totalSessoes,
      totalSessoes120d: totalSessoes,
      peso: {
        atual: com[0] ? Number(com[0].peso) : null,
        anterior: com[1] ? Number(com[1].peso) : null,
      },
      cintura: { atual: (periodos.data || []).find((p) => p.cintura != null)?.cintura ?? null },
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
