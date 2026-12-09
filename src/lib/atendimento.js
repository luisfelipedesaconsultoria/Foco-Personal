// Atendimento presencial: qual aluno o personal está atendendo agora (vai no cabeçalho X-Aluno-Id; ver api.js).
// Ao trocar de tela (ficha do atendimento <-> treino em tela cheia), a tela nova assume ANTES de a antiga ser desmontada.
// Se a antiga limpasse o valor ao sair, apagaria o aluno que a nova acabou de assumir ("alunoId é obrigatório").
// Por isso cada `atenderAluno` devolve uma "geração" e só quem ainda é a última dona consegue soltar.
let alunoAtendido = null;
let geracao = 0;

export function atenderAluno(id) {
  alunoAtendido = id || null;
  geracao += 1;
  return geracao;
}

// Solta o atendimento só se ninguém assumiu depois desta geração.
export function soltarAtendimento(g) {
  if (g === geracao) alunoAtendido = null;
}

export const alunoEmAtendimento = () => alunoAtendido;
