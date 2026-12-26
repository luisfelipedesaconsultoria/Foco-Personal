import { useCallback, useEffect, useMemo, useState } from "react";
import { usePresenca, useAgenda, useAjustes } from "./useData";
import { useAuth } from "./useAuth";
import { hojeLocal } from "../lib/format";
import { aCadaComAbaVisivel } from "../lib/relogioVisivel";
import { montarFila, ordenarFila, progressoDaFila } from "../lib/fila";

// O que o personal fez com a fila hoje (adiou, já viu) fica só neste aparelho e zera a cada dia.
const lerDoDia = (chave, dia) => {
  try {
    const g = JSON.parse(window.localStorage.getItem(chave) || "null");
    if (g?.dia === dia) return { dia, adiados: g.adiados || [], vistos: g.vistos || [] };
  } catch {
    /* sem armazenamento: a fila só não lembra do "Depois" */
  }
  return { dia, adiados: [], vistos: [] };
};

// A fila de decisões da Hoje. `atencao` é a leitura feita no layout (useAtencao); aqui entram a presença, a agenda e os ajustes de treino.
export function useFila(atencao) {
  const hojeIso = hojeLocal();
  const { firebaseUser } = useAuth();
  const rPresenca = usePresenca(hojeIso);
  const rAgenda = useAgenda(hojeIso, hojeIso, null, "treinador");
  const rAjustes = useAjustes();

  // Quem aperta "Cheguei" aparece sozinho, e os minutos de espera andam com o relógio.
  const [agoraMs, setAgoraMs] = useState(() => Date.now());
  const refazerPresenca = rPresenca.refetch;
  useEffect(
    () =>
      aCadaComAbaVisivel(() => {
        setAgoraMs(Date.now());
        refazerPresenca();
      }, 30000),
    [refazerPresenca]
  );

  const chave = `fila:${firebaseUser?.uid || "demo"}`;
  const [doDia, setDoDia] = useState(() => lerDoDia(chave, hojeIso));
  const guardar = useCallback(
    (mudar) =>
      setDoDia((atual) => {
        const novo = mudar(atual.dia === hojeIso ? atual : { dia: hojeIso, adiados: [], vistos: [] });
        try {
          window.localStorage.setItem(chave, JSON.stringify(novo));
        } catch {
          /* sem armazenamento */
        }
        return novo;
      }),
    [chave, hojeIso]
  );

  // Resolvido agora: some da fila na hora, sem esperar a releitura.
  const [ocultos, setOcultos] = useState(() => new Set());
  const [frente, setFrente] = useState(null);

  const eventos = useMemo(() => (rAgenda.data?.eventos || []).filter((e) => e.tipo === "agendado"), [rAgenda.data]);
  const carregando = atencao.carregando || atencao.carregandoFila || (rPresenca.loading && rPresenca.data == null) || (rAgenda.loading && rAgenda.data == null) || (rAjustes.loading && rAjustes.data == null);

  const todos = useMemo(
    () =>
      montarFila({
        agoraMs,
        hojeIso,
        alunos: atencao.alunos,
        presentes: rPresenca.data?.presentes || [],
        eventos,
        itensAlunos: atencao.itensAlunos,
        pendencias: atencao.financeiro?.pendencias || [],
        aguardando: atencao.aguardando,
        interessados: atencao.interessados,
        pedidos: atencao.pedidos,
        videos: atencao.videos,
        ajustes: rAjustes.data?.itens || [],
        revisoes: atencao.revisoes,
        cuidados: atencao.cuidados,
      }).filter((d) => !ocultos.has(d.id)),
    [agoraMs, hojeIso, atencao.alunos, atencao.itensAlunos, atencao.financeiro, atencao.aguardando, atencao.interessados, atencao.pedidos, atencao.videos, atencao.revisoes, atencao.cuidados, rPresenca.data, rAjustes.data, eventos, ocultos]
  );

  const adiados = doDia.dia === hojeIso ? doDia.adiados : [];
  const vistos = doDia.dia === hojeIso ? doDia.vistos : [];
  const itens = useMemo(() => ordenarFila(todos, { adiados, frente }), [todos, adiados, frente]);

  // O contador "3 de 7" precisa lembrar o que já esteve na fila hoje.
  useEffect(() => {
    if (carregando) return;
    const novos = todos.map((d) => d.id).filter((id) => !vistos.includes(id));
    if (novos.length) guardar((a) => ({ ...a, vistos: [...a.vistos, ...novos.filter((id) => !a.vistos.includes(id))].slice(-200) }));
  }, [carregando, todos, vistos, guardar]);

  const adiar = useCallback(
    (id) => {
      setFrente(null);
      guardar((a) => ({ ...a, adiados: [...a.adiados.filter((x) => x !== id), id] }));
    },
    [guardar]
  );
  const trazer = useCallback(
    (id) => {
      guardar((a) => ({ ...a, adiados: a.adiados.filter((x) => x !== id) }));
      setFrente(id);
    },
    [guardar]
  );
  const ocultar = useCallback((id) => setOcultos((s) => new Set(s).add(id)), []);
  const mostrar = useCallback((id) => setOcultos((s) => new Set([...s].filter((x) => x !== id))), []);

  const refetchAtencao = atencao.refetch;
  const refetchAjustes = rAjustes.refetch;
  const recarregar = useCallback(async () => {
    await refetchAjustes();
    refetchAtencao();
  }, [refetchAjustes, refetchAtencao]);

  return {
    itens,
    carregando,
    erro: atencao.erro,
    progresso: progressoDaFila(vistos, todos),
    eventos,
    agoraMs,
    ajustes: rAjustes.data?.itens || [],
    adiar,
    trazer,
    ocultar,
    mostrar,
    recarregar,
  };
}
