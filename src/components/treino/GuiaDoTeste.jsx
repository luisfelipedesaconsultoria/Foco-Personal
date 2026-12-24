import React, { useEffect, useState } from "react";
import { Sheet, PrimaryButton, OutlineButton } from "../ui";
import { ABAS_DO_GUIA, guiaDoTeste, mmss } from "../../lib/guiaTestes";
import { fonteDoTeste, padraoDe } from "../../lib/testes";
import { IconCheck } from "../../icons";

// Guia de aplicação do teste: a mesma ficha, na mesma ordem, para todos os testes (Preparar · Aplicar · Registrar).
// Os passos podem ser marcados na tela conforme o personal aplica, e testes com tempo têm o relógio aqui dentro.
// O relógio vive na tela de testes (não aqui), então fechar o guia não para a contagem.

const numFonte = { fontStretch: "70%", fontWeight: 800, letterSpacing: "-0.01em" };
const Rotulo = ({ children }) => <div className="text-selo font-extrabold tracking-[0.14em] uppercase text-texto-2 mb-1.5">{children}</div>;

// Tempo decorrido do relógio em segundos.
export const decorrido = (cron, agora = Date.now()) => (cron ? (cron.base || 0) + (cron.inicio ? agora - cron.inicio : 0) : 0) / 1000;

function Relogio({ def, guia, cron, onIniciar, onParar, onZerar, onUsar }) {
  const regressiva = guia.tempo.tipo === "regressiva";
  const [, tick] = useState(0);
  const correndo = !!cron?.inicio;
  useEffect(() => {
    if (!correndo) return undefined;
    const t = setInterval(() => tick((n) => n + 1), 200);
    return () => clearInterval(t);
  }, [correndo]);
  const seg = decorrido(cron);
  const restante = regressiva ? Math.max(0, guia.tempo.segundos - seg) : 0;
  const acabou = regressiva && !!cron && restante <= 0;
  const mostrar = regressiva ? (cron ? restante : guia.tempo.segundos) : seg;
  const parado = !!cron && !correndo && !acabou;
  return (
    <div className="rounded-cartao bg-superficie-2 border border-linha px-4 py-3 text-center" data-testid="relogio-teste">
      <div className="text-selo font-extrabold tracking-[0.14em] uppercase text-texto-2">{regressiva ? `Relógio do teste · ${mmss(guia.tempo.segundos)}` : "Cronômetro"}</div>
      <div className="font-display leading-none my-2" style={{ ...numFonte, fontSize: "3.25rem", color: acabou ? "rgb(var(--cor-marca-texto))" : undefined }} aria-live="off" data-testid="relogio-valor">{mmss(Math.ceil(mostrar - (regressiva ? 0 : 0.0001)))}{!regressiva && <span className="text-numero-medio text-texto-2">,{String(Math.floor((seg % 1) * 10))}</span>}</div>
      {acabou && <div className="text-apoio font-extrabold mb-2" style={{ color: "rgb(var(--cor-marca-texto))" }} data-testid="relogio-fim">Tempo! Conte e lance o resultado.</div>}
      <div className="flex gap-2">
        {!correndo && !acabou && <PrimaryButton onClick={onIniciar} className="!mt-0 flex-1 !min-h-[50px]" data-testid="relogio-iniciar">{parado ? "Continuar" : "Iniciar"}</PrimaryButton>}
        {correndo && <PrimaryButton onClick={onParar} className="!mt-0 flex-1 !min-h-[50px]" data-testid="relogio-parar">Parar</PrimaryButton>}
        {(cron || acabou) && <button type="button" onClick={onZerar} className="min-h-[50px] px-4 rounded-cartao bg-superficie border border-linha text-apoio font-bold toque" data-testid="relogio-zerar">Zerar</button>}
      </div>
      {!regressiva && parado && seg > 0 && (
        <OutlineButton onClick={onUsar} className="!mt-2" data-testid="relogio-usar">Usar {mmss(seg)}{def.unidade === "s" ? ` (${seg.toFixed(1).replace(".", ",")} s)` : ""} como resultado</OutlineButton>
      )}
    </div>
  );
}

export default function GuiaDoTeste({ def, titulo, explicacaoBiblioteca, aba, onAba, feitos = [], onPasso, cron, onIniciar, onParar, onZerar, onUsar, onClose }) {
  const g = guiaDoTeste(def);
  return (
    <Sheet title="Guia do teste" onClose={onClose}>
      <div data-testid="guia-teste">
        <div className="text-corpo font-extrabold leading-snug -mt-2 mb-3">{titulo}</div>
        <div className="flex gap-2 mb-4" role="tablist" aria-label="Etapas do guia">
          {ABAS_DO_GUIA.map((a) => (
            <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} onClick={() => onAba(a.id)} data-testid={`guia-aba-${a.id}`} className={`flex-1 min-h-[44px] rounded-controle border-[1.5px] text-apoio font-extrabold ${aba === a.id ? "bg-marca border-marca text-sobre-marca" : "border-linha text-texto-2 bg-superficie"}`}>
              {a.rotulo}
            </button>
          ))}
        </div>

        {aba === "preparar" && (
          <div className="space-y-4" data-testid="guia-preparar">
            <div>
              <Rotulo>Para que serve</Rotulo>
              <p className="text-corpo leading-relaxed">{g.serve}</p>
              {fonteDoTeste(def.nome) && <p className="text-legenda text-texto-2 leading-snug mt-1.5" data-testid="fonte-teste">Fonte do protocolo: {fonteDoTeste(def.nome)}.</p>}
              {padraoDe(def.nome) && <p className="text-legenda text-texto-2 leading-snug mt-1" data-testid="aviso-adaptado">Versão adaptada: não compare o resultado com o do teste padrão.</p>}
            </div>
            <div>
              <Rotulo>Material</Rotulo>
              <ul className="space-y-1.5">{g.material.map((m) => <li key={m} className="flex gap-2 text-corpo leading-snug"><span className="text-texto-2">•</span><span>{m}</span></li>)}</ul>
            </div>
            <div>
              <Rotulo>Combine e aqueça</Rotulo>
              <ul className="space-y-1.5">{g.preparo.map((m) => <li key={m} className="flex gap-2 text-corpo leading-snug"><span className="text-texto-2">•</span><span>{m}</span></li>)}</ul>
            </div>
            <PrimaryButton onClick={() => onAba("aplicar")} seta className="!mt-1">Aplicar o teste</PrimaryButton>
          </div>
        )}

        {aba === "aplicar" && (
          <div className="space-y-4" data-testid="guia-aplicar">
            {g.tempo && <Relogio def={def} guia={g} cron={cron} onIniciar={onIniciar} onParar={onParar} onZerar={onZerar} onUsar={onUsar} />}
            <div>
              <Rotulo>Passo a passo (toque para marcar)</Rotulo>
              <ol className="space-y-2">
                {g.passos.map((p, i) => {
                  const ok = feitos.includes(i);
                  return (
                    <li key={p}>
                      <button type="button" onClick={() => onPasso(i)} aria-pressed={ok} data-testid={`guia-passo-${i}`} className={`w-full flex items-start gap-3 text-left rounded-controle px-3 py-2.5 border-[1.5px] min-h-[48px] ${ok ? "border-marca bg-marca-fraca" : "border-linha bg-superficie"}`}>
                        <span className={`w-6 h-6 rounded-selo flex items-center justify-center flex-shrink-0 text-legenda font-extrabold mt-0.5 ${ok ? "bg-marca text-sobre-marca" : "bg-superficie-2 text-texto-2"}`}>{ok ? <IconCheck size={13} /> : i + 1}</span>
                        <span className={`text-corpo leading-snug ${ok ? "text-texto-2" : ""}`}>{p}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div>
              <Rotulo>Cuidado: o que invalida o teste</Rotulo>
              <ul className="space-y-1.5">{g.cuidados.map((m) => <li key={m} className="flex gap-2 text-apoio leading-snug text-texto-2"><span>•</span><span>{m}</span></li>)}</ul>
            </div>
            {explicacaoBiblioteca && <div><Rotulo>Execução do exercício (biblioteca)</Rotulo><p className="text-apoio leading-relaxed text-texto-2">{explicacaoBiblioteca}</p></div>}
            <PrimaryButton onClick={() => onAba("registrar")} seta className="!mt-1">Registrar o resultado</PrimaryButton>
          </div>
        )}

        {aba === "registrar" && (
          <div className="space-y-4" data-testid="guia-registrar">
            <div><Rotulo>O que lançar</Rotulo><p className="text-corpo leading-relaxed">{g.registro}</p></div>
            <div className="rounded-controle bg-superficie-2 px-3 py-2.5"><Rotulo>O que o teste mostra para o aluno</Rotulo><p className="text-apoio leading-relaxed">{def.o}</p></div>
            <div><Rotulo>Para comparar depois</Rotulo><p className="text-apoio leading-relaxed text-texto-2">{g.comparar}</p></div>
            <div className="rounded-controle px-3 py-2.5 border border-linha"><Rotulo>Pare se</Rotulo><p className="text-apoio leading-relaxed text-texto-2">{g.parar}</p></div>
            <PrimaryButton onClick={onClose} className="!mt-1">Voltar ao teste</PrimaryButton>
          </div>
        )}
      </div>
    </Sheet>
  );
}
