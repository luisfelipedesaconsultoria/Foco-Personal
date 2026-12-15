import React from "react";
import { useNavigate } from "react-router-dom";
import { Sheet, Avatar } from "./ui";
import { formatBRL, whatsappUrl } from "../lib/format";
import { situacao } from "../lib/situacaoAluno";
import AprovarAluno from "./AprovarAluno";
import { useAprovarAluno } from "../hooks/useConvites";
import { IconCheck, IconAlert, IconChevronRight } from "../icons";

const VERDE = "rgb(var(--c-marca-texto))";
const ALERTA = "rgb(var(--c-atencao-texto))";
const RUIM = "rgb(var(--c-coral))";
const NEUTRO = "rgb(var(--c-muted))";

// Cada item: { rotulo, valor, tom: 'ok' | 'atencao' | 'ruim' | 'neutro', dica? }
export function itensDoAluno(a) {
  const r = a.resumo || null;
  const itens = [];
  const s = situacao(a);

  // Treino atribuído
  itens.push(a.comTreino
    ? { chave: "treino", rotulo: "Treino", valor: "Atribuído", tom: "ok" }
    : { chave: "treino", rotulo: "Treino", valor: "Sem treino atribuído", tom: "atencao" });

  // Frequência
  const tomFreq = s.chave === "risco" ? "ruim" : s.chave === "em-dia" ? "ok" : s.chave === "inativo" || s.chave === "nunca" ? "neutro" : "atencao";
  itens.push({ chave: "freq", rotulo: "Frequência", valor: s.texto, tom: tomFreq });

  // Plano / mensalidade
  const valorPlano = a.mensalidadeValor != null ? `${formatBRL(a.mensalidadeValor)}${a.diaVencimento ? ` · dia ${a.diaVencimento}` : ""}` : null;
  const p = r && r.pagamento;
  if (p && p.estado === "atrasado") {
    itens.push({ chave: "pag", rotulo: "Mensalidade", valor: `Atrasada há ${p.atrasoDias} ${p.atrasoDias === 1 ? "dia" : "dias"}${p.avisou ? " · aluno avisou que pagou" : ""}`, tom: "ruim", detalhe: valorPlano });
  } else if (p && p.estado === "a_vencer") {
    itens.push({ chave: "pag", rotulo: "Mensalidade", valor: p.venceEmDias === 0 ? "Vence hoje" : `Vence em ${p.venceEmDias} ${p.venceEmDias === 1 ? "dia" : "dias"}${p.avisou ? " · aluno avisou que pagou" : ""}`, tom: "atencao", detalhe: valorPlano });
  } else if (p && p.estado === "em_dia") {
    itens.push({ chave: "pag", rotulo: "Mensalidade", valor: "Em dia", tom: "ok", detalhe: valorPlano });
  } else {
    itens.push({ chave: "pag", rotulo: "Mensalidade", valor: valorPlano || "Sem mensalidade definida", tom: "neutro" });
  }

  // Avaliação
  const v = r && r.avaliacao;
  if (v && v.feita) {
    const quando = v.dias === 0 ? "hoje" : v.dias === 1 ? "ontem" : `há ${v.dias} dias`;
    itens.push({ chave: "aval", rotulo: "Avaliação", valor: v.vencida ? `Feita ${quando} · hora de refazer` : `Feita ${quando}`, tom: v.vencida ? "atencao" : "ok" });
  } else {
    itens.push({ chave: "aval", rotulo: "Avaliação", valor: "Ainda não feita", tom: "atencao" });
  }

  // Combinados
  const ac = a.regras && a.regras.aceite;
  if (ac && ac.exigido) itens.push({ chave: "aceite", rotulo: "Combinados", valor: ac.pendente ? (ac.desatualizado ? "Mudaram, aluno precisa aceitar de novo" : "Aluno ainda não aceitou") : "Aceitos", tom: ac.pendente ? "atencao" : "ok" });

  // Acesso ao app
  itens.push(a.status === "convite_enviado"
    ? { chave: "app", rotulo: "App", valor: "Convite enviado, ainda não entrou", tom: "atencao" }
    : { chave: "app", rotulo: "App", valor: a.pushAtivo ? "Avisos ligados" : "Avisos desligados no celular", tom: a.pushAtivo ? "ok" : "neutro" });
  return itens;
}

// O próximo passo mais útil para o personal: a primeira coisa que merece ação.
export function proximoPasso(a, itens) {
  const por = (c) => itens.find((i) => i.chave === c);
  const primeiro = String(a.nome || "").split(/\s+/)[0];
  if (a.status === "inativo") return null;
  const pag = por("pag");
  if (pag && pag.tom === "ruim") return { texto: "Cobrar mensalidade", msg: `Oi, ${primeiro}! Tudo bem? Vi que a sua mensalidade está em aberto. Consegue me confirmar o pagamento? Qualquer dúvida estou aqui.` };
  if (a.status === "convite_enviado") return { texto: "Lembrar do convite", msg: `Oi, ${primeiro}! Mandei o convite do aplicativo de treino. Conseguiu entrar? Se precisar de ajuda me chama.` };
  if (!a.comTreino) return { texto: "Atribuir treino", ficha: "?aba=treino" };
  const fr = por("freq");
  if (fr && fr.tom === "ruim") return { texto: "Chamar no WhatsApp", msg: `Oi, ${primeiro}! Senti sua falta nos treinos. Está tudo bem? Se precisar ajustar o treino pra caber na sua rotina, me fala.` };
  const av = por("aval");
  if (av && av.tom === "atencao") return { texto: "Marcar avaliação", msg: `Oi, ${primeiro}! Está na hora de fazermos uma nova avaliação para acompanhar sua evolução. Qual dia fica bom pra você?` };
  return null;
}

const COR = { ok: VERDE, atencao: ALERTA, ruim: RUIM, neutro: NEUTRO };

// Painel de situação do aluno: tudo o que o personal precisa para decidir em poucos segundos.
export default function ResumoAluno({ aluno: a, onClose, onMudou }) {
  const navigate = useNavigate();
  const decidir = useAprovarAluno(async () => {
    if (onMudou) await onMudou();
    onClose();
  });
  // Cadastrou-se sozinho e espera: o que importa é aprovar ou recusar.
  if (a.status === "aguardando") {
    return (
      <Sheet title="Aluno novo" onClose={onClose}>
        <div data-testid="resumo-aluno">
          <AprovarAluno aluno={a} decidir={decidir} abrirFicha={() => { onClose(); navigate(`/treinador/alunos/${a.id}`); }} />
        </div>
      </Sheet>
    );
  }
  const itens = itensDoAluno(a);
  const passo = proximoPasso(a, itens);
  const ir = (rota) => {
    onClose();
    navigate(rota);
  };
  const pendencias = itens.filter((i) => i.tom === "atencao" || i.tom === "ruim").length;
  const zap = a.telefone ? (texto) => whatsappUrl(a.telefone, texto) : null;

  return (
    <Sheet title="Situação do aluno" onClose={onClose}>
      <div data-testid="resumo-aluno">
        <div className="flex items-center gap-3">
          <Avatar initials={a.nome.slice(0, 2).toUpperCase()} src={a.fotoUrl} />
          <div className="min-w-0 flex-1">
            <div className="font-bold text-[1rem] break-words">{a.nome}</div>
            <div className="text-[0.75rem] text-muted capitalize">{a.tipo}{a.status === "inativo" ? " · inativo" : ""}</div>
          </div>
          <span className="text-[0.75rem] font-extrabold rounded-[7px] px-3 py-1 flex-shrink-0" style={{ color: pendencias ? ALERTA : VERDE, background: `color-mix(in srgb, ${pendencias ? ALERTA : "rgb(var(--c-marca-texto))"} 14%, transparent)` }}>
            {pendencias ? `${pendencias} ${pendencias === 1 ? "ponto" : "pontos"} de atenção` : "Tudo certo"}
          </span>
        </div>

        <ul className="mt-4 rounded-[14px] border border-line divide-y divide-line overflow-hidden" aria-label="Situação atual">
          {itens.map((i) => (
            <li key={i.chave} className="flex items-start gap-3 px-3.5 py-2.5" data-tom={i.tom}>
              <span className="w-6 h-6 rounded-[12px] flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: `color-mix(in srgb, ${COR[i.tom]} 16%, transparent)`, color: COR[i.tom] }} aria-hidden="true">
                {i.tom === "ok" ? <IconCheck size={13} /> : i.tom === "neutro" ? <span className="w-1.5 h-1.5 rounded-full" style={{ background: COR.neutro }} /> : <IconAlert size={13} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[0.6875rem] font-extrabold uppercase tracking-wide text-muted">{i.rotulo}</div>
                <div className="text-[0.875rem] font-semibold leading-snug" style={{ color: i.tom === "ruim" ? RUIM : undefined }}>{i.valor}</div>
                {i.detalhe && <div className="text-[0.75rem] text-muted">{i.detalhe}</div>}
              </div>
            </li>
          ))}
        </ul>

        {passo && (
          passo.ficha ? (
            <button onClick={() => ir(`/treinador/alunos/${a.id}${passo.ficha}`)} data-testid="proximo-passo" className="mt-4 w-full min-h-[52px] rounded-[14px] bg-green text-onGreen font-extrabold text-[0.875rem]">
              {passo.texto}
            </button>
          ) : zap ? (
            <a href={zap(passo.msg)} target="_blank" rel="noopener noreferrer" data-testid="proximo-passo" className="mt-4 w-full min-h-[52px] rounded-[14px] bg-green text-onGreen font-extrabold text-[0.875rem] flex items-center justify-center">
              {passo.texto}
            </a>
          ) : null
        )}

        <div className="grid grid-cols-2 gap-2.5 mt-3">
          {zap ? (
            <a href={zap("")} target="_blank" rel="noopener noreferrer" className="min-h-[48px] rounded-[14px] bg-surface2 font-bold text-[0.8125rem] flex items-center justify-center toque">WhatsApp</a>
          ) : (
            <span className="min-h-[48px] rounded-[14px] bg-surface2/50 text-muted font-bold text-[0.8125rem] flex items-center justify-center">Sem telefone</span>
          )}
          {a.status !== "inativo" && a.status !== "convite_enviado" ? (
            <button onClick={() => ir(`/treinador/atendimento/${a.id}`)} className="min-h-[48px] rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque">Atender agora</button>
          ) : (
            <button onClick={() => ir(`/treinador/alunos/${a.id}`)} className="min-h-[48px] rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque">Abrir ficha</button>
          )}
        </div>
        <button onClick={() => ir(`/treinador/alunos/${a.id}`)} data-testid="abrir-ficha" className="mt-2.5 w-full min-h-[48px] rounded-[14px] border border-line font-bold text-[0.8125rem] flex items-center justify-center gap-1 toque">
          Abrir ficha completa <IconChevronRight size={15} />
        </button>
      </div>
    </Sheet>
  );
}
