import React, { useMemo, useState } from "react";
import { Avatar, inputCls, OutlineButton } from "./ui";
import { useAlunos } from "../hooks/useData";
import { alunoAtivo } from "../lib/situacaoAluno";
import { IconSearch } from "../icons";
import BotaoVoltar from "./BotaoVoltar";

const iniciais = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Recentes: quem o personal escolheu por último na folha Ação ou na busca (guardado só neste aparelho).
const CHAVE = "recentes:alunos";
export const lerRecentes = () => {
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE) || "[]");
  } catch {
    return [];
  }
};
export const guardarRecente = (id) => {
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify([id, ...lerRecentes().filter((x) => x !== id)].slice(0, 8)));
  } catch {
    /* sem armazenamento */
  }
};

// "Para quem?": o conteúdo de uma folha que pergunta o aluno (os recentes primeiro, busca por nome). Serve à folha Ação e à Buscar função.
// `geral` ({ rotulo, onClick }) acrescenta a saída "Para todos os alunos".
export default function EscolherAluno({ onEscolher, onVoltar, geral = null }) {
  const { data: alunos } = useAlunos();
  const [busca, setBusca] = useState("");
  const ativos = useMemo(() => (alunos || []).filter(alunoAtivo), [alunos]);
  const recentes = useMemo(() => {
    const ids = lerRecentes();
    const dos = ids.map((id) => ativos.find((a) => a.id === id)).filter(Boolean);
    return [...dos, ...ativos.filter((a) => !ids.includes(a.id))];
  }, [ativos]);
  const lista = busca.trim() ? ativos.filter((a) => norm(a.nome).includes(norm(busca.trim()))) : recentes.slice(0, 6);
  return (
    <>
      <BotaoVoltar onClick={onVoltar}>Voltar</BotaoVoltar>
      <div className="relative">
        <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-texto-2" />
        <input className={`${inputCls} !pl-11`} placeholder="Buscar aluno" aria-label="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} autoFocus />
      </div>
      <div className="mt-3 space-y-1.5" data-testid="escolher-aluno">
        {!busca.trim() && <div className="text-legenda font-bold uppercase tracking-wide text-texto-2">Recentes</div>}
        {lista.map((al) => (
          <button
            key={al.id}
            onClick={() => {
              guardarRecente(al.id);
              onEscolher(al);
            }}
            className="w-full flex items-center gap-3 min-h-[52px] rounded-cartao bg-superficie-2 px-3.5 text-left"
          >
            <Avatar initials={iniciais(al.nome)} src={al.fotoUrl} size={34} />
            <span className="font-bold text-corpo break-words">{al.nome}</span>
          </button>
        ))}
        {!lista.length && <div className="text-apoio text-texto-2 py-3">Nenhum aluno encontrado.</div>}
      </div>
      {geral && <OutlineButton onClick={geral.onClick}>{geral.rotulo || "Para todos os alunos"}</OutlineButton>}
    </>
  );
}
