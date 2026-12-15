import React, { useRef, useState } from "react";
import { NoCampo, Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useRecados, useAlunos, useApiPost } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { Card, Badge, Sheet, PrimaryButton, OutlineButton, EmptyState, ErrorState, ListaSkeleton, Spinner, Chip, inputCls, Campo } from "../../components/ui";
import VideoExercicio from "../../components/VideoExercicio";
import { uploadVideo, MAX_RECADO_MB } from "../../lib/uploadVideo";
import { apiGet } from "../../lib/api";
import { youtubeId, miniatura, normalizarLink } from "../../lib/youtube";
import { IconChevronLeft, IconPlus, IconVideo, IconCamera, IconTrash, IconPlay } from "../../icons";
import { alunoAtivo } from "../../lib/situacaoAluno";

const tamanho = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);
const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");

// Recado em vídeo: o treinador grava (ou envia / cola um link do YouTube) e o vídeo
// aparece como card na tela inicial dos alunos. Serve para boas-vindas, explicar o
// programa, corrigir uma técnica ou motivar.
export default function Recados() {
  const navigate = useNavigate();
  const post = useApiPost();
  const toast = useToast();
  const { isDemo } = useAuth();
  const { data, loading, error, refetch, reload } = useRecados();
  const { data: alunos } = useAlunos();
  const camRef = useRef(null);
  const galeriaRef = useRef(null);

  const [novo, setNovo] = useState(() => new URLSearchParams(window.location.search).get("novo") === "1");
  const [modo, setModo] = useState("gravar"); // gravar | youtube
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [destino, setDestino] = useState(""); // "" = todos os alunos
  const [arquivo, setArquivo] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [link, setLink] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [assistindo, setAssistindo] = useState(null);
  const [apagando, setApagando] = useState(null);

  const recados = data?.recados || [];
  const ativos = (alunos || []).filter(alunoAtivo);
  const idLink = youtubeId(normalizarLink(link));

  const limpar = () => {
    if (previa) URL.revokeObjectURL(previa);
    setTitulo("");
    setMensagem("");
    setDestino("");
    setArquivo(null);
    setPrevia(null);
    setLink("");
    setProgresso(0);
    setModo("gravar");
  };

  const escolher = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      toast("Escolha um arquivo de vídeo.");
      return;
    }
    if (f.size > MAX_RECADO_MB * 1024 * 1024) {
      toast(`Vídeo grande demais (máx. ${MAX_RECADO_MB} MB). Grave um trecho mais curto.`);
      return;
    }
    if (previa) URL.revokeObjectURL(previa);
    setArquivo(f);
    setPrevia(URL.createObjectURL(f));
  };

  const publicar = async () => {
    if (!titulo.trim()) return toast("Dê um título ao recado.");
    if (modo === "gravar" && !arquivo) return toast("Grave ou escolha um vídeo.");
    if (modo === "youtube" && !idLink) return toast("Cole um link do YouTube.");
    setEnviando(true);
    setProgresso(0);
    try {
      const corpo = { titulo: titulo.trim(), mensagem: mensagem.trim() || null, alunoId: destino || undefined };
      if (modo === "youtube") corpo.youtubeUrl = normalizarLink(link);
      else corpo.videoPath = isDemo ? "recados/demo/demo.mp4" : await uploadVideo(arquivo, setProgresso, { pasta: "recados", maxMb: MAX_RECADO_MB });
      await post("/api/recados", corpo);
      toast(destino ? "Recado enviado para o aluno." : "Recado publicado para todos os alunos.", "ok");
      setNovo(false);
      limpar();
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível publicar o recado.");
    } finally {
      setEnviando(false);
    }
  };

  const apagar = async (r) => {
    setApagando(r.id);
    try {
      await post(`/api/recados?acao=excluir&id=${encodeURIComponent(r.id)}`, {});
      toast("Recado apagado.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível apagar.");
    } finally {
      setApagando(null);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <NoCampo><button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] text-onGreen opacity-80 mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button></NoCampo>
      <div className="flex items-center justify-between">
        <div>
          <Titulo>Recado em vídeo</Titulo>
          <div className="text-[0.8125rem] text-muted mt-0.5">Aparece como card na tela inicial do aluno</div>
        </div>
        <button onClick={() => setNovo(true)} aria-label="Novo recado em vídeo" className="btn-3d w-12 h-12 rounded-[12px] bg-green text-onGreen flex items-center justify-center flex-shrink-0">
          <IconPlus size={20} />
        </button>
      </div>

      <div className="mt-4 rounded-[14px] bg-surface2 px-4 py-3 text-[0.8125rem] text-muted leading-relaxed">
        Use para dar boas-vindas, explicar o programa, corrigir uma técnica ou motivar. Pode ser para todos ou para um aluno só. O aluno é avisado e você vê quem já assistiu.
      </div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !recados.length ? (
        <div className="mt-5">
          <EmptyState
            icon={IconVideo}
            title="Nenhum recado ainda"
            description="Grave um vídeo curto de boas-vindas. É o primeiro contato que o aluno vê ao abrir o app."
            acao={
              <PrimaryButton onClick={() => setNovo(true)} className="max-w-[260px] mx-auto">
                Gravar meu primeiro recado
              </PrimaryButton>
            }
          />
        </div>
      ) : (
        <div className="space-y-2.5 mt-5">
          {recados.map((r) => {
            const id = youtubeId(r.youtubeUrl);
            return (
              <Card key={r.id} className="!p-3">
                <div className="flex gap-3">
                  <button onClick={() => setAssistindo(r)} aria-label={`Assistir: ${r.titulo}`} className="relative w-28 aspect-video rounded-xl overflow-hidden border border-line bg-black flex-shrink-0">
                    {id ? <img src={miniatura(id)} alt="" loading="lazy" className="w-full h-full object-cover" /> : <span className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgb(var(--c-marca) / 0.55), rgb(0 0 0 / 0.9))" }} />}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <IconPlay size={20} color="#fff" filled />
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[0.9375rem] leading-tight break-words">{r.titulo}</div>
                    <div className="text-[0.75rem] text-muted mt-1">
                      {dataBR(r.criadoEm)} · {r.alunoId ? `Para ${r.alunoNome || "um aluno"}` : "Todos os alunos"}
                    </div>
                    <div className="mt-1.5">
                      <Badge>{r.alunoId ? `${r.vistos ? "Visto" : "Ainda não viu"}` : `${r.vistos} de ${data.totalAlunos} viram`}</Badge>
                    </div>
                  </div>
                </div>
                <button onClick={() => apagar(r)} disabled={apagando === r.id} className="mt-2 min-h-[40px] flex items-center gap-1.5 text-[0.8125rem] font-bold text-coral disabled:opacity-50">
                  {apagando === r.id ? <Spinner size={14} /> : <IconTrash size={14} />} Apagar
                </button>
              </Card>
            );
          })}
        </div>
      )}

      {/* Assistir um recado já publicado */}
      {assistindo && <AssistirRecado recado={assistindo} onClose={() => setAssistindo(null)} />}

      {/* Novo recado */}
      {novo && (
        <Sheet
          title="Novo recado em vídeo"
          onClose={() => {
            if (enviando) return;
            setNovo(false);
            limpar();
          }}
        >
          <div className="space-y-2.5">
            <Campo rotulo="Título">
              <input className={inputCls} placeholder="Ex.: Bem-vindo! Como vamos trabalhar" aria-label="Título do recado" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} />
            </Campo>
            <Campo rotulo="Mensagem" dica="Opcional. Um texto curto que acompanha o recado.">
              <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Escreva uma mensagem curta" aria-label="Mensagem do recado" value={mensagem} onChange={(e) => setMensagem(e.target.value)} maxLength={600} />
            </Campo>
            <Campo rotulo="Para quem">
              <select className={inputCls} aria-label="Para quem" value={destino} onChange={(e) => setDestino(e.target.value)}>
                <option value="">Para todos os meus alunos</option>
                {ativos.map((a) => (
                  <option key={a.id} value={a.id}>
                    Só para {a.nome}
                  </option>
                ))}
              </select>
            </Campo>
          </div>

          <div className="flex gap-2 mt-4">
            <Chip ativo={modo === "gravar"} onClick={() => setModo("gravar")}>
              Gravar ou enviar vídeo
            </Chip>
            <Chip ativo={modo === "youtube"} onClick={() => setModo("youtube")}>
              Link do YouTube
            </Chip>
          </div>

          {modo === "gravar" ? (
            <div key="gravar" className="mt-3">
              <input ref={camRef} type="file" accept="video/*" capture="user" className="hidden" onChange={escolher} aria-label="Gravar com a câmera" />
              <input ref={galeriaRef} type="file" accept="video/*" className="hidden" onChange={escolher} aria-label="Escolher vídeo da galeria" />
              {previa ? (
                <>
                  <video src={previa} controls playsInline className="w-full aspect-video rounded-[14px] bg-black border border-line" />
                  <div className="text-[0.75rem] text-muted mt-1.5">
                    {arquivo?.name} · {tamanho(arquivo?.size || 0)}
                  </div>
                </>
              ) : (
                <div className="rounded-[14px] border-2 border-dashed border-line p-5 text-center text-[0.8125rem] text-muted leading-relaxed">Grave agora com a câmera do celular ou escolha um vídeo da galeria. Até {MAX_RECADO_MB} MB. Vídeos curtos (1 a 2 minutos) funcionam melhor.</div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <OutlineButton onClick={() => camRef.current?.click()} disabled={enviando}>
                  <IconCamera size={16} /> {previa ? "Gravar outro" : "Gravar agora"}
                </OutlineButton>
                <OutlineButton onClick={() => galeriaRef.current?.click()} disabled={enviando}>
                  <IconVideo size={16} /> Galeria
                </OutlineButton>
              </div>
            </div>
          ) : (
            <div key="youtube" className="mt-3 space-y-2.5">
              <Campo rotulo="Link do vídeo do YouTube">
                <input className={inputCls} type="url" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" aria-label="Link do YouTube" value={link} onChange={(e) => setLink(e.target.value)} maxLength={300} />
              </Campo>
              {idLink ? <VideoExercicio url={normalizarLink(link)} titulo="Prévia do recado" /> : link.trim() ? <div className="text-[0.8125rem] text-coral">Esse link não parece ser do YouTube.</div> : <div className="text-[0.75rem] text-muted">Dica: suba o vídeo no seu canal como "não listado" e cole o link aqui.</div>}
            </div>
          )}

          {enviando && (
            <div className="h-1.5 bg-line rounded-full overflow-hidden mt-3" role="progressbar" aria-valuenow={progresso} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-green transition-all" style={{ width: `${modo === "gravar" ? progresso : 100}%` }} />
            </div>
          )}
          <PrimaryButton onClick={publicar} disabled={enviando} className="mt-4">
            {enviando ? <><Spinner size={16} color="rgb(var(--c-on-marca))" /> {modo === "gravar" ? `Enviando… ${progresso}%` : "Publicando…"}</> : destino ? "Enviar ao aluno" : "Publicar para todos"}
          </PrimaryButton>
          <OutlineButton
            onClick={() => {
              setNovo(false);
              limpar();
            }}
            disabled={enviando}
          >
            Cancelar
          </OutlineButton>
        </Sheet>
      )}
    </div>
  );
}

// Prévia do recado publicado (YouTube direto; arquivo pede o link temporário à API).
function AssistirRecado({ recado, onClose }) {
  const [url, setUrl] = useState(null);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const { isDemo } = useAuth();

  const abrir = async () => {
    setCarregando(true);
    try {
      if (isDemo) throw new Error("Vídeo indisponível no modo demonstração.");
      const r = await apiGet(`/api/recados?acao=url&id=${encodeURIComponent(recado.id)}`);
      setUrl(r.url);
    } catch (err) {
      setErro(err.message || "Não foi possível abrir o vídeo.");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <Sheet title={recado.titulo} onClose={onClose}>
      {youtubeId(recado.youtubeUrl) ? (
        <VideoExercicio url={recado.youtubeUrl} titulo={recado.titulo} />
      ) : url ? (
        <video src={url} controls autoPlay playsInline className="w-full aspect-video rounded-[14px] bg-black border border-line" />
      ) : (
        <OutlineButton onClick={abrir} disabled={carregando}>
          {carregando ? <Spinner size={16} /> : <IconPlay size={14} filled />} Assistir ao vídeo gravado
        </OutlineButton>
      )}
      {erro && <div className="text-[0.8125rem] text-coral mt-2">{erro}</div>}
      {recado.mensagem && <p className="text-[0.9375rem] leading-relaxed mt-4">{recado.mensagem}</p>}
    </Sheet>
  );
}
