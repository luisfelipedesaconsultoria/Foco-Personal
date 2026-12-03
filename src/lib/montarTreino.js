// Monta o corpo da atribuição de um modelo de treino a um aluno. Usado na tela
// do aluno e na biblioteca de modelos do treinador.
export function payloadAtribuicao(alunoId, template) {
  return {
    alunoId,
    templateId: template.id,
    blocoNome: template.nome,
    semanaNumero: 1,
    semanasTotais: 10,
    planoSemana: ["S", "T", "Q", "Q", "S", "S", "D"].map((day, i) => ({ day, done: false, today: i === 0 })),
    treinoHoje: {
      title: template.nome,
      exercicios: (template.exercicios || []).map((e, i) => ({
        id: `${template.id}-${i}`,
        nome: e.nome || e,
        concluido: false,
        atual: i === 0,
        series: (e.series || [{ reps: 10, carga: null }]).map((s) => ({ reps: s.reps, carga: s.carga ?? null, feita: false })),
      })),
    },
  };
}
