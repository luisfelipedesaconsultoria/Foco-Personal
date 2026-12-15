import React from "react";
import { Campo, inputCls } from "./ui";
import { fcMaxPorIdade } from "../lib/idade";

// Participante "só desta aula" (sem cadastro): o mesmo formulário na aula ao vivo e no cardio individual. A idade dá a FC máxima
// (208 - 0,7 x idade) e é ela que decide as zonas, os pontos de esforço e as calorias desta pessoa; peso e FC máxima medida são
// opcionais. Sem cadastro não fica no histórico de ninguém.

export const AVULSO_VAZIO = { nome: "", genero: "masculino", idade: "", peso: "", fcMax: "" };

// Confere o que foi digitado e já devolve o bracelete pronto para `hr.addSlot`.
export function validarAvulso(v) {
  const nome = String(v.nome || "").trim();
  const idade = Number(v.idade);
  const idadeOk = Number.isInteger(idade) && idade >= 10 && idade <= 100;
  const fc = v.fcMax === "" || v.fcMax == null ? null : Number(v.fcMax);
  const fcOk = fc === null || (Number.isInteger(fc) && fc >= 120 && fc <= 230);
  const peso = v.peso === "" || v.peso == null ? null : Number(String(v.peso).replace(",", "."));
  const pesoOk = peso === null || (Number.isFinite(peso) && peso >= 30 && peso <= 250);
  const ok = !!nome && idadeOk && fcOk && pesoOk;
  const fcMaxAuto = idadeOk ? fcMaxPorIdade(idade) : null;
  return {
    ok,
    idadeOk,
    fcOk,
    pesoOk,
    fcMaxAuto,
    fcMaxEfetiva: fc || fcMaxAuto,
    slot: ok ? { label: nome, initials: nome.slice(0, 2).toUpperCase(), profile: { age: idade, weightKg: peso || 70, gender: v.genero, ...(fc ? { fcMax: fc } : {}) } } : null,
  };
}

export default function FormAvulso({ valor, onChange }) {
  const set = (campo) => (e) => onChange({ ...valor, [campo]: e.target.value });
  const num = (campo, max) => (e) => onChange({ ...valor, [campo]: e.target.value.replace(/\D/g, "").slice(0, max) });
  const r = validarAvulso(valor);
  return (
    <div className="space-y-2.5" data-testid="form-avulso">
      <Campo rotulo="Nome do participante">
        <input className={inputCls} placeholder="Ex.: Maria (visitante)" value={valor.nome} onChange={set("nome")} aria-label="Nome" />
      </Campo>
      <div className="grid grid-cols-2 gap-2.5">
        <Campo rotulo="Idade">
          <input className={inputCls} inputMode="numeric" placeholder="Ex.: 35" value={valor.idade} onChange={num("idade", 3)} aria-label="Idade do participante" data-testid="avulso-idade" />
        </Campo>
        <Campo rotulo="Gênero">
          <select className={inputCls} value={valor.genero} onChange={set("genero")} aria-label="Gênero">
            <option value="masculino">Masculino</option>
            <option value="feminino">Feminino</option>
          </select>
        </Campo>
      </div>
      <div data-testid="avulso-fcmax" className="rounded-[14px] bg-surface2 px-3.5 py-2.5 text-[0.8125rem] leading-snug">
        {r.fcMaxAuto ? (
          <>
            FC máxima: <b className="font-num text-[1.0625rem]">{r.fcMaxEfetiva}</b> bpm <span className="text-muted">{valor.fcMax ? "(a que você digitou)" : "(208 − 0,7 × idade)"}</span>. As zonas da aula usam esse valor.
          </>
        ) : (
          <span className="text-muted">Informe a idade (de 10 a 100) para o app calcular a FC máxima e acertar as zonas, os pontos e as calorias desta pessoa.</span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Campo rotulo="Peso (kg)" dica="Opcional. Sem ele vale 70 kg.">
          <input className={inputCls} inputMode="decimal" placeholder="70" value={valor.peso} onChange={(e) => onChange({ ...valor, peso: e.target.value.replace(/[^\d,.]/g, "").slice(0, 5) })} aria-label="Peso em kg" />
        </Campo>
        <Campo rotulo="FC máxima medida" dica="Opcional, se você souber.">
          <input className={inputCls} inputMode="numeric" placeholder={r.fcMaxAuto ? String(r.fcMaxAuto) : "Ex.: 185"} value={valor.fcMax} onChange={num("fcMax", 3)} aria-label="FC máxima medida em bpm" />
        </Campo>
      </div>
      {(!r.fcOk || !r.pesoOk) && (
        <div role="alert" className="text-[0.75rem] text-coral">
          {!r.fcOk ? "A FC máxima deve ficar entre 120 e 230 bpm." : "O peso deve ficar entre 30 e 250 kg."}
        </div>
      )}
      <div className="text-[0.75rem] text-muted leading-relaxed">Perfil sem cadastro aparece no ranking, mas não fica no histórico de ninguém.</div>
    </div>
  );
}
