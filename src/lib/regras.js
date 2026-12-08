// Regras e combinados: opções que o personal escolhe e os textos curtos de cada uma.
// Os valores aceitos são os mesmos do servidor (functions/lib/regras.js).

export const TOLERANCIAS = [0, 3, 7, 15, 30];
export const AVISO_HORAS = [0, 2, 6, 12, 24, 48];
export const REPOR_DIAS = [7, 14, 30, 60];

export const rotuloTolerancia = (d) => (d === 0 ? "Sem tolerância" : `${d} dias`);
export const rotuloAviso = (h) => (h === 0 ? "Até o horário" : h % 24 === 0 ? `${h / 24} ${h === 24 ? "dia" : "dias"} antes` : `${h} h antes`);
export const rotuloPrazo = (d) => `${d} dias`;

// Avisos automáticos que o personal pode ligar ou desligar aluno por aluno.
export const AVISOS_DO_ALUNO = [
  { id: "pagamento", nome: "Lembretes de pagamento" },
  { id: "treino", nome: "Lembrete do treino" },
  { id: "bemestar", nome: "Check-in da semana" },
  { id: "resumo", nome: "Resumo da semana" },
  { id: "avaliacao", nome: "Avaliação periódica" },
  { id: "agenda_lembrete", nome: "Lembrete do atendimento" },
];

// Frase do que vale hoje, para a linha de resumo de cada regra.
export function resumoBloqueio(b) {
  if (!b.ativo) return "Desligado: o aluno nunca perde o acesso por atraso";
  return b.toleranciaDias > 0 ? `Pausa o treino ${b.toleranciaDias} dias depois do vencimento` : "Pausa o treino no dia seguinte ao vencimento";
}

export function resumoFalta(f) {
  if (!f.ativo) return "Desligado: sem aviso de falta pelo app";
  return `Aviso ${rotuloAviso(f.avisoHoras).toLowerCase()} · repor em até ${f.reporDias} dias · ${f.semAviso === "repoe" ? "aviso tarde ainda repõe" : "aviso tarde perde a aula"}`;
}

// Valores do padrão do app, usados quando o personal ainda não escolheu nada (iguais aos do servidor).
export const PADRAO_REGRAS = {
  bloqueio: { ativo: true, toleranciaDias: 0 },
  falta: { ativo: false, avisoHoras: 12, reporDias: 14, semAviso: "perde" },
};
