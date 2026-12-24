import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import { sugerirMetodosDemo } from "../lib/metodosSugestao";
import { apiGet, apiPost } from "../lib/api";
import { hojeLocal } from "../lib/format";
import { chaveDe, geracaoAtual, guardar, ler } from "../lib/cacheDados";
import { donoAtual, RECURSOS } from "../lib/recursos";
import { destinoDe } from "../lib/avisos";
import { treinoOffline } from "../lib/treinoOffline";
import { relatarErro } from "../lib/erros";
import { useToast } from "../components/Toast";
import { demoMontarTreino } from "../lib/demoTreinoMontado";
import { demoContabilidade } from "../lib/demoContabilidade";
import { demoVendas, demoAvaliados, demoVendasAcao, demoAvaliadoSalvar, demoAvaliadoExcluir, demoAvaliacoesAvulsas, demoAvaliacaoAvulsaCriar, demoAvaliacaoAvulsaExcluir } from "../lib/demoVendas";
import { demoCorrida, demoDesempenhoCorrida, demoSugestaoCorrida, demoGerarCorrida, demoAtribuirCorrida, demoAcaoCorrida, demoRegistrarCorrida, demoTcxCorrida, demoRevisoes, demoRevisar } from "../lib/demoCorrida";
import {
  demoAlunos,
  demoPeriodos,
  demoNotificacoes,
  demoPagamentos,
  demoPendencias,
  demoSemCobranca,
  demoAlertasAgora,
  demoRetornos,
  demoRegistrarContato,
  demoFaltas,
  demoCuidados,
  demoAssistente,
  demoProgresso,
  demoAceiteInicial,
  demoHRSessions,
  demoAulas,
  demoAulasAluno,
  demoTreinadoresAdmin,
  demoAdminStats,
  demoAdminConfig,
  demoAdminFinanceiro,
  demoAdminPagamentos,
  demoAdminRegistro,
  demoAdminErros,
  demoAssinatura,
  demoExercicios,
  demoTreinosTemplates,
  demoRevisoesVideo,
  demoTreinoAtual,
  demoHistoricoTreino,
  demoTrocarDia,
  demoRecados,
  demoAvaliacoes,
  demoProgressao,
  demoTreinoSessoes,
  demoSessaoDetalhe,
  demoTestes,
  demoReferenciasTestes,
  demoRegistrarTestes,
  demoCaixa,
  demoAutomacoes,
  demoDicasPersonal,
  demoDicasAcao,
  demoDicasAluno,
  demoDiagnosticoDoAluno,
  demoDiagnosticoAluno,
  demoDiagnosticoSalvar,
  demoAdaptar,
  demoModelosAvaliacao,
  demoAgenda,
  demoPresenca,
  demoManuais,
  demoAgendaCriada,
  demoVagasAplicar,
  demoVagasEditar,
  demoInscritos,
  demoMensagens,
  demoSuporte,
  DEMO_TREINADOR_ID,
  demoSaude,
  demoSaudeSalvar,
  demoCiclo,
  demoTestesPedidoAluno,
  demoRegistrarPedido,
  demoTestesSugeridos,
  demoZonasCorrida,
  demoSalvarReferenciaCorrida,
  demoPedirTestes,
  demoDispensarPedido,
} from "../lib/demoData";
import { previa, modeloPorId as modeloPorIdDemo } from "../lib/avaliacoes";
import { treinoComMobilidadeEmCircuito } from "../lib/metodos";
import { aCadaComAbaVisivel } from "../lib/relogioVisivel";
import { demoCheckinDiario, demoSalvarCheckinDiario, DEMO_CATALOGO, demoComplementos, demoRecomendar, demoSemanasDoModelo, demoAjustes, demoAjustesAplicar, demoAlternativas, demoVersaoCurta } from "../lib/demoData";

// `nome` (opcional) liga a leitura à memória de src/lib/cacheDados.js: na segunda visita a tela mostra o que já viu e confirma
// com o servidor ao fundo (sem spinner). Só passe `nome` em lista/painel que nunca vira formulário (ver cacheDados.js).
function useResource(demoValue, fetcher, deps, nome) {
  const { isDemo } = useAuth();
  const chave = isDemo ? null : chaveDe(donoAtual(), nome, deps);
  const [data, setData] = useState(() => (isDemo ? (typeof demoValue === "function" ? demoValue() : demoValue) : ler(chave)?.dados ?? null));
  const [loading, setLoading] = useState(() => !isDemo && !ler(chave));
  const [error, setError] = useState(null);
  const ultimaRequisicao = useRef(0);

  // `silent` = recarregar sem trocar a lista por spinner (usado depois de
  // curtir, duplicar, resolver...). Sem isso a lista sumia e a rolagem pulava.
  const load = useCallback(async (silent = false) => {
    if (isDemo) {
      setData(typeof demoValue === "function" ? demoValue() : demoValue);
      setLoading(false);
      return;
    }
    const id = ++ultimaRequisicao.current;
    const geracao = geracaoAtual();
    const guardado = chave ? ler(chave) : null;
    if (guardado) {
      setData(guardado.dados); // mostra o que já viu e confirma ao fundo
      setLoading(false);
    } else if (!silent) setLoading(true);
    setError(null);
    try {
      const resultado = await fetcher();
      if (id === ultimaRequisicao.current) {
        setData(resultado);
        if (chave) guardar(chave, resultado, geracao);
      }
    } catch (err) {
      // Mostrando o guardado, uma falha de rede não troca a lista por erro: o dado de poucos minutos atrás ainda serve.
      if (id === ultimaRequisicao.current && !guardado) setError(err.message || "Erro ao carregar.");
    } finally {
      if (id === ultimaRequisicao.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, chave]);

  useEffect(() => {
    load();
  }, [load]);

  const refetch = useCallback(() => load(true), [load]);
  const reload = useCallback(() => load(false), [load]); // com spinner — para "Tentar de novo"

  return { data, loading, error, refetch, reload };
}

export function useAlunos() {
  // Demonstração: cópia a cada leitura, para a tela perceber quando um aluno muda (ex.: aprovado) e redesenhar.
  const rec = RECURSOS.alunos();
  const r = useResource(() => demoAlunos.map((a) => ({ ...a })), rec.busca, rec.deps, rec.nome);
  return r;
}

// { alertas, retornos }: o que pede o personal e quem voltou depois do contato (ciclo fechado da lista Atenção).
export function useAlertas() {
  return useResource(() => ({ alertas: demoAlertasAgora(), retornos: demoRetornos }), async () => {
    const r = await apiGet("/api/alertas");
    return { alertas: r.alertas || [], retornos: r.retornos || [] };
  }, []);
}

export function usePeriodos(alunoId) {
  return useResource(
    demoPeriodos,
    async () => (await apiGet(`/api/periodos${alunoId ? `?alunoId=${alunoId}` : ""}`)).periodos,
    [alunoId]
  );
}

// Avaliações físicas do aluno logado (ou do aluno indicado, para o treinador).
// No modo demonstração a lista vive na memória, para o registro aparecer na hora.
let avaliacoesDemo = null;
const listaAvaliacoesDemo = () => (avaliacoesDemo = avaliacoesDemo || demoAvaliacoes.map((a) => ({ ...a })));
export function useAvaliacoes(alunoId) {
  return useResource(
    () => listaAvaliacoesDemo().slice().sort((a, b) => (a.data < b.data ? 1 : -1)),
    async () => (await apiGet(`/api/avaliacoes${alunoId ? `?alunoId=${alunoId}` : ""}`)).avaliacoes,
    [alunoId]
  );
}

// Ações sobre avaliações: registrar, comentar, pedir ao aluno, excluir.
export function useAvaliacaoAcoes(alunoId, origem = "aluno") {
  const { isDemo } = useAuth();
  return {
    registrar: useCallback(
      async ({ tipo, data, medidas, observacoes, fotos, consentimentoFotos }) => {
        if (isDemo) {
          const nova = { id: "av" + Date.now(), alunoId: alunoId || "demo-1", tipo, data: data || hojeLocal(), medidas, resultado: previa(tipo, medidas, { genero: "feminino", idade: 29 }), observacoes: observacoes || null, origem, nomeModelo: (demoModelosAvaliacao.find((m) => m.id === tipo) || modeloPorIdDemo(tipo) || {}).nome, esquema: (demoModelosAvaliacao.find((m) => m.id === tipo) || {}).campos || null, fotos: (fotos || []).map((f) => ({ campo: f.campo, rotulo: f.campo, url: f.previa || null })), comentarioTreinador: null, comentadoEm: null, criadoEm: new Date().toISOString() };
          listaAvaliacoesDemo().push(nova);
          return { avaliacao: nova };
        }
        return apiPost("/api/avaliacoes", { alunoId, tipo, data, medidas, observacoes, fotos: (fotos || []).map(({ campo, path }) => ({ campo, path })), consentimentoFotos });
      },
      [isDemo, alunoId, origem]
    ),
    comentar: useCallback(
      async (id, comentario) => {
        if (isDemo) {
          const a = listaAvaliacoesDemo().find((x) => x.id === id);
          if (a) Object.assign(a, { comentarioTreinador: comentario, comentadoEm: new Date().toISOString() });
          return { success: true };
        }
        return apiPost("/api/avaliacoes?acao=comentar", { id, comentario });
      },
      [isDemo]
    ),
    pedir: useCallback(async (tipo) => (isDemo ? { success: true } : apiPost("/api/avaliacoes?acao=pedir", { alunoId, tipo })), [isDemo, alunoId]),
    excluir: useCallback(
      async (id) => {
        if (isDemo) {
          avaliacoesDemo = listaAvaliacoesDemo().filter((x) => x.id !== id);
          return { success: true };
        }
        return apiPost("/api/avaliacoes?acao=excluir", { id });
      },
      [isDemo]
    ),
  };
}

// Modelos de avaliação personalizados (do treinador; o aluno vê os do treinador dele).
export function useModelosAvaliacao() {
  return useResource(demoModelosAvaliacao, async () => (await apiGet("/api/modelos-avaliacao")).modelos, []);
}

// Progressão de carga e de volume (aluno logado, ou o aluno indicado para o treinador).
export function useProgressao(alunoId) {
  return useResource(demoProgressao, async () => apiGet(`/api/progressao${alunoId ? `?alunoId=${alunoId}` : ""}`), [alunoId]);
}

// Caixa de entrada do treinador: check-ins, pagamentos informados e avaliações novas dos alunos.
export function useCaixa() {
  return useResource(demoCaixa, async () => apiGet("/api/caixa"), []);
}

// Chat com o treinador (aluno, sem alunoId) ou com um aluno específico (treinador, com alunoId).
// No modo demonstração a lista vive na memória, pra mensagem enviada aparecer na hora.
let mensagensDemo = null;
const listaMensagensDemo = () => (mensagensDemo = mensagensDemo || demoMensagens.map((m) => ({ ...m })));
export function useMensagens(alunoId) {
  return useResource(() => listaMensagensDemo(), async () => (await apiGet(`/api/mensagens${alunoId ? `?alunoId=${alunoId}` : ""}`)).mensagens, [alunoId]);
}

export function useEnviarMensagem(alunoId) {
  const { isDemo, role } = useAuth();
  return useCallback(
    async (texto) => {
      if (isDemo) {
        const nova = { id: "m" + Date.now(), remetente: role === "treinador" ? "treinador" : "aluno", texto, enviadoEm: new Date().toISOString(), lida: false };
        listaMensagensDemo().push(nova);
        return { success: true, mensagem: nova };
      }
      return apiPost("/api/mensagens", alunoId ? { texto, alunoId } : { texto });
    },
    [isDemo, role, alunoId]
  );
}

export function useMarcarMensagensLidas(alunoId) {
  const { isDemo } = useAuth();
  return useCallback(() => {
    if (isDemo) return Promise.resolve({ success: true });
    return apiPost(`/api/mensagens?acao=marcar-lida`, alunoId ? { alunoId } : {});
  }, [isDemo, alunoId]);
}

// Suporte entre o personal e a administração. No modo demonstração os chamados vivem na memória (o personal da demonstração vê os dele;
// a administração vê todos), para o que foi enviado aparecer na hora.
let suporteDemo = null;
const chamadosDemo = () => (suporteDemo = suporteDemo || demoSuporte.map((c) => ({ ...c, contexto: { ...c.contexto }, mensagens: c.mensagens.map((m) => ({ ...m })) })));
const situacaoDemo = (c) => (c.status === "resolvido" ? "resolvido" : c.ultimaMsgPor === "admin" ? "espera_treinador" : "espera_admin");
function vistoPor(c, papel) {
  const { mensagens, naoLidoAdmin, naoLidoTreinador, ...resto } = c;
  const visto = { ...resto, situacao: situacaoDemo(c), previa: mensagens[mensagens.length - 1].texto.replace(/\s+/g, " ").slice(0, 160), naoLido: papel === "admin" ? naoLidoAdmin : naoLidoTreinador };
  if (papel !== "admin") {
    delete visto.treinador;
    delete visto.contexto;
  }
  return visto;
}
const peloPapel = (papel) => (c) => papel === "admin" || c.treinador.id === DEMO_TREINADOR_ID;
const demoListaSuporte = (papel) => {
  const meus = chamadosDemo().filter(peloPapel(papel)).map((c) => vistoPor(c, papel));
  const peso = (c) => (c.situacao === "resolvido" ? 2 : c.situacao === (papel === "admin" ? "espera_admin" : "espera_treinador") ? 0 : 1);
  meus.sort((a, b) => peso(a) - peso(b) || b.atualizadoEm.localeCompare(a.atualizadoEm));
  return { chamados: meus, naoLidos: meus.filter((c) => c.naoLido).length };
};
const papelDoSuporte = (role) => (role === "admin" ? "admin" : "treinador");

// Lista de chamados (personal: os dele; administração: todos, os que esperam resposta dela primeiro).
export function useSuporte() {
  const { role } = useAuth();
  const papel = papelDoSuporte(role);
  return useResource(() => demoListaSuporte(papel), async () => apiGet("/api/suporte"), [papel]);
}

// Quantos chamados têm novidade para quem olha (selo do menu). Confere de novo a cada minuto com a tela visível.
export function useSuporteResumo() {
  const { role, isDemo } = useAuth();
  const papel = papelDoSuporte(role);
  const r = useResource(() => ({ naoLidos: demoListaSuporte(papel).naoLidos }), async () => apiGet("/api/suporte?resumo=1"), [papel]);
  const { refetch } = r;
  useEffect(() => {
    if (isDemo) return undefined;
    return aCadaComAbaVisivel(refetch, 60000);
  }, [isDemo, refetch]);
  return r;
}

// Um chamado com a conversa. O cabeçalho confere de novo sozinho (a outra ponta pode resolver ou responder).
export function useSuporteChamado(id) {
  const { role, isDemo } = useAuth();
  const papel = papelDoSuporte(role);
  const r = useResource(
    () => {
      const c = chamadosDemo().find((x) => x.id === id && peloPapel(papel)(x));
      return c ? { chamado: vistoPor(c, papel), mensagens: c.mensagens } : null;
    },
    async () => apiGet(`/api/suporte?id=${encodeURIComponent(id)}`),
    [id, papel]
  );
  const { refetch } = r;
  useEffect(() => {
    if (isDemo) return undefined;
    return aCadaComAbaVisivel(refetch, 8000);
  }, [isDemo, refetch]);
  return r;
}

// Só as mensagens do chamado, no formato do Chat (a conversa se atualiza sozinha dentro do próprio Chat).
export function useSuporteMensagens(id) {
  const { role } = useAuth();
  const papel = papelDoSuporte(role);
  return useResource(
    () => (chamadosDemo().find((x) => x.id === id && peloPapel(papel)(x)) || { mensagens: [] }).mensagens,
    async () => (await apiGet(`/api/suporte?id=${encodeURIComponent(id)}`)).mensagens,
    [id, papel]
  );
}

export function useAbrirChamado() {
  const { isDemo } = useAuth();
  return useCallback(
    async ({ categoria, titulo, texto, rota }) => {
      if (isDemo) {
        const agora = new Date().toISOString();
        const novo = {
          id: "s" + Date.now(), categoria, titulo: titulo || texto.split("\n")[0].slice(0, 120), status: "aberto", ultimaMsgPor: "treinador", naoLidoAdmin: true, naoLidoTreinador: false,
          contexto: { plano: "ativo", alunosAtivos: 12, rota: rota || null }, treinador: { id: DEMO_TREINADOR_ID, nome: "Rafael Souza", marca: "Foco Rafa", email: "rafa@exemplo.com" }, criadoEm: agora, atualizadoEm: agora,
          mensagens: [{ id: "m" + Date.now(), remetente: "treinador", texto, enviadoEm: agora }],
        };
        chamadosDemo().push(novo);
        return { success: true, chamado: vistoPor(novo, "treinador") };
      }
      return apiPost("/api/suporte", { acao: "abrir", categoria, titulo, texto, rota });
    },
    [isDemo]
  );
}

export function useResponderChamado(id) {
  const { isDemo, role } = useAuth();
  return useCallback(
    async (texto) => {
      if (isDemo) {
        const c = chamadosDemo().find((x) => x.id === id);
        const autor = papelDoSuporte(role) === "admin" ? "admin" : "treinador";
        c.mensagens.push({ id: "m" + Date.now(), remetente: autor, texto, enviadoEm: new Date().toISOString() });
        Object.assign(c, { status: "aberto", ultimaMsgPor: autor, naoLidoAdmin: autor === "treinador", naoLidoTreinador: autor === "admin", atualizadoEm: new Date().toISOString() });
        return { success: true };
      }
      return apiPost("/api/suporte", { acao: "responder", id, texto });
    },
    [isDemo, role, id]
  );
}

export function useStatusChamado(id) {
  const { isDemo, role } = useAuth();
  return useCallback(
    async (status) => {
      if (isDemo) {
        const c = chamadosDemo().find((x) => x.id === id);
        c.status = status;
        if (status === "aberto") Object.assign(c, { ultimaMsgPor: papelDoSuporte(role) === "admin" ? "admin" : "treinador", naoLidoAdmin: role !== "admin" });
        return { success: true };
      }
      return apiPost("/api/suporte", { acao: "status", id, status });
    },
    [isDemo, role, id]
  );
}

export function useLerChamado(id) {
  const { isDemo, role } = useAuth();
  return useCallback(() => {
    if (isDemo) {
      const c = chamadosDemo().find((x) => x.id === id);
      if (c) c[papelDoSuporte(role) === "admin" ? "naoLidoAdmin" : "naoLidoTreinador"] = false;
      return Promise.resolve({ success: true });
    }
    return apiPost("/api/suporte", { acao: "ler", id });
  }, [isDemo, role, id]);
}

// Avisos do sino, no mesmo formato para os dois papéis: o aluno lê o feed, o treinador a caixa de entrada.
// Cada item já vem com o destino (para onde o toque leva) e "lido" reflete o que a pessoa acabou de abrir.
export function useAvisos() {
  const { role, isDemo } = useAuth();
  const ehTreinador = role === "treinador";
  const papel = ehTreinador ? "treinador" : "aluno";
  const r = useResource(
    ehTreinador ? demoCaixa.itens : demoNotificacoes,
    async () => (ehTreinador ? (await apiGet("/api/caixa")).itens : (await apiGet("/api/notificacoes")).notificacoes),
    [role]
  );
  const { refetch } = r;
  const [lidosAgora, setLidosAgora] = useState(() => new Set());

  // Chegou um aviso com o app aberto (push em primeiro plano): atualiza a lista e o contador.
  useEffect(() => {
    const atualizar = () => refetch();
    window.addEventListener("avisos:novo", atualizar);
    return () => window.removeEventListener("avisos:novo", atualizar);
  }, [refetch]);

  const itens = useMemo(
    () => (r.data || []).map((n) => ({ ...n, lido: !!n.lido || lidosAgora.has(n.id), destino: destinoDe(papel, n) })),
    [r.data, lidosAgora, papel]
  );
  const marcarLidas = useCallback(
    async (ids) => {
      const alvo = ids || (r.data || []).map((n) => n.id);
      setLidosAgora((atual) => new Set([...atual, ...alvo]));
      if (isDemo) return;
      try {
        await apiPost(ehTreinador ? "/api/caixa?acao=lidas" : "/api/notificacoes?acao=lidas", ids ? { ids } : {});
        refetch();
      } catch {
        /* o aviso continua aberto na tela; o servidor marca na próxima vez */
      }
    },
    [r.data, isDemo, ehTreinador, refetch]
  );
  return { ...r, itens, naoLidos: itens.filter((n) => !n.lido).length, marcarLidas, papel };
}

// Automações do personal: regras ligadas ou não e os textos (GET); salvar é um POST em /api/automacoes.
export function useAutomacoes() {
  return useResource(demoAutomacoes, async () => apiGet("/api/automacoes"), []);
}

// Dicas do personal. O personal lê tudo (as dicas com o alcance de cada uma, as sugestões prontas, o interruptor e os dias) e grava com
// `useAcaoDicas` ({ acao: 'criar' | 'editar' | 'apagar' | 'modelos', ... }); o aluno lê as que combinam com o nível e o objetivo dele.
export function useDicasPersonal() {
  return useResource(demoDicasPersonal, async () => apiGet("/api/dicas"), []);
}
export function useDicasAluno() {
  return useResource(demoDicasAluno, async () => apiGet("/api/dicas"), []);
}
export function useAcaoDicas() {
  const { isDemo } = useAuth();
  return useCallback(
    async (corpo) => {
      if (isDemo) return demoDicasAcao(corpo);
      return apiPost("/api/dicas", corpo);
    },
    [isDemo]
  );
}

// Diagnóstico do aluno (questionário de treino que alimenta a prescrição automática). O aluno lê e grava o próprio (`useSalvarDiagnostico`);
// o personal lê o diagnóstico de um aluno já traduzido em perfil, avisos e alternativas (`useDiagnosticoDoAluno`) e pode pedir que o aluno responda.
export function useDiagnosticoAluno() {
  return useResource(demoDiagnosticoAluno, async () => apiGet("/api/diagnostico"), []);
}
export function useSalvarDiagnostico() {
  const { isDemo } = useAuth();
  return useCallback(
    async (respostas) => {
      if (isDemo) return demoDiagnosticoSalvar(respostas);
      return apiPost("/api/diagnostico", { respostas });
    },
    [isDemo]
  );
}
export function useDiagnosticoDoAluno(alunoId) {
  const { isDemo } = useAuth();
  const r = useResource(() => demoDiagnosticoDoAluno(alunoId), async () => (alunoId ? apiGet(`/api/diagnostico?alunoId=${alunoId}`) : null), [alunoId]);
  const pedir = useCallback(async () => (isDemo ? { success: true, enviado: true } : apiPost("/api/diagnostico", { acao: "pedir", alunoId })), [isDemo, alunoId]);
  const pedirLiberacao = useCallback(async () => (isDemo ? { success: true, enviado: true } : apiPost("/api/diagnostico", { acao: "pedir-liberacao", alunoId })), [isDemo, alunoId]);
  return { ...r, pedir, pedirLiberacao };
}
// Testes pedidos ao aluno de consultoria online: o aluno vê os que pode fazer agora e manda os resultados (`useRegistrarPedidoDeTestes`);
// o personal vê a sugestão do sistema para o aluno e pode pedir, enviar o pedido que esperava o OK ou dispensar.
export function useTestesPedidosAluno() {
  return useResource(demoTestesPedidoAluno, async () => apiGet("/api/testes-pedidos"), []);
}
export function useRegistrarPedidoDeTestes() {
  const { isDemo } = useAuth();
  return useCallback(
    async (pedidoId, resultados, pulados) => (isDemo ? demoRegistrarPedido(resultados, pulados) : apiPost("/api/testes-pedidos", { acao: "registrar", pedidoId, resultados, pulados })),
    [isDemo]
  );
}
// Contabilidade do personal: as contas de cada forma de trabalhar (pessoa física, Simples, Lucro Presumido) e a renda que ele recebeu pelo app.
// `ajustes`: despesasPct, iss, contador e inss; no modo demonstração as contas usam os valores padrão.
export function useContabilidade(ajustes = {}) {
  const consulta = new URLSearchParams(Object.entries(ajustes).filter(([, v]) => v !== "" && v != null)).toString();
  return useResource(demoContabilidade, async () => apiGet(`/api/contabilidade${consulta ? `?${consulta}` : ""}`), [consulta], "contabilidade");
}

// Vendas avulsas do personal (aula avulsa e pacote de aulas): a lista com o saldo de cada pacote e o resumo em dinheiro.
export function useVendas() {
  return useResource(demoVendas, async () => apiGet("/api/vendas"), [], "vendas");
}
// Quem ainda não é aluno (compra aula, pacote ou faz avaliação avulsa).
export function useAvaliados() {
  return useResource(demoAvaliados, async () => apiGet("/api/avaliados"), [], "avaliados");
}
// criar, pagar, ajustar ({ id, delta: 1 | -1 }) e excluir uma venda.
export function useVendasAcoes() {
  const { isDemo } = useAuth();
  return useCallback(
    async (acao, corpo) => (isDemo ? demoVendasAcao(acao, corpo) : apiPost(acao === "criar" ? "/api/vendas" : `/api/vendas?acao=${acao}`, corpo)),
    [isDemo]
  );
}
// Avaliações físicas feitas em quem ainda não é aluno (de onde sai o relatório em PDF).
export function useAvaliacoesAvulsas() {
  return useResource(demoAvaliacoesAvulsas, async () => apiGet("/api/avaliacoes-avulsas"), [], "avaliacoes-avulsas");
}
// criar (devolve a avaliação já calculada) e excluir.
export function useAvaliacoesAvulsasAcoes() {
  const { isDemo } = useAuth();
  const criar = useCallback(async (corpo) => (isDemo ? demoAvaliacaoAvulsaCriar(corpo) : apiPost("/api/avaliacoes-avulsas", corpo)), [isDemo]);
  const excluir = useCallback(async (id) => (isDemo ? demoAvaliacaoAvulsaExcluir(id) : apiPost("/api/avaliacoes-avulsas?acao=excluir", { id })), [isDemo]);
  return { criar, excluir };
}
// salvar (cria, ou atualiza se vier id) e excluir a ficha de um avaliado.
export function useAvaliadosAcoes() {
  const { isDemo } = useAuth();
  const salvar = useCallback(async (corpo) => (isDemo ? demoAvaliadoSalvar(corpo) : apiPost("/api/avaliados", corpo)), [isDemo]);
  const excluir = useCallback(async (id) => (isDemo ? demoAvaliadoExcluir(id) : apiPost("/api/avaliados?acao=excluir", { id })), [isDemo]);
  return { salvar, excluir };
}
// Zonas de corrida (ritmo e FC) e VO2 máx. estimado. Personal: passa o alunoId (e pode salvar a referência manual); aluno: sem argumento.
export function useZonasCorrida(alunoId = null) {
  const { isDemo } = useAuth();
  const r = useResource(() => demoZonasCorrida(alunoId || "demo-1", { paraAluno: !alunoId }), async () => apiGet(alunoId ? `/api/zonas-corrida?alunoId=${alunoId}` : "/api/zonas-corrida"), [alunoId]);
  const salvar = useCallback(
    async (corpo) => {
      const res = isDemo ? demoSalvarReferenciaCorrida(alunoId, corpo) : await apiPost("/api/zonas-corrida", { ...corpo, alunoId });
      await r.refetch();
      return res;
    },
    [isDemo, alunoId, r.refetch]
  );
  return { ...r, salvar };
}
// O que o aluno correu de verdade (km por semana, ritmo e FC, plano cumprido, melhores marcas). Aluno: sem argumento; personal: passa o alunoId.
export function useDesempenhoCorrida(alunoId = null) {
  return useResource(demoDesempenhoCorrida, async () => apiGet(`/api/corrida?acao=desempenho${alunoId ? `&alunoId=${alunoId}` : ""}`), [alunoId]);
}
// Plano de corrida. Aluno: sem argumento (a semana liberada e o treino de hoje com as zonas). Personal: passa o alunoId (plano inteiro e ações).
// `rascunho`: o personal lê (e edita) o rascunho do plano em vez do plano ativo.
export function useCorrida(alunoId = null, { rascunho = false } = {}) {
  const { isDemo } = useAuth();
  const papel = alunoId ? "treinador" : "aluno";
  const r = useResource(() => demoCorrida(papel, rascunho), async () => apiGet(alunoId ? `/api/corrida?alunoId=${alunoId}${rascunho ? "&rascunho=1" : ""}` : "/api/corrida"), [alunoId, rascunho]);
  // Cada ação devolve o plano novo; a tela só pede a leitura de volta.
  const agir = useCallback(
    async (corpo) => {
      const res = isDemo ? (corpo.acao === "atribuir" ? demoAtribuirCorrida(corpo) : demoAcaoCorrida(corpo)) : await apiPost("/api/corrida", { ...corpo, alunoId });
      await r.refetch();
      return res;
    },
    [isDemo, alunoId, r.refetch]
  );
  // Edita uma semana ou um treino (do rascunho ou do plano ativo): o servidor refaz as contas e devolve o plano.
  const editar = useCallback((corpo) => agir({ ...corpo, rascunho: rascunho || undefined }), [agir, rascunho]);
  // Só o personal: a prévia do assistente, sem gravar.
  const gerar = useCallback(async (corpo) => (isDemo ? demoGerarCorrida(corpo) : apiPost("/api/corrida", { ...corpo, acao: "gerar", alunoId })), [isDemo, alunoId]);
  // Só o aluno: uma corrida digitada ou o arquivo do relógio ({ arquivo: base64, nome }).
  const registrar = useCallback(
    async (corpo) => {
      const res = isDemo ? demoRegistrarCorrida(corpo) : await apiPost("/api/corrida", { ...corpo, acao: corpo.arquivo ? "importar" : "registrar" });
      await r.refetch();
      return res;
    },
    [isDemo, r.refetch]
  );
  const exportar = useCallback(async (data) => (isDemo ? demoTcxCorrida() : apiGet(`/api/corrida?acao=exportar&data=${data}${alunoId ? `&alunoId=${alunoId}` : ""}`)), [isDemo, alunoId]);
  return { ...r, agir, editar, gerar, registrar, exportar };
}

// O plano que o sistema sugere para o aluno, a partir da anamnese de corrida, com o motivo de cada escolha (só o personal).
export function useSugestaoCorrida(alunoId) {
  return useResource(() => demoSugestaoCorrida(), async () => apiGet(`/api/corrida?acao=sugestao&alunoId=${alunoId}`), [alunoId]);
}

// Treinos e corridas dos alunos que o personal ainda não revisou (um toque: abrir a sessão ou só marcar que viu).
export function useRevisoes() {
  const { isDemo } = useAuth();
  const r = useResource(demoRevisoes, async () => apiGet("/api/revisoes"), []);
  const revisar = useCallback(
    async (corpo) => {
      const res = isDemo ? demoRevisar(corpo) : await apiPost("/api/revisoes", corpo);
      await r.refetch();
      return res;
    },
    [isDemo, r.refetch]
  );
  return { ...r, revisar };
}

// Marca sessões como vistas pelo personal (ao abrir uma sessão na ficha do aluno, por exemplo). Falhar não atrapalha: é só um aviso a menos na fila.
export function useMarcarRevisao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (tipo, id, como = "aberto") => {
      try {
        return isDemo ? demoRevisar({ itens: [{ tipo, id }] }) : await apiPost("/api/revisoes", { itens: [{ tipo, id }], como });
      } catch {
        return null;
      }
    },
    [isDemo]
  );
}

export function useTestesSugeridos(alunoId) {
  const { isDemo } = useAuth();
  const r = useResource(() => demoTestesSugeridos(alunoId), async () => (alunoId ? apiGet(`/api/testes-pedidos?alunoId=${alunoId}`) : null), [alunoId]);
  const agir = useCallback(
    async (corpo, demo) => {
      const res = isDemo ? demo() : await apiPost("/api/testes-pedidos", { ...corpo, alunoId });
      await r.refetch();
      return res;
    },
    [isDemo, alunoId, r.refetch]
  );
  const pedir = useCallback((testes) => agir({ acao: "pedir", testes }, () => demoPedirTestes(alunoId, testes)), [agir, alunoId]);
  const enviar = useCallback(() => agir({ acao: "enviar" }, () => ({ success: true })), [agir]);
  const dispensar = useCallback(() => agir({ acao: "dispensar" }, () => demoDispensarPedido(alunoId)), [agir, alunoId]);
  return { ...r, pedir, enviar, dispensar };
}
// Confere os treinos contra os cuidados do aluno e devolve as trocas sugeridas (o personal aplica ou desfaz). `regioes` vazio = nenhum cuidado;
// `undefined` = o servidor usa a ficha de saúde.
export function useAdaptarTreino(alunoId) {
  const { isDemo } = useAuth();
  return useCallback(
    async (dias, regioes) => {
      if (isDemo) return demoAdaptar(dias, regioes);
      return apiPost("/api/diagnostico", { acao: "adaptar", alunoId, dias: dias.map((d) => ({ exercicios: (d.exercicios || []).map((e) => ({ nome: e.nome })) })), ...(regioes ? { regioes } : {}) });
    },
    [isDemo, alunoId]
  );
}

// Assinatura do treinador (plano fixo): situação, valor, histórico de pagamentos e Pix da plataforma.
export function useAssinatura() {
  return useResource(demoAssinatura, async () => apiGet("/api/assinatura"), []);
}

// Configurações da plataforma (admin): a chave Pix que recebe a assinatura dos treinadores e as regras do plano (preço, teste, carência).
export function useAdminConfig() {
  return useResource(demoAdminConfig, async () => apiGet("/api/admin/config"), []);
}

// Financeiro da plataforma (admin): recebido no mês, vencimentos, atrasos e os últimos pagamentos.
export function useAdminFinanceiro() {
  return useResource(demoAdminFinanceiro, async () => apiGet("/api/admin/financeiro"), []);
}

// Pagamentos de um treinador (admin), com os estornos.
export function useAdminPagamentos(treinadorId) {
  return useResource(() => demoAdminPagamentos(treinadorId), async () => (await apiGet(`/api/admin/financeiro?treinadorId=${encodeURIComponent(treinadorId)}`)).pagamentos, [treinadorId]);
}

// Registro de ações da administração (admin): quem mexeu em quê e quando.
export function useAdminRegistro() {
  return useResource(demoAdminRegistro, async () => (await apiGet("/api/admin/auditoria")).registros, []);
}

// Erros do app e falhas de tarefas automáticas (admin).
export function useAdminErros() {
  return useResource(demoAdminErros, async () => (await apiGet("/api/admin/erros")).erros, []);
}

export function useNotificacoes() {
  return useResource(demoNotificacoes, async () => (await apiGet("/api/notificacoes")).notificacoes, []);
}

export function usePagamentos() {
  const { role } = useAuth();
  return useResource(
    role === "treinador" ? demoPendencias : demoPagamentos,
    async () => {
      const res = await apiGet("/api/pagamentos");
      return role === "treinador" ? res.pendencias : res.pagamentos;
    },
    [role]
  );
}

// Financeiro do treinador: pendências e últimos pagos.
export function useFinanceiro() {
  const rec = RECURSOS.financeiro();
  return useResource(
    { pendencias: demoPendencias, pagos: [], semCobranca: demoSemCobranca, resumo: { recebidoMes: 45000, aReceber: 67000, atrasado: 33000, qtdAtrasadas: 2, recebidoMesAnterior: 38000, vencendoDias: 7, mrr: 33000, ticketMedio: 16500, alunosComMensalidade: 2, alunosSemMensalidade: 1, alunosAtrasados: 2, inadimplenciaPct: 100 } },
    rec.busca,
    rec.deps,
    rec.nome
  );
}

// Pagamentos do aluno + chave Pix do treinador dele (tela Pagamentos).
export function usePagamentosAluno() {
  return useResource(
    { pagamentos: demoPagamentos, pix: null },
    async () => {
      const r = await apiGet("/api/pagamentos");
      return { pagamentos: r.pagamentos || [], pix: r.pix || null, bloqueio: r.bloqueio || null };
    },
    []
  );
}

// Números da semana do aluno logado (dias treinados, sequência, cardio, peso).
export function useResumo() {
  const rec = RECURSOS.resumo();
  return useResource(
    { semana: { diasTreinados: 2, datasTreinadas: [hojeLocal(-1), hojeLocal(-2)], series: 18, volumeKg: 5400, cardioSessoes: 1, cardioKcal: 320, cardioMinutos: 35, checkins: demoCheckinDiario(), diasSemanaAnterior: 3, volumeAnteriorKg: 5100 }, semanasSeguidas: 3, totalSessoes: 14, totalSessoes120d: 14, cardioXp: 297, peso: { atual: 78.4, anterior: 79.1 } },
    rec.busca,
    rec.deps,
    rec.nome
  );
}

// O mesmo resumo da semana, de um aluno qualquer (o treinador passa o alunoId; o aluno, nada).
export function useResumoDe(alunoId) {
  return useResource(
    { semana: { diasTreinados: 2, datasTreinadas: [hojeLocal(-1), hojeLocal(-2)], series: 18, volumeKg: 5400, cardioSessoes: 1, cardioKcal: 320, cardioMinutos: 35, diasSemanaAnterior: 3, volumeAnteriorKg: 5100 }, semanasSeguidas: 3, totalSessoes: 14, totalSessoes120d: 14, cardioXp: 297, peso: { atual: 78.4, anterior: 79.1 } },
    async () => apiGet(`/api/resumo${alunoId ? `?alunoId=${alunoId}` : ""}`),
    [alunoId]
  );
}

// Primeiros passos do treinador (calculado no servidor).
export function useChecklist() {
  return useResource(
    { identidade: false, pix: false, alunos: 0, convitesPendentes: 0, treinoAtribuido: false, cobranca: false, avaliacao: false, video: false },
    async () => apiGet("/api/checklist"),
    []
  );
}

// Sessões de cardio (com zonas, curva e esforço) e a meta da semana em minutos ativos.
export function useHRSessions(alunoId) {
  return useResource(
    demoHRSessions,
    async () => {
      const r = await apiGet(`/api/hr-sessions${alunoId ? `?alunoId=${alunoId}` : ""}`);
      return { sessoes: r.sessoes || [], semana: r.semana || null, perfil: r.perfil || null };
    },
    [alunoId]
  );
}

// Histórico de aulas: o personal vê as que deu (com pódio); o aluno vê as que fez (com a posição dele).
// `versao` muda quando uma aula termina, para recarregar.
export function useAulas(versao = 0, papel = "treinador") {
  const rec = RECURSOS.aulas(versao, papel);
  return useResource(papel === "aluno" ? demoAulasAluno : demoAulas, rec.busca, rec.deps, rec.nome);
}

export function useCurtir() {
  const { isDemo } = useAuth();
  return useCallback(
    async (notificacaoId) => {
      if (isDemo) return { curtido: true };
      return apiPost("/api/notificacoes/curtir", { notificacaoId });
    },
    [isDemo]
  );
}

// Check-in diário (energia, sono, humor, dor): o do aluno logado ou, com o alunoId, o de um aluno do personal.
export function useCheckinDiario(alunoId) {
  return useResource(demoCheckinDiario, async () => apiGet(`/api/checkin-diario${alunoId ? `?alunoId=${alunoId}` : ""}`), [alunoId]);
}

// Check-in rápido do aluno (hoje). Devolve o check-in diário atualizado, no mesmo formato de useCheckinDiario.
export function useSalvarCheckinDiario() {
  const { isDemo } = useAuth();
  return useCallback(
    async (corpo) => {
      if (isDemo) return demoSalvarCheckinDiario(corpo);
      return apiPost("/api/checkin-diario", corpo);
    },
    [isDemo]
  );
}

export function useEnviarCheckin() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) return { success: true };
      return apiPost("/api/checkin", payload);
    },
    [isDemo]
  );
}

// --- Unificação: admin + prescrição de treino ---

export function useAdminTreinadores() {
  return useResource(
    demoTreinadoresAdmin,
    async () => (await apiGet("/api/admin/treinadores")).treinadores,
    []
  );
}

export function useAdminStats() {
  const { isDemo } = useAuth();
  const [stats, setStats] = useState(isDemo ? demoAdminStats : null);
  useEffect(() => {
    if (isDemo) {
      setStats(demoAdminStats);
      return;
    }
    apiGet("/api/admin/treinadores").then((r) => setStats({ ...r.stats, funil: r.funil || [] })).catch(() => setStats(null));
  }, [isDemo]);
  return stats;
}

export function useInviteTreinador() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) return { success: true, link: "https://exemplo.com/link-demo" };
      return apiPost("/api/admin/invite-treinador", payload);
    },
    [isDemo]
  );
}

export function useExercicios() {
  return useResource(demoExercicios, async () => (await apiGet("/api/exercicios")).exercicios, []);
}

// Para trocar o exercício do dia: o personal usa a biblioteca dele; o aluno (se o personal liberou) recebe a mesma lista pelo treino dele.
export function useExerciciosParaTroca(comoAluno) {
  return useResource(demoExercicios, async () => (await apiGet(comoAluno ? "/api/treinos-atribuidos?acao=biblioteca-troca" : "/api/exercicios")).exercicios, [comoAluno]);
}

export function useTreinosTemplates() {
  return useResource(demoTreinosTemplates, async () => (await apiGet("/api/treinos-templates")).templates, []);
}

export function useDuplicarTemplate() {
  const { isDemo } = useAuth();
  return useCallback(
    async (id) => {
      if (isDemo) return { success: true };
      return apiPost(`/api/treinos-templates?duplicar=${id}`, {});
    },
    [isDemo]
  );
}

export function useTreinoAtribuido(alunoId) {
  const { isDemo, profile } = useAuth();
  // Só o aluno no próprio celular guarda a foto do treino (o personal atendendo na mesa não: o dono seria o personal).
  const dono = !isDemo && !alunoId && profile?.role === "aluno" ? profile?.aluno?.id || null : null;
  return useResource(
    demoTreinoAtual,
    async () => {
      try {
        const treino = treinoComMobilidadeEmCircuito((await apiGet(`/api/treinos-atribuidos${alunoId ? `?alunoId=${alunoId}` : ""}`)).treino);
        if (dono) treinoOffline.guardarTreino(dono, treino, hojeLocal());
        return treino;
      } catch (err) {
        // Sem rede no meio do treino (ou ao reabrir o app): usa a foto da última leitura em vez de uma tela de erro.
        const foto = dono && err?.status === 0 ? treinoOffline.lerTreino(dono, hojeLocal()) : null;
        if (foto) return foto;
        throw err;
      }
    },
    [alunoId]
  );
}

// Fila do treino sem sinal (ver lib/treinoOffline.js). `ativa` só para o aluno no próprio celular:
// no atendimento presencial o pedido leva o aluno atendido no cabeçalho, então a fila não se aplica.
export function useFilaTreino() {
  const { isDemo, profile, role } = useAuth();
  const dono = isDemo ? (role === "aluno" ? "demo-aluno" : null) : profile?.role === "aluno" ? profile?.aluno?.id || null : null;
  const [total, setTotal] = useState(() => (dono ? treinoOffline.quantos(dono) : 0));
  useEffect(() => {
    const atualizar = () => setTotal(dono ? treinoOffline.quantos(dono) : 0);
    atualizar();
    return treinoOffline.observar(atualizar);
  }, [dono]);
  const toast = useToast();
  const enviar = useCallback(
    () =>
      treinoOffline.enviar(
        dono,
        async (item) => {
          if (isDemo) return semRedeNaDemo();
          return apiPost(item.caminho, item.corpo);
        },
        ({ recusados, vencidos }) => {
          const n = recusados + vencidos;
          toast(n === 1 ? "Uma marcação do seu treino não pôde ser salva. Confira o histórico e refaça se faltar." : `${n} marcações do seu treino não puderam ser salvas. Confira o histórico e refaça se faltar.`);
          relatarErro(new Error(`fila de treino: ${recusados} recusada(s) pelo servidor, ${vencidos} vencida(s)`), { origem: "fila", area: "treino" });
        }
      ),
    [dono, isDemo, toast]
  );
  // Envia ao abrir, quando o sinal volta e a cada 20 s enquanto houver algo guardado.
  useEffect(() => {
    if (!dono) return undefined;
    if (treinoOffline.quantos(dono)) enviar();
    const aoVoltar = () => enviar();
    window.addEventListener("online", aoVoltar);
    const parar = aCadaComAbaVisivel(() => { if (treinoOffline.quantos(dono)) enviar(); }, 20000);
    return () => {
      window.removeEventListener("online", aoVoltar);
      parar();
    };
  }, [dono, enviar]);
  return {
    ativa: !!dono,
    total,
    enviar,
    quantos: () => (dono ? treinoOffline.quantos(dono) : 0),
    guardarSerie: (payload) => treinoOffline.adicionar(dono, "serie", "/api/treinos-atribuidos?acao=marcar-serie", payload),
    guardarConclusao: (exercicioId, extra = {}) => treinoOffline.adicionar(dono, "concluir", "/api/treinos-atribuidos?acao=concluir-exercicio", { exercicioId, ...extra }),
    marcado: () => (dono ? treinoOffline.marcado(dono) : { locais: {}, fechados: {} }),
    limpar: () => {
      treinoOffline.limpar(dono);
      treinoOffline.esquecerTreino(dono);
    },
  };
}

// Última sessão de cada exercício do aluno logado: { [nome]: { data, series } }.
export function useHistoricoTreino() {
  return useResource(demoHistoricoTreino, async () => {
    const r = await apiGet("/api/treinos-atribuidos?acao=historico");
    return { ultimas: r.ultimas || {}, sugestoes: r.sugestoes || {} };
  }, []);
}

// Na demonstração a rede também "cai": com o aparelho sem conexão, as gravações do treino falham como no app de verdade
// (é assim que o fluxo de teste mostra o treino sem sinal).
function semRedeNaDemo() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw Object.assign(new Error("Sem conexão com a internet. Confira o sinal e tente de novo."), { status: 0 });
}

export function useMarcarSerie() {
  const { isDemo } = useAuth();
  return useCallback(
    async (payload) => {
      if (isDemo) {
        semRedeNaDemo();
        return { success: true };
      }
      return apiPost("/api/treinos-atribuidos?acao=marcar-serie", payload);
    },
    [isDemo]
  );
}

// Encerra o exercício. `extra`: { parcial, feedback } (parcial = parou antes da última série).
export function useConcluirExercicio() {
  const { isDemo } = useAuth();
  return useCallback(
    async (exercicioId, extra = {}) => {
      if (isDemo) {
        semRedeNaDemo();
        return { success: true };
      }
      return apiPost("/api/treinos-atribuidos?acao=concluir-exercicio", { exercicioId, ...extra });
    },
    [isDemo]
  );
}

// Sessão de treino: abre ao começar a treinar e fecha no fim (ou quando o aluno encerra pela metade).
export function useSessaoTreino() {
  const { isDemo } = useAuth();
  // `checkin` (atendimento presencial): { energia, sono, dor, dorLocal, obs } de quem chegou para treinar.
  const iniciar = useCallback(async (checkin) => {
    if (isDemo) return { sessao: { id: "demo-sessao", iniciadaEm: new Date().toISOString(), checkin: checkin || null, registradaPor: "treinador" }, nova: true };
    return apiPost("/api/treino-sessoes?acao=iniciar", checkin ? { checkin } : {});
  }, [isDemo]);
  // `local` só serve ao modo demonstração (o servidor calcula tudo das séries gravadas).
  const finalizar = useCallback(
    async ({ esforco, comentario, local } = {}) => {
      if (isDemo) semRedeNaDemo();
      if (isDemo) return { sessao: { id: "demo-sessao", status: local?.completo ? "concluida" : "parcial", seriesFeitas: local?.series || 0, seriesPrevistas: local?.previstas || 0, exerciciosFeitos: local?.exercicios || 0, exerciciosPrevistos: local?.exerciciosPrevistos || 0, volumeKg: local?.volume || 0, duracaoSeg: local?.duracaoSeg || 0, esforco: esforco || null, comentario: comentario || null, xp: Math.min(250, 20 + 3 * (local?.series || 0) + (local?.completo ? 40 : 0)) }, exercicios: [] };
      return apiPost("/api/treino-sessoes?acao=finalizar", { esforco, comentario });
    },
    [isDemo]
  );
  // Finalizar sem registrar: apaga a sessão aberta (ou, com o id, o último treino registrado) e zera o dia.
  const descartar = useCallback(
    async (id) => {
      if (isDemo) return { success: true, descartada: true };
      return apiPost("/api/treino-sessoes?acao=descartar", id ? { id } : {});
    },
    [isDemo]
  );
  return { iniciar, finalizar, descartar };
}

// Testes físicos do atendimento presencial: { exercicios: [{ nome, unidade, series: [{ carga, reps, valor }], execucao, comentario }], observacao }.
export function useRegistrarTestes() {
  const { isDemo } = useAuth();
  return useCallback(
    async (corpo) => {
      if (isDemo) {
        const id = demoRegistrarTestes(corpo);
        return { sessao: { id, titulo: "Testes físicos", status: "concluida", registradaPor: "treinador" } };
      }
      return apiPost("/api/treino-sessoes?acao=testes", corpo);
    },
    [isDemo]
  );
}

// Histórico dos testes físicos, por teste: { testes: [{ nome, pontos: [{ sessaoId, data, series, execucao, comentario }] }], sessoes }.
// O aluno vê os dele; o personal passa o alunoId (ou, no atendimento, usa o aluno que está atendendo).
export function useTestesDoAluno(alunoId, versao = 0) {
  return useResource(demoTestes, async () => apiGet(`/api/treino-sessoes?testes=1${alunoId ? `&alunoId=${alunoId}` : ""}`), [alunoId, versao]);
}

// Onde cada resultado cai na tabela oficial de referência (por idade e sexo do aluno). `itens`: [{ nome, valor }].
// Teste sem tabela volta como { referencia: false }; o aluno só recebe se o personal deixou a regra ligada ({ oculto: true }).
export function useReferenciasTestes(alunoId, itens) {
  const chave = JSON.stringify(itens || []);
  return useResource(
    () => demoReferenciasTestes(itens || []),
    async () => ((itens || []).length ? apiGet(`/api/treino-sessoes?referencias=1${alunoId ? `&alunoId=${alunoId}` : ""}&itens=${encodeURIComponent(chave)}`) : { oculto: false, itens: [] }),
    [alunoId, chave]
  );
}

// Como foi o ciclo atual do aluno: aderência e se o próximo ciclo progride ou recomeça mais leve (renovação na montagem).
export function useCicloDoAluno(alunoId) {
  return useResource(() => demoCiclo(alunoId), async () => (alunoId ? apiGet(`/api/periodizacoes?acao=ciclo&alunoId=${alunoId}`) : null), [alunoId]);
}

// Ficha de saúde do aluno (só o personal dele): cuidados por região, liberação médica e situação do PAR-Q.
// `salvar` aceita { regioes?, liberacao?: { registrada, nota? }, dispensar? } e recarrega a ficha.
export function useSaude(alunoId) {
  const { isDemo } = useAuth();
  const r = useResource(() => demoSaude(alunoId), async () => (alunoId ? apiGet(`/api/saude?alunoId=${alunoId}`) : null), [alunoId]);
  const { refetch } = r;
  const salvar = useCallback(
    async (corpo) => {
      if (isDemo) demoSaudeSalvar(alunoId, corpo);
      else await apiPost("/api/saude", { alunoId, ...corpo });
      await refetch();
    },
    [isDemo, alunoId, refetch]
  );
  return { ...r, salvar };
}

// Estatísticas das sessões de treino (o treinador passa o alunoId). `versao` recarrega ao fechar uma sessão.
export function useTreinoSessoes(alunoId, versao = 0) {
  return useResource(demoTreinoSessoes, async () => apiGet(`/api/treino-sessoes${alunoId ? `?alunoId=${alunoId}` : ""}`), [alunoId, versao]);
}

// Detalhe de uma sessão: cada exercício com o feedback e as séries.
export function useDetalheSessao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (id, alunoId) => {
      if (isDemo) return demoSessaoDetalhe(id);
      return apiGet(`/api/treino-sessoes?id=${id}${alunoId ? `&alunoId=${alunoId}` : ""}`);
    },
    [isDemo]
  );
}

// Programa com vários dias: o aluno escolhe o dia ({ diaIndex }) ou avança para o próximo.
export function useTrocarDia() {
  const { isDemo } = useAuth();
  return useCallback(
    async (diaIndex) => {
      if (isDemo) return demoTrocarDia(diaIndex);
      return apiPost("/api/treinos-atribuidos?acao=trocar-dia", { diaIndex });
    },
    [isDemo]
  );
}

export function useProximoDia() {
  const { isDemo } = useAuth();
  return useCallback(async () => {
    if (isDemo) return demoTrocarDia(null);
    return apiPost("/api/treinos-atribuidos?acao=proximo-dia", {});
  }, [isDemo]);
}

// Começa uma nova sessão do mesmo treino (zera o progresso do dia).
export function useReiniciarTreino() {
  const { isDemo } = useAuth();
  return useCallback(async () => {
    if (isDemo) return { success: true };
    return apiPost("/api/treinos-atribuidos?acao=reiniciar", {});
  }, [isDemo]);
}

// Recado em vídeo do treinador: o aluno recebe os que valem para ele; o treinador, os que publicou.
export function useRecados() {
  return useResource(demoRecados, async () => apiGet("/api/recados"), []);
}

export function useRecadoAcoes() {
  const { isDemo } = useAuth();
  return {
    marcarVisto: useCallback(async (id) => (isDemo ? { success: true } : apiPost(`/api/recados?acao=visto&id=${encodeURIComponent(id)}`, {})), [isDemo]),
    linkDoArquivo: useCallback(async (id) => (isDemo ? { url: null } : apiGet(`/api/recados?acao=url&id=${encodeURIComponent(id)}`)), [isDemo]),
  };
}

export function useRevisoesVideo() {
  return useResource(demoRevisoesVideo, async () => (await apiGet("/api/revisoes-video")).revisoes, []);
}

export function useEnviarVideo() {
  const { isDemo } = useAuth();
  return useCallback(
    async (exercicioNome, videoPath, sessaoId) => {
      if (isDemo) return { success: true };
      return apiPost("/api/revisoes-video", { exercicioNome, videoPath, sessaoId });
    },
    [isDemo]
  );
}

export function useResolverRevisao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (id, status, comentario) => {
      if (isDemo) return { success: true };
      return apiPost("/api/revisoes-video?acao=resolver", { id, status, comentario });
    },
    [isDemo]
  );
}

// Ação genérica de escrita: no modo demonstração não chama a API.
// Uso: const post = useApiPost(); await post("/api/...", corpo);
export function useApiPost() {
  const { isDemo } = useAuth();
  return useCallback(
    async (path, body) => {
      if (isDemo) return { success: true, id: "demo", link: "https://exemplo.com/link-demo" };
      return apiPost(path, body);
    },
    [isDemo]
  );
}

// Calendário: tudo que acontece entre duas datas (AAAA-MM-DD). Personal: todos os alunos (ou um, com alunoId); aluno: o dele.
export function useAgenda(de, ate, alunoId = null, papel = "treinador") {
  const rec = RECURSOS.agenda(de, ate, alunoId, papel);
  return useResource(() => demoAgenda(de, ate, alunoId, papel), rec.busca, rec.deps, rec.nome);
}

// Quem está inscrito (e quem espera) em um evento com vagas. Só o personal.
export function useInscritosEvento(agendaId, ocorrencia) {
  return useResource(() => demoInscritos(agendaId, ocorrencia), async () => apiGet(`/api/agenda?inscritos=1&agendaId=${encodeURIComponent(agendaId)}&ocorrencia=${encodeURIComponent(ocorrencia)}`), [agendaId, ocorrencia]);
}

// Atendimentos agendados: criar, atualizar (status, horário...) e excluir.
export function useAgendaAcoes() {
  const { isDemo } = useAuth();
  return useCallback(
    async (acao, corpo) => {
      if (isDemo) {
        if (acao === "criar") demoAgendaCriada.push({ id: `demo-${Date.now()}`, titulo: corpo.titulo, inicio: String(corpo.inicioLocal || corpo.inicio).slice(0, 16), alunoId: corpo.alunoId || null, duracaoMin: corpo.duracaoMin || 60, repete: corpo.repete || "nenhuma", categoria: corpo.tipo || "atendimento", vagas: corpo.vagas || null, local: corpo.local || null, obs: corpo.obs || null, paraTodos: corpo.paraTodos === true || (corpo.paraTodos === undefined && !corpo.alunoId && (corpo.tipo === "evento" || corpo.tipo === "aula_grupo")) });
        if (acao === "excluir") { const i = demoAgendaCriada.findIndex((c) => c.id === corpo.id); if (i >= 0) demoAgendaCriada.splice(i, 1); }
        if (acao === "atualizar" && corpo.vagas !== undefined) demoVagasEditar(corpo.id, corpo.vagas);
        if (acao === "inscrever" || acao === "desistir" || acao === "remover") return demoVagasAplicar(acao, corpo);
        return { success: true };
      }
      return apiPost(`/api/agenda?acao=${acao}`, corpo);
    },
    [isDemo]
  );
}

// Faltas e reposições: as do aluno logado ou, para o personal, as de todos os alunos (ou de um, com alunoId).
export function useFaltas(alunoId = null) {
  return useResource(demoFaltas, async () => apiGet(`/api/faltas${alunoId ? `?alunoId=${alunoId}` : ""}`), [alunoId]);
}

// Falta e reposição: faltar (aluno), registrar, ajustar, repor e desfazer (personal).
export function useFaltasAcoes() {
  const { isDemo } = useAuth();
  return useCallback(
    async (acao, corpo) => {
      if (isDemo) return { success: true, tipo: "avisada", reposicaoAte: null };
      return apiPost(`/api/faltas?acao=${acao}`, corpo);
    },
    [isDemo]
  );
}

// Avisos de cuidado (aniversário, voltou a treinar, parabéns pela evolução): sugestões prontas que o personal envia em um toque.
// No modo demonstração a lista vive na memória, para a sugestão sumir assim que for tratada.
let cuidadosDemo = null;
const listaCuidadosDemo = () => (cuidadosDemo = cuidadosDemo || demoCuidados.map((c) => ({ ...c })));
export function useCuidados() {
  const { isDemo } = useAuth();
  const r = useResource(() => listaCuidadosDemo().slice(), async () => (await apiGet("/api/cuidados")).itens, []);
  const { refetch } = r;
  // acao: "enviar" (o app manda o aviso), "whatsapp" (só registra a conversa) ou "dispensar".
  const agir = useCallback(
    async (acao, item) => {
      if (isDemo) cuidadosDemo = listaCuidadosDemo().filter((c) => !(c.alunoId === item.alunoId && c.tipo === item.tipo && c.chave === item.chave));
      else await apiPost(`/api/cuidados?acao=${acao}`, { alunoId: item.alunoId, tipo: item.tipo, chave: item.chave });
      await refetch();
    },
    [isDemo, refetch]
  );
  return { ...r, agir };
}

// O que o sistema já preparou para o personal (acolhimento, retomada, marcos da meta, encaixe na agenda, dicas, renovar o ciclo).
// Como em Cuidados, no modo demonstração a lista vive na memória para a ação sumir assim que for tratada.
let assistenteDemo = null;
const listaAssistenteDemo = () => (assistenteDemo = assistenteDemo || demoAssistente.map((c) => ({ ...c })));
export function useAssistente() {
  const { isDemo } = useAuth();
  const r = useResource(() => ({ itens: listaAssistenteDemo().slice(), feitos7d: 4 }), async () => apiGet("/api/assistente"), []);
  const { refetch } = r;
  // acao: "enviar" (o app faz a ação), "whatsapp" (só registra a conversa) ou "dispensar".
  const agir = useCallback(
    async (acao, item) => {
      if (isDemo) assistenteDemo = listaAssistenteDemo().filter((c) => !(c.alunoId === item.alunoId && c.tipo === item.tipo && c.chave === item.chave));
      else await apiPost(`/api/assistente?acao=${acao}`, { alunoId: item.alunoId, tipo: item.tipo, chave: item.chave });
      await refetch();
    },
    [isDemo, refetch]
  );
  return { ...r, itens: r.data?.itens || [], feitos7d: r.data?.feitos7d || 0, agir };
}

// Registra que o personal falou com o aluno fora do app (WhatsApp, ligação). Alimenta o "último contato" da lista Atenção.
export function useRegistrarContato() {
  const { isDemo } = useAuth();
  return useCallback(
    async (alunoId, canal = "whatsapp", motivo) => {
      if (isDemo) {
        demoRegistrarContato(alunoId, motivo);
        return { success: true };
      }
      return apiPost("/api/contatos", { alunoId, canal, motivo });
    },
    [isDemo]
  );
}

// Prova de progresso: o que mudou desde o primeiro registro e desde o último (aluno logado, ou o aluno indicado para o personal).
export function useProgresso(alunoId) {
  return useResource(demoProgresso, async () => apiGet(`/api/progresso${alunoId ? `?alunoId=${alunoId}` : ""}`), [alunoId]);
}

export function useAvisarProgresso() {
  const { isDemo } = useAuth();
  return useCallback(async (alunoId) => (isDemo ? { success: true } : apiPost("/api/progresso?acao=avisar", { alunoId })), [isDemo]);
}

// Aceite dos combinados. Aluno: lê e confirma. Personal: vê se o aluno confirmou e pede que confirme.
let aceiteDemo = null;
export function useAceiteCombinados(alunoId = null) {
  const { isDemo } = useAuth();
  const r = useResource(() => (aceiteDemo = aceiteDemo || demoAceiteInicial()), async () => apiGet(`/api/combinados${alunoId ? `?alunoId=${alunoId}` : ""}`), [alunoId]);
  const { refetch } = r;
  const aceitar = useCallback(
    async (hash) => {
      if (isDemo) aceiteDemo = { ...(aceiteDemo || demoAceiteInicial()), aceito: true, pendente: false, desatualizado: false, em: new Date().toISOString() };
      else await apiPost("/api/combinados", { hash });
      await refetch();
    },
    [isDemo, refetch]
  );
  const pedir = useCallback(async (id) => (isDemo ? { success: true } : apiPost("/api/combinados?acao=pedir", { alunoId: id })), [isDemo]);
  return { ...r, aceitar, pedir };
}

// Presença do dia: quem treinou (automático, do treino, cardio, aula e atendimento) e quem o personal marcou à mão.
// `mapa`: { [alunoId]: { origem, origens, manual } } já com o toque do personal aplicado na hora (sem esperar o servidor).
export function usePresenca(dia) {
  const { isDemo } = useAuth();
  const r = useResource(() => demoPresenca(dia), async () => apiGet(`/api/presenca?dia=${dia}`), [dia]);
  const { refetch, data } = r;
  const [otimista, setOtimista] = useState({}); // alunoId -> true/false enquanto o servidor não confirma
  useEffect(() => setOtimista({}), [dia]);

  const mapa = useMemo(() => {
    const m = Object.fromEntries((data?.presentes || []).map((p) => [p.alunoId, p]));
    for (const [id, marcado] of Object.entries(otimista)) {
      const atual = m[id];
      if (marcado) m[id] = atual ? { ...atual, manual: true, origens: atual.origens.includes("manual") ? atual.origens : [...atual.origens, "manual"] } : { alunoId: id, origem: "manual", origens: ["manual"], manual: true };
      else if (atual) {
        const origens = atual.origens.filter((o) => o !== "manual");
        if (origens.length) m[id] = { ...atual, manual: false, origens, origem: origens[0] };
        else delete m[id];
      }
    }
    return m;
  }, [data, otimista]);

  const marcar = useCallback(
    async (alunoId, presente) => {
      setOtimista((o) => ({ ...o, [alunoId]: presente }));
      try {
        if (isDemo) demoManuais[dia] = { ...(demoManuais[dia] || {}), [alunoId]: presente };
        else await apiPost("/api/presenca", { alunoId, dia, presente });
        await refetch();
      } catch (err) {
        setOtimista((o) => {
          const n = { ...o };
          delete n[alunoId];
          return n;
        });
        throw err;
      }
    },
    [isDemo, dia, refetch]
  );
  return { ...r, mapa, marcar };
}

// ---------- Periodização e ajustes da semana ----------

// Recomendação para o perfil do aluno: periodização indicada, alternativas, semanas e treinos da biblioteca que combinam.
export function useRecomendacao() {
  const { isDemo } = useAuth();
  return useCallback(
    async (perfil) => {
      if (isDemo) return demoRecomendar(perfil);
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(perfil || {})) {
        if (v === undefined || v === null || v === "" || v === false) continue;
        qs.set(k, Array.isArray(v) ? v.join(",") : v === true ? "1" : String(v));
      }
      return apiGet(`/api/periodizacoes?acao=recomendar&${qs.toString()}`);
    },
    [isDemo]
  );
}

// O treino montado do zero para o perfil do aluno, com as variáveis de um toque do personal (divisão, volume, tempo, ênfase, variar).
export function useTreinoMontado() {
  const { isDemo } = useAuth();
  return useCallback(
    async (perfil, ajustes = {}) => {
      if (isDemo) return demoMontarTreino(perfil, ajustes);
      const qs = new URLSearchParams({ acao: "montar" });
      for (const [k, v] of Object.entries(perfil || {})) {
        if (v === undefined || v === null || v === "" || v === false) continue;
        qs.set(k, Array.isArray(v) ? v.join(",") : v === true ? "1" : String(v));
      }
      if (ajustes.divisao) qs.set("divisao", ajustes.divisao);
      if (ajustes.volume) qs.set("mvolume", ajustes.volume);
      if (ajustes.minutos) qs.set("mminutos", String(ajustes.minutos));
      if (ajustes.enfase) qs.set("enfase", ajustes.enfase.join(",")); // vazio: o personal tirou a ênfase
      if (ajustes.variar) qs.set("variar", String(ajustes.variar));
      return apiGet(`/api/periodizacoes?${qs.toString()}`);
    },
    [isDemo]
  );
}

// As semanas de um tipo de periodização com as variáveis do personal aplicadas: { semanas, avisos }.
export function useSemanasDoModelo() {
  const { isDemo } = useAuth();
  return useCallback(
    async (modelo, semanas, variaveis = {}) => {
      if (isDemo) return demoSemanasDoModelo(modelo, semanas, variaveis);
      const qs = new URLSearchParams({ acao: "semanas", modelo });
      if (semanas) qs.set("semanas", semanas);
      for (const [k, v] of Object.entries(variaveis || {})) if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
      const r = await apiGet(`/api/periodizacoes?${qs.toString()}`);
      return { semanas: r.semanas, avisos: r.avisos || [] };
    },
    [isDemo]
  );
}

// Todos os tipos de periodização, agrupados por família, cada um com a explicação (para o personal escolher).
export function useCatalogoPeriodizacao() {
  return useResource(DEMO_CATALOGO, async () => apiGet("/api/periodizacoes"), []);
}

// Mobilidade, alongamento e cardio que o sistema sugere para o aluno (objetivo, nível, idade, cuidados e dor relatada).
export function useComplementosSugeridos() {
  const { isDemo } = useAuth();
  return useCallback(
    async (params) => {
      if (isDemo) return demoComplementos({ ...params, restricoes: Array.isArray(params?.restricoes) ? params.restricoes.join(",") : params?.restricoes });
      const qs = new URLSearchParams({ acao: "complementos" });
      for (const [k, v] of Object.entries(params || {})) {
        if (v === undefined || v === null || v === "" || v === false) continue;
        qs.set(k, Array.isArray(v) ? v.join(",") : v === true ? "1" : String(v));
      }
      return apiGet(`/api/periodizacoes?${qs.toString()}`);
    },
    [isDemo]
  );
}

// Sugestão de métodos avançados (dropset, super-set, rest-pause...) para o perfil do aluno.
export function useMetodosSugeridos() {
  const { isDemo } = useAuth();
  return useCallback(
    async (params) => {
      if (isDemo) return sugerirMetodosDemo(params || {});
      const qs = new URLSearchParams({ acao: "metodos" });
      for (const [k, v] of Object.entries(params || {})) {
        if (v === undefined || v === null || v === "" || v === false) continue;
        qs.set(k, Array.isArray(v) ? v.join(",") : v === true ? "1" : String(v));
      }
      return apiGet(`/api/periodizacoes?${qs.toString()}`);
    },
    [isDemo]
  );
}

// Itens que o personal precisa olhar nos treinos (cargas, dor, ciclo). Com alunoId, só os daquele aluno.
export function useAjustes(alunoId = null) {
  return useResource(() => demoAjustes(alunoId), async () => apiGet(`/api/ajustes${alunoId ? `?alunoId=${alunoId}` : ""}`), [alunoId]);
}

export function useAjustesResumo() {
  return useResource(() => { const r = demoAjustes(); return { pendentes: r.pendentes, avisos: r.avisos }; }, async () => apiGet("/api/ajustes?resumo=1"), []);
}

export function useAjustesAcoes() {
  const { isDemo } = useAuth();
  const enviar = useCallback(async (acao, body) => (isDemo ? demoAjustesAplicar(acao, body) : apiPost(`/api/ajustes?acao=${acao}`, body || {})), [isDemo]);
  return {
    aprovar: useCallback((body) => enviar("aprovar", body), [enviar]),
    aprovarTudo: useCallback((body) => enviar("aprovar-tudo", body), [enviar]),
    dispensar: useCallback((body) => enviar("dispensar", body), [enviar]),
    trocar: useCallback((body) => enviar("trocar", body), [enviar]),
    alternativas: useCallback(async (nome) => (isDemo ? demoAlternativas : (await apiGet(`/api/ajustes?acao=alternativas&nome=${encodeURIComponent(nome)}`)).alternativas), [isDemo]),
  };
}

// Aluno: renova o treino de hoje (novo dia da fila e/ou nova semana da periodização) quando ainda não foi começado.
export function useSincronizarTreino() {
  const { isDemo } = useAuth();
  return useCallback(async () => (isDemo ? { success: true, mudou: false } : apiPost("/api/treinos-atribuidos?acao=sincronizar", {})), [isDemo]);
}

// Aluno: versão curta (cerca de 20 minutos) do treino de hoje.
export function useVersaoCurta() {
  const { isDemo } = useAuth();
  return useCallback(async () => (isDemo ? demoVersaoCurta(true) : apiPost("/api/treinos-atribuidos?acao=versao-curta", {})), [isDemo]);
}
