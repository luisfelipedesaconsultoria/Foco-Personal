// "Hoje" é o dia do aparelho. Depois das 21h em Brasília o UTC já virou o dia seguinte: cobrança que vence hoje não pode aparecer atrasada.
process.env.TZ = "America/Sao_Paulo";
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { hojeLocal } from "./format.js";

test("às 22h de Brasília ainda é o mesmo dia (não o dia do UTC)", () => {
  mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 25, 1, 0, 0) }); // 24/12 22:00 em Brasília
  try {
    assert.equal(hojeLocal(), "2026-12-24");
    assert.equal(hojeLocal(7), "2026-12-31");
    assert.equal(hojeLocal(-1), "2026-12-23");
  } finally {
    mock.timers.reset();
  }
});

test("de manhã e na virada do mês", () => {
  mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 11, 31, 12, 0, 0) });
  try {
    assert.equal(hojeLocal(), "2026-12-31");
    assert.equal(hojeLocal(1), "2027-01-01");
  } finally {
    mock.timers.reset();
  }
});
