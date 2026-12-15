import React, { useState } from "react";
import { NoCampo, Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useAjustes, useAjustesAcoes } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import ListaAjustes from "../../components/periodizacao/ListaAjustes";
import { PrimaryButton, Spinner, EmptyState, ErrorState } from "../../components/ui";
import { IconChevronLeft, IconBlocks } from "../../icons";

// Ajustes da semana: o que o aluno mostrou nos treinos (feedbacks, dor, pausa) e o app sugere mudar. Um lugar só,
// com aprovação em lote, em vez de abrir aluno por aluno.
export default function Ajustes() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload, refetch } = useAjustes();
  const acoes = useAjustesAcoes();
  const [aprovando, setAprovando] = useState(false);
  const itens = data?.itens || [];
  const aumentos = itens.filter((i) => i.acao === "subir" && i.status === "pendente");
  const precisam = itens.filter((i) => i.status === "pendente");
  const outros = itens.filter((i) => i.status !== "pendente");

  const aprovarTodos = async () => {
    setAprovando(true);
    try {
      const r = await acoes.aprovarTudo({});
      toast(`${r.aprovados ?? aumentos.length} ${(r.aprovados ?? aumentos.length) === 1 ? "aumento liberado" : "aumentos liberados"}.`, "ok");
      await refetch();
    } catch (err) {
      toast(err.message || "Não foi possível aprovar agora.");
    } finally {
      setAprovando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <NoCampo><button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] text-onGreen opacity-80 mb-4 min-h-[44px]">
        <IconChevronLeft size={15} /> Voltar
      </button></NoCampo>
      <Titulo>Ajustes da semana</Titulo>
      <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">O que os alunos mostraram nos treinos e o app sugere mudar: carga, dor, volta de pausa e fim de ciclo.</div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner size={24} color="rgb(var(--c-marca))" /></div>
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !itens.length ? (
        <div className="mt-6">
          <EmptyState icon={IconBlocks} title="Tudo em dia" description="Nenhum aluno precisa de ajuste agora. Quando alguém fechar as séries, sentir dor ou voltar de uma pausa, aparece aqui." />
        </div>
      ) : (
        <>
          {aumentos.length > 0 && (
            <PrimaryButton onClick={aprovarTodos} disabled={aprovando} className="mt-5">
              {aprovando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : `Aprovar todos os aumentos (${aumentos.length})`}
            </PrimaryButton>
          )}
          {precisam.length > 0 && <div className="f-secao mt-6 mb-2.5"><h2>Precisam de você · {precisam.length}</h2></div>}
          <ListaAjustes itens={precisam} recarregar={refetch} />
          {outros.length > 0 && <div className="f-secao mt-7 mb-2.5"><h2>Já resolvidos pelo app · {outros.length}</h2></div>}
          <ListaAjustes itens={outros} recarregar={refetch} />
        </>
      )}
    </div>
  );
}
