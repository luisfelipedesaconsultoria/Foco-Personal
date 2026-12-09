// Regera src/lib/demoPeriodizacao.js a partir do motor de periodização do servidor (dados do modo demonstração).
//   node scripts/gerar-demo-periodizacao.cjs
const fs = require("fs");
const path = require("path");
const P = require("../functions/lib/periodizacao");

const publico = P.publico;
const semanas = {};
for (const m of P.lista()) {
  semanas[m.chave] = {};
  for (const n of m.semanasOpcoes) semanas[m.chave][n] = P.gerarSemanas(m.chave, n);
}
const saida =
  "// Gerado a partir de functions/lib/periodizacao.js (modo demonstração). Não edite à mão: rode node scripts/gerar-demo-periodizacao.cjs\n" +
  `export const DEMO_MODELOS = ${JSON.stringify(P.lista().map(publico))};\n` +
  `export const DEMO_SEMANAS = ${JSON.stringify(semanas)};\n` +
  `export const DEMO_FAMILIAS = ${JSON.stringify(P.FAMILIAS)};\n`;
fs.writeFileSync(path.join(__dirname, "../src/lib/demoPeriodizacao.js"), saida);
console.log("src/lib/demoPeriodizacao.js", saida.length, "bytes");
