// As corridas no calendário: o treino de corrida que está no plano (só o da semana que o aluno já pode ver) e as corridas que ele fez.
// Fica à parte de lib/agenda.js porque usa o plano de corrida (lib/corrida.js).

const C = require('./corrida');
const { hojeBR } = require('./tempo');

const somarUm = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
const arred1 = (n) => Math.round(n * 10) / 10;
const km = (n) => `${String(arred1(n)).replace('.', ',')} km`;
const tempo = (min) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')}` : `${Math.round(min)} min`);

// papel 'aluno' (o próprio) · 'treinador' com alunoId (um aluno: o plano inteiro) ou sem (todos: só as corridas feitas).
async function eventosDeCorrida(supabase, { papel, treinadorId, alunoId = null, de, ate, hoje = hojeBR() }) {
  const eventos = [];
  const destino = (id) => (papel === 'aluno' ? '/aluno/corrida' : `/treinador/alunos/${id}?aba=cardio`);
  const juntar = (e) => eventos.push({ tipo: 'corrida', quando: `${e.dia}T12:00:00-03:00`, semHora: true, nome: null, fotoUrl: null, destino: destino(e.alunoId), ...e });

  let q = supabase.from('corridas_registradas').select('id, aluno_id, data, distancia_m, duracao_seg, esforco').gte('data', de).lt('data', somarUm(ate)).order('data', { ascending: true }).limit(1500);
  q = alunoId ? q.eq('aluno_id', alunoId) : q.eq('treinador_id', treinadorId);
  const r = await q;
  if (r.error) throw r.error;
  const nomes = {};
  if (!alunoId && (r.data || []).length) {
    const a = await supabase.from('alunos').select('id, nome, foto_url').eq('treinador_id', treinadorId);
    if (a.error) throw a.error;
    for (const x of a.data || []) nomes[x.id] = { nome: x.nome, fotoUrl: x.foto_url || null };
  }
  for (const c of r.data || []) {
    const dist = Number(c.distancia_m) / 1000;
    juntar({ id: `corrida:${c.id}`, dia: c.data, alunoId: c.aluno_id, ...(nomes[c.aluno_id] || {}), titulo: 'Corrida feita', detalhe: [km(dist), tempo(c.duracao_seg / 60), c.esforco ? `esforço ${c.esforco}/10` : null].filter(Boolean).join(' · '), feita: true });
  }

  // O que o plano manda correr (e ainda não foi feito): o aluno vê a semana liberada; o personal vê o plano todo do aluno.
  if (alunoId) {
    const contexto = await C.lerAluno(supabase, alunoId);
    const linha = await C.planoAtivo(supabase, alunoId);
    if (linha) {
      const v = await C.visaoDoPlano(supabase, linha, contexto, { papel, hoje, mostrarVisto: false });
      const semanas = papel === 'aluno' ? (v.semanaAtual ? [v.semanaAtual] : []) : v.plano.semanas;
      for (const s of semanas) {
        for (const x of s.sessoes) {
          if (x.feita || x.data < de || x.data > ate) continue;
          juntar({ id: `corrida:plano:${linha.id}:${x.data}`, dia: x.data, alunoId, titulo: `Corrida: ${x.nome}`, detalhe: [km(x.distanciaKm), tempo(x.duracaoMin), `semana ${s.n}`].join(' · '), planejada: true });
        }
      }
    }
  }
  return eventos;
}

module.exports = { eventosDeCorrida };
