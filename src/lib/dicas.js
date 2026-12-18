import { NIVEIS, OBJETIVOS, rotuloDe } from "./perfilAluno";

// Dicas do personal: rótulos e textos curtos para as telas. A regra de quem recebe o quê mora no servidor (functions/lib/dicas.js).
export const CATEGORIAS = [["treino", "Treino"], ["alimentacao", "Alimentação"], ["rotina", "Rotina"], ["comportamento", "Comportamento"], ["recuperacao", "Recuperação"], ["motivacao", "Motivação"], ["saude", "Saúde"], ["cardio", "Cardio"]];
// Quantas dicas as listas mostram de cada vez (não há limite de quantidade, então a lista mostra aos poucos).
export const PASSO_LISTA = 10;

// Só as dicas do assunto escolhido ("" = todas). Se o assunto escolhido não existe mais na lista, mostra todas.
export const filtrarPorAssunto = (dicas, assunto) => (assunto && dicas.some((d) => d.categoria === assunto) ? dicas.filter((d) => d.categoria === assunto) : dicas);
// Segunda a domingo; o número é o dia da semana do servidor (0 = domingo).
export const DIAS_SEMANA = [[1, "Seg", "segunda"], [2, "Ter", "terça"], [3, "Qua", "quarta"], [4, "Qui", "quinta"], [5, "Sex", "sexta"], [6, "Sáb", "sábado"], [0, "Dom", "domingo"]];

export const rotuloCategoria = (c) => rotuloDe(CATEGORIAS, c) || "Dica";

// Para quem a dica vai, em uma linha: "Iniciante, Avançado · Emagrecer" ou "Todos os alunos".
export function publicoDaDica(d) {
  const niveis = (d.niveis || []).map((n) => rotuloDe(NIVEIS, n)).filter(Boolean);
  const objetivos = (d.objetivos || []).map((o) => rotuloDe(OBJETIVOS, o)).filter(Boolean);
  if (!niveis.length && !objetivos.length) return "Todos os alunos";
  return [niveis.join(", "), objetivos.join(", ")].filter(Boolean).join(" · ");
}

export const alunosDaDica = (n) => (n === 1 ? "chega a 1 aluno" : `chega a ${n} alunos`);

// "recebida hoje", "recebida ontem", "recebida há 5 dias" ou "recebida em 12/12".
export function quandoRecebeu(dia, hoje) {
  if (!dia) return null;
  const dias = Math.round((Date.parse(`${hoje}T12:00:00Z`) - Date.parse(`${dia}T12:00:00Z`)) / 86400000);
  if (dias <= 0) return "recebida hoje";
  if (dias === 1) return "recebida ontem";
  if (dias <= 14) return `recebida há ${dias} dias`;
  return `recebida em ${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}
