import React, { useState } from "react";
import { useAlunos } from "../../hooks/useData";
import { Avatar, Chip, Spinner, inputCls } from "../ui";
import Interruptor from "../Interruptor";
import { alunoAtivo } from "../../lib/situacaoAluno";

// O aviso da aula no sininho dos alunos é escolha do personal: ligado ou não, com o texto que ele quiser e para todos
// ou só para alguns alunos. `valor` = { ativo, texto, alunoIds } (alunoIds null = todos os ativos).
// Ao abrir a sala a pergunta é "Avisar os alunos agora?" e a resposta padrão é sim; quem quer testar a sala sem avisar desliga ali mesmo.
export const AVISO_VAZIO = { ativo: false, texto: "", alunoIds: null };
export const AVISO_AO_ABRIR = { ativo: true, texto: "", alunoIds: null };

export function AvisoDaAula({ valor, onChange, rotulo = "Avisar os alunos no sininho", ajuda = "Desligado: ninguém recebe aviso. Ligue para mandar a notificação de que a aula vai começar.", placeholder = "Ex.: Traga uma toalha e chegue 5 min antes." }) {
  const { data: alunos, loading } = useAlunos();
  const [busca, setBusca] = useState("");
  const ativos = (alunos || []).filter(alunoAtivo);
  const escolhendo = Array.isArray(valor.alunoIds);
  const lista = ativos.filter((x) => !busca.trim() || String(x.nome).toLowerCase().includes(busca.trim().toLowerCase()));
  const marcado = (id) => escolhendo && valor.alunoIds.includes(id);
  const alternar = (id) => onChange({ ...valor, alunoIds: marcado(id) ? valor.alunoIds.filter((x) => x !== id) : [...(valor.alunoIds || []), id] });
  const todosMarcados = lista.length > 0 && lista.every((x) => marcado(x.id));

  return (
    <div data-testid="aviso-da-aula" className="mt-4 rounded-cartao border border-linha/70 bg-superficie/70 p-3.5">
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="font-bold text-corpo">{rotulo}</div>
          <div className="text-selo text-texto-2 mt-0.5 leading-relaxed">{valor.ativo ? "Quem for escolhido recebe a notificação no sininho (e no celular, se tiver os avisos ligados)." : ajuda}</div>
        </div>
        <Interruptor ligado={valor.ativo} onChange={() => onChange({ ...valor, ativo: !valor.ativo })} rotulo={rotulo} />
      </div>
      {valor.ativo && (
        <div className="mt-3 space-y-3">
          <label className="block text-legenda font-bold text-texto-2">
            Texto do aviso (opcional)
            <textarea data-testid="texto-do-aviso" className={`${inputCls} resize-none mt-1.5`} rows={3} maxLength={240} value={valor.texto} onChange={(e) => onChange({ ...valor, texto: e.target.value })} placeholder={placeholder} aria-label="Texto do aviso" />
            <span className="block text-right text-selo font-semibold mt-0.5">{valor.texto.length}/240</span>
          </label>
          <div>
            <div className="text-legenda font-bold text-texto-2 mb-1.5">Quem recebe</div>
            <div className="flex gap-2" role="group" aria-label="Quem recebe o aviso">
              <Chip ativo={!escolhendo} onClick={() => onChange({ ...valor, alunoIds: null })} className="flex-1" data-testid="aviso-todos">Todos os alunos</Chip>
              <Chip ativo={escolhendo} onClick={() => onChange({ ...valor, alunoIds: valor.alunoIds || [] })} className="flex-1" data-testid="aviso-escolher">Escolher alunos</Chip>
            </div>
          </div>
          {escolhendo && (
            <div>
              <input className={`${inputCls} !mb-2`} placeholder="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar aluno para avisar" />
              {loading && !alunos ? (
                <div className="py-4 flex justify-center"><Spinner size={18} color="rgb(var(--cor-marca))" /></div>
              ) : lista.length === 0 ? (
                <div className="text-apoio text-texto-2 py-3 text-center">{busca ? "Nenhum aluno com esse nome." : "Você ainda não tem alunos ativos."}</div>
              ) : (
                <>
                  <button type="button" onClick={() => onChange({ ...valor, alunoIds: todosMarcados ? [] : [...new Set([...(valor.alunoIds || []), ...lista.map((x) => x.id)])] })} className="min-h-[40px] text-apoio font-extrabold text-marca-texto">
                    {todosMarcados ? "Desmarcar todos" : `Marcar todos (${lista.length})`}
                  </button>
                  <div data-testid="lista-aviso" className="space-y-1.5 max-h-[30vh] overflow-y-auto">
                    {lista.map((x) => (
                      <button type="button" key={x.id} onClick={() => alternar(x.id)} aria-pressed={marcado(x.id)} className="w-full min-h-[46px] rounded-cartao border px-3 py-1.5 flex items-center gap-3 text-left toque" style={{ borderColor: marcado(x.id) ? "rgb(var(--cor-marca))" : "rgb(var(--cor-linha))" }}>
                        <Avatar initials={String(x.nome).slice(0, 2).toUpperCase()} src={x.fotoUrl} color="rgb(var(--cor-marca))" />
                        <span className="flex-1 min-w-0 font-bold text-corpo break-words">{x.nome}</span>
                        <span className="w-6 h-6 rounded-controle border flex items-center justify-center flex-shrink-0 text-legenda font-extrabold" style={{ borderColor: "rgb(var(--cor-marca))", background: marcado(x.id) ? "rgb(var(--cor-marca))" : undefined, color: "rgb(var(--cor-on-marca))" }}>{marcado(x.id) ? "✓" : ""}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="text-legenda text-texto-2 mt-2">{valor.alunoIds.length ? `${valor.alunoIds.length} ${valor.alunoIds.length === 1 ? "aluno escolhido" : "alunos escolhidos"}.` : "Marque ao menos um aluno (ou escolha Todos os alunos)."}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// O que vai para o servidor: nada quando desligado; com a escolha de alunos vazia o botão fica bloqueado antes de chegar aqui.
export const avisoParaEnvio = (v) => (v?.ativo ? { ativo: true, texto: v.texto.trim() || undefined, alunoIds: Array.isArray(v.alunoIds) ? v.alunoIds : undefined } : null);
export const avisoInvalido = (v) => !!v?.ativo && Array.isArray(v.alunoIds) && v.alunoIds.length === 0;
