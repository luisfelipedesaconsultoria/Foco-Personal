/** @type {import('tailwindcss').Config} */

// Todas as cores vêm de variáveis CSS (src/index.css), então o mesmo código
// serve para o tema escuro, o claro e a cor da marca de cada treinador.
const cor = (nome) => `rgb(var(--cor-${nome}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        fundo: cor("fundo"),
        superficie: cor("superficie"),
        "superficie-2": cor("superficie-2"),
        elevada: cor("superficie-elevada"),
        linha: cor("linha"),
        "linha-forte": cor("linha-forte"),
        texto: cor("texto"),
        "texto-2": cor("texto-2"),
        "texto-3": cor("texto-3"),
        marca: cor("marca"), // preenchimentos (botões, barras)
        "marca-texto": cor("marca-texto"), // texto e ícones sobre o fundo (contraste garantido)
        "marca-suave": cor("marca-suave"),
        "marca-fraca": "rgb(var(--cor-marca) / 0.14)",
        "marca-profunda": cor("marca-profunda"),
        "sobre-marca": cor("on-marca"), // texto sobre preenchimento da marca
        sucesso: cor("sucesso"),
        alerta: cor("alerta"),
        erro: cor("erro"),
        "erro-fill": cor("erro-fill"),
        info: cor("info"),
      },
      fontFamily: {
        sans: ["Figtree", "system-ui", "sans-serif"],
        display: ["Archivo", "Figtree", "system-ui", "sans-serif"],
        num: ["Archivo", "Figtree", "system-ui", "sans-serif"],
      },
      // "min-h-screen" usa a altura dinâmica do celular (descontando a barra
      // do navegador), com 100vh de reserva para navegadores antigos.
      minHeight: { screen: ["100vh", "100dvh"] },
      borderRadius: {
        "2xl": "14px",
        "3xl": "14px",
        folha: "var(--raio-folha)",
        cartao: "var(--raio-cartao)",
        controle: "var(--raio-controle)",
        selo: "var(--raio-selo)",
        segmento: "var(--raio-segmento)",
      },
      // Escala de texto fechada (Padrão Foco v3). Só o tamanho: a altura de linha segue o contexto da tela.
      fontSize: {
        selo: "0.6875rem",
        legenda: "0.78125rem",
        apoio: "0.84375rem",
        corpo: "0.9375rem",
        secao: "1.0625rem",
        "numero-medio": "1.25rem",
        titulo: "1.5rem",
        "numero-grande": "2rem",
        display: "2.125rem",
        heroi: "3.5rem",
      },
      transitionDuration: { toque: "var(--mov-toque)", rapido: "var(--mov-rapido)", pagina: "var(--mov-pagina)", lista: "var(--mov-lista)", folha: "var(--mov-folha)", saida: "var(--mov-saida)" },
      transitionTimingFunction: { suave: "var(--curva-suave)", entrada: "var(--curva-entrada)", saida: "var(--curva-saida)" },
      boxShadow: {
        flutuante: "var(--sombra-flutuante)",
      },
    },
  },
  plugins: [],
};
