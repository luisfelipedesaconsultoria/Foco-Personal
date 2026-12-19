import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useResumo, useHistoricoTreino, useAvaliacoes, useHRSessions, useCheckinDiario } from "../hooks/useData";
import { proximoPassoAluno } from "../lib/jornadaAluno";
import { ehIOS } from "../lib/pwa";
import { IconArrowRight } from "../icons";

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const CHAVE = "jornada:adiados";
const ler = () => {
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE) || "{}");
  } catch {
    return {};
  }
};

// O próximo passo do aluno no app (só um, em uma linha). Some quando tudo foi feito; "Agora não" esconde por 7 dias (só neste aparelho).
export default function JornadaAluno() {
  const navigate = useNavigate();
  const { data: resumo } = useResumo();
  const { data: hist } = useHistoricoTreino();
  const { data: avaliacoes } = useAvaliacoes();
  const { data: hr } = useHRSessions();
  const { data: check } = useCheckinDiario();
  const [adiados, setAdiados] = useState(ler);
  const pronto = resumo && hist && avaliacoes && hr && check;
  if (!pronto) return null;
  const dados = {
    treinou: (resumo.semana?.diasTreinados || 0) + Object.keys(hist.ultimas || {}).length,
    checkins: (check.dias || []).length,
    avaliacoes: (avaliacoes || []).length,
    cardio: (hr.sessoes || []).length + (resumo.semana?.cardioSessoes || 0),
  };
  const { proximo, feitos, total } = proximoPassoAluno(dados, { semCardio: ehIOS(), adiados });
  if (!proximo) return null;
  const adiar = () => {
    const novo = { ...adiados, [proximo.id]: Date.now() + SETE_DIAS };
    setAdiados(novo);
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(novo));
    } catch {
      /* sem armazenamento: some só nesta visita */
    }
  };
  return (
    <section aria-label="Próximo passo" data-testid="jornada-aluno" className="rounded-[14px] bg-surface p-4">
      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-greenText">Primeiros passos · {feitos} de {total}{proximo.premium ? " · incluso no seu plano" : ""}</div>
      <div className="font-bold text-[0.9375rem] mt-1 leading-snug">{proximo.titulo}</div>
      <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">{proximo.texto}</div>
      <div className="flex items-center gap-2 mt-3">
        <button type="button" onClick={() => navigate(proximo.rota)} className="toque inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen text-[0.8125rem] font-extrabold">
          Ir agora <IconArrowRight size={16} />
        </button>
        <button type="button" onClick={adiar} className="min-h-[44px] px-3 text-[0.8125rem] font-bold text-muted">Agora não</button>
      </div>
    </section>
  );
}
