// Junta os arquivos de fonte em um único layouts.html (abre em qualquer navegador, sem servidor).
//   node docs/propostas-layout/fonte/montar.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pasta = path.dirname(fileURLToPath(import.meta.url));
const ler = (f) => fs.readFileSync(path.join(pasta, f), "utf8");
const semModulo = (t) => t.replace(/^export \{[^}]*\};?\s*$/gm, "").replace(/^export /gm, "");
const js = [ler("icones.js"), ler("telas.js"), ler("app.js")].map(semModulo).join("\n");
const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Foco Personal · Propostas de layout</title>
<style>
${ler("fontes.css")}
${ler("estilo.css")}
</style>
</head>
<body>
<div id="raiz"></div>
<script>
${js}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(pasta, "..", "layouts.html"), html);
console.log("layouts.html", Math.round(html.length / 1024), "KB");
