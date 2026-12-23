// Vendas avulsas, lado da tela. A conta que vale é a do servidor (functions/lib/vendas.js calcularPacote); esta é a mesma, só para o personal ver
// o total mudar enquanto escolhe a quantidade e o desconto. functions/test/vendas.test.js confere que as duas dão o mesmo resultado.

import { reaisParaCentavos, formatBRL, formatDateBR } from "./format.js";

export const QUANTIDADES_RAPIDAS = [4, 8, 10, 12, 20];

// { valorHora (texto em reais), quantidade, descontoTipo: 'pct'|'reais', descontoValor (texto) } -> { bruto, desconto, total } em centavos, ou { erro }.
export function calcularPacote({ valorHora, quantidade, descontoTipo = "pct", descontoValor = "" }) {
  const hora = reaisParaCentavos(valorHora);
  const qtd = Number(quantidade);
  if (!hora || hora <= 0) return { erro: "Informe o valor da hora." };
  if (!Number.isInteger(qtd) || qtd < 1 || qtd > 200) return { erro: "A quantidade fica entre 1 e 200 aulas." };
  const bruto = hora * qtd;
  let desconto = 0;
  if (String(descontoValor).trim() !== "") {
    if (descontoTipo === "pct") {
      const pct = Number(String(descontoValor).replace(",", "."));
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) return { erro: "O desconto em % fica entre 0 e 100." };
      desconto = Math.round((bruto * pct) / 100);
    } else {
      const reais = reaisParaCentavos(descontoValor);
      if (reais === undefined || reais === null) return { erro: "Desconto inválido." };
      if (reais > bruto) return { erro: "O desconto não pode ser maior que o valor do pacote." };
      desconto = reais;
    }
  }
  return { bruto, desconto, total: bruto - desconto };
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// "7 de 10 aulas · até 15/03/2027" (pacote) — a linha que mostra o saldo.
export function textoDoSaldo(v) {
  if (v.tipo !== "pacote") return null;
  const base = `${v.saldo} de ${plural(v.quantidade, "aula", "aulas")}`;
  if (v.situacao === "acabou") return `Acabou · ${plural(v.quantidade, "aula dada", "aulas dadas")}`;
  if (v.situacao === "vencido") return `Venceu em ${formatDateBR(v.validadeEm)} · sobraram ${plural(v.saldo, "aula", "aulas")}`;
  return `${base}${v.validadeEm ? ` · até ${formatDateBR(v.validadeEm)}` : ""}`;
}

// "10 × R$ 120,00, menos R$ 120,00" — a conta que o personal confere antes de registrar.
export function textoDaConta(conta, quantidade, valorHora) {
  const hora = reaisParaCentavos(valorHora);
  if (conta.erro) return conta.erro;
  return `${quantidade} × ${formatBRL(hora)}${conta.desconto ? `, menos ${formatBRL(conta.desconto)} de desconto` : ""}`;
}
