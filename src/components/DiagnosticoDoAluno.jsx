import React, { useState } from "react";
import { Recolhe, OutlineButton } from "./ui";
import { useToast } from "./Toast";
import { ASSUNTOS, textoDoItem } from "../lib/diagnostico";
import { IconTarget } from "../icons";

const ORIGEM = { aluno: "Aluno respondeu", ficha: "Sua ficha", assumido: "Assumido" };
const TRIAGEM = {
  verde: { rotulo: "Saúde: sem alertas", ponto: "rgb(var(--c-marca))", fundo: "rgb(var(--c-marca) / 0.14)" },
  amarelo: { rotulo: "Saúde: observar", ponto: "rgb(232, 162, 61)", fundo: "rgba(232,162,61,0.16)" },
  vermelho: { rotulo: "Saúde: pedir a liberação médica", ponto: "rgb(var(--c-coral))", fundo: "rgb(var(--c-coral) / 0.16)" },
};
const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");

// O que o aluno contou no diagnóstico e como isso virou a prescrição: respostas, avisos do que ficou em branco (com a alternativa
// que o sistema usou) e o botão de pedir o diagnóstico. Usado na montagem da periodização; os dados vêm prontos do servidor.
//   diag  o retorno de useDiagnosticoDoAluno (a tela da periodização também o usa para preencher a sugestão)
//   semAlertaParq  o aviso de PAR-Q com alerta já aparece em outro bloco da tela: não repete aqui
export default function DiagnosticoDoAluno({ diag, aberto, onToggle, semAlertaParq = false }) {
  const toast = useToast();
  const { data, loading, pedir, pedirLiberacao } = diag;
  const [pedindo, setPedindo] = useState(false);
  const [pedindoLib, setPedindoLib] = useState(false);
  const [verUsados, setVerUsados] = useState(false);
  if (loading || !data) return null;

  const avisos = data.avisos.filter((a) => !(semAlertaParq && /^O PAR-Q do aluno tem alerta/.test(a.texto)));
  const atencao = avisos.filter((a) => a.tipo === "atencao").length;
  const lacunas = data.itens.filter((i) => i.lacuna);
  const respondidos = data.itens.filter((i) => !i.lacuna);
  const resumo = data.respondido ? `Respondido em ${dataBR(data.respondidoEm)}${lacunas.length ? ` · ${lacunas.length} em branco` : ""}` : "Ainda não respondeu · o sistema usou alternativas";

  const pedirAgora = async () => {
    setPedindo(true);
    try {
      await pedir();
      toast("Pedido enviado. O aluno recebe um aviso para responder.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível pedir agora.");
    } finally {
      setPedindo(false);
    }
  };

  const pedirLiberacaoAgora = async () => {
    setPedindoLib(true);
    try {
      await pedirLiberacao();
      toast("Pedido enviado. O aluno recebe a mensagem para mandar o aval do médico.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível pedir agora.");
    } finally {
      setPedindoLib(false);
    }
  };

  // Sem respostas e sem alerta não há o que afirmar: "sem alertas" só aparece quando o aluno respondeu.
  const tri = data.triagem && (data.respondido || data.triagem.nivel !== "verde") ? TRIAGEM[data.triagem.nivel] : null;

  return (
    <Recolhe icon={IconTarget} titulo="Diagnóstico do aluno" resumo={resumo} contagem={atencao + (data.triagem && data.triagem.nivel !== "verde" ? 1 : 0)} aberto={aberto} onToggle={onToggle} semMargem data-testid="diagnostico-do-aluno">
      {tri && (
        <div className="rounded-[12px] px-3 py-2.5 mb-3" style={{ background: tri.fundo }} data-testid="triagem" data-nivel={data.triagem.nivel}>
          <div className="flex items-center gap-2 text-[0.8125rem] font-extrabold">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: tri.ponto }} aria-hidden="true" />
            {tri.rotulo}
          </div>
          {data.triagem.motivos.length > 0 && <ul className="mt-1.5 text-[0.8125rem] leading-relaxed list-disc pl-5">{data.triagem.motivos.map((m, i) => <li key={i}>{m}</li>)}</ul>}
          {data.triagem.nivel === "vermelho" && <OutlineButton onClick={pedirLiberacaoAgora} disabled={pedindoLib} className="mt-2" data-testid="pedir-liberacao">{pedindoLib ? "Enviando…" : "Pedir a liberação médica ao aluno"}</OutlineButton>}
        </div>
      )}
      {avisos.length > 0 && (
        <div className="rounded-[12px] px-3 py-2.5 text-[0.8125rem] leading-relaxed space-y-1.5" style={{ background: "rgba(232,162,61,0.16)" }} role="status">
          {avisos.map((a, i) => <div key={i}>{a.texto}</div>)}
        </div>
      )}
      {lacunas.length > 0 && (
        <div className="mt-3">
          <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted">Em branco: o que o sistema assumiu</div>
          <ul className="mt-1.5 space-y-2.5">
            {lacunas.map((i) => (
              <li key={i.id} className="text-[0.8125rem] leading-relaxed">
                <span className="font-bold">{ASSUNTOS[i.id] || i.id}: {textoDoItem(i)}</span>
                <span className="block text-muted">{i.lacuna.alternativa}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {respondidos.length > 0 && (
        <div className="mt-3">
          <button type="button" onClick={() => setVerUsados((v) => !v)} aria-expanded={verUsados} className="w-full min-h-[44px] flex items-center justify-between text-[0.75rem] font-extrabold tracking-wider uppercase text-muted toque" data-testid="ver-usados">
            <span>Usado na sugestão · {respondidos.length}</span>
            <span aria-hidden="true">{verUsados ? "−" : "+"}</span>
          </button>
          {verUsados && <dl className="space-y-1">
            {respondidos.map((i) => (
              <div key={i.id} className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
                <dt className="text-muted flex-shrink-0">{ASSUNTOS[i.id] || i.id}</dt>
                <dd className="font-bold text-right min-w-0">{textoDoItem(i)}{i.uso === "conferir" ? " (confira)" : ""}<span className="block text-[0.6875rem] font-normal text-muted">{ORIGEM[i.origem]}</span></dd>
              </div>
            ))}
          </dl>}
        </div>
      )}
      {!data.respondido && <OutlineButton onClick={pedirAgora} disabled={pedindo} className="mt-3" data-testid="pedir-diagnostico">{pedindo ? "Enviando…" : "Pedir o diagnóstico ao aluno"}</OutlineButton>}
    </Recolhe>
  );
}
