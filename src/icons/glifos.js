// Glifos Foco: grade de 24 px, traço reto (cantos vivos, pontas retas) e UMA marca de foco sólida em cada desenho.
//   s = corpo do ícone (só traço)
//   f = marca de foco (preenchida; no menu acende na cor da marca do personal quando a aba está ativa)
const R = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const P = (d) => `<path d="${d}"/>`;

export const ICONES = {
  inicio: { rotulo: "Início", s: P("M2.5 11.5 12 3l9.5 8.5") + P("M5 10v11h14V10"), f: R(10, 14, 4, 7) },
  atencao: { rotulo: "Atenção", s: P("M12 3 22 20.5H2z"), f: R(11, 9, 2, 5.5) + R(11, 16, 2, 2) },
  alunos: { rotulo: "Alunos", s: C(8.5, 7.5, 3) + P("M2.5 20.5v-2l2.5-4h7l2.5 4v2z"), f: C(17.5, 8.5, 2.4) + P("M16 14h3l2.5 4v2.5H17z") },
  mais: { rotulo: "Mais", s: R(3.5, 3.5, 7, 7) + R(13.5, 3.5, 7, 7) + R(3.5, 13.5, 7, 7), f: R(13.5, 13.5, 7, 7) },
  treino: { rotulo: "Treino", s: R(5, 6, 3, 12) + R(16, 6, 3, 12) + P("M2 12h3M19 12h3M8 12h2M14 12h2"), f: R(10, 10.5, 4, 3) },
  tempo: { rotulo: "Descanso", s: C(12, 13.5, 8) + P("M9 2.5h6M12 2.5v3"), f: R(11, 8, 2, 6.5) },
  chama: { rotulo: "Sequência", s: P("M12 2.5c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.3-4 2.5-5 0 1.8.8 2.8 1.8 3C10.6 8 11 5 12 2.5z"), f: P("M12 20a2.6 2.6 0 0 1-2.6-2.6c0-1.4 1-2.2 2.6-3.6 1.6 1.4 2.6 2.2 2.6 3.6A2.6 2.6 0 0 1 12 20z") },
  agenda: { rotulo: "Agenda", s: R(3.5, 5, 17, 15.5) + P("M8 2.5v5M16 2.5v5M3.5 10h17"), f: R(13, 13, 4, 4) },
  financeiro: { rotulo: "Financeiro", s: R(2.5, 5.5, 19, 13) + P("M2.5 10h19"), f: R(15, 13, 4, 2.6) },
  mensagem: { rotulo: "Mensagem", s: P("M3 4.5h18v13h-8.5L7 21.5v-4H3z"), f: R(7, 9, 10, 2.4) },
  video: { rotulo: "Vídeo", s: R(2.5, 5.5, 14, 13) + P("M16.5 10.5 21.5 7v10l-5-3.5"), f: P("M7.5 9 12 12l-4.5 3z") },
  relatorio: { rotulo: "Relatório", s: R(3.5, 13, 4, 8) + R(10, 8.5, 4, 12.5), f: R(16.5, 3.5, 4, 17.5) },
  cardio: { rotulo: "Cardio", s: P("M2 13h5l2.2-6 4 11.5 2.3-6.5 1.2 1H22"), f: C(9.2, 5, 2) },
  feito: { rotulo: "Feito", s: R(3.5, 3.5, 17, 17) + P("m7.8 12.4 3 3 5.6-6"), f: "" },
  busca: { rotulo: "Buscar", s: C(10.5, 10.5, 6.5) + P("M15.5 15.5 21 21"), f: "" },
  novo: { rotulo: "Novo", s: P("M12 4v16M4 12h16"), f: "" },
  trocar: { rotulo: "Trocar", s: P("M3.5 8h16M15.5 4l4 4-4 4M20.5 16h-16M8.5 12l-4 4 4 4"), f: "" },
  kettlebell: { rotulo: "Kettlebell", s: P("M5.5 21h13l1-8-3.5-3.5H8L4.5 13z") + P("M8.5 9.5v-3h7v3"), f: R(10, 14, 4, 3) },
  meta: { rotulo: "Meta", s: C(12, 12, 8) + P("M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"), f: C(12, 12, 2.6) },
  ajustes: { rotulo: "Ajustes", s: P("M3 7h9M18 7h3M3 17h3M12 17h9") + R(6, 14.5, 6, 5), f: R(12, 4.5, 6, 5) },
  perfil: { rotulo: "Perfil", s: P("M4 21v-2l3.5-5h9l3.5 5v2z"), f: C(12, 7.5, 3.6) },
  trofeu: { rotulo: "Conquistas", s: P("M7 3.5h10v6a5 5 0 0 1-10 0z") + P("M7 5.5H3.5v2A3.5 3.5 0 0 0 7 11M17 5.5h3.5v2a3.5 3.5 0 0 1-3.5 3.5M12 14.5V18M8 21h8M9.5 18h5"), f: R(10.5, 6.5, 3, 4) },
  periodizacao: { rotulo: "Periodização", s: P("M3 21h18V3h-4.5v4.5H12V12H7.5v4.5H3z"), f: R(16.5, 3, 4.5, 4.5) },
  aviso: { rotulo: "Avisos", s: P("M5.5 16V10.5a6.5 6.5 0 0 1 13 0V16l1.5 2.5H4z"), f: R(10, 20.5, 4, 2.2) },
  camera: { rotulo: "Câmera", s: P("M3 7.5h4.5L9 4.5h6l1.5 3H21v13H3z"), f: C(12, 14, 3.2) },
  local: { rotulo: "Local", s: P("M12 22 5 11.5a7 7 0 1 1 14 0z"), f: C(12, 9.5, 2.4) },
  balanca: { rotulo: "Peso", s: R(3.5, 3.5, 17, 17) + P("M7.5 9a6 6 0 0 1 9 0"), f: R(11, 8, 2, 4) },
  bandeira: { rotulo: "Meta de peso", s: P("M5 22V3") + P("M5 4h14l-3 4.5 3 4.5H5"), f: R(7.5, 6.5, 4, 3.5) },
  escudo: { rotulo: "Plataforma", s: P("M12 2.5 20 5.5v6.5c0 4.5-3.3 8-8 9.5-4.7-1.5-8-5-8-9.5V5.5z"), f: R(9, 9, 6, 6) },
};
