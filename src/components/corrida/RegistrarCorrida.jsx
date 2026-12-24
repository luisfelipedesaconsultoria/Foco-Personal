import React, { useRef, useState } from "react";
import { Sheet, Campo, PrimaryButton, Chip, inputCls, TextoDestacado } from "../ui";
import { useToast } from "../Toast";
import { hojeLocal } from "../../lib/format";

const ESFORCOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ROTULO_ESFORCO = "Como foi o esforço? 1 é muito leve e 10 é o máximo.";

// Lê o arquivo do relógio como base64 (o servidor decodifica FIT, GPX e TCX).
const lerBase64 = (arquivo) =>
  new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).split(",")[1] || "");
    leitor.onerror = () => reject(new Error("Não consegui ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });

// Folha do aluno para contar uma corrida: digitando (já vem com o treino do dia preenchido) ou mandando o arquivo do relógio.
// Em poucos toques: confirma distância e tempo, escolhe o esforço e salva.
export default function RegistrarCorrida({ sessao, onSalvar, onFechar }) {
  const toast = useToast();
  const arquivoRef = useRef(null);
  const [modo, setModo] = useState("digitar");
  const [v, setV] = useState({ distanciaKm: sessao ? String(sessao.distanciaKm).replace(".", ",") : "", duracaoMin: sessao ? String(sessao.duracaoMin) : "", comentario: "" });
  const [esforco, setEsforco] = useState(null);
  const [dor, setDor] = useState(false);
  const [arquivo, setArquivo] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const campo = (id) => (e) => setV((x) => ({ ...x, [id]: e.target.value }));
  const num = (s) => (s === "" ? "" : Number(String(s).replace(",", ".")));

  const enviar = async () => {
    setSalvando(true);
    try {
      if (modo === "arquivo") {
        if (!arquivo) throw new Error("Escolha o arquivo da corrida (FIT, GPX ou TCX).");
        await onSalvar({ arquivo: await lerBase64(arquivo), nome: arquivo.name, esforco, dor, comentario: v.comentario });
      } else {
        await onSalvar({ data: hojeLocal(), distanciaKm: num(v.distanciaKm), duracaoMin: num(v.duracaoMin), esforco, dor, comentario: v.comentario });
      }
      toast("Corrida registrada. Seu personal já pode ver.", "ok");
      onFechar();
    } catch (err) {
      toast(err.message || "Não foi possível registrar.");
      setSalvando(false);
    }
  };

  return (
    <Sheet title="Registrar corrida" onClose={() => (salvando ? undefined : onFechar())}>
      <div className="space-y-3" data-testid="registrar-corrida">
        <div className="flex gap-2" role="group" aria-label="Como registrar">
          <Chip ativo={modo === "digitar"} onClick={() => setModo("digitar")} className="flex-1">Digitar</Chip>
          <Chip ativo={modo === "arquivo"} onClick={() => setModo("arquivo")} className="flex-1" data-testid="modo-arquivo">Arquivo do relógio</Chip>
        </div>

        {modo === "digitar" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Campo rotulo="Distância (km)">
              <input className={inputCls} inputMode="decimal" aria-label="Distância em quilômetros" data-testid="corrida-km" value={v.distanciaKm} onChange={campo("distanciaKm")} />
            </Campo>
            <Campo rotulo="Tempo (min)">
              <input className={inputCls} inputMode="decimal" aria-label="Tempo em minutos" data-testid="corrida-min" value={v.duracaoMin} onChange={campo("duracaoMin")} />
            </Campo>
          </div>
        ) : (
          <div>
            <input ref={arquivoRef} type="file" accept=".fit,.gpx,.tcx" className="sr-only" aria-label="Arquivo da corrida" data-testid="corrida-arquivo" onChange={(e) => setArquivo(e.target.files && e.target.files[0] ? e.target.files[0] : null)} />
            <button type="button" onClick={() => arquivoRef.current && arquivoRef.current.click()} className="w-full min-h-[56px] rounded-cartao border-[1.5px] border-dashed border-linha text-corpo font-bold toque">{arquivo ? arquivo.name : "Escolher arquivo FIT, GPX ou TCX"}</button>
            <TextoDestacado compacto className="mt-1.5" texto={"Exporte a atividade do app do seu relógio (Garmin, Coros, Polar, Strava) e escolha o arquivo. O app lê distância, tempo, batimentos e subida."} />
          </div>
        )}

        <div>
          <div className="text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">Esforço (1 a 10)</div>
          <div className="grid grid-cols-5 gap-1.5" role="group" aria-label={ROTULO_ESFORCO}>
            {ESFORCOS.map((n) => (
              <Chip key={n} ativo={esforco === n} onClick={() => setEsforco(esforco === n ? null : n)} className="!px-0" aria-label={`Esforço ${n}`} data-testid={`esforco-${n}`}>{n}</Chip>
            ))}
          </div>
        </div>

        <button type="button" role="switch" aria-checked={dor} onClick={() => setDor((x) => !x)} data-testid="corrida-dor" className="w-full min-h-[48px] rounded-controle border-[1.5px] px-3.5 flex items-center justify-between text-corpo font-bold toque" style={{ borderColor: dor ? "rgb(var(--cor-vermelho-texto))" : "rgb(var(--cor-linha))", color: dor ? "rgb(var(--cor-vermelho-texto))" : undefined }}>
          <span>Senti dor durante ou depois</span>
          <span>{dor ? "Sim" : "Não"}</span>
        </button>

        <Campo rotulo="Quer contar algo? (opcional)">
          <textarea className={inputCls} rows={2} maxLength={600} aria-label="Comentário sobre a corrida" data-testid="corrida-comentario" value={v.comentario} onChange={campo("comentario")} />
        </Campo>
        <PrimaryButton disabled={salvando} onClick={enviar} data-testid="corrida-salvar">{salvando ? "Salvando…" : "Salvar corrida"}</PrimaryButton>
      </div>
    </Sheet>
  );
}
