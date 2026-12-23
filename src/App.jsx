import React, { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { Spinner } from "./components/ui";
import { ToastProvider, useToast } from "./components/Toast";
import { getMessaging, onMessage } from "firebase/messaging";
import { firebaseApp, FIREBASE_CONFIGURED } from "./lib/firebase";
import { caminhoInterno } from "./lib/avisos";
import { TreinoAlunoProvider } from "./context/TreinoAluno";
import { apiGet } from "./lib/api";
import { demoAlunos } from "./lib/demoData";
import { AulaGlobaisAluno } from "./components/aula/AulaGlobais";

import Login from "./pages/Login";
import Confirmando from "./pages/Confirmando";
import DefinirSenha from "./pages/DefinirSenha";
const Termo = lazy(() => import("./pages/aluno/Termo"));
const BoasVindas = lazy(() => import("./pages/BoasVindas"));
const Privacidade = lazy(() => import("./pages/Privacidade"));
const Comecar = lazy(() => import("./pages/Comecar"));
const CadastroAluno = lazy(() => import("./pages/CadastroAluno"));
const AguardandoAprovacao = lazy(() => import("./pages/aluno/AguardandoAprovacao"));
const Recibo = lazy(() => import("./pages/Recibo"));
const Laudo = lazy(() => import("./pages/Laudo"));

const AlunoLayout = lazy(() => import("./pages/aluno/AlunoLayout"));
const Feed = lazy(() => import("./pages/aluno/Feed"));
const Avisos = lazy(() => import("./pages/aluno/Avisos"));
const DicasAluno = lazy(() => import("./pages/aluno/Dicas"));
const DiagnosticoAluno = lazy(() => import("./pages/aluno/Diagnostico"));
const TestesPedidos = lazy(() => import("./pages/aluno/Testes"));
const Avaliacao = lazy(() => import("./pages/aluno/Avaliacao"));
const Relatorio = lazy(() => import("./pages/aluno/Relatorio"));
const Checkin = lazy(() => import("./pages/aluno/Checkin"));
const Cardio = lazy(() => import("./pages/aluno/Cardio"));
const CorridaAluno = lazy(() => import("./pages/aluno/Corrida"));
const Treino = lazy(() => import("./pages/aluno/Treino"));
const Sessao = lazy(() => import("./pages/aluno/Sessao"));
const TreinoExercicio = lazy(() => import("./pages/aluno/TreinoExercicio"));
const Pagamentos = lazy(() => import("./pages/aluno/Pagamentos"));
const Mensagens = lazy(() => import("./pages/aluno/Mensagens"));
const PerfilAluno = lazy(() => import("./pages/aluno/Perfil"));
const TutorialAluno = lazy(() => import("./pages/aluno/Tutorial"));

const TreinadorLayout = lazy(() => import("./pages/treinador/TreinadorLayout"));
const Inicio = lazy(() => import("./pages/treinador/Inicio"));
const Comunidade = lazy(() => import("./pages/treinador/Comunidade"));
const ComunidadeNovo = lazy(() => import("./pages/treinador/ComunidadeNovo"));
const MinhaPagina = lazy(() => import("./pages/treinador/MinhaPagina"));
const PaginaPublica = lazy(() => import("./pages/PaginaPublica"));
const PaginaPlano = lazy(() => import("./components/vendas/PaginaPlano"));
const CardioTreinador = lazy(() => import("./pages/treinador/Cardio"));
const Treinos = lazy(() => import("./pages/treinador/Treinos"));
const AlunoDetalhe = lazy(() => import("./pages/treinador/AlunoDetalhe"));
const MensagensAluno = lazy(() => import("./pages/treinador/MensagensAluno"));
const SuporteLista = lazy(() => import("./pages/suporte/SuporteLista"));
const SuporteChamado = lazy(() => import("./pages/suporte/SuporteChamado"));
const GerarPlano = lazy(() => import("./pages/treinador/GerarPlano"));
const GerarCorrida = lazy(() => import("./pages/treinador/GerarCorrida"));
const RelatorioAluno = lazy(() => import("./pages/treinador/RelatorioAluno"));
const Videos = lazy(() => import("./pages/treinador/Videos"));
const Recados = lazy(() => import("./pages/treinador/Recados"));
const Financeiro = lazy(() => import("./pages/treinador/Financeiro"));
const Notificacao = lazy(() => import("./pages/treinador/Notificacao"));
const Comunicar = lazy(() => import("./pages/treinador/Comunicar"));
const DicasAlunos = lazy(() => import("./pages/treinador/DicasAlunos"));
const Caixa = lazy(() => import("./pages/treinador/Caixa"));
const Automacoes = lazy(() => import("./pages/treinador/Automacoes"));
const Combinados = lazy(() => import("./pages/treinador/Combinados"));
const Retencao = lazy(() => import("./pages/treinador/Retencao"));
const ConvidarAlunos = lazy(() => import("./pages/treinador/ConvidarAlunos"));
const Plano = lazy(() => import("./pages/treinador/Plano"));
const Contabilidade = lazy(() => import("./pages/treinador/Contabilidade"));
const Vender = lazy(() => import("./pages/treinador/Vender"));
const AvaliacaoAvulsa = lazy(() => import("./pages/treinador/AvaliacaoAvulsa"));
const ModelosAvaliacao = lazy(() => import("./pages/treinador/ModelosAvaliacao"));
const PublicarRelatorio = lazy(() => import("./pages/treinador/PublicarRelatorio"));
const PerfilTreinador = lazy(() => import("./pages/treinador/Perfil"));
const Atendimento = lazy(() => import("./pages/treinador/Atendimento"));
const Agenda = lazy(() => import("./pages/Agenda"));
const Ajustes = lazy(() => import("./pages/treinador/Ajustes"));
const Atencao = lazy(() => import("./pages/treinador/Atencao"));
const Preparado = lazy(() => import("./pages/treinador/Preparado"));
const Mais = lazy(() => import("./pages/treinador/Mais"));
const TutorialTreinador = lazy(() => import("./pages/treinador/Tutorial"));
const SessaoAtendimento = lazy(() => import("./pages/treinador/Atendimento").then((m) => ({ default: m.SessaoAtendimento })));
const SessaoTestes = lazy(() => import("./pages/treinador/Atendimento").then((m) => ({ default: m.SessaoTestes })));

const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminTreinadores = lazy(() => import("./pages/admin/AdminTreinadores"));
const AdminFaturamento = lazy(() => import("./pages/admin/AdminFaturamento"));
const AdminBiblioteca = lazy(() => import("./pages/admin/AdminBiblioteca"));
const AdminConfiguracoes = lazy(() => import("./pages/admin/AdminConfiguracoes"));
const AdminMais = lazy(() => import("./pages/admin/AdminMais"));
const AdminRegistro = lazy(() => import("./pages/admin/AdminRegistro"));
const AdminTutorial = lazy(() => import("./pages/admin/AdminTutorial"));

function RequireRole({ role, children }) {
  const { role: currentRole, loading, precisaDefinirSenha, profile, isDemo } = useAuth();
  const { pathname, search } = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  // Sem sessão (ex.: tocou num aviso com o login vencido): vai ao login e volta para o destino depois de entrar.
  if (!currentRole) return <Navigate to={`/?ir=${encodeURIComponent(pathname + search)}`} replace />;
  if (currentRole !== role) return <Navigate to="/" replace />;
  // Aluno que se cadastrou sozinho e espera o personal aprovar: só vê a tela de espera (o servidor também recusa o resto).
  if (role === "aluno" && !isDemo && profile?.aguardando) return <AguardandoAprovacao />;
  // Entrou pelo link do convite e ainda não tem senha: cria agora.
  if (precisaDefinirSenha) return <Navigate to="/definir-senha" replace />;
  // Aluno só entra no app depois do questionário de saúde e do termo (LGPD).
  if (role === "aluno" && !isDemo && profile?.aluno?.termoAceito === false) return <Navigate to="/termo" replace />;
  return children;
}

// Ao trocar de tela a página volta ao topo (antes a nova tela abria na posição
// de rolagem da anterior).
function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// As telas de aluno, treinador e admin são carregadas sob demanda (lazy): sem
// uma fronteira <Suspense> acima delas o React derruba o app inteiro.
function TelaCarregando() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size={24} color="rgb(var(--c-marca))" />
    </div>
  );
}

// Tocar num aviso abre o app com ?para=aluno|treinador. Se o aparelho estiver conectado em outra
// conta (ex.: a de administração), explica em vez de abrir uma tela que não é a do aviso.
// Áreas para onde um aviso pode abrir o app (a administração recebe os avisos do suporte).
const RAIZES_DE_AVISO = ["/aluno", "/treinador", "/admin"];
const NOME_PAPEL = { aluno: "aluno", treinador: "treinador", admin: "administração" };
function AvisoContaErrada() {
  const { role, profile, logout } = useAuth();
  const { search } = useLocation();
  const [para, setPara] = React.useState(() => window.sessionStorage.getItem("aviso:para"));
  React.useEffect(() => {
    const p = new URLSearchParams(search).get("para");
    if (p === "aluno" || p === "treinador" || p === "admin") {
      window.sessionStorage.setItem("aviso:para", p);
      setPara(p);
    }
  }, [search]);
  if (!para || !profile || !role || role === para) return null;
  const sair = async () => {
    window.sessionStorage.removeItem("aviso:para");
    await logout();
    window.location.assign("/");
  };
  return (
    <div role="alert" className="fixed top-0 inset-x-0 z-[80] bg-ink text-white px-4 py-3 text-[0.8125rem] leading-snug flex items-center gap-3 shadow-lg">
      <div className="flex-1">Esse aviso era para a conta de {NOME_PAPEL[para]}, mas este aparelho está na conta de {NOME_PAPEL[role]}.</div>
      <button onClick={sair} className="font-extrabold underline flex-shrink-0 min-h-[44px]">Trocar de conta</button>
      <button onClick={() => { window.sessionStorage.removeItem("aviso:para"); setPara(null); }} aria-label="Fechar" className="min-h-[44px] px-2 flex-shrink-0">✕</button>
    </div>
  );
}

// Aviso que chega com o app em uso: o service worker pede para abrir o destino e, com a tela aberta,
// o Firebase entrega a mensagem aqui (o celular não mostra nada nesse caso), então mostramos um aviso com botão.
function OuvirPush() {
  const navigate = useNavigate();
  const toast = useToast();
  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return undefined;
    const aoMensagem = (e) => {
      const destino = e.data && e.data.type === "abrir-destino" ? caminhoInterno(e.data.destino, RAIZES_DE_AVISO) : null;
      if (destino) navigate(destino);
    };
    navigator.serviceWorker.addEventListener("message", aoMensagem);
    return () => navigator.serviceWorker.removeEventListener("message", aoMensagem);
  }, [navigate]);
  React.useEffect(() => {
    if (!FIREBASE_CONFIGURED || typeof Notification === "undefined" || Notification.permission !== "granted") return undefined;
    let parar = () => {};
    try {
      parar = onMessage(getMessaging(firebaseApp), (payload) => {
        const n = payload.notification || {};
        const destino = caminhoInterno(payload.data && payload.data.destino, RAIZES_DE_AVISO);
        window.dispatchEvent(new Event("avisos:novo"));
        toast([n.title, n.body].filter(Boolean).join(": ") || "Novo aviso", "ok", destino ? { rotulo: "Abrir", onClick: () => navigate(destino) } : null);
      });
    } catch {
      /* sem suporte a mensagens neste navegador */
    }
    return () => parar();
  }, [navigate, toast]);
  return null;
}

// Treino de musculação em tela cheia: a faixa do treino ao vivo (bracelete) fica visível no topo.
function SessaoComBarra() {
  return (
    <>
      <Sessao />
      <AulaGlobaisAluno topo />
    </>
  );
}

// Só no modo demonstração (sem Firebase ou VITE_ENABLE_DEMO): telas que precisam de login real para aparecer.
const MODO_DEMO = !FIREBASE_CONFIGURED || import.meta.env.VITE_ENABLE_DEMO === "true";

// Contexto do bracelete do aluno atendido, montado uma vez para todas as telas do personal. Só trabalha dentro de um atendimento
// (/treinador/atendimento/:id ou /atendimento/:id/treino); nas outras telas fica parado.
function BraceleteDoAtendimento() {
  const { pathname } = useLocation();
  const { isDemo } = useAuth();
  const achou = pathname.match(/^\/(?:treinador\/)?atendimento\/([^/]+)/);
  const alunoId = achou ? decodeURIComponent(achou[1]) : null;
  const [aluno, setAluno] = useState(null);
  useEffect(() => {
    setAluno(null);
    if (!alunoId) return undefined;
    if (isDemo) {
      setAluno(demoAlunos.find((a) => a.id === alunoId) || null);
      return undefined;
    }
    let cancelado = false;
    apiGet("/api/alunos")
      .then((r) => !cancelado && setAluno((r.alunos || []).find((a) => a.id === alunoId) || null))
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [alunoId, isDemo]);
  return (
    <TreinoAlunoProvider somenteAtendimento atendimento={alunoId ? { alunoId, aluno } : null}>
      <Outlet />
    </TreinoAlunoProvider>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<TelaCarregando />}>
    <ScrollToTop />
    <AvisoContaErrada />
    <OuvirPush />
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/confirmando" element={<Confirmando />} />
      <Route path="/definir-senha" element={<DefinirSenha />} />
      <Route path="/termo" element={<Termo />} />
      <Route path="/boas-vindas" element={<BoasVindas />} />
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/comecar" element={<Comecar />} />
      <Route path="/cadastro-aluno" element={<CadastroAluno />} />
      {MODO_DEMO && <Route path="/demo-aguardando" element={<AguardandoAprovacao demoAluno={{ nome: "Paula Mendes", email: "paula@exemplo.com", marca: "Ana Fit", treinadorNome: "Ana Souza", treinadorWhatsapp: "11912345678" }} />} />}
      <Route path="/t/:slug" element={<PaginaPublica />} />
      <Route path="/t/:slug/plano/:id" element={<PaginaPlano />} />

      {/* O treino ao vivo do aluno mora acima do treino de musculação e das abas: não desliga ao trocar de tela. */}
      <Route
        element={
          <RequireRole role="aluno">
            <TreinoAlunoProvider>
              <Outlet />
            </TreinoAlunoProvider>
          </RequireRole>
        }
      >
      <Route path="/sessao" element={<SessaoComBarra />} />
      <Route
        path="/aluno"
        element={
          <RequireRole role="aluno">
            <AlunoLayout />
          </RequireRole>
        }
      >
        <Route index element={<Feed />} />
        <Route path="avisos" element={<Avisos />} />
        <Route path="dicas" element={<DicasAluno />} />
        <Route path="diagnostico" element={<DiagnosticoAluno />} />
        <Route path="testes" element={<TestesPedidos />} />
        <Route path="recibo/:id" element={<Recibo />} />
        <Route path="laudo/:id" element={<Laudo />} />
        <Route path="avaliacao" element={<Avaliacao />} />
        <Route path="avaliacao/relatorio/:periodoId" element={<Relatorio />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="cardio" element={<Cardio />} />
        <Route path="corrida" element={<CorridaAluno />} />
        <Route path="treino" element={<Treino />} />
        <Route path="treino/exercicio/:exercicioId" element={<TreinoExercicio />} />
        <Route path="pagamentos" element={<Pagamentos />} />
        <Route path="mensagens" element={<Mensagens />} />
        <Route path="agenda" element={<Agenda papel="aluno" />} />
        <Route path="perfil" element={<PerfilAluno />} />
        <Route path="tutorial" element={<TutorialAluno />} />
      </Route>
      </Route>

      {/* O bracelete do aluno atendido vive acima da central do atendimento e do treino em tela cheia: conectado numa, continua na outra. */}
      <Route
        element={
          <RequireRole role="treinador">
            <BraceleteDoAtendimento />
          </RequireRole>
        }
      >
      {/* Atendimento presencial: o treino do aluno lançado pelo personal, em tela cheia como o do aluno. */}
      <Route
        path="/atendimento/:alunoId/treino"
        element={
          <RequireRole role="treinador">
            <SessaoAtendimento />
          </RequireRole>
        }
      />

      {/* Testes do atendimento: só os exercícios escolhidos, um a um, com vídeo. */}
      <Route
        path="/atendimento/:alunoId/testes"
        element={
          <RequireRole role="treinador">
            <SessaoTestes />
          </RequireRole>
        }
      />

      <Route
        path="/treinador"
        element={
          <RequireRole role="treinador">
            <TreinadorLayout />
          </RequireRole>
        }
      >
        <Route index element={<Inicio />} />
        <Route path="alunos" element={<Comunidade />} />
        <Route path="alunos/novo" element={<ComunidadeNovo />} />
        <Route path="pagina" element={<MinhaPagina />} />
        <Route path="comunidade" element={<Navigate to="/treinador/alunos" replace />} />
        <Route path="comunidade/novo" element={<Navigate to="/treinador/alunos/novo" replace />} />
        <Route path="cardio" element={<CardioTreinador />} />
        <Route path="treinos" element={<Treinos />} />
        <Route path="alunos/:alunoId" element={<AlunoDetalhe />} />
        <Route path="alunos/:alunoId/mensagens" element={<MensagensAluno />} />
        <Route path="atendimento/:alunoId" element={<Atendimento />} />
        <Route path="agenda" element={<Agenda papel="treinador" />} />
        <Route path="ajustes" element={<Ajustes />} />
        <Route path="atencao" element={<Atencao />} />
        <Route path="preparado" element={<Preparado />} />
        <Route path="mais" element={<Mais />} />
        <Route path="suporte" element={<SuporteLista papel="treinador" />} />
        <Route path="suporte/:id" element={<SuporteChamado papel="treinador" />} />
        <Route path="tutorial" element={<TutorialTreinador />} />
        <Route path="alunos/:alunoId/gerar-plano" element={<GerarPlano />} />
        <Route path="alunos/:alunoId/gerar-corrida" element={<GerarCorrida />} />
        <Route path="alunos/:alunoId/relatorio" element={<RelatorioAluno />} />
        <Route path="alunos/:alunoId/laudo/:id" element={<Laudo />} />
        <Route path="videos" element={<Videos />} />
        <Route path="recados" element={<Recados />} />
        <Route path="financeiro" element={<Financeiro />} />
        <Route path="notificacao" element={<Notificacao />} />
        <Route path="comunicar" element={<Comunicar />} />
        <Route path="dicas" element={<DicasAlunos />} />
        <Route path="recibo/:id" element={<Recibo />} />
        <Route path="caixa" element={<Caixa />} />
        <Route path="automacoes" element={<Automacoes />} />
        <Route path="combinados" element={<Combinados />} />
        <Route path="retencao" element={<Retencao />} />
        <Route path="convidar" element={<ConvidarAlunos />} />
        <Route path="plano" element={<Plano />} />
        <Route path="contabilidade" element={<Contabilidade />} />
        <Route path="vender" element={<Vender />} />
        <Route path="avaliacao-avulsa" element={<AvaliacaoAvulsa />} />
        <Route path="modelos" element={<ModelosAvaliacao />} />
        <Route path="publicar-relatorio" element={<PublicarRelatorio />} />
        <Route path="perfil" element={<PerfilTreinador />} />
      </Route>
      </Route>

      <Route
        path="/admin"
        element={
          <RequireRole role="admin">
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="treinadores" element={<AdminTreinadores />} />
        <Route path="faturamento" element={<AdminFaturamento />} />
        <Route path="biblioteca" element={<AdminBiblioteca />} />
        <Route path="configuracoes" element={<AdminConfiguracoes />} />
        <Route path="mais" element={<AdminMais />} />
        <Route path="registro" element={<AdminRegistro />} />
        <Route path="tutorial" element={<AdminTutorial />} />
        <Route path="suporte" element={<SuporteLista papel="admin" />} />
        <Route path="suporte/:id" element={<SuporteChamado papel="admin" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}

// Evita a tela em branco quando algum componente quebra: mostra uma saída.
class ErrorBoundary extends React.Component {
  state = { erro: false, atualizou: false };
  static getDerivedStateFromError(erro) {
    // Depois de uma versão nova, uma aba que já estava aberta pede um arquivo antigo que não existe mais: não é defeito, só falta recarregar.
    const msg = String((erro && erro.message) || "");
    return { erro: true, atualizou: /dynamically imported module|Importing a module script failed|Loading chunk|Unexpected token '<'/i.test(msg) };
  }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-7 text-center">
        <div className="font-display font-bold text-lg">{this.state.atualizou ? "O app foi atualizado" : "Algo deu errado"}</div>
        <div className="text-[0.78125rem] text-muted">{this.state.atualizou ? "Toque em recarregar para abrir a versão nova." : "Tente recarregar a página. Se continuar, avise seu treinador."}</div>
        <button onClick={() => window.location.assign("/")} className="bg-green text-onGreen font-extrabold text-[0.8125rem] px-6 py-3 rounded-[14px]">
          Recarregar
        </button>
      </div>
    );
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
