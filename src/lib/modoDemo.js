// Demonstração pública (decidido em 23/12/2026): existe no endereço oficial, aparece na tela de login e funciona sem conta.
// Os dados são fictícios e ficam só na memória da aba: nada é salvo no servidor. O papel escolhido (aluno, treinador ou admin) fica na aba,
// para recarregar a página não jogar a pessoa de volta ao login; os dados de exemplo voltam ao início ("Reiniciar demonstração").
export const MODO_DEMO = true;
export const PAPEIS_DEMO = ["aluno", "treinador", "admin"];
export const TEXTO_DEMO = "Demonstração com dados fictícios. Nada que você fizer aqui é salvo.";

const CHAVE = "foco:demo-papel";

export function lerDemoSalvo() {
  try {
    const p = window.sessionStorage.getItem(CHAVE);
    return PAPEIS_DEMO.includes(p) ? p : null;
  } catch {
    return null;
  }
}

export function guardarDemo(papel) {
  try {
    if (papel) window.sessionStorage.setItem(CHAVE, papel);
    else window.sessionStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento: a demonstração segue, só não sobrevive ao recarregar */
  }
}
