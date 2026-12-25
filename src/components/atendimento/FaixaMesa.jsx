import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAlunos, useAgenda } from "../../hooks/useData";
import { Sheet, PrimaryButton, Avatar } from "../ui";
import { hojeLocal } from "../../lib/agendaUi";
import { MESA_MAX, definirMesa, garantirNaMesa, mesaAtual, nomesDosBotoes, useMesa } from "../../lib/mesa";
import { IconCheck, IconSearch } from "../../icons";

// Faixa de alunos do atendimento presencial: cada aluno que o personal atende agora é um botão, centralizado no topo.
// Um toque troca de aluno (o treino aberto e os rascunhos de cada um ficam guardados); o "+" escolhe quem está na mesa.
// Os botões dividem a largura conforme a quantidade (2 alunos: largos; 3: médios) e, a partir de 4, a faixa rola de lado.
//   alunoId    o aluno aberto agora
//   destino    (id) => caminho da tela daquele aluno (cada tela diz para onde a troca vai)
//   compacta   versão baixa, das telas cheias (testes e treino)
//   sobreCampo a faixa está sobre o campo colorido da central
//   preencher  os botões dividem a largura toda da linha (central do atendimento, ao lado da seta de voltar)
// A faixa só aparece com 2 ou mais alunos nas telas cheias: as telas usam isto para reorganizar o topo.
export function useMesaVisivel(alunoId) {
  const { ids } = useMesa();
  return (ids.includes(alunoId) ? ids.length : ids.length + 1) >= 2;
}

export default function FaixaMesa({ alunoId, destino, compacta = false, sobreCampo = false, preencher = false, className = "" }) {
  const navigate = useNavigate();
  const { ids, estados } = useMesa();
  const { data: alunos } = useAlunos();
  const [escolhendo, setEscolhendo] = useState(false);
  const raiz = useRef(null);

  // Quem abre um atendimento entra na mesa sozinho (com a mesa cheia, o personal tira alguém no "+").
  useEffect(() => {
    garantirNaMesa(alunoId);
  }, [alunoId]);

  // Com 4 ou mais botões a faixa rola de lado: o aluno aberto fica à vista.
  useEffect(() => {
    raiz.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ inline: "center", block: "nearest" });
  }, [alunoId, ids.length]);

  const lista = ids.includes(alunoId) ? ids : [...ids, alunoId];
  const dados = lista.map((id) => (alunos || []).find((a) => a.id === id) || { id, nome: "Aluno" });
  const nomes = nomesDosBotoes(dados);

  const ir = (id) => {
    if (id !== alunoId) navigate(destino(id), { replace: true });
  };
  const confirmar = (novos) => {
    definirMesa(novos);
    setEscolhendo(false);
    // O aluno aberto saiu da mesa: abre o primeiro que ficou.
    if (novos.length && !novos.includes(alunoId)) navigate(destino(novos[0]), { replace: true });
  };

  // Telas cheias: com um aluno só não há o que trocar, então a faixa não ocupa espaço (o "+" está na central).
  if (compacta && lista.length < 2) return null;

  return (
    <>
      <div ref={raiz} className={`mesa ${compacta ? "mesa-compacta" : ""} ${preencher ? "mesa-cheia" : ""} ${sobreCampo ? "mesa-no-campo" : ""} ${className}`} role="group" aria-label="Alunos em atendimento" data-testid="faixa-mesa">
        {dados.map((a) => {
          const ativo = a.id === alunoId;
          const estado = estados[a.id] || "novo";
          return (
            <button key={a.id} type="button" onClick={() => ir(a.id)} aria-pressed={ativo} aria-current={ativo ? "true" : undefined} data-testid={`mesa-aluno-${a.id}`} className="mesa-chip" aria-label={`${a.nome}: ${estado === "treinando" ? "em andamento" : estado === "ok" ? "registrado" : "ainda não começou"}`}>
              <span className="mesa-nome">{nomes[a.id]}</span>
              <span className={`mesa-ponto mesa-ponto-${estado}`} aria-hidden="true" />
            </button>
          );
        })}
        <button type="button" onClick={() => setEscolhendo(true)} className="mesa-mais" aria-label="Escolher quem você atende agora" data-testid="mesa-mais">+</button>
      </div>
      {/* Fora do campo colorido: ali dentro o quadro herdaria a cor de texto do campo */}
      {escolhendo && createPortal(<EscolherAlunos ativo={alunoId} onClose={() => setEscolhendo(false)} onConfirmar={confirmar} />, document.body)}
    </>
  );
}

const minutosDe = (iso) => {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
};
const horaDe = (iso) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const iniciais = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

// "Quem está com você agora": os agendados para perto deste horário já vêm marcados; o resto é só tocar. Máximo de 6.
function EscolherAlunos({ ativo, onClose, onConfirmar }) {
  const hoje = hojeLocal();
  const { data: todos } = useAlunos();
  const { data: agenda } = useAgenda(hoje, hoje, null, "treinador");
  const [busca, setBusca] = useState("");
  const [marcados, setMarcados] = useState(() => {
    const ja = mesaAtual();
    return ja.length ? ja : ativo ? [ativo] : [];
  });

  const alunos = useMemo(() => (todos || []).filter((a) => !a.status || a.status === "ativo"), [todos]);
  // Agendados de hoje (um por aluno), com o horário; os de até 1 h antes ou 1 h 30 depois do horário de agora são "para agora".
  const agendados = useMemo(() => {
    const agora = new Date();
    const min = agora.getHours() * 60 + agora.getMinutes();
    const vistos = new Set();
    return (agenda?.eventos || [])
      .filter((e) => e.tipo === "agendado" && e.alunoId && alunos.some((a) => a.id === e.alunoId))
      .sort((a, b) => String(a.quando).localeCompare(String(b.quando)))
      .filter((e) => (vistos.has(e.alunoId) ? false : vistos.add(e.alunoId)))
      .map((e) => ({ id: e.alunoId, hora: horaDe(e.quando), agora: minutosDe(e.quando) - min <= 90 && min - minutosDe(e.quando) <= 60 }));
  }, [agenda, alunos]);

  // Os agendados para agora vêm marcados, somados a quem já estava na mesa.
  const [jaMarcouAgendados, setJaMarcouAgendados] = useState(false);
  useEffect(() => {
    if (jaMarcouAgendados || !agenda) return;
    setJaMarcouAgendados(true);
    setMarcados((m) => [...new Set([...m, ...agendados.filter((x) => x.agora).map((x) => x.id)])].slice(0, MESA_MAX));
  }, [agenda, agendados, jaMarcouAgendados]);

  const idsAgendados = new Set(agendados.map((x) => x.id));
  const q = busca.trim().toLowerCase();
  const passa = (a) => !q || String(a.nome).toLowerCase().includes(q);
  const outros = alunos.filter((a) => !idsAgendados.has(a.id) && passa(a)).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  const cheio = marcados.length >= MESA_MAX;
  const alternar = (id) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length >= MESA_MAX ? m : [...m, id]));

  const Linha = ({ a, sub, hora }) => {
    const on = marcados.includes(a.id);
    const travado = !on && cheio;
    return (
      <button type="button" onClick={() => alternar(a.id)} disabled={travado} aria-pressed={on} data-testid={`escolher-${a.id}`} className={`w-full flex items-center gap-3 min-h-[60px] px-3 rounded-cartao border-[1.5px] text-left text-texto ${on ? "border-marca bg-marca-fraca" : "border-linha bg-superficie"} ${travado ? "opacity-45" : ""}`}>
        <Avatar initials={iniciais(a.nome)} size={40} src={a.fotoUrl} />
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-corpo leading-snug truncate">{a.nome}</span>
          {sub && <span className="block text-legenda text-texto-2 truncate">{sub}</span>}
        </span>
        {hora && <span className="text-legenda font-extrabold text-texto-2 flex-shrink-0">{hora}</span>}
        <span className={`w-7 h-7 rounded-selo flex items-center justify-center flex-shrink-0 border-2 ${on ? "bg-marca border-marca text-sobre-marca" : "border-linha text-transparent"}`}><IconCheck size={15} /></span>
      </button>
    );
  };
  const subDe = (a) => [a.tipo === "presencial" ? "Presencial" : a.tipo === "consultoria" ? "Consultoria" : a.tipo === "avulso" ? "Avulso" : null, a.comTreino === false ? "sem treino ativo" : null].filter(Boolean).join(" · ");

  return (
    <Sheet title="Quem está com você agora" onClose={onClose}>
      <div data-testid="escolher-alunos">
        <p className="text-apoio text-texto-2 leading-snug -mt-2 mb-3">Marque quem você atende ao mesmo tempo (até {MESA_MAX}). Eles viram botões no topo e você troca de aluno com um toque.</p>
        <label className="flex items-center gap-2 min-h-[48px] rounded-cartao bg-superficie-2 border border-linha px-3.5">
          <IconSearch size={16} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar aluno" aria-label="Buscar aluno" className="bg-transparent flex-1 min-w-0 outline-none text-corpo" />
        </label>
        {agendados.length > 0 && !q && (
          <>
            <div className="text-selo font-extrabold tracking-[0.14em] uppercase text-texto-2 mt-4 mb-2">Agendados para hoje</div>
            <div className="space-y-2">{agendados.map((x) => { const a = alunos.find((y) => y.id === x.id); return a ? <Linha key={x.id} a={a} sub={subDe(a)} hora={x.hora} /> : null; })}</div>
          </>
        )}
        {outros.length > 0 && (
          <>
            <div className="text-selo font-extrabold tracking-[0.14em] uppercase text-texto-2 mt-4 mb-2">{agendados.length > 0 && !q ? "Outros alunos" : "Alunos"}</div>
            <div className="space-y-2">{outros.map((a) => <Linha key={a.id} a={a} sub={subDe(a)} />)}</div>
          </>
        )}
        {q && !outros.length && !agendados.some((x) => passa(alunos.find((y) => y.id === x.id) || {})) && <div className="text-corpo text-texto-2 text-center py-6">Nenhum aluno com esse nome.</div>}
        {cheio && <div className="text-legenda text-texto-2 mt-3" role="status">Máximo de {MESA_MAX} alunos ao mesmo tempo. Desmarque alguém para incluir outro.</div>}
        <PrimaryButton onClick={() => onConfirmar(marcados)} disabled={!marcados.length} data-testid="atender-mesa" className="!mt-4">
          {marcados.length === 0 ? "Escolha pelo menos 1 aluno" : marcados.length === 1 ? "Atender 1 aluno" : `Atender ${marcados.length} alunos`}
        </PrimaryButton>
      </div>
    </Sheet>
  );
}
