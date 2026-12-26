// Pré-carrega as telas mais usadas quando o app fica ocioso, para o toque no menu abrir a tela na hora
// (sem o "carregando" de uma tela baixada sob demanda). Os imports repetem os de App.jsx: o navegador baixa cada
// pedaço uma vez só.
const TELAS = {
  aluno: [
    () => import("../pages/aluno/Treino"),
    () => import("../pages/aluno/Sessao"),
    () => import("../pages/aluno/Avaliacao"),
    () => import("../pages/aluno/Perfil"),
    () => import("../pages/Agenda"),
    () => import("../pages/aluno/Checkin"),
  ],
  treinador: [
    () => import("../pages/treinador/Comunidade"),
    () => import("../pages/treinador/Negocio"),
    () => import("../pages/treinador/MensagensEAvisos"),
    () => import("../pages/treinador/AlunoDetalhe"),
    () => import("../pages/treinador/Atendimento"),
    () => import("../pages/Agenda"),
    () => import("../pages/treinador/Financeiro"),
  ],
};

let feito = {};
export function precarregar(papel) {
  if (feito[papel] || !TELAS[papel]) return;
  feito[papel] = true;
  const rodar = () => TELAS[papel].forEach((carregar, i) => setTimeout(() => carregar().catch(() => {}), i * 250));
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(rodar, { timeout: 4000 });
  else setTimeout(rodar, 1500);
}
