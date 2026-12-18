// Confere se o programa que o personal vai atribuir combina com o que o sistema já sabe do aluno (diagnóstico, ficha e rotina).
// Só avisa, em frases curtas: quem decide é o personal, nada aqui bloqueia ou muda o treino.
//   perfil    o que o servidor devolve em /api/diagnostico (`perfil`) · itens  as origens de cada dado (`itens`)
//   programa  { modalidade, nivel, dias (quantidade de treinos), exercicios (média por treino) }
// Dado que o aluno não informou (origem "assumido") não gera aviso: o sistema não sabe, então não acusa.
import { rotuloModalidade, rotuloNivel, ordemNivel } from "./modalidades.js";

const MIN_POR_EXERCICIO = 8; // mesma estimativa do servidor (lib/periodizacao.js: minutosEstimados)

const sabido = (itens, id) => (itens || []).some((i) => i.id === id && i.origem !== "assumido");

export function avisosDeEncaixe({ perfil, itens, programa }) {
  if (!perfil || !programa) return [];
  const avisos = [];
  const add = (tipo, texto) => avisos.push({ tipo, texto });

  if (sabido(itens, "modalidade") && perfil.modalidade && programa.modalidade && perfil.modalidade !== programa.modalidade) {
    add("atencao", `O aluno quer ${rotuloModalidade(perfil.modalidade).toLowerCase()} e este programa é de ${rotuloModalidade(programa.modalidade).toLowerCase()}.`);
  }
  if (sabido(itens, "nivel") && ordemNivel(perfil.nivel) >= 0 && ordemNivel(programa.nivel) >= 0) {
    const dif = ordemNivel(programa.nivel) - ordemNivel(perfil.nivel);
    if (dif > 0) add("atencao", `O aluno é ${rotuloNivel(perfil.nivel).toLowerCase()} e o programa é ${rotuloNivel(programa.nivel).toLowerCase()}: pode ser pesado demais.`);
    else if (dif < 0) add("info", `O aluno é ${rotuloNivel(perfil.nivel).toLowerCase()} e o programa é ${rotuloNivel(programa.nivel).toLowerCase()}: pode ficar fácil.`);
  }
  if (sabido(itens, "dias") && perfil.dias && programa.dias) {
    if (programa.dias > perfil.dias) add("atencao", `O programa tem ${programa.dias} treinos por semana e o aluno pode ${perfil.dias}.`);
    else if (perfil.dias - programa.dias >= 2) add("info", `O aluno pode treinar ${perfil.dias} dias e o programa tem só ${programa.dias}.`);
  }
  if (sabido(itens, "minutos") && perfil.minutos && programa.exercicios && programa.exercicios * MIN_POR_EXERCICIO > perfil.minutos * 1.25) {
    add("info", `O aluno tem ${perfil.minutos} minutos por treino e este programa pede cerca de ${programa.exercicios * MIN_POR_EXERCICIO}.`);
  }
  if (perfil.pausa && programa.nivel && programa.nivel !== "iniciante") {
    add("info", "O aluno voltou de uma pausa: considere começar mais leve ou com a semana de retorno.");
  }
  if (perfil.conservador) add("info", "O aluno informou condição de saúde: confira a intensidade e a liberação médica.");
  return avisos;
}
