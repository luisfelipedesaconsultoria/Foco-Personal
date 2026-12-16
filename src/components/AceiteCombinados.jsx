import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useAceiteCombinados } from "../hooks/useData";
import { useToast } from "./Toast";
import { PrimaryButton, Spinner, Recolhe } from "./ui";
import { IconCheck, IconChevronRight } from "../icons";

// Só entra em cena se o personal ligou a confirmação para este aluno (o servidor manda `aceiteCombinados.exigido`).
// Na demonstração aparece sempre, para dar para ver o fluxo.
function usaAceite(aluno, isDemo) {
  return isDemo || aluno?.aceiteCombinados?.exigido === true;
}

function dataCurta(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR");
}

// Faixa discreta no início do app: só aparece enquanto há algo a confirmar. Não bloqueia nada.
export function FaixaAceite({ aluno }) {
  const { isDemo } = useAuth();
  if (!usaAceite(aluno, isDemo)) return null;
  return <FaixaInterna />;
}

function FaixaInterna() {
  const { data } = useAceiteCombinados();
  if (!data?.exigido || !data.pendente) return null;
  return (
    <Link
      to="/aluno/perfil"
      data-testid="faixa-aceite"
      className="flex items-center justify-between gap-3 rounded-[14px] border border-line/40 bg-surface px-4 py-3.5 shadow-card"
    >
      <div className="min-w-0">
        <div className="font-bold text-[0.78125rem]">{data.desatualizado ? "Os combinados mudaram" : "Confirme os combinados"}</div>
        <div className="text-[0.75rem] text-muted leading-snug">Leia o que combinou com seu personal e toque em “Li e concordo”.</div>
      </div>
      <IconChevronRight size={16} color="rgb(var(--c-muted))" />
    </Link>
  );
}

// Lista de combinados na tela Conta, com o botão de aceite quando o personal pediu.
export default function CombinadosDoAluno({ aluno }) {
  const { isDemo } = useAuth();
  const lista = aluno?.combinados || [];
  if (!lista.length) return null;
  return usaAceite(aluno, isDemo) ? <ComAceite lista={lista} /> : <Lista lista={lista} />;
}

// Os combinados ficam fechados numa linha só (a tela Conta é curta); abrem sozinhos quando falta o aluno confirmar.
function Lista({ lista, children, resumo, pendente, aberto, onToggle }) {
  return (
    <Recolhe id="combinados" titulo="Combinados com seu personal" resumo={resumo || `${lista.length} ${lista.length === 1 ? "combinado" : "combinados"}`} contagem={pendente ? 1 : 0} aberto={aberto} onToggle={onToggle} data-testid="conta-combinados" className="!mt-3">
      <div className="space-y-3" aria-label="Combinados com seu personal">
        {lista.map((c) => (
          <div key={c.id}>
            <div className="font-bold text-[0.78125rem]">{c.titulo}</div>
            <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">{c.texto}</div>
          </div>
        ))}
        {children}
      </div>
    </Recolhe>
  );
}

function ComAceite({ lista }) {
  const toast = useToast();
  const { data, aceitar } = useAceiteCombinados();
  const [enviando, setEnviando] = useState(false);
  const [manual, setManual] = useState(null); // o aluno abriu ou fechou à mão; sem isso, abre só quando há o que confirmar
  const pendente = !!data?.exigido && !(data.aceito && !data.pendente);
  const aberto = manual ?? pendente;

  const confirmar = async () => {
    setEnviando(true);
    try {
      await aceitar(data.hash);
      setManual(true);
      toast("Combinados confirmados.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível confirmar agora. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  // A lista mostrada vem do mesmo pedido do aceite quando disponível (garante que o aluno confirma o que está lendo).
  const itens = data?.itens?.length ? data.itens : lista;

  return (
    <Lista lista={itens} pendente={pendente} aberto={aberto} onToggle={() => setManual(!aberto)} resumo={!data?.exigido ? undefined : pendente ? "Falta você confirmar os combinados" : `Confirmado${data.em ? ` em ${dataCurta(data.em)}` : ""}`}>
      {data?.exigido && (
        <div className="pt-3 border-t border-line" data-testid="bloco-aceite">
          {data.aceito && !data.pendente ? (
            <div className="flex items-center gap-2 text-[0.75rem] text-greenText font-bold">
              <IconCheck size={14} /> Confirmado{data.em ? ` em ${dataCurta(data.em)}` : ""}
            </div>
          ) : (
            <>
              {data.desatualizado && <div className="text-[0.75rem] text-muted mb-2">Seu personal atualizou os combinados desde a sua última confirmação.</div>}
              <PrimaryButton onClick={confirmar} disabled={enviando}>
                {enviando ? <Spinner size={15} /> : null} Li e concordo
              </PrimaryButton>
            </>
          )}
        </div>
      )}
    </Lista>
  );
}
