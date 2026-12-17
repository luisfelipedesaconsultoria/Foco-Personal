import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Card } from "./ui";
import { useToast } from "./Toast";
import { whatsappUrl } from "../lib/format";
import { mensagemPara, pedeAcao } from "../lib/paginaPublica";
import { suave } from "../lib/tema";
import { useCriarConvite } from "../hooks/useConvites";

const ROTULO = { novo: "Novo", contatado: "Já chamado", aluno: "Virou aluno", descartado: "Descartado" };
const COR = { novo: "rgb(var(--c-sucesso-texto))", contatado: "rgb(var(--c-atencao-texto))", aluno: "rgb(var(--c-roxo-texto))", descartado: "rgb(var(--c-muted))" };

function quando(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// Quem pediu para treinar pela página pública. `soPendentes`: só os que esperam uma ação sua, novos ou chamados há tempo sem desfecho (usado na Atenção).
export default function ListaInteressados({ interessados, marcar, soPendentes = false }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [ocupado, setOcupado] = useState(null);
  const [convites, setConvites] = useState({}); // contato -> convite individual já criado
  const criarConvite = useCriarConvite();
  const lista = soPendentes ? interessados.filter(pedeAcao) : interessados;

  const mudar = async (i, status, aviso) => {
    setOcupado(i.id);
    try {
      await marcar(i.id, status);
      if (aviso) toast(aviso, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setOcupado(null);
    }
  };

  // Convite do app para este contato: uso único, vale 7 dias e já entra sem esperar aprovação (foi o personal quem escolheu).
  const convidar = async (i) => {
    setOcupado(i.id);
    try {
      const c = await criarConvite({ nome: i.nome, telefone: i.telefone, email: i.email || undefined, dias: 7, interessadoId: i.id });
      setConvites((m) => ({ ...m, [i.id]: c }));
      toast("Convite criado. Vale por 7 dias.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível criar o convite.");
    } finally {
      setOcupado(null);
    }
  };

  if (!lista.length) return null;
  return (
    <div className="space-y-2.5" role="list" aria-label="Quem pediu para treinar">
      {lista.map((i) => (
        <div key={i.id} role="listitem" className="f-linha !block" data-testid="interessado">
          <div className="flex items-start justify-between gap-2">
            <div className="font-bold text-[0.9375rem] break-words">{i.nome}</div>
            {i.preCadastro && i.status !== "aluno" && i.status !== "descartado" ? (
              <Badge color="rgb(var(--c-atencao-texto))" bg={suave("rgb(var(--c-atencao-texto))", 18)}>Aguardando aprovação</Badge>
            ) : i.retomar ? (
              <Badge color="rgb(var(--c-atencao-texto))" bg={suave("rgb(var(--c-atencao-texto))", 18)}>Sem resposta</Badge>
            ) : (
              <Badge color={COR[i.status]} bg={suave(COR[i.status], 16)}>{ROTULO[i.status] || i.status}</Badge>
            )}
          </div>
          {i.preCadastro && <div className="text-[0.75rem] font-extrabold uppercase tracking-wide text-greenText mt-1">Pré-cadastro pela página · escolheu o plano {i.servico}</div>}
          <div className="text-[0.8125rem] text-muted mt-1 leading-snug">
            {!i.preCadastro && i.servico ? `${i.servico} · ` : ""}
            {quando(i.criadoEm)}
          </div>
          {i.retomar && <div data-testid="interessado-retomar" className="text-[0.8125rem] font-bold mt-1" style={{ color: "rgb(var(--c-atencao-texto))" }}>Você o chamou há {i.chamadoDias} dias e ele ainda não virou aluno. Retome ou encerre.</div>}
          {i.mensagem && <div className="mt-2 rounded-[12px] bg-surface2 px-3 py-2 text-[0.8125rem] leading-relaxed">{i.preCadastro ? i.mensagem.replace("[Pré-cadastro] ", "") : i.mensagem}</div>}
          {(i.status === "novo" || i.status === "contatado") && (
            <div className="flex flex-wrap gap-2 mt-3">
              <a
                href={whatsappUrl(i.telefone, mensagemPara(i.nome))}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => pedeAcao(i) && mudar(i, "contatado")}
                aria-label={`Chamar ${i.nome} no WhatsApp`}
                className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque flex items-center"
              >
                WhatsApp
              </a>
              <button
                disabled={ocupado === i.id}
                onClick={() => navigate("/treinador/alunos/novo", { state: { interessado: { id: i.id, nome: i.nome, telefone: i.telefone, email: i.email || "" } } })}
                aria-label={`Cadastrar ${i.nome} como aluno`}
                className="min-h-[44px] px-4 rounded-[12px] bg-surface2 font-bold text-[0.8125rem] toque disabled:opacity-60"
              >
                {i.preCadastro ? "Aprovar e cadastrar" : "Cadastrar como aluno"}
              </button>
              {!convites[i.id] && (
                <button disabled={ocupado === i.id} onClick={() => convidar(i)} aria-label={`Enviar convite do app para ${i.nome}`} className="min-h-[44px] px-4 rounded-[12px] bg-surface2 font-bold text-[0.8125rem] toque disabled:opacity-60">
                  Convidar para o app
                </button>
              )}
              <button disabled={ocupado === i.id} onClick={() => mudar(i, "descartado", "Contato descartado.")} aria-label={`Descartar contato de ${i.nome}`} className="min-h-[44px] px-3 text-[0.8125rem] font-bold text-muted underline disabled:opacity-60">
                Descartar
              </button>
            </div>
          )}
          {convites[i.id] && (
            <div className="mt-3 rounded-[12px] bg-surface2 px-3.5 py-3" data-testid="convite-do-contato">
              <div className="text-[0.75rem] font-extrabold uppercase tracking-wide text-muted">Convite pronto · vale 7 dias</div>
              <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">{i.nome.split(" ")[0]} cria a conta pelo link e já entra, sem esperar aprovação.</div>
              <a
                href={whatsappUrl(i.telefone, `Oi, ${i.nome.split(" ")[0]}! Para entrar no meu app de treino, crie sua conta por este link: ${convites[i.id].link}`)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => pedeAcao(i) && mudar(i, "contatado")}
                className="mt-2.5 min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque inline-flex items-center"
              >
                Enviar no WhatsApp
              </a>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
