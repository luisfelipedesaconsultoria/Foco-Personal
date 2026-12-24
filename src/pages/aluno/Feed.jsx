import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useNotificacoes, useAvaliacoes, useDiagnosticoAluno, useTestesPedidosAluno } from "../../hooks/useData";
import { NoCampo } from "../../components/Campo";
import BuscarFuncao from "../../components/BuscarFuncao";
import { IconSearch } from "../../icons";
import VitrinePersonal from "../../components/VitrinePersonal";
import DestaquesPersonal from "../../components/DestaquesPersonal";
import AvisoMensalidade from "../../components/AvisoMensalidade";
import { FaixaAceite } from "../../components/AceiteCombinados";
import RecadoCard from "../../components/RecadoCard";
import { ResumoSemana, SemanaTira, FraseDoDia, AvisoDoPersonal, EsqueletoInicio, useInicioPronto } from "../../components/InicioAluno";

const DIA = 24 * 60 * 60 * 1000;

// Um pedido do personal por vez (A1): primeiro o perfil de treino, depois os testes de entrada, depois a avaliação.
// Os demais esperam a vez; todos continuam nos avisos (sino) e nas suas telas.
function PedidoPrioritario() {
  const navigate = useNavigate();
  const { data: diag } = useDiagnosticoAluno();
  const { data: avisos } = useNotificacoes();
  const { data: avaliacoes } = useAvaliacoes();
  const { data: testes } = useTestesPedidosAluno();
  const recente = (tipo, dias) => (avisos || []).find((n) => n.tipo === tipo && Date.now() - new Date(n.enviadoEm).getTime() < dias * DIA);

  if (diag && !diag.respondido && (diag.pedir || recente("diagnostico", 28))) {
    return <AvisoDoPersonal titulo="Conte sobre o seu treino" texto="Dois minutos para seu personal montar um treino sob medida." acao="Responder" onClick={() => navigate("/aluno/diagnostico")} data-testid="pedido-diagnostico" />;
  }
  const faltam = testes && testes.pedido ? testes.pedido.testes.filter((t) => t.estado === "pendente").length : 0;
  if (faltam) {
    return <AvisoDoPersonal titulo="Seus testes de entrada" texto={faltam === 1 ? "Falta 1 teste rápido, para ajustar o seu treino." : `Faltam ${faltam} testes rápidos, para ajustar o seu treino.`} acao="Fazer" onClick={() => navigate("/aluno/testes")} data-testid="pedido-testes" />;
  }
  const pedido = recente("avaliacao_pedida", 7);
  if (pedido && !(avaliacoes || []).some((a) => new Date(a.criadoEm).getTime() > new Date(pedido.enviadoEm).getTime())) {
    return <AvisoDoPersonal titulo="Registre sua avaliação" texto={pedido.corpo} acao="Registrar" onClick={() => navigate(pedido.destino || "/aluno/avaliacao?aba=avaliacoes")} />;
  }
  return null;
}

// Início do aluno em 4 blocos (decisão do dono, 23/12/2026): (1) a frase do dia no campo, com a confirmação dos combinados só enquanto pendente;
// (2) a semana em sete dias com o card do dia aberto, e "Sua semana" em uma linha que leva à Evolução; (3) UM pedido do personal por vez
// e a mensalidade quando vence em até 7 dias ou atrasou; (4) o contato do personal, com o recado ou os destaques fixados quando houver.
// Anéis, rotina e jornada moram em Evolução; testes, em Evolução → Testes; eventos, na Agenda. O "Cheguei" mora nas Ações rápidas e na Agenda.
export default function Feed() {
  const { aluno, abrirAcao } = useOutletContext();
  const [buscando, setBuscando] = useState(false);
  const destaques = aluno.vitrine?.destaques;
  const temConfiguracao = Array.isArray(destaques) && destaques.length > 0;
  const pronto = useInicioPronto();
  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <NoCampo>
        <FraseDoDia aluno={aluno} />
        <button type="button" onClick={() => setBuscando(true)} className="toque f-busca w-full text-left mb-2.5" data-testid="topo-buscar-funcao">
          <IconSearch size={16} className="flex-shrink-0" />
          <span className="truncate">Buscar função: vídeo, Pix, agenda…</span>
        </button>
      </NoCampo>
      {buscando && <BuscarFuncao papel="aluno" onAcao={abrirAcao} onClose={() => setBuscando(false)} />}
      <div className="space-y-5 escalonar">
        <FaixaAceite aluno={aluno} />
        {pronto ? (
          <>
            <SemanaTira aluno={aluno} />
            <ResumoSemana aluno={aluno} />
          </>
        ) : (
          <EsqueletoInicio />
        )}
        {/* Abaixo da dobra: montam já no primeiro quadro (as leituras saem junto com as de cima) e entram quando chegam. */}
        <PedidoPrioritario />
        <AvisoMensalidade />
        {temConfiguracao ? <DestaquesPersonal destaques={destaques} limite={1} /> : <RecadoCard />}
        <VitrinePersonal aluno={aluno} />
      </div>
    </div>
  );
}
