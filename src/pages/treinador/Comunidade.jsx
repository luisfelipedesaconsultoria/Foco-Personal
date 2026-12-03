import React from "react";
import { useNavigate } from "react-router-dom";
import { useAlunos } from "../../hooks/useData";
import { Card, Avatar, PrimaryButton, Spinner, EmptyState, ErrorState, ListaSkeleton } from "../../components/ui";
import { IconUserPlus, IconPeople } from "../../icons";

export default function Comunidade() {
  const navigate = useNavigate();
  const { data: alunos, loading, error, reload } = useAlunos();

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold mb-4">Comunidade</div>
      <PrimaryButton onClick={() => navigate("/treinador/comunidade/novo")} className="mt-0 mb-4">
        <IconUserPlus size={16} color="rgb(var(--c-on-marca))" /> Cadastrar aluno
      </PrimaryButton>

      {loading ? (
        <ListaSkeleton />
      ) : error && !alunos ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !alunos?.length ? (
        <EmptyState icon={IconPeople} title="Nenhum aluno cadastrado" description="Cadastre seu primeiro aluno pra gerar o link de acesso dele." />
      ) : (
        <div className="space-y-2.5">
          {alunos.map((a) => (
            <Card
              key={a.id}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/treinador/alunos/${a.id}`)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate(`/treinador/alunos/${a.id}`)}
              className="w-full flex items-center gap-3 text-left cursor-pointer"
            >
              <Avatar initials={a.nome.slice(0, 2).toUpperCase()} src={a.fotoUrl} />
              <div className="flex-1">
                <div className="font-bold text-[0.8125rem]">{a.nome}</div>
                <div className="text-[0.75rem] text-muted capitalize mt-0.5">
                  {a.tipo} · {a.status === "convite_enviado" ? "Convite enviado" : a.status === "ativo" ? "Ativo" : "Inativo"}
                </div>
              </div>
              {a.pushAtivo && <span className="text-[0.75rem] font-bold text-greenText bg-greenDim px-2 py-1 rounded-full">PUSH</span>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
