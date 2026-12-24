import React from "react";
import { Link } from "react-router-dom";
import { formatBRL, plural } from "../lib/format";
import { CORES } from "../lib/cores";
import { suave } from "../lib/tema";

const dias = (n) => plural(n, "dia", "dias");

// Qual aviso a assinatura pede agora (ou null se está tudo certo). Vem de `treinador.assinatura` (GET /api/me).
function aviso(a) {
  const d = a.diasRestantes;
  const preco = formatBRL(a.valor);
  switch (a.estado) {
    case "trial":
      if (d == null || d > 3) return null;
      return { urgente: false, titulo: d <= 0 ? "Seu teste termina hoje" : `Seu teste termina em ${dias(d)}`, texto: `Assine por ${preco} por mês para continuar cadastrando alunos e montando treinos sem interrupção.`, acao: "Ver plano" };
    case "trial_vencido":
      return { urgente: true, titulo: "Seu período de teste terminou", texto: "Você pode consultar tudo, mas não cadastrar nem alterar nada até assinar. Seus alunos continuam com acesso normal.", acao: "Assinar agora" };
    case "ativo":
      if (d == null || d > 5) return null;
      return { urgente: false, titulo: d <= 0 ? "Sua assinatura vence hoje" : `Sua assinatura vence em ${dias(d)}`, texto: `Renove por ${preco} para não interromper.`, acao: "Renovar" };
    case "em_atraso":
      return { urgente: false, titulo: "Sua assinatura venceu", texto: "Você está na carência: tudo continua liberado por alguns dias. Renove para não ficar só com a consulta.", acao: "Renovar" };
    case "vencido":
      return { urgente: true, titulo: "Sua assinatura venceu", texto: "O painel ficou só para consulta. Renove para voltar a cadastrar e alterar. Seus alunos continuam com acesso normal.", acao: "Renovar agora" };
    default:
      return null;
  }
}

// Faixa no topo do painel do treinador quando a assinatura precisa de atenção:
//  - teste nos últimos 3 dias ou mês pago nos últimos 5;
//  - teste vencido ou assinatura vencida (painel só para consulta).
// O botão leva à tela "Plano e assinatura", onde ele vê o valor, como pagar e pede a ativação.
export default function AvisoAssinatura({ treinador }) {
  const a = treinador?.assinatura;
  if (!a) return null;
  const av = aviso(a);
  if (!av) return null;
  const cor = av.urgente ? CORES.erro : CORES.alerta;

  return (
    <div role={av.urgente ? "alert" : "status"} className="mx-[18px] mt-4 rounded-cartao border p-3.5" style={{ borderColor: suave(cor, 40), background: suave(cor, 8) }}>
      <div className="font-bold text-legenda" style={{ color: cor }}>
        {av.titulo}
      </div>
      <div className="text-legenda text-texto-2 mt-1 leading-relaxed">{av.texto}</div>
      <Link to="/treinador/plano" className="inline-block mt-2.5 text-legenda font-extrabold rounded-controle px-4 py-2" style={{ background: cor, color: "rgb(var(--cor-superficie-2))" }}>
        {av.acao}
      </Link>
    </div>
  );
}
