import React, { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { ListaLinhas, Spinner } from "./ui";
import { ativarPush } from "../lib/push";
import { ehIOS, instalar, jaInstalado, podeInstalarAgora } from "../lib/pwa";
import { IconBell, IconCheck, IconGrid } from "../icons";

function Linha({ icon: Icon, titulo, sub, feito, rotulo, onClick, ocupado }) {
  return (
    <div className="flex items-center gap-3 px-3.5 py-3 min-h-[56px]">
      <span className="w-10 h-10 rounded-[10px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
        {feito ? <IconCheck size={20} duo /> : <Icon size={20} duo />}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold text-[0.9375rem] leading-snug">{titulo}</span>
        <span className="block text-[0.75rem] text-muted mt-0.5">{sub}</span>
      </span>
      {onClick && !feito && (
        <button type="button" onClick={onClick} disabled={ocupado} className="bg-green text-onGreen font-extrabold text-[0.75rem] px-3.5 min-h-[44px] rounded-[10px] flex-shrink-0 disabled:opacity-60">
          {ocupado ? <Spinner size={15} /> : rotulo}
        </button>
      )}
    </div>
  );
}

// Neste aparelho: os avisos no celular e a instalação do app, numa lista só (antes eram um cartão de push e um convite à parte).
// Ativar os avisos e instalar são coisas do aparelho, não da conta: por isso ficam juntas.
export default function NesteAparelho({ aluno }) {
  const { isDemo } = useAuth();
  const toast = useToast();
  const [avisos, setAvisos] = useState(!!aluno?.pushAtivo && typeof Notification !== "undefined" && Notification.permission === "granted");
  const [bloqueado, setBloqueado] = useState(false);
  const [instalado, setInstalado] = useState(jaInstalado());
  const [ocupado, setOcupado] = useState(false);

  // Ao abrir a tela, reflete o estado real do aparelho.
  useEffect(() => {
    if (isDemo || typeof Notification === "undefined") return;
    setBloqueado(Notification.permission === "denied");
    setAvisos(Notification.permission === "granted" && aluno?.pushAtivo === true);
  }, [isDemo, aluno]);

  const ativar = async () => {
    if (isDemo) {
      toast("Modo demonstração: ative de verdade entrando com seu e-mail.");
      return;
    }
    setOcupado(true);
    try {
      await ativarPush();
      setAvisos(true);
      setBloqueado(false);
      toast("Avisos ativados neste aparelho.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível ativar os avisos.");
    } finally {
      setOcupado(false);
    }
  };

  const instalarAgora = async () => {
    if (await instalar()) setInstalado(true);
  };

  const subInstalar = ehIOS()
    ? "Toque em Compartilhar no Safari e escolha “Adicionar à Tela de Início”. É assim que o iPhone libera os avisos."
    : podeInstalarAgora()
      ? "Abre mais rápido e não depende do navegador."
      : "No Chrome, abra o menu (⋮) e escolha “Instalar app”.";

  return (
    <div data-testid="neste-aparelho">
    <ListaLinhas>
      <Linha
        icon={IconBell}
        titulo="Avisos no celular"
        sub={avisos ? "Ativados neste aparelho" : bloqueado ? "Bloqueados no navegador: libere nas configurações do site" : "Receba o treino e os recados do seu personal"}
        feito={avisos}
        rotulo="Ativar"
        onClick={bloqueado ? undefined : ativar}
        ocupado={ocupado}
      />
      {!instalado && <Linha icon={IconGrid} titulo="Instalar o app" sub={subInstalar} rotulo="Instalar" onClick={podeInstalarAgora() ? instalarAgora : undefined} />}
    </ListaLinhas>
    </div>
  );
}
