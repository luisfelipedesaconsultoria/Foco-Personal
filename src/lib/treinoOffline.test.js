import test from "node:test";
import assert from "node:assert/strict";
import { criarTreinoOffline, ehFalhaDeRede, VALIDADE_MS } from "./treinoOffline.js";

const memoria = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const falha = (status) => Object.assign(new Error("x"), { status });

test("falha de rede é guardada para tentar de novo; erro do pedido não", () => {
  for (const s of [0, 429, 502, 503, 504]) assert.equal(ehFalhaDeRede(falha(s)), true, String(s));
  for (const s of [400, 401, 404, 500]) assert.equal(ehFalhaDeRede(falha(s)), false, String(s));
  assert.equal(ehFalhaDeRede(null), false);
});

test("marcar a mesma série de novo não duplica e a ordem de chegada é mantida", () => {
  const f = criarTreinoOffline({ storage: memoria() });
  f.adicionar("a", "serie", "/s", { exercicioId: "e1", serieIndex: 0, reps: 10 });
  f.adicionar("a", "serie", "/s", { exercicioId: "e2", serieIndex: 0, reps: 8 });
  f.adicionar("a", "serie", "/s", { exercicioId: "e1", serieIndex: 0, reps: 12 });
  assert.equal(f.quantos("a"), 2);
  assert.deepEqual(f.marcado("a").locais["e1:0"].reps, 12);
});

test("envio em ordem: para na falha de rede e mantém o resto; erro do pedido descarta o item e segue", async () => {
  const f = criarTreinoOffline({ storage: memoria() });
  for (const n of [1, 2, 3]) f.adicionar("a", "serie", "/s", { exercicioId: `e${n}`, serieIndex: 0 });
  const vistos = [];
  let r = await f.enviar("a", async (i) => { vistos.push(i.corpo.exercicioId); if (i.corpo.exercicioId === "e2") throw falha(0); });
  assert.deepEqual(vistos, ["e1", "e2"]);
  assert.deepEqual(r, { enviados: 1, descartados: 0, restantes: 2 });
  r = await f.enviar("a", async (i) => { if (i.corpo.exercicioId === "e2") throw falha(400); });
  assert.deepEqual(r, { enviados: 1, descartados: 1, restantes: 0 });
});

test("o que o servidor recusa ou vence na fila é avisado uma vez, no fim", async () => {
  let t = 0;
  const f = criarTreinoOffline({ storage: memoria(), agora: () => t });
  f.adicionar("a", "serie", "/s", { exercicioId: "velho", serieIndex: 0 });
  t = 13 * 60 * 60 * 1000;
  for (const n of [1, 2, 3]) f.adicionar("a", "serie", "/s", { exercicioId: `e${n}`, serieIndex: 0 });
  const avisos = [];
  const r = await f.enviar("a", async (i) => { if (i.corpo.exercicioId !== "e1") throw falha(400); }, (a) => avisos.push(a));
  assert.deepEqual(r, { enviados: 1, descartados: 2, restantes: 0 });
  assert.deepEqual(avisos, [{ recusados: 2, vencidos: 1 }]);
  // Tudo certo: ninguém é avisado à toa.
  f.adicionar("a", "serie", "/s", { exercicioId: "ok", serieIndex: 0 });
  await f.enviar("a", async () => {}, (a) => avisos.push(a));
  assert.equal(avisos.length, 1);
});

test("fila e foto do treino vencem em 12 h e a foto de ontem não vale hoje; cada dono tem a sua", () => {
  let t = 0;
  const f = criarTreinoOffline({ storage: memoria(), agora: () => t });
  f.adicionar("a", "serie", "/s", { exercicioId: "e1", serieIndex: 0 });
  f.guardarTreino("a", { nome: "A" }, "2026-12-22");
  assert.equal(f.lerTreino("a", "2026-12-23"), null, "outro dia");
  assert.deepEqual(f.lerTreino("a", "2026-12-22"), { nome: "A" });
  assert.equal(f.quantos("b"), 0, "outro dono");
  t = VALIDADE_MS + 1;
  assert.equal(f.quantos("a"), 0);
  assert.equal(f.lerTreino("a"), null);
});

test("sem armazenamento o treino segue sem quebrar", () => {
  const f = criarTreinoOffline({ storage: null });
  f.adicionar("a", "serie", "/s", { exercicioId: "e1", serieIndex: 0 });
  assert.equal(f.quantos("a"), 0);
});
