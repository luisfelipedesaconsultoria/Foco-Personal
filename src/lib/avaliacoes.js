// Avaliações físicas no app. Os modelos prontos vêm do mesmo arquivo que o servidor usa
// (functions/lib/avaliacoes-modelos.json), então tela e validação nunca divergem.
// A prévia abaixo só mostra o resultado enquanto a pessoa digita; o valor que fica salvo
// é sempre o calculado pelo servidor (functions/lib/avaliacoes.js).
import dados from "../../functions/lib/avaliacoes-modelos.json";

export const MODELOS = dados.modelos;
export const modeloPorId = (id) => MODELOS.find((m) => m.id === id) || null;

// Modelo pronto do app ou personalizado do personal (`personalizados`: lista vinda da API).
export const acharModelo = (id, personalizados = []) => modeloPorId(id) || (personalizados || []).find((m) => m.id === id) || null;

// Campos de uma avaliação já feita: os do modelo da época (esquema guardado) ou os do modelo pronto.
export const camposDaAvaliacao = (av) => av.esquema || modeloPorId(av.tipo)?.campos || [];

const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;

export function formatarDataBR(iso) {
  const [a, m, d] = String(iso || "").slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : "";
}

// Campos de um modelo que valem para este aluno (dobras: o conjunto depende do sexo).
export function camposDoModelo(modelo, sexo) {
  return modelo.campos.filter((c) => !c.so || !sexo || c.so === sexo);
}

// Tipo do campo (os modelos prontos só têm números).
export const tipoDoCampo = (c) => c.tipo || "numero";

// Sentido da melhora de cada medida. As que não estão aqui (peso, circunferências) não ganham cor:
// quem quer perder ou ganhar não é decisão do app.
const MENOR_MELHOR = new Set(["cintura", "abdomen", "gordura", "gordura_visceral", "peitoral", "abdominal", "triceps", "suprailiaca", "coxa"]);
const MAIOR_MELHOR = new Set(["flexoes", "agachamentos", "prancha", "sentar_alcancar", "corrida_12min", "massa_muscular"]);
export const sentidoMelhora = (chave) => (MENOR_MELHOR.has(chave) ? "menor" : MAIOR_MELHOR.has(chave) ? "maior" : "neutro");

const classificarImc = (imc) => (imc < 18.5 ? "Abaixo do peso" : imc < 25 ? "Peso adequado" : imc < 30 ? "Sobrepeso" : "Obesidade");

function gorduraJP3(m, sexo, idade) {
  const chaves = sexo === "masculino" ? ["peitoral", "abdominal", "coxa"] : ["triceps", "suprailiaca", "coxa"];
  if (!chaves.every((k) => Number.isFinite(m[k]))) return null;
  const s = chaves.reduce((t, k) => t + m[k], 0);
  const d = sexo === "masculino" ? 1.10938 - 0.0008267 * s + 0.0000016 * s * s - 0.0002574 * idade : 1.0994921 - 0.0009929 * s + 0.0000023 * s * s - 0.0001392 * idade;
  const pct = 495 / d - 450;
  return pct > 1 && pct < 70 ? arred(pct) : null;
}

// Mesma conta do servidor, para a prévia. `medidas` com números (ou vazio).
export function previa(tipo, medidas, aluno = {}) {
  const m = {};
  for (const [k, v] of Object.entries(medidas || {})) {
    const n = Number(String(v).replace(",", "."));
    if (v !== "" && v != null && Number.isFinite(n)) m[k] = n;
  }
  const r = {};
  const livre = !modeloPorId(tipo); // modelo personalizado: calcula o que os itens permitirem
  if (tipo === "basica" || livre) {
    if (m.peso && m.altura) {
      r.imc = arred(m.peso / (m.altura / 100) ** 2);
      r.classificacaoImc = classificarImc(r.imc);
    }
    if (m.cintura && m.altura) {
      r.relacaoCinturaAltura = arred(m.cintura / m.altura, 2);
      r.riscoCintura = r.relacaoCinturaAltura >= 0.5 ? "Atenção: 0,50 ou mais" : "Dentro do esperado";
    }
    if (m.cintura && m.quadril) r.relacaoCinturaQuadril = arred(m.cintura / m.quadril, 2);
  }
  if (tipo === "dobras" || (livre && ["peitoral", "abdominal", "triceps", "suprailiaca"].some((k) => m[k] !== undefined))) {
    const sexo = medidas.sexo || aluno.genero;
    const idade = Number(medidas.idade) || aluno.idade;
    if ((sexo === "masculino" || sexo === "feminino") && idade) {
      const g = gorduraJP3(m, sexo, idade);
      if (g !== null) {
        r.gordura = g;
        if (m.peso) {
          r.massaGordaKg = arred((m.peso * g) / 100);
          r.massaMagraKg = arred(m.peso - r.massaGordaKg);
        }
      }
    }
  }
  if ((tipo === "bioimpedancia" || livre) && m.gordura !== undefined) {
    r.gordura = m.gordura;
    if (m.peso) r.massaMagraKg = arred(m.peso - (m.peso * m.gordura) / 100);
  }
  if ((tipo === "desempenho" || livre) && m.corrida_12min) {
    const vo2 = arred((m.corrida_12min - 504.9) / 44.73);
    if (vo2 > 0) r.vo2max = vo2;
  }
  return r;
}

const ROTULO_RESULTADO = {
  imc: ["IMC", ""],
  relacaoCinturaAltura: ["Cintura ÷ altura", ""],
  relacaoCinturaQuadril: ["Cintura ÷ quadril", ""],
  gordura: ["Gordura corporal", "%"],
  massaGordaKg: ["Massa gorda", " kg"],
  massaMagraKg: ["Massa magra", " kg"],
  vo2max: ["VO2 máximo", " ml/kg/min"],
};

// Resultado calculado em linhas prontas para mostrar: [{ rotulo, valor, nota? }].
export function linhasResultado(resultado) {
  const linhas = [];
  for (const [chave, [rotulo, unidade]] of Object.entries(ROTULO_RESULTADO)) {
    if (resultado?.[chave] === undefined || resultado?.[chave] === null) continue;
    const nota = chave === "imc" ? resultado.classificacaoImc : chave === "relacaoCinturaAltura" ? resultado.riscoCintura : null;
    linhas.push({ rotulo, valor: `${String(resultado[chave]).replace(".", ",")}${unidade}`, nota });
  }
  if (resultado?.aviso) linhas.push({ rotulo: "Aviso", valor: resultado.aviso });
  return linhas;
}

// Itens que o personal pode escolher ao montar o próprio modelo. Os números vêm dos modelos prontos (mesmas
// faixas que o servidor valida); fotos e perguntas de bem-estar são extras.
const numeros = (ids, so) => {
  const vistos = new Set();
  const lista = [];
  for (const id of ids)
    for (const c of modeloPorId(id).campos) {
      if (vistos.has(c.key) || (so && !so.includes(c.key))) continue;
      vistos.add(c.key);
      lista.push({ key: c.key, label: c.label, tipo: "numero", unit: c.unit, min: c.min, max: c.max, ...(c.dica ? { dica: c.dica } : {}) });
    }
  return lista;
};
export const CATALOGO = [
  { grupo: "Fotos", itens: [{ key: "foto_frente", label: "Foto de frente", tipo: "foto" }, { key: "foto_lado", label: "Foto de lado", tipo: "foto" }, { key: "foto_costas", label: "Foto de costas", tipo: "foto" }] },
  { grupo: "Medidas básicas", itens: [...numeros(["basica"], ["peso", "altura"]), { key: "gordura", label: "Gordura corporal", tipo: "numero", unit: "%", min: 2, max: 70 }] },
  { grupo: "Circunferências", itens: numeros(["circunferencias"]).filter((c) => c.key !== "peso") },
  { grupo: "Dobras cutâneas", itens: numeros(["dobras"]).filter((c) => c.key !== "peso") },
  { grupo: "Bioimpedância", itens: numeros(["bioimpedancia"]).filter((c) => !["peso", "gordura"].includes(c.key)) },
  { grupo: "Testes de desempenho", itens: numeros(["desempenho"]) },
  {
    grupo: "Bem-estar",
    itens: [
      { key: "sono", label: "Qualidade do sono", tipo: "escala" },
      { key: "energia", label: "Energia", tipo: "escala" },
      { key: "humor", label: "Humor", tipo: "escala" },
      { key: "estresse", label: "Estresse", tipo: "escala" },
      { key: "dor", label: "Sentiu dor?", tipo: "sim_nao" },
    ],
  },
];
// Pontos de partida prontos no construtor.
export const INICIOS = [
  { nome: "Só fotos", chaves: ["foto_frente", "foto_lado", "foto_costas"] },
  { nome: "Peso e cintura", chaves: ["peso", "cintura"] },
  { nome: "Bem-estar semanal", chaves: ["peso", "sono", "energia", "humor", "dor"] },
];
export const itemDoCatalogo = (key) => CATALOGO.flatMap((g) => g.itens).find((i) => i.key === key);
