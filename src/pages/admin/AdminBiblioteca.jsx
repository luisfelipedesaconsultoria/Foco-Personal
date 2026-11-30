import React, { useState } from "react";
import { useExercicios } from "../../hooks/useData";
import { Card, PrimaryButton, EmptyState, Spinner } from "../../components/ui";
import { apiPost } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { IconDumbbell, IconUserPlus, IconClose } from "../../icons";

export default function AdminBiblioteca() {
  const { data: exercicios, loading, refetch } = useExercicios();
  const { isDemo } = useAuth();
  const [open, setOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [sending, setSending] = useState(false);

  const handleCriar = async () => {
    if (!nome.trim()) return;
    setSending(true);
    try {
      if (!isDemo) await apiPost("/api/exercicios", { nome: nome.trim(), categoria: categoria.trim() || null });
      setOpen(false);
      setNome("");
      setCategoria("");
      refetch();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between">
        <div className="font-display text-[21px] font-bold">Biblioteca</div>
        <button onClick={() => setOpen(true)} className="w-9 h-9 rounded-full bg-green text-[#04140A] flex items-center justify-center flex-shrink-0">
          <IconUserPlus size={17} />
        </button>
      </div>
      <div className="text-[11.5px] text-muted mt-0.5">Banco de exercícios compartilhado com todos os treinadores</div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner size={22} color="#31E17A" />
        </div>
      ) : !exercicios?.length ? (
        <EmptyState icon={IconDumbbell} title="Biblioteca vazia" description="Cadastre o primeiro exercício compartilhado." />
      ) : (
        <div className="space-y-2 mt-5">
          {exercicios.map((e) => (
            <Card key={e.id} className="!p-3.5">
              <div className="font-bold text-[12.5px]">{e.nome}</div>
              <div className="text-[11px] text-muted mt-0.5">{e.categoria || "Sem categoria"}{e.grupoMuscular ? ` · ${e.grupoMuscular}` : ""}</div>
            </Card>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center">
          <div className="w-full max-w-[420px] bg-surface rounded-t-3xl p-5 pb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="font-bold text-[15px]">Novo exercício compartilhado</div>
              <button onClick={() => setOpen(false)}>
                <IconClose size={18} />
              </button>
            </div>
            <div className="space-y-2.5">
              <input className="w-full bg-[#0C0F0C] border border-line rounded-xl px-3.5 py-3 text-ink text-[13px] outline-none focus:border-green" placeholder="Nome do exercício" value={nome} onChange={(e) => setNome(e.target.value)} />
              <input className="w-full bg-[#0C0F0C] border border-line rounded-xl px-3.5 py-3 text-ink text-[13px] outline-none focus:border-green" placeholder="Categoria (opcional)" value={categoria} onChange={(e) => setCategoria(e.target.value)} />
              <PrimaryButton onClick={handleCriar} disabled={sending}>
                {sending ? <Spinner size={16} color="#04140A" /> : "Adicionar"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
