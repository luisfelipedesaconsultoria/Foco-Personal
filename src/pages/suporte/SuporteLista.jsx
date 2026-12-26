import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import { Chip, ListaLinhas, Recolhe, EmptyState, ErrorState, ListaSkeleton } from "../../components/ui";
import { AssuntosRapidos, NovoChamado, LinhaChamado, AvisosDoAparelho } from "../../components/Suporte";
import { useSuporte } from "../../hooks/useData";
import { IconInfo } from "../../icons";

const FILTROS_ADMIN = [
  ["espera_admin", "Esperando você"],
  ["espera_treinador", "Com o personal"],
  ["resolvido", "Resolvidos"],
];

// Suporte do personal: o que já está aberto vem primeiro (resposta nova no topo) e, logo abaixo, os assuntos de um toque.
function DoPersonal({ chamados }) {
  const navigate = useNavigate();
  const [assunto, setAssunto] = useState(null);
  const abertos = chamados.filter((c) => c.situacao !== "resolvido");
  const resolvidos = chamados.filter((c) => c.situacao === "resolvido");
  const abrir = (c) => navigate(`/treinador/suporte/${c.id}`);
  return (
    <>
      {abertos.length > 0 && (
        <section aria-label="Chamados abertos" data-testid="chamados-abertos">
          <div className="f-secao mt-4 mb-2"><h2>Seus chamados</h2></div>
          <ListaLinhas>{abertos.map((c) => <LinhaChamado key={c.id} chamado={c} papel="treinador" onClick={() => abrir(c)} />)}</ListaLinhas>
        </section>
      )}
      <section aria-label="Abrir um chamado">
        <div className="f-secao mt-5 mb-2"><h2>{abertos.length ? "Abrir outro chamado" : "Como podemos ajudar?"}</h2></div>
        <AssuntosRapidos onEscolher={setAssunto} />
      </section>
      {resolvidos.length > 0 && (
        <Recolhe titulo="Resolvidos" contagem={0} resumo={`${resolvidos.length} ${resolvidos.length === 1 ? "chamado" : "chamados"}`} semPadding className="!mt-5" data-testid="chamados-resolvidos">
          <ListaLinhas>{resolvidos.map((c) => <LinhaChamado key={c.id} chamado={c} papel="treinador" onClick={() => abrir(c)} />)}</ListaLinhas>
        </Recolhe>
      )}
      {assunto && <NovoChamado categoria={assunto} onClose={() => setAssunto(null)} />}
    </>
  );
}

// Suporte da administração: filtros por quem deve a resposta, com a contagem de cada um.
function DaAdministracao({ chamados }) {
  const navigate = useNavigate();
  const contagem = (s) => chamados.filter((c) => c.situacao === s).length;
  const [filtro, setFiltro] = useState(() => (contagem("espera_admin") > 0 ? "espera_admin" : "espera_treinador"));
  const lista = chamados.filter((c) => c.situacao === filtro);
  return (
    <>
      <div className="flex gap-2 overflow-x-auto -mx-[18px] px-[18px] mt-3 pb-1" role="group" aria-label="Filtrar chamados">
        {FILTROS_ADMIN.map(([id, rotulo]) => (
          <Chip key={id} ativo={filtro === id} onClick={() => setFiltro(id)} data-testid={`filtro-${id}`}>{rotulo} {contagem(id)}</Chip>
        ))}
      </div>
      {lista.length ? (
        <ListaLinhas className="mt-3">{lista.map((c) => <LinhaChamado key={c.id} chamado={c} papel="admin" onClick={() => navigate(`/admin/suporte/${c.id}`)} />)}</ListaLinhas>
      ) : (
        <div className="mt-3"><EmptyState icon={IconInfo} title="Nada por aqui" description={filtro === "espera_admin" ? "Nenhum chamado espera resposta sua." : "Nenhum chamado neste filtro."} /></div>
      )}
      <AvisosDoAparelho />
    </>
  );
}

export default function SuporteLista({ papel }) {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useSuporte();
  return (
    <div className="px-[18px] pt-4 pb-8 page-enter" data-testid="suporte-lista">
      {papel === "treinador" && <BotaoVoltar onClick={() => navigate("/treinador/negocio")}>Negócio</BotaoVoltar>}
      <Titulo>Suporte</Titulo>
      <div className="text-apoio text-texto-2 mt-1">{papel === "admin" ? "Chamados dos personais, os que esperam você primeiro." : "Fale direto com a administração do Foco Personal."}</div>
      {loading && !data ? (
        <div className="mt-4"><ListaSkeleton linhas={3} /></div>
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : papel === "admin" ? (
        <DaAdministracao chamados={data?.chamados || []} />
      ) : (
        <DoPersonal chamados={data?.chamados || []} />
      )}
    </div>
  );
}
