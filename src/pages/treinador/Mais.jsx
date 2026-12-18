import React from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useCaixa, useRevisoesVideo } from "../../hooks/useData";
import { ListaLinhas, LinhaLink } from "../../components/ui";
import { IconSend, IconMegaphone, IconSettings, IconWallet, IconCheck, IconAthlete, IconUserPlus, IconInfo, IconTarget, IconTrend } from "../../icons";

// Mais: tudo o que não precisa de você todo dia, em quatro blocos curtos e sempre à vista (nenhum toque a mais para abrir).
// O que já tem casa própria não se repete aqui: Atenção fica em Hoje, a Agenda e os Alunos têm aba, e Treinos e Avaliações
// são abas de Alunos. A aula ao vivo abre pelo botão + e pela Agenda.
const BLOCOS = [
  {
    chave: "negocio",
    titulo: "Seu negócio",
    itens: [
      { to: "/treinador/financeiro", icon: IconWallet, nome: "Financeiro", detalhe: "Cobranças, Pix e recibos" },
      { to: "/treinador/retencao", icon: IconTarget, nome: "Retenção", detalhe: "Quem está treinando e quem está esfriando" },
      { to: "/treinador/convidar", icon: IconUserPlus, nome: "Convidar alunos", detalhe: "Seu código e convites para o aluno se cadastrar sozinho" },
      { to: "/treinador/pagina", icon: IconMegaphone, nome: "Sua página pública", detalhe: "Endereço para o Instagram e pedidos de quem quer treinar" },
    ],
  },
  {
    chave: "alunos",
    titulo: "Falar com os alunos",
    itens: [{ to: "/treinador/comunicar", icon: IconSend, nome: "Comunicar", detalhe: "Caixa de entrada, avisos, recados em vídeo, correções e relatório", comunicar: true }],
  },
  {
    chave: "funciona",
    titulo: "Como o app funciona",
    itens: [
      { to: "/treinador/combinados", icon: IconCheck, nome: "Regras e combinados", detalhe: "Atraso, faltas e reposição: o que vale para cada aluno" },
      { to: "/treinador/automacoes", icon: IconSettings, nome: "Avisos e automações", detalhe: "Lembretes, check-ins e resumos já ligados com o padrão" },
    ],
  },
  {
    chave: "conta",
    titulo: "Sua conta",
    itens: [
      { to: "/treinador/perfil", icon: IconAthlete, nome: "Perfil e plano", detalhe: "Dados, marca e assinatura" },
      { to: "/treinador/tutorial", icon: IconInfo, nome: "Tutorial", detalhe: "Para que serve cada menu e submenu do sistema" },
      { to: "/treinador/tutorial?aba=marketing", icon: IconTrend, nome: "Marketing e vendas", detalhe: "Como atrair, vender e faturar com o sistema" },
    ],
  },
];

export default function Mais() {
  const navigate = useNavigate();
  // O que espera resposta dentro de Comunicar (caixa de entrada e vídeos para corrigir) aparece no cartão da própria Mais.
  const { data: caixa } = useCaixa();
  const { data: revisoes } = useRevisoesVideo();
  const naComunicacao = (caixa?.naoLidos || 0) + (revisoes || []).filter((r) => r.status === "pendente").length;
  return (
    <div className="px-[18px] pt-5 pb-8 page-enter">
      <Titulo>Mais</Titulo>
      <div className="text-[0.8125rem] text-muted mb-1">Nada aqui precisa de você todo dia.</div>
      {BLOCOS.map((b) => (
        <section key={b.chave} data-testid={`mais-${b.chave}`} aria-label={b.titulo}>
          <div className="f-secao mt-5 mb-2"><h2>{b.titulo}</h2></div>
          <ListaLinhas>
            {b.itens.map(({ to, icon: Icon, nome, detalhe, comunicar }) => (
              <LinhaLink key={to} icon={Icon} titulo={nome} sub={detalhe} badge={comunicar ? naComunicacao : 0} onClick={() => navigate(to)} />
            ))}
          </ListaLinhas>
        </section>
      ))}
    </div>
  );
}
