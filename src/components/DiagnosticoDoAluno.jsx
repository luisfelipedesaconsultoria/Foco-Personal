import React, { useState } from "react";
import { Recolhe, OutlineButton } from "./ui";
import { useToast } from "./Toast";
import { ASSUNTOS, textoDoItem } from "../lib/diagnostico";
import { IconTarget } from "../icons";

const ORIGEM = { aluno: "Aluno respondeu", ficha: "Sua ficha", assumido: "Assumido" };
const dataBR = (iso) => new Date(iso).toLocaleDateString("pt-BR");

// O que o aluno contou no diagnóstico e como isso virou a prescrição: respostas, avisos do que ficou em branco (com a alternativa
// que o sistema usou) e o botão de pedir o diagnóstico. Usado na montagem da periodização; os dados vêm prontos do servidor.
//   diag  o retorno de useDiagnosticoDoAluno (a tela da periodização também o usa para preencher a sugestão)
//   semAlertaParq  o aviso de PAR-Q com alerta já aparece em outro bloco da tela: não repete aqui
export default function DiagnosticoDoAluno({ diag, aberto, onToggle, semAlertaParq = false }) {
  const toast = useToast();
  const { data, loading, pedir } = diag;
  const [pedindo, setPedindo] = useState(false);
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

  return (
    <Recolhe icon={IconTarget} titulo="Diagnóstico do aluno" resumo={resumo} contagem={atencao} aberto={aberto} onToggle={onToggle} semMargem data-testid="diagnostico-do-aluno">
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
