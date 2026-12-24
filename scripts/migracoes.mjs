// Controle de migrações: o arquivo supabase/MIGRACOES.md diz o que está aplicado no banco de produção e o que aguarda aplicação.
//   node scripts/migracoes.mjs            confere o livro (CI): numeração sem buraco nem repetição e toda migração do repositório listada
//   node scripts/migracoes.mjs --deploy   o mesmo, e FALHA se houver migração "aguardando" (roda antes de `npm run deploy`)
// Somente leitura: não fala com o banco. Quem aplica uma migração registra a data no livro, na mesma hora.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const raiz = join(fileURLToPath(new URL("..", import.meta.url)), "supabase");
const arquivos = readdirSync(join(raiz, "migrations")).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
const livro = readFileSync(join(raiz, "MIGRACOES.md"), "utf8");
const linhas = [...livro.matchAll(/^\|\s*(\d{4})\s*\|\s*([^|]+?)\s*\|\s*(aplicada|aguardando)\s*\|\s*([^|]*?)\s*\|/gm)].map((m) => ({ num: m[1], arquivo: m[2], estado: m[3], quando: m[4] }));

const erros = [];
const numeros = arquivos.map((f) => f.slice(0, 4));
numeros.forEach((n, i) => {
  if (Number(n) !== i + 1) erros.push(`numeração: esperado ${String(i + 1).padStart(4, "0")} na posição ${i + 1}, achei ${n} (buraco ou repetição)`);
});
for (const f of arquivos) {
  const l = linhas.find((x) => x.arquivo === f);
  if (!l) erros.push(`${f} não está em supabase/MIGRACOES.md`);
  else if (l.estado === "aplicada" && !l.quando) erros.push(`${f} está "aplicada" sem data`);
}
for (const l of linhas) if (!arquivos.includes(l.arquivo)) erros.push(`${l.arquivo} está no livro mas não existe em supabase/migrations/`);

const aguardando = linhas.filter((l) => l.estado === "aguardando");
if (process.argv.includes("--deploy") && aguardando.length) {
  erros.push(`há migração aguardando aplicação (${aguardando.map((l) => l.num).join(", ")}): aplique no banco e registre no livro ANTES de publicar o código que depende dela`);
}

if (erros.length) {
  console.log(`Controle de migrações: ${erros.length} problema(s)\n- ${erros.join("\n- ")}`);
  process.exit(1);
}
console.log(`Controle de migrações ok: ${arquivos.length} no repositório, ${linhas.filter((l) => l.estado === "aplicada").length} aplicadas, ${aguardando.length} aguardando.`);
