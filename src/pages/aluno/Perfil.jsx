import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import { apiGet, apiPost } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { Card, OutlineButton, PrimaryButton, Sheet, Spinner, inputCls, ListaLinhas, LinhaLink, RodapeSistema, Recolhe } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useMensagens, useDicasAluno } from "../../hooks/useData";
import RedefinirSenha from "../../components/RedefinirSenha";
import NesteAparelho from "../../components/NesteAparelho";
import FotoPerfil from "../../components/FotoPerfil";
import CombinadosDoAluno from "../../components/AceiteCombinados";
import { IconBolt, IconCard, IconInfo, IconMegaphone, IconTarget } from "../../icons";

export default function Perfil() {
  const { aluno } = useOutletContext();
  const { isDemo, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [baixando, setBaixando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [confirmacao, setConfirmacao] = useState("");
  const [apagando, setApagando] = useState(false);
  // Mensagens do personal que ainda não foram lidas: o selo da linha Mensagens.
  const { data: mensagens } = useMensagens();
  const { data: dicas } = useDicasAluno();
  const naoLidas = (mensagens || []).filter((m) => m.remetente !== "aluno" && !m.lida).length;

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

  const sair = async () => {
    await logout();
    navigate("/", { replace: true });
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
      <Titulo>Conta</Titulo>

      <Card>
        <FotoPerfil nome={aluno.nome} fotoUrl={aluno.fotoUrl} tamanho={64} detalhe={aluno.tipo} />
      </Card>

      <div className="f-secao mt-5 mb-2"><h2>Com seu personal</h2></div>
      <ListaLinhas>
        <LinhaLink icon={IconMegaphone} titulo="Mensagens" sub="Converse direto com seu treinador" badge={naoLidas} onClick={() => navigate("/aluno/mensagens")} data-testid="abrir-mensagens" />
        <LinhaLink icon={IconTarget} titulo="Meu perfil de treino" sub="Objetivo, rotina e cuidados que seu personal usa no seu treino" onClick={() => navigate("/aluno/diagnostico")} data-testid="abrir-diagnostico" />
        {dicas?.dicas?.length > 0 && <LinhaLink icon={IconBolt} titulo="Dicas do seu personal" sub="Para o seu nível e o seu objetivo" onClick={() => navigate("/aluno/dicas")} data-testid="abrir-dicas" />}
        <LinhaLink icon={IconCard} titulo="Meus pagamentos" sub="Cobranças, Pix e comprovantes" onClick={() => navigate("/aluno/pagamentos")} />
      </ListaLinhas>
      <CombinadosDoAluno aluno={aluno} />

      <div className="f-secao mt-5 mb-2"><h2>Neste aparelho</h2></div>
      <NesteAparelho aluno={aluno} />

      <div className="f-secao mt-5 mb-2"><h2>Ajuda e conta</h2></div>
      <ListaLinhas>
        <LinhaLink icon={IconInfo} titulo="Como usar o app" sub="Para que serve cada menu e submenu" onClick={() => navigate("/aluno/tutorial")} data-testid="abrir-tutorial" />
      </ListaLinhas>

      <Recolhe titulo="Senha, privacidade e seus dados" resumo="Redefinir senha, baixar ou excluir seus dados" className="!mt-3" data-testid="conta-privacidade">
      <RedefinirSenha />

      <Card className="text-[0.75rem] text-muted leading-relaxed !bg-surface2 mt-3">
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
      </Recolhe>
      <OutlineButton onClick={sair} data-testid="conta-sair">Sair da conta</OutlineButton>

      {excluindo && (
        <Sheet title="Excluir minha conta" onClose={() => (apagando ? null : setExcluindo(false))}>
          <div className="text-[0.8125rem] text-muted leading-relaxed">
            Isso apaga seu perfil, avaliações, treinos, registros, cobranças, vídeos enviados e sua foto, e encerra seu acesso. <span className="font-bold text-ink">Não dá para desfazer.</span> Seu treinador deixa de ver seus dados.
          </div>
          <label htmlFor="confirma-exclusao" className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-5 mb-1.5">
            Digite EXCLUIR para confirmar
          </label>
          <input id="confirma-exclusao" className={inputCls} value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoCapitalize="characters" autoComplete="off" />
          <PrimaryButton onClick={excluirConta} disabled={confirmacao.trim() !== "EXCLUIR" || apagando} className="!bg-coral !text-bg">
            {apagando ? <Spinner size={16} /> : "Excluir definitivamente"}
          </PrimaryButton>
          <OutlineButton onClick={() => setExcluindo(false)} disabled={apagando}>
            Cancelar
          </OutlineButton>
        </Sheet>
      )}
      <RodapeSistema className="mt-8 mb-2" />
    </div>
  );
}
