// Só o que pega bug de verdade (variável que não existe, Hook fora de lugar); estilo não é assunto do ESLint aqui.
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  { ignores: ["dist/**", "functions/**", "node_modules/**", "public/**", ".firebase/**"] },
  {
    linterOptions: { reportUnusedDisableDirectives: "off" },
    files: ["src/**/*.{js,jsx}", "scripts/**/*.mjs", "vite.config.js", "tailwind.config.js", "postcss.config.js"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", parserOptions: { ecmaFeatures: { jsx: true } }, globals: { ...globals.browser, ...globals.node, __VERSAO__: "readonly" } },
    plugins: { "react-hooks": reactHooks },
    rules: {
      "no-undef": "error",
      "no-dupe-keys": "error",
      "no-unreachable": "error",
      "no-self-assign": "error",
      "no-const-assign": "error",
      "no-redeclare": "error",
      "react-hooks/rules-of-hooks": "error",
    },
  },
];
