import React from "react";
import { Campo, inputCls } from "./ui";
import { idadeDe, fcMaxPorIdade } from "../lib/idade";
import { hojeLocal } from "../lib/format";

// Pedaços de formulário compartilhados pelo cadastro do aluno e pela edição dos dados dele.

// Data de nascimento: a idade e a FC máxima estimada aparecem na hora e valem para todo o app (zonas do cardio, calorias,
// avaliações). A FC máxima medida é opcional: quando o personal a informa, ela manda no lugar da estimada.
export function NascimentoEFc({ nascimento, onNascimento, fcMax, onFcMax }) {
  const idade = idadeDe(nascimento);
  const auto = fcMaxPorIdade(idade);
  return (
    <div data-testid="nascimento-fc">
      <Campo rotulo="Data de nascimento" dica="Com a data, a idade e a FC máxima do aluno ficam sempre certas, sem digitar.">
        <input className={inputCls} type="date" name="dataNascimento" aria-label="Data de nascimento" value={nascimento || ""} onChange={(e) => onNascimento(e.target.value)} min="1920-01-01" max={hojeLocal()} />
      </Campo>
      {idade !== null && (
        <div data-testid="idade-calculada" className="mt-2 rounded-cartao bg-superficie-2 px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-selo font-extrabold tracking-wide uppercase text-texto-2">Idade</div>
            <div className="font-num text-numero-medio leading-tight">{idade} anos</div>
          </div>
          <div className="text-right min-w-0">
            <div className="text-selo font-extrabold tracking-wide uppercase text-texto-2">FC máxima</div>
            <div className="font-num text-numero-medio leading-tight" data-testid="fc-max-auto">
              {fcMax ? fcMax : auto} <span className="text-legenda text-texto-2 font-sans">bpm{fcMax ? "" : " (estimada)"}</span>
            </div>
          </div>
        </div>
      )}
      {onFcMax && (
        <Campo rotulo="FC máxima medida" dica={auto ? `Opcional. Só preencha se o aluno fez um teste de esforço. Sem isso o app usa ${auto} bpm (208 − 0,7 × idade).` : "Opcional. Sem valor, o app usa 208 − 0,7 × idade."} className="mt-3">
          <input className={inputCls} inputMode="numeric" name="fcMax" placeholder={auto ? `Estimada: ${auto}` : "Ex.: 185"} aria-label="FC máxima medida em bpm" value={fcMax || ""} onChange={(e) => onFcMax(e.target.value.replace(/\D/g, "").slice(0, 3))} />
        </Campo>
      )}
    </div>
  );
}

// Segunda a domingo (a semana do aluno começa na segunda). `dia` segue o JavaScript: 0 = domingo.
export const DIAS_DA_SEMANA = [
  { dia: 1, curto: "Seg", nome: "segunda" },
  { dia: 2, curto: "Ter", nome: "terça" },
  { dia: 3, curto: "Qua", nome: "quarta" },
  { dia: 4, curto: "Qui", nome: "quinta" },
  { dia: 5, curto: "Sex", nome: "sexta" },
  { dia: 6, curto: "Sáb", nome: "sábado" },
  { dia: 0, curto: "Dom", nome: "domingo" },
];

// Resumo curto da rotina: "Seg 18:00 · Qua 18:00 · Sex 07:00".
export function textoDaRotina(rotina) {
  const lista = [...(rotina || [])].sort((a, b) => ((a.dia + 6) % 7) - ((b.dia + 6) % 7));
  return lista.map((r) => `${DIAS_DA_SEMANA.find((d) => d.dia === r.dia)?.curto || "?"}${r.hora ? ` ${r.hora}` : ""}`).join(" · ");
}

// Rotina de treino: toque nos dias em que o aluno treina. No presencial cada dia pede o horário, e o sistema coloca os
// atendimentos toda semana na agenda do personal. No online só os dias importam (o horário não é pedido).
export function RotinaSemanal({ rotina, onChange, presencial }) {
  const lista = rotina || [];
  const doDia = (dia) => lista.find((r) => r.dia === dia);
  const alternar = (dia) => {
    if (doDia(dia)) onChange(lista.filter((r) => r.dia !== dia));
    else onChange([...lista, { dia, hora: presencial ? "18:00" : null }]);
  };
  const mudarHora = (dia, hora) => onChange(lista.map((r) => (r.dia === dia ? { ...r, hora } : r)));
  const ordenada = DIAS_DA_SEMANA.map((d) => doDia(d.dia)).filter(Boolean);

  return (
    <div data-testid="rotina-semanal">
      <div className="text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">Horários combinados</div>
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Dias da semana em que o aluno treina">
        {DIAS_DA_SEMANA.map((d) => {
          const ativo = !!doDia(d.dia);
          return (
            <button key={d.dia} type="button" onClick={() => alternar(d.dia)} aria-pressed={ativo} aria-label={d.nome} data-testid={`rotina-dia-${d.dia}`} className={`min-h-[48px] rounded-cartao border-2 text-legenda font-extrabold toque ${ativo ? "bg-marca border-marca text-sobre-marca" : "border-linha text-texto-2 bg-superficie"}`}>
              {d.curto}
            </button>
          );
        })}
      </div>
      {presencial && ordenada.length > 0 && (
        <div className="mt-3 space-y-2">
          {ordenada.map((r) => {
            const d = DIAS_DA_SEMANA.find((x) => x.dia === r.dia);
            return (
              <div key={r.dia} className="flex items-center gap-3 rounded-cartao bg-superficie-2 px-4 py-2.5">
                <span className="flex-1 text-corpo font-bold capitalize">{d.nome}</span>
                <input type="time" className="min-h-[44px] rounded-controle border-2 border-linha bg-superficie px-3 text-corpo text-texto outline-none focus:border-marca" aria-label={`Horário de ${d.nome}`} data-testid={`rotina-hora-${r.dia}`} value={r.hora || ""} onChange={(e) => mudarHora(r.dia, e.target.value)} />
              </div>
            );
          })}
        </div>
      )}
      <div className="text-selo text-texto-2 mt-2 leading-relaxed">
        {ordenada.length === 0
          ? presencial
            ? "Toque nos dias em que ele vem treinar. Cada dia vira um atendimento toda semana na sua agenda."
            : "Toque nos dias em que ele deve treinar. Isso define a meta semanal dele."
          : presencial
            ? `${ordenada.length} ${ordenada.length === 1 ? "atendimento" : "atendimentos"} por semana na sua agenda. A meta semanal do aluno acompanha esses dias.`
            : `${ordenada.length} ${ordenada.length === 1 ? "dia" : "dias"} por semana. A meta semanal do aluno acompanha esses dias.`}
      </div>
    </div>
  );
}
