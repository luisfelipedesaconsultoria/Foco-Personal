/** @type {import('tailwindcss').Config} */

// Todas as cores vêm de variáveis CSS (src/index.css), então o mesmo código
// serve para o tema escuro, o claro e a cor da marca de cada treinador.
const cor = (nome) => `rgb(var(--c-${nome}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: cor("bg"),
        surface: cor("surface"),
        surface2: cor("surface2"),
        line: cor("line"),
        ink: cor("ink"),
        muted: cor("muted"),
        green: cor("marca"), // preenchimentos (botões, barras)
        greenText: cor("marca-texto"), // texto e ícones sobre o fundo (contraste garantido)
        greenSoft: cor("marca-suave"),
        greenDim: "rgb(var(--c-marca) / 0.14)",
        greenDeep: cor("marca-profunda"),
        onGreen: cor("on-marca"), // texto sobre preenchimento da marca
        coral: cor("coral"),
      },
      fontFamily: {
        sans: ["Figtree", "system-ui", "sans-serif"],
        display: ["Archivo", "Figtree", "system-ui", "sans-serif"],
        num: ["Archivo", "Figtree", "system-ui", "sans-serif"],
      },
      // "min-h-screen" usa a altura dinâmica do celular (descontando a barra
      // do navegador), com 100vh de reserva para navegadores antigos.
      minHeight: { screen: ["100vh", "100dvh"] },
      borderRadius: { "2xl": "1rem", "3xl": "1.5rem" },
      boxShadow: {
        glow: "0 0 28px rgb(var(--c-marca) / 0.28)",
        card: "var(--sombra-card)",
      },
    },
  },
  plugins: [],
};
