import React, { useMemo, useState } from "react";
import { useTreinosTemplates, useExercicios, useDuplicarTemplate, useApiPost, useAlunos, useAtribuirTreino } from "../../hooks/useData";
import { Card, Badge, ErrorState, Sheet, PrimaryButton, OutlineButton, inputCls, Chip, Poster, Fileira, ListaSkeleton, EmptyState, Spinner } from "../../components/ui";
import TemplateBuilder from "../../components/TemplateBuilder";
import { useToast } from "../../components/Toast";
import { payloadAtribuicao } from "../../lib/montarTreino";
import { IconDumbbell, IconHeartbeat, IconFlame, IconPlus } from "../../icons";

const EXERCICIO_VAZIO = { nome: "", categoria: "", grupoMuscular: "", videoUrl: "", explicacao: "" };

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
  const atribuirTreino = useAtribuirTreino();
  const post = useApiPost();
  const toast = useToast();

  const [builder, setBuilder] = useState(null); // null | { inicial }
  const [aberto, setAberto] = useState(null); // modelo em visualização
  const [alunoEscolhido, setAlunoEscolhido] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [confirmarExcluir, setConfirmarExcluir] = useState(false);

  const [grupo, setGrupo] = useState("Todos");
  const [busca, setBusca] = useState("");
  const [exAberto, setExAberto] = useState(null);
  const [novoEx, setNovoEx] = useState(false);
  const [formEx, setFormEx] = useState(EXERCICIO_VAZIO);
  const [salvandoEx, setSalvandoEx] = useState(false);

  const prontos = (templates || []).filter((t) => t.compartilhado);
  const meus = (templates || []).filter((t) => !t.compartilhado);
  const alunosAtivos = (alunos || []).filter((a) => a.status !== "inativo");

  const grupos = useMemo(() => ["Todos", ...Array.from(new Set((exercicios || []).map((e) => e.grupoMuscular).filter(Boolean))).sort()], [exercicios]);
  const filtrados = (exercicios || []).filter((e) => (grupo === "Todos" || e.grupoMuscular === grupo) && (!busca.trim() || e.nome.toLowerCase().includes(busca.trim().toLowerCase())));

  const fechar = () => {
    setAberto(null);
    setAlunoEscolhido("");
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

  const atribuir = async () => {
    if (!alunoEscolhido) {
      toast("Escolha o aluno.");
      return;
    }
    setOcupado(true);
    try {
      await atribuirTreino(payloadAtribuicao(alunoEscolhido, aberto));
      const nome = alunosAtivos.find((a) => a.id === alunoEscolhido)?.nome;
      toast(`Treino atribuído${nome ? ` a ${nome}` : ""}. Ele já aparece no app do aluno.`, "ok");
      fechar();
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível atribuir o treino.");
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

  const criarExercicio = async () => {
    if (!formEx.nome.trim()) {
      toast("Dê um nome ao exercício.");
      return;
    }
    setSalvandoEx(true);
    try {
      await post("/api/exercicios", {
        nome: formEx.nome.trim(),
        categoria: formEx.categoria.trim() || null,
        grupoMuscular: formEx.grupoMuscular.trim() || null,
        videoUrl: formEx.videoUrl.trim() || null,
        explicacao: formEx.explicacao.trim() || null,
      });
      toast("Exercício criado.", "ok");
      setNovoEx(false);
      setFormEx(EXERCICIO_VAZIO);
      refetchE();
    } catch (err) {
      toast(err.message || "Não foi possível criar o exercício.");
    } finally {
      setSalvandoEx(false);
    }
  };
  const setEx = (campo) => (e) => setFormEx((f) => ({ ...f, [campo]: e.target.value }));

  const poster = (t) => {
    const v = visual(t.modalidade);
    return <Poster key={t.id} titulo={t.nome} subtitulo={`${t.exercicios?.length || 0} exercícios`} icon={v.icone} accent={v.cor} selo={NIVEL[t.nivel] || v.rotulo} onClick={() => setAberto(t)} />;
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-[1.625rem] font-bold leading-tight">Treinos</h1>
          <div className="text-[0.8125rem] text-muted mt-0.5">Modelos prontos e sua biblioteca</div>
        </div>
        <button
          onClick={() => (aba === "modelos" ? setBuilder({ inicial: null }) : setNovoEx(true))}
          aria-label={aba === "modelos" ? "Criar modelo de treino" : "Novo exercício"}
          className="btn-3d w-12 h-12 rounded-full bg-green text-onGreen flex items-center justify-center flex-shrink-0"
        >
          <IconPlus size={20} />
        </button>
      </div>

      <div className="flex gap-2 mt-5">
        <Chip ativo={aba === "modelos"} onClick={() => setAba("modelos")}>
          Modelos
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
            {prontos.length > 0 && <Fileira titulo="Modelos prontos">{prontos.map(poster)}</Fileira>}
            <Fileira titulo="Meus treinos">
              {meus.length ? (
                meus.map(poster)
              ) : (
                <button onClick={() => setBuilder({ inicial: null })} className="w-[148px] h-[195px] rounded-[22px] border-2 border-dashed border-line flex flex-col items-center justify-center gap-2 text-muted">
                  <IconPlus size={26} />
                  <span className="text-[0.8125rem] font-bold px-3 text-center">Criar do zero</span>
                </button>
              )}
            </Fileira>
            {!prontos.length && !meus.length && (
              <div className="mt-4">
                <EmptyState icon={IconDumbbell} title="Nenhum modelo ainda" description="Crie seu primeiro modelo de treino." />
              </div>
            )}
          </>
        )
      ) : (
        <>
          <input className={`${inputCls} mt-4`} placeholder="Buscar exercício" aria-label="Buscar exercício" value={busca} onChange={(e) => setBusca(e.target.value)} />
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
              {filtrados.map((e) => (
                <button key={e.id} onClick={() => setExAberto(e)} className="w-full text-left">
                  <Card className="!p-3.5 flex items-center gap-3 active:scale-[0.99] transition-transform">
                    <div className="w-10 h-10 rounded-xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                      <IconDumbbell size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[0.9375rem] truncate">{e.nome}</div>
                      <div className="text-[0.75rem] text-muted mt-0.5">
                        {e.grupoMuscular || "Sem grupo"} · {e.categoria || "Sem categoria"}
                      </div>
                    </div>
                    {e.compartilhado && <Badge>Pronto</Badge>}
                  </Card>
                </button>
              ))}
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
          </div>
          <ol className="mt-4 space-y-2">
            {(aberto.exercicios || []).map((e, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-surface2 px-3.5 py-3">
                <span className="w-7 h-7 rounded-full bg-greenDim text-greenText text-[0.75rem] font-extrabold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <span className="flex-1 min-w-0 font-bold text-[0.875rem]">{e.nome}</span>
                <span className="text-[0.8125rem] text-muted flex-shrink-0">
                  {e.series?.length || 0} × {e.series?.[0]?.reps ?? "—"}
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-5">
            <label className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5" htmlFor="aluno-treino">
              Atribuir a um aluno
            </label>
            <select id="aluno-treino" className={inputCls} value={alunoEscolhido} onChange={(e) => setAlunoEscolhido(e.target.value)}>
              <option value="">Escolha o aluno…</option>
              {alunosAtivos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <PrimaryButton onClick={atribuir} disabled={ocupado || !alunoEscolhido}>
              {ocupado ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Atribuir treino"}
            </PrimaryButton>
          </div>

          {aberto.compartilhado ? (
            <OutlineButton onClick={salvarCopia} disabled={ocupado}>
              Salvar na minha biblioteca para editar
            </OutlineButton>
          ) : (
            <div className="flex gap-2">
              <OutlineButton
                onClick={() => {
                  setBuilder({ inicial: aberto });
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

      {/* Dica do exercício */}
      {exAberto && (
        <Sheet title={exAberto.nome} onClose={() => setExAberto(null)}>
          <div className="flex flex-wrap gap-2">
            {exAberto.grupoMuscular && <Badge>{exAberto.grupoMuscular}</Badge>}
            {exAberto.categoria && (
              <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">
                {exAberto.categoria}
              </Badge>
            )}
          </div>
          <p className="text-[0.9375rem] leading-relaxed mt-4">{exAberto.explicacao || "Sem descrição cadastrada."}</p>
          {exAberto.videoUrl && (
            <a href={exAberto.videoUrl} target="_blank" rel="noopener noreferrer" className="block">
              <OutlineButton type="button" tabIndex={-1}>
                Ver vídeo de execução
              </OutlineButton>
            </a>
          )}
        </Sheet>
      )}

      {builder && (
        <TemplateBuilder
          inicial={builder.inicial}
          exercicios={exercicios}
          onClose={() => setBuilder(null)}
          onSaved={() => {
            setBuilder(null);
            refetch();
          }}
        />
      )}

      {novoEx && (
        <Sheet title="Novo exercício" onClose={() => setNovoEx(false)}>
          <div className="space-y-2.5">
            <input className={inputCls} placeholder="Nome (ex.: Supino reto)" aria-label="Nome do exercício" value={formEx.nome} onChange={setEx("nome")} maxLength={120} />
            <input className={inputCls} placeholder="Categoria (ex.: Força)" aria-label="Categoria" value={formEx.categoria} onChange={setEx("categoria")} maxLength={60} />
            <input className={inputCls} placeholder="Grupo muscular (ex.: Peito)" aria-label="Grupo muscular" value={formEx.grupoMuscular} onChange={setEx("grupoMuscular")} maxLength={60} />
            <input className={inputCls} placeholder="Link de vídeo (opcional)" aria-label="Link de vídeo" type="url" value={formEx.videoUrl} onChange={setEx("videoUrl")} />
            <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Como executar (opcional)" aria-label="Explicação" value={formEx.explicacao} onChange={setEx("explicacao")} maxLength={600} />
            <PrimaryButton onClick={criarExercicio} disabled={salvandoEx}>
              {salvandoEx ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar exercício"}
            </PrimaryButton>
            <OutlineButton onClick={() => setNovoEx(false)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}
    </div>
  );
}
