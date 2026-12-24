import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Abas, Card, EmptyState, inputCls, BotaoPequeno } from "./ui";
import { IconChevronRight, IconSearch, IconInfo } from "../icons";
import BotaoVoltar from "./BotaoVoltar";
import { useToast } from "./Toast";

const sem = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Tutorial do sistema (personal e aluno): grupos que abrem e fecham, uma busca e um botão Abrir em cada item que tem tela.
// O conteúdo mora em lib/tutorial.js (como usar) e lib/guiaMarketing.js (marketing e vendas). Um item pode trazer também
// `ganho` (como aquilo vira dinheiro) e `mensagem` (texto pronto, com botão de copiar). `abas` ({ lista: [[id, rótulo]], atual, trocar }) mostra o seletor de guias.
export default function Tutorial({ conteudo, voltar, abas }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [busca, setBusca] = useState("");
  const [abertos, setAbertos] = useState(() => new Set([conteudo.grupos[0].id]));
  const q = sem(busca.trim());

  const grupos = useMemo(() => {
    if (!q) return conteudo.grupos;
    return conteudo.grupos
      .map((g) => ({ ...g, itens: g.itens.filter((i) => sem([g.titulo, i.nome, i.para, i.ganho, i.mensagem, ...(i.como || [])].join(" ")).includes(q)) }))
      .filter((g) => g.itens.length);
  }, [conteudo, q]);

  const alternar = (id) =>
    setAbertos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const copiar = async (texto) => {
    try {
      await navigator.clipboard.writeText(texto);
      toast("Mensagem copiada. É só colar e trocar o que está entre colchetes.", "ok");
    } catch {
      toast("Não foi possível copiar. Segure o texto para copiar à mão.");
    }
  };

  return (
    <div className="px-[18px] pt-4 pb-8 page-enter" data-testid="tutorial">
      {voltar && (
        <BotaoVoltar onClick={() => navigate(voltar.to)}>{voltar.rotulo}</BotaoVoltar>
      )}
      <h1 className="font-display text-titulo font-bold leading-tight">{conteudo.titulo}</h1>
      <div className="text-apoio text-texto-2 mt-1 leading-relaxed">{conteudo.intro}</div>

      {abas && (
        <Abas abas={abas.lista} valor={abas.atual} onChange={abas.trocar} rotulo="Guias do tutorial" testidPrefixo="tutorial-aba-" className="mt-4" />
      )}

      <div className="relative mt-4">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-2 pointer-events-none"><IconSearch size={16} /></span>
        <input className={`${inputCls} !pl-10`} placeholder="Buscar (ex.: evento, Pix)" aria-label="Buscar no tutorial" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      <div className="mt-4 space-y-2.5">
        {grupos.map((g) => {
          const aberto = !!q || abertos.has(g.id);
          return (
            <Card key={g.id} className="!p-0 overflow-hidden" data-testid={`tutorial-grupo-${g.id}`}>
              <button onClick={() => alternar(g.id)} aria-expanded={aberto} className="w-full flex items-center gap-3 min-h-[60px] px-4 text-left toque">
                <span className="flex-1 min-w-0">
                  <span className="block font-display font-bold text-secao leading-tight">{g.titulo}</span>
                  <span className="block text-legenda text-texto-2 truncate">{g.resumo}</span>
                </span>
                <span className="text-selo font-extrabold text-texto-2 flex-shrink-0">{g.itens.length}</span>
                <span className={`flex-shrink-0 transition-transform ${aberto ? "rotate-90" : ""}`}><IconChevronRight size={16} color="rgb(var(--cor-texto-2))" /></span>
              </button>
              {aberto && (
                <ul className="border-t border-linha">
                  {g.itens.map((i) => (
                    <li key={i.nome} className="px-4 py-3.5 border-b border-linha last:border-b-0" data-testid="tutorial-item">
                      <div className="font-bold text-corpo leading-tight">{i.nome}</div>
                      <div className="text-apoio text-texto-2 mt-1 leading-relaxed">{i.para}</div>
                      {i.como?.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {i.como.map((c) => (
                            <li key={c} className="flex gap-2 text-apoio leading-relaxed">
                              <span className="mt-[7px] w-1.5 h-1.5 rounded-controle bg-marca flex-shrink-0" aria-hidden="true" />
                              <span className="min-w-0">{c}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {i.ganho && (
                        <div className="mt-2.5 rounded-controle bg-marca-fraca px-3 py-2 text-apoio leading-relaxed" data-testid="tutorial-ganho">
                          <span className="font-extrabold text-marca-texto">Como rende: </span>
                          <span className="text-text">{i.ganho}</span>
                        </div>
                      )}
                      {i.mensagem && (
                        <div className="mt-2.5 rounded-controle bg-superficie-2 border border-linha p-3" data-testid="tutorial-mensagem">
                          <div className="text-selo font-extrabold uppercase tracking-wide text-texto-2">Mensagem pronta</div>
                          <div className="text-apoio leading-relaxed mt-1 whitespace-pre-line">{i.mensagem}</div>
                          <BotaoPequeno onClick={() => copiar(i.mensagem)} className="mt-1.5 toque">Copiar mensagem</BotaoPequeno>
                        </div>
                      )}
                      {i.rota && (
                        <button onClick={() => navigate(i.rota)} className="mt-2.5 min-h-[40px] px-4 rounded-controle bg-marca-fraca text-marca-texto text-apoio font-extrabold inline-flex items-center gap-1.5 toque">
                          Abrir <IconChevronRight size={13} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
        {!grupos.length && <EmptyState icon={IconInfo} title="Nada encontrado" description="Tente outra palavra, como agenda, treino ou pagamento." />}
      </div>
    </div>
  );
}
