// Lista as colunas de banco que o código da API usa (heurística por texto), no formato
// [{ t: tabela, c: coluna }], para conferir contra o banco real:
//   node scripts/colunas-usadas.mjs > colunas.json
// e depois comparar com information_schema.columns (ver docs/historico/ANALISE_PRODUTO.md, seção de segurança).
// Colunas de objetos montados fora da consulta (ex.: `...campos`) não são detectadas aqui.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const raiz = new URL("../functions/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const arquivos = [];
(function varrer(dir) {
  for (const nome of readdirSync(dir)) {
    if (nome === "node_modules") continue;
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) varrer(p);
    else if (nome.endsWith(".js")) arquivos.push(p);
  }
})(raiz);

const usadas = new Set();
const add = (t, c) => {
  c = String(c).trim();
  if (t && /^[a-z_][a-z0-9_]*$/.test(c)) usadas.add(`${t}.${c}`);
};

// Colunas de uma lista de select: "a, b, alunos(nome), c:d" (ignora relações e *).
function colunasDoSelect(t, texto) {
  const semRelacoes = texto.replace(/[a-z_]+!?[a-z]*\([^)]*\)/g, "");
  for (const parte of semRelacoes.split(",")) {
    const p = parte.trim().replace(/^[a-z_]+:/, "");
    if (p && p !== "*") add(t, p);
  }
}

for (const arq of arquivos) {
  const src = readFileSync(arq, "utf8");
  // Cada consulta: do ".from('tabela')" até o ponto e vírgula que fecha a instrução.
  const re = /\.from\('([a-z_]+)'\)([\s\S]*?);/g;
  let m;
  while ((m = re.exec(src))) {
    const t = m[1];
    const cadeia = m[2];
    for (const s of cadeia.matchAll(/\.select\('([^']*)'/g)) colunasDoSelect(t, s[1]);
    for (const s of cadeia.matchAll(/\.(?:eq|neq|in|is|not|gte|lte|gt|lt|like|ilike|order|contains)\('([a-z_]+)'/g)) add(t, s[1]);
    for (const s of cadeia.matchAll(/\.or\(`?'?([^`')]*)/g)) for (const c of s[1].matchAll(/([a-z_]+)\.(?:eq|is|neq|in)\./g)) add(t, c[1]);
    // Objetos de insert/update/upsert escritos na própria chamada.
    for (const s of cadeia.matchAll(/\.(?:insert|update|upsert)\(\{([\s\S]*?)\}\)/g)) {
      for (const k of s[1].matchAll(/(?:^|[,{\s])([a-z_]+)\s*(?::|,|$)/g)) add(t, k[1]);
    }
    for (const s of cadeia.matchAll(/onConflict:\s*'([a-z_,]+)'/g)) for (const c of s[1].split(",")) add(t, c);
  }
}

const lista = [...usadas].sort().map((x) => {
  const [t, c] = x.split(".");
  return { t, c };
});
console.log(JSON.stringify(lista));
console.error(`${lista.length} pares tabela.coluna em ${arquivos.length} arquivos`);
