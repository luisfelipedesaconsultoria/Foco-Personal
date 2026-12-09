import React from "react";
import { Card, Chip } from "../ui";
import CartaoModelo from "./CartaoModelo";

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

// Lista os tipos de periodização por família, cada um com a explicação de como funciona, para quem serve e a evidência.
// valor = null significa "deixar o app escolher" (só no modo automático).
export default function SeletorTipo({ modelos = [], familias = [], valor, onChange, perfil, permitirAuto = false }) {
  const escolhido = modelos.find((m) => m.chave === valor) || null;
  const grupos = (familias.length ? familias : [""]).map((f) => ({ nome: f, itens: modelos.filter((m) => (m.familia || "") === f) })).filter((g) => g.itens.length);
  const comp = escolhido ? compatibilidade(escolhido, perfil) : null;
  return (
    <div>
      {permitirAuto && (
        <div className="fileira flex-wrap gap-2 mb-1">
          <Chip ativo={valor === null} onClick={() => onChange(null)}>Deixar o app escolher</Chip>
        </div>
      )}
      {grupos.map((g) => (
        <div key={g.nome} className="mt-3">
          {g.nome && <div className="text-[0.6875rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">{g.nome}</div>}
          <div className="fileira flex-wrap gap-2" role="group" aria-label={g.nome || "Tipos"}>
            {g.itens.map((m) => (
              <Chip key={m.chave} ativo={valor === m.chave} onClick={() => onChange(m.chave)} aria-label={`${m.nome}${compatibilidade(m, perfil).combina ? ", combina com o perfil" : ""}`}>
                {m.nome.split(" (")[0]}
                {compatibilidade(m, perfil).combina && <span aria-hidden="true" className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full align-middle" style={{ background: valor === m.chave ? "currentColor" : "rgb(var(--c-marca))" }} />}
              </Chip>
            ))}
          </div>
        </div>
      ))}
      <div className="text-[0.6875rem] text-muted mt-2 leading-relaxed">O ponto ao lado do nome indica os tipos que combinam com o nível, o objetivo e os dias por semana escolhidos.</div>
      <div className="mt-3">
        {escolhido ? (
          <CartaoModelo modelo={escolhido} motivos={comp.linhas} tituloMotivos="Combina com este aluno?" aberto />
        ) : (
          permitirAuto && (
            <Card className="!p-3.5">
              <div className="font-bold text-[0.875rem]">O app escolhe pelo perfil</div>
              <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">Com o nível, o objetivo, os dias por semana, o local, os cuidados e as variáveis abaixo, o app sugere o tipo mais indicado e explica o motivo. Você ainda pode trocar depois. Toque num tipo para ver como ele funciona.</div>
            </Card>
          )
        )}
      </div>
    </div>
  );
}
