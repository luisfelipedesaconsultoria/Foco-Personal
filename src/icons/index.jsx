import React from "react";
import { ICONES } from "./glifos";

// Glifos Foco — todo ícone do app nasce daqui: grade de 24 px, traço reto de 2 px (pontas retas, cantos vivos) e,
// nos desenhos principais, UMA marca de foco sólida. Nenhum vem de biblioteca externa.
// `duo`: acende a marca de foco na cor da marca do personal (item ativo do menu). Sem `duo`, a marca segue a cor do ícone.
function Base({ size = 22, color = "currentColor", strokeWidth = 2, className, duo = false, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
      aria-hidden="true"
      style={duo ? { "--foco": "rgb(var(--c-marca))" } : undefined}
    >
      {children}
    </svg>
  );
}

function Glifo({ nome, ...props }) {
  const d = ICONES[nome];
  return (
    <Base {...props}>
      <g dangerouslySetInnerHTML={{ __html: d.s }} />
      {d.f && <g fill="var(--foco, currentColor)" stroke="none" dangerouslySetInnerHTML={{ __html: d.f }} />}
    </Base>
  );
}

export function IconHome(props) {
  return <Glifo nome="inicio" {...props} />;
}

// Feed — pulso atravessando a linha.
export function IconFeed(props) {
  return (
    <Base {...props}>
      <path d="M2 12h4l2 6 3-14 2.5 10 1.5-4h7" />
    </Base>
  );
}

// Evolução — barras, a última é a marca.
export function IconTrend(props) {
  return <Glifo nome="relatorio" {...props} />;
}

export function IconReport(props) {
  return <Glifo nome="relatorio" {...props} />;
}

// Check-in — quadrado com tique.
export function IconCheckin(props) {
  return <Glifo nome="feito" {...props} />;
}

export function IconHeartbeat(props) {
  return <Glifo nome="cardio" {...props} />;
}

// Bluetooth — pictograma da tecnologia.
export function IconBluetooth(props) {
  return (
    <Base {...props}>
      <path d="M7 7l10 10-5 4V3l5 4L7 17" />
    </Base>
  );
}

export function IconCard(props) {
  return <Glifo nome="financeiro" {...props} />;
}

export function IconAthlete(props) {
  return <Glifo nome="perfil" {...props} />;
}

export function IconPeople(props) {
  return <Glifo nome="alunos" {...props} />;
}

export function IconWallet(props) {
  return <Glifo nome="financeiro" {...props} />;
}

export function IconBell(props) {
  return <Glifo nome="aviso" {...props} />;
}

// Cadastro — pessoa + mais.
export function IconUserPlus(props) {
  return (
    <Base {...props}>
      <circle cx="9" cy="7.5" r="3" />
      <path d="M3 21v-2l2.5-4.5h7L15 19v2z" />
      <path d="M18.5 7v7M15 10.5h7" />
    </Base>
  );
}

export function IconMegaphone(props) {
  return <Glifo nome="mensagem" {...props} />;
}

export function IconFlame(props) {
  return <Glifo nome="chama" {...props} />;
}

export function IconPlay(props) {
  return (
    <Base {...props}>
      <path d="M6 4.5v15l13-7.5z" fill={props.filled ? "currentColor" : "none"} />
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
      <path d="M2.5 11.5 21.5 3 17.5 21 12 14.5zM12 14.5 21.5 3" />
    </Base>
  );
}

export function IconCopy(props) {
  return (
    <Base {...props}>
      <rect x="8.5" y="8.5" width="12" height="12" />
      <path d="M15.5 8.5V4.5h-12v12h5" />
    </Base>
  );
}

export function IconCheck(props) {
  return (
    <Base {...props}>
      <path d="M4 12.5 9.5 18 20.5 6.5" />
    </Base>
  );
}

export function IconBattery(props) {
  return (
    <Base {...props}>
      <rect x="2.5" y="8" width="16" height="8" />
      <path d="M21.5 10.5v3" />
      <rect x="5" y="10.5" width="4" height="3" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function IconSettings(props) {
  return <Glifo nome="ajustes" {...props} />;
}

export function IconLogout(props) {
  return (
    <Base {...props}>
      <path d="M10 4H4v16h6" />
      <path d="M12 12h9M17 7.5l4.5 4.5-4.5 4.5" />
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

export function IconDumbbell(props) {
  return <Glifo nome="treino" {...props} />;
}

export function IconVideo(props) {
  return <Glifo nome="video" {...props} />;
}

export function IconBlocks(props) {
  return <Glifo nome="periodizacao" {...props} />;
}

// Plataforma (admin) — escudo com marca central.
export function IconShield(props) {
  return <Glifo nome="escudo" {...props} />;
}

export function IconCamera(props) {
  return <Glifo nome="camera" {...props} />;
}

export function IconTrash(props) {
  return (
    <Base {...props}>
      <path d="M3.5 6.5h17" />
      <path d="M9 6.5v-3h6v3" />
      <path d="M5.5 6.5 6.5 21h11l1-14.5" />
    </Base>
  );
}

export function IconSearch(props) {
  return <Glifo nome="busca" {...props} />;
}

export function IconArrowUp(props) {
  return (
    <Base {...props}>
      <path d="M12 20V4" />
      <path d="M5.5 10.5 12 4l6.5 6.5" />
    </Base>
  );
}

export function IconArrowDown(props) {
  return (
    <Base {...props}>
      <path d="M12 4v16" />
      <path d="M5.5 13.5 12 20l6.5-6.5" />
    </Base>
  );
}

export function IconTrophy(props) {
  return <Glifo nome="trofeu" {...props} />;
}

export function IconBolt(props) {
  return (
    <Base {...props}>
      <path d="M13 2 5 13.5h6L10 22l8-11.5h-6z" />
    </Base>
  );
}

export function IconStop(props) {
  return (
    <Base {...props}>
      <rect x="6" y="6" width="12" height="12" />
    </Base>
  );
}

export function IconExpand(props) {
  return (
    <Base {...props}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </Base>
  );
}

export function IconCalendar(props) {
  return <Glifo nome="agenda" {...props} />;
}

export function IconAlert(props) {
  return <Glifo nome="atencao" {...props} />;
}

export function IconList(props) {
  return (
    <Base {...props}>
      <path d="M9 6.5h11.5M9 12h11.5M9 17.5h11.5" />
      <path d="M3.5 5h3v3h-3zM3.5 10.5h3v3h-3zM3.5 16h3v3h-3z" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function IconSwap(props) {
  return <Glifo nome="trocar" {...props} />;
}

export function IconInfo(props) {
  return (
    <Base {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" />
      <path d="M12 11v5.5" />
      <rect x="11" y="7" width="2" height="2" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function IconSkip(props) {
  return (
    <Base {...props}>
      <path d="M6 6.5 14.5 12 6 17.5z" />
      <path d="M18 6v12" />
    </Base>
  );
}

export function IconTimer(props) {
  return <Glifo nome="tempo" {...props} />;
}

export function IconTarget(props) {
  return <Glifo nome="meta" {...props} />;
}

export function IconGrid(props) {
  return <Glifo nome="mais" {...props} />;
}

export function IconDone(props) {
  return <Glifo nome="feito" {...props} />;
}

export function IconKettlebell(props) {
  return <Glifo nome="kettlebell" {...props} />;
}

// Novos, para o redesenho (local do atendimento, peso, meta de peso).
export function IconPin(props) {
  return <Glifo nome="local" {...props} />;
}

export function IconScale(props) {
  return <Glifo nome="balanca" {...props} />;
}

export function IconFlag(props) {
  return <Glifo nome="bandeira" {...props} />;
}

// Seta de ação (texto à esquerda, seta à direita nos botões principais).
export function IconArrowRight(props) {
  return (
    <Base {...props}>
      <path d="M4 12h15M13 5.5 19.5 12 13 18.5" />
    </Base>
  );
}
