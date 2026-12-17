// Página pública do personal: endereço, preço e mensagem de contato.

export const SERVICOS_MAX = 6;

// "Ana Paula Fit!" -> "ana-paula-fit" (igual ao servidor, que é quem manda).
export const slugDe = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

export const urlDaPagina = (slug, origem = typeof window !== "undefined" ? window.location.origin : "") => `${origem}/t/${slug}`;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const rotuloPreco = (p) => (p == null ? "" : p === 0 ? "Grátis" : brl.format(p));

export const PAGINA_VAZIA = {
  ativa: false,
  slug: "",
  titulo: "",
  apresentacao: "",
  cref: "",
  whatsapp: "",
  botaoWhatsapp: true,
  formulario: true,
  mostrarPrecos: false,
  servicos: [],
  vendas: null,
};

// Quem pediu para treinar e espera uma ação sua: ainda não foi chamado, ou foi chamado e passou do prazo sem desfecho.
export const pedeAcao = (i) => i.status === "novo" || !!i.retomar;

export const mensagemPara = (nome) => `Oi${nome ? `, ${String(nome).split(" ")[0]}` : ""}! Vi seu contato pela minha página e vamos conversar sobre o seu treino. Qual é o seu objetivo?`;
