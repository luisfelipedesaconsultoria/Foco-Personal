import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, SectionLabel } from "../../components/ui";
import { IconBell, IconCamera, IconVideo, IconMegaphone, IconReport, IconHeartbeat, IconSettings, IconCheckin, IconDumbbell, IconWallet, IconCalendar, IconAthlete, IconCheck, IconChevronRight } from "../../icons";

// Mais: tudo o que não precisa de você todo dia. Cada item é um toque; nada daqui disputa a atenção de Hoje e Atenção.
const GRUPOS = [
  {
    titulo: "Funciona sozinho",
    itens: [{ to: "/treinador/automacoes", icon: IconSettings, nome: "Avisos e automações", detalhe: "Lembretes, check-ins e resumos já ligados com o padrão" }],
  },
  {
    titulo: "Seus alunos",
    itens: [
      { to: "/treinador/combinados", icon: IconCheck, nome: "Regras e combinados", detalhe: "Atraso, faltas e reposição: o que vale para cada aluno" },
      { to: "/treinador/pagina", icon: IconMegaphone, nome: "Sua página pública", detalhe: "Endereço para o Instagram e pedidos de quem quer treinar" },
      { to: "/treinador/agenda", icon: IconCalendar, nome: "Agenda", detalhe: "Atendimentos, presença e horários" },
      { to: "/treinador/financeiro", icon: IconWallet, nome: "Financeiro", detalhe: "Cobranças, Pix e recibos" },
      { to: "/treinador/caixa", icon: IconBell, nome: "Caixa de entrada", detalhe: "Check-ins, avaliações e mensagens" },
      { to: "/treinador/comunicar", icon: IconMegaphone, nome: "Avisar alunos", detalhe: "Aviso para um aluno ou para todos" },
    ],
  },
  {
    titulo: "Seu material",
    itens: [
      { to: "/treinador/treinos", icon: IconDumbbell, nome: "Biblioteca de treinos", detalhe: "Modelos e periodizações" },
      { to: "/treinador/modelos", icon: IconCheckin, nome: "Modelos de avaliação", detalhe: "Medidas, fotos e cardio" },
      { to: "/treinador/recados", icon: IconCamera, nome: "Recados em vídeo", detalhe: "Gravar e enviar" },
      { to: "/treinador/videos", icon: IconVideo, nome: "Correções de vídeo", detalhe: "Responder a técnica do aluno" },
      { to: "/treinador/publicar-relatorio", icon: IconReport, nome: "Relatório", detalhe: "Resultado para compartilhar" },
      { to: "/treinador/cardio", icon: IconHeartbeat, nome: "Aula ao vivo", detalhe: "Treino e cardio em grupo" },
    ],
  },
  {
    titulo: "Conta",
    itens: [{ to: "/treinador/perfil", icon: IconAthlete, nome: "Perfil e plano", detalhe: "Dados, Pix, marca e assinatura" }],
  },
];

export default function Mais() {
  const navigate = useNavigate();
  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Mais</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5 leading-relaxed">Configurações e ferramentas. Nada aqui precisa de você todo dia.</div>
      {GRUPOS.map((g) => (
        <React.Fragment key={g.titulo}>
          <SectionLabel>{g.titulo}</SectionLabel>
          <Card className="!p-0 overflow-hidden divide-y divide-line">
            {g.itens.map(({ to, icon: Icon, nome, detalhe }) => (
              <button key={to} onClick={() => navigate(to)} className="w-full flex items-center gap-3 min-h-[64px] px-4 text-left toque">
                <span className="w-10 h-10 rounded-2xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                  <Icon size={19} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-[0.9375rem] truncate">{nome}</span>
                  <span className="block text-[0.75rem] text-muted truncate">{detalhe}</span>
                </span>
                <IconChevronRight size={16} color="rgb(var(--c-muted))" />
              </button>
            ))}
          </Card>
        </React.Fragment>
      ))}
    </div>
  );
}
