import test from "node:test";
import assert from "node:assert/strict";
import { montarRelato, deveIgnorar } from "./erros.js";

test("o relato leva rota sem query, papel e versão, e corta o tamanho", () => {
  const r = montarRelato(Object.assign(new Error("x".repeat(500)), { stack: "y".repeat(3000) }), { origem: "promessa", area: "aluno", rota: "/aluno/treino?codigo=SEGREDO#topo", papel: "aluno", versao: { commit: "abc1234", data: null } });
  assert.equal(r.rota, "/aluno/treino");
  assert.equal(r.papel, "aluno");
  assert.equal(r.versao, "abc1234");
  assert.equal(r.area, "aluno:promessa");
  assert.equal(r.mensagem.length, 300);
  assert.equal(r.pilha.length, 1500);
});

test("ruído de rede, de navegador e de versão nova não vira relato; erro de verdade vira", () => {
  for (const m of ["TypeError: Failed to fetch", "Load failed", "ResizeObserver loop limit exceeded", "Failed to fetch dynamically imported module: /assets/x.js", "", "   ", null]) assert.equal(deveIgnorar(m), true, String(m));
  assert.equal(deveIgnorar("Cannot read properties of undefined (reading 'nome')"), false);
});

test("aceita texto solto como erro", () => {
  assert.equal(montarRelato("quebrou", {}).mensagem, "quebrou");
});
