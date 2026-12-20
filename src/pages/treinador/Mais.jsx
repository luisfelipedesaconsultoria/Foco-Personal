import React from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useCaixa, useRevisoesVideo, useSuporteResumo } from "../../hooks/useData";
import { ListaLinhas, LinhaLink } from "../../components/ui";
import { IconSend, IconMegaphone, IconSettings, IconWallet, IconCheck, IconAthlete, IconInfo, IconTarget, IconTrend } from "../../icons";
import { BLOCOS_MAIS } from "../../lib/navegacao";
import { useAuth } from "../../hooks/useAuth";
import { aquecer, RECURSOS } from "../../lib/recursos";

// Mais: tudo o que não precisa de você todo dia, na ordem em que o negócio acontece (atrair, entregar e reter, receber, conta).
// Os blocos vêm de src/lib/navegacao.js. O que já tem casa própria não se repete aqui: Atenção fica em Hoje, a Agenda e os Alunos
// têm aba, Treinos e Avaliações são abas de Alunos, e o que se faz todo dia (novo aluno, convidar, cobrar, aula ao vivo) está no botão +.
const ICONES = { megafone: IconMegaphone, enviar: IconSend, alvo: IconTarget, check: IconCheck, ajustes: IconSettings, carteira: IconWallet, atleta: IconAthlete, info: IconInfo, ajuda: IconInfo, tendencia: IconTrend };

// O que cada destino lê ao abrir: começa a ler quando o dedo encosta, antes do clique (some o carregando da tela do dinheiro).
const AQUECER = { "/treinador/financeiro": () => [RECURSOS.financeiro(), RECURSOS.alunos()] };

export default function Mais() {
  const navigate = useNavigate();
  const { isDemo } = useAuth();
  // O que espera resposta dentro de Comunicar (caixa de entrada e vídeos para corrigir) aparece no cartão da própria Mais.
  const { data: caixa } = useCaixa();
  const { data: revisoes } = useRevisoesVideo();
  const { data: suporte } = useSuporteResumo();
  const naComunicacao = (caixa?.naoLidos || 0) + (revisoes || []).filter((r) => r.status === "pendente").length;
  return (
    <div className="px-[18px] pt-5 pb-8 escalonar">
      <Titulo>Mais</Titulo>
      <div className="text-[0.8125rem] text-muted mb-1">Nada aqui precisa de você todo dia.</div>
      {BLOCOS_MAIS.map((b) => (
        <section key={b.chave} data-testid={`mais-${b.chave}`} aria-label={b.titulo}>
          <div className="f-secao mt-5 mb-2"><h2>{b.titulo}</h2></div>
          <ListaLinhas>
            {b.itens.map(({ to, icone, nome, detalhe, comunicar, suporte: ehSuporte }) => (
              <LinhaLink key={to} icon={ICONES[icone]} titulo={nome} sub={detalhe} badge={comunicar ? naComunicacao : ehSuporte ? suporte?.naoLidos || 0 : 0} onClick={() => navigate(to)} onPointerDown={isDemo ? undefined : () => (AQUECER[to]?.() || []).forEach(aquecer)} />
            ))}
          </ListaLinhas>
        </section>
      ))}
    </div>
  );
}
