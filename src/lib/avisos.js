import { IconTarget, IconBolt, IconBell, IconTrend, IconWallet, IconCheckin, IconFlame, IconMegaphone, IconReport, IconHeartbeat, IconVideo, IconSettings, IconDumbbell, IconCalendar } from "../icons";

// Como cada tipo de aviso aparece no sino: ícone, rótulo do assunto e o que a pessoa vai fazer ao tocar.
// O destino vem do servidor (campo `destino`); `destinoPadrao` só cobre avisos antigos e o modo demonstração.
export const META_AVISO = {
  avaliacao_pedida: { rotulo: "Avaliação", icone: IconTrend, acao: "Registrar avaliação" },
  cobranca: { rotulo: "Pagamento", icone: IconWallet, acao: "Ver cobrança" },
  checkin: { rotulo: "Check-in", icone: IconCheckin, acao: "Responder" },
  conquista: { rotulo: "Conquista", icone: IconFlame, acao: "Ver evolução" },
  relatorio: { rotulo: "Relatório", icone: IconReport, acao: "Ver relatório" },
  lembrete_auto: { rotulo: "Lembrete", icone: IconDumbbell, acao: "Abrir" },
  treino: { rotulo: "Treino", icone: IconDumbbell, acao: "Ver treino" },
  aula: { rotulo: "Aula ao vivo", icone: IconHeartbeat, acao: "Entrar na aula" },
  aviso: { rotulo: "Aviso", icone: IconMegaphone, acao: "Abrir" },
  dica: { rotulo: "Dica do personal", icone: IconBolt, acao: "Ler a dica" },
  diagnostico: { rotulo: "Perfil de treino", icone: IconTarget, acao: "Responder" },
  diagnostico_respondido: { rotulo: "Diagnóstico", icone: IconTarget, acao: "Montar o treino" },
  diagnostico_atualizado: { rotulo: "Perfil atualizado", icone: IconTarget, acao: "Adaptar o treino" },
  assistente_feito: { rotulo: "Assistente", icone: IconBolt, acao: "Ver o que foi enviado" },
  cuidado: { rotulo: "Seu personal", icone: IconMegaphone, acao: "Abrir" },
  progresso: { rotulo: "Evolução", icone: IconTrend, acao: "Ver evolução" },
  combinados: { rotulo: "Combinados", icone: IconReport, acao: "Ler e confirmar" },
  dor_relatada: { rotulo: "Dor no treino", icone: IconHeartbeat, acao: "Ver aluno" },
  checkin_recebido: { rotulo: "Check-in", icone: IconCheckin, acao: "Ver aluno" },
  pagamento_recebido: { rotulo: "Pagamento", icone: IconWallet, acao: "Abrir financeiro" },
  avaliacao_recebida: { rotulo: "Avaliação", icone: IconTrend, acao: "Ver avaliação" },
  mensagem_aluno: { rotulo: "Mensagem", icone: IconMegaphone, acao: "Responder" },
  chat_aluno: { rotulo: "Mensagem", icone: IconMegaphone, acao: "Responder" },
  chat_treinador: { rotulo: "Mensagem", icone: IconMegaphone, acao: "Responder" },
  video_correcao: { rotulo: "Vídeo para corrigir", icone: IconVideo, acao: "Corrigir vídeo" },
  assinatura: { rotulo: "Assinatura", icone: IconSettings, acao: "Ver plano" },
  resumo_semana: { rotulo: "Resumo", icone: IconReport, acao: "Abrir" },
  aluno_chegou: { rotulo: "Chegou", icone: IconCalendar, acao: "Atender agora" },
  aluno_treinou: { rotulo: "Treino", icone: IconDumbbell, acao: "Ver aluno" },
};
export const metaAviso = (tipo) => META_AVISO[tipo] || { rotulo: "Aviso", icone: IconBell, acao: "Abrir" };

const ALUNO = {
  avaliacao_pedida: "/aluno/avaliacao?aba=avaliacoes",
  cobranca: "/aluno/pagamentos",
  checkin: "/aluno/checkin",
  conquista: "/aluno/avaliacao",
  progresso: "/aluno/avaliacao?aba=progresso",
  combinados: "/aluno/perfil",
  chat_treinador: "/aluno/mensagens",
  relatorio: "/aluno/avaliacao",
  lembrete_auto: "/aluno/treino",
  treino: "/aluno/treino",
  aula: "/aluno/cardio",
  dica: "/aluno/dicas",
  diagnostico: "/aluno/diagnostico",
};

export function destinoPadrao(papel, tipo, alunoId) {
  if (papel === "aluno") return ALUNO[tipo] || "/aluno";
  switch (tipo) {
    case "dor_relatada":
    case "checkin_recebido":
    case "avaliacao_recebida":
      return alunoId ? `/treinador/alunos/${alunoId}` : "/treinador/caixa";
    case "aluno_chegou":
      return alunoId ? `/treinador/atendimento/${alunoId}` : "/treinador/agenda";
    case "diagnostico_respondido":
      return alunoId ? `/treinador/alunos/${alunoId}/gerar-plano?auto=1` : "/treinador";
    case "diagnostico_atualizado":
      return alunoId ? `/treinador/alunos/${alunoId}/gerar-plano?editar=1` : "/treinador";
    case "aluno_treinou":
      return alunoId ? `/treinador/alunos/${alunoId}` : "/treinador";
    case "mensagem_aluno":
      return "/treinador/caixa";
    case "chat_aluno":
      return alunoId ? `/treinador/alunos/${alunoId}/mensagens` : "/treinador/caixa";
    case "pagamento_recebido":
      return "/treinador/financeiro";
    case "video_correcao":
      return "/treinador/videos";
    case "assinatura":
      return "/treinador/plano";
    case "assistente_feito":
      return "/treinador/preparado";
    default:
      return "/treinador";
  }
}

// Caminho interno da área de aluno ou de treinador, sem endereço externo, barra invertida, "//" ou "..".
// Toda navegação que vem de fora (push, service worker, ?ir=) passa por aqui antes de abrir.
export function caminhoInterno(c, raizes = ["/aluno", "/treinador"]) {
  if (typeof c !== "string" || c.length > 200 || /[\\\s<>"']/.test(c) || c.includes("//") || c.includes("..")) return null;
  return raizes.some((r) => c === r || c.startsWith(`${r}/`) || c.startsWith(`${r}?`)) ? c : null;
}

// Só caminho interno do papel certo; qualquer outra coisa cai no padrão do tipo.
export function destinoDe(papel, aviso) {
  const d = caminhoInterno(aviso && aviso.destino, [papel === "aluno" ? "/aluno" : "/treinador"]);
  return d || destinoPadrao(papel, aviso?.tipo, aviso?.alunoId);
}

export function quando(iso) {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  return `${Math.floor(h / 24)} d`;
}

// Hoje, ontem e antes: agrupa a lista do sino.
export function grupoDoAviso(iso) {
  const inicioHoje = new Date();
  inicioHoje.setHours(0, 0, 0, 0);
  const t = new Date(iso).getTime();
  if (t >= inicioHoje.getTime()) return "Hoje";
  if (t >= inicioHoje.getTime() - 86400000) return "Ontem";
  return "Antes";
}
