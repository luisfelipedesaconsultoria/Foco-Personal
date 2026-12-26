import React from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import { useSuporteResumo, useVendas } from "../../hooks/useData";
import { Sheet } from "../../components/ui";
import ListaInteressados from "../../components/ListaInteressados";
import CartaoRetencao from "../../components/CartaoRetencao";
import { IconChevronRight } from "../../icons";
import { BLOCOS_NEGOCIO } from "../../lib/navegacao";
import { reais } from "../../lib/fila";
import { plural } from "../../lib/format";
import { useAuth } from "../../hooks/useAuth";
import { aquecer, RECURSOS } from "../../lib/recursos";

// Quem está se afastando: os motivos que falam de frequência e sumiço.
const DE_RISCO = ["sumiu", "queda", "faltas", "sem_checkin"];
// O que cada destino lê ao abrir: começa a ler quando o dedo encosta, antes do clique (some o carregando da tela do dinheiro).
const AQUECER = { "/treinador/financeiro": () => [RECURSOS.financeiro(), RECURSOS.alunos()] };

function Numero({ rotulo, valor, erro }) {
  return (
    <div className="chanfro c9 bg-superficie px-2.5 py-2 min-w-0 flex flex-col justify-between gap-0.5">
      <span className="block text-selo text-texto-2 leading-tight">{rotulo}</span>
      <span className={`block text-numero-medio font-extrabold tabular-nums truncate ${erro ? "fila-tom-erro" : ""}`}>{valor}</span>
    </div>
  );
}

// "Negócio": o dinheiro do mês em cima e, abaixo, o que não é do atendimento: receber, crescer, o que anda sozinho e a conta.
export default function Negocio() {
  const navigate = useNavigate();
  const { atencao } = useOutletContext();
  const { isDemo } = useAuth();
  const [params, setParams] = useSearchParams();
  const { data: suporte } = useSuporteResumo();
  const { data: vendas } = useVendas();
  const fechar = () => setParams({}, { replace: true });

  const resumo = atencao.financeiro?.resumo;
  const mes = new Date().toLocaleDateString("pt-BR", { month: "long" });
  const emRisco = (atencao.itensAlunos || []).filter((i) => i.motivos.some((m) => DE_RISCO.includes(m.tipo)));
  // O que acompanha cada linha, à direita: só quando há o que dizer.
  const contado = (n, um, varios) => (n > 0 ? plural(n, um, varios) : null);
  const selos = {
    abertas: contado(atencao.financeiro?.pendencias?.length, "aberta", "abertas"),
    pedidos: contado(atencao.interessados?.length, "novo", "novos"),
    comunicacao: contado((atencao.novidades || 0) + (atencao.videos?.length || 0), "novo", "novos"),
    sumindo: emRisco.length || null,
    suporte: contado(suporte?.naoLidos, "resposta", "respostas"),
  };

  return (
    <div className="px-[18px] pt-5 pb-8 page-enter">
      <Titulo>Negócio</Titulo>
      <section aria-label={`Dinheiro de ${mes}`} data-testid="negocio-numeros">
        <div className="flex items-end gap-2.5 flex-wrap">
          <span className="fila-numero longo" data-testid="negocio-recebido">{resumo ? reais(resumo.recebidoMes) : "…"}</span>
          <span className="text-apoio text-texto-2 pb-0.5">reais recebidos em {mes}</span>
        </div>
        <div className={`grid gap-2 mt-3 ${vendas?.ativo !== false && vendas?.resumo ? "grid-cols-3" : "grid-cols-2"}`}>
          <Numero rotulo="A receber" valor={resumo ? reais(resumo.aReceber) : "…"} />
          <Numero rotulo="Atrasado" valor={resumo ? reais(resumo.atrasado) : "…"} erro={resumo?.atrasado > 0} />
          {vendas?.ativo !== false && vendas?.resumo && <Numero rotulo="Avulsas no mês" valor={reais(vendas.resumo.recebidoMes)} />}
        </div>
      </section>

      {BLOCOS_NEGOCIO.map((b) => (
        <section key={b.chave} data-testid={`negocio-${b.chave}`} aria-label={b.titulo}>
          <div className="f-secao mt-5 mb-2"><h2>{b.titulo}</h2></div>
          <div className="chanfro c12 bg-superficie linhas">
            {b.itens.map(({ to, nome, selo }) => (
              <button key={to} type="button" onClick={() => navigate(to)} onPointerDown={isDemo ? undefined : () => (AQUECER[to]?.() || []).forEach(aquecer)} className="w-full min-h-[48px] px-3.5 py-2 flex items-center gap-2 text-left toque">
                <span className="flex-1 min-w-0 text-corpo font-bold leading-snug">{nome}</span>
                {selo && selos[selo] && <span className="text-legenda text-texto-2 flex-shrink-0">{selos[selo]}</span>}
                <IconChevronRight size={16} className="flex-shrink-0 text-texto-2" />
              </button>
            ))}
          </div>
        </section>
      ))}

      {params.get("pedidos") && (
        <Sheet title="Pedidos de novos alunos" onClose={fechar}>
          <div data-testid="pedidos">
            {atencao.interessados?.length ? (
              <ListaInteressados interessados={atencao.todosInteressados} marcar={atencao.marcarInteressado} soPendentes />
            ) : (
              <p className="text-apoio text-texto-2 leading-snug">Nenhum pedido esperando você. Quando alguém tocar em “Quero treinar” na sua página, ele aparece aqui e na fila da Hoje.</p>
            )}
          </div>
        </Sheet>
      )}

      {params.get("sumindo") && (
        <Sheet title="Quem está sumindo" onClose={fechar}>
          <div data-testid="sumindo">
            <CartaoRetencao alunos={atencao.alunos} />
            {emRisco.length ? (
              <div className="f-linhas mt-3">
                {emRisco.map((i) => (
                  <button key={i.alunoId} type="button" onClick={() => navigate(`/treinador/alunos/${i.alunoId}`)} className="f-linha toque" aria-label={`Ver ${i.nome}`}>
                    <span className="g">
                      <b>{i.nome}</b>
                      <span className="s">{i.motivos.filter((m) => DE_RISCO.includes(m.tipo)).map((m) => m.texto).join(" · ")}</span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-apoio text-texto-2 mt-3">Ninguém se afastando agora.</p>
            )}
          </div>
        </Sheet>
      )}
    </div>
  );
}
