import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { apiGet, apiPost } from "../../lib/api";
import { Card, PrimaryButton, MarcaPersonal, RodapeSistema, Spinner, inputCls } from "../../components/ui";
import { identidadeDoPerfil } from "../../lib/identidade";

// PAR-Q (questionário de prontidão para atividade física).
const PERGUNTAS = [
  { id: "p1", texto: "Algum médico já disse que você tem um problema de coração e que só deveria fazer atividade física com supervisão de profissionais de saúde?" },
  { id: "p2", texto: "Você sente dor no peito quando pratica atividade física?" },
  { id: "p3", texto: "No último mês, você sentiu dor no peito quando praticou atividade física?" },
  { id: "p4", texto: "Você perde o equilíbrio por causa de tontura ou já perdeu a consciência?" },
  { id: "p5", texto: "Você tem algum problema ósseo ou articular que poderia piorar com a atividade física?" },
  { id: "p6", texto: "Você toma remédio para pressão arterial ou para o coração?" },
  { id: "p7", texto: "Você sabe de alguma outra razão pela qual não deveria praticar atividade física?" },
];

// Primeiro acesso do aluno: questionário de saúde + termo de consentimento
// (LGPD, dado de saúde). Sem aceitar, o aluno não passa para o app.
export default function Termo() {
  const { loading, role, profile, isDemo, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [respostas, setRespostas] = useState({});
  const [observacoes, setObservacoes] = useState("");
  const [aceite, setAceite] = useState(false);
  const [assinatura, setAssinatura] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  if (role !== "aluno") return <Navigate to="/" replace />;
  if (isDemo || profile?.aluno?.termoAceito) return <Navigate to="/aluno" replace />;

  const respondeu = PERGUNTAS.every((p) => typeof respostas[p.id] === "boolean");

  const enviar = async (e) => {
    e.preventDefault();
    setErro("");
    if (!respondeu) return setErro("Responda todas as perguntas com Sim ou Não.");
    if (!aceite) return setErro("Para continuar, aceite o termo de consentimento.");
    if (assinatura.trim().split(/\s+/).length < 2) return setErro("Digite seu nome completo para assinar.");
    setSalvando(true);
    try {
      await apiPost("/api/anamnese", { respostas, observacoes, aceite: true, assinatura });
      await refreshProfile();
      // Termo aceito: se o personal pede o diagnóstico de treino, o aluno segue direto para ele.
      const diagnostico = await apiGet("/api/diagnostico").catch(() => null);
      navigate(diagnostico && diagnostico.pedir && !diagnostico.respondido ? "/aluno/diagnostico?primeira=1" : "/aluno", { replace: true });
    } catch (err) {
      setErro(err.message || "Não foi possível salvar. Tente de novo.");
      setSalvando(false);
    }
  };

  return (
    <div className="min-h-screen px-[18px] py-8 page-enter max-w-[420px] mx-auto">
      <MarcaPersonal identidade={identidadeDoPerfil(profile)} size={28} />
      <div className="font-display text-[1.5rem] font-bold mt-5">Antes de começar</div>
      <div className="text-[0.8125rem] text-muted mt-2 leading-relaxed">
        Responda este questionário rápido de saúde e leia o termo. Só seu treinador tem acesso às suas respostas.
      </div>

      <form onSubmit={enviar} noValidate>
        <div className="f-secao mt-7 mb-2.5"><h2>Questionário de saúde (PAR-Q)</h2></div>
        <div className="space-y-3">
          {PERGUNTAS.map((p, i) => (
            <Card key={p.id} className="!p-3.5">
              <div className="text-[0.8125rem] leading-relaxed">
                {i + 1}. {p.texto}
              </div>
              <div className="flex gap-2 mt-3" role="radiogroup" aria-label={`Pergunta ${i + 1}`}>
                {[
                  { v: true, rotulo: "Sim" },
                  { v: false, rotulo: "Não" },
                ].map((o) => (
                  <button
                    type="button"
                    key={o.rotulo}
                    role="radio"
                    aria-checked={respostas[p.id] === o.v}
                    onClick={() => setRespostas((r) => ({ ...r, [p.id]: o.v }))}
                    className={`flex-1 min-h-[44px] rounded-xl border text-[0.8125rem] font-bold ${respostas[p.id] === o.v ? "bg-greenDim border-green text-greenText" : "border-line text-muted"}`}
                  >
                    {o.rotulo}
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>

        <label htmlFor="obs-saude" className="block text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-5 mb-1.5">
          Algo mais que seu treinador deva saber? (opcional)
        </label>
        <textarea id="obs-saude" className={`${inputCls} resize-none`} rows={3} maxLength={1000} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Lesões, cirurgias, limitações…" />

        <div className="f-secao mt-7 mb-2.5"><h2>Termo de consentimento</h2></div>
        <Card className="!p-3.5 text-[0.78125rem] leading-relaxed text-muted max-h-[220px] overflow-y-auto overscroll-contain">
          <p>
            Autorizo o uso dos meus dados pessoais e de saúde (respostas deste questionário, medidas corporais, treinos, vídeos de execução e frequência cardíaca) <strong className="text-ink">somente</strong> para meu acompanhamento pelo meu treinador, por meio deste aplicativo.
          </p>
          <p className="mt-2">Meus dados não serão vendidos nem usados para publicidade. Posso pedir acesso, correção ou exclusão deles ao meu treinador a qualquer momento, e retirar este consentimento deixando de usar o aplicativo.</p>
          <p className="mt-2">Este aplicativo não substitui avaliação médica. Se respondi "Sim" a alguma pergunta, entendo que devo procurar orientação médica antes de intensificar a atividade física.</p>
        </Card>

        <label className="flex items-start gap-2.5 mt-3.5 text-[0.8125rem] leading-relaxed cursor-pointer">
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 w-5 h-5 accent-[rgb(var(--c-marca))] flex-shrink-0" />
          <span>Li e concordo com o termo de consentimento.</span>
        </label>

        <label htmlFor="assinatura" className="block text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-4 mb-1.5">
          Assine digitando seu nome completo
        </label>
        <input id="assinatura" className={inputCls} autoComplete="name" value={assinatura} onChange={(e) => setAssinatura(e.target.value)} placeholder="Nome e sobrenome" maxLength={120} />

        <PrimaryButton type="submit" disabled={salvando}>
          {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Aceitar e começar"}
        </PrimaryButton>
        {erro && (
          <div role="alert" className="text-[0.78125rem] text-coral mt-3 leading-relaxed">
            {erro}
          </div>
        )}
        <button type="button" onClick={async () => { await logout(); navigate("/", { replace: true }); }} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center mt-6">
          Sair
        </button>
      </form>
      <RodapeSistema className="mt-6" />
    </div>
  );
}
