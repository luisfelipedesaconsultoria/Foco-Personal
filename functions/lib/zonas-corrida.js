// Zonas de corrida (Z1 a Z5) por ritmo e por frequência cardíaca, e estimativa de VO2 máx. Contas puras, sem banco.
//
// Frequência cardíaca: % da FC máxima, as mesmas faixas que o cardio do app já usa (lib/cardio.js): Z1 50-60, Z2 60-70, Z3 70-80, Z4 80-90, Z5 90+.
// Ritmo: % da VAM (velocidade aeróbica máxima, a velocidade em que o VO2 máx é atingido): Z1 até 70, Z2 70-80, Z3 80-88, Z4 88-95, Z5 95-105.
//   É uma divisão prática (a velocidade de 10 km costuma ficar perto de 90-93% da VAM). Serve de guia, não de limite fisiológico exato.
//
// De onde vem a VAM (a que o personal digitar vale mais; depois, o teste de campo mais recente):
//   - Cooper 12 min: distância / 12 min (a velocidade média do teste fica perto da VAM).
//   - Corrida de 2 km ou de 5 km: VDOT de Daniels e Gilbert (1979) e a velocidade em que o VO2 do VDOT é atingido.
// VO2 máx (ml/kg/min), do mais direto ao mais indireto:
//   - Informado pelo personal (medido em laboratório ou esteira).
//   - Cooper: (distância - 504,9) / 44,73 (Cooper, 1968).
//   - 2 km e 5 km: o VDOT de Daniels e Gilbert (1979).
//   - Yo-Yo IR1: 0,0084 x distância + 36,4 (Bangsbo e cols., 2008).
//   - VAM informada: 3,5 x VAM em km/h (custo da corrida de Léger e Mercier, 1984).
//   - Só com a FC de repouso: 15,3 x FC máxima / FC de repouso (Uth e cols., 2004); a mais grosseira, só entra quando não há nada melhor.

const FC_FAIXAS = [[50, 60], [60, 70], [70, 80], [80, 90], [90, 100]];
const VAM_FAIXAS = [[null, 0.70], [0.70, 0.80], [0.80, 0.88], [0.88, 0.95], [0.95, 1.05]];
// Os nomes batem com as zonas do cardio do app (Recuperação, Leve, Moderada, Intensa, Máxima); o apelido diz para que serve na corrida.
const NOMES = [
  ['Recuperação', 'Recuperação ativa', 'Muito leve, dá para conversar sem esforço. Dia seguinte ao treino forte e aquecimento.'],
  ['Leve', 'Base aeróbica', 'Confortável, ainda dá para conversar. A maior parte dos treinos fica aqui.'],
  ['Moderada', 'Ritmo de maratona', 'Firme e controlado, só frases curtas. Corridas progressivas e ritmo de prova longa.'],
  ['Intensa', 'Limiar', 'Forte e sustentado, só palavras soltas. Ritmo de 10 km e treinos de limiar.'],
  ['Máxima', 'VO2 máx.', 'Muito forte, só por poucos minutos. Tiros e intervalados longos.'],
];

const TESTES_DE_CAMPO = {
  'Teste de Cooper: corrida de 12 minutos (metros)': { tipo: 'cooper', min: 500, max: 5000, curto: 'Cooper 12 min' },
  'Corrida de 2.000 m: tempo (segundos)': { tipo: 'prova', distM: 2000, min: 360, max: 1500, curto: 'Corrida de 2 km' },
  'Corrida de 5 km: tempo (minutos)': { tipo: 'prova', distM: 5000, min: 12, max: 70, curto: 'Corrida de 5 km' },
  'Yo-Yo IR1: distância total (metros)': { tipo: 'yoyo', min: 40, max: 4000, curto: 'Yo-Yo IR1' },
};
const NOMES_DOS_TESTES = Object.keys(TESTES_DE_CAMPO);

const LIMITES = { vamKmh: [6, 30], vo2Max: [15, 95], fcRepouso: [30, 120] };

const arred = (n, casas = 1) => Math.round(n * 10 ** casas) / 10 ** casas;

// VDOT (Daniels e Gilbert): VO2 de corrida dividido pela fração do VO2 máx que se sustenta durante a prova. Distância em metros, tempo em minutos.
function vdotDaProva(distM, minutos) {
  if (!(distM > 0) || !(minutos > 0)) return null;
  const v = distM / minutos;
  const vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v;
  const fracao = 0.8 + 0.1894393 * Math.exp(-0.012778 * minutos) + 0.2989558 * Math.exp(-0.1932605 * minutos);
  return vo2 / fracao;
}
// Velocidade (km/h) em que o consumo de oxigênio da corrida chega ao VO2 informado (a VAM de quem tem esse VO2 máx).
function vamDoVo2(vo2) {
  const a = 0.000104;
  const b = 0.182258;
  const c = -(4.6 + vo2);
  const v = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); // m/min
  return (v * 60) / 1000;
}

// O que um resultado de teste de campo diz: { vamKmh?, vo2 } ou null se o valor não vale.
function leituraDoTeste(nome, valor) {
  const def = TESTES_DE_CAMPO[nome];
  const v = Number(valor);
  if (!def || !Number.isFinite(v) || v < def.min || v > def.max) return null;
  if (def.tipo === 'cooper') return { vamKmh: arred(v / 200), vo2: arred((v - 504.9) / 44.73) };
  if (def.tipo === 'yoyo') return { vo2: arred(0.0084 * v + 36.4) };
  const minutos = nome.includes('(segundos)') ? v / 60 : v;
  const vdot = vdotDaProva(def.distM, minutos);
  return vdot ? { vamKmh: arred(vamDoVo2(vdot)), vo2: arred(vdot) } : null;
}

// Faixas de FC (bpm) pela FC máxima; null sem FC máxima.
function zonasDeFc(fcMax) {
  const m = Number(fcMax);
  if (!(m > 0)) return null;
  return FC_FAIXAS.map(([a, b]) => ({ min: Math.round((m * a) / 100), max: Math.round((m * b) / 100), pctMin: a, pctMax: b }));
}
// Faixas de ritmo (segundos por km) pela VAM; null sem VAM. "maisRapido" é o limite de cima da zona; Z1 não tem limite lento.
function zonasDeRitmo(vamKmh) {
  const v = Number(vamKmh);
  if (!(v > 0)) return null;
  const pace = (f) => Math.round(3600 / (v * f));
  return VAM_FAIXAS.map(([a, b]) => ({ maisRapido: pace(b), maisLento: a === null ? null : pace(a), pctMin: a === null ? null : Math.round(a * 100), pctMax: Math.round(b * 100), kmhMin: a === null ? null : arred(v * a), kmhMax: arred(v * b) }));
}

// Tudo junto, na ordem Z1 a Z5.
function montarZonas({ vamKmh, fcMax }) {
  const fc = zonasDeFc(fcMax);
  const ritmo = zonasDeRitmo(vamKmh);
  return NOMES.map(([nome, apelido, para], i) => ({ zona: i + 1, nome, apelido, para, fc: fc ? fc[i] : null, ritmo: ritmo ? ritmo[i] : null }));
}

// Lê e valida o que o personal digitou: { vamKmh, vo2Max, fcRepouso }, cada um número no limite ou null (apaga). Devolve { valor } ou { erro }.
function lerManual(corpo) {
  const rotulos = { vamKmh: 'VAM (km/h)', vo2Max: 'VO2 máx.', fcRepouso: 'FC de repouso' };
  const valor = {};
  for (const campo of Object.keys(LIMITES)) {
    const bruto = corpo ? corpo[campo] : undefined;
    if (bruto === undefined || bruto === null || bruto === '') { valor[campo] = null; continue; }
    const n = Number(String(bruto).replace(',', '.'));
    const [min, max] = LIMITES[campo];
    if (!Number.isFinite(n) || n < min || n > max) return { erro: `${rotulos[campo]} deve ficar entre ${min} e ${max}.` };
    valor[campo] = campo === 'fcRepouso' ? Math.round(n) : arred(n);
  }
  return { valor };
}

// A conta toda do aluno.
//   entrada: { fcMax (efetiva), fcMaxOrigem ('medida'|'idade'|null), fcRepouso, manual: { vamKmh, vo2Max }, testes: [{ nome, data, valor }] (o resultado mais recente de cada teste) }
// Devolve { zonas, vam: { kmh, origem, detalhe, data }|null, vo2: { valor, origem, detalhe, data }|null, outras: [{ valor, origem, detalhe }], fc: { max, origem, repouso }, testesUsaveis }.
function calcular({ fcMax, fcMaxOrigem = null, fcRepouso = null, manual = {}, testes = [] }) {
  const lidos = [];
  for (const t of testes) {
    const l = leituraDoTeste(t.nome, t.valor);
    if (l) lidos.push({ ...l, nome: t.nome, data: t.data || null, curto: TESTES_DE_CAMPO[t.nome].curto });
  }
  lidos.sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
  const comVam = lidos.find((l) => l.vamKmh);

  let vam = null;
  if (manual.vamKmh) vam = { kmh: manual.vamKmh, origem: 'manual', detalhe: 'Informada pelo personal', data: null };
  else if (comVam) vam = { kmh: comVam.vamKmh, origem: 'teste', detalhe: comVam.curto, data: comVam.data };

  const candidatos = [];
  if (manual.vo2Max) candidatos.push({ valor: manual.vo2Max, origem: 'manual', detalhe: 'Informado pelo personal (medido)', data: null });
  for (const l of lidos) candidatos.push({ valor: l.vo2, origem: 'teste', detalhe: l.curto, data: l.data });
  if (manual.vamKmh) candidatos.push({ valor: arred(3.5 * manual.vamKmh), origem: 'vam', detalhe: 'Pela VAM informada (3,5 x VAM)', data: null });
  if (fcMax && fcRepouso) candidatos.push({ valor: arred((15.3 * fcMax) / fcRepouso), origem: 'repouso', detalhe: 'Pela FC de repouso (aproximado)', data: null });

  // O de cima vale; os outros ficam como comparação (sem repetir o mesmo método e sem passar de 3).
  const vistos = new Set();
  const unicos = candidatos.filter((c) => (vistos.has(c.detalhe) ? false : vistos.add(c.detalhe)));
  const [vo2, ...outras] = unicos;

  return {
    zonas: montarZonas({ vamKmh: vam ? vam.kmh : null, fcMax }),
    vam,
    vo2: vo2 || null,
    outras: outras.slice(0, 3),
    fc: { max: fcMax || null, origem: fcMaxOrigem, repouso: fcRepouso || null },
  };
}

module.exports = { FC_FAIXAS, VAM_FAIXAS, NOMES, TESTES_DE_CAMPO, NOMES_DOS_TESTES, LIMITES, vdotDaProva, vamDoVo2, leituraDoTeste, zonasDeFc, zonasDeRitmo, montarZonas, lerManual, calcular };
