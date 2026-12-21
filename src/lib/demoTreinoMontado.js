// O treino montado do zero no modo demonstração: valores prontos gerados pelo servidor (scripts/gerar-demo-treino.cjs).
// Muda a divisão e o volume; tempo e ênfase só aparecem marcados (a conta de verdade é a do servidor).
const MAX_DIAS = 6;

export async function demoMontarTreino(perfil = {}, ajustes = {}) {
  const todos = (await import("./demoTreinoMontado.json")).default;
  const dias = Math.min(MAX_DIAS, Math.max(1, Number(perfil.dias) || 3));
  const volume = ["menos", "padrao", "mais"].includes(ajustes.volume) ? ajustes.volume : "padrao";
  const chaves = Object.keys(todos).filter((k) => k.startsWith(`${dias}|`));
  const escolhida = chaves.find((k) => k === `${dias}|${ajustes.divisao}|${volume}`) || chaves.find((k) => k.endsWith(`|${volume}`));
  const base = todos[escolhida];
  return {
    ...base,
    variaveis: { ...base.variaveis, minutos: Number(ajustes.minutos) || base.variaveis.minutos, enfase: ajustes.enfase || base.variaveis.enfase, variar: ajustes.variar || 0 },
  };
}
