import React, { useRef, useState } from "react";
import { Card, PrimaryButton, Spinner, inputCls, TextoDestacado, BotaoPequeno } from "./ui";
import FotoPerfil from "./FotoPerfil";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { enviarLogo, removerLogo } from "../lib/foto";
import { IconCamera } from "../icons";

// Quem aparece para o aluno: o nome do personal, o nome da empresa/marca, a foto e a logo.
// Tudo isso vai em destaque em todo cartão que o aluno compartilha (treino, semana, recorde, evolução...),
// então aqui é onde o personal monta a vitrine dele.
export default function IdentidadePersonal({ treinador }) {
  const post = useApiPost();
  const toast = useToast();
  const { isDemo, refreshProfile } = useAuth();
  const [nome, setNome] = useState(treinador.nome || "");
  const [marca, setMarca] = useState(treinador.marca || "");
  const [salvando, setSalvando] = useState(false);
  const [logo, setLogo] = useState(treinador.logoUrl || null);
  const [enviando, setEnviando] = useState(false);
  const inputLogo = useRef(null);

  // WhatsApp e CREF são deste lugar só: o painel do aluno e a página pública leem daqui.
  const [whatsapp, setWhatsapp] = useState((treinador.vitrine && treinador.vitrine.whatsapp) || "");
  const [cref, setCref] = useState((treinador.vitrine && treinador.vitrine.cref) || "");
  const mudou = nome.trim() !== (treinador.nome || "") || marca.trim() !== (treinador.marca || "")
    || whatsapp.trim() !== ((treinador.vitrine && treinador.vitrine.whatsapp) || "") || cref.trim() !== ((treinador.vitrine && treinador.vitrine.cref) || "");

  const salvar = async () => {
    if (nome.trim().length < 2) return toast("Digite seu nome (pelo menos 2 letras).");
    setSalvando(true);
    try {
      const r = await post("/api/config-treinador", { nome: nome.trim(), marca: marca.trim(), vitrine: { ...(treinador.vitrine || {}), whatsapp: whatsapp.trim(), cref: cref.trim() } });
      treinador.nome = nome.trim();
      treinador.marca = marca.trim() || null;
      treinador.vitrine = r?.vitrine || { ...(treinador.vitrine || {}), whatsapp: whatsapp.replace(/\D/g, ""), cref: cref.trim() };
      if (!isDemo) await refreshProfile?.();
      toast("Dados salvos. Seus alunos já veem o novo nome nos cartões.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const escolherLogo = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setEnviando(true);
    try {
      if (isDemo) {
        setLogo(URL.createObjectURL(arquivo));
        toast("Modo demonstração: a logo aparece só aqui e não é salva.", "ok");
      } else {
        const url = await enviarLogo(arquivo);
        setLogo(url);
        treinador.logoUrl = url;
        await refreshProfile?.();
        toast("Logo atualizada. Ela já aparece nos cartões dos seus alunos.", "ok");
      }
    } catch (err) {
      toast(err.message || "Não foi possível enviar a logo.");
    } finally {
      setEnviando(false);
    }
  };

  const tirarLogo = async () => {
    setEnviando(true);
    try {
      if (!isDemo) await removerLogo();
      setLogo(null);
      treinador.logoUrl = null;
      if (!isDemo) await refreshProfile?.();
      toast("Logo removida.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível remover a logo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Card>
      <FotoPerfil nome={nome || treinador.nome} fotoUrl={treinador.fotoUrl} />

      <div className="mt-4 grid gap-2.5">
        <label className="block text-legenda font-bold text-texto-2">
          Seu nome (aparece para o aluno)
          <input className={inputCls} value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Ana Souza" aria-label="Seu nome" />
        </label>
        <label className="block text-legenda font-bold text-texto-2">
          Empresa ou marca (opcional)
          <input className={inputCls} value={marca} maxLength={120} onChange={(e) => setMarca(e.target.value)} placeholder="Ex.: Studio Ana Souza" aria-label="Nome da empresa ou marca" />
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <label className="block text-legenda font-bold text-texto-2">
            WhatsApp
            <input className={inputCls} inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="(11) 91234-5678" aria-label="Seu WhatsApp" data-testid="perfil-whatsapp" />
          </label>
          <label className="block text-legenda font-bold text-texto-2">
            CREF
            <input className={inputCls} maxLength={40} value={cref} onChange={(e) => setCref(e.target.value)} placeholder="012345-G/SP" aria-label="Seu CREF" data-testid="perfil-cref" />
          </label>
        </div>
        <div className="text-legenda text-texto-2 -mt-1 leading-relaxed">Aparecem no app do aluno (botão Falar com você) e na sua página pública. Você muda aqui e vale nos dois.</div>
      </div>

      <div className="mt-4 flex items-center gap-3.5">
        <div className="relative flex-shrink-0 w-[72px] h-[72px] rounded-cartao bg-s2 border border-linha flex items-center justify-center overflow-hidden">
          {logo ? <img src={logo} alt="Logo da marca" className="max-w-full max-h-full object-contain" /> : <span className="text-selo font-bold text-texto-2 text-center px-1">Sem logo</span>}
          {enviando && (
            <div className="absolute inset-0 bg-fundo/70 flex items-center justify-center">
              <Spinner size={18} />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="font-bold text-apoio">Logo da sua marca</div>
          <TextoDestacado compacto texto={"PNG com fundo transparente fica melhor. Aparece em destaque nos cartões que o aluno compartilha."} />
          <div className="flex items-center gap-3 mt-0.5">
            <BotaoPequeno onClick={() => inputLogo.current?.click()} disabled={enviando} className="gap-1.5">
              <IconCamera size={14} /> {logo ? "Trocar logo" : "Adicionar logo"}
            </BotaoPequeno>
            {logo && (
              <BotaoPequeno onClick={tirarLogo} disabled={enviando}>
                Remover
              </BotaoPequeno>
            )}
          </div>
          <input ref={inputLogo} type="file" accept="image/*" className="hidden" onChange={escolherLogo} aria-label="Escolher logo da marca" />
        </div>
      </div>

      {mudou && <PrimaryButton onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "Salvar perfil e marca"}</PrimaryButton>}
    </Card>
  );
}
