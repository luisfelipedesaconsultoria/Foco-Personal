// Gera src/lib/demoCorridaPlano.json: o plano de corrida de exemplo (10 km, 10 semanas) e as prévias de cada prova para o modo demonstração.
// A conta é a do servidor (functions/lib/corrida-plano.js): a demonstração só mostra valores prontos.
// Rodar de novo quando o motor mudar: node scripts/gerar-demo-corrida.cjs
const fs = require("node:fs");
const path = require("node:path");
const raiz = path.join(__dirname, "..");
const { gerarPlano, lerParametros } = require(path.join(raiz, "functions/lib/corrida-plano"));
const { ORDEM, PROVAS } = require(path.join(raiz, "functions/lib/corrida-provas"));
const { calcular } = require(path.join(raiz, "functions/lib/zonas-corrida"));
const { comAlvos } = require(path.join(raiz, "functions/lib/corrida"));

const HOJE = "2026-12-21"; // segunda-feira: o plano começa nesse dia
const base = { nivel: "intermediario", dias: [2, 4, 6, 7], kmAtuais: 25, estimulos: {} };
const zonas = calcular({ fcMax: 188, fcMaxOrigem: "idade", manual: { vamKmh: 14 }, testes: [] }).zonas;

function montar(prova, semanas) {
  const l = lerParametros({ ...base, prova, semanas }, { hoje: HOJE, padroes: { progressao: 8, distribuicao: "polarizado" }, vamKmh: 14, idade: 34 });
  if (l.erro) throw new Error(l.erro);
  return gerarPlano(l.valor);
}

const ativo = montar("10k", 10);
ativo.semanas = ativo.semanas.map((s) => ({ ...s, sessoes: s.sessoes.map((x) => comAlvos(x, zonas)) }));

const previas = {};
for (const id of ORDEM) {
  const p = montar(id, PROVAS[id].semanas[1]);
  previas[id] = {
    prova: p.prova, provaNome: p.provaNome, distanciaKm: p.distanciaKm, semanasTotal: p.semanasTotal, viabilidade: p.viabilidade, avisos: p.avisos, resumo: p.resumo, parametros: p.parametros,
    semanas: p.semanas.map((s, i, todas) => ({ n: s.n, fase: s.fase, faseNome: s.faseNome, tipo: s.tipo, nome: s.nome, volumeKm: s.volumeKm, longaoKm: s.longaoKm, duracaoMin: s.duracaoMin, distribuicao: s.distribuicao, sessoes: [0, Math.floor(todas.length / 2), todas.length - 3].includes(i) ? s.sessoes.map((x) => comAlvos(x, zonas)) : [] })), // a demonstração leva os treinos de 3 semanas por prova (o servidor leva todas)
  };
}

fs.writeFileSync(path.join(raiz, "src/lib/demoCorridaPlano.json"), JSON.stringify({ geradoPara: HOJE, ativo, zonas, previas }));
console.log("ok", Math.round(fs.statSync(path.join(raiz, "src/lib/demoCorridaPlano.json")).size / 1024), "KB");
