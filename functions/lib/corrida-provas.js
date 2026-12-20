// Provas de corrida de rua contempladas pelo motor de prescrição: 5 km, 10 km, 15 km, 21 km, 30 km, 42 km, 55 km e ultramaratona.
// Cada prova tem o que o plano precisa saber: duração, volume de pico por nível, longão máximo, polimento e em que zona de ritmo se corre.
// Números de partida (faixas usuais de planos de Daniels, Pfitzinger e Higdon); servem de guia e o personal pode ajustar o plano.
//
// Referências: Daniels, "Daniels' Running Formula" (3a ed., 2014): limites por sessão de limiar, intervalado e repetição;
//   Seiler, 2010 (distribuição de intensidade); Bosquet e cols., 2007 (polimento: reduzir 41-60% do volume mantendo a intensidade);
//   Nielsen e cols., 2014 e Buist e cols., 2008 (aumento brusco de volume e lesão); Riegel, 1981 (previsão de tempo entre distâncias).

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];

// fracVam: fração da VAM em que a prova costuma ser corrida (para prever o tempo e escolher a zona de ritmo de prova).
// zonaProva: zona (1 a 5) do ritmo de prova. semanas: [mínimo, ideal, máximo]. pico/longao: km por nível. taper: semanas de polimento (a última é a da prova).
const PROVAS = {
  '5k': { id: '5k', nome: '5 km', km: 5, semanas: [8, 10, 12], pico: { iniciante: 22, intermediario: 38, avancado: 55 }, picoMin: 14, entradaKm: 8, longao: { iniciante: 9, intermediario: 13, avancado: 16 }, longaoMaxMin: 100, taper: 1, fracVam: 0.95, zonaProva: 5, idadeMin: 12 },
  '10k': { id: '10k', nome: '10 km', km: 10, semanas: [10, 12, 14], pico: { iniciante: 30, intermediario: 48, avancado: 68 }, picoMin: 22, entradaKm: 14, longao: { iniciante: 13, intermediario: 18, avancado: 22 }, longaoMaxMin: 120, taper: 1, fracVam: 0.91, zonaProva: 4, idadeMin: 14 },
  '15k': { id: '15k', nome: '15 km', km: 15, semanas: [10, 12, 14], pico: { iniciante: 36, intermediario: 55, avancado: 75 }, picoMin: 28, entradaKm: 18, longao: { iniciante: 16, intermediario: 21, avancado: 25 }, longaoMaxMin: 135, taper: 2, fracVam: 0.89, zonaProva: 4, idadeMin: 16 },
  '21k': { id: '21k', nome: '21 km (meia maratona)', km: 21.1, semanas: [12, 14, 16], pico: { iniciante: 42, intermediario: 62, avancado: 85 }, picoMin: 34, entradaKm: 22, longao: { iniciante: 19, intermediario: 24, avancado: 28 }, longaoMaxMin: 150, taper: 2, fracVam: 0.86, zonaProva: 3, idadeMin: 16 },
  '30k': { id: '30k', nome: '30 km', km: 30, semanas: [14, 16, 18], pico: { iniciante: 50, intermediario: 72, avancado: 95 }, picoMin: 42, entradaKm: 30, longao: { iniciante: 24, intermediario: 29, avancado: 33 }, longaoMaxMin: 180, taper: 2, fracVam: 0.82, zonaProva: 3, idadeMin: 18 },
  '42k': { id: '42k', nome: '42 km (maratona)', km: 42.195, semanas: [16, 18, 20], pico: { iniciante: 56, intermediario: 80, avancado: 110 }, picoMin: 50, entradaKm: 38, longao: { iniciante: 29, intermediario: 33, avancado: 36 }, longaoMaxMin: 210, taper: 3, fracVam: 0.78, zonaProva: 3, idadeMin: 18 },
  '55k': { id: '55k', nome: '55 km', km: 55, semanas: [18, 20, 24], pico: { iniciante: 66, intermediario: 90, avancado: 118 }, picoMin: 60, entradaKm: 48, longao: { iniciante: 32, intermediario: 36, avancado: 40 }, longaoMaxMin: 270, taper: 3, fracVam: 0.68, zonaProva: 2, idadeMin: 18 },
  ultra: { id: 'ultra', nome: 'Ultramaratona', km: 80, semanas: [20, 24, 30], pico: { iniciante: 60, intermediario: 82, avancado: 110 }, picoMin: 68, entradaKm: 55, longao: { iniciante: 34, intermediario: 40, avancado: 46 }, longaoMaxMin: 360, taper: 3, fracVam: 0.6, zonaProva: 2, idadeMin: 18 },
};
const IDS = Object.keys(PROVAS);
const ORDEM = IDS; // do menor para o maior: serve para sugerir a prova menor quando a pedida não é viável

const ULTRA_KM = { min: 56, max: 330, padrao: 80 };
// Duração do plano: o personal escolhe qualquer número de semanas de 8 a 30, para qualquer prova. `semanas[0]` da prova é o mínimo RECOMENDADO:
// abaixo dele o plano sai igual, mas com aviso de que o tempo é curto para essa prova.
const SEMANAS = { min: 8, max: 30 };

// Distância da prova em km (a ultra é escolhida pelo personal).
const distanciaDa = (prova, ultraKm) => (prova === 'ultra' ? Math.min(ULTRA_KM.max, Math.max(ULTRA_KM.min, Number(ultraKm) || ULTRA_KM.padrao)) : PROVAS[prova].km);

// Pico de volume e longão da prova nesse nível; na ultra, escalam com a distância (80 km é a referência).
function metasDaProva(prova, nivel, ultraKm) {
  const p = PROVAS[prova];
  const esc = prova === 'ultra' ? Math.min(1.3, Math.max(0.75, distanciaDa(prova, ultraKm) / 80)) : 1;
  return { picoKm: Math.round(p.pico[nivel] * esc), longaoKm: Math.round(p.longao[nivel] * Math.min(1.2, esc)) };
}

// Previsão de tempo (min) da prova para quem tem essa VAM (km/h). Sem VAM, null.
const previsaoMin = (prova, vamKmh, ultraKm) => (vamKmh > 0 ? Math.round((distanciaDa(prova, ultraKm) / (vamKmh * PROVAS[prova].fracVam)) * 60) : null);

// Riegel (1981): tempo em outra distância a partir de uma prova recente. t2 = t1 x (d2 / d1)^1,06.
const riegel = (minutos, deKm, paraKm) => (minutos > 0 && deKm > 0 && paraKm > 0 ? minutos * (paraKm / deKm) ** 1.06 : null);

// Ritmo de prova (segundos por km) a partir de um tempo-alvo em minutos.
const ritmoDoAlvo = (alvoMin, km) => (alvoMin > 0 && km > 0 ? Math.round((alvoMin * 60) / km) : null);

module.exports = { NIVEIS, PROVAS, IDS, ORDEM, ULTRA_KM, SEMANAS, distanciaDa, metasDaProva, previsaoMin, riegel, ritmoDoAlvo };
