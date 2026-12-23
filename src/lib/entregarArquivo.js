// Entrega um arquivo gerado no aparelho (imagem do card, PDF do relatório): abre o menu de compartilhar quando existe
// e, sem ele, baixa o arquivo. Devolve "compartilhado", "baixado" ou "cancelado".
export async function entregarArquivo(blob, nomeArquivo, titulo) {
  const arquivo = new File([blob], nomeArquivo, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: titulo });
      return "compartilhado";
    } catch (err) {
      if (err && err.name === "AbortError") return "cancelado";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "baixado";
}
