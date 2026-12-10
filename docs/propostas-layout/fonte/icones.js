// Conjunto de ícones proposto: desenhado numa grade de 24 px, com três camadas.
//   f = preenchimento (aparece no duotone e no sólido)
//   s = contorno principal (sempre visível)
//   k = detalhe interno (no sólido vira "recorte" na cor da superfície)
const R = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const P = (d) => `<path d="${d}"/>`;

const CASA = "M4 10.8 12 4l8 6.8v8.4a1.3 1.3 0 0 1-1.3 1.3H5.3A1.3 1.3 0 0 1 4 19.2z";
const CHAMA = "M12 2.8c.7 2.7 2.3 4.1 3.7 5.7C17.1 10.1 18.2 11.9 18.2 14.2a6.2 6.2 0 0 1-12.4 0c0-1.8.7-3.2 1.9-4.5.2 1.2.8 1.9 1.8 2.2C9.2 9 10.1 5.5 12 2.8z";
const CORACAO = "M12 20.2s-7.5-4.3-7.5-10A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.8c0 5.7-7.5 10-7.5 10z";
const BALAO = "M6 5h12a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 18 17h-6.2L8 20.2V17H6a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 6 5z";
const SINO = "M6.2 16.5V11a5.8 5.8 0 0 1 11.6 0v5.5l1.4 2H4.8z";
const TACA = "M8 4h8v5.2a4 4 0 0 1-8 0z";
const KB = "M12 9.6c4.2 0 6.8 2.3 6.8 5.7 0 3.2-2.6 5.5-6.8 5.5s-6.8-2.3-6.8-5.5c0-3.4 2.6-5.7 6.8-5.7z";

export const ICONES = {
  inicio: { rotulo: "Início", f: P(CASA), s: P(CASA), k: P("M9.8 20.5v-4.3a2.2 2.2 0 0 1 4.4 0v4.3") },
  atencao: { rotulo: "Atenção", f: C(12, 12, 9), s: C(12, 12, 9), k: P("M12 7.6v5.2M12 16.4h.01") },
  alunos: { rotulo: "Alunos", f: C(9, 8, 3.2) + C(17, 9, 2.5), s: C(9, 8, 3.2) + C(17, 9, 2.5) + P("M3.5 19.5c0-3.2 2.4-5.2 5.5-5.2s5.5 2 5.5 5.2M15.8 14.6c2.9-.3 4.9 1.6 4.9 4.4"), k: "" },
  mais: { rotulo: "Mais", f: R(13.5, 13.5, 6.5, 6.5, 1.8), s: R(4, 4, 6.5, 6.5, 1.8) + R(13.5, 4, 6.5, 6.5, 1.8) + R(4, 13.5, 6.5, 6.5, 1.8) + R(13.5, 13.5, 6.5, 6.5, 1.8), k: "" },
  treino: { rotulo: "Treino", f: R(5, 6.5, 3.2, 11, 1.2) + R(15.8, 6.5, 3.2, 11, 1.2), s: R(5, 6.5, 3.2, 11, 1.2) + R(15.8, 6.5, 3.2, 11, 1.2) + P("M8.2 12h7.6M2.8 9.8v4.4M21.2 9.8v4.4"), k: "" },
  tempo: { rotulo: "Descanso", f: C(12, 13.5, 7.5), s: C(12, 13.5, 7.5) + P("M9.5 3h5M12 3v3"), k: P("M12 13.5l2.8-2.7") },
  chama: { rotulo: "Sequência", f: P(CHAMA), s: P(CHAMA), k: P("M12 20.3a2.9 2.9 0 0 1-2.9-2.9c0-1.5 1.1-2.4 2.9-4.2 1.8 1.8 2.9 2.7 2.9 4.2a2.9 2.9 0 0 1-2.9 2.9z") },
  agenda: { rotulo: "Agenda", f: R(3.5, 5, 17, 15.5, 3), s: R(3.5, 5, 17, 15.5, 3) + P("M8 3v4M16 3v4"), k: P("M3.5 10h17M9.3 15.2l1.9 1.9 3.6-3.6") },
  financeiro: { rotulo: "Financeiro", f: R(3, 6.5, 18, 11, 2.5), s: R(3, 6.5, 18, 11, 2.5), k: C(12, 12, 2.6) + P("M6.6 12h.01M17.4 12h.01") },
  mensagem: { rotulo: "Mensagem", f: P(BALAO), s: P(BALAO), k: P("M8 9.5h8M8 12.8h5") },
  video: { rotulo: "Vídeo", f: R(3, 5.5, 18, 13, 3), s: R(3, 5.5, 18, 13, 3), k: P("M10.6 9.4v5.2l4.2-2.6z") },
  relatorio: { rotulo: "Relatório", f: R(4, 4, 16, 16, 3.2), s: R(4, 4, 16, 16, 3.2), k: P("M8.5 16v-3M12 16V8.5M15.5 16v-5") },
  cardio: { rotulo: "Cardio", f: P(CORACAO), s: P(CORACAO), k: P("M7.2 12h2.2l1.4-2.6 2 5 1.4-2.4h2.6") },
  feito: { rotulo: "Feito", f: C(12, 12, 9), s: C(12, 12, 9), k: P("m8 12.3 2.8 2.8 5.4-5.6") },
  busca: { rotulo: "Buscar", f: C(11, 11, 6.5), s: C(11, 11, 6.5) + P("m16 16 4.5 4.5"), k: "" },
  novo: { rotulo: "Novo", f: "", s: P("M12 5v14M5 12h14"), k: "" },
  trocar: { rotulo: "Trocar", f: "", s: P("M7.5 4 4 7.5 7.5 11M4 7.5h13a3 3 0 0 1 3 3V11M16.5 13l3.5 3.5-3.5 3.5M20 16.5H7a3 3 0 0 1-3-3V13"), k: "" },
  kettlebell: { rotulo: "Kettlebell", f: P(KB), s: P(KB) + P("M8.4 10.2V7.7A3.6 3.6 0 0 1 12 4.1a3.6 3.6 0 0 1 3.6 3.6v2.5"), k: "" },
  meta: { rotulo: "Meta", f: C(12, 12, 9), s: C(12, 12, 9) + C(12, 12, 4.8), k: C(12, 12, .8) },
  ajustes: { rotulo: "Ajustes", f: C(15, 7, 2.3) + C(9, 17, 2.3), s: P("M4 7h8.7M17.3 7H20M4 17h2.7M11.3 17H20") + C(15, 7, 2.3) + C(9, 17, 2.3), k: "" },
  perfil: { rotulo: "Perfil", f: C(12, 8.5, 3.8), s: C(12, 8.5, 3.8) + P("M5 20.2c.6-3.6 3.5-6 7-6s6.4 2.4 7 6"), k: "" },
  trofeu: { rotulo: "Conquistas", f: P(TACA), s: P(TACA) + P("M8 6.2H5v1.3A3 3 0 0 0 8 10.5M16 6.2h3v1.3a3 3 0 0 1-3 3M12 13.2v3.3M9.5 20h5M10.3 16.5h3.4V20h-3.4"), k: "" },
  periodizacao: { rotulo: "Periodização", f: P("M3 19h4.5v-4h4.5v-4h4.5V6.5H21V19z"), s: P("M3 19h4.5v-4h4.5v-4h4.5V6.5H21"), k: "" },
  aviso: { rotulo: "Avisos", f: P(SINO), s: P(SINO) + P("M10 20.7a2.2 2.2 0 0 0 4 0"), k: "" },
};

// estilos: linha | duotone | solido | tile
export function ic(nome, estilo = "linha", tam = 22) {
  const d = ICONES[nome];
  if (!d) return "";
  const cls = estilo === "duotone" ? "ic-duo" : estilo === "solido" ? "ic-sol" : "ic-lin";
  return `<svg class="ic ${cls}" width="${tam}" height="${tam}" viewBox="0 0 24 24" aria-hidden="true"><g class="f">${d.f}</g><g class="s">${d.s}</g><g class="k">${d.k}</g></svg>`;
}
