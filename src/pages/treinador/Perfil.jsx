import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, Avatar } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useApiPost } from "../../hooks/useData";

export default function Perfil() {
  const { treinador } = useOutletContext();
  const post = useApiPost();
  const toast = useToast();
  const [lembretes, setLembretes] = useState(!!treinador?.lembretesAuto);
  const [salvando, setSalvando] = useState(false);
  if (!treinador) return null;

  const alternar = async () => {
    const novo = !lembretes;
    setSalvando(true);
    try {
      await post("/api/config-treinador", { lembretesAuto: novo });
      setLembretes(novo);
      toast(novo ? "Lembretes automáticos ligados." : "Lembretes automáticos desligados.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar a configuração.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[21px] font-bold mb-4">Perfil</div>

      <Card className="flex items-center gap-3">
        <Avatar initials={treinador.nome?.slice(0, 2).toUpperCase()} size={44} />
        <div>
          <div className="font-bold text-[14px]">{treinador.nome}</div>
          <div className="text-[11.5px] text-muted">{treinador.marca}</div>
        </div>
      </Card>

      <div className="text-[11px] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Lembretes automáticos</div>
      <Card className="flex items-center justify-between gap-4">
        <div>
          <div className="font-bold text-[12.5px]">Push para quem sumiu</div>
          <div className="text-[11px] text-muted mt-1 leading-relaxed">
            Todo dia às 9h, o aluno com push ativado que ficou de 3 a 14 dias sem treinar recebe um lembrete. No máximo um a cada 4 dias.
          </div>
        </div>
        <button
          role="switch"
          aria-checked={lembretes}
          aria-label="Lembretes automáticos"
          onClick={alternar}
          disabled={salvando}
          className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors disabled:opacity-50 ${lembretes ? "bg-green" : "bg-line"}`}
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${lembretes ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </Card>

      <div className="text-[11px] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Conta</div>
      <Card className="text-[11.5px] text-muted leading-relaxed">
        Personalização de marca (nome e cor) chega numa próxima etapa.
      </Card>
    </div>
  );
}
