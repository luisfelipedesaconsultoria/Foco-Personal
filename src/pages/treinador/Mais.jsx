import React from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useAtencao } from "../../hooks/useAtencao";
import { ListaLinhas, LinhaLink } from "../../components/ui";
import { IconAlert, IconBell, IconCamera, IconVideo, IconMegaphone, IconReport, IconHeartbeat, IconSettings, IconCheckin, IconDumbbell, IconWallet, IconCalendar, IconAthlete, IconCheck, IconInfo } from "../../icons";

// Mais: tudo o que não precisa de você todo dia. Cada item é um toque; nada daqui disputa a atenção de Hoje e Atenção.
const GRUPOS = [
  {
    titulo: "Funciona sozinho",
    itens: [{ to: "/treinador/automacoes", icon: IconSettings, nome: "Avisos e automações", detalhe: "Lembretes, check-ins e resumos já ligados com o padrão" }],
  },
  {
    titulo: "Seus alunos",
    itens: [
      { to: "/treinador/atencao", icon: IconAlert, nome: "Atenção", detalhe: "Quem precisa de você hoje", atencao: true },
      { to: "/treinador/convidar", icon: IconAthlete, nome: "Convidar alunos", detalhe: "Seu código e convites para o aluno se cadastrar sozinho" },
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
  {
    titulo: "Ajuda",
    itens: [{ to: "/treinador/tutorial", icon: IconInfo, nome: "Tutorial", detalhe: "Para que serve cada menu e submenu do sistema" }],
  },
];

export default function Mais() {
  const navigate = useNavigate();
  const atencao = useAtencao();
  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <Titulo>Mais</Titulo>
      <div className="text-[0.8125rem] text-muted -mt-1 mb-1">Nada aqui precisa de você todo dia.</div>
      {GRUPOS.map((g) => (
        <React.Fragment key={g.titulo}>
          <div className="f-secao mt-5 mb-1"><h2>{g.titulo}</h2></div>
          <ListaLinhas>
            {g.itens.map(({ to, icon: Icon, nome, detalhe, atencao: ehAtencao }) => (
              <LinhaLink key={to} icon={Icon} titulo={nome} sub={detalhe} badge={ehAtencao ? atencao?.total : 0} onClick={() => navigate(to)} />
            ))}
          </ListaLinhas>
        </React.Fragment>
      ))}
    </div>
  );
}
