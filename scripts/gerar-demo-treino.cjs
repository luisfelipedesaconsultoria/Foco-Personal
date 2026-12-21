// Gera src/lib/demoTreinoMontado.json: o treino montado do zero (functions/lib/treino-montagem.js) para cada divisão e volume, para o modo demonstração.
// A conta é a do servidor; a demonstração só mostra valores prontos. Rodar de novo quando o gerador mudar: node scripts/gerar-demo-treino.cjs
const fs = require("node:fs");
const path = require("node:path");
const raiz = path.join(__dirname, "..");
const { montarTreino, DIVISOES_POR_DIAS, VOLUMES } = require(path.join(raiz, "functions/lib/treino-montagem"));

const saida = {};
for (const dias of Object.keys(DIVISOES_POR_DIAS)) {
  for (const divisao of DIVISOES_POR_DIAS[dias]) {
    for (const volume of VOLUMES) {
      saida[`${dias}|${divisao}|${volume}`] = montarTreino({ objetivo: "hipertrofia", nivel: "intermediario", dias: Number(dias), local: "academia", minutos: 60 }, { divisao, volume });
    }
  }
}
fs.writeFileSync(path.join(raiz, "src/lib/demoTreinoMontado.json"), JSON.stringify(saida));
console.log("ok", Object.keys(saida).length, "treinos", Math.round(fs.statSync(path.join(raiz, "src/lib/demoTreinoMontado.json")).size / 1024), "KB");
