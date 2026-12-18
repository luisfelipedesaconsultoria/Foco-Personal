import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Titulo, NoCampo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import CartaoSugestao from "../../components/CartaoSugestao";
import { EmptyState, Spinner } from "../../components/ui";
import { useAssistente } from "../../hooks/useData";
import { IconCheck } from "../../icons";

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const ORDEM = ["abandono", "renovar", "marco", "acolhimento", "agenda", "dicas"];
const ROTULO = { abandono: "Retomada", renovar: "Ciclo", marco: "Meta", acolhimento: "Novos", agenda: "Agenda", dicas: "Dicas" };

// O que o sistema já preparou: tudo que ele montou a partir do que o aluno contou e fez, em um lugar só, cada item em um toque.
// O personal escolhe em Regras e combinados o que aparece aqui, o que o app faz sozinho (só mensagens) e o que fica desligado.
export default function Preparado() {
  const navigate = useNavigate();
  const { itens, feitos7d, loading, agir } = useAssistente();
  const [recorte, setRecorte] = useState("todos");
  const [verTodos, setVerTodos] = useState(false);
  const tipos = ORDEM.filter((t) => itens.some((i) => i.tipo === t));
  const lista = itens.filter((i) => recorte === "todos" || i.tipo === recorte);
  const mostrados = verTodos ? lista : lista.slice(0, 3);

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <BotaoVoltar onClick={() => navigate("/treinador/atencao")}>Atenção</BotaoVoltar>
      <Titulo>O que o sistema já preparou</Titulo>
      <NoCampo>
        <p className="frase !text-[1.25rem] order-2 mt-1 mb-1">{itens.length > 0 ? `${plural(itens.length, "ação pronta", "ações prontas")} para você.` : "Nada esperando por você."}</p>
      </NoCampo>

      {loading ? (
        <div className="flex justify-center py-12" aria-busy="true" aria-label="Carregando"><Spinner size={24} color="rgb(var(--c-marca))" /></div>
      ) : itens.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={IconCheck} title="Tudo em dia" description="Quando um aluno novo chegar, estiver abaixo do ritmo, chegar a um marco da meta ou terminar o ciclo, a ação aparece aqui já pronta." />
        </div>
      ) : (
        <>
          <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">O texto e os horários já vêm prontos do que o aluno contou e fez. Nada sai sem o seu toque, a não ser o que você deixou em “Sozinho”.</div>
          {tipos.length > 1 && (
            <div className="f-abas-folha mt-3 mb-1" role="tablist" aria-label="Filtrar ações">
              {[["todos", "Todas", itens.length], ...tipos.map((t) => [t, ROTULO[t], itens.filter((i) => i.tipo === t).length])].map(([v, r, n]) => (
                <button key={v} role="tab" aria-selected={recorte === v} onClick={() => { setRecorte(v); setVerTodos(false); }}>{r}<sup>{n}</sup></button>
              ))}
            </div>
          )}
          <div role="list" aria-label="Ações preparadas" data-testid="lista-preparado">
            {mostrados.map((i) => (
              <CartaoSugestao key={`${i.alunoId}-${i.tipo}-${i.chave}`} item={i} agir={agir} etiqueta="mensagem" abrir={navigate} />
            ))}
          </div>
          {lista.length > 3 && (
            <button type="button" onClick={() => setVerTodos((v) => !v)} aria-expanded={verTodos} className="mt-2 w-full min-h-[48px] rounded-[14px] bg-surface text-[0.8125rem] font-extrabold toque">
              {verTodos ? "Mostrar só as 3 primeiras" : `Ver as outras ${lista.length - 3}`}
            </button>
          )}
        </>
      )}

      {!loading && (
        <div className="mt-6 border-t border-line pt-4 flex items-center justify-between gap-3">
          <div className="text-[0.75rem] text-muted">{feitos7d > 0 ? `${plural(feitos7d, "ação feita", "ações feitas")} nos últimos 7 dias` : "Nenhuma ação feita nos últimos 7 dias"}</div>
          <button onClick={() => navigate("/treinador/combinados")} className="min-h-[44px] px-2 text-[0.8125rem] font-bold text-greenText underline">Escolher o que o assistente faz</button>
        </div>
      )}
    </div>
  );
}
