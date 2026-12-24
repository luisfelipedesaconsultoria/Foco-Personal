// Modo demonstração das vendas avulsas: uma lista na memória (aparece na hora o que o personal registra, recebe ou ajusta; some ao recarregar).
import { hojeLocal } from "./format.js";
import { calcularPacote } from "./vendas.js";
import { previa } from "./avaliacoes";
import { demoAlunos } from "./demoData";

const nomeDe = (alunoId) => (demoAlunos.find((a) => a.id === alunoId) || {}).nome || "Aluno";
let seq = 0;

const AVALIADOS = [
  { id: "dav-1", nome: "Marcos Lima", telefone: "(11) 98888-7777", email: null, nascimento: "1988-04-12", genero: "masculino", observacoes: null, consentimento: true, alunoId: null, criadoEm: new Date().toISOString() },
  { id: "dav-2", nome: "Patrícia Duarte", telefone: "(11) 97777-1212", email: null, nascimento: null, genero: "feminino", observacoes: null, consentimento: false, alunoId: null, criadoEm: new Date().toISOString() },
];

const VENDAS = [
  { id: "dv-1", tipo: "pacote", titulo: "Pacote de 10 aulas", pessoa: { tipo: "aluno", id: "demo-2", nome: nomeDe("demo-2") }, quantidade: 10, valorHora: 12000, desconto: 12000, valorTotal: 108000, data: hojeLocal(-12), validadeEm: hojeLocal(78), status: "pago", pagoEm: new Date().toISOString(), usadas: 4, obs: null },
  { id: "dv-2", tipo: "pacote", titulo: "Pacote de 4 aulas", pessoa: { tipo: "avaliado", id: "dav-1", nome: "Marcos Lima" }, quantidade: 4, valorHora: 13000, desconto: 0, valorTotal: 52000, data: hojeLocal(-5), validadeEm: hojeLocal(25), status: "pendente", pagoEm: null, usadas: 1, obs: null },
  { id: "dv-3", tipo: "aula", titulo: "Aula avulsa", pessoa: { tipo: "aluno", id: "demo-4", nome: nomeDe("demo-4") }, quantidade: 1, valorHora: 15000, desconto: 0, valorTotal: 15000, data: hojeLocal(-2), validadeEm: null, status: "pago", pagoEm: new Date().toISOString(), usadas: null, obs: null },
];

const comSaldo = (v) => {
  if (v.tipo !== "pacote") return { ...v, saldo: null, situacao: null };
  const saldo = Math.max(0, v.quantidade - v.usadas);
  return { ...v, saldo, situacao: saldo === 0 ? "acabou" : v.validadeEm && v.validadeEm < hojeLocal() ? "vencido" : "aberto" };
};

export function demoVendas() {
  const vendas = VENDAS.map(comSaldo);
  const abertas = vendas.filter((v) => v.situacao === "aberto");
  return {
    success: true,
    ativo: true,
    vendas,
    resumo: {
      aReceber: vendas.filter((v) => v.status === "pendente").reduce((s, v) => s + v.valorTotal, 0),
      recebidoMes: vendas.filter((v) => v.status === "pago").reduce((s, v) => s + v.valorTotal, 0),
      pacotesAbertos: abertas.length,
      aulasRestantes: abertas.reduce((s, v) => s + v.saldo, 0),
    },
  };
}

export const demoAvaliados = () => ({ success: true, avaliados: AVALIADOS.map((a) => ({ ...a })) });

// Cria, recebe, ajusta ou apaga na memória, como o servidor faz (as mesmas regras, no tamanho do demo).
export function demoVendasAcao(acao, c) {
  if (acao === "criar") {
    const conta = calcularPacote({ valorHora: c.valorHora, quantidade: c.tipo === "aula" ? 1 : c.quantidade, descontoTipo: c.desconto?.tipo, descontoValor: c.desconto?.valor });
    if (conta.erro) throw new Error(conta.erro);
    const aluno = c.alunoId ? demoAlunos.find((a) => a.id === c.alunoId) : null;
    const avaliado = c.avaliadoId ? AVALIADOS.find((a) => a.id === c.avaliadoId) : null;
    const quantidade = c.tipo === "aula" ? 1 : Number(c.quantidade);
    VENDAS.unshift({
      id: `dv-novo-${++seq}`,
      tipo: c.tipo,
      titulo: c.tipo === "aula" ? "Aula avulsa" : `Pacote de ${quantidade} aula${quantidade === 1 ? "" : "s"}`,
      pessoa: aluno ? { tipo: "aluno", id: aluno.id, nome: aluno.nome } : { tipo: "avaliado", id: avaliado?.id || "dav-novo", nome: avaliado?.nome || "Avaliado" },
      quantidade,
      valorHora: conta.bruto / quantidade,
      desconto: conta.desconto,
      valorTotal: conta.total,
      data: hojeLocal(),
      validadeEm: c.tipo === "pacote" && c.validadeDias ? hojeLocal(Number(c.validadeDias)) : null,
      status: c.pago ? "pago" : "pendente",
      pagoEm: c.pago ? new Date().toISOString() : null,
      usadas: c.tipo === "pacote" ? 0 : null,
      obs: null,
    });
    return { success: true, id: VENDAS[0].id };
  }
  const i = VENDAS.findIndex((v) => v.id === c.id);
  if (i < 0) throw new Error("Venda não encontrada");
  if (acao === "pagar") Object.assign(VENDAS[i], { status: "pago", pagoEm: new Date().toISOString() });
  if (acao === "ajustar") VENDAS[i].usadas = Math.min(VENDAS[i].quantidade, Math.max(0, VENDAS[i].usadas + c.delta));
  if (acao === "excluir") VENDAS.splice(i, 1);
  return { success: true };
}

export function demoAvaliadoSalvar(c) {
  const nome = String(c.nome || "").trim();
  if (nome.length < 2) throw new Error("Informe o nome da pessoa.");
  const novo = { id: `dav-novo-${++seq}`, nome, telefone: c.telefone || null, email: c.email || null, nascimento: c.nascimento || null, genero: c.genero || null, observacoes: c.observacoes || null, consentimento: !!c.consentimento, alunoId: null, criadoEm: new Date().toISOString() };
  AVALIADOS.unshift(novo);
  return { success: true, avaliado: { ...novo } };
}

export function demoAvaliadoExcluir(id) {
  const i = AVALIADOS.findIndex((a) => a.id === id);
  if (i >= 0) AVALIADOS.splice(i, 1);
  for (let j = VENDAS.length - 1; j >= 0; j--) if (VENDAS[j].pessoa.id === id) VENDAS.splice(j, 1);
  return { success: true };
}

// ---------- avaliação avulsa ----------
const AVALIACOES = [
  {
    id: "dap-1",
    avaliado: { id: "dav-1", nome: "Marcos Lima", telefone: "(11) 98888-7777", email: null, nascimento: "1988-04-12", genero: "masculino" },
    data: hojeLocal(-6),
    avaliacoes: [{ tipo: "basica", medidas: { peso: 82, altura: 178, cintura: 91 }, resultado: { imc: 25.9, classificacaoImc: "Sobrepeso", relacaoCinturaAltura: 0.51, riscoCintura: "Atenção: 0,50 ou mais" } }],
    testes: [{ nome: "Flexão de braço", texto: "28 reps" }, { nome: "Prancha abdominal (segundos)", texto: "75 s" }],
    observacoes: "Começar com 3 treinos por semana.",
    valor: 15000,
    vendaId: "dv-demo-av",
    status: "pago",
    criadoEm: new Date().toISOString(),
  },
];

export const demoAvaliacoesAvulsas = () => ({ success: true, ativo: true, avaliacoes: AVALIACOES.map((a) => ({ ...a })) });

// Registra na memória, com o cálculo que o servidor faz (a mesma prévia usada na tela).
export function demoAvaliacaoAvulsaCriar(c) {
  const avaliado = AVALIADOS.find((a) => a.id === c.avaliadoId);
  if (!avaliado) throw new Error("Avaliado não encontrado");
  if (!avaliado.consentimento) throw new Error("Registre a autorização da pessoa para guardar os dados da avaliação.");
  if (!(c.avaliacoes || []).length && !(c.testes || []).length) throw new Error("Escolha ao menos uma avaliação ou um teste.");
  const idade = avaliado.nascimento ? Math.floor((Date.now() - Date.parse(avaliado.nascimento)) / 31557600000) : undefined;
  const nova = {
    id: `dap-novo-${++seq}`,
    avaliado: { id: avaliado.id, nome: avaliado.nome, telefone: avaliado.telefone, email: avaliado.email, nascimento: avaliado.nascimento, genero: avaliado.genero },
    data: hojeLocal(),
    avaliacoes: (c.avaliacoes || []).map((a) => ({ tipo: a.tipo, medidas: a.medidas, resultado: previa(a.tipo, a.medidas, { genero: avaliado.genero, idade }) })),
    testes: c.testes || [],
    observacoes: c.observacoes || null,
    valor: c.valor || 0,
    vendaId: c.valor > 0 ? "dv-demo-novo" : null,
    status: c.valor > 0 ? (c.pago ? "pago" : "pendente") : null,
    criadoEm: new Date().toISOString(),
  };
  AVALIACOES.unshift(nova);
  return { success: true, id: nova.id, vendaId: nova.vendaId, avaliacao: { ...nova } };
}

export function demoAvaliacaoAvulsaExcluir(id) {
  const i = AVALIACOES.findIndex((a) => a.id === id);
  if (i >= 0) AVALIACOES.splice(i, 1);
  return { success: true };
}
