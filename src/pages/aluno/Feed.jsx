import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useNotificacoes, useAvaliacoes, useDiagnosticoAluno, useTestesPedidosAluno } from "../../hooks/useData";
import { NoCampo } from "../../components/Campo";
import VitrinePersonal from "../../components/VitrinePersonal";
import DestaquesPersonal from "../../components/DestaquesPersonal";
import AvisoMensalidade from "../../components/AvisoMensalidade";
import { FaixaAceite } from "../../components/AceiteCombinados";
import RecadoCard from "../../components/RecadoCard";
import ProximosEventos from "../../components/ProximosEventos";
import { HeroiAluno, AneisSemana, SemanaTira, FraseDoDia, AvisoDoPersonal, EsqueletoInicio, useInicioPronto } from "../../components/InicioAluno";
import { DestaqueTestes } from "../../components/treino/ResultadosTestes";
import JornadaAluno from "../../components/JornadaAluno";

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

// Avaliação pedida pelo personal e ainda não feita (nenhuma avaliação depois do pedido).
function PedidoAvaliacao() {
  const navigate = useNavigate();
  const { data: avisos } = useNotificacoes();
  const { data: avaliacoes } = useAvaliacoes();
  const pedido = (avisos || []).find((n) => n.tipo === "avaliacao_pedida" && Date.now() - new Date(n.enviadoEm).getTime() < SETE_DIAS);
  if (!pedido) return null;
  const feita = (avaliacoes || []).some((a) => new Date(a.criadoEm).getTime() > new Date(pedido.enviadoEm).getTime());
  if (feita) return null;
  return (
    <AvisoDoPersonal titulo="Registre sua avaliação" texto={pedido.corpo} acao="Registrar" onClick={() => navigate(pedido.destino || "/aluno/avaliacao?aba=avaliacoes")} />
  );
}

// O personal pede (ou o cadastro pede) o perfil de treino e o aluno ainda não respondeu: um toque leva ao formulário.
function PedidoDiagnostico() {
  const navigate = useNavigate();
  const { data } = useDiagnosticoAluno();
  const { data: avisos } = useNotificacoes();
  if (!data || data.respondido) return null;
  const pedidoRecente = (avisos || []).some((n) => n.tipo === "diagnostico" && Date.now() - new Date(n.enviadoEm).getTime() < SETE_DIAS * 4);
  if (!data.pedir && !pedidoRecente) return null;
  return <AvisoDoPersonal titulo="Conte sobre o seu treino" texto="Dois minutos para seu personal montar um treino sob medida." acao="Responder" onClick={() => navigate("/aluno/diagnostico")} data-testid="pedido-diagnostico" />;
}

// Testes de entrada pedidos (pelo personal, ou pelo app depois da anamnese) e ainda não feitos: um toque leva ao guia.
function PedidoTestes() {
  const navigate = useNavigate();
  const { data } = useTestesPedidosAluno();
  const faltam = data && data.pedido ? data.pedido.testes.filter((t) => t.estado === "pendente").length : 0;
  if (!faltam) return null;
  return <AvisoDoPersonal titulo="Seus testes de entrada" texto={faltam === 1 ? "Falta 1 teste rápido, para ajustar o seu treino." : `Faltam ${faltam} testes rápidos, para ajustar o seu treino.`} acao="Fazer" onClick={() => navigate("/aluno/testes")} data-testid="pedido-testes" />;
}

// Início do aluno: a frase do dia no campo do topo; a semana em sete dias, o herói (atendimento com "Cheguei" ou o treino),
// "Sua semana" (treinos e cardio) e o que o personal fixou; o contato do personal fecha a tela.
// O personal desliga os medidores em Meu painel. Treino completo mora em Treino, avisos no sino, conquistas em Evolução. Sem destaques configurados, o recado em vídeo mais recente aparece sozinho.
export default function Feed() {
  const { aluno } = useOutletContext();
  const destaques = aluno.vitrine?.destaques;
  const temConfiguracao = Array.isArray(destaques) && destaques.length > 0;
  const semAneis = (aluno.vitrine?.ocultos || []).includes("aneis");
  const pronto = useInicioPronto();
  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <NoCampo><FraseDoDia aluno={aluno} /></NoCampo>
      <div className="space-y-6 escalonar">
        <FaixaAceite aluno={aluno} />
        {pronto ? (
          <>
            <SemanaTira aluno={aluno} />
            <HeroiAluno aluno={aluno} />
            {!semAneis && <AneisSemana aluno={aluno} />}
          </>
        ) : (
          <EsqueletoInicio />
        )}
        {/* Abaixo da dobra: montam já no primeiro quadro (as leituras saem junto com as de cima) e entram quando chegam. */}
        <PedidoDiagnostico />
        <PedidoTestes />
        <PedidoAvaliacao />
        <JornadaAluno />
        <DestaqueTestes />
        <ProximosEventos papel="aluno" />
        <AvisoMensalidade />
        {temConfiguracao ? <DestaquesPersonal destaques={destaques} /> : <RecadoCard />}
        <VitrinePersonal aluno={aluno} />
      </div>
    </div>
  );
}
