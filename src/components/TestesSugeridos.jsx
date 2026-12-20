import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Recolhe, OutlineButton, PrimaryButton } from "./ui";
import { useToast } from "./Toast";
import { useTestesSugeridos } from "../hooks/useData";
import { nomeLimpo } from "../lib/metodos";
import { IconTarget } from "../icons";

const PRIORIDADE = { essencial: "Essencial", recomendado: "Recomendado", opcional: "Opcional" };
const COR = { essencial: "rgb(var(--c-marca))", recomendado: "rgb(var(--c-atencao-texto))", opcional: "rgb(var(--c-muted))" };
const PUBLICO = { jovens: "Crianças e jovens", idosos: "Idosos", taf: "Concurso (TAF)", performance: "Atleta", geral: "" };

// Os testes que o sistema indica para este aluno, pelo que ele contou na anamnese e pela ficha. Presencial: um toque marca os indicados
// na tela de testes do atendimento. Online: um toque pede ao aluno os que ele faz sozinho em segurança (ou envia o pedido que
// esperava o seu OK). A regra de quais testes é do servidor; você liga e desliga em Combinados.
export default function TestesSugeridos({ alunoId }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, pedir, enviar, dispensar } = useTestesSugeridos(alunoId);
  const [ocupado, setOcupado] = useState(false);
  if (loading || !data || !data.ativo) return null;

  const { sugestao, pedido, tipo } = data;
  const online = tipo === "consultoria";
  const indicados = sugestao.sugestoes.filter((s) => s.prioridade !== "opcional" && !s.bloqueado);
  const feitos = pedido ? pedido.testes.filter((t) => t.estado !== "pendente").length : 0;
  const rotulo = PUBLICO[sugestao.publico];
  const resumo = !sugestao.sugestoes.length ? "Nada a indicar agora" : `${sugestao.sugestoes.length} indicados${rotulo ? ` · ${rotulo}` : ""}${pedido ? (pedido.status === "pendente" ? ` · pedido enviado (${feitos}/${pedido.testes.length})` : " · pedido esperando o seu OK") : ""}`;

  const agir = async (fn, ok) => {
    setOcupado(true);
    try {
      await fn();
      toast(ok, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível agora.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Recolhe icon={IconTarget} titulo="Testes indicados" resumo={resumo} contagem={pedido && pedido.status === "aguardando_aprovacao" ? 1 : 0} data-testid="testes-sugeridos" semPadding>
      <div className="px-3.5 pb-3.5 pt-2">
        {sugestao.avisos.length > 0 && (
          <div className="rounded-[12px] px-3 py-2.5 mb-2 text-[0.8125rem] leading-relaxed space-y-1" style={{ background: "rgba(232,162,61,0.16)" }} role="status">
            {sugestao.avisos.map((a, i) => <div key={i}>{a}</div>)}
          </div>
        )}
        {!sugestao.respondido && <div className="text-[0.8125rem] text-muted mb-2 leading-relaxed">O aluno ainda não respondeu a anamnese: a indicação usa só a ficha dele. Peça o diagnóstico para afinar.</div>}
        <ul className="divide-y divide-line">
          {sugestao.sugestoes.map((s) => (
            <li key={s.nome} className="py-2.5 flex items-start gap-3" data-testid={`indicado-${s.nome}`}>
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: COR[s.prioridade] }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[0.875rem] leading-snug">{nomeLimpo(s.nome)}{s.reteste ? " · reteste" : ""}</div>
                <div className="text-[0.75rem] text-muted leading-relaxed">{s.motivo}</div>
                {s.adaptado && <div className="text-[0.75rem] text-muted">Versão adaptada de {nomeLimpo(s.adaptado)}</div>}
                {s.bloqueado && <div className="text-[0.75rem] font-bold" style={{ color: "rgb(var(--c-coral))" }}>{s.bloqueado}</div>}
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-muted">{PRIORIDADE[s.prioridade]}</div>
                <div className="text-[0.75rem] text-muted">{online && s.modo === "auto" ? "Em casa" : `${s.minutos} min`}</div>
              </div>
            </li>
          ))}
        </ul>

        {!online && indicados.length > 0 && (
          <PrimaryButton onClick={() => navigate(`/atendimento/${alunoId}/testes`, { state: { nomes: indicados.map((s) => s.nome) } })} data-testid="testes-comecar">Começar os indicados ({indicados.length})</PrimaryButton>
        )}
        {online && !pedido && sugestao.pacote.length > 0 && (
          <>
            <PrimaryButton disabled={ocupado} onClick={() => agir(() => pedir(), "Pedido enviado. O aluno recebe um aviso para fazer em casa.")} data-testid="testes-pedir">Pedir {sugestao.pacote.length} ao aluno · cerca de {sugestao.minutosDoPacote} min</PrimaryButton>
            <div className="text-[0.75rem] text-muted mt-1.5 leading-relaxed">Só testes simples e seguros. O resultado cai na Evolução dele e você é avisado.</div>
          </>
        )}
        {online && !pedido && !sugestao.pacote.length && sugestao.sugestoes.length > 0 && (
          <div className="text-[0.8125rem] text-muted mt-3 leading-relaxed" data-testid="testes-sem-pacote">Nada simples e seguro para o aluno fazer sozinho agora. Combine uma avaliação com você ou por vídeo.</div>
        )}
        {online && pedido && pedido.status === "aguardando_aprovacao" && (
          <>
            <div className="text-[0.8125rem] mt-3 leading-relaxed">O app já separou {pedido.testes.length} testes para o aluno fazer em casa e espera o seu OK.</div>
            <PrimaryButton disabled={ocupado} onClick={() => agir(enviar, "Pedido enviado ao aluno.")} data-testid="testes-enviar-pedido">Enviar ao aluno</PrimaryButton>
            <OutlineButton disabled={ocupado} onClick={() => agir(dispensar, "Pedido dispensado.")}>Dispensar</OutlineButton>
          </>
        )}
        {online && pedido && pedido.status === "pendente" && (
          <>
            <div className="text-[0.8125rem] mt-3 leading-relaxed" data-testid="testes-pedido-enviado">Pedido enviado: {feitos} de {pedido.testes.length} feitos. Você é avisado quando o aluno registrar.</div>
            <OutlineButton disabled={ocupado} onClick={() => agir(dispensar, "Pedido cancelado.")}>Cancelar o pedido</OutlineButton>
          </>
        )}
      </div>
    </Recolhe>
  );
}
