import React, { useEffect, useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAdminConfig, useApiPost } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, OutlineButton, PrimaryButton, SectionLabel, Spinner, inputCls } from "../../components/ui";
import RedefinirSenha from "../../components/RedefinirSenha";
import FotoPerfil from "../../components/FotoPerfil";
import { precoDoPlano } from "../../lib/plataforma";

export default function AdminConfiguracoes() {
  const { logout, profile, firebaseUser } = useAuth();
  const navigate = useNavigate();
  const { data: config, loading: carregando } = useAdminConfig();
  const post = useApiPost();
  const toast = useToast();
  const [pix, setPix] = useState("");
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    if (config) setPix(config.pixChave || "");
  }, [config]);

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
        <div className="font-bold text-[0.78125rem]">{precoDoPlano()} por mês, tudo liberado</div>
        <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
          Teste grátis de 7 dias para quem se cadastra. Depois do teste, ou do mês pago, o painel fica só para consulta (com 5 dias de carência na renovação). Os alunos nunca perdem acesso por isso.
        </div>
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
