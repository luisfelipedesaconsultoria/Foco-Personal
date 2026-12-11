import React from "react";
import { useNavigate } from "react-router-dom";
import { SectionLabel } from "../../components/ui";
import { IconBell, IconCamera, IconVideo, IconMegaphone, IconReport, IconHeartbeat, IconSettings, IconCheckin, IconDumbbell, IconWallet, IconCalendar, IconAthlete, IconCheck } from "../../icons";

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
    itens: [{ to: "/treinador/perfil", icon: IconAthlete, nome: "Perfil e plano", detalhe: "Dados, marca e assinatura" }],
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
          <div className="grid grid-cols-2 gap-2.5">
            {g.itens.map(({ to, icon: Icon, nome, detalhe }) => (
              <button key={to} onClick={() => navigate(to)} className="rounded-[24px] border border-line bg-surface p-4 text-left min-h-[132px] flex flex-col justify-between gap-3 shadow-card toque [&:last-child:nth-child(odd)]:col-span-2">
                <span className="w-11 h-11 rounded-2xl bg-green text-onGreen flex items-center justify-center flex-shrink-0">
                  <Icon size={22} />
                </span>
                <span className="block min-w-0">
                  <span className="block font-extrabold text-[0.9375rem] leading-tight">{nome}</span>
                  <span className="block text-[0.6875rem] text-muted mt-1 leading-snug line-clamp-2">{detalhe}</span>
                </span>
              </button>
            ))}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}
