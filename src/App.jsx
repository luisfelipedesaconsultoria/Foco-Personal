import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { Spinner } from "./components/ui";
import { ToastProvider } from "./components/Toast";

import Login from "./pages/Login";
import Confirmando from "./pages/Confirmando";

const AlunoLayout = lazy(() => import("./pages/aluno/AlunoLayout"));
const Feed = lazy(() => import("./pages/aluno/Feed"));
const Avaliacao = lazy(() => import("./pages/aluno/Avaliacao"));
const Relatorio = lazy(() => import("./pages/aluno/Relatorio"));
const Checkin = lazy(() => import("./pages/aluno/Checkin"));
const Cardio = lazy(() => import("./pages/aluno/Cardio"));
const Treino = lazy(() => import("./pages/aluno/Treino"));
const TreinoExercicio = lazy(() => import("./pages/aluno/TreinoExercicio"));
const Pagamentos = lazy(() => import("./pages/aluno/Pagamentos"));
const PerfilAluno = lazy(() => import("./pages/aluno/Perfil"));

const TreinadorLayout = lazy(() => import("./pages/treinador/TreinadorLayout"));
const Inicio = lazy(() => import("./pages/treinador/Inicio"));
const Comunidade = lazy(() => import("./pages/treinador/Comunidade"));
const ComunidadeNovo = lazy(() => import("./pages/treinador/ComunidadeNovo"));
const CardioTreinador = lazy(() => import("./pages/treinador/Cardio"));
const Treinos = lazy(() => import("./pages/treinador/Treinos"));
const AlunoDetalhe = lazy(() => import("./pages/treinador/AlunoDetalhe"));
const GerarPlano = lazy(() => import("./pages/treinador/GerarPlano"));
const Videos = lazy(() => import("./pages/treinador/Videos"));
const Financeiro = lazy(() => import("./pages/treinador/Financeiro"));
const Notificacao = lazy(() => import("./pages/treinador/Notificacao"));
const PublicarRelatorio = lazy(() => import("./pages/treinador/PublicarRelatorio"));
const PerfilTreinador = lazy(() => import("./pages/treinador/Perfil"));

const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminTreinadores = lazy(() => import("./pages/admin/AdminTreinadores"));
const AdminFaturamento = lazy(() => import("./pages/admin/AdminFaturamento"));
const AdminBiblioteca = lazy(() => import("./pages/admin/AdminBiblioteca"));
const AdminConfiguracoes = lazy(() => import("./pages/admin/AdminConfiguracoes"));

function RequireRole({ role, children }) {
  const { role: currentRole, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="#31E17A" />
      </div>
    );
  }
  if (currentRole !== role) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/confirmando" element={<Confirmando />} />

      <Route
        path="/aluno"
        element={
          <RequireRole role="aluno">
            <AlunoLayout />
          </RequireRole>
        }
      >
        <Route index element={<Feed />} />
        <Route path="avaliacao" element={<Avaliacao />} />
        <Route path="avaliacao/relatorio/:periodoId" element={<Relatorio />} />
        <Route path="checkin" element={<Checkin />} />
        <Route path="cardio" element={<Cardio />} />
        <Route path="treino" element={<Treino />} />
        <Route path="treino/exercicio/:exercicioId" element={<TreinoExercicio />} />
        <Route path="pagamentos" element={<Pagamentos />} />
        <Route path="perfil" element={<PerfilAluno />} />
      </Route>

      <Route
        path="/treinador"
        element={
          <RequireRole role="treinador">
            <TreinadorLayout />
          </RequireRole>
        }
      >
        <Route index element={<Inicio />} />
        <Route path="comunidade" element={<Comunidade />} />
        <Route path="comunidade/novo" element={<ComunidadeNovo />} />
        <Route path="cardio" element={<CardioTreinador />} />
        <Route path="treinos" element={<Treinos />} />
        <Route path="alunos/:alunoId" element={<AlunoDetalhe />} />
        <Route path="alunos/:alunoId/gerar-plano" element={<GerarPlano />} />
        <Route path="videos" element={<Videos />} />
        <Route path="financeiro" element={<Financeiro />} />
        <Route path="notificacao" element={<Notificacao />} />
        <Route path="publicar-relatorio" element={<PublicarRelatorio />} />
        <Route path="perfil" element={<PerfilTreinador />} />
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
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Evita a tela em branco quando algum componente quebra: mostra uma saída.
class ErrorBoundary extends React.Component {
  state = { erro: false };
  static getDerivedStateFromError() {
    return { erro: true };
  }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-7 text-center">
        <div className="font-display font-bold text-lg">Algo deu errado</div>
        <div className="text-[12.5px] text-muted">Tente recarregar a página. Se continuar, avise seu treinador.</div>
        <button onClick={() => window.location.assign("/")} className="bg-green text-[#04140A] font-extrabold text-[13px] px-6 py-3 rounded-2xl">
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
