import React, { useState } from "react";
import { useTreinosTemplates, useExercicios, useDuplicarTemplate } from "../../hooks/useData";
import { Card, Badge, Spinner, EmptyState, SectionLabel } from "../../components/ui";
import { IconDumbbell, IconCopy } from "../../icons";

export default function Treinos() {
  const [aba, setAba] = useState("templates");
  const { data: templates, loading: loadingTemplates, refetch } = useTreinosTemplates();
  const { data: exercicios, loading: loadingExercicios } = useExercicios();
  const duplicar = useDuplicarTemplate();

  const handleDuplicar = async (id) => {
    await duplicar(id);
    refetch();
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[21px] font-bold">Treinos</div>
      <div className="text-[11.5px] text-muted mt-0.5">Templates e banco de exercícios</div>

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
        ) : !templates?.length ? (
          <EmptyState icon={IconDumbbell} title="Nenhum template ainda" description="Templates compartilhados pelo admin também aparecem aqui." />
        ) : (
          <div className="space-y-2.5 mt-4">
            {templates.map((t) => (
              <Card key={t.id} className="!p-3.5">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-[13px]">{t.nome}</div>
                  {t.compartilhado && <Badge color="#5FA8FF" bg="rgba(95,168,255,0.14)">Compartilhado</Badge>}
                </div>
                <div className="text-[11px] text-muted mt-1 capitalize">
                  {t.modalidade || "geral"} · {t.nivel || "todos os níveis"} · {t.usos || 0} usos
                </div>
                <button onClick={() => handleDuplicar(t.id)} className="flex items-center gap-1.5 mt-2.5 text-[11.5px] font-bold text-green">
                  <IconCopy size={14} /> Duplicar
                </button>
              </Card>
            ))}
          </div>
        )
      ) : loadingExercicios ? (
        <div className="flex justify-center py-10">
          <Spinner size={22} color="#31E17A" />
        </div>
      ) : !exercicios?.length ? (
        <EmptyState icon={IconDumbbell} title="Nenhum exercício ainda" description="Exercícios compartilhados pelo admin também aparecem aqui." />
      ) : (
        <div className="space-y-2 mt-4">
          {exercicios.map((e) => (
            <Card key={e.id} className="!p-3.5">
              <div className="font-bold text-[12.5px]">{e.nome}</div>
              <div className="text-[11px] text-muted mt-0.5">{e.categoria || "Sem categoria"}{e.grupoMuscular ? ` · ${e.grupoMuscular}` : ""}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
