import React, { useState } from "react";
import { Card, TextoDestacado } from "../ui";
import CartaoModelo from "./CartaoModelo";
import { IconChevronRight, IconCheck } from "../../icons";

// O quanto um tipo de periodização combina com o aluno: nível, objetivo e treinos por semana.
export function compatibilidade(modelo, perfil) {
  const nivelOk = !modelo.niveis || modelo.niveis.includes(perfil.nivel);
  const objetivoOk = !modelo.objetivos || modelo.objetivos.includes(perfil.objetivo);
  const [dmin, dmax] = modelo.diasSemana || [1, 7];
  const diasOk = perfil.dias >= dmin && perfil.dias <= dmax;
  const linhas = [
    nivelOk ? "Serve para o nível deste aluno." : "Costuma ser usado em outros níveis: confira se o aluno aguenta.",
    objetivoOk ? "Combina com o objetivo escolhido." : "Costuma ser usado para outros objetivos.",
    diasOk ? `Funciona bem com ${perfil.dias} treinos por semana.` : `Funciona melhor com ${dmin === dmax ? dmin : `${dmin} a ${dmax}`} treinos por semana.`,
  ];
  return { combina: nivelOk && objetivoOk && diasOk, linhas };
}

const nomeCurto = (m) => m.nome.split(" (")[0];

// Um botão por família (Linear, Ondulatória...). Tocar abre a lista só daquela família; o tipo escolhido
// mostra a explicação logo abaixo. valor = null significa "deixar o app escolher" (só no modo automático).
export default function SeletorTipo({ modelos = [], familias = [], valor, onChange, perfil, permitirAuto = false }) {
  const escolhido = modelos.find((m) => m.chave === valor) || null;
  const grupos = (familias.length ? familias : [""]).map((f) => ({ nome: f, itens: modelos.filter((m) => (m.familia || "") === f) })).filter((g) => g.itens.length);
  const [aberta, setAberta] = useState(escolhido ? escolhido.familia || "" : null);
  const comp = escolhido ? compatibilidade(escolhido, perfil) : null;
  return (
    <div>
      {permitirAuto && (
        <button type="button" role="radio" aria-checked={valor === null} onClick={() => { onChange(null); setAberta(null); }} className="w-full text-left">
          <div className={`rounded-[14px] border-2 px-4 py-3 flex items-center gap-3 ${valor === null ? "border-green bg-greenDim" : "border-line"}`}>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-[0.875rem]">Deixar o app escolher</div>
              <TextoDestacado compacto className="mt-0.5" texto={"Pelo perfil, a modalidade e as variáveis. Ele explica o motivo."} />
            </div>
            {valor === null && <IconCheck size={16} color="rgb(var(--c-marca))" />}
          </div>
        </button>
      )}
      <div className="mt-2 space-y-2">
        {grupos.map((g) => {
          const aberto = aberta === g.nome;
          const dentro = g.itens.find((m) => m.chave === valor);
          const combinam = g.itens.filter((m) => compatibilidade(m, perfil).combina).length;
          return (
            <div key={g.nome || "todos"}>
              <button type="button" onClick={() => setAberta(aberto ? null : g.nome)} aria-expanded={aberto} className="w-full text-left toque">
                <div className={`rounded-[14px] border-2 px-4 min-h-[56px] py-2.5 flex items-center gap-3 ${dentro ? "border-green" : "border-line"} bg-surface2`}>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[0.9375rem]">{g.nome || "Tipos"}</div>
                    <div className="text-[0.75rem] text-muted truncate">{dentro ? nomeCurto(dentro) : `${g.itens.length} ${g.itens.length === 1 ? "tipo" : "tipos"}${combinam ? ` · ${combinam} combina${combinam === 1 ? "" : "m"} com o aluno` : ""}`}</div>
                  </div>
                  {dentro && <IconCheck size={16} color="rgb(var(--c-marca))" />}
                  <span className="flex-shrink-0 flex" style={{ transform: aberto ? "rotate(90deg)" : "none", transition: "transform .2s" }}><IconChevronRight size={15} color="rgb(var(--c-muted))" /></span>
                </div>
              </button>
              {aberto && (
                <div className="mt-1.5 ml-2 pl-3 border-l-2 border-line space-y-1.5 page-enter" role="radiogroup" aria-label={g.nome}>
                  {g.itens.map((m) => {
                    const ativo = valor === m.chave;
                    const combina = compatibilidade(m, perfil).combina;
                    return (
                      <button key={m.chave} type="button" role="radio" aria-checked={ativo} onClick={() => onChange(m.chave)} className={`w-full text-left rounded-xl px-3.5 min-h-[48px] py-2 flex items-center gap-2.5 text-[0.875rem] font-bold ${ativo ? "bg-green text-onGreen" : "bg-surface2"}`} aria-label={`${nomeCurto(m)}${combina ? ", combina com o perfil" : ""}`}>
                        <span className="flex-1 min-w-0">{nomeCurto(m)}</span>
                        {combina && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: ativo ? "currentColor" : "rgb(var(--c-marca))" }} />}
                      </button>
                    );
                  })}
                  <div className="text-[0.6875rem] text-muted leading-relaxed pt-0.5">O ponto indica os tipos que combinam com nível, objetivo e dias por semana.</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        {escolhido ? (
          <CartaoModelo modelo={escolhido} motivos={comp.linhas} tituloMotivos="Combina com este aluno?" />
        ) : (
          permitirAuto && (
            <Card className="!p-3.5">
              <div className="text-[0.8125rem] text-muted leading-relaxed">Com o nível, o objetivo, os dias por semana, a modalidade, o local, os cuidados e as variáveis, o app sugere o tipo mais indicado e explica o motivo.</div>
            </Card>
          )
        )}
      </div>
    </div>
  );
}
