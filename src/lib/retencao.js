// Retenção da carteira: de quem treina e de quem está esfriando, só com o que o app já sabe (último treino de cada aluno).
// Entra quem é aluno ativo e já tem treino atribuído; "sem treino atribuído" aparece à parte (aí o assunto é montar o plano).

export const FAIXAS = [
  { chave: "em-dia", rotulo: "Em dia", detalhe: "Treinou nos últimos 6 dias", cor: "rgb(var(--c-sucesso-texto))" },
  { chave: "esfriando", rotulo: "Esfriando", detalhe: "Entre 7 e 13 dias sem treinar", cor: "rgb(var(--c-atencao-texto))" },
  { chave: "risco", rotulo: "Em risco", detalhe: "14 dias ou mais sem treinar", cor: "rgb(var(--c-coral))" },
  { chave: "nunca", rotulo: "Ainda não treinou", detalhe: "Tem treino, mas nunca começou", cor: "rgb(var(--c-muted))" },
];

export function faixaDe(aluno) {
  const d = aluno.diasSemTreinar;
  if (d === null || d === undefined) return "nunca";
  if (d < 7) return "em-dia";
  if (d < 14) return "esfriando";
  return "risco";
}

// alunos: lista de /api/alunos. Devolve { base, pct, faixas: [{ ...FAIXA, qtd }], semTreino, fila: [alunos que mais precisam, do mais urgente] }.
export function resumoRetencao(alunos = []) {
  const ativos = alunos.filter((a) => a.status === "ativo");
  const base = ativos.filter((a) => a.comTreino);
  const qtd = { "em-dia": 0, esfriando: 0, risco: 0, nunca: 0 };
  for (const a of base) qtd[faixaDe(a)] += 1;
  // Mais urgente primeiro: quem está há mais tempo parado; quem nunca começou logo depois dos em risco.
  const peso = (a) => (faixaDe(a) === "nunca" ? 90 : a.diasSemTreinar);
  const fila = base
    .filter((a) => faixaDe(a) !== "em-dia")
    .sort((a, b) => peso(b) - peso(a))
    .map((a) => ({ id: a.id, nome: a.nome, faixa: faixaDe(a), dias: a.diasSemTreinar ?? null, fotoUrl: a.fotoUrl || null }));
  return {
    base: base.length,
    pct: base.length ? Math.round((qtd["em-dia"] / base.length) * 100) : null,
    faixas: FAIXAS.map((f) => ({ ...f, qtd: qtd[f.chave] })),
    semTreino: ativos.length - base.length,
    fila,
  };
}

export const textoDaFila = (item) => (item.faixa === "nunca" ? "Tem treino e ainda não começou" : `Sem treinar há ${item.dias} ${item.dias === 1 ? "dia" : "dias"}`);
