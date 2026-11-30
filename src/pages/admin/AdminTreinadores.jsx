import React, { useState } from "react";
import { useAdminTreinadores, useInviteTreinador } from "../../hooks/useData";
import { Card, Badge, PrimaryButton, EmptyState, Spinner } from "../../components/ui";
import { IconPeople, IconUserPlus, IconClose, IconCopy, IconCheck } from "../../icons";

export default function AdminTreinadores() {
  const { data: treinadores, loading, refetch } = useAdminTreinadores();
  const inviteTreinador = useInviteTreinador();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ nome: "", email: "", marca: "", mensalidade: "" });
  const [sending, setSending] = useState(false);
  const [link, setLink] = useState("");
  const [copiado, setCopiado] = useState(false);

  const handleCriar = async () => {
    if (!form.nome.trim() || !form.email.trim()) return;
    setSending(true);
    try {
      const res = await inviteTreinador({
        nome: form.nome.trim(),
        email: form.email.trim(),
        marca: form.marca.trim() || null,
        mensalidade: form.mensalidade ? Math.round(parseFloat(form.mensalidade) * 100) : null,
      });
      setLink(res.link || "");
      refetch();
    } finally {
      setSending(false);
    }
  };

  const handleCopiar = () => {
    navigator.clipboard?.writeText(link);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  };

  const handleFechar = () => {
    setOpen(false);
    setForm({ nome: "", email: "", marca: "", mensalidade: "" });
    setLink("");
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="flex items-center justify-between">
        <div className="font-display text-[21px] font-bold">Treinadores</div>
        <button onClick={() => setOpen(true)} className="w-9 h-9 rounded-full bg-green text-[#04140A] flex items-center justify-center flex-shrink-0">
          <IconUserPlus size={17} />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner size={22} color="#31E17A" />
        </div>
      ) : !treinadores?.length ? (
        <EmptyState icon={IconPeople} title="Nenhum treinador ainda" description="Cadastre o primeiro treinador da plataforma." />
      ) : (
        <div className="space-y-2.5 mt-5">
          {treinadores.map((t) => (
            <Card key={t.id}>
              <div className="flex items-center justify-between">
                <div className="font-bold text-[13.5px]">{t.nome}</div>
                <Badge color={t.plano === "ativo" ? "#31E17A" : "#E8A23D"} bg={t.plano === "ativo" ? "rgba(49,225,122,0.14)" : "rgba(232,162,61,0.14)"}>
                  {t.plano === "ativo" ? "Ativo" : "Trial"}
                </Badge>
              </div>
              <div className="text-[11px] text-muted mt-1">{t.marca || t.email}</div>
              <div className="text-[11px] text-muted mt-2">
                {t.alunosAtivos} de {t.totalAlunos} alunos ativos
              </div>
            </Card>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-end justify-center">
          <div className="w-full max-w-[420px] bg-surface rounded-t-3xl p-5 pb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="font-bold text-[15px]">Novo treinador</div>
              <button onClick={handleFechar}>
                <IconClose size={18} />
              </button>
            </div>

            {link ? (
              <div>
                <div className="text-[12px] text-muted mb-2">Link mágico gerado — envie pro treinador:</div>
                <div className="bg-[#0C0F0C] border border-line rounded-xl p-3 text-[11px] break-all mb-3">{link}</div>
                <PrimaryButton onClick={handleCopiar}>
                  {copiado ? <IconCheck size={16} color="#04140A" /> : <IconCopy size={16} color="#04140A" />} {copiado ? "Copiado" : "Copiar link"}
                </PrimaryButton>
              </div>
            ) : (
              <div className="space-y-2.5">
                <input className="w-full bg-[#0C0F0C] border border-line rounded-xl px-3.5 py-3 text-ink text-[13px] outline-none focus:border-green" placeholder="Nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
                <input className="w-full bg-[#0C0F0C] border border-line rounded-xl px-3.5 py-3 text-ink text-[13px] outline-none focus:border-green" placeholder="E-mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <input className="w-full bg-[#0C0F0C] border border-line rounded-xl px-3.5 py-3 text-ink text-[13px] outline-none focus:border-green" placeholder="Marca (opcional)" value={form.marca} onChange={(e) => setForm({ ...form, marca: e.target.value })} />
                <input className="w-full bg-[#0C0F0C] border border-line rounded-xl px-3.5 py-3 text-ink text-[13px] outline-none focus:border-green" placeholder="Mensalidade R$ (opcional)" type="number" value={form.mensalidade} onChange={(e) => setForm({ ...form, mensalidade: e.target.value })} />
                <PrimaryButton onClick={handleCriar} disabled={sending}>
                  {sending ? <Spinner size={16} color="#04140A" /> : "Cadastrar e gerar link"}
                </PrimaryButton>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
