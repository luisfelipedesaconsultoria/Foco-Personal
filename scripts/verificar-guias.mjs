// Confere o PADRÃO das fichas de aplicação dos testes (src/lib/guiaTestes.js): todo teste do catálogo tem ficha completa,
// na mesma estrutura, e o relógio combina com a unidade do resultado.
//   node scripts/verificar-guias.mjs
import { readFileSync } from "node:fs";
import { GUIAS, guiaDoTeste } from "../src/lib/guiaTestes.js";

const fonte = readFileSync(new URL("../src/lib/testes.js", import.meta.url), "utf8");
const defs = [...fonte.matchAll(/\{ nome: "([^"]+)", grupo: "(\w+)", medida: "(\w+)"(?:, unidade: "([^"]*)")?/g)].map((m) => ({ nome: m[1], grupo: m[2], medida: m[3], unidade: m[4] }));
let falhas = 0;
const confere = (ok, msg) => {
  if (!ok) {
    falhas += 1;
    console.log("  FALHOU", msg);
  }
};
const lista = (x) => Array.isArray(x) && x.length > 0 && x.every((t) => typeof t === "string" && t.trim().length > 6);
const texto = (x) => typeof x === "string" && x.trim().length > 20;

confere(defs.length >= 34, `esperava ao menos 34 testes no catálogo, achei ${defs.length}`);
for (const d of defs) {
  const g = GUIAS[d.nome];
  confere(!!g, `${d.nome}: sem ficha`);
  if (!g) continue;
  confere(texto(g.serve), `${d.nome}: "serve" curto demais`);
  confere(lista(g.material), `${d.nome}: "material" vazio`);
  confere(lista(g.preparo) && g.preparo.length >= 2, `${d.nome}: "preparo" precisa de 2 itens ou mais`);
  confere(lista(g.passos) && g.passos.length >= 4, `${d.nome}: "passos" precisa de 4 ou mais`);
  confere(texto(g.registro), `${d.nome}: "registro" curto demais`);
  confere(lista(g.cuidados), `${d.nome}: "cuidados" vazio`);
  confere(texto(g.parar), `${d.nome}: "parar" vazio`);
  confere(texto(g.comparar), `${d.nome}: "comparar" vazio`);
  if (g.tempo) {
    confere(g.tempo.tipo === "regressiva" ? g.tempo.segundos >= 10 && g.tempo.segundos <= 1800 : g.tempo.tipo === "progressiva", `${d.nome}: relógio inválido`);
    if (g.tempo.tipo === "progressiva") confere(d.medida === "valor" && (d.unidade === "s" || d.unidade === "min"), `${d.nome}: cronômetro só serve para resultado em segundos ou minutos`);
  }
  if (d.medida === "valor" && (d.unidade === "s" || d.unidade === "min") && /cronômetro|tempo/i.test(g.registro)) confere(!!g.tempo, `${d.nome}: resultado em tempo mas a ficha não tem relógio`);
}
for (const modelo of [{ nome: "Exercício criado", medida: "carga" }, { nome: "Outro", medida: "valor", unidade: "s" }, { nome: "Outro2", medida: "valor", unidade: "m" }]) {
  const g = guiaDoTeste(modelo);
  confere(g && texto(g.serve) && lista(g.passos) && lista(g.cuidados) && texto(g.registro), `ficha-padrão de ${modelo.medida}/${modelo.unidade || ""} incompleta`);
}
console.log(falhas ? `\n${falhas} problema(s) nas fichas` : `Tudo certo: ${defs.length} fichas completas no mesmo padrão`);
process.exit(falhas ? 1 : 0);
