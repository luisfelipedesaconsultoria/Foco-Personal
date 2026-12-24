import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useCaixa, useRevisoesVideo, useSuporteResumo } from "../../hooks/useData";
import { ListaLinhas, LinhaLink } from "../../components/ui";
import { IconSearch } from "../../icons";
import { ICONES_FUNCAO as ICONES } from "../../lib/iconesFuncao";
import BuscarFuncao from "../../components/BuscarFuncao";
import { BLOCOS_MAIS } from "../../lib/navegacao";
import { useAuth } from "../../hooks/useAuth";
import { aquecer, RECURSOS } from "../../lib/recursos";

// Mais (subtítulo "Financeiro, mensagens e mais"): o que não é do dia a dia, na ordem em que o negócio acontece (crescer, entregar e reter, receber, conta).
// Os blocos vêm de src/lib/navegacao.js. O que já tem casa própria não se repete aqui: Atenção fica em Hoje, a Agenda e os Alunos
// têm aba, Treinos e Avaliações são abas de Alunos, e os verbos do dia (atender, atribuir treino, avaliar, avisar, cobrar) estão no botão +.

// O que cada destino lê ao abrir: começa a ler quando o dedo encosta, antes do clique (some o carregando da tela do dinheiro).
const AQUECER = { "/treinador/financeiro": () => [RECURSOS.financeiro(), RECURSOS.alunos()] };

export default function Mais() {
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const [buscando, setBuscando] = useState(false);
  const { isDemo } = useAuth();
  // O que espera resposta dentro de Mensagens, vídeos e avisos (caixa de entrada e vídeos para corrigir) aparece no cartão da própria Mais.
  const { data: caixa } = useCaixa();
  const { data: revisoes } = useRevisoesVideo();
  const { data: suporte } = useSuporteResumo();
  const naComunicacao = (caixa?.naoLidos || 0) + (revisoes || []).filter((r) => r.status === "pendente").length;
  return (
    <div className="px-[18px] pt-5 pb-8 escalonar">
      <Titulo>Mais</Titulo>
      <div className="text-apoio text-texto-2 mb-1">Financeiro, mensagens e mais</div>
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
      <ListaLinhas className="mt-5">
        <LinhaLink icon={IconSearch} titulo="Buscar função" sub="Procure pelo que você quer fazer: vídeo, avaliação, Pix…" onClick={() => setBuscando(true)} data-testid="mais-buscar-funcao" />
      </ListaLinhas>
      {buscando && <BuscarFuncao papel="treinador" regras={treinador?.regras} onClose={() => setBuscando(false)} />}
    </div>
  );
}
