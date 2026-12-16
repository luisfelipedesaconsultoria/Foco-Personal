import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { apiGet } from "../../lib/api";
import { MAX_RECADO_MB } from "../../lib/uploadVideo";
import { Sheet, OutlineButton, PrimaryButton, Spinner } from "../ui";
import { IconCamera, IconCheck, IconPlay, IconVideo } from "../../icons";

// Vídeo da execução de um teste físico: o personal grava (ou escolhe da galeria) na hora do teste, o arquivo fica guardado
// só para ele e dá para assistir depois e comparar uma data com a outra. O aluno não recebe esse vídeo.
// Reaproveita o envio e o aviso de privacidade do recado em vídeo (pasta do próprio personal), sem tabela nova.

const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });

// Um vídeo de teste já registrado: busca o link temporário na API e toca. `local` é um arquivo recém-gravado (ainda sem registro).
export function VideoDoTeste({ alunoId, sessaoId, nome, local, refVideo, rotulo }) {
  const { isDemo } = useAuth();
  const [estado, setEstado] = useState({ url: local || null, erro: null, carregando: !local });
  useEffect(() => {
    if (local) {
      setEstado({ url: local, erro: null, carregando: false });
      return undefined;
    }
    let vivo = true;
    setEstado({ url: null, erro: null, carregando: true });
    if (isDemo) {
      setEstado({ url: null, erro: "demo", carregando: false });
      return undefined;
    }
    apiGet(`/api/treino-sessoes?acao=video-teste&sessaoId=${encodeURIComponent(sessaoId)}&nome=${encodeURIComponent(nome)}${alunoId ? `&alunoId=${alunoId}` : ""}`)
      .then((r) => vivo && setEstado({ url: r.url, erro: null, carregando: false }))
      .catch((e) => vivo && setEstado({ url: null, erro: e.message || "Não foi possível abrir o vídeo.", carregando: false }));
    return () => {
      vivo = false;
    };
  }, [alunoId, sessaoId, nome, local, isDemo]);

  return (
    <div className="min-w-0">
      {rotulo && <div className="text-[0.6875rem] font-extrabold tracking-[0.12em] uppercase text-muted mb-1 truncate">{rotulo}</div>}
      <div className="aspect-[9/16] max-h-[46vh] w-full rounded-[12px] overflow-hidden bg-black flex items-center justify-center">
        {estado.carregando ? (
          <Spinner size={20} color="#fff" />
        ) : estado.url ? (
          <video ref={refVideo} src={estado.url} controls playsInline preload="metadata" className="w-full h-full object-contain" data-testid="video-execucao" />
        ) : (
          <div className="text-[0.75rem] text-white/70 text-center px-3 leading-snug">{estado.erro === "demo" ? "No modo demonstração não há arquivo de vídeo para tocar." : estado.erro}</div>
        )}
      </div>
    </div>
  );
}

// Compara duas execuções lado a lado (a de antes e a de agora, ou duas datas guardadas), com os dois vídeos tocando juntos.
// `pontos`: as medições do teste que têm vídeo ({ sessaoId, data }); `atual`: vídeo recém-gravado, ainda não registrado.
export function ComparadorExecucao({ alunoId, nome, titulo, pontos, atual, onClose }) {
  const comVideo = pontos.filter((p) => p.temVideo);
  const [a, setA] = useState(atual ? "atual" : comVideo.length > 1 ? comVideo[comVideo.length - 2].sessaoId : comVideo[0]?.sessaoId);
  const [b, setB] = useState(atual ? comVideo[comVideo.length - 1]?.sessaoId : comVideo.length > 1 ? comVideo[comVideo.length - 1].sessaoId : null);
  const ra = useRef(null);
  const rb = useRef(null);
  const [lento, setLento] = useState(false);
  const opcoes = [...(atual ? [{ id: "atual", rotulo: "Agora (gravado)" }] : []), ...comVideo.map((p) => ({ id: p.sessaoId, rotulo: dia(p.data) }))];
  const slot = (id) => (id === "atual" ? { local: atual.url } : { sessaoId: id });
  const tocar = (refs) => refs.forEach((r) => { try { r.current && (r.current.currentTime = 0, r.current.playbackRate = lento ? 0.5 : 1, r.current.play()); } catch { /* o navegador pode recusar */ } });
  useEffect(() => {
    [ra, rb].forEach((r) => { if (r.current) r.current.playbackRate = lento ? 0.5 : 1; });
  }, [lento]);

  const seletor = (valor, onChange, rotulo) => (
    <select aria-label={rotulo} value={valor || ""} onChange={(e) => onChange(e.target.value)} className="w-full min-h-[40px] rounded-[10px] bg-surface2 border border-line px-2 text-[0.8125rem] font-bold">
      {opcoes.map((o) => <option key={o.id} value={o.id}>{o.rotulo}</option>)}
    </select>
  );

  return (
    <Sheet title="Comparar execuções" onClose={onClose}>
      <div data-testid="comparador-execucao">
        <div className="text-[0.8125rem] text-muted leading-snug mb-3">{titulo || nome}. Só você assiste a estes vídeos; o aluno não recebe.</div>
        {opcoes.length < 2 ? (
          <>
            {opcoes.length === 1 && <div className="max-w-[210px] mx-auto"><VideoDoTeste alunoId={alunoId} nome={nome} {...slot(opcoes[0].id)} rotulo={opcoes[0].rotulo} /></div>}
            <div className="text-[0.8125rem] leading-relaxed rounded-xl bg-surface2 p-3 mt-3">Ainda há só {opcoes.length === 1 ? "uma execução gravada" : "nenhuma execução gravada"} deste teste. Grave de novo no próximo teste para comparar as duas aqui.</div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div>{seletor(a, setA, "Execução da esquerda")}</div>
              <div>{seletor(b, setB, "Execução da direita")}</div>
              {a && <VideoDoTeste key={`a-${a}`} alunoId={alunoId} nome={nome} refVideo={ra} {...slot(a)} />}
              {b && <VideoDoTeste key={`b-${b}`} alunoId={alunoId} nome={nome} refVideo={rb} {...slot(b)} />}
            </div>
            <div className="flex gap-2 mt-3">
              <PrimaryButton onClick={() => tocar([ra, rb])} className="!mt-0 flex-1 !min-h-[48px]"><IconPlay size={14} /> Tocar juntos</PrimaryButton>
              <button type="button" onClick={() => setLento((v) => !v)} aria-pressed={lento} className={`min-h-[48px] px-4 rounded-[14px] border-[1.5px] text-[0.8125rem] font-extrabold ${lento ? "border-green bg-greenDim text-greenText" : "border-line text-muted"}`}>0,5×</button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}

// Gravar (ou escolher da galeria) a execução do teste que está na tela. O envio começa na hora e segue em segundo plano.
export function GravarExecucao({ nome, video, envio, onArquivo, onRemover, anterior, onComparar, onClose }) {
  const camera = useRef(null);
  const galeria = useRef(null);
  const receber = (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (arquivo) onArquivo(arquivo);
  };
  const botao = "flex-1 min-h-[52px] rounded-[14px] border-2 border-line px-3 text-[0.875rem] font-bold flex items-center justify-center gap-2 disabled:opacity-50 toque";
  const enviando = !!envio?.enviando;
  return (
    <Sheet title="Execução em vídeo" onClose={onClose}>
      <div className="space-y-3" data-testid="gravar-execucao">
        <div className="text-[0.8125rem] text-muted leading-relaxed">Grave {nome} agora para comparar nos próximos testes. O vídeo fica guardado só para você (até {MAX_RECADO_MB} MB); o aluno não recebe.</div>
        <input ref={camera} type="file" accept="video/*" capture="environment" className="hidden" onChange={receber} aria-label="Gravar vídeo da execução do teste" data-testid="gravar-execucao-camera" />
        <input ref={galeria} type="file" accept="video/*" className="hidden" onChange={receber} aria-label="Escolher vídeo da execução da galeria" data-testid="gravar-execucao-galeria" />
        {video && !enviando && (
          <div className="rounded-xl bg-greenDim text-greenText px-3 py-2.5 text-[0.8125rem] font-bold flex items-center gap-2" data-testid="execucao-anexada"><IconCheck size={14} /> Vídeo anexado a este teste</div>
        )}
        {enviando && (
          <div>
            <div className="h-1.5 bg-line rounded-full overflow-hidden" role="progressbar" aria-valuenow={envio.pct || 0} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-green transition-all" style={{ width: `${envio.pct || 0}%` }} /></div>
            <div className="text-[0.75rem] text-muted mt-1">Enviando… {envio.pct || 0}%. Pode seguir com os testes: o envio continua.</div>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => camera.current?.click()} disabled={enviando} className={botao}><IconCamera size={17} /> {video ? "Gravar de novo" : "Gravar agora"}</button>
          <button type="button" onClick={() => galeria.current?.click()} disabled={enviando} className={botao}><IconVideo size={17} /> Da galeria</button>
        </div>
        {anterior && (
          <OutlineButton onClick={onComparar} data-testid="comparar-execucao">Ver a execução anterior ({dia(anterior.data)})</OutlineButton>
        )}
        {video && !enviando && <button type="button" onClick={onRemover} className="w-full min-h-[44px] text-[0.8125rem] font-bold text-muted">Remover este vídeo</button>}
        <PrimaryButton onClick={onClose}>Pronto</PrimaryButton>
      </div>
    </Sheet>
  );
}
