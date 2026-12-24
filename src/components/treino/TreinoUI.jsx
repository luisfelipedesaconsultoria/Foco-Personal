import React, { useEffect, useRef, useState } from "react";
import { Sheet, ProgressRing, PrimaryButton, OutlineButton, Spinner, inputCls, TextoDestacado } from "../ui";
import { useToast } from "../Toast";
import { useAuth } from "../../hooks/useAuth";
import { useEnviarVideo } from "../../hooks/useData";
import { uploadVideo, MAX_VIDEO_MB } from "../../lib/uploadVideo";
import { CAPTURA, METODOS } from "../../lib/metodos";
import { suave } from "../../lib/tema";
import { IconCamera, IconVideo, IconCheck, IconBolt, IconHeartbeat } from "../../icons";
import { periodoDaBatida, quedaDeBpm } from "../../lib/batimento";
import { CORES } from "../../lib/cores";

// ---------- Contador grande (repetições, carga, minutos...) ----------
// Botões grandes de + e −: dá para usar suado e com uma mão só.
export function Contador({ rotulo, valor, unidade, onMenos, onMais, placeholder = "—", compacto = false }) {
  const botao = compacto ? "w-10 h-12 text-titulo" : "w-12 h-14 text-titulo";
  return (
    <div className="flex-1 min-w-0">
      <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 text-center mb-2">{rotulo}</div>
      <div className={`flex items-center ${compacto ? "gap-1.5" : "gap-2"}`}>
        <button onClick={onMenos} aria-label={`Diminuir ${rotulo}`} className={`${botao} flex-shrink-0 rounded-cartao bg-superficie-2 font-bold toque`}>
          −
        </button>
        <div className="flex-1 min-w-0 text-center">
          <div className={`font-num leading-none ${compacto ? "text-numero-grande" : "text-[2.75rem]"}`}>{valor ?? placeholder}</div>
          <div className="text-legenda text-texto-2 h-4">{valor != null ? unidade : ""}</div>
        </div>
        <button onClick={onMais} aria-label={`Aumentar ${rotulo}`} className={`${botao} flex-shrink-0 rounded-cartao bg-superficie-2 font-bold toque`}>
          +
        </button>
      </div>
    </div>
  );
}

// ---------- Séries do exercício: o que já foi, a da vez e as que faltam ----------
export function SerieChips({ series, feita, atual, unidade, cargaDe }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="list" aria-label="Séries do exercício">
      {series.map((s, i) => {
        const f = feita(i);
        const e = i === atual;
        const carga = f?.carga ?? cargaDe?.(i) ?? s.carga;
        return (
          <div
            key={i}
            role="listitem"
            aria-label={`Série ${i + 1}${f ? " feita" : e ? " atual" : ""}`}
            className={`flex-shrink-0 min-w-[64px] rounded-cartao px-3 py-2 text-center border-2 ${f ? "border-marca bg-marca-fraca" : e ? "border-marca bg-superficie" : "border-linha bg-superficie-2/60"}`}
          >
            <div className={`text-selo font-extrabold tracking-wider ${f || e ? "text-marca-texto" : "text-texto-2"}`}>{f ? <IconCheck size={11} /> : `S${i + 1}`}</div>
            <div className="font-num text-corpo leading-tight mt-0.5">
              {f?.reps ?? s.reps ?? "—"}
              <span className="text-texto-2 text-selo ml-0.5">{unidade}</span>
            </div>
            {carga ? <div className="text-selo text-texto-2">{carga} kg</div> : <div className="text-selo text-transparent">.</div>}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Método de treino com a explicação pronta ----------
export function MetodoChip({ chave, onClick }) {
  const m = METODOS[chave];
  if (!m || chave === "normal") return null;
  return (
    <button onClick={onClick} aria-label={`Método ${m.nome}. Toque para ver como fazer`} className="inline-flex items-center gap-1.5 min-h-[34px] rounded-controle px-3 text-apoio font-extrabold" style={{ color: CORES.alerta, background: suave(CORES.alerta, 16), border: `1px solid ${suave(CORES.alerta, 45)}` }}>
      <IconBolt size={13} /> {m.nome}
      <span className="text-selo font-bold opacity-80">· como fazer</span>
    </button>
  );
}

export function MetodoSheet({ chave, onClose }) {
  const m = METODOS[chave];
  if (!m) return null;
  return (
    <Sheet title={m.nome} onClose={onClose}>
      <p className="text-corpo leading-relaxed font-semibold">{m.resumo}</p>
      <div className="f-secao mt-5 mb-2"><h2>Como fazer</h2></div>
      <ol className="space-y-2">
        {m.como.map((passo, i) => (
          <li key={i} className="flex gap-3 rounded-cartao bg-superficie-2 px-3.5 py-3">
            <span className="w-6 h-6 rounded-controle bg-marca-fraca text-marca-texto text-legenda font-extrabold flex items-center justify-center flex-shrink-0">{i + 1}</span>
            <span className="text-corpo leading-relaxed">{passo}</span>
          </li>
        ))}
      </ol>
      <div className="rounded-cartao border border-linha px-3.5 py-3 mt-3 text-apoio text-texto-2 leading-relaxed">
        <span className="font-extrabold text-texto">Quando usar: </span>
        {m.quando}
        {m.descanso ? <span> Descanso sugerido: {m.descanso} s.</span> : null}
      </div>
      {CAPTURA[chave]?.anota && (
        <div className="rounded-cartao bg-superficie-2 px-3.5 py-3 mt-2 text-apoio text-texto-2 leading-relaxed">
          <span className="font-extrabold text-texto">O que anotar na tela: </span>
          {CAPTURA[chave].anota}
        </div>
      )}
      <PrimaryButton onClick={onClose}>Entendi, voltar ao treino</PrimaryButton>
    </Sheet>
  );
}

// ---------- Feedback do exercício (inteiro ou encerrado pela metade) ----------
const DIFICULDADES = [
  [1, "Fácil"],
  [2, "Tranquilo"],
  [3, "Na medida"],
  [4, "Pesado"],
  [5, "No limite"],
];
const MOTIVOS = [
  ["cansaco", "Cansaço"],
  ["dor", "Dor"],
  ["equipamento", "Aparelho ocupado"],
  ["tempo", "Pouco tempo"],
  ["tecnica", "Não consegui a técnica"],
  ["outro", "Outro motivo"],
];
const LOCAIS_DOR = ["Ombro", "Cotovelo", "Punho", "Lombar", "Joelho", "Quadril", "Tornozelo", "Outro"];

export function FeedbackSheet({ nome, feitas, total, parcial, onSalvar, onPular, onClose, salvando }) {
  const [dificuldade, setDificuldade] = useState(null);
  const [motivo, setMotivo] = useState(parcial ? "cansaco" : null);
  const [dor, setDor] = useState(false);
  const [local, setLocal] = useState(null);
  const [comentario, setComentario] = useState("");
  const chip = (ativo) => `min-h-[40px] px-3.5 rounded-controle border-2 text-apoio font-bold ${ativo ? "border-marca bg-marca-fraca text-marca-texto" : "border-linha text-texto-2"}`;

  return (
    <Sheet title={parcial ? "Encerrar este exercício?" : "Como foi este exercício?"} onClose={() => !salvando && onClose()}>
      <div className="text-corpo text-texto-2 leading-relaxed">
        <span className="font-bold text-texto">{nome}</span> · {feitas} de {total} {total === 1 ? "série" : "séries"} feitas
        {parcial && feitas < total ? ". O que foi feito fica salvo e o treino segue para o próximo exercício." : "."}
      </div>

      {parcial && feitas < total && (
        <>
          <div className="f-secao mt-4 mb-2"><h2>Por que parou?</h2></div>
          <div className="flex flex-wrap gap-2">
            {MOTIVOS.map(([v, r]) => (
              <button key={v} onClick={() => { setMotivo(v); if (v === "dor") setDor(true); }} className={chip(motivo === v)}>
                {r}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="f-secao mt-4 mb-2"><h2>Como você sentiu a carga?</h2></div>
      <div className="grid grid-cols-5 gap-1.5">
        {DIFICULDADES.map(([v, r]) => (
          <button key={v} onClick={() => setDificuldade(v)} aria-pressed={dificuldade === v} className={`rounded-cartao border-2 py-2 flex flex-col items-center gap-0.5 ${dificuldade === v ? "border-marca bg-marca-fraca" : "border-linha"}`}>
            <span className={`font-num text-numero-medio leading-none ${dificuldade === v ? "text-marca-texto" : "text-texto"}`}>{v}</span>
            <span className={`text-selo font-bold ${dificuldade === v ? "text-marca-texto" : "text-texto-2"}`}>{r}</span>
          </button>
        ))}
      </div>

      <button onClick={() => setDor((d) => !d)} aria-pressed={dor} className={`mt-4 w-full min-h-[48px] rounded-cartao border-2 px-4 flex items-center justify-between text-corpo font-bold ${dor ? "border-erro bg-erro/10 text-erro" : "border-linha"}`}>
        <span>Senti dor</span>
        <span className="text-legenda">{dor ? "Sim" : "Não"}</span>
      </button>
      {dor && (
        <div className="mt-2">
          <div className="flex flex-wrap gap-2">
            {LOCAIS_DOR.map((l) => (
              <button key={l} onClick={() => setLocal(l)} className={chip(local === l)}>
                {l}
              </button>
            ))}
          </div>
          <TextoDestacado compacto className="mt-2" texto={"Seu treinador será avisado. Se a dor for forte ou persistir, pare o exercício e procure um profissional de saúde."} />
        </div>
      )}

      <textarea className={`${inputCls} resize-none mt-4 !py-3 !text-corpo`} rows={2} placeholder="Quer contar mais alguma coisa? (opcional)" aria-label="Comentário sobre o exercício" value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={400} />

      <PrimaryButton onClick={() => onSalvar({ dificuldade, dor, dorLocal: dor ? local : null, comentario: comentario.trim() || null, motivo })} disabled={salvando}>
        {salvando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : parcial ? "Encerrar exercício" : "Salvar e continuar"}
      </PrimaryButton>
      {parcial ? (
        <OutlineButton onClick={onClose} disabled={salvando}>Voltar ao exercício</OutlineButton>
      ) : (
        <OutlineButton onClick={onPular} disabled={salvando}>Pular o feedback</OutlineButton>
      )}
    </Sheet>
  );
}

// ---------- Gravar a técnica para o treinador corrigir ----------
// "Gravar agora" abre a câmera do celular; "Da galeria" escolhe um vídeo que já existe.
export function GravarTecnica({ exercicioNome, sessaoId }) {
  const { isDemo } = useAuth();
  const toast = useToast();
  const enviarVideo = useEnviarVideo();
  const camera = useRef(null);
  const galeria = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [enviados, setEnviados] = useState(0);

  const receber = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setEnviando(true);
    setProgresso(0);
    try {
      // No modo demonstração não há Storage: só simula o envio.
      const caminho = isDemo ? null : await uploadVideo(arquivo, setProgresso);
      await enviarVideo(exercicioNome, caminho, sessaoId);
      setEnviados((n) => n + 1);
      toast("Vídeo enviado. Seu treinador vai avaliar a técnica.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível enviar o vídeo.");
    } finally {
      setEnviando(false);
    }
  };

  const botao = "flex-1 min-h-[48px] rounded-cartao border-2 border-linha px-3 text-apoio font-bold flex items-center justify-center gap-2 disabled:opacity-50";
  return (
    <div className="rounded-cartao border border-linha bg-superficie-2/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-apoio font-extrabold flex items-center gap-1.5">
          <IconVideo size={15} color="rgb(var(--cor-marca-texto))" /> Correção de técnica
        </div>
        {enviados > 0 && (
          <span className="text-legenda font-bold text-marca-texto flex items-center gap-1">
            <IconCheck size={12} /> {enviados} {enviados === 1 ? "enviado" : "enviados"}
          </span>
        )}
      </div>
      <div className="text-legenda text-texto-2 mt-1 leading-relaxed">Grave uma série e seu treinador corrige a execução. Só ele assiste (até {MAX_VIDEO_MB} MB).</div>
      <input ref={camera} type="file" accept="video/*" capture="environment" className="hidden" onChange={receber} aria-label="Gravar vídeo da execução" />
      <input ref={galeria} type="file" accept="video/*" className="hidden" onChange={receber} aria-label="Escolher vídeo da galeria" />
      <div className="flex gap-2 mt-2.5">
        <button onClick={() => camera.current?.click()} disabled={enviando} className={botao}>
          <IconCamera size={16} /> Gravar agora
        </button>
        <button onClick={() => galeria.current?.click()} disabled={enviando} className={botao}>
          <IconVideo size={16} /> Da galeria
        </button>
      </div>
      {enviando && (
        <div className="mt-2.5">
          <div className="h-1.5 bg-linha rounded-full overflow-hidden" role="progressbar" aria-valuenow={progresso} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-marca transition-all" style={{ width: `${progresso}%` }} />
          </div>
          <div className="text-legenda text-texto-2 mt-1">Enviando… {progresso}%. Pode continuar treinando.</div>
        </div>
      )}
    </div>
  );
}

// ---------- Descanso em tela cheia ----------
// `bpm` (opcional): a frequência ao vivo do bracelete. Com ela, o coração e o anel pulsam no ritmo real e a tela mostra quanto
// a frequência já caiu desde o fim da série. É só leitura: o descanso continua sendo o que o treino prescreveu.
export function TelaDescanso({ duracao, proxima, metodo, onFim, bpm = null }) {
  const [restante, setRestante] = useState(duracao);
  const fimRef = useRef(Date.now() + duracao * 1000);
  const bpmInicial = useRef(null);
  if (bpmInicial.current === null && periodoDaBatida(bpm)) bpmInicial.current = Number(bpm);
  const periodo = periodoDaBatida(bpm);
  const queda = quedaDeBpm(bpmInicial.current, bpm);

  useEffect(() => {
    const t = setInterval(() => {
      const r = Math.max(0, Math.ceil((fimRef.current - Date.now()) / 1000));
      setRestante(r);
      if (r === 0) {
        clearInterval(t);
        try {
          if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
          navigator.vibrate?.([200, 100, 200]);
        } catch {
          /* sem vibração */
        }
        onFim();
      }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mais15 = () => {
    fimRef.current += 15000;
    setRestante((r) => r + 15);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-fundo flex flex-col items-center justify-center px-6 pop" role="dialog" aria-modal="true" aria-label="Descanso">
      <div className="text-apoio font-extrabold tracking-wider uppercase text-texto-2">Descanse</div>
      <div className="mt-5">
        <div className={periodo ? "anel-bate" : undefined} style={periodo ? { "--batida": `${periodo}ms` } : undefined}>
          <ProgressRing pct={(restante / duracao) * 100} size={220} stroke={14}>
            <span className="font-num text-[5rem] leading-none">
              {Math.floor(restante / 60)}:{String(restante % 60).padStart(2, "0")}
            </span>
          </ProgressRing>
        </div>
      </div>
      {periodo && (
        <div data-testid="descanso-bpm" role="img" aria-label={`Frequência cardíaca ${Math.round(bpm)} batimentos por minuto${queda > 0 ? `, ${queda} a menos desde o fim da série` : ""}`} className="mt-4 flex items-center gap-2">
          <span className="coracao-bate" style={{ "--batida": `${periodo}ms` }}><IconHeartbeat size={20} color="rgb(var(--cor-erro))" /></span>
          <span className="font-num text-titulo leading-none">{Math.round(bpm)}</span>
          <span className="text-legenda text-texto-2 font-bold">bpm</span>
          {queda > 0 && <span className="text-apoio font-extrabold ml-1" style={{ color: "rgb(var(--cor-marca-texto))" }}>−{queda} desde o fim da série</span>}
        </div>
      )}
      <div className="text-corpo text-texto-2 mt-6 text-center leading-relaxed">
        Em seguida: <span className="text-texto font-bold">{proxima}</span>
      </div>
      {metodo && <div className="mt-2 text-apoio font-bold" style={{ color: CORES.alerta }}>{METODOS[metodo]?.nome}: {METODOS[metodo]?.resumo}</div>}
      <div className="w-full max-w-[320px] mt-8">
        <OutlineButton onClick={mais15}>+15 segundos</OutlineButton>
        <PrimaryButton onClick={onFim}>Pular descanso</PrimaryButton>
      </div>
    </div>
  );
}

// ---------- Esforço do treino (1 a 10) ----------
const ESFORCOS = ["Muito leve", "Leve", "Leve", "Moderado", "Moderado", "Forte", "Forte", "Muito forte", "Quase no limite", "Máximo"];
export function EscalaEsforco({ valor, onChange }) {
  return (
    <div>
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => onChange(n)} aria-pressed={valor === n} aria-label={`Esforço ${n}: ${ESFORCOS[n - 1]}`} className={`min-h-[44px] rounded-controle border-2 font-num text-secao ${valor === n ? "border-marca bg-marca-fraca text-marca-texto" : "border-linha text-texto-2"}`}>
            {n}
          </button>
        ))}
      </div>
      <div className="text-center text-apoio font-bold mt-2 h-5" style={{ color: valor ? "rgb(var(--cor-marca-texto))" : undefined }}>
        {valor ? ESFORCOS[valor - 1] : "Toque para dizer como foi o esforço do treino"}
      </div>
    </div>
  );
}

export function Numero({ icone: Icone, valor, rotulo, cor = "rgb(var(--cor-marca-texto))" }) {
  return (
    <div className="rounded-cartao bg-superficie-2/80 border border-linha/70 px-3 py-2.5 min-w-0">
      <div className="flex items-center gap-1.5" style={{ color: cor }}>
        {Icone && <Icone size={15} />}
        <span className="font-num leading-none text-texto text-numero-grande">{valor}</span>
      </div>
      <div className="text-texto-2 font-semibold mt-1 truncate text-legenda">{rotulo}</div>
    </div>
  );
}

