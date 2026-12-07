// Regera src/lib/demoPeriodizacao.js a partir do motor de periodização do servidor (dados do modo demonstração).
//   node scripts/gerar-demo-periodizacao.cjs
const fs = require("fs");
const path = require("path");
const P = require("../functions/lib/periodizacao");

const publico = (m) => ({ chave: m.chave, nome: m.nome, resumo: m.resumo, comoFunciona: m.comoFunciona, paraQuem: m.paraQuem, evitar: m.evitar, evidencia: m.evidencia, niveis: m.niveis, objetivos: m.objetivos, diasSemana: m.diasSemana, semanasPadrao: m.semanasPadrao, semanasOpcoes: m.semanasOpcoes });
const semanas = {};
for (const m of P.lista()) {
  semanas[m.chave] = {};
  for (const n of m.semanasOpcoes) semanas[m.chave][n] = P.gerarSemanas(m.chave, n);
}
const saida =
  "// Gerado a partir de functions/lib/periodizacao.js (modo demonstração). Não edite à mão: rode node scripts/gerar-demo-periodizacao.cjs\n" +
  `export const DEMO_MODELOS = ${JSON.stringify(P.lista().map(publico))};\n` +
  `export const DEMO_SEMANAS = ${JSON.stringify(semanas)};\n`;
fs.writeFileSync(path.join(__dirname, "../src/lib/demoPeriodizacao.js"), saida);
console.log("src/lib/demoPeriodizacao.js", saida.length, "bytes");
