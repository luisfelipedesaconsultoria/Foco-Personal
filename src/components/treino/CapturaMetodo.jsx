import React from "react";
import { METODOS } from "../../lib/metodos";
import { suave } from "../../lib/tema";
import { CORES } from "../../lib/cores";

// O que o método prescrito pede para anotar, na própria tela da série (drop set: carga e repetições de cada drop;
// rest-pause: repetições depois de cada pausa; cluster: blocos...). As linhas vêm de capturaDoMetodo (src/lib/metodos.js).
// Cada campo tem − e +; vazio aparece como "—". Linhas opcionais ficam fechadas até tocar em "+ Mais um ...".

const kg = (n) => String(Math.round(Number(n) * 100) / 100).replace(".", ",");
const COR = CORES.alerta;

function Passo({ campo, valor, onMudar, rotulo }) {
  const ehKg = campo.tipo === "kg";
  const passo = ehKg ? 2.5 : 1;
  const unidade = ehKg ? "kg" : "rep";
  const muda = (d) => () => {
    if (valor == null) return onMudar(d > 0 ? campo.padrao ?? passo : null);
    const novo = Math.round((Number(valor) + d * passo) * 100) / 100;
    onMudar(novo <= 0 ? null : novo);
  };
  return (
    <div className="flex-1 min-w-0 h-[38px] rounded-controle bg-superficie border border-linha flex items-center">
      <button onClick={muda(-1)} aria-label={`Diminuir ${rotulo}`} className="w-[34px] h-full text-secao font-bold toque flex-shrink-0">−</button>
      <span className="flex-1 min-w-0 text-center leading-none" aria-live="polite">
        <span className="font-num text-corpo font-extrabold">{valor != null ? kg(valor) : "—"}</span>
        <span className="text-selo font-bold text-texto-2 ml-0.5">{unidade}</span>
      </span>
      <button onClick={muda(1)} aria-label={`Aumentar ${rotulo}`} className="w-[34px] h-full text-secao font-bold toque flex-shrink-0">+</button>
    </div>
  );
}

function SimNao({ valor, onMudar, rotulo }) {
  const botao = (v, texto) => (
    <button
      key={texto}
      onClick={() => onMudar(v)}
      aria-pressed={valor === v}
      aria-label={`${rotulo}: ${texto}`}
      className={`flex-1 h-[38px] rounded-controle border-2 text-apoio font-extrabold toque ${valor === v ? "bg-marca text-sobre-marca border-marca" : "border-linha bg-superficie text-texto"}`}
    >
      {texto}
    </button>
  );
  return <div className="flex-1 flex gap-1.5">{botao(true, "Sim")}{botao(false, "Não")}</div>;
}

export default function CapturaMetodo({ captura, extras, onMudar, onAbrir }) {
  if (!captura) return null;
  const nome = METODOS[captura.chave]?.nome || "Método";
  const aberta = (l) => l.campos.some((c) => extras[c.id] != null);
  let botaoJaMostrado = false;
  return (
    <div data-testid="captura-metodo" data-metodo={captura.chave} className="mt-2 rounded-cartao border px-2.5 py-2" style={{ borderColor: suave(COR, 45), background: suave(COR, 8) }}>
      <div className="text-selo font-extrabold tracking-[0.16em] uppercase mb-1.5" style={{ color: COR }}>
        {nome} · anote{captura.titulo ? ` · ${captura.titulo}` : ""}
      </div>
      <div className="space-y-1.5">
        {captura.linhas.map((l, i) => {
          if (l.opcional && !aberta(l)) {
            if (botaoJaMostrado) return null;
            botaoJaMostrado = true;
            return (
              <button key={i} onClick={() => onAbrir(i)} data-testid="captura-adicionar" className="w-full h-[34px] rounded-controle border border-dashed text-legenda font-extrabold toque" style={{ borderColor: suave(COR, 55), color: "rgb(var(--cor-texto))" }}>
                + {l.adicionar || "Adicionar"}
              </button>
            );
          }
          return (
            <div key={i} className="flex items-center gap-2" data-testid="captura-linha">
              <span className="w-[92px] flex-shrink-0 text-legenda font-extrabold leading-tight">{l.rotulo}</span>
              <div className="flex-1 min-w-0 flex gap-1.5">
                {l.campos.map((c) =>
                  c.tipo === "sim" ? (
                    <SimNao key={c.id} valor={extras[c.id]} rotulo={l.rotulo} onMudar={(v) => onMudar(c.id, v)} />
                  ) : (
                    <Passo key={c.id} campo={c} valor={extras[c.id]} rotulo={`${l.rotulo} ${c.tipo === "kg" ? "carga" : "repetições"}`} onMudar={(v) => onMudar(c.id, v)} />
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
