import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import { apiGet, apiPost } from "../lib/api";
import { ROTULOS } from "../lib/tipoAluno";

// Tipo do aluno (presencial, consultoria, avulso): mudar um ou vários de uma vez e ler a linha do tempo.
// Na demonstração tudo acontece na memória da sessão (demoAlunos), com o mesmo formato de resposta do servidor.

const historicoDemo = {}; // alunoId -> linhas, só na sessão de demonstração

export function useMudarTipo(aoMudar) {
  const { isDemo } = useAuth();
  return useCallback(
    async (alunoIds, tipo, motivo) => {
      const ids = Array.isArray(alunoIds) ? alunoIds : [alunoIds];
      let r;
      if (isDemo) {
        const { demoAlunos } = await import("../lib/demoData");
        r = { alterados: [], iguais: [], naoEncontrados: [] };
        for (const id of ids) {
          const a = demoAlunos.find((x) => x.id === id);
          if (!a) r.naoEncontrados.push(id);
          else if (a.tipo === tipo) r.iguais.push(id);
          else {
            (historicoDemo[id] = historicoDemo[id] || []).unshift({ de: a.tipo, para: tipo, deRotulo: ROTULOS[a.tipo] || null, paraRotulo: ROTULOS[tipo], origem: ids.length > 1 ? "lote" : "personal", motivo: motivo || null, em: new Date().toISOString() });
            r.alterados.push({ id, nome: a.nome, de: a.tipo, para: tipo, semHorario: false });
            a.tipo = tipo;
          }
        }
      } else {
        r = await apiPost("/api/alunos?acao=tipo", { alunoIds: ids, tipo, ...(motivo ? { motivo } : {}) });
      }
      if (aoMudar) await aoMudar();
      return r;
    },
    [isDemo, aoMudar]
  );
}

// Linha do tempo do tipo de um aluno. `versao` muda quando o tipo muda, para recarregar.
export function useHistoricoDeTipo(alunoId, versao) {
  const { isDemo } = useAuth();
  const [estado, setEstado] = useState({ historico: null, erro: null });
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        if (isDemo) {
          const { demoAlunos } = await import("../lib/demoData");
          const a = demoAlunos.find((x) => x.id === alunoId);
          const proprio = historicoDemo[alunoId] || [];
          const inicial = a ? [{ de: null, para: proprio.length ? proprio[proprio.length - 1].de : a.tipo, deRotulo: null, paraRotulo: ROTULOS[proprio.length ? proprio[proprio.length - 1].de : a.tipo], origem: "sistema", motivo: null, em: a.criadoEm || "2026-12-01T12:00:00.000Z" }] : [];
          if (vivo) setEstado({ historico: [...proprio, ...inicial], erro: null });
          return;
        }
        const r = await apiGet(`/api/alunos?acao=tipo-historico&alunoId=${encodeURIComponent(alunoId)}`);
        if (vivo) setEstado({ historico: r.historico || [], erro: null });
      } catch (err) {
        if (vivo) setEstado({ historico: null, erro: err.message || "Não foi possível carregar o histórico." });
      }
    })();
    return () => {
      vivo = false;
    };
  }, [isDemo, alunoId, versao]);
  return estado;
}
