import React, { useState } from "react";
import { Card, PrimaryButton, OutlineButton, Spinner, inputCls, TextoDestacado } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";

const TIPOS = [
  { v: "cpf", label: "CPF", dica: "Só os 11 números" },
  { v: "cnpj", label: "CNPJ", dica: "Só os 14 números" },
  { v: "email", label: "E-mail", dica: "seu@email.com" },
  { v: "telefone", label: "Telefone", dica: "DDD + número" },
  { v: "aleatoria", label: "Chave aleatória", dica: "Copie inteira do app do banco" },
];
const ROTULO = Object.fromEntries(TIPOS.map((t) => [t.v, t.label]));

// Cartão do Financeiro do treinador: cadastra a chave Pix que os alunos dele usam
// para pagar. O treinador confere o resumo antes de salvar (erro de digitação
// manda o dinheiro para outra pessoa).
export default function ConfigPix({ pixAtual, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const [editando, setEditando] = useState(false);
  const [tipo, setTipo] = useState(pixAtual?.tipo || "cpf");
  const [chave, setChave] = useState("");
  const [cidade, setCidade] = useState(pixAtual?.cidade && pixAtual.cidade !== "BRASIL" ? pixAtual.cidade : "");
  const [salvando, setSalvando] = useState(false);
  const [atual, setAtual] = useState(pixAtual?.chave ? pixAtual : null);

  const dica = TIPOS.find((t) => t.v === tipo)?.dica;

  const salvar = async () => {
    if (!chave.trim()) {
      toast("Digite a chave Pix.");
      return;
    }
    setSalvando(true);
    try {
      const r = await post("/api/config-treinador", { pix: { tipo, chave, cidade } });
      const novo = r.pix?.chave ? r.pix : { chave: chave.trim(), tipo, cidade: cidade || "BRASIL" };
      setAtual(novo);
      onSalvo?.(novo);
      setEditando(false);
      setChave("");
      toast("Chave Pix salva. Seus alunos já podem pagar por ela.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar a chave Pix.");
    } finally {
      setSalvando(false);
    }
  };

  const remover = async () => {
    setSalvando(true);
    try {
      await post("/api/config-treinador", { pix: { chave: "" } });
      setAtual(null);
      onSalvo?.({ chave: null, tipo: null, cidade: null });
      toast("Chave Pix removida.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível remover.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      {atual && !editando ? (
        <>
          <div className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted">Chave Pix ativa · {ROTULO[atual.tipo] || "Pix"}</div>
          <div className="text-[0.8125rem] font-bold mt-1 break-all">{atual.chave}</div>
          <div className="text-[0.75rem] text-muted mt-1.5 leading-relaxed">Seus alunos veem esta chave (e o QR code) ao pagar a cobrança que você registrar em Financeiro.</div>
          <div className="flex items-center gap-4 mt-3">
            <button onClick={() => setEditando(true)} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center">
              Trocar chave
            </button>
            <button onClick={remover} disabled={salvando} className="f-btn-sm f-btn-s btn-3d min-h-[44px] justify-center disabled:opacity-50 !text-coral">
              Remover
            </button>
          </div>
        </>
      ) : !editando ? (
        <>
          <div className="font-bold text-[0.78125rem]">Receba pelos seus alunos via Pix</div>
          <TextoDestacado compacto className="mt-1" texto={"Cadastre sua chave. Cada cobrança que você registrar mostra ao aluno o QR code e o copia e cola, já com o valor."} />
          <PrimaryButton onClick={() => setEditando(true)}>Cadastrar chave Pix</PrimaryButton>
        </>
      ) : (
        <div className="space-y-2.5">
          <select className={inputCls} aria-label="Tipo da chave" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS.map((t) => (
              <option key={t.v} value={t.v}>
                {t.label}
              </option>
            ))}
          </select>
          <input className={inputCls} placeholder={dica} aria-label="Chave Pix" autoComplete="off" autoCapitalize="none" value={chave} onChange={(e) => setChave(e.target.value)} />
          <input className={inputCls} placeholder="Cidade (opcional, até 15 letras)" aria-label="Cidade" maxLength={15} value={cidade} onChange={(e) => setCidade(e.target.value)} />
          <div className="text-[0.75rem] text-muted leading-relaxed">Confira com atenção: os pagamentos dos seus alunos vão direto para esta chave.</div>
          <PrimaryButton onClick={salvar} disabled={salvando}>
            {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar chave Pix"}
          </PrimaryButton>
          <OutlineButton onClick={() => setEditando(false)}>Cancelar</OutlineButton>
        </div>
      )}
    </Card>
  );
}
