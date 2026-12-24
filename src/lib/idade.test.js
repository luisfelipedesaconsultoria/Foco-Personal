import test from "node:test";
import assert from "node:assert/strict";
import { idadeDe, fcMaxPorIdade } from "./idade.js";

test("idade: anos completos, antes e depois do aniversário", () => {
  assert.equal(idadeDe("1990-06-15", "2026-06-14"), 35);
  assert.equal(idadeDe("1990-06-15", "2026-06-15"), 36);
  assert.equal(idadeDe("2000-02-29", "2026-02-28"), 25);
});

test("idade: data vazia, futura, impossível ou antes de 1920 vira null (nunca NaN)", () => {
  for (const ruim of ["", null, undefined, "abc", "2030-01-01", "1990-02-31", "1919-12-31", "15/06/1990"]) {
    assert.equal(idadeDe(ruim, "2026-06-15"), null, String(ruim));
  }
});

test("FC máxima pela fórmula de Tanaka; idade inválida não gera número", () => {
  assert.equal(fcMaxPorIdade(30), 187);
  assert.equal(fcMaxPorIdade(0), null);
  assert.equal(fcMaxPorIdade(null), null);
  assert.equal(fcMaxPorIdade("x"), null);
});
