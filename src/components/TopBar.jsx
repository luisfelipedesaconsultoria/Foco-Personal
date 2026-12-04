import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sheet, Logo, OutlineButton } from "./ui";
import { useCaixa, useNotificacoes } from "../hooks/useData";
import { IconBell } from "../icons";
import { demoAluno } from "../lib/demoData";
import RedefinirSenha from "./RedefinirSenha";
import { ESCALAS, escalaAtual, salvarEscala } from "../lib/escalaTexto";
import { MODOS_TEMA, modoSalvo, salvarTema } from "../lib/tema";
import { useAuth } from "../hooks/useAuth";
import { Avatar } from "./ui";

const ROTULO_PAPEL = { aluno: "Aluno", treinador: "Treinador", admin: "Administração" };

// Sino com contador. Aluno: avisos novos desde a última vez que abriu a tela de avisos.
// Treinador: itens não lidos da caixa de entrada.
const chaveVisto = (uid) => `avisos:visto:${uid || "x"}`;
export const marcarAvisosVistos = (uid) => {
  try {
    window.localStorage.setItem(chaveVisto(uid), String(Date.now()));
  } catch {
    /* sem armazenamento */
  }
};
function Sino({ para, contagem }) {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate(para)} aria-label={contagem > 0 ? `Avisos, ${contagem} novos` : "Avisos"} className="relative w-11 h-11 flex items-center justify-center text-muted rounded-full">
      <IconBell size={20} />
      {contagem > 0 && <span className="absolute top-1.5 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-coral text-white text-[0.625rem] font-extrabold flex items-center justify-center">{contagem > 9 ? "9+" : contagem}</span>}
    </button>
  );
}
function SinoAluno({ uid }) {
  useLocation(); // relê o "visto" ao trocar de tela
  const { data } = useNotificacoes();
  let visto = 0;
  try {
    visto = Number(window.localStorage.getItem(chaveVisto(uid)) || 0);
  } catch {
    visto = 0;
  }
  const novos = (data || []).filter((n) => new Date(n.enviadoEm).getTime() > visto && !n.lido).length;
  return <Sino para="/aluno/avisos" contagem={novos} />;
}
function SinoTreinador() {
  const { data } = useCaixa();
  return <Sino para="/treinador/caixa" contagem={data?.naoLidos || 0} />;
}

// Barra superior igual nos três papéis: marca à esquerda e menu da conta à
// direita (tamanho do texto, redefinir senha, sair). Substitui o botão de sair
// solto no canto, que se sobrepunha ao título das telas.
export default function TopBar({ papel, onSair }) {
  const [aberto, setAberto] = useState(false);
  const [escala, setEscala] = useState(escalaAtual);
  const [modoTema, setModoTema] = useState(modoSalvo);
  const { firebaseUser, profile, isDemo } = useAuth();
  const alunoPerfil = profile?.aluno || (isDemo ? demoAluno : null);
  const navigate = useNavigate();
  const nome = profile?.treinador?.nome || profile?.aluno?.nome || ROTULO_PAPEL[papel] || "Foco";
  const fotoUrl = profile?.treinador?.fotoUrl || profile?.aluno?.fotoUrl || profile?.admin?.fotoUrl || null;
  const iniciais = String(nome).trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "F";

  const escolher = (v) => {
    salvarEscala(v);
    setEscala(v);
  };

  return (
    <>
      <header className="nao-imprimir sticky top-0 z-30 flex items-center justify-between gap-2 pl-[18px] pr-[10px] h-14 bg-bg/90 backdrop-blur border-b border-line">
        {papel === "aluno" ? (
          // O aluno vê sempre quem é o personal dele: foto e nome fixos na barra.
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar initials={String(alunoPerfil?.treinadorNome || "P").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase()} src={alunoPerfil?.treinadorFotoUrl} size={34} />
            <div className="min-w-0 leading-tight">
              <div className="font-display font-bold text-[0.875rem] truncate">{alunoPerfil?.treinadorNome || alunoPerfil?.marca || "Seu personal"}</div>
              <div className="text-[0.6875rem] text-muted truncate">Seu personal</div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 min-w-0">
            <Logo size={30} />
            {papel === "admin" && <span className="text-[0.75rem] font-bold text-muted">· {ROTULO_PAPEL[papel]}</span>}
          </div>
        )}
        <div className="flex items-center flex-shrink-0">
          {papel === "aluno" && <span className="text-[0.625rem] font-extrabold tracking-[0.1em] text-muted mr-1 whitespace-nowrap">FOCO PERSONAL</span>}
          {papel === "aluno" && <SinoAluno uid={firebaseUser?.uid} />}
          {papel === "treinador" && <SinoTreinador />}
          <button onClick={() => setAberto(true)} aria-label="Menu da conta" aria-haspopup="dialog" className="w-11 h-11 flex items-center justify-center text-muted rounded-full">
            <Avatar initials={iniciais} src={fotoUrl} size={34} />
          </button>
        </div>
      </header>

      {aberto && (
        <Sheet title="Minha conta" onClose={() => setAberto(false)}>
          {firebaseUser?.email && <div className="text-[0.75rem] text-muted mb-4 break-all">{firebaseUser.email}</div>}

          <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mb-2">Aparência</div>
          <div className="grid grid-cols-3 gap-2 mb-5" role="radiogroup" aria-label="Tema">
            {MODOS_TEMA.map((m) => (
              <button
                key={m.valor}
                role="radio"
                aria-checked={modoTema === m.valor}
                onClick={() => {
                  salvarTema(m.valor);
                  setModoTema(m.valor);
                }}
                className={`min-h-[44px] rounded-xl border-2 text-[0.75rem] font-bold ${modoTema === m.valor ? "bg-greenDim border-green text-greenText" : "border-line text-muted"}`}
              >
                {m.rotulo}
              </button>
            ))}
          </div>

          <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mb-2">Tamanho do texto</div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tamanho do texto">
            {ESCALAS.map((e) => (
              <button
                key={e.valor}
                role="radio"
                aria-checked={escala === e.valor}
                onClick={() => escolher(e.valor)}
                className={`min-h-[44px] rounded-xl border text-[0.75rem] font-bold ${escala === e.valor ? "bg-greenDim border-green text-greenText" : "border-line text-muted"}`}
              >
                {e.rotulo}
              </button>
            ))}
          </div>

          {papel === "treinador" && (
            <div className="mt-5">
              <OutlineButton onClick={() => { setAberto(false); navigate("/treinador/perfil"); }}>Perfil e configurações</OutlineButton>
            </div>
          )}
          <div className="mt-5">
            <RedefinirSenha />
            <OutlineButton onClick={onSair}>Sair da conta</OutlineButton>
          </div>
        </Sheet>
      )}
    </>
  );
}
