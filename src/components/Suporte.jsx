import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, PrimaryButton, Sheet, ListaLinhas, inputCls, TextoDestacado } from "./ui";
import { Linha as LinhaAparelho } from "./NesteAparelho";
import { useToast } from "./Toast";
import { useAuth } from "../hooks/useAuth";
import { useAbrirChamado } from "../hooks/useData";
import { ativarPush } from "../lib/push";
import { quando } from "../lib/avisos";
import { CATEGORIAS, categoriaDe, situacaoRotulo } from "../lib/suporte";
import { IconWallet, IconShield, IconPeople, IconAlert, IconInfo, IconCard, IconDumbbell, IconBolt, IconBell } from "../icons";

const ICONES = { carteira: IconWallet, escudo: IconShield, pessoas: IconPeople, alerta: IconAlert, info: IconInfo, cartao: IconCard, halter: IconDumbbell, raio: IconBolt };

// A tela em que o personal estava antes de abrir o suporte: vai junto no chamado, para a administração ver o contexto sem perguntar.
export const CHAVE_ONDE_ESTAVA = "suporte:de";

// Os assuntos de um toque: cada um abre o chamado com o começo da mensagem já escrito.
export function AssuntosRapidos({ onEscolher }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Assuntos do suporte" data-testid="assuntos-suporte">
      {CATEGORIAS.map((c) => {
        const Icone = ICONES[c.icone] || IconInfo;
        return (
          <button key={c.id} type="button" onClick={() => onEscolher(c)} data-testid={`assunto-${c.id}`} className="toque rounded-[12px] bg-surface min-h-[76px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1.5 text-center">
            <span className="w-8 h-8 rounded-[9px] bg-greenDim text-greenText flex items-center justify-center">
              <Icone size={18} duo />
            </span>
            <span className="text-[0.75rem] font-bold leading-tight">{c.rotulo}</span>
          </button>
        );
      })}
    </div>
  );
}

// Folha para escrever o chamado: o texto vem pronto do assunto escolhido, e o personal só completa.
export function NovoChamado({ categoria, onClose }) {
  const abrir = useAbrirChamado();
  const toast = useToast();
  const navigate = useNavigate();
  const [texto, setTexto] = useState(categoria.modelo);
  const [enviando, setEnviando] = useState(false);
  const pronto = texto.trim().length >= 5 && texto.trim() !== categoria.modelo.trim();

  const enviar = async () => {
    setEnviando(true);
    try {
      const r = await abrir({ categoria: categoria.id, titulo: categoria.titulo, texto: texto.trim(), rota: window.sessionStorage.getItem(CHAVE_ONDE_ESTAVA) || undefined });
      toast("Chamado enviado. Avisamos você quando responderem.", "ok");
      onClose();
      navigate(`/treinador/suporte/${r.chamado.id}`);
    } catch (err) {
      toast(err?.message || "Não foi possível enviar o chamado.");
      setEnviando(false);
    }
  };

  return (
    <Sheet title={categoria.titulo} onClose={enviando ? () => {} : onClose}>
      <label className="block">
        <span className="sr-only">Mensagem para o suporte</span>
        <textarea className={`${inputCls} resize-none`} rows={7} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} autoFocus data-testid="texto-chamado" />
      </label>
      <TextoDestacado compacto className="mt-2" texto={"Complete o que falta. Sua conta, seu plano e a tela em que você estava já vão junto."} />
      <PrimaryButton onClick={enviar} disabled={!pronto || enviando} data-testid="enviar-chamado">{enviando ? "Enviando…" : "Enviar ao suporte"}</PrimaryButton>
    </Sheet>
  );
}

// Uma linha da lista de chamados. Para o personal o ícone é o do assunto; para a administração, a inicial de quem pediu.
export function LinhaChamado({ chamado: c, papel, onClick }) {
  const { rotulo, tom } = situacaoRotulo(papel, c.situacao);
  const Icone = ICONES[categoriaDe(c.categoria).icone] || IconInfo;
  const nome = c.treinador?.nome || "";
  return (
    <button type="button" onClick={onClick} data-testid="linha-chamado" data-situacao={c.situacao} className="w-full text-left flex items-center gap-3 px-3.5 py-3 min-h-[64px] toque">
      {papel === "admin" ? (
        <Avatar initials={nome.slice(0, 2).toUpperCase() || "PE"} size={40} />
      ) : (
        <span className="w-10 h-10 rounded-[10px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
          <Icone size={20} duo />
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className={`block text-[0.9375rem] leading-snug truncate ${c.naoLido ? "font-extrabold" : "font-bold"}`}>{c.titulo}</span>
        <span className="block text-[0.75rem] text-muted mt-0.5 truncate">{papel === "admin" ? `${nome} · ${c.previa}` : c.previa}</span>
      </span>
      <span className="flex flex-col items-end gap-1 flex-shrink-0">
        <span className="text-[0.6875rem] text-muted font-bold">{quando(c.atualizadoEm)}</span>
        {tom === "novo" ? (
          <span className="px-1.5 h-5 rounded-[6px] bg-coral text-bg text-[0.6875rem] font-extrabold flex items-center">{rotulo}</span>
        ) : (
          <span className="text-[0.6875rem] font-bold text-muted">{rotulo}</span>
        )}
      </span>
    </button>
  );
}

// A administração liga os avisos do suporte em cada aparelho dela (o aviso chega mesmo com o app fechado).
const CHAVE_AVISOS_ADMIN = "admin:avisos";
export function AvisosDoAparelho() {
  const { isDemo } = useAuth();
  const toast = useToast();
  const [ativo, setAtivo] = useState(() => typeof Notification !== "undefined" && Notification.permission === "granted" && window.localStorage.getItem(CHAVE_AVISOS_ADMIN) === "1");
  const [ocupado, setOcupado] = useState(false);
  const ativar = async () => {
    if (isDemo) {
      toast("Modo demonstração: ative de verdade entrando com o e-mail da administração.");
      return;
    }
    setOcupado(true);
    try {
      await ativarPush();
      window.localStorage.setItem(CHAVE_AVISOS_ADMIN, "1");
      setAtivo(true);
      toast("Avisos ativados neste aparelho.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível ativar os avisos.");
    } finally {
      setOcupado(false);
    }
  };
  return (
    <ListaLinhas className="mt-5">
      <LinhaAparelho icon={IconBell} titulo="Avisos de chamado neste aparelho" sub={ativo ? "Ativados: chegam avisos de chamado novo e de resposta" : "Receba no celular quando um personal abrir ou responder um chamado"} feito={ativo} rotulo="Ativar" onClick={ativar} ocupado={ocupado} />
    </ListaLinhas>
  );
}
