import test from "node:test";
import assert from "node:assert/strict";
import { criarMemoriaDeRolagem, restaurarRolagem } from "./rolagem.js";

test("guarda e devolve por entrada do histórico; esquece as mais antigas", () => {
  const m = criarMemoriaDeRolagem(2);
  m.guardar("a", 120.4);
  m.guardar("b", 300);
  assert.equal(m.ler("a"), 120);
  m.guardar("c", 5);
  assert.equal(m.ler("a"), null);
  assert.equal(m.ler("c"), 5);
  assert.equal(m.ler(undefined), null);
  m.guardar("d", -10);
  assert.equal(m.ler("d"), 0);
  m.guardar("e", NaN);
  assert.equal(m.ler("e"), null);
});

test("restaurar tenta de novo até a página ter altura; para quando chega", () => {
  let altura = 0; // a tela ainda está carregando
  const fila = [];
  const rolar = (y) => Math.min(y, altura);
  restaurarRolagem({ alvo: 900, rolar: (y) => { const r = rolar(y); return r; }, agendar: (f) => { fila.push(f); return fila.length; }, cancelar: () => {} });
  assert.equal(fila.length, 1);
  altura = 400; fila.shift()();
  assert.equal(fila.length, 1, "ainda curta: tenta de novo");
  altura = 2000; fila.shift()();
  assert.equal(fila.length, 0, "chegou: para");
});

test("cancelar (a pessoa rolou ou trocou de tela) interrompe as tentativas; desiste depois do limite", () => {
  const fila = [];
  let chamadas = 0;
  const cancela = restaurarRolagem({ alvo: 900, rolar: () => { chamadas += 1; return 0; }, agendar: (f) => { fila.push(f); return 1; }, cancelar: () => {} });
  cancela();
  fila.shift()();
  assert.equal(chamadas, 1, "depois de cancelar não rola mais");
  let n = 0;
  const f2 = [];
  restaurarRolagem({ alvo: 900, rolar: () => { n += 1; return 0; }, agendar: (f) => { f2.push(f); return 1; }, cancelar: () => {}, tentativas: 3 });
  while (f2.length) f2.shift()();
  assert.equal(n, 3);
});
