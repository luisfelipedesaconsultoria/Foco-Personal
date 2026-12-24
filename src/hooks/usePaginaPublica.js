import { useCallback, useEffect, useRef, useState } from "react";
import { apiGet, apiPost } from "../lib/api";
import { useAuth } from "./useAuth";
import { PAGINA_VAZIA, slugDe } from "../lib/paginaPublica";
import { apiBase, urlDaApi } from "../lib/ambienteApp";

// Demonstração: tudo em memória, sem servidor.
const demo = {
  pagina: { ...PAGINA_VAZIA, ativa: true, slug: "demo-personal", titulo: "Treino com o Personal Demo", apresentacao: "Musculação, corrida e emagrecimento com acompanhamento de perto.", whatsapp: "11999990000", servicos: [{ id: "s1", nome: "Consultoria online", descricao: "Treino no app e ajustes toda semana.", preco: 199.9 }] },
  interessados: [
    { id: "i1", nome: "Paula Mendes", telefone: "11988887777", email: null, servico: "Consultoria online", mensagem: "Quero voltar a treinar.", status: "novo", criadoEm: new Date().toISOString(), contatadoEm: null, chamadoDias: null, retomar: false },
    { id: "i2", nome: "Carlos Dias", telefone: "11977776666", email: null, servico: "Presencial", mensagem: "Queria saber os horários.", status: "contatado", criadoEm: new Date(Date.now() - 9 * 86400000).toISOString(), contatadoEm: new Date(Date.now() - 6 * 86400000).toISOString(), chamadoDias: 6, retomar: true },
  ],
};

function useCarregar(buscar, demoValor, deps) {
  const { isDemo } = useAuth();
  const [data, setData] = useState(isDemo ? demoValor() : null);
  const [carregando, setCarregando] = useState(!isDemo);
  const [erro, setErro] = useState(null);
  const ultima = useRef(0);
  const carregar = useCallback(async () => {
    if (isDemo) {
      setData(demoValor());
      setCarregando(false);
      return;
    }
    const id = ++ultima.current;
    try {
      const r = await buscar();
      if (id === ultima.current) setData(r);
      if (id === ultima.current) setErro(null);
    } catch (e) {
      if (id === ultima.current) setErro(e.message || "Erro ao carregar.");
    } finally {
      if (id === ultima.current) setCarregando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo, ...deps]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  return { data, carregando, erro, recarregar: carregar };
}

// Personal: a página dele (rascunho ou publicada).
export function useMinhaPagina() {
  const { isDemo } = useAuth();
  const r = useCarregar(() => apiGet("/api/pagina-publica"), () => ({ pagina: { ...demo.pagina }, slug: demo.pagina.slug }), []);
  const salvar = useCallback(
    async (pagina) => {
      if (isDemo) {
        demo.pagina = { ...pagina, slug: slugDe(pagina.slug) };
        return { success: true, pagina: demo.pagina };
      }
      return apiPost("/api/pagina-publica?acao=salvar", { pagina });
    },
    [isDemo]
  );
  return { ...r, salvar };
}

// Personal: quem preencheu o "Quero treinar".
export function useInteressados() {
  const { isDemo } = useAuth();
  const r = useCarregar(() => apiGet("/api/pagina-publica?acao=interessados"), () => ({ interessados: demo.interessados.map((i) => ({ ...i })), novos: demo.interessados.filter((i) => i.status === "novo").length }), []);
  const marcar = useCallback(
    async (id, status) => {
      if (isDemo) {
        const i = demo.interessados.find((x) => x.id === id);
        if (i) Object.assign(i, { status, retomar: false, ...(status === "contatado" ? { contatadoEm: new Date().toISOString(), chamadoDias: 0 } : {}) });
      } else {
        await apiPost("/api/pagina-publica?acao=interessado", { id, status });
      }
      await r.recarregar();
    },
    [isDemo, r]
  );
  return { ...r, marcar };
}

// Visitante (sem login): lê a página e envia o contato. Não manda credencial nenhuma.
export async function lerPaginaPublica(slug) {
  const res = await fetch(urlDaApi(`/api/pagina-publica?slug=${encodeURIComponent(slug)}`, apiBase()));
  const corpo = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(corpo.error || "Página não encontrada.");
    e.status = res.status;
    throw e;
  }
  return corpo.pagina;
}

export async function enviarInteresse(slug, dados) {
  const res = await fetch(urlDaApi(`/api/pagina-publica?slug=${encodeURIComponent(slug)}`, apiBase()), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados) });
  const corpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(corpo.error || "Não foi possível enviar agora.");
  return corpo;
}
