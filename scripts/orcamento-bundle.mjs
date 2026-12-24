// Orçamento do pacote de abertura (D13). Lê dist/assets depois do build, escreve dist/orcamento-bundle.json (artefato do CI)
// e falha se o pacote principal passar do teto. O teto só sobe com decisão consciente: edite TETO_PRINCIPAL_KB aqui.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const TETO_PRINCIPAL_KB = 1150; // pacote "index-*.js" (sem comprimir), medido em 23/12/2026: 1.056 kB
const dir = "dist/assets";
const js = readdirSync(dir).filter((f) => f.endsWith(".js"));
const medidas = js.map((f) => {
  const bruto = readFileSync(join(dir, f));
  return { arquivo: f, kb: Math.round(statSync(join(dir, f)).size / 1024), gzipKb: Math.round(gzipSync(bruto).length / 1024) };
}).sort((a, b) => b.kb - a.kb);
const principal = medidas.find((m) => /^index-[\w-]+\.js$/.test(m.arquivo));
const relatorio = { tetoPrincipalKb: TETO_PRINCIPAL_KB, principal, maiores: medidas.slice(0, 12) };
writeFileSync("dist/orcamento-bundle.json", JSON.stringify(relatorio, null, 2));
console.log(`Pacote principal: ${principal ? `${principal.kb} kB (${principal.gzipKb} kB gzip)` : "não encontrado"} · teto ${TETO_PRINCIPAL_KB} kB`);
if (!principal || principal.kb > TETO_PRINCIPAL_KB) {
  console.error("Orçamento estourado: o pacote principal passou do teto.");
  process.exit(1);
}
