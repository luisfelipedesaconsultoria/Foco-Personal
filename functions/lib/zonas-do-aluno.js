// As zonas de corrida de um aluno, prontas: lê a referência digitada pelo personal e o último teste de campo e faz a conta (lib/zonas-corrida.js).
// Usada pela tela de zonas e pelo plano de corrida (que puxa o ritmo e a FC de cada zona para dentro de cada treino).

const { historicoTestes } = require('./sessoes');
const { fcMaxDoAluno } = require('./idade');
const { NOMES_DOS_TESTES, calcular } = require('./zonas-corrida');

// O resultado mais recente de cada teste de campo: [{ nome, data, valor }].
async function resultadosDeCampo(supabase, alunoId) {
  const { testes } = await historicoTestes(supabase, alunoId);
  const saida = [];
  for (const t of testes) {
    if (!NOMES_DOS_TESTES.includes(t.nome) || !t.pontos.length) continue;
    const ponto = [...t.pontos].sort((a, b) => String(b.data).localeCompare(String(a.data)))[0];
    const s = ponto.series && ponto.series[0];
    const valor = s ? (s.valor != null ? Number(s.valor) : Number(s.reps)) : null;
    if (valor) saida.push({ nome: t.nome, data: String(ponto.data).slice(0, 10), valor });
  }
  return saida;
}

async function lerReferencia(supabase, alunoId) {
  const { data, error } = await supabase.from('corrida_referencia').select('vam_kmh, vo2_max, fc_repouso').eq('aluno_id', alunoId).maybeSingle();
  if (error) throw error;
  return { vamKmh: data && data.vam_kmh != null ? Number(data.vam_kmh) : null, vo2Max: data && data.vo2_max != null ? Number(data.vo2_max) : null, fcRepouso: data ? data.fc_repouso : null };
}

// `aluno`: { id, fc_max, idade, data_nascimento }. Devolve { zonas, vam, vo2, outras, fc, manual, testes }.
async function montarZonasDoAluno(supabase, aluno) {
  const [ref, testes] = await Promise.all([lerReferencia(supabase, aluno.id), resultadosDeCampo(supabase, aluno.id)]);
  const fc = fcMaxDoAluno(aluno);
  const r = calcular({ fcMax: fc.fcMaxEfetiva, fcMaxOrigem: fc.fcMax ? 'medida' : fc.fcMaxAuto ? 'idade' : null, fcRepouso: ref.fcRepouso, manual: { vamKmh: ref.vamKmh, vo2Max: ref.vo2Max }, testes });
  return { ...r, manual: ref, testes };
}

module.exports = { resultadosDeCampo, lerReferencia, montarZonasDoAluno };
