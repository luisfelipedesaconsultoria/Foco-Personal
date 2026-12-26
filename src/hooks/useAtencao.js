import { useMemo } from "react";
import { useAlunos, useAlertas, useFinanceiro, useRevisoesVideo, useCaixa, useCuidados, useFaltas, useRevisoes, useChecklist } from "./useData";
import { hojeLocal } from "../lib/agendaUi";
import { useInteressados } from "./usePaginaPublica";
import { montarItensAlunos, pedidosDeRemarcacao } from "../lib/atencao";
import { pedeAcao } from "../lib/paginaPublica";
import { alunoAtivo } from "../lib/situacaoAluno";

// Tudo o que pede o personal, lido uma vez no layout: alimenta a fila de decisões da Hoje e a folha "Ver fila".
export function useAtencao() {
  const rAlunos = useAlunos();
  const rAlertas = useAlertas();
  const rFin = useFinanceiro();
  const rRev = useRevisoesVideo();
  const rCaixa = useCaixa();
  const rCuidados = useCuidados();
  const rInteressados = useInteressados();
  const rFaltas = useFaltas();
  const rTreinos = useRevisoes();
  const rCheck = useChecklist();

  const carregando = [rAlunos, rAlertas, rFin, rRev, rCaixa].some((r) => r.loading && r.data == null);
  // Falha de rede sem nada guardado para mostrar: a tela diz que não conseguiu conferir, nunca "Tudo em dia" (A6).
  const erro = !carregando && [rAlunos, rAlertas, rFin, rRev, rCaixa].find((r) => r.error && r.data == null)?.error || null;
  const novidades = rCaixa.data?.naoLidos || 0;
  const videosPendentes = useMemo(() => (rRev.data || []).filter((r) => r.status === "pendente"), [rRev.data]);
  const hojeIso = hojeLocal();

  const todosItens = useMemo(
    () => montarItensAlunos({ alertas: rAlertas.data?.alertas || [], pendencias: rFin.data?.pendencias || [], alunos: rAlunos.data || [], hojeIso }),
    [rAlertas.data, rFin.data, rAlunos.data, hojeIso]
  );
  // Ciclo fechado: quem o personal já chamou espera a resposta fora da fila do que precisa dele agora.
  const itensAlunos = useMemo(() => todosItens.filter((i) => !i.aguardando), [todosItens]);
  const chamados = useMemo(() => todosItens.filter((i) => i.aguardando), [todosItens]);
  const retornos = rAlertas.data?.retornos || [];
  const cuidados = rCuidados.data || [];
  // Quem se cadastrou sozinho com o código e espera o personal aprovar.
  const aguardando = (rAlunos.data || []).filter((a) => a.status === "aguardando");
  // Quem pediu para treinar pela página e espera uma ação sua (novo, ou chamado há tempo sem resposta).
  const interessados = useMemo(() => (rInteressados.data?.interessados || []).filter(pedeAcao), [rInteressados.data]);
  // Remarcações pedidas e treinos para revisar também entram na fila.
  const pedidos = useMemo(() => pedidosDeRemarcacao(rFaltas.data?.faltas), [rFaltas.data]);
  const revisoes = useMemo(() => (rTreinos.data?.ativa ? rTreinos.data.itens || [] : []), [rTreinos.data]);
  // Configuração que falta (A5): aluno ativo sem mensalidade, e aluno com o treino pausado por falta de pagamento quando o personal ainda não tem Pix.
  const semMensalidade = (rAlunos.data || []).filter((a) => alunoAtivo(a) && a.tipo !== "avulso" && a.resumo?.pagamento?.estado === "sem_mensalidade");
  const semPix = rCheck.data && rCheck.data.pix === false ? (rFin.data?.pendencias || []).filter((p) => p.acesso?.pausado) : [];

  const refetch = () => {
    rAlunos.refetch();
    rAlertas.refetch();
    rFin.refetch();
    rRev.refetch();
    rCaixa.refetch();
    rCuidados.refetch();
    rInteressados.recarregar();
    rFaltas.refetch();
    rTreinos.refetch();
    rCheck.refetch();
  };

  // Fontes que chegam um pouco depois: a fila só se monta com elas, para o cartão não trocar de lugar na cara do personal.
  const carregandoFila = [rCuidados, rFaltas, rTreinos].some((r) => r.loading && r.data == null);

  return {
    carregando,
    carregandoFila,
    erro,
    itensAlunos,
    chamados,
    retornos,
    novidades,
    videos: videosPendentes,
    pedidos,
    revisoes,
    marcarRevisao: rTreinos.revisar,
    semMensalidade,
    semPix,
    cuidados,
    aguardando,
    interessados,
    todosInteressados: rInteressados.data?.interessados || [],
    marcarInteressado: rInteressados.marcar,
    recarregarAlunos: () => rAlunos.refetch(true),
    agirCuidado: rCuidados.agir,
    alunos: rAlunos.data || [],
    financeiro: rFin.data || null,
    refetch,
  };
}
