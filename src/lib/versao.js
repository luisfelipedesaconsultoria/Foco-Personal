// Carimbo de versão do app que está rodando: o commit e a data da compilação (injetados pelo Vite, ver vite.config.js).
// Sem o carimbo (testes, ferramentas), vale "dev".
export const VERSAO = typeof __VERSAO__ !== "undefined" ? __VERSAO__ : { commit: "dev", data: null };

// Há versão publicada diferente da que está rodando? Compara o carimbo de compilação (a data muda a cada publicação, mesmo sem commit novo).
// Sem carimbo de um dos lados (desenvolvimento, resposta quebrada) nunca acusa versão nova.
export function haVersaoNova(atual, remota) {
  const a = atual && atual.data;
  const r = remota && typeof remota === "object" ? remota.data : null;
  return typeof a === "string" && typeof r === "string" && a !== "" && r !== "" && a !== r;
}

// Em telas que não podem ser interrompidas (treino em andamento e atendimento) o aviso espera; ele só oferece, nunca recarrega sozinho.
export const emTelaOcupada = (caminho) => /^\/sessao(\/|$)/.test(caminho || "") || /(^|\/)atendimento(\/|$)/.test(caminho || "");

// "3ab12cd · 23/12/2026" — o que aparece no rodapé e nos pedidos de suporte.
export function textoVersao(v = VERSAO) {
  const dia = v.data ? new Date(v.data).toLocaleDateString("pt-BR") : "";
  return dia ? `${v.commit} · ${dia}` : v.commit;
}
