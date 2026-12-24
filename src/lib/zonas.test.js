// As cinco zonas de frequência cardíaca precisam se distinguir entre si (não dois verdes vizinhos) e ter texto legível por cima.
import test from "node:test";
import assert from "node:assert/strict";
import { HR_ZONES, ZONA_TEXTO_SOBRE } from "./calorieCalc.js";

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const distancia = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test("a escala é a do Padrão Foco v3", () => {
  assert.deepEqual(HR_ZONES.map((z) => z.color), ["#4C9AFF", "#2FBF8F", "#B6E63C", "#FF9F1C", "#FF5A4E"]);
});

test("zonas vizinhas são bem distintas na cor e o texto escuro sobre cada uma passa de 4,5:1", () => {
  for (let i = 0; i < HR_ZONES.length; i += 1) {
    assert.ok(contraste(rgb(HR_ZONES[i].color), rgb(ZONA_TEXTO_SOBRE)) >= 4.5, `Z${i + 1} com texto escuro`);
    if (i) assert.ok(distancia(rgb(HR_ZONES[i].color), rgb(HR_ZONES[i - 1].color)) >= 80, `Z${i} e Z${i + 1} se distinguem`);
  }
});
