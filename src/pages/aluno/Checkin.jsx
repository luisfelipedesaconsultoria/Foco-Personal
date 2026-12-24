import React, { useRef, useState } from "react";
import { NoCampo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useEnviarCheckin } from "../../hooks/useData";
import { PrimaryButton, OutlineButton } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { IconClose, IconCheck } from "../../icons";
import BlockedScreen from "./BlockedScreen";
import BotaoVoltar from "../../components/BotaoVoltar";

// Perguntas de nota (1 a 5), uma por tela; depois a de bebida alcoólica (escolha) e o campo livre.
const STEPS = [
  { field: "adesao", title: "Como está sua adesão à rotina esse mês?" },
  { field: "energia", title: "Como está sua energia e disposição?" },
  { field: "satisfacao", title: "Sua satisfação com o acompanhamento?" },
  { field: "dieta", title: "Como foi a sua alimentação? Conseguiu seguir a dieta?" },
];
const ALCOOL = [
  ["nao", "Não bebi"],
  ["pouco", "Pouco, de vez em quando"],
  ["frequente", "Com frequência"],
];
const PASSO_ALCOOL = STEPS.length; // 4
const PASSO_TEXTO = STEPS.length + 1; // 5
const PASSO_FIM = STEPS.length + 2; // 6
const TOTAL = STEPS.length + 2;

export default function Checkin() {
  const navigate = useNavigate();
  const { isBlocked } = useOutletContext();
  const enviarCheckin = useEnviarCheckin();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ adesao: null, energia: null, satisfacao: null, dieta: null, alcool: null, texto: "" });
  const [sending, setSending] = useState(false);
  const toast = useToast();
  const avancando = useRef(false);

  const pick = (field, val) => {
    // Dois toques seguidos antes da transição pulavam uma pergunta.
    if (avancando.current) return;
    avancando.current = true;
    setAnswers((a) => ({ ...a, [field]: val }));
    setTimeout(() => {
      setStep((s) => s + 1);
      avancando.current = false;
    }, 260);
  };

  const submit = async () => {
    setSending(true);
    try {
      await enviarCheckin(answers);
      setStep(PASSO_FIM);
    } catch (err) {
      toast(err.message || "Não foi possível enviar o check-in. Tente de novo.");
    } finally {
      setSending(false);
    }
  };

  const progress = step === PASSO_FIM ? 100 : ((step + 1) / (TOTAL + 1)) * 100;

  if (isBlocked) return <BlockedScreen />;

  return (
    <div className="px-[18px] pt-6 page-enter">
      <div className="h-[3px] bg-linha rounded-full overflow-hidden mb-5">
        <div className="h-full bg-marca transition-all" style={{ width: `${progress}%` }} />
      </div>
      <div className="flex items-center justify-between mb-5">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 min-h-[44px] pr-3 text-legenda font-bold text-texto-2">
          <IconClose size={16} /> Fechar
        </button>
        {step > 0 && step < PASSO_FIM && (
          <NoCampo><BotaoVoltar onClick={() => setStep((s) => s - 1)} sobreCampo>Voltar</BotaoVoltar></NoCampo>
        )}
      </div>

      {step < STEPS.length && (
        <div className="page-enter min-h-[56vh] flex flex-col justify-center">
          <div className="text-legenda font-extrabold text-marca-texto tracking-wide">{step + 1} de {TOTAL}</div>
          <div className="font-display text-secao font-bold mt-2.5 leading-snug">{STEPS[step].title}</div>
          <div className="flex gap-2.5 mt-7">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => pick(STEPS[step].field, n)}
                className={`flex-1 aspect-square rounded-cartao font-num text-titulo border-[1.5px] transition-all ${
                  answers[STEPS[step].field] === n ? "bg-marca-fraca border-marca text-marca-texto scale-105" : "bg-superficie border-linha text-texto"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="flex justify-between mt-2 px-1 text-selo font-bold text-texto-2">
            <span>Pouco</span>
            <span>Muito</span>
          </div>
        </div>
      )}

      {step === PASSO_ALCOOL && (
        <div className="page-enter min-h-[56vh] flex flex-col justify-center">
          <div className="text-legenda font-extrabold text-marca-texto tracking-wide">{step + 1} de {TOTAL}</div>
          <div className="font-display text-secao font-bold mt-2.5 leading-snug">Neste período, você tomou bebida alcoólica?</div>
          <div className="space-y-2.5 mt-7">
            {ALCOOL.map(([v, r]) => (
              <button
                key={v}
                data-testid={"checkin-alcool-" + v}
                onClick={() => pick("alcool", v)}
                className={"w-full min-h-[56px] rounded-cartao px-4 text-left font-bold text-corpo border-[1.5px] transition-all " + (answers.alcool === v ? "bg-marca-fraca border-marca text-marca-texto" : "bg-superficie border-linha text-texto")}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === PASSO_TEXTO && (
        <div className="page-enter">
          <div className="text-legenda font-extrabold text-marca-texto tracking-wide">{TOTAL} de {TOTAL}</div>
          <div className="font-display text-secao font-bold mt-2.5 leading-snug">Quer contar algo pro seu treinador?</div>
          <textarea
            className="w-full bg-superficie border border-linha rounded-controle px-3.5 py-3 text-texto text-apoio outline-none focus:border-marca mt-5 resize-none"
            rows={5}
            value={answers.texto}
            onChange={(e) => setAnswers((a) => ({ ...a, texto: e.target.value }))}
            placeholder="Como foi seu mês, o que sentiu, dificuldades..."
            aria-label="Conte algo ao seu treinador"
          />
          <div className="text-legenda text-texto-2 mt-3 leading-relaxed" data-testid="balanco-substitui">Se você já respondeu este mês, enviar de novo substitui o balanço anterior.</div>
          <PrimaryButton onClick={submit} disabled={sending}>
            Enviar balanço
          </PrimaryButton>
        </div>
      )}

      {step === PASSO_FIM && (
        <div className="page-enter flex flex-col items-center text-center pt-16">
          <div className="w-16 h-16 rounded-controle bg-marca-fraca text-marca-texto border-2 border-marca flex items-center justify-center mb-6">
            <IconCheck size={26} />
          </div>
          <div className="font-display text-numero-medio font-bold">Balanço do mês enviado</div>
          <div className="text-legenda text-texto-2 mt-2 leading-relaxed max-w-[260px]">
            Isso já está refletido na sua Evolução e vai entrar no próximo relatório.
          </div>
          <OutlineButton onClick={() => navigate("/aluno")} className="mt-7 max-w-[200px]">
            Voltar ao início
          </OutlineButton>
        </div>
      )}
    </div>
  );
}
