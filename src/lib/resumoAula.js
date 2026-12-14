// Resumo de uma aula (ou de uma sessão): números e destaques tirados do ranking, sem React.
// Tudo é calculado do que o servidor já devolve (esforço, calorias, tempo, BPM e tempo em cada zona de cada aluno),
// então o resultado do fim da aula, o histórico e o card nunca ficam diferentes entre si.
import { pontosDeZonas, marcoDaTurma, marcosDaTurma, totalDaEnergia } from "./gamificacao";

const soma = (lista, f) => lista.reduce((t, x) => t + (Number(f(x)) || 0), 0);

// Totais e médias da turma inteira. `energiaConfig`: como o personal ajustou a energia da turma (ou nada: automática).
export function resumirTurma(ranking = [], aula = {}, energiaConfig) {
  const n = ranking.length;
  const zonasSeg = [0, 0, 0, 0, 0];
  ranking.forEach((r) => (r.zonasSeg || []).forEach((v, i) => { if (i < 5) zonasSeg[i] += Number(v) || 0; }));
  const totalSeg = soma(zonasSeg, (v) => v);
  const intensaSeg = zonasSeg[3] + zonasSeg[4];
  const pontos = Math.round(soma(ranking, (r) => (r.esforco != null ? r.esforco : pontosDeZonas(r.zonasSeg))));
  const comBpm = ranking.filter((r) => r.mediaBpm && r.duracaoSeg);
  const pesoBpm = soma(comBpm, (r) => r.duracaoSeg);
  const picos = ranking.map((r) => r.maxBpm).filter(Boolean);
  const zonaDominante = totalSeg > 0 ? zonasSeg.indexOf(Math.max(...zonasSeg)) + 1 : null;
  const bateram = ranking.filter((r) => r.meta?.atingida).length;
  const marcos = marcosDaTurma(n, energiaConfig);
  return {
    alunos: n,
    calorias: Math.round(soma(ranking, (r) => r.calorias)),
    xp: Math.round(soma(ranking, (r) => r.xp)),
    pontos,
    duracaoMediaSeg: n ? Math.round(soma(ranking, (r) => r.duracaoSeg) / n) : 0,
    mediaBpm: pesoBpm ? Math.round(soma(comBpm, (r) => r.mediaBpm * r.duracaoSeg) / pesoBpm) : null,
    picoBpm: picos.length ? Math.max(...picos) : null,
    zonasSeg,
    zonaDominante,
    intensaSeg,
    intensaPct: totalSeg > 0 ? Math.round((intensaSeg / totalSeg) * 100) : 0,
    temMeta: !!aula.meta,
    bateram,
    bateramPct: n ? Math.round((bateram / n) * 100) : 0,
    energia: { pontos, ...marcoDaTurma(pontos, marcos), marcos, total: totalDaEnergia(n, energiaConfig) },
  };
}

// Destaques da aula: quem foi melhor em cada coisa. Só entra o que alguém realmente fez (valor maior que zero).
// Devolve [{ id, titulo, aluno, valor, detalhe }] sem repetir categoria.
export function destaquesDaAula(ranking = []) {
  const melhor = (f) => ranking.reduce((m, r) => ((Number(f(r)) || 0) > (m ? Number(f(m)) || 0 : 0) ? r : m), null);
  const lista = [];
  const xp = ranking[0] && ranking[0].xp > 0 ? ranking[0] : null;
  if (xp) lista.push({ id: "xp", titulo: "Destaque da aula", aluno: xp, valor: `${xp.xp} XP` });
  const kcal = melhor((r) => r.calorias);
  if (kcal) lista.push({ id: "kcal", titulo: "Mais calorias", aluno: kcal, valor: `${Math.round(kcal.calorias)} kcal` });
  const intensa = melhor((r) => (r.zonasSeg?.[3] || 0) + (r.zonasSeg?.[4] || 0));
  if (intensa) lista.push({ id: "intensa", titulo: "Mais tempo em zona intensa", aluno: intensa, valor: `${Math.round((((intensa.zonasSeg[3] || 0) + (intensa.zonasSeg[4] || 0)) / 60) * 10) / 10} min`.replace(".", ",") });
  const pico = melhor((r) => r.maxBpm);
  if (pico) lista.push({ id: "pico", titulo: "Maior pico de batimento", aluno: pico, valor: `${pico.maxBpm} bpm` });
  const esforco = melhor((r) => r.esforco);
  if (esforco && (!xp || esforco.alunoId !== xp.alunoId)) lista.push({ id: "esforco", titulo: "Mais pontos de esforço", aluno: esforco, valor: `${Math.round(esforco.esforco)} pts` });
  return lista;
}

// Números a mais de uma sessão (cardio, treino medido ou a parte de um aluno na aula), a partir do que o bracelete mediu.
// `s`: { calories, avgBpm, maxBpm, durationSec, zonasSeg, fcMax }.
export function metricasDaSessao(s = {}) {
  const zonas = Array.isArray(s.zonasSeg) ? s.zonasSeg : [0, 0, 0, 0, 0];
  const intensaSeg = (zonas[3] || 0) + (zonas[4] || 0);
  const minutos = (s.durationSec || 0) / 60;
  const itens = [{ id: "pontos", valor: String(Math.round(pontosDeZonas(zonas))), rotulo: "pts de esforço" }, { id: "intensa", valor: `${Math.round((intensaSeg / 60) * 10) / 10}`.replace(".", ","), rotulo: "min em zona intensa" }];
  if (s.avgBpm && s.fcMax) itens.push({ id: "pct", valor: `${Math.round((s.avgBpm / s.fcMax) * 100)}%`, rotulo: "da FC máx. em média" });
  else if (minutos >= 1 && s.calories) itens.push({ id: "kcalmin", valor: String(Math.round((s.calories / minutos) * 10) / 10).replace(".", ","), rotulo: "kcal por minuto" });
  return itens;
}
