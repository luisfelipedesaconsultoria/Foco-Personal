import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Sheet, OutlineButton } from "./ui";
import { useAvisos } from "../hooks/useData";
import PainelAvisos from "./PainelAvisos";
import { IconBell, IconCalendar } from "../icons";
import { ESCALAS, escalaAtual, salvarEscala } from "../lib/escalaTexto";
import { MODOS_TEMA, modoSalvo, salvarTema } from "../lib/tema";
import { useAuth } from "../hooks/useAuth";
import { Avatar, RodapeSistema, MarcaTile } from "./ui";
import { identidadeDoPerfil } from "../lib/identidade";
import { ehInicio, useRegistroTitulo } from "./Campo";
import CapaMarca from "./CapaMarca";

const ROTULO_PAPEL = { aluno: "Aluno", treinador: "Treinador", admin: "Administração" };

// Os ícones do topo levam o nome escrito embaixo (o desenho sozinho não ensina o que o botão faz).
const BOTAO_TOPO = "relative min-w-[48px] h-12 px-1 flex flex-col items-center justify-center gap-1 text-sobre-marca rounded-controle toque";

// Sino com contador. Abre um painel flutuante sobre a tela atual: cada aviso leva direto ao assunto.
// Aluno: o feed do personal. Treinador: o que os alunos fizeram e espera resposta.
function Sino() {
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();
  const avisos = useAvisos();
  // Na Atenção o número já está no menu: o sino não repete (D1).
  const contagem = avisos.papel === "treinador" && pathname.startsWith("/treinador/atencao") ? 0 : avisos.naoLidos;
  useEffect(() => setAberto(false), [pathname]);
  return (
    <>
      <button onClick={() => setAberto(true)} aria-haspopup="dialog" aria-label={contagem > 0 ? `Avisos, ${contagem} novos` : "Avisos"} className={BOTAO_TOPO}>
        <span className="relative flex items-center justify-center h-6">
          <IconBell size={20} />
          {contagem > 0 && <span key={contagem} className="selo-pop absolute -top-1 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-segmento bg-sobre-marca text-marca text-selo font-extrabold flex items-center justify-center">{contagem > 9 ? "9+" : contagem}</span>}
        </span>
        <span className="text-selo font-bold leading-none" aria-hidden="true">Avisos</span>
      </button>
      {aberto && <PainelAvisos papel={avisos.papel} avisos={avisos} onClose={() => setAberto(false)} />}
    </>
  );
}

// Topo dentro do campo, igual nos três papéis: o menu da conta (avatar) à esquerda, a saudação no Início e os avisos à
// direita. O menu da conta traz o tema, o tamanho do texto, redefinir senha e sair.
export default function TopBar({ papel, onSair, treinador, aluno }) {
  const [aberto, setAberto] = useState(false);
  const [escala, setEscala] = useState(escalaAtual);
  const [modoTema, setModoTema] = useState(modoSalvo);
  const { firebaseUser, profile, isDemo } = useAuth();
  const navigate = useNavigate();
  const nomeDaPessoa = profile?.treinador?.nome || treinador?.nome || profile?.aluno?.nome || aluno?.nome || "";
  const nome = nomeDaPessoa || ROTULO_PAPEL[papel] || "Foco";
  const fotoUrl = profile?.treinador?.fotoUrl || profile?.aluno?.fotoUrl || profile?.admin?.fotoUrl || null;
  const { pathname } = useLocation();
  const inicio = ehInicio(pathname);
  const registrarTitulo = useRegistroTitulo();
  const primeiro = String(nome).trim().split(/\s+/)[0] || "";
  const dia = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const iniciais = String(nome).trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "F";
  // Identidade mostrada no topo: a do personal (para o aluno e para o próprio personal). O admin mostra o sistema.
  const ident = papel === "admin" ? null : identidadeDoPerfil(profile, { treinador, aluno });
  // No Início do aluno e do personal a marca vira capa (logo grande + nome); o resto do topo fica numa linha só, com a saudação.
  const comCapa = inicio && !!ident;
  const nomePersonal = papel === "aluno" ? (aluno || profile?.aluno)?.treinadorNome : (treinador || profile?.treinador)?.nome;
  const subtituloCapa = nomePersonal && nomePersonal !== ident?.nome ? (papel === "aluno" ? `com ${nomePersonal}` : nomePersonal) : null;

  const escolher = (v) => {
    salvarEscala(v);
    setEscala(v);
  };

  return (
    <>
      <header className="nao-imprimir pt-[calc(0.75rem+env(safe-area-inset-top))] pb-1">
        <div className="flex items-center gap-3 pl-[18px] pr-[8px] min-h-[48px]">
          {!comCapa && <MarcaTile nome={ident?.nome || "Administração"} logo={ident?.logo} foto={ident?.foto} sistema={!ident} sobreCampo />}
          <div className="min-w-0 flex-1">
            {inicio ? (
              <>
                <div className="font-extrabold text-secao leading-tight truncate">{nomeDaPessoa ? `Olá, ${primeiro}` : "Olá"}</div>
                <div className="text-legenda opacity-80 mt-0.5 first-letter:uppercase truncate">{dia}</div>
              </>
            ) : (
              <div className="rotulo-atleta opacity-80 truncate" data-testid="identidade-topo">{ident?.nome || (papel === "admin" ? "Foco Personal · Administração" : "Foco Personal")}</div>
            )}
            {/* Fica sempre montado: é onde o título da tela entra (portal) e não pode sumir antes da tela sair. */}
            <div ref={registrarTitulo} className="topo-titulo" />
          </div>
          <div className="flex items-center flex-shrink-0">
            {papel === "aluno" && (
              <button onClick={() => navigate("/aluno/agenda")} aria-label="Agenda" className={BOTAO_TOPO}>
                <span className="flex items-center justify-center h-6"><IconCalendar size={20} /></span>
                <span className="text-selo font-bold leading-none" aria-hidden="true">Agenda</span>
              </button>
            )}
            {(papel === "aluno" || papel === "treinador") && <Sino />}
            <button onClick={() => setAberto(true)} aria-label="Menu da conta" aria-haspopup="dialog" className={`${BOTAO_TOPO} flex-shrink-0`}>
              <Avatar initials={iniciais} src={fotoUrl} size={30} sobreCampo />
              <span className="text-selo font-bold leading-none" aria-hidden="true">Conta</span>
            </button>
          </div>
        </div>
        {comCapa && (
          <div className="px-[18px] mt-2">
            <CapaMarca identidade={ident} rotulo={papel === "aluno" ? "Seu personal" : "Sua marca"} subtitulo={subtituloCapa} />
          </div>
        )}
      </header>

      {aberto && (
        <Sheet title="Minha conta" onClose={() => setAberto(false)}>
          {firebaseUser?.email && <div className="text-legenda text-texto-2 mb-4 break-all">{firebaseUser.email}</div>}

          <div className="text-legenda font-bold tracking-wider uppercase text-texto-2 mb-2">Aparência</div>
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
                className={`min-h-[44px] rounded-controle border-2 text-legenda font-bold ${modoTema === m.valor ? "bg-marca-fraca border-marca text-marca-texto" : "border-linha text-texto-2"}`}
              >
                {m.rotulo}
              </button>
            ))}
          </div>

          <div className="text-legenda font-bold tracking-wider uppercase text-texto-2 mb-2">Tamanho do texto</div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tamanho do texto">
            {ESCALAS.map((e) => (
              <button
                key={e.valor}
                role="radio"
                aria-checked={escala === e.valor}
                onClick={() => escolher(e.valor)}
                className={`min-h-[44px] rounded-controle border text-legenda font-bold ${escala === e.valor ? "bg-marca-fraca border-marca text-marca-texto" : "border-linha text-texto-2"}`}
              >
                {e.rotulo}
              </button>
            ))}
          </div>

          {isDemo && (
            <div className="mt-5">
              <OutlineButton onClick={() => window.location.reload()} data-testid="reiniciar-demo">Reiniciar demonstração</OutlineButton>
              <p className="text-legenda text-texto-2 mt-1.5 leading-snug">Volta os dados de exemplo ao começo. Você continua na demonstração.</p>
            </div>
          )}
          <div className="mt-5">
            <OutlineButton onClick={onSair}>Sair da conta</OutlineButton>
          </div>
          <RodapeSistema className="mt-6 pt-4 border-t border-linha" />
        </Sheet>
      )}
    </>
  );
}
