// Travas do Padrão Foco v3 (docs/design-system.md). Roda no CI e na mão: `node scripts/travas-design.mjs`.
// Falha (código 1) se uma tela nova trouxer hex solto, tamanho/raio em colchetes, degradê, sombra grande ou emoji.
// Exceções ficam nomeadas aqui, com o motivo: peça nova que precisa de exceção entra nesta lista em revisão, não escondida na tela.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const raiz = new URL("../src/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const arquivos = [];
(function andar(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) andar(p);
    else if (/\.jsx$/.test(f)) arquivos.push(p);
  }
})(raiz);

// Quem pode ter hex: componentes base e dados categóricos. O motivo vai ao lado.
const HEX_LIVRE = {
  "components/ui.jsx": "componentes base (confete, véu)",
  "components/LinhaModelo.jsx": "cor categórica de cada modalidade",
};
// Valores de hex aceitos em qualquer tela.
// A página de vendas é do personal: as cores, o fundo com foto e o selo de bônus são escolhidos por ele.
const LIVRE_TUDO = new Set(["components/vendas/PaginaVendas.jsx"]);
const HEX_OK = new Set(["#FFF", "#FFFFFF", "#000", "#000000", "#181002", "#1B1400", "#0B0F0C", "#8C2417"]); // tile da logo, véu, texto sobre zona/marca, sombra do botão destrutivo

const falhas = [];
const falha = (arq, i, msg) => falhas.push(`${relative(raiz, arq).split(sep).join("/")}:${i + 1}  ${msg}`);

for (const arq of arquivos) {
  const rel = relative(raiz, arq).split(sep).join("/");
  const ehUi = rel === "components/ui.jsx";
  readFileSync(arq, "utf8").split(/\r?\n/).forEach((linha, i) => {
    const codigo = linha.replace(/\/\/.*$/, "");
    if (!HEX_LIVRE[rel]) {
      for (const m of codigo.matchAll(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b/g)) if (!HEX_OK.has(m[0].toUpperCase()) && !/&#|href=["']#/.test(codigo)) falha(arq, i, `hex solto ${m[0]} (use token: CORES.*, text-alerta, rgb(var(--cor-...)))`);
    }
    {
      if (/\b(?:bg|text|border|ring|fill|stroke|from|via|to|divide|placeholder|outline)-(?:green\w*|onGreen|surface2?|ink|muted|line|bg|coral)(?![\w-])/.test(codigo)) falha(arq, i, "nome de token antigo (use fundo/superficie/superficie-2/texto/texto-2/linha/marca/marca-texto/sobre-marca/erro/alerta)");
      if (/--c-[a-z]/.test(codigo)) falha(arq, i, "variável --c-* foi renomeada para --cor-*");
    }
    if (!ehUi && !LIVRE_TUDO.has(rel)) {
      for (const m of codigo.matchAll(/\btext-\[([0-9.]+)rem\]/g)) if (parseFloat(m[1]) < 2.5) falha(arq, i, `${m[0]} fora da escala (use text-selo/legenda/apoio/corpo/secao/titulo...)`);
      if (/\btext-\[rgb/.test(codigo)) falha(arq, i, "cor de texto em colchetes (use text-erro, text-alerta...)");
      if (/\brounded(-[trbl]{1,2})?-\[/.test(codigo)) falha(arq, i, "raio em colchetes (use rounded-cartao/controle/selo/segmento/folha)");
      if (/linear-gradient|radial-gradient|\bbg-gradient-|\bshimmer\b|brilho-xp/.test(codigo)) falha(arq, i, "degradê é proibido");
      if (/\bshadow-(lg|xl|2xl)\b/.test(codigo)) falha(arq, i, "sombra grande é proibida (só shadow-flutuante em menu/toast)");
      if (/\p{Extended_Pictographic}/u.test(codigo.replace(/[→←↑↓✓✕×·•—–…]/g, ""))) falha(arq, i, "emoji em tela (use um glifo de src/icons)");
    }
  });
}

// Endereço único: nenhum link gerado pelo app usa o endereço da aba aberta (a Vercel e o localhost não podem vazar para convite, e-mail ou página pública).
// Exceção: o parâmetro `origin` do player do YouTube, que precisa ser o da página mesma.
const todos = [];
(function andar(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) andar(p);
    else if (/\.jsx?$/.test(f)) todos.push(p);
  }
})(raiz);
for (const arq of todos) {
  const rel = relative(raiz, arq).split(sep).join("/");
  if (rel === "lib/endereco.js" || rel === "components/treino/VideoCinema.jsx" || /\.test\.js$/.test(rel)) continue;
  readFileSync(arq, "utf8").split(/\r?\n/).forEach((linha, i) => {
    if (/window\.location\.origin|vercel\.app/.test(linha.replace(/\/\/.*$/, ""))) falha(arq, i, "link com o endereço da aba aberta (use origemDoApp() de lib/endereco.js)");
    // "Hoje" é sempre o dia do aparelho: depois das 21h o UTC já virou o dia seguinte e cobrança que vence hoje apareceria atrasada.
    if (!/^lib\/demo/.test(rel) && /new Date\((?:Date\.now\(\)[^)]*)?\)\.toISOString\(\)\.slice\(0, ?10\)/.test(linha.replace(/\/\/.*$/, ""))) falha(arq, i, "\"hoje\" em UTC (use hojeLocal() de lib/format.js)");
  });
}

if (falhas.length) {
  console.log(`${falhas.length} violação(ões) do Padrão Foco v3:\n${falhas.slice(0, 60).join("\n")}${falhas.length > 60 ? `\n… e mais ${falhas.length - 60}` : ""}`);
  process.exit(1);
}
console.log(`Padrão Foco v3 ok em ${arquivos.length} arquivos.`);
