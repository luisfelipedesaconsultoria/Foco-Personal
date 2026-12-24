import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Carimbo de versão: qual commit e quando foi compilado. Aparece no rodapé do Perfil, vai junto de cada erro capturado e fica em
// /versao.json (o app confere se há versão nova; o teste pós-deploy confere se o que subiu é o que foi compilado).
function commitAtual() {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return (process.env.GITHUB_SHA || "").slice(0, 7) || "dev";
  }
}
const versao = { commit: commitAtual(), data: new Date().toISOString() };

export default defineConfig({
  define: { __VERSAO__: JSON.stringify(versao) },
  plugins: [
    react(),
    {
      name: "foco-versao",
      generateBundle() {
        this.emitFile({ type: "asset", fileName: "versao.json", source: JSON.stringify(versao) });
      },
    },
  ],
  server: { port: 5173, allowedHosts: true },
});
