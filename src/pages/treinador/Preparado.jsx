import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Titulo, NoCampo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import CartaoSugestao from "../../components/CartaoSugestao";
import { Abas, EmptyState, Spinner, TextoDestacado, BotaoPequeno } from "../../components/ui";
import { useAssistente } from "../../hooks/useData";
import { IconCheck } from "../../icons";
import { plural } from "../../lib/format";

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
        <p className="frase !text-numero-medio order-2 mt-1 mb-1">{itens.length > 0 ? `${plural(itens.length, "ação pronta", "ações prontas")} para você.` : "Nada esperando por você."}</p>
      </NoCampo>

      {loading ? (
        <div className="flex justify-center py-12" aria-busy="true" aria-label="Carregando"><Spinner size={24} color="rgb(var(--cor-marca))" /></div>
      ) : itens.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={IconCheck} title="Tudo em dia" description="Quando um aluno novo chegar, estiver abaixo do ritmo, chegar a um marco da meta ou terminar o ciclo, a ação aparece aqui já pronta." />
        </div>
      ) : (
        <>
          <TextoDestacado compacto className="mt-3" texto={"O texto e os horários já vêm prontos do que o aluno contou e fez. Nada sai sem o seu toque, a não ser o que você deixou em “Sozinho”."} />
          {tipos.length > 1 && (
            <Abas abas={[["todos", "Todas", itens.length], ...tipos.map((t) => [t, ROTULO[t], itens.filter((i) => i.tipo === t).length])]} valor={recorte} onChange={(v) => { setRecorte(v); setVerTodos(false); }} rotulo="Filtrar ações" className="mt-3 mb-1" />
          )}
          <div role="list" aria-label="Ações preparadas" data-testid="lista-preparado">
            {mostrados.map((i) => (
              <CartaoSugestao key={`${i.alunoId}-${i.tipo}-${i.chave}`} item={i} agir={agir} etiqueta="mensagem" abrir={navigate} />
            ))}
          </div>
          {lista.length > 3 && (
            <button type="button" onClick={() => setVerTodos((v) => !v)} aria-expanded={verTodos} className="mt-2 w-full min-h-[48px] rounded-cartao bg-superficie text-apoio font-extrabold toque">
              {verTodos ? "Mostrar só as 3 primeiras" : `Ver as outras ${lista.length - 3}`}
            </button>
          )}
        </>
      )}

      {!loading && (
        <div className="mt-6 border-t border-linha pt-4 flex items-center justify-between gap-3">
          <div className="text-legenda text-texto-2">{feitos7d > 0 ? `${plural(feitos7d, "ação feita", "ações feitas")} nos últimos 7 dias` : "Nenhuma ação feita nos últimos 7 dias"}</div>
          <BotaoPequeno onClick={() => navigate("/treinador/combinados")}>Escolher o que o assistente faz</BotaoPequeno>
        </div>
      )}
    </div>
  );
}
