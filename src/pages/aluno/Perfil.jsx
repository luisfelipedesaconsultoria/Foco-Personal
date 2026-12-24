import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import { apiGet, apiPost } from "../../lib/api";
import { useAuth } from "../../hooks/useAuth";
import { Card, OutlineButton, PrimaryButton, Sheet, Spinner, inputCls, ListaLinhas, LinhaLink, RodapeSistema, Recolhe, BotaoPequeno } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useMensagens, useDicasAluno } from "../../hooks/useData";
import RedefinirSenha from "../../components/RedefinirSenha";
import NesteAparelho from "../../components/NesteAparelho";
import FotoPerfil from "../../components/FotoPerfil";
import CombinadosDoAluno from "../../components/AceiteCombinados";
import { IconBolt, IconCard, IconInfo, IconMegaphone, IconTarget, IconSearch } from "../../icons";
import BuscarFuncao from "../../components/BuscarFuncao";

export default function Perfil() {
  const { aluno, abrirAcao } = useOutletContext();
  const [buscando, setBuscando] = useState(false);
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
      toast(dados.incompleto?.length ? "Arquivo gerado, mas faltou uma parte dos dados. Tente de novo ou fale com o suporte." : "Arquivo gerado.", dados.incompleto?.length ? undefined : "ok");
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
      const r = isDemo ? null : await apiPost("/api/conta?acao=excluir", { confirmar: "EXCLUIR" });
      if (r?.pendencias > 0) toast("Seus dados foram apagados. Alguns arquivos serão removidos pela equipe em breve.", "ok");
      await logout();
      navigate("/", { replace: true });
    } catch (err) {
      toast(err.message || "Não foi possível excluir agora.");
      setApagando(false);
    }
  };

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter">
      <Titulo>Conta</Titulo>

      <Card className="!p-3.5">
        <FotoPerfil nome={aluno.nome} fotoUrl={aluno.fotoUrl} tamanho={56} detalhe={aluno.tipo} />
      </Card>

      <div className="f-secao mt-2.5 mb-1"><h2>Com seu personal</h2></div>
      <ListaLinhas>
        <LinhaLink icon={IconMegaphone} titulo="Mensagens" sub="Converse direto com seu treinador" badge={naoLidas} onClick={() => navigate("/aluno/mensagens")} data-testid="abrir-mensagens" />
        <LinhaLink icon={IconTarget} titulo="Meu perfil de treino" sub="Objetivo, rotina e cuidados do seu treino" onClick={() => navigate("/aluno/diagnostico")} data-testid="abrir-diagnostico" />
        {dicas?.dicas?.length > 0 && <LinhaLink icon={IconBolt} titulo="Dicas do seu personal" sub="Para o seu nível e o seu objetivo" onClick={() => navigate("/aluno/dicas")} data-testid="abrir-dicas" />}
        <LinhaLink icon={IconCard} titulo="Pagar mensalidade" sub="Pix, cobranças e comprovantes" onClick={() => navigate("/aluno/pagamentos")} />
      </ListaLinhas>
      <CombinadosDoAluno aluno={aluno} />

      <div className="f-secao mt-2.5 mb-1"><h2>Neste aparelho</h2></div>
      <NesteAparelho aluno={aluno} />

      <div className="grid grid-cols-2 gap-2.5 mt-3">
        <BotaoPequeno onClick={() => setBuscando(true)} className="min-h-[52px] gap-2" data-testid="conta-buscar-funcao" aria-label="Buscar função: procure pelo que quer fazer, como vídeo, Pix ou agenda"><IconSearch size={16} /> Buscar função</BotaoPequeno>
        <BotaoPequeno onClick={() => navigate("/aluno/tutorial")} className="min-h-[52px] gap-2" data-testid="abrir-tutorial" aria-label="Como usar o app: para que serve cada menu e submenu"><IconInfo size={16} /> Como usar o app</BotaoPequeno>
      </div>
      {buscando && <BuscarFuncao papel="aluno" onAcao={abrirAcao} onClose={() => setBuscando(false)} />}

      <Recolhe titulo="Senha, privacidade e seus dados" resumo="Redefinir senha, baixar ou excluir seus dados" className="!mt-3" data-testid="conta-privacidade">
      <RedefinirSenha />

      <Card className="text-legenda text-texto-2 leading-relaxed !bg-superficie-2 mt-3">
        Seus dados de saúde e imagens de progresso são usados só pelo seu treinador, pra acompanhar seu programa. Você pode baixar tudo o que guardamos ou excluir sua conta quando quiser.
        <a href="/privacidade" className="block mt-2 font-bold text-marca-texto underline">
          Ler a política de privacidade
        </a>
      </Card>
      <OutlineButton onClick={baixarDados} disabled={baixando}>
        {baixando ? <Spinner size={15} /> : null} Baixar meus dados
      </OutlineButton>
      <BotaoPequeno onClick={() => setExcluindo(true)} className="mt-3 w-full" variante="destrutivo">
        Excluir minha conta e meus dados
      </BotaoPequeno>
      </Recolhe>
      <OutlineButton onClick={sair} data-testid="conta-sair">Sair da conta</OutlineButton>

      {excluindo && (
        <Sheet title="Excluir minha conta" onClose={() => (apagando ? null : setExcluindo(false))}>
          <div className="text-apoio text-texto-2 leading-relaxed">
            Isso apaga seu perfil, avaliações, treinos, registros, cobranças, vídeos enviados e sua foto, e encerra seu acesso. <span className="font-bold text-texto">Não dá para desfazer.</span> Seu treinador deixa de ver seus dados.
          </div>
          <label htmlFor="confirma-exclusao" className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-5 mb-1.5">
            Digite EXCLUIR para confirmar
          </label>
          <input id="confirma-exclusao" className={inputCls} value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoCapitalize="characters" autoComplete="off" />
          <PrimaryButton onClick={excluirConta} disabled={confirmacao.trim() !== "EXCLUIR" || apagando} className="!bg-erro-fill !text-fundo">
            {apagando ? <Spinner size={16} /> : "Excluir definitivamente"}
          </PrimaryButton>
          <OutlineButton onClick={() => setExcluindo(false)} disabled={apagando}>
            Cancelar
          </OutlineButton>
        </Sheet>
      )}
      <RodapeSistema className="mt-5 mb-1" comVersao />
    </div>
  );
}
