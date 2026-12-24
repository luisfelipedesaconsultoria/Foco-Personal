import React, { useState } from "react";
import { Sheet, PrimaryButton, Spinner, TextoDestacado } from "./ui";
import EscalaNota from "./EscalaNota";
import CampoDor from "./CampoDor";
import { useToast } from "./Toast";
import { useSalvarCheckinDiario } from "../hooks/useData";

// Check-in rápido do aluno, direto do Início: energia, sono e humor (1 a 5) e dor, em uns 15 segundos. Vale para hoje;
// refazer no mesmo dia atualiza. O personal vê na ficha do aluno e na chegada do atendimento.
// `inicial`: o que já foi marcado hoje. `onSalvo(rotina)`: recebe a rotina atualizada (a mesma de GET /api/rotina).
export default function CheckinRapido({ inicial, onClose, onSalvo }) {
  const toast = useToast();
  const salvarCheckin = useSalvarCheckinDiario();
  const [energia, setEnergia] = useState(inicial?.energia ?? null);
  const [sono, setSono] = useState(inicial?.sono ?? null);
  const [humor, setHumor] = useState(inicial?.humor ?? null);
  const [dor, setDor] = useState(!!inicial?.dor);
  const [dorLocal, setDorLocal] = useState(inicial?.dorLocal || "");
  const [salvando, setSalvando] = useState(false);
  const algo = !!(energia || sono || humor || dor);

  const salvar = async () => {
    setSalvando(true);
    try {
      const r = await salvarCheckin({ energia, sono, humor, dor, dorLocal: dor ? dorLocal.trim() : undefined });
      onSalvo(r);
      toast(dor ? "Check-in salvo. Seu personal foi avisado da dor." : "Check-in salvo. Obrigado!", "ok");
      onClose();
    } catch (err) {
      toast(err.message || "Não foi possível salvar o check-in.");
      setSalvando(false);
    }
  };

  return (
    <Sheet title="Como você está hoje?" onClose={onClose}>
      <div data-testid="checkin-rapido" className="space-y-4">
        <TextoDestacado compacto className="-mt-2" texto={"Leva uns 15 segundos e aparece para o seu personal. Tudo é opcional."} />
        <EscalaNota rotulo="Energia" valor={energia} onChange={setEnergia} />
        <EscalaNota rotulo="Sono da noite" valor={sono} onChange={setSono} />
        <EscalaNota rotulo="Humor" valor={humor} onChange={setHumor} />
        <CampoDor dor={dor} onDor={setDor} local={dorLocal} onLocal={setDorLocal} dica="Seu personal é avisado." />
        <PrimaryButton onClick={salvar} disabled={!algo || salvando} className="!mt-1">
          {salvando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : "Salvar check-in"}
        </PrimaryButton>
      </div>
    </Sheet>
  );
}
