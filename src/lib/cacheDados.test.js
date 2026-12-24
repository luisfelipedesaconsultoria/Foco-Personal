import test from "node:test";
import assert from "node:assert/strict";
import { chaveDe, ler, guardar, invalidar, geracaoAtual, tamanho } from "./cacheDados.js";

test("o guardado vale 15 minutos e é do dono: outra conta não enxerga", () => {
  invalidar();
  const minha = chaveDe("uid1", "alunos", [1]);
  assert.ok(guardar(minha, { x: 1 }, geracaoAtual(), 1000));
  assert.deepEqual(ler(minha, 1000 + 60_000).dados, { x: 1 });
  assert.equal(ler(chaveDe("uid2", "alunos", [1]), 2000), null, "outro dono");
  assert.equal(ler(minha, 1000 + 16 * 60_000), null, "venceu");
});

test("uma gravação no meio apaga tudo e uma leitura que saiu antes dela não guarda o dado velho", () => {
  invalidar();
  const g = geracaoAtual();
  const k = chaveDe("u", "lista", []);
  guardar(k, [1], g);
  invalidar();
  assert.equal(tamanho(), 0);
  assert.equal(guardar(k, [1], g), false, "geração antiga");
  assert.equal(ler(k), null);
});

test("sem nome, sem dado ou parâmetro que não vira texto: não guarda", () => {
  invalidar();
  assert.equal(chaveDe("u", "", []), null);
  const circular = {}; circular.a = circular;
  assert.equal(chaveDe("u", "x", [circular]), null);
  assert.equal(guardar(chaveDe("u", "x", []), null, geracaoAtual()), false);
  assert.equal(guardar(null, [1], geracaoAtual()), false);
});

test("a memória não passa de 60 entradas (sai a mais antiga)", () => {
  invalidar();
  for (let i = 0; i < 70; i += 1) guardar(chaveDe("u", "n", [i]), [i], geracaoAtual());
  assert.equal(tamanho(), 60);
  assert.equal(ler(chaveDe("u", "n", [0])), null);
  assert.ok(ler(chaveDe("u", "n", [69])));
});
