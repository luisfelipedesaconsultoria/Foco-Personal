// Leitura periódica que só roda com a aba à vista. Aba oculta (tela apagada, outro app na frente) não gera chamada ao servidor;
// ao voltar, cada tela já se atualiza no próprio evento de visibilidade ou no próximo ciclo. Devolve a função que para o relógio.
export function aCadaComAbaVisivel(fn, ms, doc = typeof document !== "undefined" ? document : null) {
  const t = setInterval(() => {
    if (!doc || doc.visibilityState === "visible") fn();
  }, ms);
  return () => clearInterval(t);
}
