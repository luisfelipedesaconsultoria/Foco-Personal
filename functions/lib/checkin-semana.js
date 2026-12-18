// Check-in de chegada da semana (o das sessões de treino: energia, sono e humor de 1 a 5, dor, água e dieta) para o gráfico
// "Rotina" do Início do aluno. Um check-in por dia (o mais recente) e a média de cada nota; o que não foi respondido fica de fora
// da média. `linhas`: treino_sessoes com iniciada_em e checkin.

const NOTAS = ['energia', 'sono', 'humor'];

function checkinsDaSemana(linhas, diaFn) {
  const porDia = new Map();
  const ordenadas = (linhas || []).filter((l) => l && l.checkin && typeof l.checkin === 'object').sort((a, b) => String(a.iniciada_em).localeCompare(String(b.iniciada_em)));
  for (const l of ordenadas) porDia.set(diaFn(l.iniciada_em), l.checkin);
  const dias = [...porDia.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, c]) => ({ data, energia: c.energia || null, sono: c.sono || null, humor: c.humor || null, dor: c.dor === true, agua: c.agua || null, dieta: c.dieta || null }));
  const medias = {};
  for (const n of NOTAS) {
    const valores = dias.map((d) => d[n]).filter((v) => Number.isFinite(v));
    medias[n] = valores.length ? Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 10) / 10 : null;
  }
  return { dias, medias };
}

module.exports = { checkinsDaSemana };
