// Ficha de saúde: as regiões de cuidado (as mesmas do servidor, functions/lib/complementos.js) e as frases curtas da situação.

export const REGIOES_CUIDADO = [["joelho", "Joelho"], ["lombar", "Lombar"], ["ombro", "Ombro"], ["quadril", "Quadril"], ["pescoco", "Pescoço"], ["punho", "Punho ou cotovelo"], ["tornozelo", "Tornozelo"]];

export const rotuloRegiao = (chave) => (REGIOES_CUIDADO.find(([v]) => v === chave) || [chave, chave])[1];

const dataBR = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR");

// Uma linha para o resumo da ficha (o que o personal precisa saber sem abrir).
export function resumoSaude(s) {
  if (!s) return "Carregando…";
  const partes = [];
  if (s.exigeLiberacao) partes.push("PAR-Q com alerta, sem liberação médica");
  else if (s.liberacao) partes.push(`Liberação médica em ${dataBR(s.liberacao.em)}`);
  else if (s.parq === "alerta") partes.push("PAR-Q com alerta");
  else if (s.parq === "sem_alerta") partes.push("PAR-Q sem alertas");
  else partes.push("PAR-Q ainda não respondido");
  if (s.regioes.length) partes.push(`cuidado: ${s.regioes.map((r) => rotuloRegiao(r).toLowerCase()).join(", ")}`);
  return partes.join(" · ");
}

export const dataDaLiberacao = dataBR;
