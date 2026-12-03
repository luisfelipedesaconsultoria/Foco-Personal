import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, Avatar } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useApiPost } from "../../hooks/useData";
import RedefinirSenha from "../../components/RedefinirSenha";
import ConfigPix from "../../components/ConfigPix";
import IdentidadeMarca from "../../components/IdentidadeMarca";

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
      <div className="font-display text-[1.3125rem] font-bold mb-4">Perfil</div>

      <Card className="flex items-center gap-3">
        <Avatar initials={treinador.nome?.slice(0, 2).toUpperCase()} size={44} />
        <div>
          <div className="font-bold text-[0.875rem]">{treinador.nome}</div>
          <div className="text-[0.75rem] text-muted">{treinador.marca}</div>
        </div>
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Identidade do app</div>
      <IdentidadeMarca corAtual={treinador.marcaCor} onSalvo={(hex) => { treinador.marcaCor = hex; }} />

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Recebimento por Pix</div>
      <ConfigPix pixAtual={treinador.pix} onSalvo={(novo) => { treinador.pix = novo; }} />

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Lembretes automáticos</div>
      <Card className="flex items-center justify-between gap-4">
        <div>
          <div className="font-bold text-[0.78125rem]">Push para quem sumiu</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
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

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Conta</div>
      <RedefinirSenha />
    </div>
  );
}
