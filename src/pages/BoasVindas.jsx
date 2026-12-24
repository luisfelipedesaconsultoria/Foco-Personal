import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Card, PrimaryButton, OutlineButton, Logo, Spinner } from "../components/ui";
import { ativarPush } from "../lib/push";
import { ehIOS, instalar, jaInstalado, podeInstalarAgora } from "../lib/pwa";
import { IconCheck } from "../icons";

const DESTINO = { admin: "/admin", treinador: "/treinador", aluno: "/aluno" };

// Primeiro acesso, depois de criar a senha: instalar o app e ativar os avisos (aluno e personal: o personal precisa saber na hora
// quando alguém chega, falta ou relata dor). Quem recusa de propósito não é perguntado de novo na Atenção. Aparece uma vez por conta neste aparelho.
export default function BoasVindas() {
  const { loading, role, firebaseUser } = useAuth();
  const navigate = useNavigate();
  const [instalado, setInstalado] = useState(jaInstalado());
  const [avisos, setAvisos] = useState(""); // "" | "ok" | "recusou"
  const [ativando, setAtivando] = useState(false);
  const [erro, setErro] = useState("");

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--cor-marca))" />
      </div>
    );
  }
  if (!firebaseUser || !role) return <Navigate to="/" replace />;

  const chave = `boasVindas:${firebaseUser.uid}`;
  if (window.localStorage.getItem(chave)) return <Navigate to={DESTINO[role] || "/"} replace />;

  const concluir = () => {
    window.localStorage.setItem(chave, "1");
    navigate(DESTINO[role] || "/", { replace: true });
  };

  const handleInstalar = async () => {
    const ok = await instalar();
    if (ok) setInstalado(true);
  };

  const recusarAvisos = () => {
    window.localStorage.setItem(`avisos:recusou:${firebaseUser.uid}`, "1");
    setAvisos("recusou");
  };

  const handleAvisos = async () => {
    setAtivando(true);
    setErro("");
    try {
      await ativarPush();
      setAvisos("ok");
    } catch (err) {
      setErro(err.message);
    } finally {
      setAtivando(false);
    }
  };

  const Passo = ({ n, ok, titulo, children }) => (
    <Card className="!p-4">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-controle flex items-center justify-center text-apoio font-extrabold flex-shrink-0 ${ok ? "bg-marca text-sobre-marca" : "bg-superficie-2 text-texto-2"}`}>{ok ? <IconCheck size={15} color="rgb(var(--cor-on-marca))" /> : n}</div>
        <div className="font-bold text-corpo">{titulo}</div>
      </div>
      <div className="mt-2.5 text-apoio text-texto-2 leading-relaxed">{children}</div>
    </Card>
  );

  return (
    <div className="min-h-screen px-[18px] py-8 page-enter max-w-[420px] mx-auto">
      <Logo size={28} />
      <div className="font-display text-titulo font-bold mt-5">Tudo pronto. Falta pouco.</div>
      <div className="text-apoio text-texto-2 mt-2 leading-relaxed">Dois passos rápidos para usar o Foco como um app de verdade.</div>

      <div className="space-y-3 mt-6">
        <Passo n="1" ok={instalado} titulo="Instale o app na tela inicial">
          {instalado ? (
            "App instalado neste aparelho."
          ) : podeInstalarAgora() ? (
            <>
              <div>Abre mais rápido e não depende do navegador.</div>
              <OutlineButton onClick={handleInstalar}>Instalar agora</OutlineButton>
            </>
          ) : ehIOS() ? (
            "No iPhone: toque no botão Compartilhar do Safari e escolha “Adicionar à Tela de Início”. É também o que permite receber avisos."
          ) : (
            "No Chrome: abra o menu (⋮) e escolha “Instalar app” ou “Adicionar à tela inicial”."
          )}
        </Passo>

        {(role === "aluno" || role === "treinador") && (
          <Passo n="2" ok={avisos === "ok"} titulo="Ative os avisos">
            {avisos === "ok" ? (
              role === "aluno" ? "Avisos ativados. Você recebe os recados e o retorno do seu treinador." : "Avisos ativados. Você sabe na hora quando um aluno chega, avisa que vai faltar ou relata dor."
            ) : avisos === "recusou" ? (
              "Tudo bem. Você pode ativar depois, em Avisos e automações."
            ) : (
              <>
                <div>{role === "aluno" ? "Receba no celular os recados do treinador e o retorno dos seus vídeos." : "Receba no celular quando um aluno chegar, avisar que vai faltar ou relatar dor."}</div>
                <OutlineButton onClick={handleAvisos} disabled={ativando}>
                  {ativando ? <Spinner size={15} /> : null} Ativar avisos
                </OutlineButton>
                <button type="button" onClick={recusarAvisos} data-testid="recusar-avisos" className="mt-1 w-full min-h-[44px] text-apoio text-texto-2 underline">Agora não</button>
                {erro && (
                  <div role="alert" className="text-erro mt-2">
                    {erro}
                  </div>
                )}
              </>
            )}
          </Passo>
        )}
      </div>

      <PrimaryButton onClick={concluir} className="mt-6">
        Começar
      </PrimaryButton>
      <button onClick={concluir} className="mt-3 w-full text-apoio text-texto-2 underline py-2">
        Fazer isso depois
      </button>
    </div>
  );
}
