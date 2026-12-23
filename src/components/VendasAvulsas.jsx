import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Card, EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton, Recolhe, RotuloCampo, Sheet } from "./ui";
import { useToast } from "./Toast";
import { useAvaliados, useAvaliadosAcoes, useVendas, useVendasAcoes } from "../hooks/useData";
import { formatBRL, formatDateBR } from "../lib/format";
import { textoDoSaldo } from "../lib/vendas";
import { IconPlus, IconWallet } from "../icons";

const VISIVEIS = 6;
const COR_PAGO = ["rgb(var(--c-sucesso-texto))", "rgb(var(--c-marca) / 0.14)"];
const COR_ABERTO = ["rgb(var(--c-atencao-texto))", "rgb(var(--c-atencao-texto) / 0.14)"];

function Numero({ rotulo, valor, testid }) {
  return (
    <div className="min-w-0">
      <div className="text-[0.6875rem] font-bold uppercase tracking-wide text-muted">{rotulo}</div>
      <div className="font-num text-[1.25rem] leading-tight mt-1 break-words" data-testid={testid}>{valor}</div>
    </div>
  );
}

// Uma venda: quem comprou, o quê, o saldo do pacote e se já foi recebida.
function LinhaVenda({ v, onClick }) {
  const [cor, fundo] = v.status === "pago" ? COR_PAGO : COR_ABERTO;
  return (
    <button onClick={onClick} className="toque w-full min-h-[60px] rounded-[14px] bg-surface2 px-3.5 py-2.5 text-left flex items-center justify-between gap-3" data-testid="venda-linha">
      <span className="min-w-0">
        <span className="block font-bold text-[0.9375rem] break-words">{v.pessoa.nome}</span>
        <span className="block text-[0.75rem] text-muted mt-0.5 break-words">{[v.titulo, textoDoSaldo(v)].filter(Boolean).join(" · ")}</span>
      </span>
      <span className="text-right flex-shrink-0">
        <span className="block font-num text-[0.9375rem]">{formatBRL(v.valorTotal)}</span>
        <span className="block mt-1"><Badge color={cor} bg={fundo}>{v.status === "pago" ? "Recebido" : "A receber"}</Badge></span>
      </span>
    </button>
  );
}

// Detalhe de uma venda e o que o personal pode fazer com ela.
function DetalheVenda({ v, onClose, onMudou }) {
  const toast = useToast();
  const agir = useVendasAcoes();
  const [ocupado, setOcupado] = useState(false);
  const [apagar, setApagar] = useState(false);

  const fazer = async (acao, corpo, msg) => {
    setOcupado(true);
    try {
      await agir(acao, { id: v.id, ...corpo });
      toast(msg, "ok");
      onMudou();
      if (acao === "excluir" || acao === "pagar") onClose();
    } catch (err) {
      toast(err.message || "Não foi possível agora.");
    } finally {
      setOcupado(false);
      setApagar(false);
    }
  };

  const linhas = [
    ["Para", v.pessoa.nome],
    ["Valor", v.tipo === "pacote" ? `${v.quantidade} × ${formatBRL(v.valorHora)}${v.desconto ? `, menos ${formatBRL(v.desconto)}` : ""} = ${formatBRL(v.valorTotal)}` : formatBRL(v.valorTotal)],
    ["Venda de", formatDateBR(v.data)],
    ...(v.tipo === "pacote" ? [["Aulas", textoDoSaldo(v)]] : []),
    ["Recebimento", v.status === "pago" ? `Recebido${v.pagoEm ? ` em ${formatDateBR(v.pagoEm)}` : ""}` : "A receber"],
  ];

  return (
    <Sheet title={v.titulo} onClose={onClose}>
      <dl className="grid gap-2" data-testid="venda-detalhe">
        {linhas.map(([r, t]) => (
          <div key={r} className="flex items-start justify-between gap-4 text-[0.875rem]">
            <dt className="text-muted flex-shrink-0">{r}</dt>
            <dd className="font-bold text-right break-words">{t}</dd>
          </div>
        ))}
      </dl>
      {v.tipo === "pacote" && (
        <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">
          Cada dia de aula dá baixa sozinho: atendimento registrado por você ou presença marcada, a partir do dia da venda. Para uma aula que o sistema não viu, use o botão abaixo.
        </div>
      )}
      <div className="grid gap-2 mt-4">
        {v.status === "pendente" && <PrimaryButton onClick={() => fazer("pagar", {}, "Venda marcada como recebida.")} disabled={ocupado} data-testid="venda-pagar">Marcar como recebida</PrimaryButton>}
        {v.tipo === "pacote" && v.saldo > 0 && (
          <OutlineButton onClick={() => fazer("ajustar", { delta: 1 }, "Aula somada ao pacote.")} disabled={ocupado} data-testid="venda-baixa">Dei uma aula (dar baixa em 1)</OutlineButton>
        )}
        {v.tipo === "pacote" && v.usadas > 0 && (
          <OutlineButton onClick={() => fazer("ajustar", { delta: -1 }, "Baixa desfeita.")} disabled={ocupado} data-testid="venda-desfazer">Desfazer uma baixa</OutlineButton>
        )}
        <OutlineButton onClick={() => (apagar ? fazer("excluir", {}, "Venda apagada.") : setApagar(true))} disabled={ocupado} data-testid="venda-apagar">
          {apagar ? "Toque de novo para apagar a venda" : "Apagar venda"}
        </OutlineButton>
      </div>
    </Sheet>
  );
}

// Quem ainda não é aluno: a ficha de quem comprou uma aula ou um pacote (ou fez uma avaliação avulsa).
function Avaliados({ lista, onMudou }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { excluir } = useAvaliadosAcoes();
  const [apagando, setApagando] = useState(null);
  const apagar = async (a) => {
    if (apagando !== a.id) return setApagando(a.id);
    try {
      await excluir(a.id);
      toast("Ficha apagada, com as vendas dessa pessoa.", "ok");
      onMudou();
    } catch (err) {
      toast(err.message || "Não foi possível apagar.");
    }
    setApagando(null);
  };
  return (
    <Recolhe titulo="Quem ainda não é aluno" resumo={lista.length ? `${lista.length} ${lista.length === 1 ? "pessoa" : "pessoas"}` : "Ninguém ainda"} data-testid="vendas-avaliados">
      {lista.length === 0 && <div className="text-[0.8125rem] text-muted leading-relaxed">As pessoas a quem você vender uma aula ou fizer uma avaliação avulsa ficam aqui, sem precisar ser alunos.</div>}
      <div className="grid gap-2">
        {lista.map((a) => (
          <div key={a.id} className="rounded-[14px] bg-surface2 px-3.5 py-2.5" data-testid="avaliado-linha">
            <div className="font-bold text-[0.9375rem] break-words">{a.nome}</div>
            <div className="text-[0.75rem] text-muted mt-0.5">{[a.telefone, a.consentimento ? "Autorizou o uso dos dados" : "Sem autorização registrada"].filter(Boolean).join(" · ")}</div>
            <div className="flex flex-wrap gap-2 mt-2">
              <button onClick={() => navigate(`/treinador/vender?avaliado=${a.id}`)} className="f-btn-sm f-btn-s btn-3d justify-center" aria-label={`Vender para ${a.nome}`}>Vender</button>
              <button onClick={() => navigate(`/treinador/avaliacao-avulsa?avaliado=${a.id}`)} className="f-btn-sm f-btn-s btn-3d justify-center" aria-label={`Avaliar ${a.nome}`}>Avaliar</button>
              <button onClick={() => navigate("/treinador/alunos/novo", { state: { avaliado: { nome: a.nome, email: a.email, telefone: a.telefone } } })} className="f-btn-sm f-btn-s btn-3d justify-center" aria-label={`Cadastrar ${a.nome} como aluno`}>Virar aluno</button>
              <button onClick={() => apagar(a)} className="f-btn-sm f-btn-s btn-3d justify-center" aria-label={`Apagar a ficha de ${a.nome}`}>{apagando === a.id ? "Toque de novo" : "Apagar ficha"}</button>
            </div>
          </div>
        ))}
      </div>
    </Recolhe>
  );
}

// A aba Vendas do Financeiro: o que o personal vendeu fora da mensalidade (aula avulsa e pacote de aulas) e quem ainda não é aluno.
export default function VendasAvulsas() {
  const navigate = useNavigate();
  const { data, loading, error, refetch, reload } = useVendas();
  const { data: av, refetch: refetchAvaliados } = useAvaliados();
  const [aberta, setAberta] = useState(null);
  const [todas, setTodas] = useState(false);

  if (loading && !data) return <ListaSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  const { vendas, resumo } = data;
  const mostrar = todas ? vendas : vendas.slice(0, VISIVEIS);
  const selecionada = aberta ? vendas.find((v) => v.id === aberta) : null;
  const recarregar = () => {
    refetch();
    refetchAvaliados();
  };

  return (
    <div data-testid="vendas-avulsas">
      <Card featured data-testid="vendas-resumo">
        <RotuloCampo>Aulas avulsas e pacotes</RotuloCampo>
        <div className="grid grid-cols-3 gap-3">
          <Numero rotulo="A receber" valor={formatBRL(resumo.aReceber)} testid="vendas-a-receber" />
          <Numero rotulo="Recebido no mês" valor={formatBRL(resumo.recebidoMes)} testid="vendas-recebido" />
          <Numero rotulo="Aulas restantes" valor={String(resumo.aulasRestantes)} testid="vendas-aulas-restantes" />
        </div>
        <PrimaryButton onClick={() => navigate("/treinador/vender")} className="mt-4" data-testid="vendas-nova"><IconPlus size={16} /> Nova venda</PrimaryButton>
      </Card>

      <div className="mt-4">
        {vendas.length === 0 ? (
          <EmptyState icon={IconWallet} title="Nenhuma venda ainda" description="Venda uma aula avulsa ou um pacote de aulas: o valor, o saldo de aulas e o recebimento ficam aqui." />
        ) : (
          <div className="grid gap-2" data-testid="vendas-lista">
            {mostrar.map((v) => <LinhaVenda key={v.id} v={v} onClick={() => setAberta(v.id)} />)}
            {vendas.length > VISIVEIS && (
              <button onClick={() => setTodas((t) => !t)} className="min-h-[44px] text-[0.8125rem] font-bold text-greenText">
                {todas ? "Mostrar menos" : `Ver todas (${vendas.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      <Avaliados lista={av?.avaliados || []} onMudou={recarregar} />

      {selecionada && <DetalheVenda v={selecionada} onClose={() => setAberta(null)} onMudou={recarregar} />}
    </div>
  );
}
