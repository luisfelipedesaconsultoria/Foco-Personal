// Baixa as fontes da galeria (só o conjunto latino, que cobre o português) e grava fontes.css com elas embutidas,
// para o layouts.html abrir igual em qualquer lugar, mesmo sem internet.
//   node docs/propostas-layout/fonte/baixar-fontes.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pasta = path.dirname(fileURLToPath(import.meta.url));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const FAMILIAS = [
  "family=Archivo:wdth,wght@62..125,400..900",
  "family=Figtree:wght@400..900",
  "family=Fraunces:opsz,wght@9..144,500..600",
  "family=Inter:wght@400..700",
  "family=JetBrains+Mono:wght@500..600",
];
let saida = "";
for (const f of FAMILIAS) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?${f}&display=swap`, { headers: { "User-Agent": UA } })).text();
  const blocos = css.split("/* ").slice(1).map((b) => "/* " + b);
  const latino = blocos.find((b) => b.startsWith("/* latin */"));
  if (!latino) throw new Error("sem subconjunto latino: " + f);
  const url = latino.match(/url\((https:[^)]+)\)/)[1];
  const bin = Buffer.from(await (await fetch(url)).arrayBuffer());
  saida += latino.replace(/url\(https:[^)]+\)/, `url(data:font/woff2;base64,${bin.toString("base64")})`).replace(/unicode-range:[^;]+;/, "") + "\n";
  console.log(f, Math.round(bin.length / 1024), "KB");
}
fs.writeFileSync(path.join(pasta, "fontes.css"), saida);
