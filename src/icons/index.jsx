import React from "react";
import { ICONES } from "./glifos";

// Base wrapper — todo ícone do app nasce daqui: traço único, geométrico, bold.
// Nenhum ícone deste arquivo vem de biblioteca externa (lucide/feather/heroicons) —
// são desenhos originais, propositalmente simples e consistentes entre si.
function Base({ size = 22, color = "currentColor", strokeWidth = 1.8, className, duo = false, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* duo: disco suave atrás do ícone (item ativo do menu), na cor do próprio ícone */}
      {duo && <circle cx="12" cy="12" r="11" fill="currentColor" fillOpacity="0.16" stroke="none" />}
      {children}
    </svg>
  );
}

// Glifo: ícone do conjunto novo (grade de 24 px, traço único). f = preenchimento (só aparece com `duo`), s = contorno,
// k = detalhe interno. Os desenhos vêm de ./glifos.js (o mesmo conjunto da galeria de propostas).
function Glifo({ nome, duo = false, ...props }) {
  const d = ICONES[nome];
  return (
    <Base strokeWidth={1.7} {...props}>
      {d.f && <g fill="currentColor" fillOpacity={duo ? 0.2 : 0} stroke="none" dangerouslySetInnerHTML={{ __html: d.f }} />}
      <g dangerouslySetInnerHTML={{ __html: d.s }} />
      {d.k && <g dangerouslySetInnerHTML={{ __html: d.k }} />}
    </Base>
  );
}

// Início — casa.
export function IconHome(props) {
  return <Glifo nome="inicio" {...props} />;
}

// Feed — linha do tempo com um pulso (ECG) atravessando, em vez de uma casinha genérica.
export function IconFeed(props) {
  return (
    <Base {...props}>
      <path d="M2 12h4l2 6 3-14 2.5 10 1.5-4h7" />
    </Base>
  );
}

// Avaliação — barras crescentes com seta de tendência.
export function IconTrend(props) {
  return <Glifo nome="relatorio" {...props} />;
}

// Relatório — anel com um segmento em destaque (gráfico de progresso).
export function IconReport(props) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 7.2 12.9" />
    </Base>
  );
}

// Check-in — quadrado arredondado com um tique, tipo "ping" rápido.
export function IconCheckin(props) {
  return (
    <Base {...props}>
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <path d="M8.5 12.5l2.3 2.3L16 9.5" />
    </Base>
  );
}

// Cardio — coração com traço de batimento.
export function IconHeartbeat(props) {
  return <Glifo nome="cardio" {...props} />;
}

// Bluetooth — símbolo padrão da tecnologia (pictograma universal, não é logotipo de app).
export function IconBluetooth(props) {
  return (
    <Base {...props}>
      <path d="M7 7l10 10-5 4V3l5 4L7 17" />
    </Base>
  );
}

// Pagamentos — cartão com tarja e chip.
export function IconCard(props) {
  return <Glifo nome="financeiro" {...props} />;
}

// Perfil — atleta: cabeça + ombros angulares (silhueta em movimento).
export function IconAthlete(props) {
  return <Glifo nome="perfil" {...props} />;
}

// Comunidade — duas pessoas (chevron sobre oval).
export function IconPeople(props) {
  return <Glifo nome="alunos" {...props} />;
}

// Financeiro — carteira com moeda.
export function IconWallet(props) {
  return <Glifo nome="financeiro" {...props} />;
}

// Notificação — sino.
export function IconBell(props) {
  return <Glifo nome="aviso" {...props} />;
}

// Cadastro — pessoa + mais.
export function IconUserPlus(props) {
  return (
    <Base {...props}>
      <circle cx="9" cy="7.5" r="3" />
      <path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6" />
      <path d="M18 8v6M15 11h6" />
    </Base>
  );
}

// Publicar — megafone angular.
export function IconMegaphone(props) {
  return <Glifo nome="mensagem" {...props} />;
}

// Curtir — chama, marca própria no lugar do "kudos" do Strava.
export function IconFlame(props) {
  return <Glifo nome="chama" {...props} />;
}

export function IconPlay(props) {
  return (
    <Base {...props}>
      <path d="M6 4.5v15l13-7.5z" strokeLinejoin="round" fill={props.filled ? "currentColor" : "none"} />
    </Base>
  );
}

export function IconPause(props) {
  return (
    <Base {...props}>
      <path d="M7 4.5h3.2v15H7zM13.8 4.5H17v15h-3.2z" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function IconChevronLeft(props) {
  return (
    <Base {...props}>
      <path d="M15 5l-7 7 7 7" />
    </Base>
  );
}

export function IconChevronRight(props) {
  return (
    <Base {...props}>
      <path d="M9 5l7 7-7 7" />
    </Base>
  );
}

export function IconClose(props) {
  return (
    <Base {...props}>
      <path d="M5 5l14 14M19 5L5 19" />
    </Base>
  );
}

export function IconPlus(props) {
  return <Glifo nome="novo" {...props} />;
}

export function IconSend(props) {
  return (
    <Base {...props}>
      <path d="M4 12.5c5.5-1.6 11-4 16-8-4 5-6.4 10.5-8 16-1-3.5-2.2-5.6-4.5-6.8-2.3-.8-2.7-.9-3.5-1.2z" strokeLinejoin="round" />
    </Base>
  );
}

export function IconCopy(props) {
  return (
    <Base {...props}>
      <rect x="8.5" y="8.5" width="12" height="12" rx="2.2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 00-1.5-1.5H5A1.5 1.5 0 003.5 6v10A1.5 1.5 0 005 17.5h2.5" />
    </Base>
  );
}

export function IconCheck(props) {
  return (
    <Base {...props}>
      <path d="M4.5 12.5l5 5 10-11" />
    </Base>
  );
}

export function IconBattery(props) {
  return (
    <Base {...props}>
      <rect x="2.5" y="8" width="16" height="8" rx="2" />
      <path d="M21 10.5v3" />
      <path d="M5 10.5v3" fill="currentColor" stroke="currentColor" strokeWidth="3.5" />
    </Base>
  );
}

// Configurações — dial com marcações radiais (em vez da engrenagem clássica).
export function IconSettings(props) {
  return <Glifo nome="ajustes" {...props} />;
}

export function IconLogout(props) {
  return (
    <Base {...props}>
      <path d="M9 4H5.5A1.5 1.5 0 004 5.5v13A1.5 1.5 0 005.5 20H9" />
      <path d="M13 12h8M18 8l3 4-3 4" />
    </Base>
  );
}

export function IconLoader(props) {
  return (
    <Base {...props} className={`spin ${props.className || ""}`}>
      <path d="M12 3.5a8.5 8.5 0 108.5 8.5" />
    </Base>
  );
}

// Treino — barra de peso angular (haltere estilizado, não ícone de ginásio genérico).
export function IconDumbbell(props) {
  return <Glifo nome="treino" {...props} />;
}

// Vídeo — moldura com play, pra revisão de técnica.
export function IconVideo(props) {
  return <Glifo nome="video" {...props} />;
}

// Periodização — blocos escalonados (ciclos de treino), não um gráfico de pizza genérico.
export function IconBlocks(props) {
  return <Glifo nome="periodizacao" {...props} />;
}

// Admin — escudo com marca central, autoridade da plataforma.
export function IconShield(props) {
  return (
    <Base {...props}>
      <path d="M12 3l7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6z" />
      <path d="M9 12l2.2 2.2L15.5 9.5" />
    </Base>
  );
}

export function IconCamera(props) {
  return (
    <Base {...props}>
      <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </Base>
  );
}

export function IconTrash(props) {
  return (
    <Base {...props}>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M6 7l1 13h10l1-13" />
    </Base>
  );
}

export function IconSearch(props) {
  return <Glifo nome="busca" {...props} />;
}

export function IconArrowUp(props) {
  return (
    <Base {...props}>
      <path d="M12 19V5" />
      <path d="M6 11l6-6 6 6" />
    </Base>
  );
}

export function IconArrowDown(props) {
  return (
    <Base {...props}>
      <path d="M12 5v14" />
      <path d="M6 13l6 6 6-6" />
    </Base>
  );
}

// Troféu — pódio e conquistas.
export function IconTrophy(props) {
  return <Glifo nome="trofeu" {...props} />;
}

// Raio — XP.
export function IconBolt(props) {
  return (
    <Base {...props}>
      <path d="M13 2 5 13.5h6L10 22l8-11.5h-6z" />
    </Base>
  );
}

// Quadrado cheio — parar / finalizar.
export function IconStop(props) {
  return (
    <Base {...props}>
      <rect x="6" y="6" width="12" height="12" rx="2.5" />
    </Base>
  );
}

// Tela cheia — telão.
export function IconExpand(props) {
  return (
    <Base {...props}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </Base>
  );
}

// Calendário — agenda com argolas e um dia marcado.
export function IconCalendar(props) {
  return <Glifo nome="agenda" {...props} />;
}

// Atenção — triângulo de aviso.
export function IconAlert(props) {
  return <Glifo nome="atencao" {...props} />;
}

// Lista de exercícios — três linhas com marcadores.
export function IconList(props) {
  return (
    <Base {...props}>
      <path d="M9 6.5h11M9 12h11M9 17.5h11" />
      <path d="M4.2 6.5h.1M4.2 12h.1M4.2 17.5h.1" strokeWidth="2.6" />
    </Base>
  );
}

// Trocar — duas setas em sentidos opostos.
export function IconSwap(props) {
  return <Glifo nome="trocar" {...props} />;
}

// Detalhes — círculo com "i".
export function IconInfo(props) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.2" />
      <path d="M12 7.9v.1" strokeWidth="2.4" />
    </Base>
  );
}

// Pular — seta para frente com barra.
export function IconSkip(props) {
  return (
    <Base {...props}>
      <path d="M6 6.5 14.5 12 6 17.5z" />
      <path d="M18 6v12" />
    </Base>
  );
}

// Descanso — cronômetro.
export function IconTimer(props) {
  return <Glifo nome="tempo" {...props} />;
}

// Meta — alvo.
export function IconTarget(props) {
  return <Glifo nome="meta" {...props} />;
}

// Mais — quatro blocos.
export function IconGrid(props) {
  return <Glifo nome="mais" {...props} />;
}

// Feito — círculo com tique.
export function IconDone(props) {
  return <Glifo nome="feito" {...props} />;
}

// Kettlebell.
export function IconKettlebell(props) {
  return <Glifo nome="kettlebell" {...props} />;
}
