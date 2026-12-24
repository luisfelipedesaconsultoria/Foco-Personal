import test from "node:test";
import assert from "node:assert/strict";
import { perfilMinimo, guardarPerfilNo, lerPerfilDo, esquecerPerfilDo, CHAVE_PERFIL, CHAVE_PERFIL_ANTIGA, VALIDADE_PERFIL_MS } from "./perfilGuardado.js";

const memoria = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
};

const treinador = {
  role: "treinador", temSenha: true,
  treinador: { id: "t1", nome: "Ana", marca: "Studio", marcaCor: "#fff", regras: { falta: { ativo: true } }, mensalidade: 9990, trialTerminaEm: "2027-01-01",
    pix: { chave: "ana@pix.com", tipo: "email", cidade: "SP" }, planosPagamento: [{ nome: "Mensal", valor: 100 }], assinatura: { estado: "ativa" }, assinaturaSolicitada: true, pushAtivo: true },
};
const aluno = {
  role: "aluno", temSenha: true,
  aluno: { id: "a1", nome: "Beto", email: "beto@x.com", pesoKg: 80, metaPesoKg: 75, genero: "masculino", idade: 30, fcMaxEfetiva: 190, metaSemanal: 3, treinadorId: "t1", regras: { bloqueio: {} } },
};

test("treinador: não guarda Pix, cobrança, mensalidade nem assinatura", () => {
  const p = perfilMinimo(treinador);
  assert.equal(p.treinador.nome, "Ana");
  for (const proibido of ["pix", "planosPagamento", "mensalidade", "assinatura", "assinaturaSolicitada", "trialTerminaEm", "pushAtivo"]) assert.equal(proibido in p.treinador, false, proibido);
});

test("aluno: não guarda e-mail, peso, gênero nem idade, mas guarda o que o treino sem internet precisa", () => {
  const p = perfilMinimo(aluno);
  for (const proibido of ["email", "pesoKg", "metaPesoKg", "genero", "idade"]) assert.equal(proibido in p.aluno, false, proibido);
  assert.equal(p.aluno.fcMaxEfetiva, 190);
  assert.equal(p.aluno.metaSemanal, 3);
});

test("nada de sensível aparece no texto guardado", () => {
  const a = memoria();
  guardarPerfilNo(a, "u1", treinador);
  const bruto = a.getItem(CHAVE_PERFIL);
  for (const segredo of ["ana@pix.com", "9990", "Mensal"]) assert.equal(bruto.includes(segredo), false, segredo);
  const b = memoria();
  guardarPerfilNo(b, "u2", aluno);
  assert.equal(b.getItem(CHAVE_PERFIL).includes("beto@x.com"), false);
});

test("ida e volta no mesmo uid; outro uid não lê", () => {
  const a = memoria();
  guardarPerfilNo(a, "u1", aluno, 1000);
  assert.equal(lerPerfilDo(a, "u1", 2000).aluno.nome, "Beto");
  assert.equal(lerPerfilDo(a, "u2", 2000), null);
});

test("expira em 7 dias e some do aparelho", () => {
  const a = memoria();
  guardarPerfilNo(a, "u1", aluno, 1000);
  assert.ok(lerPerfilDo(a, "u1", 1000 + VALIDADE_PERFIL_MS - 1));
  assert.equal(lerPerfilDo(a, "u1", 1000 + VALIDADE_PERFIL_MS + 1), null);
  assert.equal(a.getItem(CHAVE_PERFIL), null);
});

test("o cache antigo (resposta inteira) é apagado ao guardar, ler ou esquecer", () => {
  for (const acao of [(a) => guardarPerfilNo(a, "u1", aluno), (a) => lerPerfilDo(a, "u1"), (a) => esquecerPerfilDo(a)]) {
    const a = memoria();
    a.setItem(CHAVE_PERFIL_ANTIGA, JSON.stringify({ uid: "u1", perfil: treinador }));
    acao(a);
    assert.equal(a.getItem(CHAVE_PERFIL_ANTIGA), null);
  }
});

test("registro sem carimbo de data ou com data no futuro não vale", () => {
  const a = memoria();
  a.setItem(CHAVE_PERFIL, JSON.stringify({ uid: "u1", perfil: { role: "aluno" } }));
  assert.equal(lerPerfilDo(a, "u1"), null);
  a.setItem(CHAVE_PERFIL, JSON.stringify({ uid: "u1", em: Date.now() + 10 * 86400000, perfil: { role: "aluno" } }));
  assert.equal(lerPerfilDo(a, "u1"), null);
});
