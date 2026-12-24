import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { aCadaComAbaVisivel } from "./relogioVisivel.js";

test("aba oculta não chama; aba à vista chama; parar encerra", () => {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    const doc = { visibilityState: "hidden" };
    let n = 0;
    const parar = aCadaComAbaVisivel(() => { n += 1; }, 1000, doc);
    mock.timers.tick(3000);
    assert.equal(n, 0);
    doc.visibilityState = "visible";
    mock.timers.tick(2000);
    assert.equal(n, 2);
    parar();
    mock.timers.tick(5000);
    assert.equal(n, 2);
  } finally {
    mock.timers.reset();
  }
});
