import React, { useState } from "react";
import { whatsappUrl } from "../../lib/format";
import { mensagemPara } from "../../lib/paginaPublica";
import { textoContato, textoSemRetorno } from "../../lib/atencao";
import { ROTULOS } from "../../lib/tipoAluno";
import { IconChevronRight } from "../../icons";

const SEM_MODALIDADE = { interessado: "Pela página pública", proximo: "Na agenda" };

// As duas ações que abrem o WhatsApp são links de verdade (o celular abre o app); as outras são botões.
function linkDe(d, nome) {
  if (nome === "whatsapp") return whatsappUrl(d.dados.item.telefone, d.dados.item.mensagem);
  if (nome === "chamar") return whatsappUrl(d.dados.interessado.telefone, mensagemPara(d.dados.interessado.nome));
  return null;
}

function Botao({ d, a, className, onExecutar, onConversou, ocupado, ...rest }) {
  const href = linkDe(d, a.acao);
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => onConversou(d)} className={className} {...rest}>
        {a.rotulo}
      </a>
    );
  }
  return (
    <button type="button" disabled={ocupado} onClick={() => onExecutar(d, a.acao)} className={className} {...rest}>
      {a.rotulo}
    </button>
  );
}

// A decisão da vez: quem, por quê, o número que manda, o botão principal e o "Depois".
export default function CartaoDecisao({ d, onExecutar, onAdiar, onConversou, ocupado }) {
  const item = d.dados?.item;
  const contato = item?.chamadoDias !== undefined ? textoSemRetorno(item.chamadoDias) : item?.contatoDias !== undefined ? textoContato(item.contatoDias) : null;
  const comum = { d, onExecutar, onConversou, ocupado };
  const [notaAberta, setNotaAberta] = useState(false);
  return (
    <section aria-label="Decisão agora" data-testid="decisao" data-classe={d.classe} className={`fila-cartao chanfro c16 bg-superficie ${d.extras?.length ? "com-extras" : ""} ${d.nota ? "com-nota" : ""}`}>
      <span aria-hidden="true" className="fila-filete" />
      <span className="block pr-8 text-legenda text-texto-2 truncate">
        <span data-testid="decisao-modalidade">{d.modalidade ? ROTULOS[d.modalidade] : SEM_MODALIDADE[d.classe] || "Aluno"}</span>
        {contato && <span data-testid="decisao-contato"> · {contato}</span>}
      </span>
      <h1 className="fila-nome">
        {d.alunoId ? (
          <button type="button" onClick={() => onExecutar(d, "ficha")} className="w-full min-h-[44px] -my-1.5 flex items-center gap-1 text-left toque" aria-label={`${d.nome}, abrir a ficha`}>
            <span className="truncate">{d.nome}</span>
            <IconChevronRight size={18} className="flex-shrink-0 text-texto-2" />
          </button>
        ) : (
          <span className="block truncate">{d.nome}</span>
        )}
      </h1>
      {d.selos.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {d.selos.map((s) => (
            <span key={s.texto} className={`chanfro c5 bg-superficie-2 inline-flex items-center gap-1.5 px-2 py-1 text-selo font-bold fila-tom-${s.tom}`}>
              <span aria-hidden="true" className="w-1.5 h-1.5 bg-current flex-shrink-0" />
              {s.texto}
            </span>
          ))}
        </div>
      )}
      <div className="my-auto flex flex-col gap-2">
        {d.numero !== null && (
          <div className="flex items-end gap-2.5 flex-wrap">
            <span className={`fila-numero ${d.numero.length > 4 ? "longo" : ""}`} data-testid="decisao-numero">{d.numero}</span>
            <span className="flex-1 min-w-[96px] pb-0.5 text-apoio text-texto-2 leading-snug">{d.unidade}</span>
          </div>
        )}
        {d.frase && <p className={`fila-frase ${d.numero === null ? "text-secao font-semibold" : "text-corpo"}`}>{d.frase}</p>}
        {d.nota && (
          <button type="button" onClick={() => setNotaAberta((v) => !v)} aria-expanded={notaAberta} className="min-h-[44px] -my-3 flex items-center text-left toque" data-testid="decisao-nota">
            <span className={`fila-nota text-legenda text-texto-2 leading-snug ${notaAberta ? "aberta" : ""}`}>{d.nota}</span>
          </button>
        )}
      </div>
      {d.extras?.length > 0 && (
        <div className="flex flex-wrap gap-x-4 -my-1.5">
          {d.extras.map((a) => (
            <Botao key={a.acao} {...comum} a={a} className="min-h-[44px] text-apoio font-bold underline underline-offset-4 toque" />
          ))}
        </div>
      )}
      <span className="assenta">
        <Botao {...comum} a={d.primario} className="chanfro c12 w-full min-h-[52px] px-4 py-2 flex items-center justify-center text-center bg-marca text-sobre-marca font-extrabold text-secao disabled:opacity-60" data-testid="decisao-primario" />
      </span>
      <div className="flex gap-2">
        {d.secundario && <Botao {...comum} a={d.secundario} className="chanfro c9 flex-1 min-h-[48px] px-3 py-1.5 flex items-center justify-center text-center bg-superficie-2 font-bold text-apoio toque disabled:opacity-60" data-testid="decisao-secundario" />}
        <button type="button" onClick={() => onAdiar(d)} data-testid="decisao-depois" className={`chanfro c9 min-h-[48px] px-4 bg-superficie-2 font-bold text-apoio toque ${d.secundario ? "" : "flex-1"}`}>
          Depois
        </button>
      </div>
    </section>
  );
}
