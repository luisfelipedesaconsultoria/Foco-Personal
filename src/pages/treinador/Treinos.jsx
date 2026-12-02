import React, { useState } from "react";
import { useTreinosTemplates, useExercicios, useDuplicarTemplate, useApiPost } from "../../hooks/useData";
import { Card, Badge, Spinner, EmptyState, ErrorState, Sheet, PrimaryButton, OutlineButton, inputCls } from "../../components/ui";
import TemplateBuilder from "../../components/TemplateBuilder";
import { useToast } from "../../components/Toast";
import { IconDumbbell, IconCopy, IconPlus } from "../../icons";

const EXERCICIO_VAZIO = { nome: "", categoria: "", grupoMuscular: "", videoUrl: "", explicacao: "" };

export default function Treinos() {
  const [aba, setAba] = useState("templates");
  const { data: templates, loading: loadingTemplates, error: errorTemplates, refetch, reload: reloadTemplates } = useTreinosTemplates();
  const { data: exercicios, loading: loadingExercicios, error: errorExercicios, refetch: refetchExercicios, reload: reloadExercicios } = useExercicios();
  const duplicar = useDuplicarTemplate();
  const post = useApiPost();
  const toast = useToast();

  // builder: null (fechado) | { inicial: template | null }
  const [builder, setBuilder] = useState(null);
  const [novoExercicio, setNovoExercicio] = useState(false);
  const [formEx, setFormEx] = useState(EXERCICIO_VAZIO);
  const [salvandoEx, setSalvandoEx] = useState(false);
  const [confirmarExcluir, setConfirmarExcluir] = useState(null);

  const handleDuplicar = async (id) => {
    try {
      await duplicar(id);
      toast("Template duplicado.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível duplicar o template.");
    }
  };

  const handleExcluir = async (id) => {
    try {
      await post(`/api/treinos-templates?acao=excluir&id=${id}`, {});
      toast("Template excluído.", "ok");
      setConfirmarExcluir(null);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível excluir o template.");
    }
  };

  const handleCriarExercicio = async () => {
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
      setNovoExercicio(false);
      setFormEx(EXERCICIO_VAZIO);
      refetchExercicios();
    } catch (err) {
      toast(err.message || "Não foi possível criar o exercício.");
    } finally {
      setSalvandoEx(false);
    }
  };

  const setEx = (campo) => (e) => setFormEx((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-display text-[21px] font-bold">Treinos</div>
          <div className="text-[11.5px] text-muted mt-0.5">Templates e banco de exercícios</div>
        </div>
        <button
          onClick={() => (aba === "templates" ? setBuilder({ inicial: null }) : setNovoExercicio(true))}
          aria-label={aba === "templates" ? "Novo template" : "Novo exercício"}
          className="w-9 h-9 rounded-full bg-green text-[#04140A] flex items-center justify-center flex-shrink-0 mr-8"
        >
          <IconPlus size={17} />
        </button>
      </div>

      <div className="flex gap-2 mt-5 mb-1">
        {[
          { id: "templates", label: "Templates" },
          { id: "exercicios", label: "Exercícios" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setAba(t.id)}
            className={`flex-1 py-2.5 rounded-xl text-[12px] font-bold border ${aba === t.id ? "bg-green text-[#04140A] border-green" : "border-line text-muted"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {aba === "templates" ? (
        loadingTemplates ? (
          <div className="flex justify-center py-10">
            <Spinner size={22} color="#31E17A" />
          </div>
        ) : errorTemplates && !templates ? (
          <ErrorState message={errorTemplates} onRetry={reloadTemplates} />
        ) : !templates?.length ? (
          <div className="mt-4">
            <EmptyState icon={IconDumbbell} title="Nenhum template ainda" description="Monte seu primeiro treino. Templates compartilhados pelo admin também aparecem aqui." />
            <PrimaryButton onClick={() => setBuilder({ inicial: null })}>
              <IconPlus size={16} color="#04140A" /> Criar template
            </PrimaryButton>
          </div>
        ) : (
          <div className="space-y-2.5 mt-4">
            {templates.map((t) => (
              <Card key={t.id} className="!p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-[13px]">{t.nome}</div>
                  {t.compartilhado && <Badge color="#5FA8FF" bg="rgba(95,168,255,0.14)">Compartilhado</Badge>}
                </div>
                <div className="text-[11px] text-muted mt-1 capitalize">
                  {t.modalidade || "geral"} · {t.nivel || "todos os níveis"} · {t.exercicios?.length || 0} exercícios · {t.usos || 0} usos
                </div>
                <div className="flex items-center gap-4 mt-2.5">
                  {t.editavel && (
                    <button onClick={() => setBuilder({ inicial: t })} className="text-[11.5px] font-bold text-green">
                      Editar
                    </button>
                  )}
                  <button onClick={() => handleDuplicar(t.id)} className="flex items-center gap-1.5 text-[11.5px] font-bold text-green">
                    <IconCopy size={14} /> Duplicar
                  </button>
                  {t.editavel &&
                    (confirmarExcluir === t.id ? (
                      <span className="flex items-center gap-3 ml-auto">
                        <button onClick={() => handleExcluir(t.id)} className="text-[11.5px] font-bold text-coral">
                          Confirmar exclusão
                        </button>
                        <button onClick={() => setConfirmarExcluir(null)} className="text-[11.5px] text-muted">
                          Não
                        </button>
                      </span>
                    ) : (
                      <button onClick={() => setConfirmarExcluir(t.id)} className="text-[11.5px] font-bold text-coral ml-auto">
                        Excluir
                      </button>
                    ))}
                </div>
              </Card>
            ))}
          </div>
        )
      ) : loadingExercicios ? (
        <div className="flex justify-center py-10">
          <Spinner size={22} color="#31E17A" />
        </div>
      ) : errorExercicios && !exercicios ? (
        <ErrorState message={errorExercicios} onRetry={reloadExercicios} />
      ) : !exercicios?.length ? (
        <div className="mt-4">
          <EmptyState icon={IconDumbbell} title="Nenhum exercício ainda" description="Cadastre seus exercícios. Os compartilhados pelo admin também aparecem aqui." />
          <PrimaryButton onClick={() => setNovoExercicio(true)}>
            <IconPlus size={16} color="#04140A" /> Novo exercício
          </PrimaryButton>
        </div>
      ) : (
        <div className="space-y-2 mt-4">
          {exercicios.map((e) => (
            <Card key={e.id} className="!p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-[12.5px]">{e.nome}</div>
                {e.compartilhado && <Badge color="#5FA8FF" bg="rgba(95,168,255,0.14)">Compartilhado</Badge>}
              </div>
              <div className="text-[11px] text-muted mt-0.5">{e.categoria || "Sem categoria"}{e.grupoMuscular ? ` · ${e.grupoMuscular}` : ""}</div>
            </Card>
          ))}
        </div>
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

      {novoExercicio && (
        <Sheet title="Novo exercício" onClose={() => setNovoExercicio(false)}>
          <div className="space-y-2.5">
            <input className={inputCls} placeholder="Nome (ex.: Supino reto)" aria-label="Nome do exercício" value={formEx.nome} onChange={setEx("nome")} maxLength={120} />
            <input className={inputCls} placeholder="Categoria (ex.: Força)" aria-label="Categoria" value={formEx.categoria} onChange={setEx("categoria")} maxLength={60} />
            <input className={inputCls} placeholder="Grupo muscular (ex.: Peito)" aria-label="Grupo muscular" value={formEx.grupoMuscular} onChange={setEx("grupoMuscular")} maxLength={60} />
            <input className={inputCls} placeholder="Link de vídeo (opcional)" aria-label="Link de vídeo" type="url" value={formEx.videoUrl} onChange={setEx("videoUrl")} />
            <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Como executar (opcional)" aria-label="Explicação" value={formEx.explicacao} onChange={setEx("explicacao")} maxLength={600} />
            <PrimaryButton onClick={handleCriarExercicio} disabled={salvandoEx}>
              {salvandoEx ? <Spinner size={16} color="#04140A" /> : "Salvar exercício"}
            </PrimaryButton>
            <OutlineButton onClick={() => setNovoExercicio(false)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}
    </div>
  );
}
