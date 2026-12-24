import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
import { aplicarEscala } from "./lib/escalaTexto";
import { aplicarTema, acompanharTemaDoAparelho } from "./lib/tema";
import { capturarInstalacao, registrarCasca } from "./lib/pwa";
import { MODO_DEMO } from "./lib/modoDemo";

if (MODO_DEMO) {
  const t = new URLSearchParams(window.location.search).get("tema");
  if (t === "claro" || t === "escuro") window.localStorage.setItem("tema", t);
}
aplicarTema();
acompanharTemaDoAparelho();
aplicarEscala();
capturarInstalacao();
registrarCasca();
// No iPhone o efeito de toque (:active) só funciona se a página tiver um ouvinte de toque: sem isso o botão parece sem resposta.
document.addEventListener("touchstart", () => {}, { passive: true });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
