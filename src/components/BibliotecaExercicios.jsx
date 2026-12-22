import React, { useEffect, useMemo, useState } from "react";
import { Badge, Card, Chip, EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton, Sheet, Spinner, inputCls, Campo } from "./ui";
import VideoExercicio from "./VideoExercicio";
import FiltrosSheet, { contarFiltros } from "./FiltrosSheet";
import { useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { youtubeId, miniatura, normalizarLink } from "../lib/youtube";
import { IconDumbbell, IconPlay, IconPlus, IconSearch } from "../icons";

const EQUIPAMENTOS = ["Barra", "Halteres", "Máquina", "Polia / cabo", "Kettlebell", "Elástico", "Peso do corpo", "Ergômetro", "Ao ar livre", "Outros"];
const CATEGORIAS = ["Força", "Potência", "Agilidade", "Cardio", "Mobilidade", "Alongamento"];
const VAZIO = { id: null, nome: "", categoria: "Força", grupoMuscular: "", equipamento: "", videoUrl: "", explicacao: "" };
const PADRAO = { equipamento: "todos", categoria: "todas", video: "todos", ordem: "az" };

const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Biblioteca de exercícios com busca e filtros, para o treinador e para o admin.
//  · treinador: vê "Meus exercícios" e os da plataforma; cria os dele; ao editar um da plataforma fica com a
//    versão dele (o original não muda); nunca apaga um da plataforma.
//  · admin: mantém os exercícios da plataforma (cria, edita e apaga).
// `criarNome`: abre já o formulário de novo exercício com esse nome (vindo de outra tela, ex.: testes do atendimento);
// `aoCriar(nome)` roda depois que o exercício novo foi salvo, para a tela de origem retomar de onde parou.
export default function BibliotecaExercicios({ modo = "treinador", exercicios, loading, error, onReload, onChanged, criarNome, aoCriar }) {
  const souAdmin = modo === "admin";
  const post = useApiPost();
  const toast = useToast();
  const [busca, setBusca] = useState("");
  const [escopo, setEscopo] = useState("todos"); // todos | meus | plataforma
  const [grupo, setGrupo] = useState("Todos");
  const [filtros, setFiltros] = useState(PADRAO);
  const [filtrosAberto, setFiltrosAberto] = useState(false);
  const [aberto, setAberto] = useState(null);
  const [form, setForm] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarExcluir, setConfirmarExcluir] = useState(false);
  useEffect(() => {
    if (criarNome !== undefined) setForm({ ...VAZIO, nome: criarNome });
  }, [criarNome]);

  // O admin cuida só do que é da plataforma, e tudo isso ele pode editar e apagar.
  const lista = useMemo(() => (souAdmin ? (exercicios || []).filter((e) => e.compartilhado).map((e) => ({ ...e, editavel: true, meu: false })) : exercicios || []), [exercicios, souAdmin]);
  const meus = lista.filter((e) => e.meu);
  const grupos = useMemo(() => ["Todos", ...Array.from(new Set(lista.map((e) => e.grupoMuscular).filter(Boolean))).sort((a, b) => a.localeCompare(b, "pt-BR"))], [lista]);
  const categorias = useMemo(() => Array.from(new Set([...CATEGORIAS, ...lista.map((e) => e.categoria).filter(Boolean)])), [lista]);

  const termo = norm(busca.trim());
  const filtrados = useMemo(() => {
    const r = lista.filter((e) => {
      if (escopo === "meus" && !e.meu) return false;
      if (escopo === "plataforma" && e.meu) return false;
      if (grupo !== "Todos" && e.grupoMuscular !== grupo) return false;
      if (filtros.equipamento !== "todos" && e.equipamento !== filtros.equipamento) return false;
      if (filtros.categoria !== "todas" && e.categoria !== filtros.categoria) return false;
      if (filtros.video === "com" && !e.videoUrl) return false;
      if (filtros.video === "sem" && e.videoUrl) return false;
      if (termo && !norm(`${e.nome} ${e.grupoMuscular || ""} ${e.equipamento || ""} ${e.categoria || ""}`).includes(termo)) return false;
      return true;
    });
    return r.sort((a, b) => (filtros.ordem === "recentes" ? String(b.criadoEm || "").localeCompare(String(a.criadoEm || "")) : a.nome.localeCompare(b.nome, "pt-BR")));
  }, [lista, escopo, grupo, filtros, termo]);

  const nFiltros = contarFiltros(filtros, PADRAO) + (grupo !== "Todos" ? 1 : 0) + (escopo !== "todos" ? 1 : 0);
  const limpar = () => {
    setFiltros(PADRAO);
    setGrupo("Todos");
    setEscopo("todos");
    setBusca("");
  };

  const fechar = () => {
    setAberto(null);
    setForm(null);
    setConfirmarExcluir(false);
  };

  const abrirForm = (e) => setForm(e ? { ...VAZIO, ...e, categoria: e.categoria || "Força", grupoMuscular: e.grupoMuscular || "", equipamento: e.equipamento || "", videoUrl: e.videoUrl || "", explicacao: e.explicacao || "" } : { ...VAZIO });
  const set = (campo) => (ev) => setForm((f) => ({ ...f, [campo]: ev.target.value }));
  const idVideo = form ? youtubeId(form.videoUrl) : null;

  const salvar = async () => {
    const nome = form.nome.trim();
    if (!nome) return toast("Dê um nome ao exercício.");
    if (!form.id && lista.some((e) => norm(e.nome) === norm(nome))) return toast("Já existe um exercício com esse nome. Procure na biblioteca ou escolha outro nome.");
    setSalvando(true);
    try {
      const corpo = {
        nome,
        categoria: form.categoria || null,
        grupoMuscular: form.grupoMuscular.trim() || null,
        equipamento: form.equipamento || null,
        videoUrl: form.videoUrl.trim() ? normalizarLink(form.videoUrl) : null,
        explicacao: form.explicacao.trim() || null,
      };
      const r = form.id ? await post(`/api/exercicios?acao=atualizar&id=${form.id}`, corpo) : await post("/api/exercicios", corpo);
      toast(r?.versao ? "Pronto: ficou salvo em Meus exercícios (o original não mudou)." : form.id ? "Exercício atualizado." : souAdmin ? "Exercício adicionado à plataforma." : "Exercício criado em Meus exercícios.", "ok");
      const novo = !form.id;
      fechar();
      onChanged?.();
      if (novo) aoCriar?.(nome);
    } catch (err) {
      toast(err.message || "Não foi possível salvar o exercício.");
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    setSalvando(true);
    try {
      await post(`/api/exercicios?acao=excluir&id=${aberto.id}`, {});
      toast(aberto.minhaVersao ? "Versão apagada. O exercício original voltou." : "Exercício apagado.", "ok");
      fechar();
      onChanged?.();
    } catch (err) {
      toast(err.message || "Não foi possível apagar.");
    } finally {
      setSalvando(false);
    }
  };

  const gruposFiltro = [
    { chave: "equipamento", titulo: "Equipamento", opcoes: [["todos", "Todos"], ...EQUIPAMENTOS.map((e) => [e, e])] },
    { chave: "categoria", titulo: "Categoria", opcoes: [["todas", "Todas"], ...categorias.map((c) => [c, c])] },
    { chave: "video", titulo: "Vídeo", opcoes: [["todos", "Todos"], ["com", "Com vídeo"], ["sem", "Sem vídeo"]] },
    { chave: "ordem", titulo: "Ordenar por", opcoes: [["az", "A a Z"], ["recentes", "Mais recentes"]] },
  ];

  return (
    <div>
      <div className="flex gap-2 mt-4">
        <div className="relative flex-1">
          <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input className={`${inputCls} !pl-11`} placeholder="Buscar por nome, músculo ou equipamento" aria-label="Buscar exercício" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <button onClick={() => abrirForm(null)} aria-label="Novo exercício" className="btn-3d w-12 h-12 rounded-[12px] bg-green text-onGreen flex items-center justify-center flex-shrink-0 self-center">
          <IconPlus size={20} />
        </button>
      </div>

      {!souAdmin && (
        <div className="fileira mt-3">
          <Chip ativo={escopo === "todos"} onClick={() => setEscopo("todos")}>Todos ({lista.length})</Chip>
          <Chip ativo={escopo === "meus"} onClick={() => setEscopo("meus")}>Meus exercícios ({meus.length})</Chip>
          <Chip ativo={escopo === "plataforma"} onClick={() => setEscopo("plataforma")}>Da plataforma ({lista.length - meus.length})</Chip>
        </div>
      )}
      <div className="fileira mt-2">
        {grupos.map((g) => (
          <Chip key={g} ativo={grupo === g} onClick={() => setGrupo(g)}>
            {g}
          </Chip>
        ))}
      </div>

      <div className="flex items-center justify-between mt-3">
        <div className="text-[0.8125rem] text-muted" aria-live="polite">
          {filtrados.length} {filtrados.length === 1 ? "exercício" : "exercícios"}
        </div>
        <div className="flex items-center gap-1">
          {nFiltros > 0 && (
            <button onClick={limpar} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center">
              Limpar
            </button>
          )}
          <button onClick={() => setFiltrosAberto(true)} className="min-h-[44px] px-4 rounded-[12px] border-2 border-line text-[0.8125rem] font-bold">
            Filtros{contarFiltros(filtros, PADRAO) ? ` (${contarFiltros(filtros, PADRAO)})` : ""}
          </button>
        </div>
      </div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !exercicios ? (
        <ErrorState message={error} onRetry={onReload} />
      ) : !filtrados.length ? (
        <div className="mt-4">
          <EmptyState
            icon={IconDumbbell}
            title={lista.length ? "Nada com esses filtros" : "Nenhum exercício ainda"}
            description={lista.length ? "Tire algum filtro ou busque por outro nome." : "Cadastre o primeiro no botão +."}
            acao={lista.length ? <button onClick={limpar} className="mt-3 min-h-[44px] px-5 rounded-[12px] border-2 border-green text-[0.8125rem] font-bold text-greenText">Limpar filtros</button> : null}
          />
        </div>
      ) : (
        <div className="space-y-2.5 mt-2">
          {filtrados.map((e) => {
            const id = youtubeId(e.videoUrl);
            return (
              <button key={e.id} onClick={() => setAberto(e)} className="w-full text-left">
                <Card className="!p-3 flex items-center gap-3 active:scale-[0.99] transition-transform">
                  {id ? (
                    <img src={miniatura(id)} alt="" loading="lazy" className="w-16 aspect-video object-cover rounded-lg flex-shrink-0 border border-line" />
                  ) : (
                    <div className="w-16 aspect-video rounded-lg bg-surface2 text-muted flex flex-col items-center justify-center gap-0.5 flex-shrink-0 border border-line border-dashed">
                      <IconDumbbell size={15} />
                      <span className="text-[0.6875rem] font-bold leading-none">Sem vídeo</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[0.9375rem] break-words">{e.nome}</div>
                    <div className="text-[0.75rem] text-muted mt-0.5 truncate">
                      {e.grupoMuscular || "Sem grupo"} · {e.equipamento || e.categoria || "Sem categoria"}
                    </div>
                  </div>
                  {e.meu && <Badge>{e.minhaVersao ? "Minha versão" : "Meu"}</Badge>}
                  {e.videoUrl && <IconPlay size={14} color="rgb(var(--c-marca-texto))" filled />}
                </Card>
              </button>
            );
          })}
        </div>
      )}

      {filtrosAberto && <FiltrosSheet grupos={gruposFiltro} valores={filtros} padrao={PADRAO} onChange={setFiltros} onClose={() => setFiltrosAberto(false)} />}

      {aberto && !form && (
        <Sheet title={aberto.nome} onClose={fechar}>
          <div className="flex flex-wrap gap-2">
            {aberto.grupoMuscular && <Badge>{aberto.grupoMuscular}</Badge>}
            {aberto.equipamento && <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">{aberto.equipamento}</Badge>}
            {aberto.categoria && <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">{aberto.categoria}</Badge>}
            {aberto.meu && <Badge>{aberto.minhaVersao ? "Minha versão" : "Meu exercício"}</Badge>}
          </div>
          {aberto.videoUrl && (
            <div className="mt-4">
              <VideoExercicio url={aberto.videoUrl} titulo={aberto.nome} />
            </div>
          )}
          <p className="text-[0.9375rem] leading-relaxed mt-4">{aberto.explicacao || "Sem descrição cadastrada."}</p>

          {aberto.editavel ? (
            <OutlineButton onClick={() => abrirForm(aberto)}>Editar exercício e vídeo</OutlineButton>
          ) : (
            <>
              <OutlineButton onClick={() => abrirForm(aberto)}>Editar (fica como minha versão)</OutlineButton>
              <div className="text-[0.75rem] text-muted text-center mt-2 leading-relaxed">O exercício da plataforma não muda: você fica com a sua versão em Meus exercícios.</div>
            </>
          )}

          {aberto.editavel &&
            (confirmarExcluir ? (
              <div className="mt-4 flex items-center justify-center gap-5">
                <button onClick={excluir} disabled={salvando} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center !text-coral">
                  {aberto.minhaVersao ? "Confirmar: voltar ao original" : "Confirmar exclusão"}
                </button>
                <button onClick={() => setConfirmarExcluir(false)} className="min-h-[44px] text-[0.8125rem] text-muted">
                  Não
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmarExcluir(true)} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center mt-3 w-full !text-coral">
                {aberto.minhaVersao ? "Apagar minha versão e voltar ao original" : "Excluir exercício"}
              </button>
            ))}
          {!aberto.editavel && !souAdmin && <div className="text-[0.75rem] text-muted text-center mt-2">Exercícios da plataforma não podem ser apagados.</div>}
        </Sheet>
      )}

      {form && (
        <Sheet title={form.id ? "Editar exercício" : souAdmin ? "Novo exercício da plataforma" : "Novo exercício"} onClose={() => setForm(null)}>
          {!souAdmin && !form.id && <div className="text-[0.75rem] text-muted -mt-1 mb-3 leading-relaxed">Vai para Meus exercícios: só você e seus alunos veem.</div>}
          <div className="space-y-2.5">
            <Campo rotulo="Nome">
              <input className={inputCls} placeholder="Ex.: Supino reto" aria-label="Nome do exercício" value={form.nome} onChange={set("nome")} maxLength={120} />
            </Campo>
            <div className="grid grid-cols-2 gap-2.5">
              <Campo rotulo="Categoria">
                <select className={inputCls} aria-label="Categoria" value={form.categoria} onChange={set("categoria")}>
                  {Array.from(new Set([...categorias, form.categoria].filter(Boolean))).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Equipamento">
                <select className={inputCls} aria-label="Equipamento" value={form.equipamento} onChange={set("equipamento")}>
                  <option value="">Escolher…</option>
                  {EQUIPAMENTOS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </Campo>
            </div>
            <Campo rotulo="Grupo muscular">
              <input className={inputCls} list="grupos-musculares" placeholder="Ex.: Peito" aria-label="Grupo muscular" value={form.grupoMuscular} onChange={set("grupoMuscular")} maxLength={60} />
            </Campo>
            <datalist id="grupos-musculares">
              {grupos.filter((g) => g !== "Todos").map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
            <Campo rotulo="Vídeo (link do YouTube)" dica={souAdmin && !form.videoUrl.trim() ? "Recomendado: exercícios da plataforma com vídeo ajudam todos os treinadores e ficam mais claros para o aluno." : undefined}>
              <input className={inputCls} placeholder="https://www.youtube.com/watch?v=…" aria-label="Link do vídeo" type="url" inputMode="url" value={form.videoUrl} onChange={set("videoUrl")} maxLength={300} />
            </Campo>
            {idVideo && (
              <div className="flex items-center gap-3">
                <img src={miniatura(idVideo)} alt="" className="w-28 aspect-video object-cover rounded-lg border border-line" />
                <span className="text-[0.75rem] text-greenText font-bold">Vídeo do YouTube reconhecido</span>
              </div>
            )}
            <Campo rotulo="Como executar" dica="Opcional. O aluno lê este texto junto do vídeo.">
              <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Posição inicial, movimento e o que evitar" aria-label="Explicação" value={form.explicacao} onChange={set("explicacao")} maxLength={600} />
            </Campo>
            <PrimaryButton onClick={salvar} disabled={salvando}>
              {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar exercício"}
            </PrimaryButton>
            <OutlineButton onClick={() => setForm(null)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}
    </div>
  );
}
