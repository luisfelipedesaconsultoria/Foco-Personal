// Número que conta até o valor (o "pop" de conquista no fim do treino): curva que começa rápida e assenta no valor final.
// Puro, para testar sem tela. O componente que usa é src/components/Contagem.jsx.
export const DURACAO_CONTAGEM_MS = 700;

// Valor mostrado `t` ms depois do começo, contando de 0 até `para`. Sempre termina EXATAMENTE em `para`; valor inválido vira 0.
export function valorNaContagem(para, t, duracao = DURACAO_CONTAGEM_MS) {
  const alvo = Number(para);
  if (!Number.isFinite(alvo)) return 0;
  if (!(t > 0)) return 0;
  if (t >= duracao || duracao <= 0) return alvo;
  const p = t / duracao;
  const suave = 1 - (1 - p) ** 3; // ease-out cúbico
  return Number.isInteger(alvo) ? Math.round(alvo * suave) : alvo * suave;
}
