import test from "node:test";
import assert from "node:assert/strict";
import { fasesDaJornada, marcosDaJornada } from "./jornadaVisivel.js";
import { montarResultados } from "./resultados.js";

const ciclo = (tipos, atual) => tipos.map((tipo, i) => ({ n: i + 1, nome: `S${i + 1}`, tipo, estado: i + 1 < atual ? "feita" : i + 1 === atual ? "atual" : "proxima" }));

test("semanas seguidas do mesmo tipo viram uma fase só, com o nome humano", () => {
  const j = fasesDaJornada(ciclo(["base", "base", "progressao", "progressao", "progressao", "pico", "pico", "leve"], 4));
  assert.deepEqual(j.fases.map((f) => [f.rotulo, f.de, f.ate, f.estado]), [["Adaptação", 1, 2, "feita"], ["Construção", 3, 5, "atual"], ["Pico", 6, 7, "proxima"], ["Recuperação", 8, 8, "proxima"]]);
  assert.equal(j.atual.rotulo, "Construção");
  assert.equal(j.proxima.rotulo, "Pico");
  assert.equal(j.semanaAtual, 4);
  assert.equal(j.restantes, 4);
  assert.match(j.resumo, /Semana 4 de 8, fase construção; a seguir, pico na semana 6/);
});

test("sem ciclo não há jornada, e ciclo inválido não quebra", () => {
  assert.equal(fasesDaJornada(null), null);
  assert.equal(fasesDaJornada([]), null);
  assert.equal(fasesDaJornada([{ nome: "x" }]), null);
});

test("ciclo concluído: sem fase atual nem próxima e sem NaN", () => {
  const j = fasesDaJornada(ciclo(["base", "progressao"], 3).map((s) => ({ ...s, estado: "feita" })));
  assert.equal(j.terminou, true);
  assert.equal(j.atual, null);
  assert.equal(j.proxima, null);
  assert.equal(j.pct, 100);
  assert.match(j.resumo, /concluído/);
});

test("marcos: o que já passou e o próximo a conquistar, no máximo 4", () => {
  const m = marcosDaJornada({ treinos: 12, avaliacoes: 1, semanasSeguidas: 2 });
  assert.ok(m.marcos.length <= 4);
  assert.ok(m.marcos.some((x) => x.id === "treino-1" && x.feito));
  assert.ok(m.marcos.some((x) => x.id === "treinos-10" && x.feito));
  assert.equal(m.marcos.filter((x) => !x.feito).length, 1);
  assert.equal(marcosDaJornada({}).marcos[0].feito, false);
});

const progresso = { possui: true, inicio: { de: "2026-11-20", ate: "2026-12-20", dias: 30, medidas: [{ chave: "peso", rotulo: "Peso", unidade: "kg", antes: 68, depois: 65.6, delta: -2.4, situacao: "melhorou" }, { chave: "cintura", rotulo: "Cintura", unidade: "cm", antes: 74, depois: 74, delta: 0, situacao: "igual" }], cargas: [{ nome: "Supino", antes: { carga: 50, reps: 8 }, depois: { carga: 60, reps: 8 }, variacaoPct: 20 }], treinos: 14, fotos: null, destaque: "Peso −2,4 kg." } };

test("resultados: o número grande é a melhor melhora e o texto usa vírgula", () => {
  const r = montarResultados({ aluno: { nome: "Rebeca Vaz", tipo: "consultoria" }, progresso, resumo: { totalSessoes: 20, semanasSeguidas: 3, semana: { diasTreinados: 2 } } });
  assert.equal(r.destaque.valor, "−2,4 kg");
  assert.match(r.destaque.rotulo, /peso em 4 semanas/);
  assert.equal(r.primeiroNome, "Rebeca");
  assert.equal(r.medidas[0].texto, "68 → 65,6 kg");
  assert.equal(r.cargas[0].variacao, "+20%");
  assert.equal(r.vazio, false);
});

test("resultados respeitam o tipo: o avulso mostra aulas e saldo, nunca meta da semana", () => {
  const avulso = montarResultados({ aluno: { nome: "Sofia Lima", tipo: "avulso", saldoAulas: 1 }, progresso, resumo: { totalSessoes: 6, semana: { diasTreinados: 1 } } });
  assert.equal(avulso.frequencia.titulo, "Aulas");
  assert.ok(avulso.frequencia.linhas.some((l) => l.rotulo === "Saldo de aulas" && l.valor === "1"));
  assert.ok(!avulso.frequencia.linhas.some((l) => /meta|Esta semana/i.test(l.rotulo)));
  assert.match(avulso.proximoFoco.texto, /pacote está acabando/);
  const presencial = montarResultados({ aluno: { nome: "João", tipo: "presencial", metaSemanal: 3 }, progresso, resumo: { totalSessoes: 6, semana: { diasTreinados: 2 } } });
  assert.equal(presencial.frequencia.titulo, "Frequência");
  assert.ok(presencial.frequencia.linhas.some((l) => l.valor === "2 de 3 dias"));
});

test("resultados: próximo foco vem da jornada e sem nenhum dado o relatório é vazio", () => {
  const j = fasesDaJornada(ciclo(["base", "progressao", "pico"], 2));
  const r = montarResultados({ aluno: { nome: "Ana", tipo: "presencial" }, progresso, resumo: {}, jornada: j });
  assert.match(r.proximoFoco.titulo, /Próxima fase: Pico/);
  assert.equal(montarResultados({ aluno: { nome: "Ana" }, progresso: { possui: false }, resumo: {} }).vazio, true);
});
