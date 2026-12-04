// Avaliações físicas no app. Os modelos prontos vêm do mesmo arquivo que o servidor usa
// (functions/lib/avaliacoes-modelos.json), então tela e validação nunca divergem.
// A prévia abaixo só mostra o resultado enquanto a pessoa digita; o valor que fica salvo
// é sempre o calculado pelo servidor (functions/lib/avaliacoes.js).
import dados from "../../functions/lib/avaliacoes-modelos.json";

export const MODELOS = dados.modelos;
export const modeloPorId = (id) => MODELOS.find((m) => m.id === id) || null;

const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;

export function formatarDataBR(iso) {
  const [a, m, d] = String(iso || "").slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : "";
}

// Campos de um modelo que valem para este aluno (dobras: o conjunto depende do sexo).
export function camposDoModelo(modelo, sexo) {
  return modelo.campos.filter((c) => !c.so || !sexo || c.so === sexo);
}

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
  if (tipo === "basica") {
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
  if (tipo === "dobras") {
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
  if (tipo === "bioimpedancia" && m.gordura !== undefined) {
    r.gordura = m.gordura;
    if (m.peso) r.massaMagraKg = arred(m.peso - (m.peso * m.gordura) / 100);
  }
  if (tipo === "desempenho" && m.corrida_12min) {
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
