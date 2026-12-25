import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, PrimaryButton } from "./ui";
import { formatBRL } from "../lib/format";
import { situacao } from "../lib/situacaoAluno";
import { IconCheck, IconAlert } from "../icons";

const VERDE = "rgb(var(--cor-marca-texto))";
const ALERTA = "rgb(var(--cor-atencao-texto))";
const RUIM = "rgb(var(--cor-erro))";
const NEUTRO = "rgb(var(--cor-texto-2))";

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
  if (a.tipo === "avulso" && !(p && (p.estado === "atrasado" || p.estado === "a_vencer"))) {
    // Avulso não tem mensalidade: o que vale é o saldo de aulas do pacote.
    const n = a.saldoAulas;
    itens.push({ chave: "saldo", rotulo: "Saldo de aulas", valor: n == null ? "Sem pacote aberto" : n === 0 ? "Acabou" : `${n} ${n === 1 ? "aula" : "aulas"}`, tom: n == null ? "neutro" : n <= 1 ? "atencao" : "ok" });
  } else if (p && p.estado === "atrasado") {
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
  if (!a.comTreino) return { texto: "Montar treino", aba: "treino" };
  const fr = por("freq");
  if (fr && fr.tom === "ruim") return { texto: "Chamar no WhatsApp", msg: `Oi, ${primeiro}! Senti sua falta nos treinos. Está tudo bem? Se precisar ajustar o treino pra caber na sua rotina, me fala.` };
  const av = por("aval");
  if (av && av.tom === "atencao") return { texto: "Marcar avaliação", msg: `Oi, ${primeiro}! Está na hora de fazermos uma nova avaliação para acompanhar sua evolução. Qual dia fica bom pra você?` };
  return null;
}

const COR = { ok: VERDE, atencao: ALERTA, ruim: RUIM, neutro: NEUTRO };

// Situação do aluno no topo do Resumo da ficha (D3): o próximo passo vem primeiro e só o que pede ação aparece em linha.
// Quem toca no card na lista Alunos cai direto aqui (o atendimento e as mensagens já têm botão no topo da ficha); o passo que fala com o aluno abre o compositor de Mensagens (canal WhatsApp, que registra o contato).
export default function ResumoAluno({ aluno: a, onAba }) {
  const navigate = useNavigate();
  const itens = itensDoAluno(a);
  const passo = proximoPasso(a, itens);
  const abertos = itens.filter((i) => i.tom === "atencao" || i.tom === "ruim");
  const falar = (msg) => navigate(`/treinador/mensagens?aba=enviar&formato=aviso&aluno=${a.id}&canal=whatsapp&texto=${encodeURIComponent(msg)}`);
  return (
    <Card className="!p-3.5 mt-4" data-testid="resumo-aluno">
      <div className="flex items-center justify-between gap-3">
        <div className="text-selo font-extrabold tracking-wide uppercase text-texto-2">Situação</div>
        <span className="text-legenda font-extrabold" style={{ color: abertos.length ? ALERTA : VERDE }}>
          {abertos.length ? `${abertos.length} ${abertos.length === 1 ? "ponto" : "pontos"} de atenção` : "Tudo certo"}
        </span>
      </div>
      {abertos.length > 0 && (
        <ul className="mt-2 divide-y divide-linha" aria-label="O que pede atenção">
          {abertos.slice(0, 3).map((i) => (
            <li key={i.chave} className="flex items-start gap-2.5 py-2" data-tom={i.tom}>
              <span className="mt-0.5 flex-shrink-0" style={{ color: COR[i.tom] }} aria-hidden="true">{i.tom === "ok" ? <IconCheck size={14} /> : <IconAlert size={14} />}</span>
              <div className="min-w-0">
                <div className="text-selo font-extrabold uppercase tracking-wide text-texto-2">{i.rotulo}</div>
                <div className="text-apoio font-semibold leading-snug break-words" style={{ color: i.tom === "ruim" ? RUIM : undefined }}>{i.valor}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {passo && (
        <PrimaryButton onClick={() => (passo.aba ? onAba?.(passo.aba) : falar(passo.msg))} data-testid="proximo-passo">{passo.texto}</PrimaryButton>
      )}
    </Card>
  );
}
