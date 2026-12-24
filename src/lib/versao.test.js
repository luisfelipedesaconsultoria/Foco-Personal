import test from "node:test";
import assert from "node:assert/strict";
import { haVersaoNova, emTelaOcupada, textoVersao } from "./versao.js";

test("versão nova: só quando as duas têm carimbo e são diferentes", () => {
  assert.equal(haVersaoNova({ commit: "a", data: "2026-12-23T10:00:00Z" }, { commit: "a", data: "2026-12-23T12:00:00Z" }), true, "mesmo commit, nova compilação");
  assert.equal(haVersaoNova({ commit: "a", data: "2026-12-23T10:00:00Z" }, { commit: "a", data: "2026-12-23T10:00:00Z" }), false);
  for (const ruim of [null, undefined, {}, { data: "" }, "texto", 5]) assert.equal(haVersaoNova({ commit: "a", data: "2026-12-23T10:00:00Z" }, ruim), false, String(ruim));
  assert.equal(haVersaoNova({ commit: "dev", data: null }, { commit: "a", data: "2026-12-23T10:00:00Z" }), false, "desenvolvimento nunca acusa");
});

test("o aviso espera em treino e atendimento", () => {
  for (const c of ["/sessao", "/atendimento/a1/treino", "/treinador/atendimento/a1"]) assert.equal(emTelaOcupada(c), true, c);
  for (const c of ["/aluno", "/aluno/perfil", "/treinador/alunos", "/"]) assert.equal(emTelaOcupada(c), false, c);
});

test("texto do carimbo", () => {
  assert.equal(textoVersao({ commit: "abc1234", data: null }), "abc1234");
});
