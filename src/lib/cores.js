// Cores semânticas para usar em estilo em linha (style={{ color: CORES.alerta }}): acompanham o tema claro/escuro, ao contrário de um hex solto.
// Em className, use as classes do Tailwind (text-alerta, bg-erro/10, border-marca-texto/50). Hex só nas exceções nomeadas
// (zonas de frequência cardíaca, tile branco da logo, véu).
export const CORES = {
  alerta: "rgb(var(--cor-alerta))",
  erro: "rgb(var(--cor-erro))",
  erroFill: "rgb(var(--cor-erro-fill))",
  sucesso: "rgb(var(--cor-sucesso))",
  info: "rgb(var(--cor-info))",
  marcaTexto: "rgb(var(--cor-marca-texto))",
  neutro: "rgb(var(--cor-superficie-2))",
};
