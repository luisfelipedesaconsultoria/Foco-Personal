import React, { useMemo, useState } from "react";
import { useTreinosTemplates, useExercicios, useDuplicarTemplate, useApiPost, useAlunos } from "../../hooks/useData";
import { Card, Badge, ErrorState, Sheet, PrimaryButton, OutlineButton, inputCls, Chip, Poster, Fileira, ListaSkeleton, EmptyState, Spinner } from "../../components/ui";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import VideoExercicio from "../../components/VideoExercicio";
import { useToast } from "../../components/Toast";
import { diasDoModelo, resumoModelo } from "../../lib/montarTreino";
import { youtubeId, miniatura, normalizarLink } from "../../lib/youtube";
import { IconDumbbell, IconHeartbeat, IconFlame, IconPlus, IconPlay, IconSearch } from "../../icons";

const EXERCICIO_VAZIO = { id: null, nome: "", categoria: "", grupoMuscular: "", videoUrl: "", explicacao: "" };

// Cor e ícone de cada modalidade nos cartões da biblioteca.
const VISUAL = {
  musculacao: { cor: "rgb(var(--c-marca))", icone: IconDumbbell, rotulo: "Musculação" },
  funcional: { cor: "#FF8A3D", icone: IconFlame, rotulo: "Funcional" },
  corrida: { cor: "#1FC8BE", icone: IconHeartbeat, rotulo: "Corrida" },
  ambos: { cor: "#A27BFF", icone: IconDumbbell, rotulo: "Misto" },
};
const visual = (m) => VISUAL[m] || VISUAL.musculacao;
const NIVEL = { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado" };

export default function Treinos() {
  const [aba, setAba] = useState("modelos");
  const { data: templates, loading: loadingT, error: errorT, refetch, reload: reloadT } = useTreinosTemplates();
  const { data: exercicios, loading: loadingE, error: errorE, refetch: refetchE, reload: reloadE } = useExercicios();
  const { data: alunos } = useAlunos();
  const duplicar = useDuplicarTemplate();
  const post = useApiPost();
  const toast = useToast();

  const [builder, setBuilder] = useState(null); // null | { modo, inicial, templateId }
  const [aberto, setAberto] = useState(null); // modelo em visualização
  const [ocupado, setOcupado] = useState(false);
  const [confirmarExcluir, setConfirmarExcluir] = useState(false);

  const [filtroMod, setFiltroMod] = useState("todos");
  const [buscaModelo, setBuscaModelo] = useState("");

  const [grupo, setGrupo] = useState("Todos");
  const [busca, setBusca] = useState("");
  const [exAberto, setExAberto] = useState(null);
  const [formEx, setFormEx] = useState(null); // null | exercício em edição/criação
  const [salvandoEx, setSalvandoEx] = useState(false);

  const termoModelo = buscaModelo.trim().toLowerCase();
  const doFiltro = (templates || []).filter((t) => (filtroMod === "todos" || t.modalidade === filtroMod) && (!termoModelo || t.nome.toLowerCase().includes(termoModelo)));
  const meus = doFiltro.filter((t) => !t.compartilhado);
  const programasProntos = doFiltro.filter((t) => t.compartilhado && diasDoModelo(t).length > 1);
  const avulsosProntos = doFiltro.filter((t) => t.compartilhado && diasDoModelo(t).length <= 1);
  const modalidadesPresentes = useMemo(() => Array.from(new Set((templates || []).map((t) => t.modalidade).filter(Boolean))), [templates]);

  const grupos = useMemo(() => ["Todos", ...Array.from(new Set((exercicios || []).map((e) => e.grupoMuscular).filter(Boolean))).sort()], [exercicios]);
  const filtrados = (exercicios || []).filter((e) => (grupo === "Todos" || e.grupoMuscular === grupo) && (!busca.trim() || e.nome.toLowerCase().includes(busca.trim().toLowerCase())));

  const fechar = () => {
    setAberto(null);
    setConfirmarExcluir(false);
  };

  const salvarCopia = async () => {
    setOcupado(true);
    try {
      await duplicar(aberto.id);
      toast("Modelo salvo na sua biblioteca. Agora você pode editar.", "ok");
      fechar();
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível salvar o modelo.");
    } finally {
      setOcupado(false);
    }
  };

  const excluir = async () => {
    setOcupado(true);
    try {
      await post(`/api/treinos-templates?acao=excluir&id=${aberto.id}`, {});
      toast("Modelo excluído.", "ok");
      fechar();
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível excluir.");
    } finally {
      setOcupado(false);
    }
  };

  const salvarExercicio = async () => {
    if (!formEx.nome.trim()) {
      toast("Dê um nome ao exercício.");
      return;
    }
    setSalvandoEx(true);
    try {
      const corpo = {
        nome: formEx.nome.trim(),
        categoria: formEx.categoria.trim() || null,
        grupoMuscular: formEx.grupoMuscular.trim() || null,
        videoUrl: formEx.videoUrl.trim() ? normalizarLink(formEx.videoUrl) : null,
        explicacao: formEx.explicacao.trim() || null,
      };
      if (formEx.id) await post(`/api/exercicios?acao=atualizar&id=${formEx.id}`, corpo);
      else await post("/api/exercicios", corpo);
      toast(formEx.id ? "Exercício atualizado." : "Exercício criado.", "ok");
      setFormEx(null);
      setExAberto(null);
      refetchE();
    } catch (err) {
      toast(err.message || "Não foi possível salvar o exercício.");
    } finally {
      setSalvandoEx(false);
    }
  };
  const setEx = (campo) => (e) => setFormEx((f) => ({ ...f, [campo]: e.target.value }));
  const idVideoForm = formEx ? youtubeId(formEx.videoUrl) : null;

  const poster = (t) => {
    const v = visual(t.modalidade);
    return <Poster key={t.id} titulo={t.nome} subtitulo={resumoModelo(t)} icon={v.icone} accent={v.cor} selo={NIVEL[t.nivel] || v.rotulo} onClick={() => setAberto(t)} />;
  };

  const dias = aberto ? diasDoModelo(aberto) : [];

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-[1.625rem] font-bold leading-tight">Treinos</h1>
          <div className="text-[0.8125rem] text-muted mt-0.5">Programas prontos e sua biblioteca</div>
        </div>
        <button
          onClick={() => (aba === "modelos" ? setBuilder({ modo: "modelo", inicial: null }) : setFormEx({ ...EXERCICIO_VAZIO }))}
          aria-label={aba === "modelos" ? "Criar modelo de treino" : "Novo exercício"}
          className="btn-3d w-12 h-12 rounded-full bg-green text-onGreen flex items-center justify-center flex-shrink-0"
        >
          <IconPlus size={20} />
        </button>
      </div>

      <div className="flex gap-2 mt-5">
        <Chip ativo={aba === "modelos"} onClick={() => setAba("modelos")}>
          Programas e treinos
        </Chip>
        <Chip ativo={aba === "exercicios"} onClick={() => setAba("exercicios")}>
          Exercícios
        </Chip>
      </div>

      {aba === "modelos" ? (
        loadingT ? (
          <ListaSkeleton />
        ) : errorT && !templates ? (
          <ErrorState message={errorT} onRetry={reloadT} />
        ) : (
          <>
            <div className="relative mt-4">
              <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input className={`${inputCls} !pl-11`} placeholder="Buscar programa ou treino" aria-label="Buscar programa ou treino" value={buscaModelo} onChange={(e) => setBuscaModelo(e.target.value)} />
            </div>
            {modalidadesPresentes.length > 1 && (
              <div className="fileira mt-3">
                <Chip ativo={filtroMod === "todos"} onClick={() => setFiltroMod("todos")}>
                  Todos
                </Chip>
                {modalidadesPresentes.map((m) => (
                  <Chip key={m} ativo={filtroMod === m} onClick={() => setFiltroMod(m)}>
                    {visual(m).rotulo}
                  </Chip>
                ))}
              </div>
            )}

            <Fileira titulo="Meus treinos e programas">
              {meus.length ? (
                meus.map(poster)
              ) : (
                <button onClick={() => setBuilder({ modo: "modelo", inicial: null })} className="w-[148px] h-[195px] rounded-[22px] border-2 border-dashed border-line flex flex-col items-center justify-center gap-2 text-muted flex-shrink-0">
                  <IconPlus size={26} />
                  <span className="text-[0.8125rem] font-bold px-3 text-center">Criar do zero</span>
                </button>
              )}
            </Fileira>
            {programasProntos.length > 0 && <Fileira titulo="Programas prontos (vários dias)">{programasProntos.map(poster)}</Fileira>}
            {avulsosProntos.length > 0 && <Fileira titulo="Treinos prontos">{avulsosProntos.map(poster)}</Fileira>}
            {!doFiltro.length && (
              <div className="mt-4">
                <EmptyState icon={IconDumbbell} title={templates?.length ? "Nada com esse filtro" : "Nenhum modelo ainda"} description={templates?.length ? "Tente outra busca ou outra modalidade." : "Crie seu primeiro modelo de treino."} />
              </div>
            )}
          </>
        )
      ) : (
        <>
          <div className="relative mt-4">
            <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className={`${inputCls} !pl-11`} placeholder="Buscar exercício" aria-label="Buscar exercício" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className="fileira mt-3">
            {grupos.map((g) => (
              <Chip key={g} ativo={grupo === g} onClick={() => setGrupo(g)}>
                {g}
              </Chip>
            ))}
          </div>
          {loadingE ? (
            <ListaSkeleton />
          ) : errorE && !exercicios ? (
            <ErrorState message={errorE} onRetry={reloadE} />
          ) : !filtrados.length ? (
            <div className="mt-4">
              <EmptyState icon={IconDumbbell} title={exercicios?.length ? "Nada com esse filtro" : "Nenhum exercício ainda"} description={exercicios?.length ? "Tente outro grupo ou outra busca." : "Cadastre seus exercícios no botão +."} />
            </div>
          ) : (
            <div className="space-y-2.5 mt-4">
              {filtrados.map((e) => {
                const id = youtubeId(e.videoUrl);
                return (
                  <button key={e.id} onClick={() => setExAberto(e)} className="w-full text-left">
                    <Card className="!p-3 flex items-center gap-3 active:scale-[0.99] transition-transform">
                      {id ? (
                        <img src={miniatura(id)} alt="" loading="lazy" className="w-16 aspect-video object-cover rounded-lg flex-shrink-0 border border-line" />
                      ) : (
                        <div className="w-16 aspect-video rounded-lg bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                          <IconDumbbell size={18} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-[0.9375rem] truncate">{e.nome}</div>
                        <div className="text-[0.75rem] text-muted mt-0.5">
                          {e.grupoMuscular || "Sem grupo"} · {e.categoria || "Sem categoria"}
                        </div>
                      </div>
                      {e.videoUrl && <IconPlay size={14} color="rgb(var(--c-marca-texto))" filled />}
                    </Card>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Visualização do modelo */}
      {aberto && (
        <Sheet title={aberto.nome} onClose={fechar}>
          <div className="flex flex-wrap gap-2">
            <Badge>{visual(aberto.modalidade).rotulo}</Badge>
            {aberto.nivel && (
              <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">
                {NIVEL[aberto.nivel] || aberto.nivel}
              </Badge>
            )}
            <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">
              {resumoModelo(aberto)}
            </Badge>
          </div>
          {aberto.descricao && <p className="text-[0.875rem] text-muted leading-relaxed mt-3">{aberto.descricao}</p>}

          <div className="mt-4 space-y-4">
            {dias.map((d, di) => (
              <div key={di}>
                {dias.length > 1 && <div className="font-display font-bold text-[0.9375rem] mb-2">{d.nome}</div>}
                <ol className="space-y-1.5">
                  {(d.exercicios || []).map((e, i) => (
                    <li key={i} className="flex items-center gap-3 rounded-2xl bg-surface2 px-3.5 py-2.5">
                      <span className="w-6 h-6 rounded-full bg-greenDim text-greenText text-[0.75rem] font-extrabold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                      <span className="flex-1 min-w-0 font-bold text-[0.8125rem]">{e.nome}</span>
                      <span className="text-[0.8125rem] text-muted flex-shrink-0">
                        {e.series?.length || 0} × {e.series?.[0]?.reps ?? "—"}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>

          <PrimaryButton onClick={() => { setBuilder({ modo: "atribuir", inicial: aberto, templateId: aberto.id }); fechar(); }}>Personalizar e atribuir a um aluno</PrimaryButton>
          <div className="text-[0.75rem] text-muted text-center mt-2 leading-relaxed">Você poderá trocar exercícios, séries, vídeos e observações antes de enviar.</div>

          {aberto.compartilhado ? (
            <OutlineButton onClick={salvarCopia} disabled={ocupado}>
              Salvar na minha biblioteca para editar
            </OutlineButton>
          ) : (
            <div className="flex gap-2">
              <OutlineButton
                onClick={() => {
                  setBuilder({ modo: "modelo", inicial: aberto });
                  fechar();
                }}
              >
                Editar
              </OutlineButton>
              <OutlineButton onClick={salvarCopia} disabled={ocupado}>
                Duplicar
              </OutlineButton>
            </div>
          )}
          {aberto.editavel &&
            (confirmarExcluir ? (
              <div className="mt-4 flex items-center justify-center gap-5">
                <button onClick={excluir} disabled={ocupado} className="min-h-[44px] text-[0.8125rem] font-bold text-coral">
                  Confirmar exclusão
                </button>
                <button onClick={() => setConfirmarExcluir(false)} className="min-h-[44px] text-[0.8125rem] text-muted">
                  Não
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmarExcluir(true)} className="mt-3 w-full min-h-[44px] text-[0.8125rem] font-bold text-coral">
                Excluir modelo
              </button>
            ))}
        </Sheet>
      )}

      {/* Detalhe do exercício, com vídeo */}
      {exAberto && !formEx && (
        <Sheet title={exAberto.nome} onClose={() => setExAberto(null)}>
          <div className="flex flex-wrap gap-2">
            {exAberto.grupoMuscular && <Badge>{exAberto.grupoMuscular}</Badge>}
            {exAberto.categoria && (
              <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">
                {exAberto.categoria}
              </Badge>
            )}
          </div>
          {exAberto.videoUrl && (
            <div className="mt-4">
              <VideoExercicio url={exAberto.videoUrl} titulo={exAberto.nome} />
            </div>
          )}
          <p className="text-[0.9375rem] leading-relaxed mt-4">{exAberto.explicacao || "Sem descrição cadastrada."}</p>
          {exAberto.editavel ? (
            <OutlineButton onClick={() => setFormEx({ ...EXERCICIO_VAZIO, ...exAberto, categoria: exAberto.categoria || "", grupoMuscular: exAberto.grupoMuscular || "", videoUrl: exAberto.videoUrl || "", explicacao: exAberto.explicacao || "" })}>Editar exercício e vídeo</OutlineButton>
          ) : (
            <OutlineButton onClick={() => setFormEx({ ...EXERCICIO_VAZIO, nome: exAberto.nome, categoria: exAberto.categoria || "", grupoMuscular: exAberto.grupoMuscular || "", videoUrl: exAberto.videoUrl || "", explicacao: exAberto.explicacao || "" })}>Criar minha versão (com meu vídeo)</OutlineButton>
          )}
        </Sheet>
      )}

      {/* Criar / editar exercício */}
      {formEx && (
        <Sheet title={formEx.id ? "Editar exercício" : "Novo exercício"} onClose={() => setFormEx(null)}>
          <div className="space-y-2.5">
            <input className={inputCls} placeholder="Nome (ex.: Supino reto)" aria-label="Nome do exercício" value={formEx.nome} onChange={setEx("nome")} maxLength={120} />
            <input className={inputCls} placeholder="Categoria (ex.: Força)" aria-label="Categoria" value={formEx.categoria} onChange={setEx("categoria")} maxLength={60} />
            <input className={inputCls} placeholder="Grupo muscular (ex.: Peito)" aria-label="Grupo muscular" value={formEx.grupoMuscular} onChange={setEx("grupoMuscular")} maxLength={60} />
            <input className={inputCls} placeholder="Link do vídeo (YouTube)" aria-label="Link do vídeo" type="url" inputMode="url" value={formEx.videoUrl} onChange={setEx("videoUrl")} maxLength={300} />
            {idVideoForm && (
              <div className="flex items-center gap-3">
                <img src={miniatura(idVideoForm)} alt="" className="w-28 aspect-video object-cover rounded-lg border border-line" />
                <span className="text-[0.75rem] text-greenText font-bold">Vídeo do YouTube reconhecido</span>
              </div>
            )}
            <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Como executar (opcional)" aria-label="Explicação" value={formEx.explicacao} onChange={setEx("explicacao")} maxLength={600} />
            <PrimaryButton onClick={salvarExercicio} disabled={salvandoEx}>
              {salvandoEx ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar exercício"}
            </PrimaryButton>
            <OutlineButton onClick={() => setFormEx(null)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}

      {builder && (
        <ProgramaBuilder
          key={`${builder.modo}-${builder.inicial?.id || "novo"}`}
          modo={builder.modo}
          inicial={builder.inicial}
          templateId={builder.templateId}
          exercicios={exercicios}
          alunos={alunos}
          onClose={() => setBuilder(null)}
          onSaved={() => {
            setBuilder(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}
