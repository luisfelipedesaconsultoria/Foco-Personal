// Contas do painel ao vivo, sem React: zona, alerta, sinal e acúmulo do tempo em cada zona.
import { getHRZone, estimateMaxHR } from "./calorieCalc";
import { pontosDeZonas, xpAoVivo } from "./gamificacao";

export const SEM_SINAL_MS = 10000; // sem leitura há mais de 10 s = "sem sinal"
export const LIMITE_ALERTA = 0.92; // acima de 92% da FC máxima = alerta

// Índice da zona (0 a 4) para um BPM, ou -1 abaixo de 50% da FC máxima (não conta).
export function indiceDaZona(bpm, fcMax) {
  const pct = (bpm / fcMax) * 100;
  return pct >= 90 ? 4 : pct >= 80 ? 3 : pct >= 70 ? 2 : pct >= 60 ? 1 : pct >= 50 ? 0 : -1;
}

// Soma `dt` segundos na zona do BPM (altera o vetor recebido).
export function somarNaZona(zonasSeg, bpm, fcMax, dt) {
  const z = indiceDaZona(bpm, fcMax);
  if (z >= 0 && dt > 0) zonasSeg[z] += dt;
  return zonasSeg;
}

// Normaliza um participante (bracelete deste aparelho ou aluno da sala) e calcula zona, % da FC máxima, alerta, sinal e pontos.
export function interpretar(p, agora, naAula = true) {
  const fcMax = p.fcMax || estimateMaxHR(p.idade);
  const semLeitura = p.fonte === "entrada" || !p.bpm;
  const semSinal = semLeitura || (p.ts ? agora - p.ts > SEM_SINAL_MS : false);
  const pct = !semSinal && fcMax ? p.bpm / fcMax : 0;
  const zonasSeg = p.zonasSeg || [0, 0, 0, 0, 0];
  const { pontos, xp } = xpAoVivo({ zonasSeg, elapsedSec: p.elapsedSec || 0, naAula });
  return {
    ...p,
    fcMax,
    semSinal,
    aguardando: semLeitura,
    pct,
    zonasSeg,
    pontos,
    xp,
    pontosExatos: pontosDeZonas(zonasSeg),
    zona: semSinal ? null : getHRZone(p.bpm, fcMax),
    alerta: !semSinal && pct >= LIMITE_ALERTA,
  };
}

// Ranking da aula: mais XP primeiro; empate fica com quem tem sinal e depois por nome. Cada item ganha `posicao`.
export function classificar(lista) {
  const ordenada = [...lista].sort((a, b) => b.xp - a.xp || Number(a.semSinal) - Number(b.semSinal) || String(a.nome).localeCompare(String(b.nome)));
  let pos = 0;
  return ordenada.map((p, i) => {
    if (i === 0 || p.xp !== ordenada[i - 1].xp) pos = i + 1;
    return { ...p, posicao: p.xp > 0 ? pos : 0 }; // sem pontos ainda: sem medalha
  });
}

// Totais da turma para o cabeçalho e o telão.
export function totaisDaTurma(lista) {
  return {
    presentes: lista.length,
    ativos: lista.filter((p) => !p.semSinal).length,
    calorias: lista.reduce((t, p) => t + (p.calorias || 0), 0),
    pontos: lista.reduce((t, p) => t + p.pontos, 0),
    xp: lista.reduce((t, p) => t + p.xp, 0),
    alertas: lista.filter((p) => p.alerta).length,
  };
}

export const mmss = (seg) => {
  const s = Math.max(0, Math.round(seg || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
};
