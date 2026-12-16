// Relatórios do aluno montados em cima do que o personal e o aluno realmente registraram, cada um com a sua função:
//   - SEMANAL: como foi a semana de treino (frequência na meta, treinos feitos, volume, cargas que subiram, recordes, cardio).
//   - AVALIAÇÕES: a última avaliação física de cada modelo comparada à anterior (medidas, resultados calculados,
//     o que melhorou e o que piorou), as fotos do período e o comentário do personal.
// São funções puras: recebem os dados que as telas já carregam (resumo, sessões, progressão, avaliações) e devolvem
// um objeto pronto para a tela, para a impressão em PDF e para o card de compartilhar.

import { camposDaAvaliacao, tipoDoCampo, sentidoMelhora, linhasResultado, formatarDataBR } from "./avaliacoes";

const TZ = "America/Sao_Paulo";
const num = (n) => String(n).replace(".", ",");
const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;
const diaBR = (v) => new Date(v).toLocaleDateString("en-CA", { timeZone: TZ });
const somar = (dia, n) => {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const inicioSemana = (dia) => {
  const d = new Date(`${dia}T12:00:00Z`);
  return somar(dia, -((d.getUTCDay() + 6) % 7));
};
const curto = (dia) => new Date(`${dia}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
const ROTULOS_DIA = ["S", "T", "Q", "Q", "S", "S", "D"];

export const quilos = (v) => (v >= 1000 ? `${num(arred(v / 1000, 1))} t` : `${Math.round(v)} kg`);
export const horasMin = (min) => (min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `${min} min`);
const mais = (n, un = "") => `${n > 0 ? "+" : n < 0 ? "−" : ""}${num(Math.abs(n))}${un ? ` ${un}` : ""}`;

// ---------------------------------------------------------------------------------------------------------------
// SEMANAL
// ---------------------------------------------------------------------------------------------------------------
// resumo = /api/resumo, sessoes = /api/treino-sessoes (objeto com `sessoes`), progressao = /api/progressao.
export function relatorioSemanal({ aluno, resumo, sessoes, progressao, agora = new Date() }) {
  const s = resumo?.semana || {};
  const meta = Math.max(1, Number(aluno?.metaSemanal) || 3);
  const hoje = diaBR(agora);
  const seg = inicioSemana(hoje);
  const dom = somar(seg, 6);
  const datas = new Set(s.datasTreinadas || []);
  const dias = ROTULOS_DIA.map((rotulo, i) => {
    const d = somar(seg, i);
    return { rotulo, dia: d, treinou: datas.has(d), hoje: d === hoje };
  });
  const diasTreinados = s.diasTreinados ?? dias.filter((d) => d.treinou).length;

  // sessões de musculação da semana (as que o aluno ou o personal registraram)
  const daSemana = ((sessoes && sessoes.sessoes) || [])
    .filter((x) => {
      const d = diaBR(x.iniciadaEm);
      return d >= seg && d <= dom;
    })
    .sort((a, b) => (a.iniciadaEm < b.iniciadaEm ? -1 : 1))
    .map((x) => ({
      dia: diaBR(x.iniciadaEm),
      titulo: x.titulo || "Treino",
      series: x.seriesFeitas || 0,
      previstas: x.seriesPrevistas || 0,
      volumeKg: Math.round(x.volumeKg || 0),
      minutos: Math.round((x.duracaoSeg || 0) / 60),
      esforco: x.esforco ?? null,
      comentario: x.comentario || null,
      concluida: x.status === "concluida",
      presencial: x.registradaPor === "treinador",
    }));
  const minutos = daSemana.reduce((t, x) => t + x.minutos, 0);
  const comEsforco = daSemana.filter((x) => x.esforco);
  const esforcoMedio = comEsforco.length ? arred(comEsforco.reduce((t, x) => t + x.esforco, 0) / comEsforco.length) : null;

  // cargas que subiram: o exercício foi feito esta semana e a carga é maior que a da sessão anterior dele
  const cargas = [];
  for (const e of (progressao && progressao.exercicios) || []) {
    const lista = e.sessoes || [];
    if (lista.length < 2) continue;
    const ultima = lista[lista.length - 1];
    const anterior = lista[lista.length - 2];
    if (ultima.dia >= seg && ultima.dia <= dom && ultima.carga > anterior.carga) cargas.push({ nome: e.nome, de: anterior.carga, para: ultima.carga, delta: arred(ultima.carga - anterior.carga, 2) });
  }
  cargas.sort((a, b) => b.delta - a.delta);
  const recordes = ((progressao && progressao.recordesRecentes) || []).filter((r) => r.dia >= seg && r.dia <= dom);

  const volumeKg = s.volumeKg || 0;
  const volumeAnteriorKg = s.volumeAnteriorKg || 0;
  const volumePct = volumeAnteriorKg > 0 ? Math.round(((volumeKg - volumeAnteriorKg) / volumeAnteriorKg) * 100) : null;
  const cardio = { sessoes: s.cardioSessoes || 0, minutos: s.cardioMinutos || 0, kcal: s.cardioKcal || 0 };
  const metaBatida = diasTreinados >= meta;

  // leitura: frases curtas e honestas sobre a semana, só com o que existe
  const leitura = [];
  if (metaBatida) leitura.push(`Meta da semana batida: ${diasTreinados} de ${meta} dias de treino.`);
  else if (diasTreinados > 0) leitura.push(`${diasTreinados} de ${meta} dias de treino; ${meta - diasTreinados === 1 ? "falta 1 dia" : `faltam ${meta - diasTreinados} dias`} para a meta.`);
  else leitura.push("Ainda sem treino registrado nesta semana.");
  if (volumePct !== null && volumeKg > 0) leitura.push(volumePct === 0 ? "Volume igual ao da semana passada." : `Volume ${Math.abs(volumePct)}% ${volumePct > 0 ? "acima" : "abaixo"} da semana passada.`);
  if (cargas.length) leitura.push(`${cargas.length} ${cargas.length === 1 ? "exercício com carga maior" : "exercícios com carga maior"} que na sessão anterior.`);
  if (recordes.length) leitura.push(`${recordes.length} ${recordes.length === 1 ? "recorde pessoal" : "recordes pessoais"} na semana.`);
  if (esforcoMedio) leitura.push(`Esforço médio percebido: ${num(esforcoMedio)} de 10.`);
  const parciais = daSemana.filter((x) => !x.concluida);
  if (parciais.length) leitura.push(`${parciais.length} ${parciais.length === 1 ? "treino parcial" : "treinos parciais"}: vale ver o que travou.`);
  const comentarios = daSemana.filter((x) => x.comentario);

  return {
    tipo: "semanal",
    inicio: seg,
    fim: dom,
    rotulo: `${curto(seg)} a ${curto(dom)}`,
    meta,
    metaBatida,
    dias,
    diasTreinados,
    sequencia: resumo?.semanasSeguidas || 0,
    totalSessoes: resumo?.totalSessoes ?? 0,
    series: s.series || daSemana.reduce((t, x) => t + x.series, 0),
    volumeKg,
    volumeAnteriorKg,
    volumePct,
    minutos,
    esforcoMedio,
    sessoes: daSemana,
    cargas: cargas.slice(0, 8),
    recordes,
    cardio,
    comentarios: comentarios.map((x) => ({ dia: x.dia, titulo: x.titulo, texto: x.comentario })),
    leitura,
    vazio: diasTreinados === 0 && !daSemana.length && !cardio.sessoes,
  };
}

// Dados do card PNG do relatório semanal.
export function cartaoSemanal(rel) {
  const numeros = [{ valor: rel.volumeKg ? quilos(rel.volumeKg) : "—", rotulo: "volume" }];
  numeros.push({ valor: rel.minutos ? horasMin(rel.minutos) : String(rel.series || "—"), rotulo: rel.minutos ? "de treino" : "séries" });
  numeros.push({ valor: String(rel.cargas.length + rel.recordes.length), rotulo: "cargas que subiram" });
  return {
    titulo: "Minha semana",
    subtitulo: rel.rotulo,
    grande: `${rel.diasTreinados} de ${rel.meta}`,
    legenda: rel.metaBatida ? "Meta da semana batida" : "dias de treino na semana",
    numeros,
    barras: rel.dias.map((d) => ({ valor: d.treinou ? 1 : 0, rotulo: d.rotulo, destaque: d.treinou })),
    blocos: rel.cargas.length ? [{ titulo: "Cargas que subiram", itens: rel.cargas.slice(0, 3).map((c) => ({ rotulo: c.nome, valor: `+${num(c.delta)} kg`, bom: true })) }] : [],
    linhas: rel.leitura.slice(0, 2),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// AVALIAÇÕES
// ---------------------------------------------------------------------------------------------------------------
// avaliacoes = lista de /api/avaliacoes (qualquer ordem). Para cada modelo usado, a mais recente é comparada à anterior.
function medidasNumericas(av) {
  return camposDaAvaliacao(av).filter((c) => tipoDoCampo(c) === "numero" && typeof av.medidas?.[c.key] === "number");
}
function comparar(av, anterior) {
  return medidasNumericas(av).map((c) => {
    const v = av.medidas[c.key];
    const antes = anterior && typeof anterior.medidas?.[c.key] === "number" ? anterior.medidas[c.key] : null;
    const delta = antes === null ? null : arred(v - antes, 2);
    const sentido = sentidoMelhora(c.key);
    const bom = delta === null || delta === 0 || sentido === "neutro" ? null : sentido === "menor" ? delta < 0 : delta > 0;
    return { chave: c.key, rotulo: c.label, unidade: c.unit || "", valor: v, antes, delta, bom, texto: `${num(v)}${c.unit ? ` ${c.unit}` : ""}` };
  });
}

export function relatorioAvaliacoes({ avaliacoes }) {
  const lista = (avaliacoes || []).slice().sort((a, b) => (a.data === b.data ? (a.criadoEm < b.criadoEm ? 1 : -1) : a.data < b.data ? 1 : -1));
  const porModelo = new Map();
  for (const av of lista) {
    if (!porModelo.has(av.tipo)) porModelo.set(av.tipo, []);
    porModelo.get(av.tipo).push(av);
  }
  const blocos = [...porModelo.values()]
    .map((avs) => {
      const [atual, anterior] = avs;
      const linhas = comparar(atual, anterior || null);
      const escalas = camposDaAvaliacao(atual)
        .filter((c) => tipoDoCampo(c) === "escala" && atual.medidas?.[c.key] !== undefined)
        .map((c) => ({ rotulo: c.label, texto: `${atual.medidas[c.key]} de 5` }));
      return {
        tipo: atual.tipo,
        nome: atual.nomeModelo || "Avaliação",
        id: atual.id,
        data: atual.data,
        dataTexto: formatarDataBR(atual.data),
        anteriorData: anterior ? anterior.data : null,
        anteriorTexto: anterior ? formatarDataBR(anterior.data) : null,
        dias: anterior ? Math.round((Date.parse(`${atual.data}T12:00:00Z`) - Date.parse(`${anterior.data}T12:00:00Z`)) / 86400000) : null,
        linhas,
        resultado: linhasResultado(atual.resultado).filter((l) => l.rotulo !== "Aviso"),
        escalas,
        observacoes: atual.observacoes || null,
        comentario: atual.comentarioTreinador || null,
        fotos: (atual.fotos || []).filter((f) => f.url),
        origem: atual.origem,
        quantidade: avs.length,
      };
    })
    .sort((a, b) => (a.data < b.data ? 1 : -1));
  const todas = blocos.flatMap((b) => b.linhas);
  const melhoraram = todas.filter((l) => l.bom === true);
  const pioraram = todas.filter((l) => l.bom === false);
  const mudaram = todas.filter((l) => l.delta !== null && l.delta !== 0);
  const leitura = [];
  if (blocos[0]) leitura.push(`Última avaliação: ${blocos[0].nome}, em ${blocos[0].dataTexto}.`);
  if (melhoraram.length) leitura.push(`${melhoraram.length} ${melhoraram.length === 1 ? "indicador melhorou" : "indicadores melhoraram"}: ${melhoraram.slice(0, 3).map((l) => l.rotulo.toLowerCase()).join(", ")}.`);
  if (pioraram.length) leitura.push(`${pioraram.length} ${pioraram.length === 1 ? "indicador pede atenção" : "indicadores pedem atenção"}: ${pioraram.slice(0, 3).map((l) => l.rotulo.toLowerCase()).join(", ")}.`);
  if (!mudaram.length && blocos.some((b) => b.anteriorData)) leitura.push("Medidas estáveis desde a avaliação anterior.");
  if (blocos.length && !blocos.some((b) => b.anteriorData)) leitura.push("Primeira avaliação registrada: as comparações começam na próxima.");
  return { tipo: "avaliacoes", blocos, melhoraram, pioraram, mudaram, leitura, total: lista.length, vazio: !lista.length };
}

// Dados do card PNG da avaliação (o bloco escolhido, ou o mais recente).
export function cartaoAvaliacao(rel, bloco) {
  const b = bloco || rel.blocos[0];
  if (!b) return null;
  const destaque = b.resultado[0] ? { rotulo: b.resultado[0].rotulo, valor: String(b.resultado[0].valor) } : b.linhas[0] ? { rotulo: b.linhas[0].rotulo, valor: b.linhas[0].texto } : null;
  return {
    titulo: b.nome,
    subtitulo: b.anteriorTexto ? `${b.dataTexto}, comparada à de ${b.anteriorTexto}` : b.dataTexto,
    destaque,
    linhas: b.linhas.map((l) => ({ rotulo: l.rotulo, valor: l.texto, delta: l.delta, bom: l.bom })),
  };
}

// Dados do card PNG do relatório consolidado de avaliações (todos os modelos).
export function cartaoAvaliacoesResumo(rel) {
  const b = rel.blocos[0];
  const destaques = rel.mudaram
    .slice()
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta))
    .slice(0, 4)
    .map((l) => ({ rotulo: l.rotulo, valor: `${mais(l.delta, l.unidade)}`, bom: l.bom }));
  return {
    titulo: "Minhas avaliações",
    subtitulo: b ? `Última em ${b.dataTexto}` : "",
    grande: String(rel.mudaram.length ? rel.melhoraram.length : rel.total),
    legenda: rel.mudaram.length ? (rel.melhoraram.length === 1 ? "indicador melhorou" : "indicadores melhoraram") : rel.total === 1 ? "avaliação registrada" : "avaliações registradas",
    numeros: [
      { valor: String(rel.total), rotulo: rel.total === 1 ? "avaliação" : "avaliações" },
      { valor: String(rel.mudaram.length), rotulo: "medidas mudaram" },
      { valor: String(rel.pioraram.length), rotulo: "pedem atenção" },
    ],
    barras: [],
    blocos: destaques.length ? [{ titulo: "O que mais mudou", itens: destaques }] : [],
    linhas: rel.leitura.slice(0, 2),
  };
}
