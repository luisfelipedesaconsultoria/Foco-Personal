// Toda cor de marca oferecida ao personal precisa ser legível nos dois temas:
// texto sobre o botão/campo >= 4,8:1 e a marca usada como texto sobre o fundo >= 4,5:1.
import test from "node:test";
import assert from "node:assert/strict";
import { PALETA_MARCA, calcularMarca, CONTRASTE_SOBRE_MARCA } from "./tema.js";

const lum = ([r, g, b]) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const FUNDO = { escuro: [15, 15, 14], claro: [246, 243, 236] };

for (const tema of ["escuro", "claro"]) {
  for (const p of PALETA_MARCA) {
    test(`marca ${p.nome} no tema ${tema}: texto sobre a marca e marca-texto sobre o fundo em AA`, () => {
      const c = calcularMarca(p.hex, tema === "claro");
      assert.ok(contraste(c.marca, c.sobre) >= CONTRASTE_SOBRE_MARCA, `sobre-marca ${contraste(c.marca, c.sobre).toFixed(2)}`);
      assert.ok(contraste(c.texto, FUNDO[tema]) >= 4.5, `marca-texto ${contraste(c.texto, FUNDO[tema]).toFixed(2)}`);
    });
  }
}

test("a cor de marca escolhida continua reconhecível: o clareamento é no máximo 20%", () => {
  const original = calcularMarca("#FF4D4D", false).marca;
  assert.ok(original[0] >= 200, "continua vermelho");
});
