import { useMemo } from "react";
import { useAlunos, useAlertas, useFinanceiro, useRevisoesVideo, useCaixa, useAjustesResumo, useCuidados } from "./useData";
import { hojeLocal } from "../lib/agendaUi";
import { useInteressados } from "./usePaginaPublica";
import { montarItensAlunos, resumoAtencao, totalAtencao } from "../lib/atencao";
import { pedeAcao } from "../lib/paginaPublica";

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

  const carregando = [rAlunos, rAlertas, rFin, rRev, rCaixa].some((r) => r.loading && r.data == null);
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
  const base = { itensAlunos, novidades, videos, ajustes, cuidados: cuidados.length, aguardando: aguardando.length, chamados: chamados.length, interessados: interessados.length };

  const refetch = () => {
    rAlunos.refetch();
    rAlertas.refetch();
    rFin.refetch();
    rRev.refetch();
    rCaixa.refetch();
    rAjustes.refetch();
    rCuidados.refetch();
    rInteressados.recarregar();
  };

  return {
    carregando,
    itensAlunos,
    chamados,
    retornos,
    novidades,
    videos,
    ajustes,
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
