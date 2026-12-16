// Sugestão de métodos avançados pelo perfil do aluno. É a mesma regra de functions/lib/metodos-auto.js (sugerirMetodos),
// usada no modo demonstração, onde não há servidor. Se mudar lá, mude aqui.

export function sugerirMetodosDemo({ objetivo, nivel, modalidade, dias, idade, restricoes = [], pausa = false } = {}) {
  const modo = modalidade || "musculacao";
  const base = { incluir: false, intensidade: "leve", metodos: [], motivos: {}, aviso: null, porque: "" };
  if (!["musculacao", "ambos", "calistenia"].includes(modo)) {
    return { ...base, aviso: "Nesta modalidade o treino já traz o seu próprio formato (circuito, intervalos). Se quiser, você pode escolher os métodos mesmo assim.", porque: "Modalidade de condicionamento: sem métodos de musculação." };
  }
  const nv = ["iniciante", "intermediario", "avancado"].includes(nivel) ? nivel : "iniciante";
  const cuidados = (restricoes || []).length > 0 || !!pausa || (Number(idade) || 0) >= 60;
  let metodos;
  let intensidade;
  if (modo === "calistenia") {
    metodos = nv === "iniciante" ? ["tempo"] : ["pausada", "tempo", "negativa"];
    intensidade = "leve";
  } else if (cuidados || nv === "iniciante") {
    metodos = nv === "iniciante" ? ["tempo", "unilateral"] : ["tempo", "pausada", "unilateral"];
    intensidade = "leve";
  } else if (objetivo === "forca") {
    metodos = nv === "avancado" ? ["pausada", "cluster", "umemeia"] : ["pausada", "cluster", "negativa"];
    intensidade = nv === "avancado" ? "moderada" : "leve";
  } else if (objetivo === "emagrecimento" || objetivo === "condicionamento") {
    metodos = nv === "avancado" ? ["superset", "biset", "dropset", "triset"] : ["superset", "biset", "dropset"];
    intensidade = "moderada";
  } else if (objetivo === "saude") {
    metodos = ["tempo", "unilateral"];
    intensidade = "leve";
  } else {
    metodos = nv === "avancado" ? ["superset", "dropset", "restpause", "myoreps", "parcialalongado"] : ["superset", "dropset", "myoreps"];
    intensidade = nv === "avancado" ? "alta" : "moderada";
  }
  const recomendado = !cuidados && nv !== "iniciante" && ["hipertrofia", "forca", "emagrecimento", "condicionamento"].includes(objetivo) && modo !== "calistenia";
  let aviso = null;
  let porque;
  if (nv === "iniciante") {
    aviso = "Para quem está começando, dominar a técnica vale mais do que técnicas avançadas. Só a cadência controlada e o trabalho unilateral entram.";
    porque = "Iniciante: técnica primeiro.";
  } else if (cuidados) {
    aviso = "Há cuidado com dor, pausa ou idade: os métodos de alta intensidade ficam de fora.";
    porque = "Aluno com cuidados: só métodos de controle.";
  } else {
    porque = `${nv === "avancado" ? "Avançado" : "Intermediário"} em ${objetivo === "forca" ? "força" : objetivo === "hipertrofia" ? "hipertrofia" : objetivo === "emagrecimento" ? "emagrecimento" : "condicionamento"}: ${metodos.length} métodos em intensidade ${intensidade}.`;
  }
  if (Number(dias) && Number(dias) <= 2 && recomendado) aviso = aviso || "Com poucos treinos por semana, prefira poucos métodos por treino.";
  return { incluir: recomendado, intensidade, metodos, motivos: {}, aviso, porque };
}
