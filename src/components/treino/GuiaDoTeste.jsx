import React, { useEffect, useState } from "react";
import { Sheet, PrimaryButton, OutlineButton } from "../ui";
import { ABAS_DO_GUIA, guiaDoTeste, mmss } from "../../lib/guiaTestes";
import { fonteDoTeste, padraoDe } from "../../lib/testes";
import { IconCheck } from "../../icons";

// Guia de aplicação do teste: a mesma ficha, na mesma ordem, para todos os testes (Preparar · Aplicar · Registrar).
// Os passos podem ser marcados na tela conforme o personal aplica, e testes com tempo têm o relógio aqui dentro.
// O relógio vive na tela de testes (não aqui), então fechar o guia não para a contagem.

const numFonte = { fontStretch: "70%", fontWeight: 800, letterSpacing: "-0.01em" };
const Rotulo = ({ children }) => <div className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase text-muted mb-1.5">{children}</div>;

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
    <div className="rounded-[16px] bg-surface2 border border-line px-4 py-3 text-center" data-testid="relogio-teste">
      <div className="text-[0.6875rem] font-extrabold tracking-[0.14em] uppercase text-muted">{regressiva ? `Relógio do teste · ${mmss(guia.tempo.segundos)}` : "Cronômetro"}</div>
      <div className="font-display leading-none my-2" style={{ ...numFonte, fontSize: "3.25rem", color: acabou ? "rgb(var(--c-marca-texto))" : undefined }} aria-live="off" data-testid="relogio-valor">{mmss(Math.ceil(mostrar - (regressiva ? 0 : 0.0001)))}{!regressiva && <span className="text-[1.25rem] text-muted">,{String(Math.floor((seg % 1) * 10))}</span>}</div>
      {acabou && <div className="text-[0.8125rem] font-extrabold mb-2" style={{ color: "rgb(var(--c-marca-texto))" }} data-testid="relogio-fim">Tempo! Conte e lance o resultado.</div>}
      <div className="flex gap-2">
        {!correndo && !acabou && <PrimaryButton onClick={onIniciar} className="!mt-0 flex-1 !min-h-[50px]" data-testid="relogio-iniciar">{parado ? "Continuar" : "Iniciar"}</PrimaryButton>}
        {correndo && <PrimaryButton onClick={onParar} className="!mt-0 flex-1 !min-h-[50px]" data-testid="relogio-parar">Parar</PrimaryButton>}
        {(cron || acabou) && <button type="button" onClick={onZerar} className="min-h-[50px] px-4 rounded-[14px] bg-surface border border-line text-[0.8125rem] font-bold toque" data-testid="relogio-zerar">Zerar</button>}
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
        <div className="text-[0.9375rem] font-extrabold leading-snug -mt-2 mb-3">{titulo}</div>
        <div className="flex gap-2 mb-4" role="tablist" aria-label="Etapas do guia">
          {ABAS_DO_GUIA.map((a) => (
            <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} onClick={() => onAba(a.id)} data-testid={`guia-aba-${a.id}`} className={`flex-1 min-h-[44px] rounded-[12px] border-[1.5px] text-[0.8125rem] font-extrabold ${aba === a.id ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"}`}>
              {a.rotulo}
            </button>
          ))}
        </div>

        {aba === "preparar" && (
          <div className="space-y-4" data-testid="guia-preparar">
            <div>
              <Rotulo>Para que serve</Rotulo>
              <p className="text-[0.875rem] leading-relaxed">{g.serve}</p>
              {fonteDoTeste(def.nome) && <p className="text-[0.75rem] text-muted leading-snug mt-1.5" data-testid="fonte-teste">Fonte do protocolo: {fonteDoTeste(def.nome)}.</p>}
              {padraoDe(def.nome) && <p className="text-[0.75rem] text-muted leading-snug mt-1" data-testid="aviso-adaptado">Versão adaptada: não compare o resultado com o do teste padrão.</p>}
            </div>
            <div>
              <Rotulo>Material</Rotulo>
              <ul className="space-y-1.5">{g.material.map((m) => <li key={m} className="flex gap-2 text-[0.875rem] leading-snug"><span className="text-muted">•</span><span>{m}</span></li>)}</ul>
            </div>
            <div>
              <Rotulo>Combine e aqueça</Rotulo>
              <ul className="space-y-1.5">{g.preparo.map((m) => <li key={m} className="flex gap-2 text-[0.875rem] leading-snug"><span className="text-muted">•</span><span>{m}</span></li>)}</ul>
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
                      <button type="button" onClick={() => onPasso(i)} aria-pressed={ok} data-testid={`guia-passo-${i}`} className={`w-full flex items-start gap-3 text-left rounded-[12px] px-3 py-2.5 border-[1.5px] min-h-[48px] ${ok ? "border-green bg-greenDim" : "border-line bg-surface"}`}>
                        <span className={`w-6 h-6 rounded-[8px] flex items-center justify-center flex-shrink-0 text-[0.75rem] font-extrabold mt-0.5 ${ok ? "bg-green text-onGreen" : "bg-surface2 text-muted"}`}>{ok ? <IconCheck size={13} /> : i + 1}</span>
                        <span className={`text-[0.875rem] leading-snug ${ok ? "text-muted" : ""}`}>{p}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div>
              <Rotulo>Cuidado: o que invalida o teste</Rotulo>
              <ul className="space-y-1.5">{g.cuidados.map((m) => <li key={m} className="flex gap-2 text-[0.8125rem] leading-snug text-muted"><span>•</span><span>{m}</span></li>)}</ul>
            </div>
            {explicacaoBiblioteca && <div><Rotulo>Execução do exercício (biblioteca)</Rotulo><p className="text-[0.8125rem] leading-relaxed text-muted">{explicacaoBiblioteca}</p></div>}
            <PrimaryButton onClick={() => onAba("registrar")} seta className="!mt-1">Registrar o resultado</PrimaryButton>
          </div>
        )}

        {aba === "registrar" && (
          <div className="space-y-4" data-testid="guia-registrar">
            <div><Rotulo>O que lançar</Rotulo><p className="text-[0.875rem] leading-relaxed">{g.registro}</p></div>
            <div className="rounded-xl bg-surface2 px-3 py-2.5"><Rotulo>O que o teste mostra para o aluno</Rotulo><p className="text-[0.8125rem] leading-relaxed">{def.o}</p></div>
            <div><Rotulo>Para comparar depois</Rotulo><p className="text-[0.8125rem] leading-relaxed text-muted">{g.comparar}</p></div>
            <div className="rounded-xl px-3 py-2.5 border border-line"><Rotulo>Pare se</Rotulo><p className="text-[0.8125rem] leading-relaxed text-muted">{g.parar}</p></div>
            <PrimaryButton onClick={onClose} className="!mt-1">Voltar ao teste</PrimaryButton>
          </div>
        )}
      </div>
    </Sheet>
  );
}
