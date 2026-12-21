// Baixa o treino estruturado de corrida (TCX) para o aluno importar no relógio. Um toque: o navegador salva o arquivo.
export function baixarTcx(nome, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: "application/vnd.garmin.tcx+xml" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${String(nome || "treino").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.tcx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
