import React, { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { getMessaging, getToken } from "firebase/messaging";
import { firebaseApp, FIREBASE_CONFIGURED, VAPID_KEY } from "../../lib/firebase";
import { apiGet, apiPost } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { Card, OutlineButton, PrimaryButton, Sheet, Spinner, inputCls } from "../../components/ui";
import { useToast } from "../../components/Toast";
import RedefinirSenha from "../../components/RedefinirSenha";
import ConviteInstalar from "../../components/ConviteInstalar";
import FotoPerfil from "../../components/FotoPerfil";
import CombinadosDoAluno from "../../components/AceiteCombinados";
import { IconBell, IconCheck, IconCard, IconChevronRight, IconInfo, IconMegaphone } from "../../icons";

export default function Perfil() {
  const { aluno } = useOutletContext();
  const { isDemo, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [baixando, setBaixando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [confirmacao, setConfirmacao] = useState("");
  const [apagando, setApagando] = useState(false);
  const [status, setStatus] = useState("Ainda não ativadas");
  const [busy, setBusy] = useState(false);

  // Ao abrir a tela, reflete o estado real em vez de sempre "Ainda não ativadas".
  useEffect(() => {
    if (isDemo || typeof Notification === "undefined") return;
    if (Notification.permission === "granted" && aluno.pushAtivo === true) setStatus("Ativadas");
    else if (Notification.permission === "denied") setStatus("Bloqueadas no navegador — libere nas configurações do site");
  }, [isDemo, aluno]);

  const ativarPush = async () => {
    if (isDemo) {
      setStatus("Modo demonstração — ative de verdade fazendo login com seu e-mail.");
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("Este navegador não suporta push.");
      return;
    }
    if (!FIREBASE_CONFIGURED) {
      setStatus("Config Firebase pendente.");
      return;
    }
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("Permissão negada");
        return;
      }
      const messaging = getMessaging(firebaseApp);
      const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
      await apiPost("/api/save-push-token", { token });
      setStatus("Ativadas");
    } catch (err) {
      setStatus("Erro ao ativar: " + err.message);
    } finally {
      setBusy(false);
    }
  };

  // Direito do titular (LGPD): baixar tudo que o app guarda sobre a pessoa.
  const baixarDados = async () => {
    if (isDemo) {
      toast("Na demonstração não há dados reais para baixar.");
      return;
    }
    setBaixando(true);
    try {
      const dados = await apiGet("/api/conta?acao=exportar");
      const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "meus-dados-foco.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast("Arquivo gerado.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível baixar seus dados agora.");
    } finally {
      setBaixando(false);
    }
  };

  const excluirConta = async () => {
    setApagando(true);
    try {
      if (!isDemo) await apiPost("/api/conta?acao=excluir", { confirmar: "EXCLUIR" });
      await logout();
      navigate("/", { replace: true });
    } catch (err) {
      toast(err.message || "Não foi possível excluir agora.");
      setApagando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold mb-4">Conta</h1>

      <Card>
        <FotoPerfil nome={aluno.nome} fotoUrl={aluno.fotoUrl} />
        <div className="text-[0.75rem] text-muted capitalize mt-3">{aluno.tipo}</div>
      </Card>

      <ConviteInstalar aluno={aluno} />

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Notificações</div>
      <Card className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[11px] bg-greenDim text-greenText flex items-center justify-center">
            {status === "Ativadas" ? <IconCheck size={16} /> : <IconBell size={16} />}
          </div>
          <div>
            <div className="font-bold text-[0.78125rem]">Notificações push</div>
            <div className="text-[0.75rem] text-muted">{status}</div>
          </div>
        </div>
        {status !== "Ativadas" && (
          <button onClick={ativarPush} disabled={busy} className="bg-green text-onGreen font-extrabold text-[0.75rem] px-3.5 py-2 rounded-full">
            Ativar
          </button>
        )}
      </Card>

      <CombinadosDoAluno aluno={aluno} />

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Fale com seu treinador</div>
      <Card role="button" tabIndex={0} onClick={() => navigate("/aluno/mensagens")} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate("/aluno/mensagens")} className="flex items-center justify-between cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[11px] bg-greenDim text-greenText flex items-center justify-center">
            <IconMegaphone size={16} />
          </div>
          <div>
            <div className="font-bold text-[0.78125rem]">Mensagens</div>
            <div className="text-[0.75rem] text-muted">Converse direto com seu treinador</div>
          </div>
        </div>
        <IconChevronRight size={16} color="rgb(var(--c-muted))" />
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Mensalidade</div>
      <Card role="button" tabIndex={0} onClick={() => navigate("/aluno/pagamentos")} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate("/aluno/pagamentos")} className="flex items-center justify-between cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[11px] bg-greenDim text-greenText flex items-center justify-center">
            <IconCard size={16} />
          </div>
          <div>
            <div className="font-bold text-[0.78125rem]">Meus pagamentos</div>
            <div className="text-[0.75rem] text-muted">Cobranças, Pix e comprovantes</div>
          </div>
        </div>
        <IconChevronRight size={16} color="rgb(var(--c-muted))" />
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Ajuda</div>
      <Card role="button" tabIndex={0} data-testid="abrir-tutorial" onClick={() => navigate("/aluno/tutorial")} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate("/aluno/tutorial")} className="flex items-center justify-between cursor-pointer toque">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-[11px] bg-greenDim text-greenText flex items-center justify-center">
            <IconInfo size={16} />
          </div>
          <div>
            <div className="font-bold text-[0.78125rem]">Como usar o app</div>
            <div className="text-[0.75rem] text-muted">Para que serve cada menu e submenu</div>
          </div>
        </div>
        <IconChevronRight size={16} color="rgb(var(--c-muted))" />
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Conta</div>
      <RedefinirSenha />

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Privacidade</div>
      <Card className="text-[0.75rem] text-muted leading-relaxed">
        Seus dados de saúde e imagens de progresso são usados só pelo seu treinador, pra acompanhar seu programa. Você pode baixar tudo o que guardamos ou excluir sua conta quando quiser.
        <a href="/privacidade" className="block mt-2 font-bold text-greenText underline">
          Ler a política de privacidade
        </a>
      </Card>
      <OutlineButton onClick={baixarDados} disabled={baixando}>
        {baixando ? <Spinner size={15} /> : null} Baixar meus dados
      </OutlineButton>
      <button onClick={() => setExcluindo(true)} className="mt-3 w-full min-h-[44px] text-[0.8125rem] font-bold text-coral">
        Excluir minha conta e meus dados
      </button>

      {excluindo && (
        <Sheet title="Excluir minha conta" onClose={() => (apagando ? null : setExcluindo(false))}>
          <div className="text-[0.8125rem] text-muted leading-relaxed">
            Isso apaga seu perfil, avaliações, treinos, registros, cobranças, vídeos enviados e sua foto, e encerra seu acesso. <span className="font-bold text-ink">Não dá para desfazer.</span> Seu treinador deixa de ver seus dados.
          </div>
          <label htmlFor="confirma-exclusao" className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-5 mb-1.5">
            Digite EXCLUIR para confirmar
          </label>
          <input id="confirma-exclusao" className={inputCls} value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoCapitalize="characters" autoComplete="off" />
          <PrimaryButton onClick={excluirConta} disabled={confirmacao.trim() !== "EXCLUIR" || apagando} className="!bg-coral">
            {apagando ? <Spinner size={16} /> : "Excluir definitivamente"}
          </PrimaryButton>
          <OutlineButton onClick={() => setExcluindo(false)} disabled={apagando}>
            Cancelar
          </OutlineButton>
        </Sheet>
      )}
    </div>
  );
}
