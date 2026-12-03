import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
import { aplicarEscala } from "./lib/escalaTexto";
import { aplicarTema, acompanharTemaDoAparelho } from "./lib/tema";
import { capturarInstalacao } from "./lib/pwa";

if (import.meta.env.VITE_ENABLE_DEMO === "true") {
  const t = new URLSearchParams(window.location.search).get("tema");
  if (t === "claro" || t === "escuro") window.localStorage.setItem("tema", t);
}
aplicarTema();
acompanharTemaDoAparelho();
aplicarEscala();
capturarInstalacao();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
