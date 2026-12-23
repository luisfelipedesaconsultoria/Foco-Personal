// Relatório em PDF da avaliação física avulsa: o que o personal entrega ao cliente.
// A biblioteca de PDF (jsPDF, licença MIT) só é baixada quando o personal toca em "Gerar PDF": não pesa no resto do app.
// Os números são os que o servidor calculou e guardou (resultado de cada avaliação); aqui só se desenha.
import { modeloPorId, linhasResultado } from "./avaliacoes";

const MARGEM = 44;
const LARGURA = 595.28; // A4 em pontos
const ALTURA = 841.89;
const COR_TEXTO = [30, 34, 40];
const COR_APOIO = [110, 116, 126];
const COR_LINHA = [220, 223, 228];

// A fonte padrão do PDF cobre o português; troca só o que ela não tem (travessões e aspas curvas).
const limpo = (s) => String(s == null ? "" : s).replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...");

const dataBR = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
const num = (n) => String(n).replace(".", ",");

function idadeEm(nascimento, dataISO) {
  if (!nascimento) return null;
  const [by, bm, bd] = nascimento.split("-").map(Number);
  const [ay, am, ad] = dataISO.split("-").map(Number);
  const idade = ay - by - (am < bm || (am === bm && ad < bd) ? 1 : 0);
  return idade >= 0 && idade < 121 ? idade : null;
}

const corDaMarca = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
  return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : [200, 150, 0];
};

// Medidas de um modelo pronto em linhas { rotulo, valor } (sem sexo e idade, que vão no cabeçalho do relatório).
export function linhasDasMedidas(av) {
  const modelo = modeloPorId(av.tipo);
  if (!modelo) return [];
  return modelo.campos.filter((c) => av.medidas?.[c.key] !== undefined).map((c) => ({ rotulo: c.label, valor: `${num(av.medidas[c.key])}${c.unit ? ` ${c.unit}` : ""}` }));
}

// avaliacao: um item de GET /api/avaliacoes-avulsas. personal: { nome, marca, marcaCor? }. Devolve um Blob application/pdf.
export async function gerarPdfAvaliacao(avaliacao, personal = {}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const marca = corDaMarca(personal.marcaCor);
  const a = avaliacao.avaliado || {};
  let y = 0;

  const texto = (t, x, yy, { tamanho = 10.5, negrito = false, cor = COR_TEXTO, alinhar = "left" } = {}) => {
    doc.setFont("helvetica", negrito ? "bold" : "normal");
    doc.setFontSize(tamanho);
    doc.setTextColor(...cor);
    doc.text(Array.isArray(t) ? t.map(limpo) : limpo(t), x, yy, { align: alinhar });
  };
  const rodape = () => {
    const paginas = doc.getNumberOfPages();
    for (let p = 1; p <= paginas; p += 1) {
      doc.setPage(p);
      doc.setDrawColor(...COR_LINHA);
      doc.line(MARGEM, ALTURA - 52, LARGURA - MARGEM, ALTURA - 52);
      texto("Relatório informativo. Não substitui avaliação ou diagnóstico médico.", MARGEM, ALTURA - 36, { tamanho: 8.5, cor: COR_APOIO });
      texto(`${p} / ${paginas}`, LARGURA - MARGEM, ALTURA - 36, { tamanho: 8.5, cor: COR_APOIO, alinhar: "right" });
    }
  };
  const garantir = (altura) => {
    if (y + altura > ALTURA - 70) {
      doc.addPage();
      y = MARGEM;
    }
  };
  const titulo = (t) => {
    garantir(40);
    y += 8;
    doc.setFillColor(...marca);
    doc.rect(MARGEM, y - 11, 3, 14, "F");
    texto(t, MARGEM + 10, y, { tamanho: 12.5, negrito: true });
    y += 14;
  };
  const linha = (rotulo, valor, nota) => {
    garantir(20);
    texto(rotulo, MARGEM + 4, y);
    texto(valor, LARGURA - MARGEM - 4, y, { negrito: true, alinhar: "right" });
    if (nota) {
      y += 12;
      texto(nota, LARGURA - MARGEM - 4, y, { tamanho: 8.5, cor: COR_APOIO, alinhar: "right" });
    }
    doc.setDrawColor(...COR_LINHA);
    doc.line(MARGEM, y + 6, LARGURA - MARGEM, y + 6);
    y += 19;
  };

  // Faixa do topo: a marca do personal.
  doc.setFillColor(...COR_TEXTO);
  doc.rect(0, 0, LARGURA, 86, "F");
  doc.setFillColor(...marca);
  doc.rect(0, 86, LARGURA, 4, "F");
  texto(personal.marca || personal.nome || "Avaliação física", MARGEM, 42, { tamanho: 20, negrito: true, cor: [255, 255, 255] });
  texto(personal.marca && personal.nome ? `Personal: ${personal.nome}` : "Relatório de avaliação física", MARGEM, 62, { tamanho: 10.5, cor: [225, 228, 232] });
  y = 120;

  texto("Relatório de avaliação física", MARGEM, y, { tamanho: 17, negrito: true });
  y += 26;
  texto(a.nome || "Avaliado", MARGEM, y, { tamanho: 14, negrito: true });
  y += 17;
  const idade = idadeEm(a.nascimento, avaliacao.data);
  const dados = [`Avaliação de ${dataBR(avaliacao.data)}`, idade != null ? `${idade} anos` : null, a.genero === "masculino" ? "Masculino" : a.genero === "feminino" ? "Feminino" : null].filter(Boolean);
  texto(dados.join("  |  "), MARGEM, y, { cor: COR_APOIO });
  y += 10;

  for (const av of avaliacao.avaliacoes || []) {
    const modelo = modeloPorId(av.tipo);
    titulo(modelo ? modelo.nome : "Avaliação");
    y += 6;
    for (const l of linhasDasMedidas(av)) linha(l.rotulo, l.valor);
    const resultados = linhasResultado(av.resultado).filter((l) => l.rotulo !== "Aviso");
    if (resultados.length) {
      y += 4;
      texto("Resultados calculados", MARGEM + 4, y, { tamanho: 9.5, negrito: true, cor: COR_APOIO });
      y += 14;
      for (const l of resultados) linha(l.rotulo, l.valor, l.nota);
    }
    if (av.observacoes) {
      garantir(30);
      const partes = doc.splitTextToSize(limpo(av.observacoes), LARGURA - 2 * MARGEM - 8);
      texto(partes, MARGEM + 4, y, { tamanho: 9.5, cor: COR_APOIO });
      y += partes.length * 12 + 4;
    }
  }

  if ((avaliacao.testes || []).length) {
    titulo("Testes físicos");
    y += 6;
    for (const t of avaliacao.testes) linha(t.nome, t.texto);
  }

  if (avaliacao.observacoes) {
    titulo("Observações do personal");
    y += 4;
    const partes = doc.splitTextToSize(limpo(avaliacao.observacoes), LARGURA - 2 * MARGEM - 8);
    for (const p of partes) {
      garantir(16);
      texto(p, MARGEM + 4, y);
      y += 14;
    }
  }

  rodape();
  return doc.output("blob");
}

export const nomeDoArquivoPdf = (avaliacao) => `avaliacao-${String(avaliacao.avaliado?.nome || "avaliado").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${avaliacao.data}.pdf`;
