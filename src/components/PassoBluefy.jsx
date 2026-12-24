import React from "react";
import { Card, TextoDestacado } from "./ui";
import { ehIOS } from "../lib/pwa";
import { origemDoApp } from "../lib/endereco";

// Bracelete de batimento sem Bluetooth no navegador: no iPhone o jeito é o Bluefy, e isso precisa ser sabido ANTES da aula
// (é um app à parte e pede novo login). `supported` = hr.supported. Quando o aparelho já conecta, não aparece nada.
const PASSOS = [
  "Instale o app Bluefy (grátis, na App Store).",
  "Abra o Bluefy e digite o endereço do app:",
  "Entre de novo com o seu e-mail e a sua senha. O login do app instalado na tela inicial não vale no Bluefy.",
  "Ligue o bracelete e toque em Conectar. Pronto: o treino e a aula seguem normais.",
];

export default function PassoBluefy({ supported, compacto = false, className = "" }) {
  if (supported) return null;
  if (!ehIOS()) {
    return <TextoDestacado compacto className={className} texto={"Este navegador não conecta braceletes. Use o Chrome ou o Edge, no computador ou no Android. O treino e a aula funcionam normalmente sem o bracelete."} />;
  }
  const Caixa = compacto ? "div" : Card;
  return (
    <Caixa className={`${compacto ? "rounded-cartao bg-superficie-2 p-3.5" : ""} ${className}`} data-testid="passo-bluefy">
      <div className="font-bold text-corpo">No iPhone, o bracelete conecta pelo Bluefy</div>
      <div className="text-legenda text-texto-2 mt-0.5">Deixe isto pronto antes da aula. Leva dois minutos.</div>
      <ol className="mt-2.5 space-y-2 text-apoio leading-relaxed list-decimal pl-5">
        {PASSOS.map((p, i) => (
          <li key={p}>
            {p}
            {i === 1 && <div className="select-all break-all font-bold text-texto mt-0.5">{origemDoApp()}</div>}
          </li>
        ))}
      </ol>
    </Caixa>
  );
}
