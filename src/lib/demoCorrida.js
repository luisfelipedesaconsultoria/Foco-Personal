// Plano de corrida e treinos para revisar na demonstração. A conta toda é do servidor (functions/lib/corrida-plano.js);
// aqui ficam só valores prontos (src/lib/demoCorridaPlano.json, gerado por scripts/gerar-demo-corrida.cjs) deslocados
// para que "hoje" caia na semana 3 do plano da Rebeca, e um pouco de estado para os toques funcionarem.
import BASE from "./demoCorridaPlano.json";

const DIA = 86400000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dia = (s) => Date.parse(`${s}T12:00:00Z`);
const texto = (ms) => new Date(ms).toISOString().slice(0, 10);
const hoje = () => texto(Date.now() - 3 * 3600000);
const segundaDe = (s) => texto(dia(s) - ((new Date(dia(s)).getUTCDay() + 6) % 7) * DIA);

// Todas as datas do plano andam juntas: a semana atual do exemplo é sempre a 3.
const deslocamento = () => Math.round((dia(segundaDe(hoje())) - 14 * DIA - dia(BASE.ativo.inicio)) / DIA);
function deslocar(valor, d) {
  if (typeof valor === "string") return ISO.test(valor) ? texto(dia(valor) + d * DIA) : valor;
  if (Array.isArray(valor)) return valor.map((v) => deslocar(v, d));
  if (valor && typeof valor === "object") return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, deslocar(v, d)]));
  return valor;
}

const doInicio = (n) => texto(dia(deslocar(BASE.ativo.inicio, deslocamento())) + n * DIA);
const corridasBase = () => [
  { id: "cr1", data: doInicio(1), distanciaKm: 6, duracaoSeg: 2280, esforco: 5, fcMedia: 148, desnivelM: 22, origem: "manual", dor: false, comentario: null, semana: 1 },
  { id: "cr2", data: doInicio(3), distanciaKm: 7, duracaoSeg: 2640, esforco: 6, fcMedia: 152, desnivelM: 30, origem: "gpx", dor: false, comentario: null, semana: 1 },
  { id: "cr3", data: doInicio(5), distanciaKm: 9.5, duracaoSeg: 3720, esforco: 6, fcMedia: 150, desnivelM: 48, origem: "fit", dor: false, comentario: "Longão tranquilo.", semana: 1 },
  { id: "cr4", data: doInicio(8), distanciaKm: 7, duracaoSeg: 2580, esforco: 5, fcMedia: 149, desnivelM: 25, origem: "manual", dor: false, comentario: null, semana: 2 },
  { id: "cr5", data: doInicio(10), distanciaKm: 8, duracaoSeg: 3060, esforco: 7, fcMedia: 158, desnivelM: 31, origem: "tcx", dor: true, comentario: "Senti o joelho no final.", semana: 2 },
];

const estado = { modo: "travas", ajuste: "aprovar", liberadas: [], ativo: true, historico: null, proposta: null, revisadas: {}, info: null, rascunho: null, ed: { ativo: { semanas: {}, sessoes: {} }, rascunho: { semanas: {}, sessoes: {} } } };

// A prova do plano (a demonstração usa sempre o mesmo plano de 10 km como base; só o nome muda).
const infoDaProva = (prova) => {
  const p = BASE.previas[prova] || BASE.previas["10k"];
  return { prova: p.prova, provaNome: p.provaNome, distanciaKm: p.distanciaKm, semanasTotal: p.semanasTotal };
};
const NOME_ESTIMULO = { leve: "Rodagem leve", recuperacao: "Recuperação", longao: "Longão", longao_progressivo: "Longão progressivo", limiar: "Tempo run", cruise: "Limiar intervalado", progressivo: "Corrida progressiva", moderado: "Ritmo moderado", intervalado: "Intervalado", piramide: "Intervalado em pirâmide", tiros: "Tiros curtos", fartlek: "Fartlek", subidas: "Subidas curtas", ladeira: "Ladeira", ritmo: "Ritmo de prova" };
const TIPO_DO_ESTIMULO = { tiros: "repeticao", longao_progressivo: "longao" };

// O plano-base, com o que o personal editou (texto da semana, treino trocado, distância, dia, nota e blocos).
function planoBase(rascunho) {
  const d = rascunho ? Math.round((dia(segundaDe(hoje())) + 7 * DIA - dia(BASE.ativo.inicio)) / DIA) : deslocamento();
  const info = rascunho ? estado.rascunho : estado.info;
  let plano = deslocar(BASE.ativo, d);
  if (info) plano = { ...plano, prova: info.prova, provaNome: info.provaNome, distanciaKm: info.distanciaKm };
  const ed = estado.ed[rascunho ? "rascunho" : "ativo"];
  const semanas = plano.semanas.map((s) => {
    const sessoes = s.sessoes.map((x) => (ed.sessoes[x.id] ? { ...x, ...ed.sessoes[x.id], editada: true } : x)).sort((a, b) => a.dia - b.dia);
    const mexeu = sessoes.some((x) => x.editada) || ed.semanas[s.n];
    const volumeKm = Math.round(sessoes.reduce((t, x) => t + x.distanciaKm, 0) * 10) / 10;
    return { ...s, ...(ed.semanas[s.n] || {}), sessoes, volumeKm, longaoKm: Math.max(...sessoes.filter((x) => x.tipo === "longao").map((x) => x.distanciaKm), 0), ...(mexeu ? { editada: true } : {}) };
  });
  return { ...plano, semanas };
}
const iniciar = () => {
  if (!estado.historico) {
    estado.historico = corridasBase();
    estado.proposta = { tipo: "reduzir", semanaDe: 4, fatores: { 4: 0.85, 5: 0.93 }, motivo: "Dor relatada em 2 corridas nos últimos 7 dias.", deKm: 36, paraKm: 30.6, em: hoje() };
  }
};

const resumoRascunho = () => (estado.rascunho ? { id: "rascunho-demo", prova: estado.rascunho.prova, provaNome: estado.rascunho.provaNome, semanasTotal: estado.rascunho.semanasTotal, criadoEm: new Date().toISOString() } : null);

// O rascunho: o personal vê o plano inteiro e edita; o aluno nunca vê.
function visaoRascunho() {
  if (!estado.rascunho) return { ativo: false };
  const plano = planoBase(true);
  const lista = plano.semanas.map((s) => ({ n: s.n, inicio: s.inicio, fase: s.fase, faseNome: s.faseNome, tipo: s.tipo, nome: s.nome, volumeKm: s.volumeKm, longaoKm: s.longaoKm, estado: "bloqueada" }));
  return { ativo: true, rascunho: true, id: "rascunho-demo", prova: plano.prova, provaNome: plano.provaNome, distanciaKm: plano.distanciaKm, dataProva: plano.dataProva, inicio: plano.inicio, semanasTotal: plano.semanas.length, semanas: lista, plano, viabilidade: plano.viabilidade, avisos: plano.avisos, resumo: plano.resumo, zonas: BASE.zonas, historico: [], liberadas: [], proposta: null, alertas: [], ajustes: [] };
}

function visao(papel, rascunho = false) {
  iniciar();
  if (rascunho) return visaoRascunho();
  if (!estado.ativo) return { ativo: false, rascunho: papel === "treinador" ? resumoRascunho() : undefined, sugestaoKm: papel === "treinador" ? 24 : null };
  const plano = planoBase(false);
  const total = plano.semanas.length;
  const natural = Math.min(Math.floor((dia(hoje()) - dia(plano.inicio)) / DIA / 7), total - 1);
  const ultimaComDor = [...estado.historico].sort((a, b) => a.data.localeCompare(b.data)).pop();
  const semanaDaUltima = ultimaComDor ? Math.floor((dia(ultimaComDor.data) - dia(plano.inicio)) / DIA / 7) : -1;
  const aberta = (n) => estado.liberadas.includes(n);
  let segurada = false;
  let motivo = null;
  if (estado.modo === "personal" && !aberta(natural + 1) && natural > 0) { segurada = true; motivo = "personal"; }
  if (estado.modo === "travas" && ultimaComDor && ultimaComDor.dor && semanaDaUltima < natural && !aberta(natural + 1)) { segurada = true; motivo = "dor"; }
  const atual = segurada ? natural - 1 : natural;
  const textos = { personal: "Aguardando o seu personal liberar a próxima semana.", dor: "Você relatou dor no último treino: o seu personal vê antes de liberar a próxima semana." };
  const feitaNoDia = new Set(estado.historico.map((c) => c.data));
  const detalhar = (s) => ({ ...s, sessoes: s.sessoes.map((x) => ({ ...x, feita: feitaNoDia.has(x.data) })) });
  const feitoKm = (s) => Math.round(estado.historico.filter((c) => c.data >= s.inicio && c.data <= texto(dia(s.inicio) + 6 * DIA)).reduce((t, c) => t + c.distanciaKm, 0) * 10) / 10;
  const semanaAtual = { ...detalhar(plano.semanas[atual]), feitoKm: feitoKm(plano.semanas[atual]) };
  const hojeSessao = semanaAtual.sessoes.find((s) => s.data === hoje()) || null;
  let proxima = semanaAtual.sessoes.find((s) => s.data >= hoje() && !s.feita) || null;
  if (!proxima && !hojeSessao && segurada) {
    const repete = semanaAtual.sessoes.find((s) => !s.feita) || semanaAtual.sessoes[semanaAtual.sessoes.length - 1];
    proxima = repete ? { ...repete, repetida: true } : null;
  }
  const estadoDa = (i) => (i < atual ? "feita" : i === atual ? "atual" : segurada && i === atual + 1 ? "aguardando" : "bloqueada");
  const lista = plano.semanas.map((s, i) => ({ n: s.n, inicio: s.inicio, fase: s.fase, faseNome: s.faseNome, tipo: s.tipo, nome: s.nome, volumeKm: s.volumeKm, longaoKm: s.longaoKm, estado: estadoDa(i) }));
  const historico = [...estado.historico].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 20).map((c) => (estado.revisadas[c.id] ? { ...c, revisadaEm: estado.revisadas[c.id] } : c));
  const saida = {
    ativo: true, id: "plano-demo", prova: plano.prova, provaNome: plano.provaNome, distanciaKm: plano.distanciaKm, dataProva: plano.dataProva,
    diasParaProva: Math.round((dia(plano.dataProva) - dia(hoje())) / DIA), inicio: plano.inicio, comecaEm: null, encerrado: false, semanasTotal: total,
    modo: estado.modo, ajuste: estado.ajuste,
    liberacao: { aguardando: segurada, motivo, texto: segurada ? textos[motivo] : null, proxima: segurada ? natural + 1 : null },
    semanaAtual, hoje: hojeSessao, proxima, semanas: lista, zonas: BASE.zonas, historico,
    ...(papel === "treinador" ? { rascunho: resumoRascunho() } : {}),
  };
  if (papel === "treinador") {
    Object.assign(saida, {
      plano: { ...plano, semanas: plano.semanas.map(detalhar) }, viabilidade: plano.viabilidade, avisos: plano.avisos, resumo: plano.resumo,
      liberadas: estado.liberadas, proposta: estado.proposta, ajustes: [],
      carga: { aguda: 640, cronica: 520, razao: 1.23, monotonia: 1.4, tensao: 896, nivel: "ok" },
      alertas: [], resumoSemanas: plano.semanas.slice(0, natural + 1).map((s) => ({ n: s.n, previstoKm: s.volumeKm, feitoKm: feitoKm(s), aderencia: s.volumeKm ? Math.round((feitoKm(s) / s.volumeKm) * 100) / 100 : null, corridas: 0, esforcoMedio: null, dor: 0, carga: 0 })),
    });
  }
  return saida;
}

export const demoCorrida = (papel, rascunho = false) => visao(papel, rascunho);

// Desempenho (Evolução): as mesmas contas de functions/lib/corrida-desempenho.js sobre o histórico da demonstração,
// com algumas corridas de antes do plano para o gráfico das 8 semanas ter forma.
const ANTES = [[-24, 5, 1740, 146], [-21, 6, 2160, 149], [-17, 5.5, 1950, 147], [-14, 7, 2520, 151], [-10, 6, 2130, 148], [-7, 8, 2940, 153]];
export const demoDesempenhoCorrida = () => {
  iniciar();
  const plano = planoBase(false);
  const base = dia(deslocar(BASE.ativo.inicio, deslocamento()));
  const todas = [
    ...ANTES.map(([d, km, seg, fc], i) => ({ id: `ant${i}`, data: texto(base + d * DIA), km, seg, fc })),
    ...estado.historico.map((c) => ({ id: c.id, data: c.data, km: c.distanciaKm, seg: c.duracaoSeg, fc: c.fcMedia })),
  ].sort((a, b) => a.data.localeCompare(b.data));
  const r1 = (n) => Math.round(n * 10) / 10;
  const ritmo = (c) => Math.round(c.seg / c.km);
  const atual = segundaDe(hoje());
  const semanas = Array.from({ length: 8 }, (_, k) => {
    const inicio = texto(dia(atual) - (7 - k) * 7 * DIA);
    const fim = texto(dia(inicio) + 6 * DIA);
    const da = todas.filter((c) => c.data >= inicio && c.data <= fim);
    const ps = plano.semanas.find((x) => x.inicio === inicio);
    return { inicio, km: r1(da.reduce((t, c) => t + c.km, 0)), corridas: da.length, previstoKm: ps ? r1(ps.sessoes.filter((x) => x.tipo !== "prova").reduce((t, x) => t + x.distanciaKm, 0) || ps.volumeKm) : null };
  });
  const ateAgora = plano.semanas.filter((x) => x.inicio <= atual);
  const doPlano = ateAgora.map((x) => {
    const fim = texto(dia(x.inicio) + 6 * DIA);
    const feitoKm = r1(todas.filter((c) => c.data >= x.inicio && c.data <= fim).reduce((t, c) => t + c.km, 0));
    const previstoKm = r1(x.sessoes.filter((y) => y.tipo !== "prova").reduce((t, y) => t + y.distanciaKm, 0) || x.volumeKm);
    return { n: x.n, previstoKm, feitoKm, aderencia: previstoKm ? Math.round((feitoKm / previstoKm) * 100) / 100 : null, corridas: todas.filter((c) => c.data >= x.inicio && c.data <= fim).length, previstas: x.sessoes.filter((y) => y.tipo !== "prova").length };
  });
  const previstoKm = r1(doPlano.reduce((t, x) => t + x.previstoKm, 0));
  const feitoKm = r1(doPlano.reduce((t, x) => t + x.feitoKm, 0));
  const longas = todas.filter((c) => c.km >= 3);
  const melhor = longas.reduce((a, b) => (ritmo(b) < ritmo(a) ? b : a));
  const maior = todas.reduce((a, b) => (b.km > a.km ? b : a));
  const est = (d) => Math.round(melhor.seg * (d / melhor.km) ** 1.06);
  return {
    tem: true,
    semanas,
    corridas: todas.slice(-20).map((c) => ({ data: c.data, km: c.km, ritmoSegKm: ritmo(c), fcMedia: c.fc })),
    ritmoMedioSegKm: Math.round(todas.reduce((t, c) => t + ritmo(c), 0) / todas.length),
    plano: { semanaAtual: ateAgora.length, total: plano.semanas.length, semanas: doPlano.map(({ n, previstoKm: p, feitoKm: f, aderencia }) => ({ n, previstoKm: p, feitoKm: f, aderencia })), previstoKm, feitoKm, aderencia: previstoKm ? Math.round((feitoKm / previstoKm) * 100) / 100 : null, sessoesFeitas: doPlano.reduce((t, x) => t + Math.min(x.corridas, x.previstas), 0), sessoesPrevistas: doPlano.reduce((t, x) => t + x.previstas, 0), prova: plano.prova },
    marcas: { totalKm: r1(todas.reduce((t, c) => t + c.km, 0)), corridas: todas.length, maiorKm: r1(maior.km), maiorData: maior.data, melhorRitmo: { segKm: ritmo(melhor), km: r1(melhor.km), data: melhor.data }, estimativas: { k5: est(5), k10: est(10), baseKm: r1(melhor.km) } },
  };
};

// O plano que o sistema sugere a partir da anamnese de corrida (a conta é a do servidor: functions/lib/corrida-sugestao.js).
export const demoSugestaoCorrida = () => ({
  success: true,
  respondeu: true,
  corpo: { origem: "sugerido", prova: "21k", nivel: "intermediario", dias: [2, 4, 6, 7], diaLongao: 7, kmAtuais: 24, entrada: "regular", modelo: "classica", distribuicao: "piramidal", estimulos: { tiros: false } },
  motivos: [
    { id: "kmAtuais", texto: "Começa de 24 km por semana: é a média das corridas que ela registrou nas últimas 4 semanas." },
    { id: "nivel", texto: "Nível intermediário: já tem rotina de corrida, mas ainda há espaço para crescer com segurança." },
    { id: "prova", texto: "A prova que a aluna disse que quer fazer." },
    { id: "dias", texto: "4 dias por semana, como a aluna pode." },
    { id: "longao", texto: "Longão no domingo, o dia que ela prefere." },
    { id: "entrada", texto: "Já corre: começa direto nas corridas contínuas." },
    { id: "progressao", texto: "Progressão automática: o volume e o longão sobem até o que a prova pede, em passos seguros para quem já corre." },
    { id: "estimulos", texto: "Tiros curtos ficam desligados por causa da dor no joelho relatada: o impacto alto é o que mais pesa nesses casos." },
    { id: "modelo", texto: "Periodização clássica: base, desenvolvimento e específico, a mais segura e previsível." },
    { id: "distribuicao", texto: "Intensidade piramidal: mais treino moderado, bom para provas longas e para quem ainda constrói base." },
  ],
  avisos: [],
});

// A prévia do assistente: o plano pronto da prova escolhida; com outra duração, a curva é reamostrada (só demonstração).
export function demoGerarCorrida(corpo) {
  const p = BASE.previas[corpo.prova] || BASE.previas["10k"];
  const n = Number(corpo.semanas) || p.semanasTotal;
  const m = p.semanas.length;
  const semanas = Array.from({ length: n }, (_, i) => ({ ...p.semanas[n === 1 ? 0 : Math.round((i * (m - 1)) / (n - 1))], n: i + 1 }));
  const inicio = texto(dia(segundaDe(hoje())) + 7 * DIA); // o plano novo começa na segunda seguinte
  const plano = { ...p, inicio, dataProva: corpo.dataProva || texto(dia(inicio) + (7 * (n - 1) + 6) * DIA), semanasTotal: n, semanas: semanas.map((s) => ({ ...s, inicio: texto(dia(inicio) + (s.n - 1) * 7 * DIA), sessoes: (s.sessoes || []).map((x) => ({ ...x, data: texto(dia(inicio) + (s.n - 1) * 7 * DIA + (((dia(x.data) - dia(BASE.geradoPara)) / DIA) % 7) * DIA) })) })), resumo: { ...p.resumo, kmTotal: Math.round(semanas.reduce((t, s) => t + s.volumeKm, 0)) }, viabilidade: { ...p.viabilidade, semanasEscolhidas: n } };
  return { success: true, plano, zonas: BASE.zonas, vam: { kmh: 14, origem: "teste", detalhe: "Cooper 12 min", data: null }, vo2: null };
}

export function demoAtribuirCorrida(corpo) {
  if (corpo.rascunho) {
    const info = infoDaProva(corpo.prova);
    estado.rascunho = { ...info };
    estado.ed.rascunho = { semanas: {}, sessoes: {} };
    return { success: true, ...visao("treinador", true) };
  }
  estado.ativo = true;
  estado.liberadas = [];
  estado.historico = null;
  estado.info = infoDaProva(corpo.prova);
  estado.ed.ativo = { semanas: {}, sessoes: {} };
  if (corpo.modo) estado.modo = corpo.modo;
  if (corpo.ajuste) estado.ajuste = corpo.ajuste;
  return { success: true, ...visao("treinador") };
}

// Edição de uma semana ou de um treino (só guarda o que mudou; a conta de verdade é do servidor).
function editar(corpo) {
  const ed = estado.ed[corpo.rascunho ? "rascunho" : "ativo"];
  if (corpo.acao === "editar_semana") {
    const campos = {};
    if (corpo.explicacao !== undefined) Object.assign(campos, corpo.explicacao.trim() ? { explicacao: corpo.explicacao.trim(), explicacaoEditada: true } : { explicacaoEditada: false });
    if (corpo.nota !== undefined) campos.nota = corpo.nota;
    ed.semanas[corpo.semana] = { ...(ed.semanas[corpo.semana] || {}), ...campos };
    return;
  }
  const base = planoBase(!!corpo.rascunho).semanas.find((s) => s.n === Number(corpo.semana));
  const atual = base && base.sessoes.find((x) => x.id === corpo.id);
  if (!atual) return;
  const patch = {};
  if (corpo.trocarPara) Object.assign(patch, { tipo: TIPO_DO_ESTIMULO[corpo.trocarPara] || corpo.trocarPara, nome: NOME_ESTIMULO[corpo.trocarPara] || atual.nome });
  if (corpo.distanciaKm !== undefined) patch.distanciaKm = Number(corpo.distanciaKm);
  if (corpo.dia !== undefined) Object.assign(patch, { dia: Number(corpo.dia), data: texto(dia(base.inicio) + (Number(corpo.dia) - 1) * DIA) });
  if (corpo.nota !== undefined) patch.nota = corpo.nota;
  if (corpo.blocos) patch.blocos = corpo.blocos.map((b) => ({ ...b, alvo: null }));
  ed.sessoes[corpo.id] = { ...(ed.sessoes[corpo.id] || {}), ...patch };
}

export function demoAcaoCorrida(corpo) {
  iniciar();
  if (corpo.acao === "liberar") estado.liberadas = [...new Set([...estado.liberadas, Number(corpo.semana)])];
  if (corpo.acao === "configurar") {
    if (corpo.modo) estado.modo = corpo.modo;
    if (corpo.ajuste) estado.ajuste = corpo.ajuste;
  }
  if (corpo.acao === "proposta") estado.proposta = null;
  if (corpo.acao === "editar_semana" || corpo.acao === "editar_sessao") {
    editar(corpo);
    return { success: true, ...visao("treinador", !!corpo.rascunho) };
  }
  if (corpo.acao === "descartar") { estado.rascunho = null; return { success: true, rascunho: null }; }
  if (corpo.acao === "publicar" && estado.rascunho) {
    estado.ativo = true;
    estado.liberadas = [];
    estado.historico = null;
    estado.info = { ...estado.rascunho };
    estado.ed.ativo = estado.ed.rascunho;
    estado.rascunho = null;
    estado.ed.rascunho = { semanas: {}, sessoes: {} };
  }
  if (corpo.acao === "encerrar") { estado.ativo = false; return { success: true, ativo: false }; }
  return { success: true, ...visao("treinador") };
}

export function demoRegistrarCorrida(corpo) {
  iniciar();
  const c = { id: `cr${estado.historico.length + 1}`, data: corpo.data || hoje(), distanciaKm: Number(corpo.distanciaKm) || 5, duracaoSeg: Math.round((Number(corpo.duracaoMin) || 30) * 60), esforco: corpo.esforco || null, fcMedia: corpo.fcMedia || null, desnivelM: null, origem: corpo.arquivo ? "gpx" : "manual", dor: !!corpo.dor, comentario: corpo.comentario || null, semana: 3 };
  estado.historico.push(c);
  return { success: true, corrida: c };
}

export const demoTcxCorrida = () => ({ nome: "Treino do dia", tcx: '<?xml version="1.0" encoding="UTF-8"?>\n<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Workouts><Workout Sport="Running"><Name>Treino do dia</Name></Workout></Workouts></TrainingCenterDatabase>\n' });

// ---------- treinos para revisar (personal) ----------
const filaBase = () => [
  { tipo: "corrida", id: "cr5", alunoId: "demo-1", nome: "Rebeca Vaz", titulo: "Corrida", quando: new Date(Date.now() - 20 * 3600000).toISOString(), resumo: { km: 8, minutos: 51, esforco: 7, ritmoSegKm: 383 }, sinais: ["dor"] },
  { tipo: "treino", id: "ts1", alunoId: "demo-2", nome: "João Pedro", titulo: "B · Costas e bíceps", quando: new Date(Date.now() - 5 * 3600000).toISOString(), resumo: { series: 14, previstas: 18, esforco: 9, minutos: 58 }, sinais: ["parcial", "esforco"] },
  { tipo: "treino", id: "ts2", alunoId: "demo-4", nome: "Paulo Rocha", titulo: "A · Peito e tríceps", quando: new Date(Date.now() - 26 * 3600000).toISOString(), resumo: { series: 16, previstas: 16, esforco: 6, minutos: 52 }, sinais: [] },
];
let filaEstado = null;
export function demoRevisoes() {
  if (!filaEstado) filaEstado = filaBase();
  return { ativa: true, janelaDias: 7, total: filaEstado.length, itens: filaEstado };
}
export function demoRevisar(corpo) {
  demoRevisoes();
  const ids = corpo.todos ? filaEstado.map((i) => i.id) : (corpo.itens || []).map((i) => i.id);
  filaEstado = filaEstado.filter((i) => !ids.includes(i.id));
  for (const id of ids) estado.revisadas[id] = new Date().toISOString();
  return { success: true, revisadas: ids.length };
}
