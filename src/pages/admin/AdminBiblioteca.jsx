import React, { useState } from "react";
import { useExercicios } from "../../hooks/useData";
import { Card, PrimaryButton, EmptyState, ErrorState, Sheet, Spinner, inputCls, ListaSkeleton } from "../../components/ui";
import { apiPost } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { IconDumbbell, IconPlus } from "../../icons";

export default function AdminBiblioteca() {
  const { data: exercicios, loading, error, refetch, reload } = useExercicios();
  const { isDemo } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [sending, setSending] = useState(false);

  const handleCriar = async () => {
    if (!nome.trim()) {
      toast("Digite o nome do exercício.");
      return;
    }
    setSending(true);
    try {
      if (!isDemo) await apiPost("/api/exercicios", { nome: nome.trim(), categoria: categoria.trim() || null });
      setOpen(false);
      setNome("");
      setCategoria("");
      toast("Exercício adicionado.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível adicionar o exercício.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between">
        <div className="font-display text-[1.3125rem] font-bold">Biblioteca</div>
        <button
          onClick={() => setOpen(true)}
          aria-label="Novo exercício"
          className="w-9 h-9 rounded-full bg-green text-onGreen flex items-center justify-center flex-shrink-0 mr-8"
        >
          <IconPlus size={17} />
        </button>
      </div>
      <div className="text-[0.75rem] text-muted mt-0.5">Banco de exercícios compartilhado com todos os treinadores</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !exercicios ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !exercicios?.length ? (
        <EmptyState icon={IconDumbbell} title="Biblioteca vazia" description="Cadastre o primeiro exercício compartilhado." />
      ) : (
        <div className="space-y-2 mt-5">
          {exercicios.map((e) => (
            <Card key={e.id} className="!p-3.5">
              <div className="font-bold text-[0.78125rem]">{e.nome}</div>
              <div className="text-[0.75rem] text-muted mt-0.5">{e.categoria || "Sem categoria"}{e.grupoMuscular ? ` · ${e.grupoMuscular}` : ""}</div>
            </Card>
          ))}
        </div>
      )}

      {open && (
        <Sheet title="Novo exercício compartilhado" onClose={() => setOpen(false)}>
          <div className="space-y-2.5">
            <input className={inputCls} placeholder="Nome do exercício" aria-label="Nome do exercício" value={nome} onChange={(e) => setNome(e.target.value)} />
            <input className={inputCls} placeholder="Categoria (opcional)" aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)} />
            <PrimaryButton onClick={handleCriar} disabled={sending}>
              {sending ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Adicionar"}
            </PrimaryButton>
          </div>
        </Sheet>
      )}
    </div>
  );
}
