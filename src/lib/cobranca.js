// Textos da decisão de cobrança: o servidor manda o grupo, o dia em que o app pausa o aluno e há quantos dias ele foi cobrado
// (functions/lib/cobranca.js); aqui só viram frases curtas para a linha e para a folha de decisão.

import { formatDateBR } from "./format";

export const PRAZOS_COBRANCA = [3, 7, 15];

const dias = (n) => `${n} ${n === 1 ? "dia" : "dias"}`;

export function textoVencimento(p) {
  if (p.grupo === "atrasada") return `Venceu há ${dias(p.atrasoDias)}`;
  if (p.venceEmDias === 0) return "Vence hoje";
  if (p.venceEmDias === 1) return "Vence amanhã";
  return p.grupo === "vencendo" ? `Vence em ${dias(p.venceEmDias)}` : `Vence em ${formatDateBR(p.data)}`;
}

// O que acontece com o treino do aluno por causa desta cobrança.
export function textoAcesso(p) {
  if (!p.acesso?.ativo) return "O bloqueio por atraso está desligado para este aluno: o treino não pausa.";
  if (p.acesso.pausado) return `O treino dele está pausado desde ${formatDateBR(p.acesso.pausaEm)}. Pagar (ou dar mais prazo) libera.`;
  return `Se não pagar, o app pausa o treino dele em ${formatDateBR(p.acesso.pausaEm)}.`;
}

export function textoCobrado(p) {
  if (p.cobradoHa == null) return null;
  return p.cobradoHa === 0 ? "cobrado hoje" : `cobrado há ${dias(p.cobradoHa)}`;
}

// Linha curta da lista: vencimento · situação do treino · cobrado.
export function resumoDaLinha(p) {
  const partes = [textoVencimento(p)];
  if (p.acesso?.ativo && p.grupo === "atrasada") partes.push(p.acesso.pausado ? "treino pausado" : `pausa em ${formatDateBR(p.acesso.pausaEm)}`);
  const cobrado = textoCobrado(p);
  if (cobrado) partes.push(cobrado);
  return partes.join(" · ");
}

export const GRUPOS_COBRANCA = [
  { id: "atrasada", titulo: "Atrasadas" },
  { id: "vencendo", titulo: (janela) => `Vencem em até ${janela} dias` },
  { id: "adiante", titulo: "Mais adiante" },
];

// Agrupa as pendências na ordem em que o personal decide: atrasadas (a mais antiga primeiro), vencendo e adiante.
export function agruparCobrancas(pendencias, janela) {
  return GRUPOS_COBRANCA.map((g) => {
    const itens = (pendencias || []).filter((p) => p.grupo === g.id);
    return { id: g.id, titulo: typeof g.titulo === "function" ? g.titulo(janela) : g.titulo, itens, total: itens.reduce((t, p) => t + (p.valor || 0), 0) };
  }).filter((g) => g.itens.length);
}
