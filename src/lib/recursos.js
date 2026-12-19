// As leituras de lista que usam a memória de src/lib/cacheDados.js. Cada recurso diz seu nome, seus parâmetros e como buscar:
// o hook (useData.js) e o aquecimento ao toque usam a MESMA definição, então falam da mesma entrada da memória.
// Só entra aqui leitura de lista/painel. Treino do dia, sessão, chat e tudo que vira formulário ficam de fora (ver cacheDados.js).
import { auth } from "./firebase";
import { alunoEmAtendimento } from "./atendimento";
import { apiGet } from "./api";
import { chaveDe, geracaoAtual, guardar, ler } from "./cacheDados";

// De quem é a leitura: o usuário logado e o aluno que o personal está atendendo (o cabeçalho X-Aluno-Id muda a resposta).
export const donoAtual = () => `${auth?.currentUser?.uid || ""}|${alunoEmAtendimento() || ""}`;

export const RECURSOS = {
  alunos: () => ({ nome: "alunos", deps: [], busca: async () => (await apiGet("/api/alunos")).alunos }),
  resumo: () => ({ nome: "resumo", deps: [], busca: async () => apiGet("/api/resumo") }),
  financeiro: () => ({
    nome: "financeiro",
    deps: [],
    busca: async () => {
      const r = await apiGet("/api/pagamentos");
      return { pendencias: r.pendencias || [], pagos: r.pagos || [], resumo: r.resumo || null };
    },
  }),
  aulas: (versao, papel) => ({ nome: "aulas", deps: [versao, papel], busca: async () => apiGet("/api/aulas") }),
  agenda: (de, ate, alunoId, papel) => ({
    nome: "agenda",
    deps: [de, ate, alunoId, papel],
    busca: async () => apiGet(`/api/agenda?de=${de}&ate=${ate}${alunoId ? `&alunoId=${alunoId}` : ""}`),
  }),
};

// Começa a ler ao encostar o dedo (antes do clique): quando a tela abre, o dado já está na memória ou a leitura já está a caminho
// (a mesma leitura em andamento é compartilhada por apiGet). Falha aqui é silenciosa: a tela lê de novo ao abrir.
export function aquecer(recurso) {
  const chave = chaveDe(donoAtual(), recurso.nome, recurso.deps);
  if (!chave || ler(chave)) return;
  const g = geracaoAtual();
  recurso.busca().then((d) => guardar(chave, d, g)).catch(() => {});
}
