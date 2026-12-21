import React, { useEffect, useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAdminConfig, useApiPost } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, OutlineButton, PrimaryButton, SectionLabel, Spinner, Campo, inputCls } from "../../components/ui";
import RedefinirSenha from "../../components/RedefinirSenha";
import FotoPerfil from "../../components/FotoPerfil";
import { reaisParaCentavos, centavosParaCampo } from "../../lib/format";
import { precoDoPlano } from "../../lib/plataforma";

export default function AdminConfiguracoes() {
  const { logout, profile, firebaseUser } = useAuth();
  const navigate = useNavigate();
  const { data: config, loading: carregando, refetch } = useAdminConfig();
  const post = useApiPost();
  const toast = useToast();
  const [pix, setPix] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [preco, setPreco] = useState("");
  const [trialDias, setTrialDias] = useState("");
  const [carenciaDias, setCarenciaDias] = useState("");
  const [salvandoPlano, setSalvandoPlano] = useState(false);
  useEffect(() => {
    if (!config) return;
    setPix(config.pixChave || "");
    if (config.plano) {
      setPreco(centavosParaCampo(config.plano.preco));
      setTrialDias(String(config.plano.trialDias));
      setCarenciaDias(String(config.plano.carenciaDias));
    }
  }, [config]);

  // Manda as três regras de uma vez; `padrao` volta tudo ao que o sistema traz de fábrica.
  const salvarPlano = async (padrao = false) => {
    let corpo = { preco: null, trialDias: null, carenciaDias: null };
    if (!padrao) {
      const centavos = reaisParaCentavos(preco);
      if (centavos == null || centavos === undefined || centavos < 100) {
        toast("Digite o preço do plano (mínimo R$ 1,00).");
        return;
      }
      const t = Number(trialDias);
      const c = Number(carenciaDias);
      if (!Number.isInteger(t) || t < 1 || t > 90) {
        toast("Os dias de teste ficam entre 1 e 90.");
        return;
      }
      if (!Number.isInteger(c) || c < 0 || c > 30) {
        toast("Os dias de carência ficam entre 0 e 30.");
        return;
      }
      corpo = { preco: centavos, trialDias: t, carenciaDias: c };
    }
    setSalvandoPlano(true);
    try {
      await post("/api/admin/config", { plano: corpo });
      toast(padrao ? "Voltou ao padrão da plataforma." : "Regras salvas. Valem em até 1 minuto.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível salvar as regras.");
    } finally {
      setSalvandoPlano(false);
    }
  };

  const salvarPix = async () => {
    setSalvando(true);
    try {
      await post("/api/admin/config", { pixChave: pix.trim() });
      toast(pix.trim() ? "Chave Pix salva. Os treinadores já veem na tela do plano." : "Chave Pix removida.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar a chave.");
    } finally {
      setSalvando(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>Configurações</Titulo>
      <div className="text-[0.75rem] text-muted mt-0.5">Padrões da plataforma</div>

      <SectionLabel>Minha foto</SectionLabel>
      <Card>
        <FotoPerfil nome={firebaseUser?.email || "Administração"} fotoUrl={profile?.admin?.fotoUrl} />
      </Card>

      <SectionLabel>Plano dos treinadores</SectionLabel>
      <Card className="!p-3.5">
        <div className="font-bold text-[0.78125rem]">
          {config?.plano ? `${precoDoPlano({ valor: config.plano.preco })} por mês, tudo liberado` : "Carregando"}
        </div>
        <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
          {config?.plano ? `Teste grátis de ${config.plano.trialDias} dias para quem se cadastra. ` : ""}Depois do teste, ou do mês pago, o painel fica só para consulta (com {config?.plano?.carenciaDias ?? 5} dias de carência na renovação). Os alunos nunca perdem acesso por isso.
        </div>
        <div className="grid grid-cols-3 gap-2 mt-3">
          <Campo rotulo="Preço (R$)">
            <input className={inputCls} inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} disabled={carregando} />
          </Campo>
          <Campo rotulo="Teste (dias)">
            <input className={inputCls} inputMode="numeric" value={trialDias} onChange={(e) => setTrialDias(e.target.value.replace(/\D/g, ""))} disabled={carregando} />
          </Campo>
          <Campo rotulo="Carência (dias)">
            <input className={inputCls} inputMode="numeric" value={carenciaDias} onChange={(e) => setCarenciaDias(e.target.value.replace(/\D/g, ""))} disabled={carregando} />
          </Campo>
        </div>
        <div className="text-[0.6875rem] text-muted mt-2 leading-relaxed">
          O preço vale para quem não tem valor combinado e para os cadastros novos; quem já tem mensalidade combinada continua com a dela. Teste: só para quem se cadastra sozinho.
        </div>
        <PrimaryButton onClick={() => salvarPlano(false)} disabled={salvandoPlano || carregando}>
          {salvandoPlano ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar regras do plano"}
        </PrimaryButton>
        <OutlineButton onClick={() => salvarPlano(true)} disabled={salvandoPlano || carregando}>
          Voltar ao padrão
        </OutlineButton>
      </Card>

      <SectionLabel>Chave Pix para receber a assinatura</SectionLabel>
      <Card className="!p-3.5">
        <div className="text-[0.75rem] text-muted leading-relaxed">Aparece para o treinador na tela "Plano e assinatura", com botão de copiar. Confira antes de salvar: um erro manda o dinheiro para outra pessoa.</div>
        <label htmlFor="pix-plataforma" className="sr-only">
          Chave Pix da plataforma
        </label>
        <input id="pix-plataforma" className={`${inputCls} mt-3`} placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" maxLength={140} value={pix} onChange={(e) => setPix(e.target.value)} disabled={carregando} />
        <PrimaryButton onClick={salvarPix} disabled={salvando || carregando}>
          {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar chave Pix"}
        </PrimaryButton>
      </Card>

      <SectionLabel>Conta</SectionLabel>
      <RedefinirSenha />
      <OutlineButton onClick={handleLogout}>Sair</OutlineButton>
    </div>
  );
}
