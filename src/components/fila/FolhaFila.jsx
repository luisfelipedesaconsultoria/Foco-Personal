import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAssistente } from "../../hooks/useData";
import { Sheet, Recolhe } from "../ui";
import PendenciasConfig from "../PendenciasConfig";
import TreinosParaRevisar from "../TreinosParaRevisar";
import { filtrarPorModalidade } from "../../lib/fila";
import { textoRetorno } from "../../lib/atencao";
import { ROTULOS } from "../../lib/tipoAluno";
import { plural } from "../../lib/format";
import { IconChevronRight } from "../../icons";

const FILTROS = [["todos", "Todos"], ["presencial", "Presencial"], ["consultoria", "Consultoria"], ["avulso", "Avulso"]];

function Linha({ titulo, detalhe, tom, lado, onClick, ...rest }) {
  return (
    <button type="button" onClick={onClick} className="f-linha toque min-h-[52px]" {...rest}>
      <span className="g">
        <b>{titulo}</b>
        {detalhe && <span className={`s ${tom ? `fila-tom-${tom} font-bold` : ""}`}>{detalhe}</span>}
      </span>
      {lado && <span className="text-legenda text-texto-2">{lado}</span>}
      <IconChevronRight size={16} className="flex-shrink-0 text-texto-2" />
    </button>
  );
}

// "Ver fila": a fila inteira, filtrada pelo tipo de aluno, e o que não é decisão da vez mas continua à mão.
export default function FolhaFila({ itens, atencao, ajustes, treinador, passos, onEscolher, onClose }) {
  const navigate = useNavigate();
  const preparado = useAssistente();
  const [filtro, setFiltro] = useState("todos");
  const lista = filtrarPorModalidade(itens, filtro);
  const { chamados = [], retornos = [] } = atencao;
  const resolvidos = ajustes.filter((i) => i.status === "automatico" || i.status === "aprovado").length;
  const faltamPassos = passos?.filter((p) => !p.feito) || [];

  return (
    <Sheet title="Fila de decisões" onClose={onClose}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por tipo de aluno">
        {FILTROS.map(([valor, rotulo]) => (
          <button key={valor} type="button" aria-pressed={filtro === valor} onClick={() => setFiltro(valor)} className={`chanfro c9 min-h-[44px] px-3 text-apoio font-bold toque ${filtro === valor ? "bg-texto text-fundo" : "bg-superficie-2"}`}>
            {rotulo} {filtrarPorModalidade(itens, valor).length}
          </button>
        ))}
      </div>

      <div className="f-linhas mt-2" data-testid="fila-lista">
        {lista.map((d) => (
          <Linha key={d.id} titulo={d.nome} detalhe={d.motivo} tom={d.tom} lado={d.modalidade ? ROTULOS[d.modalidade] : null} onClick={() => onEscolher(d.id)} data-testid="fila-item" />
        ))}
        {lista.length === 0 && <p className="py-4 text-apoio text-texto-2">Nada esperando por você neste filtro.</p>}
      </div>

      {chamados.length > 0 && (
        <Recolhe titulo={`Já chamados · ${chamados.length}`} resumo="Esperando a resposta. Voltam para a frente se o aluno não responder" data-testid="fila-chamados">
          {chamados.map((a) => (
            <Linha key={a.alunoId} titulo={a.nome} detalhe={`${a.chamadoDias === 0 ? "Chamado hoje" : `Chamado há ${plural(a.chamadoDias, "dia", "dias")}`} · ${a.motivos.map((m) => m.texto).join(" · ")}`} onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} />
          ))}
        </Recolhe>
      )}

      {retornos.length > 0 && (
        <Recolhe titulo={`Voltaram depois do seu contato · ${retornos.length}`} data-testid="fila-retornos">
          {retornos.map((r) => (
            <Linha key={r.alunoId} titulo={r.nome} detalhe={textoRetorno(r)} onClick={() => navigate(`/treinador/alunos/${r.alunoId}`)} />
          ))}
        </Recolhe>
      )}

      <div className="f-linhas mt-3">
        {atencao.novidades > 0 && (
          <Linha titulo={plural(atencao.novidades, "novidade dos alunos", "novidades dos alunos")} detalhe="Check-ins, avaliações, mensagens e pagamentos informados" onClick={() => navigate("/treinador/mensagens")} data-testid="fila-novidades" />
        )}
        {preparado.itens.length > 0 && (
          <Linha titulo={`O sistema já preparou ${plural(preparado.itens.length, "ação", "ações")}`} detalhe="Mensagens, encaixes e ciclos prontos: um toque em cada" onClick={() => navigate("/treinador/preparado")} data-testid="fila-preparado" />
        )}
        {ajustes.length > 0 && (
          <Linha titulo="Ajustes dos treinos" detalhe={resolvidos > 0 ? `O app resolveu sozinho: ${plural(resolvidos, "ajuste de carga", "ajustes de carga")}` : "Ver todos os ajustes"} onClick={() => navigate("/treinador/ajustes")} data-testid="fila-ajustes" />
        )}
        {faltamPassos.length > 0 && (
          <Linha titulo={`Comece por aqui · ${passos.length - faltamPassos.length} de ${passos.length}`} detalhe={faltamPassos[0].titulo} onClick={() => navigate(faltamPassos[0].ir)} />
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3">
        <TreinosParaRevisar />
        <PendenciasConfig atencao={atencao} treinador={treinador} />
        <PendenciasConfig atencao={atencao} treinador={treinador} parte="sugestoes" />
      </div>
    </Sheet>
  );
}
