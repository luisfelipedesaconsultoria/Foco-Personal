import { useCallback, useEffect, useRef, useState } from "react";
import { apiGet, apiPost } from "../lib/api";
import { useAuth } from "./useAuth";
import { origemDoApp } from "../lib/endereco";

// Códigos para o aluno se cadastrar sozinho (tela "Convidar alunos"). No modo demonstração tudo fica em memória.
const demo = {
  geral: { codigo: "K7M4QX2", ativo: true },
  aprovacao: true,
  diagnostico: true,
  convites: [],
};

const linkDe = (codigo) => `${origemDoApp()}/cadastro-aluno?codigo=${codigo}`;
const copiaDemo = () => ({ geral: { ...demo.geral, link: linkDe(demo.geral.codigo) }, aprovacao: demo.aprovacao, diagnostico: demo.diagnostico, convites: demo.convites.map((c) => ({ ...c })) });

export function useConvites() {
  const { isDemo } = useAuth();
  const [data, setData] = useState(isDemo ? copiaDemo() : null);
  const [carregando, setCarregando] = useState(!isDemo);
  const [erro, setErro] = useState(null);
  const ultima = useRef(0);

  const recarregar = useCallback(async () => {
    if (isDemo) {
      setData(copiaDemo());
      setCarregando(false);
      return;
    }
    const id = ++ultima.current;
    try {
      const r = await apiGet("/api/convites-aluno");
      if (id === ultima.current) {
        setData(r);
        setErro(null);
      }
    } catch (e) {
      if (id === ultima.current) setErro(e.message || "Erro ao carregar.");
    } finally {
      if (id === ultima.current) setCarregando(false);
    }
  }, [isDemo]);
  useEffect(() => {
    recarregar();
  }, [recarregar]);

  const trocarCodigo = useCallback(async () => {
    if (isDemo) {
      demo.geral.codigo = Array.from({ length: 7 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
    } else {
      await apiPost("/api/convites-aluno?acao=novo-codigo", {});
    }
    await recarregar();
  }, [isDemo, recarregar]);

  const criar = useCallback(
    async (dados) => {
      if (isDemo) {
        const codigo = Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
        const c = { id: `c${demo.convites.length + 1}`, codigo, nome: dados.nome || null, telefone: dados.telefone ? String(dados.telefone).replace(/\D/g, "") : null, email: dados.email || null, estado: "aberto", expiraEm: new Date(Date.now() + (dados.dias || 7) * 86400000).toISOString(), usadoEm: null, alunoId: null, criadoEm: new Date().toISOString(), link: linkDe(codigo) };
        demo.convites.unshift(c);
        await recarregar();
        return c;
      }
      const r = await apiPost("/api/convites-aluno?acao=criar", dados);
      await recarregar();
      return r.convite;
    },
    [isDemo, recarregar]
  );

  const revogar = useCallback(
    async (id) => {
      if (isDemo) {
        const c = demo.convites.find((x) => x.id === id);
        if (c) c.estado = "revogado";
      } else {
        await apiPost("/api/convites-aluno?acao=revogar", { id });
      }
      await recarregar();
    },
    [isDemo, recarregar]
  );

  // As escolhas do personal: o código geral aceita cadastros? Cada aluno novo espera a aprovação? Ele responde o diagnóstico de treino?
  const mudarRegra = useCallback(
    async (campos) => {
      if (isDemo) {
        if (campos.aprovacao !== undefined) demo.aprovacao = campos.aprovacao;
        if (campos.codigoAtivo !== undefined) demo.geral.ativo = campos.codigoAtivo;
        if (campos.diagnostico !== undefined) demo.diagnostico = campos.diagnostico;
      } else {
        await apiPost("/api/config-treinador", { regras: { cadastro: campos } });
      }
      await recarregar();
    },
    [isDemo, recarregar]
  );

  return { data, carregando, erro, recarregar, trocarCodigo, criar, revogar, mudarRegra };
}

// Personal: aprova ou recusa quem se cadastrou sozinho e espera. `aoMudar` recarrega a lista de alunos.
export function useAprovarAluno(aoMudar) {
  const { isDemo } = useAuth();
  return useCallback(
    async (alunoId, acao, tipo) => {
      if (isDemo) {
        const { demoAlunos } = await import("../lib/demoData");
        const a = demoAlunos.find((x) => x.id === alunoId);
        if (a) {
          a.status = acao === "aprovar" ? "ativo" : "inativo";
          if (tipo) a.tipo = tipo;
        }
      } else {
        await apiPost(`/api/alunos?acao=${acao}`, { alunoId, ...(tipo ? { tipo } : {}) });
      }
      if (aoMudar) await aoMudar();
    },
    [isDemo, aoMudar]
  );
}

// Cria um convite individual sem carregar a tela de convites (usado na lista de quem pediu para treinar).
export function useCriarConvite() {
  const { isDemo } = useAuth();
  return useCallback(
    async (dados) => {
      if (isDemo) {
        const codigo = "DEMO2345";
        return { id: "demo", codigo, nome: dados.nome || null, telefone: dados.telefone || null, estado: "aberto", link: linkDe(codigo) };
      }
      const r = await apiPost("/api/convites-aluno?acao=criar", dados);
      return r.convite;
    },
    [isDemo]
  );
}
