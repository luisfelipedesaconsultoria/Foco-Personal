// A fila de decisões da Hoje: quem vem primeiro, o que cada cartão diz e o que o "Depois" faz.
process.env.TZ = "America/Sao_Paulo";
import test from "node:test";
import assert from "node:assert/strict";
import { montarFila, ordenarFila, progressoDaFila, filtrarPorModalidade, reais } from "./fila.js";

const agoraMs = Date.UTC(2026, 11, 24, 21, 0, 0); // 18:00 em Brasília
const hojeIso = "2026-12-24";
const emMin = (m) => new Date(agoraMs + m * 60000).toISOString();

const alunos = [
  { id: "a", nome: "Paulo Rocha", tipo: "presencial" },
  { id: "b", nome: "Sofia Lima", tipo: "presencial" },
  { id: "c", nome: "Carlos Dias", tipo: "consultoria" },
  { id: "d", nome: "Rafael Melo", tipo: "avulso" },
];
const item = (alunoId, nome, motivos) => ({ alunoId, nome, motivos, principal: motivos[0], rotulo: motivos[0].rotulo, mensagem: "Oi!" });
const sumiu = { tipo: "sumiu", dias: 12, rotulo: "Sumiu", texto: "Sem atividade há 12 dias" };
const pagamento = { tipo: "pagamento", dias: 5, rotulo: "Pagamento", texto: "Mensalidade atrasada há 5 dias" };
const saldo = { tipo: "saldo", saldo: 1, dias: 6, situacao: "acabando", rotulo: "Saldo de aulas", texto: "1 aula de saldo" };
const reposicao = { tipo: "reposicao", creditos: 1, dias: 3, rotulo: "Reposição", texto: "1 reposição para marcar" };

const base = {
  agoraMs,
  hojeIso,
  alunos,
  presentes: [{ alunoId: "a", origens: ["chegada"], quando: emMin(-6) }],
  itensAlunos: [item("c", "Carlos Dias", [sumiu]), item("b", "Sofia Lima", [pagamento, reposicao]), item("d", "Rafael Melo", [saldo])],
  pendencias: [
    { id: "p2", alunoId: "b", data: "2026-12-20", valor: 9000 },
    { id: "p1", alunoId: "b", data: "2026-12-19", valor: 18000 },
    { id: "p3", alunoId: "b", data: "2027-01-10", valor: 18000 },
  ],
};

test("quem chegou vem primeiro, com os minutos de espera e o botão de atender", () => {
  const [primeiro] = montarFila(base);
  assert.equal(primeiro.classe, "chegou");
  assert.equal(primeiro.nome, "Paulo Rocha");
  assert.equal(primeiro.numero, "6");
  assert.equal(primeiro.unidade, "minutos esperando");
  assert.deepEqual(primeiro.primario, { acao: "atender", rotulo: "Atender agora" });
  assert.equal(primeiro.modalidade, "presencial");
});

test("quem já está em atendimento vem depois de quem espera, e o botão diz continuar", () => {
  const fila = montarFila({ ...base, presentes: [{ alunoId: "b", origens: ["atendimento", "chegada"], quando: emMin(-40) }, { alunoId: "a", origens: ["chegada"], quando: emMin(-2) }] });
  assert.deepEqual(fila.slice(0, 2).map((d) => d.alunoId), ["a", "b"]);
  assert.equal(fila[1].primario.rotulo, "Continuar atendimento");
});

test("pagamento mostra o valor da cobrança vencida mais antiga e deixa dar baixa", () => {
  const d = montarFila(base).find((x) => x.alunoId === "b");
  assert.equal(d.numero, "180");
  assert.equal(d.unidade, "reais, venceu há 5 dias");
  assert.equal(d.primario.rotulo, "Cobrar no WhatsApp");
  assert.deepEqual(d.secundario, { acao: "pago", rotulo: "Já recebi" });
  assert.equal(d.dados.pagamentoId, "p1");
  assert.deepEqual(d.extras.map((e) => e.acao), ["reposicao"], "a reposição continua à mão (a ficha abre tocando no nome)");
});

test("dinheiro e sumiço antes do pacote; o avulso aparece com o saldo, sem cobrança de mensalidade", () => {
  const fila = montarFila(base);
  assert.deepEqual(fila.map((d) => d.alunoId), ["a", "c", "b", "d"]);
  const pacote = fila.find((d) => d.alunoId === "d");
  assert.equal(pacote.numero, "1");
  assert.equal(pacote.unidade, "aula restante, vence em 6 dias");
  assert.equal(pacote.primario.rotulo, "Oferecer pacote");
  assert.equal(pacote.modalidade, "avulso");
});

test("o próximo horário só entra em cima da hora e não repete quem já está no local", () => {
  const evento = (id, alunoId, min) => ({ id, alunoId, nome: "Sofia Lima", titulo: "Treino B", quando: emMin(min), destino: `/treinador/atendimento/${alunoId}` });
  const com = (eventos) => montarFila({ agoraMs, alunos, presentes: base.presentes, eventos }).filter((d) => d.classe === "proximo");
  assert.equal(com([evento("e1", "b", 45)]).length, 1);
  assert.equal(com([evento("e1", "b", 45)])[0].primario.rotulo, "Iniciar atendimento");
  assert.equal(com([evento("e1", "b", 90)]).length, 0, "falta muito");
  assert.equal(com([evento("e1", "b", -45)]).length, 0, "passou do horário");
  assert.equal(com([evento("e2", "a", 20)]).length, 0, "já está no local");
});

test("dor vem antes de dinheiro; ajuste de carga e revisão sem queixa vêm depois", () => {
  const fila = montarFila({
    ...base,
    presentes: [],
    ajustes: [
      { alunoId: "b", alunoNome: "Sofia Lima", chave: "1", acao: "trocar", status: "pendente", exercicio: "Agachamento", motivo: "Dor no joelho" },
      { alunoId: "a", alunoNome: "Paulo Rocha", chave: "2", acao: "subir", status: "pendente", exercicio: "Supino", de: 30, para: 32.5, motivo: "3 treinos completos" },
      { alunoId: "a", alunoNome: "Paulo Rocha", chave: "3", acao: "subir", status: "automatico", exercicio: "Remada", de: 20, para: 22 },
    ],
    revisoes: [{ tipo: "treino", id: "s1", alunoId: "c", nome: "Carlos Dias", titulo: "Treino A", resumo: { series: 18, previstas: 20 }, sinais: [] }],
  });
  assert.equal(fila[0].id, "ajuste:b:1");
  const carga = fila.find((d) => d.id === "ajuste:a:2");
  assert.equal(carga.primario.rotulo, "Aprovar 32,5 kg");
  assert.equal(carga.secundario.rotulo, "Manter 30 kg");
  assert.ok(!fila.some((d) => d.id === "ajuste:a:3"), "o que o app já liberou não vira decisão");
  assert.ok(fila.indexOf(carga) < fila.findIndex((d) => d.classe === "revisao"));
});

test("aprovação, remarcação, pedido, vídeo e cuidado viram decisões com o botão certo", () => {
  const fila = montarFila({
    agoraMs,
    alunos,
    aguardando: [{ id: "n", nome: "Nova Aluna", tipo: "consultoria", criadoEm: emMin(-3 * 24 * 60) }],
    pedidos: [{ id: "f", alunoId: "a", alunoNome: "Paulo Rocha", ocorrencia: emMin(24 * 60), sugestoes: [emMin(48 * 60)] }],
    interessados: [{ id: "i", nome: "Bia", criadoEm: emMin(-2 * 24 * 60), status: "novo" }],
    videos: [{ id: "v", alunoId: "c", alunoNome: "Carlos Dias", exercicioNome: "Terra", status: "pendente", enviadoEm: emMin(-24 * 60) }, { id: "v2", alunoId: "c", status: "aprovado" }],
    cuidados: [{ alunoId: "b", nome: "Sofia Lima", tipo: "aniversario", chave: "x", titulo: "Aniversário", mensagem: "Parabéns!" }],
  });
  assert.deepEqual(fila.map((d) => d.classe), ["remarcacao", "aprovar", "interessado", "video", "cuidado"]);
  assert.deepEqual(fila.map((d) => d.primario.acao), ["aceitar", "aprovar", "chamar", "video", "enviar-cuidado"]);
  assert.match(fila[0].primario.rotulo, /^Aceitar 26\/12 às 18:00$/);
  assert.equal(fila[1].primario.rotulo, "Aprovar como consultoria");
  assert.equal(fila[1].numero, "3");
  assert.equal(fila[2].modalidade, null, "quem ainda não é aluno não tem tipo");
  const [encaixe, aviso] = montarFila({ alunos, cuidados: [{ alunoId: "b", nome: "Sofia Lima", tipo: "agenda", chave: "1", titulo: "Encaixe", detalhe: "3 faltas", mensagem: "Oi", resumoProposta: "segunda 7h" }, { alunoId: "a", nome: "Paulo Rocha", tipo: "mensal", chave: "2", titulo: "Resumo do mês", detalhe: "9 treinos", mensagem: "Oi", pushAtivo: false }] });
  assert.equal(encaixe.nota, "3 faltas · Horários propostos: segunda 7h");
  assert.equal(aviso.nota, "9 treinos · Sem aviso no celular: fica só no sino do app.");
});

test("Depois manda para o fim, na ordem em que foi adiado; escolher na fila traz para a frente", () => {
  const fila = montarFila(base);
  const [a, c, b, d] = fila.map((x) => x.id);
  assert.deepEqual(ordenarFila(fila, { adiados: [a] }).map((x) => x.id), [c, b, d, a]);
  assert.deepEqual(ordenarFila(fila, { adiados: [a, c] }).map((x) => x.id), [b, d, a, c]);
  assert.deepEqual(ordenarFila(fila, { frente: d }).map((x) => x.id), [d, a, c, b]);
  assert.deepEqual(ordenarFila(fila, { adiados: ["sumiu-da-fila"], frente: "outro" }).map((x) => x.id), [a, c, b, d]);
});

test("o contador anda com o que já foi resolvido e o filtro separa por tipo de aluno", () => {
  const fila = montarFila(base);
  assert.deepEqual(progressoDaFila([], fila), { resolvidos: 0, total: 4, posicao: 1 });
  assert.deepEqual(progressoDaFila([fila[0].id, "antigo"], fila.slice(1)), { resolvidos: 2, total: 5, posicao: 3 });
  assert.deepEqual(progressoDaFila(["x"], []), { resolvidos: 1, total: 1, posicao: 1 });
  assert.equal(filtrarPorModalidade(fila, "todos").length, 4);
  assert.deepEqual(filtrarPorModalidade(fila, "consultoria").map((d) => d.alunoId), ["c"]);
  assert.equal(reais(18050), "180,50");
  assert.equal(reais(432000), "4.320");
});

test("o cartão não perde o que a lista antiga dizia: sessões do ciclo, sugestão, motivos secundários e o diagnóstico", () => {
  const ciclo = { tipo: "ciclo", dias: 0, aderencia: 58, feitas: 14, previstas: 24, semanas: 6, decisao: "reconstruir", rotulo: "Ciclo terminou", texto: "Ciclo de 6 semanas terminou" };
  const semTreino = { tipo: "sem_treino", diagnostico: false, rotulo: "Sem treino", texto: "Sem treino atribuído · ainda não respondeu o diagnóstico" };
  const [d] = montarFila({ agoraMs, alunos, itensAlunos: [item("c", "Carlos Dias", [ciclo, semTreino])] });
  assert.equal(d.numero, "58%");
  assert.equal(d.unidade, "de aderência: 14 de 24 sessões em 6 semanas");
  assert.equal(d.frase, "Sugiro recomeçar mais leve.");
  assert.equal(d.nota, `Também: ${semTreino.texto}`);
  assert.deepEqual(d.extras, [{ acao: "pedir-diagnostico", rotulo: "Pedir diagnóstico" }]);
});
