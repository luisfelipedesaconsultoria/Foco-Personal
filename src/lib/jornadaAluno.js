// Os primeiros passos do aluno no app, na ordem em que o valor aparece: o primeiro treino, contar como está (check-in),
// mostrar o ponto de partida (fotos e medidas) e conhecer o cardio com aula ao vivo. O Início mostra só o próximo passo, em uma linha,
// e some quando todos estão feitos (ou o aluno diz "agora não": volta em 7 dias).
// `dados`: { treinou, checkins, avaliacoes, cardio } com as contagens que as telas já carregam · `semCardio` (iPhone não tem a sala de cardio).
export const PASSOS_ALUNO = [
  { id: "treino", titulo: "Faça o seu primeiro treino", texto: "Toque em Começar treino: cada exercício tem vídeo e o app anota as cargas.", rota: "/aluno/treino", feito: (d) => d.treinou > 0 },
  { id: "checkin", titulo: "Conte como você está hoje", texto: "Energia, sono e humor em 15 segundos: o seu personal ajusta o treino com isso.", rota: "/aluno?checkin=1", feito: (d) => d.checkins > 0 },
  { id: "fotos", titulo: "Registre o seu ponto de partida", texto: "Medidas e fotos para ver a sua evolução e a prova do progresso depois.", rota: "/aluno/avaliacao", feito: (d) => d.avaliacoes > 0 },
  { id: "cardio", titulo: "Conheça o cardio e as aulas ao vivo", texto: "Zonas de frequência, calorias e a turma ao vivo, com o bracelete ou só pelo app.", rota: "/aluno/cardio", feito: (d) => d.cardio > 0, premium: true },
];

// O próximo passo a mostrar (ou null) e quantos já foram feitos.
export function proximoPassoAluno(dados, { semCardio = false, adiados = {}, agora = Date.now() } = {}) {
  const passos = PASSOS_ALUNO.filter((p) => !(p.id === "cardio" && semCardio));
  const feitos = passos.filter((p) => p.feito(dados || {})).length;
  const proximo = passos.find((p) => !p.feito(dados || {}) && !(adiados[p.id] && adiados[p.id] > agora)) || null;
  return { proximo, feitos, total: passos.length };
}
