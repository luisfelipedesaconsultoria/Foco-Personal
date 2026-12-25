import { useMemo } from "react";
import { useAlunos, useAlertas, useFinanceiro, useRevisoesVideo, useCaixa, useAjustesResumo, useCuidados, useFaltas, useRevisoes, useChecklist } from "./useData";
import { hojeLocal } from "../lib/agendaUi";
import { useInteressados } from "./usePaginaPublica";
import { montarItensAlunos, resumoAtencao, totalAtencao, pedidosDeRemarcacao } from "../lib/atencao";
import { pedeAcao } from "../lib/paginaPublica";
import { alunoAtivo } from "../lib/situacaoAluno";

// Tudo o que pede o personal, calculado uma vez no layout e repartido entre Hoje, Atenção e o menu (selo).
export function useAtencao() {
  const rAlunos = useAlunos();
  const rAlertas = useAlertas();
  const rFin = useFinanceiro();
  const rRev = useRevisoesVideo();
  const rCaixa = useCaixa();
  const rAjustes = useAjustesResumo();
  const rCuidados = useCuidados();
  const rInteressados = useInteressados();
  const rFaltas = useFaltas();
  const rTreinos = useRevisoes();
  const rCheck = useChecklist();

  const carregando = [rAlunos, rAlertas, rFin, rRev, rCaixa].some((r) => r.loading && r.data == null);
  // Falha de rede sem nada guardado para mostrar: a tela diz que não conseguiu conferir, nunca "Tudo em dia" (A6).
  const erro = !carregando && [rAlunos, rAlertas, rFin, rRev, rCaixa].find((r) => r.error && r.data == null)?.error || null;
  const novidades = rCaixa.data?.naoLidos || 0;
  const videos = (rRev.data || []).filter((r) => r.status === "pendente").length;
  // Decisões (aumento para aprovar, dor) e avisos (volta de pausa, treino parado): os dois pedem o personal.
  const ajustes = (rAjustes.data?.pendentes || 0) + (rAjustes.data?.avisos || 0);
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
  // Remarcações pedidas e treinos para revisar também são assunto de Atenção (saíram do Hoje, ver A1).
  const remarcacoes = pedidosDeRemarcacao(rFaltas.data?.faltas).length;
  const revisoes = rTreinos.data?.ativa ? (rTreinos.data.itens || []).length : 0;
  // Configuração que falta (A5): aluno ativo sem mensalidade, e aluno com o treino pausado por falta de pagamento quando o personal ainda não tem Pix.
  const semMensalidade = (rAlunos.data || []).filter((a) => alunoAtivo(a) && a.tipo !== "avulso" && a.resumo?.pagamento?.estado === "sem_mensalidade");
  const semPix = rCheck.data && rCheck.data.pix === false ? (rFin.data?.pendencias || []).filter((p) => p.acesso?.pausado) : [];
  const base = { semMensalidade: semMensalidade.length, semPix: semPix.length > 0, itensAlunos, novidades, videos, ajustes, cuidados: cuidados.length, aguardando: aguardando.length, chamados: chamados.length, interessados: interessados.length, remarcacoes, revisoes };

  const refetch = () => {
    rAlunos.refetch();
    rAlertas.refetch();
    rFin.refetch();
    rRev.refetch();
    rCaixa.refetch();
    rAjustes.refetch();
    rCuidados.refetch();
    rInteressados.recarregar();
    rFaltas.refetch();
    rTreinos.refetch();
    rCheck.refetch();
  };

  return {
    carregando,
    erro,
    itensAlunos,
    chamados,
    retornos,
    novidades,
    videos,
    ajustes,
    remarcacoes,
    revisoes,
    semMensalidade,
    semPix,
    cuidados,
    aguardando,
    interessados,
    todosInteressados: rInteressados.data?.interessados || [],
    marcarInteressado: rInteressados.marcar,
    recarregarAlunos: () => rAlunos.refetch(true),
    agirCuidado: rCuidados.agir,
    total: totalAtencao(base),
    resumo: resumoAtencao(base),
    alunos: rAlunos.data || [],
    financeiro: rFin.data || null,
    refetch,
  };
}
