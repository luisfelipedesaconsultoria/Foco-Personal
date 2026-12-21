// Planilha de pagamentos da plataforma (admin): texto CSV que abre direto no Excel e no Google Planilhas em português.
// Separador ";" e valores com vírgula; o BOM no começo faz o Excel reconhecer os acentos.

const celula = (v) => {
  const t = String(v == null ? "" : v);
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const dataBR = (iso) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");
const valorBR = (centavos) => (Number(centavos || 0) / 100).toFixed(2).replace(".", ",");

// pagamentos: a lista de /api/admin/financeiro ({ treinador, referencia, valor, pagoEm, periodoAte, estornado, estornoMotivo }).
export function csvPagamentos(pagamentos) {
  const linhas = [["Data", "Treinador", "Referência", "Valor (R$)", "Vale até", "Situação", "Motivo do estorno"]];
  for (const p of pagamentos || []) {
    linhas.push([dataBR(p.pagoEm), p.treinador, p.referencia, valorBR(p.valor), dataBR(p.periodoAte), p.estornado ? "Estornado" : "Pago", p.estornoMotivo || ""]);
  }
  return "\uFEFF" + linhas.map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
}

// Entrega o arquivo ao navegador (baixa na hora, sem passar pelo servidor).
export function baixarCsv(nome, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
