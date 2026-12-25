// Aluno de verdade: nem inativo, nem alguém que se cadastrou sozinho e ainda espera a aprovação do personal.
export const alunoAtivo = (a) => a.status !== "inativo" && a.status !== "aguardando";

// Situação de cada aluno em uma linha: o que o treinador precisa saber para decidir se chama.
export function situacao(a) {
  if (a.status === "aguardando") return { chave: "aguardando", peso: -1, texto: "Se cadastrou e espera sua aprovação", cor: "rgb(var(--cor-atencao-texto))" };
  if (a.status === "inativo") return { chave: "inativo", peso: 5, texto: "Inativo", cor: "rgb(var(--cor-texto-2))" };
  if (a.status === "convite_enviado") return { chave: "convite", peso: 2, texto: "Convite enviado, ainda não entrou", cor: "rgb(var(--cor-atencao-texto))" };
  // Aluno avulso compra aula ou pacote quando precisa: não "some" nem "fica sem treinar". O que importa é o saldo de aulas.
  if (a.tipo === "avulso") {
    const n = a.saldoAulas;
    if (n == null) return { chave: "avulso", peso: 4, texto: "Sem pacote aberto", cor: "rgb(var(--cor-texto-2))" };
    if (n <= 1) return { chave: "saldo-baixo", peso: 1, texto: n === 0 ? "Pacote acabou" : "1 aula de saldo", cor: "rgb(var(--cor-atencao-texto))" };
    return { chave: "avulso", peso: 4, texto: `${n} aulas de saldo`, cor: "rgb(var(--cor-marca-texto))" };
  }
  if (!a.comTreino) return { chave: "sem-treino", peso: 1, texto: "Sem treino atribuído", cor: "rgb(var(--cor-atencao-texto))" };
  if (a.diasSemTreinar == null) return { chave: "nunca", peso: 3, texto: "Ainda não treinou", cor: "rgb(var(--cor-texto-2))" };
  if (a.diasSemTreinar >= 7) return { chave: "risco", peso: 0, texto: `Sem treinar há ${a.diasSemTreinar} dias`, cor: "rgb(var(--cor-erro))" };
  const texto = a.diasSemTreinar === 0 ? "Treinou hoje" : a.diasSemTreinar === 1 ? "Treinou ontem" : `Treinou há ${a.diasSemTreinar} dias`;
  return { chave: "em-dia", peso: 4, texto, cor: "rgb(var(--cor-marca-texto))" };
}
