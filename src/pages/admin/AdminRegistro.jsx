import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import { useAdminRegistro, useAdminErros } from "../../hooks/useData";
import { Chip, EmptyState, ErrorState, ListaSkeleton } from "../../components/ui";
import BotaoVoltar from "../../components/BotaoVoltar";
import { IconList } from "../../icons";

// Grupos do filtro: cada ação do servidor (lib/auditoria.js) cai em um deles.
const GRUPOS = [
  ["todas", "Tudo", null],
  ["dinheiro", "Dinheiro", ["pagamento", "estorno", "mensalidade"]],
  ["contas", "Contas", ["convite", "link", "plano", "trial"]],
  ["regras", "Regras", ["config_pix", "config_plano"]],
  ["erros", "Erros", []],
];

const quando = (iso) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
};

// Erros do app e falhas de tarefas automáticas: mesmo erro numa mesma tela vira uma linha só, com a contagem. O push da administração leva para cá.
function ListaDeErros({ recurso: { data, loading, error, reload } }) {
  if (loading) return <ListaSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data?.length) return <div className="mt-4"><EmptyState icon={IconList} title="Nenhum erro registrado" description="Erros do app e falhas das tarefas automáticas aparecem aqui, sem dados pessoais." /></div>;
  return (
    <div className="mt-3" data-testid="admin-erros">
      {data.map((e) => (
        <div key={e.id} className="f-linha !block">
          <div className="font-bold text-apoio leading-snug break-words">{e.origem === "job" ? "Tarefa automática" : "App"}{e.area ? " · " + e.area : ""}: {e.mensagem}</div>
          <div className="text-legenda text-texto-2 mt-1">
            {[quando(e.ultimaVez), e.ocorrencias + (e.ocorrencias === 1 ? " vez" : " vezes"), e.rota, e.papel, e.versao ? "versão " + e.versao : null].filter(Boolean).join(" · ")}
          </div>
        </div>
      ))}
    </div>
  );
}

// Registro de ações da administração: quem mexeu em quê e quando (as últimas 100).
export default function AdminRegistro() {
  const navigate = useNavigate();
  const { data: registros, loading, error, reload } = useAdminRegistro();
  const [grupo, setGrupo] = useState("todas");
  const erros = useAdminErros();
  const acoes = GRUPOS.find(([id]) => id === grupo)[2];
  const lista = (registros || []).filter((r) => !acoes || acoes.includes(r.acao));

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <BotaoVoltar onClick={() => navigate("/admin/mais")}>Mais</BotaoVoltar>
      <Titulo>Registro de ações</Titulo>
      <div className="text-legenda text-texto-2 mt-0.5">Tudo que foi feito na administração, do mais novo para o mais antigo.</div>
      <div className="fileira mt-3">
        {GRUPOS.map(([id, rotulo]) => (
          <Chip key={id} ativo={grupo === id} onClick={() => setGrupo(id)}>{rotulo}</Chip>
        ))}
      </div>

      {grupo === "erros" ? (
        <ListaDeErros recurso={erros} />
      ) : loading ? (
        <ListaSkeleton />
      ) : error && !registros ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !lista.length ? (
        <div className="mt-4">
          <EmptyState icon={IconList} title="Nada registrado aqui" description="Pagamentos, estornos e mudanças de plano ou de regras aparecem neste registro." />
        </div>
      ) : (
        <div className="mt-3" data-testid="admin-registro">
          {lista.map((r) => (
            <div key={r.id} className="f-linha !block">
              <div className="font-bold text-apoio leading-snug break-words">{r.resumo}</div>
              <div className="text-legenda text-texto-2 mt-1">
                {quando(r.em)} · {r.rotulo}
                {r.por ? ` · ${r.por}` : ""}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
