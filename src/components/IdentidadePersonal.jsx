import React, { useRef, useState } from "react";
import { Card, PrimaryButton, Spinner, inputCls } from "./ui";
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

  const mudou = nome.trim() !== (treinador.nome || "") || marca.trim() !== (treinador.marca || "");

  const salvar = async () => {
    if (nome.trim().length < 2) return toast("Digite seu nome (pelo menos 2 letras).");
    setSalvando(true);
    try {
      await post("/api/config-treinador", { nome: nome.trim(), marca: marca.trim() });
      treinador.nome = nome.trim();
      treinador.marca = marca.trim() || null;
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
        <label className="block text-[0.75rem] font-bold text-muted">
          Seu nome (aparece para o aluno)
          <input className={inputCls} value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Luis Felipe" aria-label="Seu nome" />
        </label>
        <label className="block text-[0.75rem] font-bold text-muted">
          Empresa ou marca (opcional)
          <input className={inputCls} value={marca} maxLength={120} onChange={(e) => setMarca(e.target.value)} placeholder="Ex.: GO ON Digital Fit" aria-label="Nome da empresa ou marca" />
        </label>
      </div>

      <div className="mt-4 flex items-center gap-3.5">
        <div className="relative flex-shrink-0 w-[72px] h-[72px] rounded-[18px] bg-s2 border border-line flex items-center justify-center overflow-hidden">
          {logo ? <img src={logo} alt="Logo da marca" className="max-w-full max-h-full object-contain" /> : <span className="text-[0.625rem] font-bold text-muted text-center px-1">Sem logo</span>}
          {enviando && (
            <div className="absolute inset-0 bg-bg/70 flex items-center justify-center">
              <Spinner size={18} />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <div className="font-bold text-[0.8125rem]">Logo da sua marca</div>
          <div className="text-[0.75rem] text-muted leading-relaxed">PNG com fundo transparente fica melhor. Aparece em destaque nos cartões que o aluno compartilha.</div>
          <div className="flex items-center gap-3 mt-0.5">
            <button onClick={() => inputLogo.current?.click()} disabled={enviando} className="min-h-[36px] text-[0.8125rem] font-bold text-greenText inline-flex items-center gap-1.5">
              <IconCamera size={14} /> {logo ? "Trocar logo" : "Adicionar logo"}
            </button>
            {logo && (
              <button onClick={tirarLogo} disabled={enviando} className="min-h-[36px] text-[0.8125rem] font-bold text-muted">
                Remover
              </button>
            )}
          </div>
          <input ref={inputLogo} type="file" accept="image/*" className="hidden" onChange={escolherLogo} aria-label="Escolher logo da marca" />
        </div>
      </div>

      {mudou && <PrimaryButton onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "Salvar nome e marca"}</PrimaryButton>}
    </Card>
  );
}
