// CSV para planilha em português (Excel BR): separador ponto e vírgula, decimal com vírgula e BOM para acentos.
export function montarCSV(cabecalho, linhas) {
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [cabecalho, ...linhas].map((l) => l.map(esc).join(";")).join("\r\n");
}

export function baixarArquivo(nome, texto, tipo = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const reaisCSV = (centavos) => (centavos == null ? "" : (centavos / 100).toFixed(2).replace(".", ","));
