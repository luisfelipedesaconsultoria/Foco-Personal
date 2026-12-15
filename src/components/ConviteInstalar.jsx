import React, { useEffect, useState } from "react";
import { Card, OutlineButton, Spinner } from "./ui";
import { useAuth } from "../hooks/useAuth";
import { ativarPush } from "../lib/push";
import { ehIOS, instalar, jaInstalado, podeInstalarAgora } from "../lib/pwa";
import { IconBell, IconClose } from "../icons";

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;

// Convite para instalar o app e ativar os avisos. Antes era uma tela obrigatória entre a senha e o
// primeiro treino; agora aparece no Início, a partir da segunda visita, e pode ser dispensado
// (volta depois de uma semana, só enquanto faltar instalar ou ativar).
export default function ConviteInstalar({ aluno }) {
  const { firebaseUser, isDemo } = useAuth();
  const [visivel, setVisivel] = useState(false);
  const [instalado, setInstalado] = useState(jaInstalado());
  const [avisos, setAvisos] = useState(!!aluno?.pushAtivo);
  const [ativando, setAtivando] = useState(false);
  const [erro, setErro] = useState("");
  const chave = firebaseUser ? `convite:${firebaseUser.uid}` : null;

  useEffect(() => {
    if (isDemo || !chave) return;
    let estado = {};
    try {
      estado = JSON.parse(window.localStorage.getItem(chave) || "{}");
    } catch (e) {
      estado = {};
    }
    // Conta uma visita por sessão (não a cada volta ao Início).
    if (!window.sessionStorage.getItem(chave)) {
      window.sessionStorage.setItem(chave, "1");
      estado.visitas = (estado.visitas || 0) + 1;
      window.localStorage.setItem(chave, JSON.stringify(estado));
    }
    const dispensado = estado.dispensadoEm && Date.now() - estado.dispensadoEm < SETE_DIAS;
    setVisivel((estado.visitas || 0) >= 2 && !dispensado);
  }, [chave, isDemo]);

  if (!visivel || (instalado && avisos)) return null;

  const dispensar = () => {
    try {
      const estado = JSON.parse(window.localStorage.getItem(chave) || "{}");
      window.localStorage.setItem(chave, JSON.stringify({ ...estado, dispensadoEm: Date.now() }));
    } catch (e) {
      /* sem armazenamento: só fecha */
    }
    setVisivel(false);
  };

  const handleInstalar = async () => {
    if (await instalar()) setInstalado(true);
  };

  const handleAvisos = async () => {
    setAtivando(true);
    setErro("");
    try {
      await ativarPush();
      setAvisos(true);
    } catch (err) {
      setErro(err.message);
    } finally {
      setAtivando(false);
    }
  };

  return (
    <Card className="mt-4 relative">
      <button onClick={dispensar} aria-label="Dispensar convite" className="absolute top-1 right-1 w-11 h-11 flex items-center justify-center text-muted">
        <IconClose size={16} />
      </button>
      <div className="flex items-start gap-3 pr-8">
        <div className="w-10 h-10 rounded-[14px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
          <IconBell size={19} />
        </div>
        <div className="min-w-0">
          <div className="font-display font-bold text-[0.9375rem]">Receba o treino e os recados no celular</div>
          <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">
            {!instalado
              ? ehIOS()
                ? "Toque em Compartilhar no Safari e escolha “Adicionar à Tela de Início”. É assim que o iPhone libera os avisos."
                : podeInstalarAgora()
                  ? "Instale o app: abre mais rápido e não depende do navegador."
                  : "No Chrome, abra o menu (⋮) e escolha “Instalar app”."
              : "Ative os avisos para não perder o recado do seu treinador."}
          </div>
        </div>
      </div>
      {!instalado && podeInstalarAgora() && <OutlineButton onClick={handleInstalar}>Instalar agora</OutlineButton>}
      {(instalado || !ehIOS()) && !avisos && (
        <OutlineButton onClick={handleAvisos} disabled={ativando}>
          {ativando ? <Spinner size={15} /> : null} Ativar avisos
        </OutlineButton>
      )}
      {erro && (
        <div role="alert" className="text-[0.75rem] text-coral mt-2">
          {erro}
        </div>
      )}
    </Card>
  );
}
