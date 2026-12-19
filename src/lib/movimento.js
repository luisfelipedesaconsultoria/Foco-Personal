// Assinatura de movimento: o jeito do app se mexer (respostas, entradas, mola das conquistas e vibração). O personal escolhe para
// todos os alunos dele e abre exceção por aluno (regra `movimento.assinatura`, functions/lib/regras.js). "Firme" é o movimento de
// sempre. As medidas de cada assinatura ficam em src/index.css ([data-movimento="..."]); aqui ficam os nomes, os textos e a vibração.
// Quem pede menos movimento no aparelho (prefers-reduced-motion) não vê animação em nenhuma delas.

export const ASSINATURA_PADRAO = "firme";

export const ASSINATURAS = [
  { id: "firme", nome: "Firme", texto: "O movimento de sempre: resposta rápida e um pouco de mola nas conquistas.", vibracao: [15, 40, 25] },
  { id: "suave", nome: "Suave", texto: "Mais calma: sem mola, entradas mais longas e vibração curta. Combina com quem treina por saúde e bem-estar.", vibracao: [12] },
  { id: "vibrante", nome: "Vibrante", texto: "Mais energia: mola forte nas conquistas, entradas rápidas e vibração em pulsos. Combina com quem treina por desempenho.", vibracao: [20, 30, 20, 30, 45] },
];

export const assinaturaValida = (id) => ASSINATURAS.some((a) => a.id === id);
export const rotuloAssinatura = (id) => (ASSINATURAS.find((a) => a.id === id) || ASSINATURAS[0]).nome;

// A assinatura que vale para quem usa o app: a do perfil (já com a exceção do aluno resolvida pelo servidor), senão a de sempre.
export const assinaturaDe = (regras) => {
  const id = regras && regras.movimento && regras.movimento.assinatura;
  return assinaturaValida(id) ? id : ASSINATURA_PADRAO;
};

const raizPadrao = () => (typeof document !== "undefined" ? document.documentElement : null);

// Liga a assinatura no app inteiro (o CSS lê o atributo).
export function aplicarAssinatura(id, raiz = raizPadrao()) {
  if (!raiz || !raiz.dataset) return;
  raiz.dataset.movimento = assinaturaValida(id) ? id : ASSINATURA_PADRAO;
}

// O padrão de vibração do sucesso na assinatura que está valendo agora.
export function vibracaoDeSucesso(raiz = raizPadrao()) {
  const id = raiz && raiz.dataset ? raiz.dataset.movimento : null;
  return (ASSINATURAS.find((a) => a.id === id) || ASSINATURAS[0]).vibracao;
}

// Vibra o sucesso. O navegador só deixa vibrar depois de um toque da pessoa na página; antes disso, não tenta (senão só reclama no console).
export function vibrarSucesso(nav = typeof navigator !== "undefined" ? navigator : null) {
  try {
    if (!nav || typeof nav.vibrate !== "function") return;
    if (nav.userActivation && !nav.userActivation.hasBeenActive) return;
    nav.vibrate(vibracaoDeSucesso());
  } catch {
    /* sem vibração neste aparelho */
  }
}
