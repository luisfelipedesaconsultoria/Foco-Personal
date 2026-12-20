import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Recolhe, Sheet, Campo, PrimaryButton, OutlineButton, inputCls } from "./ui";
import { useToast } from "./Toast";
import { useZonasCorrida } from "../hooks/useData";
import { corDaZona, faixaDeRitmo, faixaDeFc, origemDe, VAM_TEXTO } from "../lib/zonasCorrida";
import { IconHeartbeat } from "../icons";

const COOPER = "Teste de Cooper: corrida de 12 minutos (metros)";

// Zonas de corrida Z1 a Z5, por ritmo (a partir da VAM) e por batimentos (a partir da FC máxima), e o VO2 máx. estimado.
// Personal: de onde vem cada número, o botão do teste de Cooper e a referência manual (VAM, VO2 medido, FC de repouso).
// Aluno: só leitura, e some se o personal desligou. `semVazio`: nas telas de testes, só aparece quando já há VAM ou VO2.
export default function ZonasDeCorrida({ alunoId = null, modo = "aluno", defaultAberto = false, semVazio = false, className = "" }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, salvar } = useZonasCorrida(modo === "treinador" ? alunoId : null);
  const [editando, setEditando] = useState(false);
  if (loading || !data || data.visivel === false) return null;
  if (semVazio && !data.vam && !data.vo2) return null;

  const treinador = modo === "treinador";
  const resumo = data.vo2 ? `VO2 máx. ~${String(data.vo2.valor).replace(".", ",")} ml/kg/min${data.vam ? ` · VAM ${VAM_TEXTO(data.vam.kmh)}` : ""}` : data.vam ? `VAM ${VAM_TEXTO(data.vam.kmh)}` : "Batimentos por zona";

  return (
    <Recolhe titulo="Zonas de corrida" resumo={resumo} icon={IconHeartbeat} defaultAberto={defaultAberto} semPadding className={className} data-testid="zonas-corrida">
      <div className="px-3.5 pb-3.5 pt-2">
        {data.vo2 ? (
          <div className="rounded-[12px] px-3 py-2.5 mb-2" style={{ background: "rgb(var(--c-marca) / 0.16)" }} data-testid="zonas-vo2">
            <div className="flex items-baseline gap-2">
              <span className="font-num text-[1.75rem] leading-none">{String(data.vo2.valor).replace(".", ",")}</span>
              <span className="text-[0.75rem] text-muted">ml/kg/min · VO2 máx. estimado</span>
            </div>
            <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">{origemDe(data.vo2)}{data.outras.length ? ` · outros métodos: ${data.outras.map((o) => `${String(o.valor).replace(".", ",")} (${o.detalhe.toLowerCase()})`).join("; ")}` : ""}</div>
          </div>
        ) : (
          <div className="text-[0.8125rem] text-muted mb-2 leading-relaxed" data-testid="zonas-sem-teste">
            {treinador ? "Sem VAM nem VO2 ainda. Faça o teste de Cooper (12 min) com o aluno, ou informe a VAM e o VO2 máx. que você já tem." : "Seu personal ainda não tem um teste de corrida seu. Com o teste de Cooper, o ritmo de cada zona aparece aqui."}
          </div>
        )}

        <ul className="divide-y divide-line" aria-label="Zonas de corrida de Z1 a Z5">
          {data.zonas.map((z) => (
            <li key={z.zona} className="py-2 flex items-center gap-3" data-testid={`zona-${z.zona}`}>
              <span className="w-10 h-10 rounded-[10px] flex items-center justify-center font-num text-[1.125rem] flex-shrink-0" style={{ background: corDaZona(z.zona), color: "#0b0f0c" }} aria-hidden="true">Z{z.zona}</span>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[0.875rem] leading-snug">Z{z.zona} · {z.nome}</div>
                <div className="text-[0.75rem] text-muted leading-snug">{z.apelido}</div>
              </div>
              <div className="text-right flex-shrink-0 text-[0.8125rem] leading-snug">
                <div className="font-bold" data-testid={`zona-${z.zona}-ritmo`}>{faixaDeRitmo(z.ritmo) || "ritmo: falta a VAM"}</div>
                <div className="text-muted" data-testid={`zona-${z.zona}-fc`}>{faixaDeFc(z.fc) || "FC: falta a idade"}</div>
              </div>
            </li>
          ))}
        </ul>

        <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">
          {data.fc.max ? `Batimentos pela FC máxima de ${data.fc.max} bpm (${data.fc.origem === "medida" ? "medida" : "estimada pela idade"}). ` : ""}
          {data.vam ? `Ritmo pela VAM de ${VAM_TEXTO(data.vam.kmh)}: ${origemDe(data.vam)}. ` : ""}
          É uma estimativa para guiar o treino; dor, calor e cansaço mudam o ritmo do dia.
        </div>

        {treinador && (
          <div className="mt-2 space-y-1.5">
            <PrimaryButton onClick={() => navigate(`/atendimento/${alunoId}/testes`, { state: { nomes: [COOPER] } })} data-testid="zonas-fazer-teste">Fazer o teste de Cooper agora</PrimaryButton>
            <OutlineButton onClick={() => setEditando(true)} data-testid="zonas-editar">Informar VAM, VO2 ou FC de repouso</OutlineButton>
            {data.manual && (data.manual.vamKmh || data.manual.vo2Max || data.manual.fcRepouso) ? <div className="text-[0.75rem] text-muted leading-relaxed">Você informou: {[data.manual.vamKmh && `VAM ${VAM_TEXTO(data.manual.vamKmh)}`, data.manual.vo2Max && `VO2 ${String(data.manual.vo2Max).replace(".", ",")}`, data.manual.fcRepouso && `FC de repouso ${data.manual.fcRepouso} bpm`].filter(Boolean).join(" · ")}. O que você informa vale mais que o teste.</div> : null}
          </div>
        )}
      </div>
      {editando && <ReferenciaManual manual={data.manual || {}} onFechar={() => setEditando(false)} onSalvar={async (corpo) => { await salvar(corpo); toast("Zonas atualizadas.", "ok"); setEditando(false); }} />}
    </Recolhe>
  );
}

function ReferenciaManual({ manual, onFechar, onSalvar }) {
  const toast = useToast();
  const [v, setV] = useState({ vamKmh: manual.vamKmh ?? "", vo2Max: manual.vo2Max ?? "", fcRepouso: manual.fcRepouso ?? "" });
  const [salvando, setSalvando] = useState(false);
  const campo = (id) => (e) => setV((x) => ({ ...x, [id]: e.target.value }));
  const enviar = async (corpo) => {
    setSalvando(true);
    try {
      await onSalvar(corpo);
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
      setSalvando(false);
    }
  };
  return (
    <Sheet title="Referência de corrida" onClose={() => (salvando ? undefined : onFechar())}>
      <div className="space-y-2.5">
        <div className="text-[0.8125rem] text-muted leading-relaxed">Preencha só o que você tem. O que você informa vale mais que o teste; campo vazio deixa o app calcular sozinho.</div>
        <Campo rotulo="VAM (km/h)">
          <input className={inputCls} inputMode="decimal" placeholder="Ex.: 15,5" aria-label="VAM em km por hora" data-testid="ref-vam" value={v.vamKmh} onChange={campo("vamKmh")} />
        </Campo>
        <Campo rotulo="VO2 máx. medido (ml/kg/min)">
          <input className={inputCls} inputMode="decimal" placeholder="Ex.: 52" aria-label="VO2 máximo medido" data-testid="ref-vo2" value={v.vo2Max} onChange={campo("vo2Max")} />
        </Campo>
        <Campo rotulo="FC de repouso (bpm)">
          <input className={inputCls} inputMode="numeric" placeholder="Ex.: 58" aria-label="Frequência cardíaca de repouso" data-testid="ref-fcrepouso" value={v.fcRepouso} onChange={campo("fcRepouso")} />
        </Campo>
        <div className="text-[0.75rem] text-muted leading-relaxed">VAM é a velocidade em que o VO2 máx. é atingido (de esteira, de um teste de campo ou de um relógio). Com ela, o app calcula o ritmo das cinco zonas. A FC de repouso ajuda a estimar o VO2 quando não há teste.</div>
        <PrimaryButton disabled={salvando} onClick={() => enviar(v)} data-testid="ref-salvar">Salvar</PrimaryButton>
        <OutlineButton disabled={salvando} onClick={() => enviar({})} data-testid="ref-limpar">Voltar ao cálculo automático</OutlineButton>
      </div>
    </Sheet>
  );
}
