import React, { useMemo, useState } from "react";
import { Sheet, PrimaryButton, Spinner, inputCls } from "./ui";
import { useToast } from "./Toast";
import { useMudarTipo, useHistoricoDeTipo } from "../hooks/useTipoAluno";
import { TIPOS, ROTULOS, tipoDe } from "../lib/tipoAluno";

// Os três tipos de aluno e o que muda em cada um. É o texto que o personal lê para escolher; as regras mesmo ficam no servidor.
export const APOIO_DO_TIPO = {
  presencial: "Treina com você em horários marcados. Tem presença, falta, reposição e mensalidade.",
  consultoria: "Treino e acompanhamento online. Tem sessões e mensalidade, sem presença nem reposição.",
  avulso: "Compra aula ou pacote quando precisar. Sem mensalidade: o saldo de aulas fica em destaque.",
};

const ORIGEM = { cadastro: "no cadastro", personal: "por você", lote: "em lote", sistema: "tipo de partida" };

function quando(iso) {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

// Uma linha por tipo, só uma marcada. Serve à ficha, à aprovação e à mudança em lote.
export function SeletorTipoAluno({ valor, onChange, rotulo = "Tipo de aluno" }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="space-y-1.5" data-testid="seletor-tipo-aluno">
      {TIPOS.map((t) => {
        const ativo = valor === t;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => onChange(t)}
            data-tipo={t}
            className={`w-full min-h-[52px] rounded-controle border-[1.5px] px-3.5 py-2 flex items-center gap-3 text-left transition-colors ${ativo ? "border-marca bg-marca-fraca" : "border-linha bg-superficie"}`}
          >
            <span className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${ativo ? "border-marca" : "border-linha"}`} aria-hidden="true">
              {ativo && <span className="w-2.5 h-2.5 rounded-full bg-marca" />}
            </span>
            <span className="min-w-0">
              <span className="block font-bold text-corpo leading-snug">{ROTULOS[t]}</span>
              <span className="block text-legenda text-texto-2 leading-snug">{APOIO_DO_TIPO[t]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

// Linha do tempo: do tipo de partida até o atual. O histórico nunca é apagado.
function Historico({ alunoId, versao }) {
  const { historico, erro } = useHistoricoDeTipo(alunoId, versao);
  if (erro) return <div className="text-apoio text-erro mt-2">{erro}</div>;
  if (!historico) return <div className="mt-3 flex justify-center"><Spinner size={18} /></div>;
  return (
    <ol className="mt-2 space-y-1.5" data-testid="historico-tipo" aria-label="Histórico do tipo de aluno">
      {historico.map((h, i) => (
        <li key={`${h.em}-${i}`} className="text-apoio leading-snug">
          <span className="font-bold">{h.de ? `${h.deRotulo} → ${h.paraRotulo}` : h.paraRotulo}</span>
          <span className="text-texto-2"> · {quando(h.em)} · {ORIGEM[h.origem] || h.origem}{h.motivo ? ` · ${h.motivo}` : ""}</span>
        </li>
      ))}
    </ol>
  );
}

// Ficha do aluno: muda o tipo (com um motivo opcional) e mostra a linha do tempo.
export default function TipoDoAlunoSheet({ aluno, onClose, onMudou }) {
  const toast = useToast();
  const atual = tipoDe(aluno);
  const [tipo, setTipo] = useState(atual);
  const [motivo, setMotivo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [versao, setVersao] = useState(0);
  const mudar = useMudarTipo(onMudou);

  const salvar = async () => {
    setSalvando(true);
    try {
      const r = await mudar([aluno.id], tipo, motivo.trim());
      const a = r.alterados?.[0];
      toast(a ? `${String(aluno.nome).split(" ")[0]} agora é aluno ${ROTULOS[tipo].toLowerCase()}.${a.semHorario ? " Informe o horário de cada dia na rotina." : ""}` : "O tipo já era esse.", "ok");
      setVersao((v) => v + 1);
      setMotivo("");
      if (a) onClose();
    } catch (err) {
      toast(err.message || "Não foi possível mudar o tipo agora.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Sheet title="Tipo de aluno" onClose={onClose}>
      <SeletorTipoAluno valor={tipo} onChange={setTipo} />
      {tipo !== atual && (
        <>
          <input className={`${inputCls} mt-2.5`} aria-label="Motivo da mudança (opcional)" placeholder="Motivo (opcional)" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} />
          <div className="text-legenda text-texto-2 mt-2 leading-relaxed">Nada se perde: presenças, faltas, vendas e treinos continuam. Só as regras do novo tipo passam a valer.</div>
        </>
      )}
      <PrimaryButton onClick={salvar} disabled={tipo === atual} carregando={salvando} motivo="Escolha outro tipo para mudar." data-testid="salvar-tipo">Mudar para {ROTULOS[tipo].toLowerCase()}</PrimaryButton>
      <div className="f-secao mt-4"><h2>Histórico</h2></div>
      <Historico alunoId={aluno.id} versao={versao} />
    </Sheet>
  );
}

// Lista de alunos: reclassifica vários de uma vez. Quem já é do tipo escolhido não entra na conta.
export function MudarTipoEmLote({ alunos, onClose, onMudou }) {
  const toast = useToast();
  const [tipo, setTipo] = useState("presencial");
  const [marcados, setMarcados] = useState(() => new Set());
  const [salvando, setSalvando] = useState(false);
  const mudar = useMudarTipo(onMudou);
  const elegiveis = useMemo(() => (alunos || []).filter((a) => a.status !== "inativo"), [alunos]);
  const alvo = elegiveis.filter((a) => marcados.has(a.id) && tipoDe(a) !== tipo);

  const alternar = (id) => setMarcados((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const salvar = async () => {
    setSalvando(true);
    try {
      const r = await mudar(alvo.map((a) => a.id), tipo, "");
      toast(`${r.alterados.length} ${r.alterados.length === 1 ? "aluno mudou" : "alunos mudaram"} para ${ROTULOS[tipo].toLowerCase()}.`, "ok");
      onClose();
    } catch (err) {
      toast(err.message || "Não foi possível mudar agora.");
      setSalvando(false);
    }
  };

  return (
    <Sheet title="Mudar o tipo de vários alunos" onClose={onClose}>
      <div className="text-apoio text-texto-2 mb-2 leading-snug">Escolha o novo tipo e marque quem muda. O histórico de cada um guarda a mudança.</div>
      <SeletorTipoAluno valor={tipo} onChange={setTipo} rotulo="Novo tipo" />
      <div className="f-secao mt-4 mb-1"><h2>Quem muda</h2></div>
      <ul className="max-h-[38vh] overflow-y-auto" data-testid="lista-lote">
        {elegiveis.map((a) => (
          <li key={a.id}>
            <label className="f-linha cursor-pointer toque">
              <input type="checkbox" className="w-5 h-5 accent-[rgb(var(--cor-marca))]" checked={marcados.has(a.id)} onChange={() => alternar(a.id)} aria-label={`${a.nome}, hoje ${ROTULOS[tipoDe(a)].toLowerCase()}`} />
              <span className="g"><b>{a.nome}</b><span className="s">Hoje: {ROTULOS[tipoDe(a)]}</span></span>
            </label>
          </li>
        ))}
      </ul>
      <PrimaryButton onClick={salvar} disabled={!alvo.length} carregando={salvando} motivo="Marque quem vai mudar de tipo." data-testid="salvar-lote">
        {alvo.length ? `Mudar ${alvo.length} para ${ROTULOS[tipo].toLowerCase()}` : "Mudar tipo"}
      </PrimaryButton>
    </Sheet>
  );
}
