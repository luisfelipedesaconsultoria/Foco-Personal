// Valores da plataforma que o front mostra como texto. A fonte da verdade é o servidor (functions/lib/planos.js:
// PRECO_MENSAL e o `valor` que vem em `treinador.assinatura`); isto aqui é só o padrão para quando a resposta ainda não chegou.
import { formatBRL } from "./format";

export const PRECO_PADRAO_CENTAVOS = 2990;

// "R$ 29,90" (com espaço comum) a partir do valor da assinatura, se houver, ou do padrão.
export const precoDoPlano = (assinatura) =>
  formatBRL(assinatura && assinatura.valor != null ? assinatura.valor : PRECO_PADRAO_CENTAVOS).split(String.fromCharCode(160)).join(" ");
