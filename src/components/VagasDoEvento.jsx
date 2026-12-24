import React, { useState } from "react";
import { useAgendaAcoes, useInscritosEvento } from "../hooks/useData";
import { useToast } from "./Toast";
import { BarraProgresso, PrimaryButton, OutlineButton, Spinner, inputCls, Campo, BotaoPequeno } from "./ui";
import { textoVagas, acaoDeVagas } from "../lib/agendaUi";

// Quem está dentro e quem espera, para o personal. Cada linha pode ser removida (a vaga vai para o próximo da espera).
function ListaInscritos({ ev, onMudou }) {
  const { data, loading, refetch } = useInscritosEvento(ev.agendaId, ev.quando);
  const acoes = useAgendaAcoes();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(null);
  const remover = async (alunoId) => {
    setOcupado(alunoId);
    try {
      await acoes("remover", { agendaId: ev.agendaId, ocorrencia: ev.quando, alunoId });
      toast("Removido da lista.", "ok");
      await refetch(true);
      onMudou(false);
    } catch (err) {
      toast(err.message || "Não foi possível remover.");
    } finally {
      setOcupado(null);
    }
  };
  const lista = data?.inscritos || [];
  if (loading && !data) return <div className="py-3 flex justify-center"><Spinner size={18} /></div>;
  if (!lista.length) return <div className="text-apoio text-texto-2 mt-2">Ninguém se inscreveu ainda.</div>;
  return (
    <ul className="mt-2 divide-y divide-linha" data-testid="vagas-inscritos">
      {lista.map((i) => (
        <li key={i.alunoId} className="flex items-center gap-3 min-h-[44px]">
          <span className="flex-1 min-w-0 truncate text-corpo font-bold">{i.nome}</span>
          <span className={`text-legenda font-extrabold ${i.situacao === "confirmada" ? "text-marca-texto" : "text-texto-2"}`}>{i.situacao === "confirmada" ? "Confirmado" : "Na espera"}</span>
          <BotaoPequeno onClick={() => remover(i.alunoId)} disabled={ocupado === i.alunoId} aria-label={`Remover ${i.nome} da lista`}  variante="destrutivo">Remover</BotaoPequeno>
        </li>
      ))}
    </ul>
  );
}

// Vagas de um evento. O aluno entra, espera ou sai; o personal vê a lista e muda o limite (deixar vazio tira o limite).
export default function VagasDoEvento({ ev, ehTreinador, onMudou }) {
  const acoes = useAgendaAcoes();
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const [vagas, setVagas] = useState(ev.vagas ? String(ev.vagas) : "");
  if (ehTreinador ? !(ev.tipo === "evento" && ev.paraTodos) : !ev.vagas) return null;

  const rodar = async (acao, corpo, mensagem, fecha = true) => {
    setOcupado(true);
    try {
      const r = await acoes(acao, corpo);
      toast(typeof mensagem === "function" ? mensagem(r) : mensagem, "ok");
      onMudou(fecha);
    } catch (err) {
      toast(err.message || "Não foi possível concluir.");
    } finally {
      setOcupado(false);
    }
  };

  if (ehTreinador) {
    const n = vagas.trim() === "" ? null : Number(vagas);
    const valido = n === null || (Number.isInteger(n) && n >= 1 && n <= 500);
    return (
      <div className="rounded-cartao bg-superficie-2 px-4 py-3 mt-2" data-testid="vagas-evento">
        <div className="flex justify-between font-bold text-corpo">
          <span>Vagas</span>
          <span data-testid="vagas-contagem">{textoVagas(ev) || "Sem limite"}</span>
        </div>
        {ev.vagas ? <div className="mt-2"><BarraProgresso pct={Math.min(100, ((ev.confirmados || 0) / ev.vagas) * 100)} altura={6} rotulo="Vagas preenchidas" /></div> : null}
        {ev.vagas ? <ListaInscritos ev={ev} onMudou={onMudou} /> : <div className="text-legenda text-texto-2 mt-1.5 leading-relaxed">Defina um limite para o aluno se inscrever pelo app. Passou do limite, ele entra na lista de espera.</div>}
        <Campo rotulo="Limite de vagas" dica="Deixe vazio para tirar o limite.">
          <input className={inputCls} inputMode="numeric" value={vagas} maxLength={3} placeholder="Sem limite" aria-label="Limite de vagas" data-testid="vagas-limite" onChange={(e) => setVagas(e.target.value.replace(/\D/g, ""))} />
        </Campo>
        <OutlineButton disabled={ocupado || !valido || n === (ev.vagas || null)} onClick={() => rodar("atualizar", { id: ev.agendaId, vagas: n }, n ? `Limite de ${n} vagas salvo.` : "Limite removido.", true)}>Salvar limite</OutlineButton>
      </div>
    );
  }

  const a = acaoDeVagas(ev);
  return (
    <>
      <div className="rounded-cartao bg-superficie-2 px-4 py-3 mt-2" data-testid="vagas-evento">
        <div className="flex justify-between font-bold text-corpo">
          <span>Vagas</span>
          <span data-testid="vagas-contagem">{textoVagas(ev)}</span>
        </div>
        <div className="mt-2"><BarraProgresso pct={Math.min(100, ((ev.confirmados || 0) / ev.vagas) * 100)} altura={6} rotulo="Vagas preenchidas" /></div>
        {a && <div className="text-apoio text-texto-2 mt-2 leading-relaxed" data-testid="vagas-texto">{a.texto}</div>}
      </div>
      {a && a.tipo === "entrar" && (
        <PrimaryButton disabled={ocupado} data-testid="vagas-entrar" onClick={() => rodar("inscrever", { agendaId: ev.agendaId, ocorrencia: ev.quando }, (r) => (r?.situacao === "espera" ? "Você entrou na lista de espera." : "Vaga garantida!"))}>{a.rotulo}</PrimaryButton>
      )}
      {a && a.tipo === "sair" && (
        <OutlineButton disabled={ocupado} data-testid="vagas-sair" onClick={() => rodar("desistir", { agendaId: ev.agendaId, ocorrencia: ev.quando }, "Você saiu da lista.")}>{a.rotulo}</OutlineButton>
      )}
    </>
  );
}
