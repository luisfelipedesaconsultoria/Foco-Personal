import React, { useEffect, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { apiPost } from "../../lib/api";
import { whatsappUrl } from "../../lib/format";
import { MarcaPersonal, OutlineButton, PrimaryButton, Spinner, BotaoPequeno } from "../../components/ui";
import { identidadeDoPerfil } from "../../lib/identidade";
import { IconCheck } from "../../icons";
import { aCadaComAbaVisivel } from "../../lib/relogioVisivel";

// Tela do aluno que se cadastrou sozinho e espera o personal aprovar. Não mostra nada do app: o servidor também
// recusa tudo enquanto ele espera. Confere sozinha de tempos em tempos e entra assim que o personal aprovar.
// `demoAluno`: só a rota de demonstração (/demo-aguardando) usa, para ver a tela sem login.
export default function AguardandoAprovacao({ demoAluno }) {
  const { profile, refreshProfile, logout } = useAuth();
  const a = demoAluno || profile?.aluno || {};
  const [conferindo, setConferindo] = useState(false);
  const [ainda, setAinda] = useState(false);
  const primeiro = String(a.nome || "").split(" ")[0];
  const personal = a.marca || a.treinadorNome || "seu personal";

  const conferir = async (manual) => {
    setConferindo(true);
    const me = await refreshProfile();
    setConferindo(false);
    // Aprovado: o perfil volta sem "aguardando" e o app abre sozinho. Ainda esperando: avisa só quando a pessoa pediu.
    if (manual && me && me.aguardando) setAinda(true);
  };

  useEffect(() => {
    if (demoAluno) return undefined;
    const parar = aCadaComAbaVisivel(() => conferir(false), 30000);
    const aoVoltar = () => document.visibilityState === "visible" && conferir(false);
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      parar();
      document.removeEventListener("visibilitychange", aoVoltar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [erroApagar, setErroApagar] = useState("");
  // Desistiu: apaga a conta e os dados que acabou de dar (direito do titular, vale mesmo antes da aprovação).
  const apagar = async () => {
    setApagando(true);
    setErroApagar("");
    try {
      if (!demoAluno) await apiPost("/api/conta?acao=excluir", { confirmar: "EXCLUIR" });
      await logout().catch(() => {});
      window.location.assign("/");
    } catch (err) {
      setApagando(false);
      setErroApagar(err.message || "Não foi possível apagar agora. Tente de novo.");
    }
  };

  const sair = async () => {
    await logout();
    window.location.assign("/");
  };

  return (
    <div className="min-h-screen px-[18px] py-8 page-enter max-w-[480px] mx-auto flex flex-col" data-testid="aguardando-aprovacao">
      <MarcaPersonal identidade={identidadeDoPerfil(null, { aluno: a })} size={36} />
      <div className="mt-10 w-14 h-14 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center">
        <IconCheck size={26} />
      </div>
      <h1 className="font-display text-numero-grande font-bold leading-[1.1] mt-5">Cadastro enviado{primeiro ? `, ${primeiro}` : ""}</h1>
      <p className="text-corpo text-texto-2 mt-3 leading-relaxed">
        Falta só {personal} aprovar o seu acesso. Assim que ele aprovar, o app abre aqui e você já pode treinar. Se passar de 1 dia, ele recebe um lembrete. Pode fechar esta tela: a sua conta está criada e entra com o e-mail e a senha que você escolheu.
      </p>
      {a.email && <div className="text-apoio text-texto-2 mt-3">Conta: <b className="text-texto">{a.email}</b></div>}

      <div className="mt-8">
        <PrimaryButton onClick={() => conferir(true)} disabled={conferindo}>
          {conferindo ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Já foi aprovado? Conferir"}
        </PrimaryButton>
        {ainda && (
          <div role="status" className="text-apoio text-texto-2 text-center mt-3 leading-relaxed">
            Ainda não foi aprovado. Se estiver com pressa, chame {personal} pelo WhatsApp.
          </div>
        )}
        {a.treinadorWhatsapp && (
          <a
            href={whatsappUrl(a.treinadorWhatsapp, `Oi! Me cadastrei no seu app (${a.email || a.nome}). Pode aprovar meu acesso?`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-3d w-full mt-2.5 min-h-[54px] bg-superficie-2 border border-linha text-texto font-extrabold text-apoio rounded-cartao flex items-center justify-center"
          >
            Chamar {personal} no WhatsApp
          </a>
        )}
        <OutlineButton onClick={sair}>Sair</OutlineButton>
        {confirmarApagar ? (
          <div className="mt-4 rounded-cartao bg-superficie-2 px-4 py-4" data-testid="apagar-cadastro">
            <div className="text-apoio leading-relaxed">Apagar sua conta e os dados que você informou? Isso não dá para desfazer. Para voltar, será preciso se cadastrar de novo.</div>
            {erroApagar && <div role="alert" className="text-apoio text-erro mt-2">{erroApagar}</div>}
            <div className="flex gap-2 mt-3">
              <button onClick={apagar} disabled={apagando} className="min-h-[44px] px-4 rounded-cartao bg-erro-fill text-fundo font-extrabold text-apoio toque disabled:opacity-60">
                {apagando ? "Apagando..." : "Sim, apagar"}
              </button>
              <button onClick={() => setConfirmarApagar(false)} disabled={apagando} className="min-h-[44px] px-4 rounded-cartao bg-superficie font-bold text-apoio toque">
                Voltar
              </button>
            </div>
          </div>
        ) : (
          <BotaoPequeno onClick={() => setConfirmarApagar(true)} className="mt-4 w-full">
            Desisti: apagar meu cadastro
          </BotaoPequeno>
        )}
      </div>
    </div>
  );
}
