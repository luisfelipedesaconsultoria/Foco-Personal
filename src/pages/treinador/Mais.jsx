import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useAtencao } from "../../hooks/useAtencao";
import { useCaixa, useRevisoesVideo } from "../../hooks/useData";
import { ListaLinhas, LinhaLink, Recolhe } from "../../components/ui";
import { IconAlert, IconBell, IconCamera, IconVideo, IconMegaphone, IconReport, IconHeartbeat, IconSettings, IconCheckin, IconDumbbell, IconWallet, IconCalendar, IconAthlete, IconCheck, IconInfo, IconTarget } from "../../icons";

// Mais: tudo o que não precisa de você todo dia. Cada item é um toque; nada daqui disputa a atenção de Hoje e Atenção.
const GRUPOS = [
  {
    chave: "alunos",
    titulo: "Seus alunos",
    resumo: "Atenção, convites, regras, agenda, financeiro e comunicação",
    itens: [
      { to: "/treinador/atencao", icon: IconAlert, nome: "Atenção", detalhe: "Quem precisa de você hoje", atencao: true },
      { to: "/treinador/retencao", icon: IconTarget, nome: "Retenção", detalhe: "Quem está treinando e quem está esfriando" },
      { to: "/treinador/convidar", icon: IconAthlete, nome: "Convidar alunos", detalhe: "Seu código e convites para o aluno se cadastrar sozinho" },
      { to: "/treinador/combinados", icon: IconCheck, nome: "Regras e combinados", detalhe: "Atraso, faltas e reposição: o que vale para cada aluno" },
      { to: "/treinador/pagina", icon: IconMegaphone, nome: "Sua página pública", detalhe: "Endereço para o Instagram e pedidos de quem quer treinar" },
      { to: "/treinador/agenda", icon: IconCalendar, nome: "Agenda", detalhe: "Atendimentos, presença e horários" },
      { to: "/treinador/financeiro", icon: IconWallet, nome: "Financeiro", detalhe: "Cobranças, Pix e recibos" },
      { to: "/treinador/comunicar", icon: IconMegaphone, nome: "Comunicar", detalhe: "Caixa de entrada, avisos, recados em vídeo, correções e relatório", comunicar: true },
    ],
  },
  {
    chave: "material",
    titulo: "Seu material",
    resumo: "Treinos, avaliações e aula ao vivo",
    itens: [
      { to: "/treinador/treinos", icon: IconDumbbell, nome: "Biblioteca de treinos", detalhe: "Modelos e periodizações" },
      { to: "/treinador/modelos", icon: IconCheckin, nome: "Modelos de avaliação", detalhe: "Medidas, fotos e cardio" },
      { to: "/treinador/cardio", icon: IconHeartbeat, nome: "Aula ao vivo", detalhe: "Treino e cardio em grupo" },
    ],
  },
];

// Os itens soltos (um por assunto) ficam sempre à vista, numa lista só.
const ATALHOS = [
  { to: "/treinador/automacoes", icon: IconSettings, nome: "Avisos e automações", detalhe: "Lembretes, check-ins e resumos já ligados com o padrão" },
  { to: "/treinador/perfil", icon: IconAthlete, nome: "Perfil e plano", detalhe: "Dados, marca e assinatura" },
  { to: "/treinador/tutorial", icon: IconInfo, nome: "Tutorial", detalhe: "Para que serve cada menu e submenu do sistema" },
];

export default function Mais() {
  const navigate = useNavigate();
  const atencao = useAtencao();
  // O que espera resposta dentro de Comunicar (caixa de entrada e vídeos para corrigir) aparece no cartão da própria Mais.
  const { data: caixa } = useCaixa();
  const { data: revisoes } = useRevisoesVideo();
  const naComunicacao = (caixa?.naoLidos || 0) + (revisoes || []).filter((r) => r.status === "pendente").length;
  // Um bloco aberto por vez: a tela nunca passa de uma lista curta. Com gente esperando, "Seus alunos" já abre.
  const [aberto, setAberto] = useState(null);
  return (
    <div className="px-[18px] pt-5 pb-8 page-enter">
      <Titulo>Mais</Titulo>
      <div className="text-[0.8125rem] text-muted mb-1">Nada aqui precisa de você todo dia.</div>
      {GRUPOS.map((g) => (
        <Recolhe
          key={g.chave}
          titulo={g.titulo}
          resumo={g.resumo}
          contagem={g.chave === "alunos" ? (atencao?.total || 0) + naComunicacao : 0}
          aberto={aberto === g.chave}
          onToggle={() => setAberto((a) => (a === g.chave ? null : g.chave))}
          semPadding
          data-testid={`mais-${g.chave}`}
        >
          <ListaLinhas className="!rounded-none">
            {g.itens.map(({ to, icon: Icon, nome, detalhe, atencao: ehAtencao, comunicar }) => (
              <LinhaLink key={to} icon={Icon} titulo={nome} sub={detalhe} badge={ehAtencao ? atencao?.total : comunicar ? naComunicacao : 0} onClick={() => navigate(to)} />
            ))}
          </ListaLinhas>
        </Recolhe>
      ))}
      <ListaLinhas className="mt-3">
        {ATALHOS.map(({ to, icon: Icon, nome, detalhe }) => (
          <LinhaLink key={to} icon={Icon} titulo={nome} sub={detalhe} onClick={() => navigate(to)} />
        ))}
      </ListaLinhas>
    </div>
  );
}
