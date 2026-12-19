// Página só de teste (não entra no app): monta useAlunos de verdade, com o servidor simulado por um fetch falso,
// para scripts/fluxos-cache.mjs provar a memória das listas sem depender do modo demonstração (que não usa memória).
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "../../src/hooks/useAuth";
import { useAlunos } from "../../src/hooks/useData";
import { apiPost } from "../../src/lib/api";

window.__rede = { atraso: 400, alunos: [{ id: "a", nome: "Ana" }], falha: false, chamadas: 0 };
window.fetch = (url, opcoes) =>
  new Promise((resolve) => {
    const r = window.__rede;
    const ehPost = opcoes && opcoes.method === "POST";
    if (!ehPost) r.chamadas += 1;
    const lista = r.alunos; // o que o servidor tinha QUANDO a leitura saiu
    setTimeout(() => {
      const corpo = r.falha && !ehPost ? { error: "falhou" } : ehPost ? { ok: true } : { alunos: lista };
      resolve(new Response(JSON.stringify(corpo), { status: r.falha && !ehPost ? 500 : 200, headers: { "Content-Type": "application/json" } }));
    }, ehPost ? 50 : r.atraso);
  });

function Tela() {
  const { data, loading, error } = useAlunos();
  return <div id="estado">{loading ? "carregando" : error ? `erro:${error}` : `lista:${(data || []).map((a) => a.nome).join(",")}`}</div>;
}

function App() {
  const [ligada, setLigada] = useState(false);
  window.__mostrar = (v) => setLigada(v);
  window.__gravar = () => apiPost("/api/qualquer", {});
  return <AuthProvider>{ligada ? <Tela /> : <div id="estado">fora</div>}</AuthProvider>;
}

createRoot(document.getElementById("raiz")).render(<App />);
