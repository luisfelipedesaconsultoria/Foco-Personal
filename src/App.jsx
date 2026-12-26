import React, { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Navigate, Outlet, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { Spinner } from "./components/ui";
import { ToastProvider, useToast } from "./components/Toast";
import { VERSAO, haVersaoNova, emTelaOcupada } from "./lib/versao";
import { aCadaComAbaVisivel } from "./lib/relogioVisivel";
import { criarMemoriaDeRolagem, restaurarRolagem } from "./lib/rolagem";
import { MODO_DEMO } from "./lib/modoDemo";
import ErrorBoundary from "./components/ErrorBoundary";
import { instalarCapturaDeErros } from "./lib/erros";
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
// Vitrine de componentes: só existe no servidor de desenvolvimento (some do pacote publicado).
const Componentes = import.meta.env.DEV ? lazy(() => import("./pages/dev/Componentes")) : null;
const BoasVindas = lazy(() => import("./pages/BoasVindas"));
const DemoEntrada = lazy(() => import("./pages/DemoEntrada"));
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
const MeusVideos = lazy(() => import("./pages/aluno/MeusVideos"));
const DiagnosticoAluno = lazy(() => import("./pages/aluno/Diagnostico"));
const TestesPedidos = lazy(() => import("./pages/aluno/Testes"));
const Avaliacao = lazy(() => import("./pages/aluno/Avaliacao"));
const Relatorio = lazy(() => import("./pages/aluno/Relatorio"));
const Checkin = lazy(() => import("./pages/aluno/Checkin"));
const Cardio = lazy(() => import("./pages/aluno/Cardio"));
const CorridaAluno = lazy(() => import("./pages/aluno/Corrida"));
const Treino = lazy(() => import("./pages/aluno/Treino"));
const Sessao = lazy(() => import("./pages/aluno/Sessao"));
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
const MensagensEAvisos = lazy(() => import("./pages/treinador/MensagensEAvisos"));
const Regras = lazy(() => import("./pages/treinador/Regras"));
const MensagensAluno = lazy(() => import("./pages/treinador/MensagensAluno"));
const SuporteLista = lazy(() => import("./pages/suporte/SuporteLista"));
const SuporteChamado = lazy(() => import("./pages/suporte/SuporteChamado"));
const GerarPlano = lazy(() => import("./pages/treinador/GerarPlano"));
const GerarCorrida = lazy(() => import("./pages/treinador/GerarCorrida"));
const RelatorioAluno = lazy(() => import("./pages/treinador/RelatorioAluno"));
const ResultadosPersonal = lazy(() => import("./pages/treinador/Resultados"));
const ResultadosAluno = lazy(() => import("./pages/aluno/Resultados"));
const Financeiro = lazy(() => import("./pages/treinador/Financeiro"));
const ConvidarAlunos = lazy(() => import("./pages/treinador/ConvidarAlunos"));
const Plano = lazy(() => import("./pages/treinador/Plano"));
const Contabilidade = lazy(() => import("./pages/treinador/Contabilidade"));
const Vender = lazy(() => import("./pages/treinador/Vender"));
const AvaliacaoAvulsa = lazy(() => import("./pages/treinador/AvaliacaoAvulsa"));
const ModelosAvaliacao = lazy(() => import("./pages/treinador/ModelosAvaliacao"));
const PerfilTreinador = lazy(() => import("./pages/treinador/Perfil"));
const Atendimento = lazy(() => import("./pages/treinador/Atendimento"));
const Agenda = lazy(() => import("./pages/Agenda"));
const Ajustes = lazy(() => import("./pages/treinador/Ajustes"));
const Preparado = lazy(() => import("./pages/treinador/Preparado"));
const Negocio = lazy(() => import("./pages/treinador/Negocio"));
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

// Rotas antigas (links de push, e-mails e atalhos salvos) continuam abrindo: levam ao novo lugar e mantêm os parâmetros que vieram junto.
function Para({ to }) {
  const { search } = useLocation();
  const [caminho, destino = ""] = to.split("?");
  const p = new URLSearchParams(destino);
  new URLSearchParams(search).forEach((v, k) => { if (!p.has(k)) p.set(k, v); });
  const q = p.toString();
  return <Navigate to={q ? `${caminho}?${q}` : caminho} replace />;
}

function RequireRole({ role, children }) {
  const { role: currentRole, loading, precisaDefinirSenha, profile, isDemo } = useAuth();
  const { pathname, search } = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--cor-marca))" />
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

// Tela nova abre no topo (antes abria na posição de rolagem da anterior). Voltar (botão do aparelho ou voltar do app) retoma o ponto
// em que a pessoa estava, mesmo que a lista ainda esteja carregando.
function ScrollToTop() {
  const { pathname, key } = useLocation();
  const tipo = useNavigationType();
  const memoria = React.useRef(criarMemoriaDeRolagem());
  const atual = React.useRef({ chave: key, y: 0, pathname });
  React.useEffect(() => {
    const aoRolar = () => { atual.current.y = window.scrollY; };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);
  React.useLayoutEffect(() => {
    const anterior = atual.current;
    if (anterior.chave === key) return undefined;
    memoria.current.guardar(anterior.chave, anterior.y);
    atual.current = { chave: key, y: 0, pathname };
    const alvo = tipo === "POP" ? memoria.current.ler(key) : null;
    if (alvo != null && alvo > 0) {
      const cancelar = restaurarRolagem({ alvo, rolar: (y) => { window.scrollTo(0, y); return window.scrollY; } });
      const parar = () => cancelar();
      window.addEventListener("touchstart", parar, { once: true, passive: true });
      window.addEventListener("wheel", parar, { once: true, passive: true });
      return () => {
        parar();
        window.removeEventListener("touchstart", parar);
        window.removeEventListener("wheel", parar);
      };
    }
    // Trocar só a aba (?aba=) na mesma tela não rola; tela diferente abre no topo.
    if (anterior.pathname !== pathname || tipo === "POP") window.scrollTo(0, 0);
    return undefined;
  }, [key, pathname, tipo]);
  return null;
}

// As telas de aluno, treinador e admin são carregadas sob demanda (lazy): sem
// uma fronteira <Suspense> acima delas o React derruba o app inteiro.
function TelaCarregando() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size={24} color="rgb(var(--cor-marca))" />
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
    <div role="alert" className="fixed top-0 inset-x-0 z-[80] bg-texto text-white px-4 py-3 text-apoio leading-snug flex items-center gap-3 shadow-flutuante">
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
    // O módulo de mensagens só é baixado quando há permissão de aviso (quem nunca ativou não paga esse peso na abertura).
    let parar = () => {};
    let saiu = false;
    import("firebase/messaging").then(({ getMessaging, onMessage }) => {
      if (saiu) return;
      parar = onMessage(getMessaging(firebaseApp), (payload) => {
        const n = payload.notification || {};
        const destino = caminhoInterno(payload.data && payload.data.destino, RAIZES_DE_AVISO);
        window.dispatchEvent(new Event("avisos:novo"));
        toast([n.title, n.body].filter(Boolean).join(": ") || "Novo aviso", "ok", destino ? { rotulo: "Abrir", onClick: () => navigate(destino) } : null);
      });
    }).catch(() => {
      /* sem suporte a mensagens neste navegador */
    });
    return () => {
      saiu = true;
      parar();
    };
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

// Demonstração pública (lib/modoDemo.js): telas que precisam de login real para aparecer.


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

// Versão nova publicada: ao voltar ao app (e de meia em meia hora) confere /versao.json e OFERECE atualizar. Nunca recarrega sozinho
// e espera quando a pessoa está no meio de um treino, aula ou atendimento.
function AvisoVersaoNova() {
  const toast = useToast();
  const { pathname } = useLocation();
  const caminho = React.useRef(pathname);
  caminho.current = pathname;
  React.useEffect(() => {
    if (!import.meta.env.PROD) return undefined;
    let avisada = false;
    const conferir = async () => {
      if (avisada || document.visibilityState !== "visible" || emTelaOcupada(caminho.current)) return;
      try {
        const r = await fetch(`/versao.json?_=${Date.now()}`, { cache: "no-store" });
        if (!r.ok) return;
        if (haVersaoNova(VERSAO, await r.json())) {
          avisada = true;
          toast("Há uma versão nova do app.", "ok", { rotulo: "Atualizar", onClick: () => window.location.reload() });
        }
      } catch {
        /* sem rede: confere na próxima */
      }
    };
    const aoVoltar = () => conferir();
    document.addEventListener("visibilitychange", aoVoltar);
    const pararRelogio = aCadaComAbaVisivel(conferir, 30 * 60 * 1000);
    navigator.serviceWorker?.getRegistration?.().then((reg) => reg && reg.update().catch(() => {}));
    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
      pararRelogio();
    };
  }, [toast]);
  return null;
}

function AppRoutes() {
  return (
    <Suspense fallback={<TelaCarregando />}>
    <ScrollToTop />
    <AvisoContaErrada />
    <OuvirPush />
    <AvisoVersaoNova />
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/confirmando" element={<Confirmando />} />
      <Route path="/definir-senha" element={<DefinirSenha />} />
      <Route path="/termo" element={<Termo />} />
      <Route path="/boas-vindas" element={<BoasVindas />} />
      <Route path="/demo" element={<DemoEntrada />} />
      <Route path="/privacidade" element={<Privacidade />} />
      {Componentes && <Route path="/dev/componentes" element={<Componentes />} />}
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
        <Route path="videos" element={<MeusVideos />} />
        <Route path="diagnostico" element={<DiagnosticoAluno />} />
        <Route path="testes" element={<TestesPedidos />} />
        <Route path="recibo/:id" element={<Recibo />} />
        <Route path="laudo/:id" element={<Laudo />} />
        <Route path="avaliacao" element={<Avaliacao />} />
        <Route path="avaliacao/relatorio/:periodoId" element={<Relatorio />} />
        <Route path="resultados" element={<ResultadosAluno />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="cardio" element={<Cardio />} />
        <Route path="corrida" element={<CorridaAluno />} />
        <Route path="treino" element={<Treino />} />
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
        {/* Endereços antigos (avisos já enviados, favoritos): a Atenção virou a fila da Hoje e a Mais virou Negócio. */}
        <Route path="atencao" element={<Navigate to="/treinador?fila=1" replace />} />
        <Route path="preparado" element={<Preparado />} />
        <Route path="negocio" element={<Negocio />} />
        <Route path="mais" element={<Navigate to="/treinador/negocio" replace />} />
        <Route path="mensagens" element={<MensagensEAvisos />} />
        <Route path="regras" element={<Regras />} />
        <Route path="suporte" element={<SuporteLista papel="treinador" />} />
        <Route path="suporte/:id" element={<SuporteChamado papel="treinador" />} />
        <Route path="tutorial" element={<TutorialTreinador />} />
        <Route path="alunos/:alunoId/gerar-plano" element={<GerarPlano />} />
        <Route path="alunos/:alunoId/gerar-corrida" element={<GerarCorrida />} />
        <Route path="alunos/:alunoId/relatorio" element={<RelatorioAluno />} />
        <Route path="alunos/:alunoId/resultados" element={<ResultadosPersonal />} />
        <Route path="alunos/:alunoId/laudo/:id" element={<Laudo />} />
        <Route path="videos" element={<Para to="/treinador/mensagens?tipo=videos" />} />
        <Route path="recados" element={<Para to="/treinador/mensagens?aba=enviar&formato=video" />} />
        <Route path="financeiro" element={<Financeiro />} />
        <Route path="notificacao" element={<Para to="/treinador/mensagens?aba=enviar&formato=aviso" />} />
        <Route path="comunicar" element={<Para to="/treinador/mensagens" />} />
        <Route path="dicas" element={<Para to="/treinador/mensagens?aba=enviar&formato=dica" />} />
        <Route path="recibo/:id" element={<Recibo />} />
        <Route path="caixa" element={<Para to="/treinador/mensagens" />} />
        <Route path="automacoes" element={<Para to="/treinador/regras?aba=avisos" />} />
        <Route path="combinados" element={<Para to="/treinador/regras" />} />
        <Route path="retencao" element={<Navigate to="/treinador/negocio?sumindo=1" replace />} />
        <Route path="convidar" element={<ConvidarAlunos />} />
        <Route path="plano" element={<Plano />} />
        <Route path="contabilidade" element={<Contabilidade />} />
        <Route path="vender" element={<Vender />} />
        <Route path="avaliacao-avulsa" element={<AvaliacaoAvulsa />} />
        <Route path="modelos" element={<ModelosAvaliacao />} />
        <Route path="publicar-relatorio" element={<Para to="/treinador/mensagens?aba=enviar&formato=relatorio" />} />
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

instalarCapturaDeErros();

export default function App() {
  return (
    <ErrorBoundary area="app">
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
