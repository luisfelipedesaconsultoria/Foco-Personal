import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { NoCampo, Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import { Card, EmptyState, ErrorState, ListaSkeleton } from "../../components/ui";
import FiltroAssunto from "../../components/FiltroAssunto";
import MaisItens from "../../components/MaisItens";
import { useDicasAluno } from "../../hooks/useData";
import { PASSO_LISTA, filtrarPorAssunto, rotuloCategoria, quandoRecebeu } from "../../lib/dicas";
import { IconBolt } from "../../icons";

const hojeIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Dicas do seu personal: as dicas que combinam com o seu nível e o seu objetivo. A que chegou no aviso aparece destacada no alto.
export default function Dicas() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data, loading, error, reload } = useDicasAluno();
  const alvo = params.get("dica");
  const alvoRef = useRef(null);
  const dicas = data?.dicas || [];
  // A dica do aviso vai para o topo da lista, destacada.
  const [assunto, setAssunto] = useState("");
  const [qtd, setQtd] = useState(PASSO_LISTA);
  const filtradas = filtrarPorAssunto(dicas, assunto);
  const ordenadas = alvo ? [...filtradas].sort((a, b) => (b.id === alvo) - (a.id === alvo)) : filtradas;
  const hoje = hojeIso();

  useEffect(() => {
    if (alvo && alvoRef.current) alvoRef.current.scrollIntoView?.({ block: "start" });
  }, [alvo, data]);

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="dicas-aluno">
      <NoCampo><BotaoVoltar onClick={() => navigate("/aluno/perfil")} sobreCampo>Conta</BotaoVoltar></NoCampo>
      <Titulo>Dicas do seu personal</Titulo>
      <div className="text-[0.8125rem] text-muted mt-0.5 leading-relaxed">Escolhidas para o seu nível e o seu objetivo. Quando chega uma nova, você recebe um aviso.</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !dicas.length ? (
        <div className="mt-4"><EmptyState icon={IconBolt} title="Ainda não há dicas" description="Quando seu personal publicar dicas para o seu momento, elas aparecem aqui." /></div>
      ) : (
        <>
        <div className="mt-4"><FiltroAssunto dicas={dicas} valor={assunto} onChange={(v) => { setAssunto(v); setQtd(PASSO_LISTA); }} rotulo="Filtrar dicas por assunto" /></div>
        <div className="space-y-3 mt-3">
          {ordenadas.slice(0, qtd).map((d) => {
            const destaque = d.id === alvo;
            return (
              <div key={d.id} ref={destaque ? alvoRef : undefined} data-testid={destaque ? "dica-destaque" : "dica"}>
              <Card className={destaque ? "border-[1.5px] border-green" : ""}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[0.75rem] font-extrabold tracking-wide uppercase text-greenText">{rotuloCategoria(d.categoria)}</span>
                  {d.enviadaEm && <span className="text-[0.75rem] text-muted">{quandoRecebeu(d.enviadaEm, hoje)}</span>}
                </div>
                <div className="font-display font-bold text-[1rem] mt-1.5 leading-tight">{d.titulo}</div>
                <div className="text-[0.875rem] mt-1.5 leading-relaxed whitespace-pre-line">{d.corpo}</div>
              </Card>
              </div>
            );
          })}
        </div>
        <MaisItens restantes={ordenadas.length - qtd} passo={PASSO_LISTA} onMais={() => setQtd((q) => q + PASSO_LISTA)} />
        </>
      )}
    </div>
  );
}
