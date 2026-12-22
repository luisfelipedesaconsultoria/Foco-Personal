// Desempenho da corrida: o que o aluno fez de verdade, pronto para o gráfico e para a leitura rápida.
// Contas puras sobre as corridas registradas e o plano ativo (sem banco): lib/corrida.js busca os dados e chama aqui.
//   semanas   km corridos em cada uma das últimas 8 semanas (segunda a domingo), com o previsto quando há plano
//   corridas  as últimas 20 corridas, da mais antiga à mais nova: ritmo (s/km) e FC média
//   plano     o que já foi cumprido do plano ativo, semana a semana (km feitos contra km previstos)
//   marcas    totais, maior distância, melhor ritmo e a estimativa de 5 km e 10 km (fórmula de Riegel, 1981: T2 = T1 x (D2/D1)^1,06)

const { somar, segundaDe } = require('./corrida-plano');
const { indiceDaData, resumoDaSemana } = require('./corrida-carga');

const SEMANAS = 8;
const ULTIMAS = 20;
const MIN_KM_MARCA = 3; // a melhor marca só vale em corridas de 3 km ou mais: um tiro de 400 m não diz o ritmo de ninguém
const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;
const km = (r) => Number(r.distancia_m) / 1000;
const ritmoSegKm = (r) => Math.round(Number(r.duracao_seg) / km(r));
const mesclar = (arr) => arr.filter((v) => Number.isFinite(v));

function semanasRecentes(registros, plano, hoje) {
  const atual = segundaDe(hoje);
  const lista = [];
  for (let i = SEMANAS - 1; i >= 0; i -= 1) {
    const inicio = somar(atual, -7 * i);
    const fim = somar(inicio, 6);
    const da = registros.filter((r) => r.data >= inicio && r.data <= fim);
    let previstoKm = null;
    if (plano) {
      const idx = plano.semanas.findIndex((s) => s.inicio === inicio);
      if (idx >= 0) previstoKm = arred(resumoDaSemana(plano, idx, registros).previstoKm);
    }
    lista.push({ inicio, km: arred(da.reduce((t, r) => t + km(r), 0)), corridas: da.length, previstoKm });
  }
  return lista;
}

function doPlano(plano, registros, hoje) {
  if (!plano) return null;
  const bruto = indiceDaData(plano, hoje);
  if (bruto < 0) return { semanaAtual: 0, total: plano.semanas.length, semanas: [], previstoKm: 0, feitoKm: 0, aderencia: null, sessoesFeitas: 0, sessoesPrevistas: 0, prova: plano.prova || null };
  const ate = Math.min(bruto, plano.semanas.length - 1);
  const semanas = [];
  let sessoesFeitas = 0;
  let sessoesPrevistas = 0;
  for (let i = 0; i <= ate; i += 1) {
    const r = resumoDaSemana(plano, i, registros);
    semanas.push({ n: r.n, previstoKm: r.previstoKm, feitoKm: r.feitoKm, aderencia: r.aderencia });
    sessoesFeitas += Math.min(r.corridas, r.sessoesPrevistas);
    sessoesPrevistas += r.sessoesPrevistas;
  }
  const previstoKm = arred(semanas.reduce((t, s) => t + s.previstoKm, 0));
  const feitoKm = arred(semanas.reduce((t, s) => t + s.feitoKm, 0));
  return {
    semanaAtual: ate + 1,
    total: plano.semanas.length,
    semanas,
    previstoKm,
    feitoKm,
    aderencia: previstoKm > 0 ? arred(feitoKm / previstoKm, 2) : null,
    sessoesFeitas,
    sessoesPrevistas,
    prova: plano.prova || null,
  };
}

function marcasDe(registros) {
  if (!registros.length) return null;
  const longas = registros.filter((r) => km(r) >= MIN_KM_MARCA);
  const maior = registros.reduce((a, b) => (km(b) > km(a) ? b : a));
  const melhor = longas.length ? longas.reduce((a, b) => (ritmoSegKm(b) < ritmoSegKm(a) ? b : a)) : null;
  const estimar = (distKm) => (melhor ? Math.round(Number(melhor.duracao_seg) * (distKm / km(melhor)) ** 1.06) : null);
  return {
    totalKm: arred(registros.reduce((t, r) => t + km(r), 0)),
    corridas: registros.length,
    maiorKm: arred(km(maior)),
    maiorData: maior.data,
    melhorRitmo: melhor ? { segKm: ritmoSegKm(melhor), km: arred(km(melhor)), data: melhor.data } : null,
    estimativas: melhor ? { k5: estimar(5), k10: estimar(10), baseKm: arred(km(melhor)) } : null,
  };
}

// `registros`: linhas de corridas_registradas (qualquer ordem); `plano`: o plano ativo (ou null).
function montarDesempenho({ registros, plano = null, hoje }) {
  const todos = (registros || []).filter((r) => Number(r.distancia_m) > 0 && Number(r.duracao_seg) > 0);
  const ordenados = [...todos].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  const corridas = ordenados.slice(-ULTIMAS).map((r) => ({
    data: r.data,
    km: arred(km(r), 2),
    ritmoSegKm: ritmoSegKm(r),
    fcMedia: Number.isFinite(Number(r.fc_media)) && Number(r.fc_media) > 0 ? Math.round(Number(r.fc_media)) : null,
  }));
  const semanas = semanasRecentes(ordenados, plano, hoje);
  const ritmos = mesclar(corridas.map((c) => c.ritmoSegKm));
  return {
    tem: ordenados.length > 0 || !!plano,
    semanas,
    corridas,
    ritmoMedioSegKm: ritmos.length ? Math.round(ritmos.reduce((a, b) => a + b, 0) / ritmos.length) : null,
    plano: doPlano(plano, ordenados, hoje),
    marcas: marcasDe(ordenados),
  };
}

module.exports = { montarDesempenho };
