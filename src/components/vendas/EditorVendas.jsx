import React, { useState } from "react";
import { Recolhe, inputCls } from "../ui";
import Interruptor from "../Interruptor";
import { useToast } from "../Toast";
import { useAuth } from "../../hooks/useAuth";
import { enviarImagemPagina } from "../../lib/foto";
import { MODELOS, VENDAS_VAZIA, textosPadrao } from "../../lib/paginaVendas";
import { IconPlus, IconTrash } from "../../icons";

function Campo({ rotulo, dica, children }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">{rotulo}</span>
      {children}
      {dica && <span className="block text-legenda text-texto-2 mt-1.5 leading-relaxed">{dica}</span>}
    </label>
  );
}

// Lista escrita em linhas ("a | b | c"): o texto cru fica aqui para o personal poder digitar linhas em branco sem perdê-las.
function ListaEmLinhas({ rotulo, dica, valor, aoMudar, paraTexto, deTexto, placeholder, linhas = 4 }) {
  const [cru, setCru] = useState(() => (valor || []).map(paraTexto).join("\n"));
  return (
    <Campo rotulo={rotulo} dica={dica}>
      <textarea
        className={`${inputCls} leading-relaxed`}
        style={{ minHeight: linhas * 28 + 24 }}
        value={cru}
        placeholder={placeholder}
        onChange={(e) => {
          setCru(e.target.value);
          aoMudar(e.target.value.split("\n").map(deTexto).filter(Boolean));
        }}
        aria-label={rotulo}
      />
    </Campo>
  );
}

const partes = (s) => String(s).split("|").map((x) => x.trim());

function SeletorImagem({ rotulo, url, onChange, onRemove, ocupado }) {
  return (
    <div className="flex items-center gap-3 mb-3.5">
      <div className="w-20 h-20 rounded-cartao bg-superficie-2 border border-linha overflow-hidden flex-shrink-0 flex items-center justify-center text-texto-2 text-selo text-center">
        {url ? <img src={url} alt="" className="w-full h-full object-cover" /> : "Sem foto"}
      </div>
      <div className="min-w-0">
        <div className="text-legenda font-extrabold tracking-wide uppercase text-texto-2">{rotulo}</div>
        <div className="flex gap-2 mt-1.5">
          <label className="min-h-[44px] px-4 rounded-cartao bg-superficie-2 font-bold text-apoio toque flex items-center cursor-pointer">
            {ocupado ? "Enviando…" : url ? "Trocar" : "Escolher foto"}
            <input type="file" accept="image/*" className="sr-only" onChange={onChange} disabled={ocupado} />
          </label>
          {url && <button type="button" onClick={onRemove} className="min-h-[44px] px-3 text-apoio font-bold text-texto-2">Remover</button>}
        </div>
      </div>
    </div>
  );
}

// Editor da página de vendas: modelo, cores, fotos, textos de persuasão e planos. O que fica vazio usa o texto de partida do modelo.
export default function EditorVendas({ p, mudar }) {
  const toast = useToast();
  const { isDemo, profile } = useAuth();
  const nome = profile && profile.treinador ? profile.treinador.nome : "";
  const v = { ...VENDAS_VAZIA, ...(p.vendas || {}) };
  const set = (campo, valor) => mudar("vendas", { ...v, [campo]: valor });
  const modelo = MODELOS[v.modelo] ? v.modelo : "energia";
  const padrao = textosPadrao(modelo, nome);
  const tema = MODELOS[modelo].tema;
  const [subindo, setSubindo] = useState(null);

  const subir = async (e, destino) => {
    const arquivo = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!arquivo) return;
    setSubindo(destino);
    try {
      const url = isDemo ? URL.createObjectURL(arquivo) : await enviarImagemPagina(arquivo);
      if (destino === "capa") set("capa", url);
      else set("galeria", [...v.galeria, url].slice(0, 4));
    } catch (err) {
      toast(err.message || "Não foi possível enviar a imagem.");
    } finally {
      setSubindo(null);
    }
  };

  return (
    <>
      <Recolhe titulo="Página de vendas" resumo={v.ativo ? "Ligada: o visitante vê a página de vendas" : "Desligada: o visitante vê a página simples"} data-testid="editor-vendas">
        <div className="flex items-start justify-between gap-4 pb-3">
          <div className="min-w-0">
            <div className="font-bold text-corpo">Usar página de vendas</div>
            <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">Em vez da página simples, o visitante vê uma página que conta a sua história, mostra os planos e leva direto ao pré-cadastro. Você vê no app quem escolheu qual plano.</div>
          </div>
          <Interruptor ligado={v.ativo} onChange={() => set("ativo", !v.ativo)} rotulo="Usar página de vendas" />
        </div>

        <div className="text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-2">Modelo</div>
        <div className="grid gap-2.5 mb-4" role="radiogroup" aria-label="Modelo da página">
          {Object.entries(MODELOS).map(([id, m]) => {
            const ativo = id === modelo;
            return (
              <button key={id} type="button" role="radio" aria-checked={ativo} onClick={() => set("modelo", id)} data-testid={`modelo-${id}`} className={`text-left rounded-cartao border-2 p-3 flex gap-3 items-center toque ${ativo ? "border-marca bg-marca-fraca" : "border-linha bg-superficie"}`}>
                <div className="w-14 h-20 rounded-selo flex-shrink-0 p-1.5 flex flex-col gap-1 justify-end" style={{ background: m.tema.fundo, border: `1px solid ${m.tema.linha}` }} aria-hidden="true">
                  <div className="h-1.5 rounded-full w-9" style={{ background: m.tema.texto }} />
                  <div className="h-1 rounded-full w-7" style={{ background: m.tema.suave }} />
                  <div className="h-3 rounded-full mt-1" style={{ background: m.tema.principal }} />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-corpo">{m.nome}</div>
                  <div className="text-legenda text-texto-2 leading-snug mt-0.5">{m.resumo}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 mb-1">
          <Campo rotulo="Cor principal">
            <div className="flex items-center gap-2">
              <input type="color" value={(v.cores && v.cores.principal) || tema.principal} onChange={(e) => set("cores", { ...v.cores, principal: e.target.value })} className="w-12 h-12 rounded-controle border border-linha bg-superficie p-1" aria-label="Cor principal" />
              <span className="text-legenda text-texto-2">{(v.cores && v.cores.principal) || tema.principal}</span>
            </div>
          </Campo>
          <Campo rotulo="Cor de destaque">
            <div className="flex items-center gap-2">
              <input type="color" value={(v.cores && v.cores.destaque) || tema.destaque} onChange={(e) => set("cores", { ...v.cores, destaque: e.target.value })} className="w-12 h-12 rounded-controle border border-linha bg-superficie p-1" aria-label="Cor de destaque" />
              <span className="text-legenda text-texto-2">{(v.cores && v.cores.destaque) || tema.destaque}</span>
            </div>
          </Campo>
        </div>
        {v.cores && (v.cores.principal || v.cores.destaque) && (
          <button type="button" onClick={() => set("cores", { principal: null, destaque: null })} className="text-legenda font-bold underline mb-3.5 min-h-[44px]">Voltar às cores do modelo</button>
        )}

        <SeletorImagem rotulo="Foto de capa" url={v.capa} ocupado={subindo === "capa"} onChange={(e) => subir(e, "capa")} onRemove={() => set("capa", null)} />
        <div className="text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-2">Galeria (até 4 fotos)</div>
        <div className="flex flex-wrap gap-2 mb-3.5">
          {v.galeria.map((u) => (
            <div key={u} className="relative w-[72px] h-[72px] rounded-controle overflow-hidden border border-linha">
              <img src={u} alt="" className="w-full h-full object-cover" />
              <button type="button" onClick={() => set("galeria", v.galeria.filter((x) => x !== u))} aria-label="Remover foto da galeria" className="absolute top-0.5 right-0.5 w-6 h-6 rounded-controle bg-black/70 text-white text-legenda flex items-center justify-center">✕</button>
            </div>
          ))}
          {v.galeria.length < 4 && (
            <label className="w-[72px] h-[72px] rounded-controle border-2 border-dashed border-linha text-texto-2 flex items-center justify-center cursor-pointer" aria-label="Adicionar foto à galeria">
              {subindo === "galeria" ? "…" : <IconPlus size={20} />}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => subir(e, "galeria")} disabled={!!subindo} />
            </label>
          )}
        </div>
        <div className="text-legenda text-texto-2 mb-1 leading-relaxed">A logo e a foto de perfil vêm do seu perfil. Sem foto de capa, a página usa a foto do perfil.</div>
      </Recolhe>

      <Recolhe titulo="Textos que vendem" resumo="Título, história, dores e benefícios" data-testid="vendas-textos">
        <Campo rotulo="Título principal" dica="A promessa. Fale do resultado que a pessoa quer, não do que você faz.">
          <textarea className={`${inputCls} min-h-[84px]`} value={v.headline} placeholder={padrao.headline} maxLength={110} onChange={(e) => set("headline", e.target.value)} aria-label="Título principal" />
        </Campo>
        <Campo rotulo="Subtítulo"><textarea className={`${inputCls} min-h-[84px]`} value={v.subheadline} placeholder={padrao.subheadline} maxLength={200} onChange={(e) => set("subheadline", e.target.value)} aria-label="Subtítulo" /></Campo>
        <Campo rotulo="Sua história" dica="Conte por que você faz isso e o que muda na vida de quem treina com você. Histórias reais convertem mais que listas de qualidades."><textarea className={`${inputCls} min-h-[150px]`} value={v.historia} placeholder={padrao.historia} maxLength={1100} onChange={(e) => set("historia", e.target.value)} aria-label="Sua história" /></Campo>
        <ListaEmLinhas rotulo="Dores do seu aluno (uma por linha)" dica="O que ele sente antes de te contratar. Ele precisa se reconhecer." valor={v.dores} aoMudar={(x) => set("dores", x.map((d) => d.slice(0, 100)).slice(0, 5))} paraTexto={(d) => d} deTexto={(l) => l.trim()} placeholder={padrao.dores.join("\n")} linhas={4} />
        <ListaEmLinhas rotulo="O que ele recebe (Título | explicação)" valor={v.beneficios} aoMudar={(x) => set("beneficios", x.slice(0, 6))} paraTexto={(b) => `${b.titulo} | ${b.texto}`} deTexto={(l) => { const [t, ...r] = partes(l); return t ? { titulo: t, texto: r.join(" | ") } : null; }} placeholder={padrao.beneficios.slice(0, 3).map((b) => `${b.titulo} | ${b.texto}`).join("\n")} linhas={4} />
      </Recolhe>

      <Recolhe titulo="Prova e confiança" resumo="Números, depoimentos, garantia e perguntas frequentes" data-testid="vendas-prova">
        <div className="text-legenda text-texto-2 mb-3.5 leading-relaxed">Só aparece o que você preencher: nada é inventado. Use números e depoimentos reais, com autorização de quem falou.</div>
        <ListaEmLinhas rotulo="Números (valor | descrição)" dica="Ex.: 120 | alunos atendidos" valor={v.resultados} aoMudar={(x) => set("resultados", x.slice(0, 4))} paraTexto={(r) => `${r.numero} | ${r.rotulo}`} deTexto={(l) => { const [n, ...r] = partes(l); return n && r.length ? { numero: n.slice(0, 10), rotulo: r.join(" | ").slice(0, 40) } : null; }} placeholder={"120 | alunos atendidos\n8 anos | de experiência"} linhas={3} />
        <ListaEmLinhas rotulo="Depoimentos (Nome | resultado | texto)" dica="Ex.: Carla | -9 kg em 4 meses | Nunca consegui manter treino até começar aqui." valor={v.depoimentos} aoMudar={(x) => set("depoimentos", x.slice(0, 4))} paraTexto={(d) => `${d.nome} | ${d.resultado} | ${d.texto}`} deTexto={(l) => { const [n, r, ...t] = partes(l); return n && r !== undefined && t.length ? { nome: n.slice(0, 40), resultado: r.slice(0, 40), texto: t.join(" | ").slice(0, 260) } : null; }} placeholder="" linhas={4} />
        {v.depoimentos.length > 0 && (
          <div className="flex items-start justify-between gap-4 mb-3.5 rounded-cartao bg-superficie-2 px-3.5 py-3" data-testid="autorizacao-depoimentos">
            <div className="min-w-0">
              <div className="font-bold text-corpo">Tenho a autorização de cada pessoa</div>
              <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">
                {v.autorizacaoDepoimentos?.ok
                  ? `Autorização registrada em ${new Date(v.autorizacaoDepoimentos.em).toLocaleDateString("pt-BR")}. Os depoimentos aparecem na página.`
                  : "Sem isso os depoimentos ficam guardados, mas não aparecem na página. Guarde a autorização (mensagem ou termo) de quem falou."}
              </div>
            </div>
            <Interruptor ligado={!!v.autorizacaoDepoimentos?.ok} onChange={() => set("autorizacaoDepoimentos", v.autorizacaoDepoimentos?.ok ? null : { ok: true, em: new Date().toISOString() })} rotulo="Tenho a autorização de cada pessoa para publicar os depoimentos" />
          </div>
        )}
        <Campo rotulo="Garantia (opcional)" dica="Só escreva se você realmente oferece. Ex.: Se em 7 dias não gostar, devolvo o valor."><input className={inputCls} value={v.garantia} maxLength={220} onChange={(e) => set("garantia", e.target.value)} aria-label="Garantia" /></Campo>
        <Campo rotulo="Urgência / vagas (opcional)" dica="Use só se for verdade. Ex.: Apenas 5 vagas abertas neste mês."><input className={inputCls} value={v.urgencia} maxLength={100} onChange={(e) => set("urgencia", e.target.value)} aria-label="Urgência" /></Campo>
        <Campo rotulo="Bônus (opcional)"><input className={inputCls} value={v.bonus} maxLength={120} onChange={(e) => set("bonus", e.target.value)} placeholder="Ex.: Guia de alimentação grátis para quem entrar esta semana" aria-label="Bônus" /></Campo>
        <Campo rotulo="Texto do botão"><input className={inputCls} value={v.ctaTexto} maxLength={30} onChange={(e) => set("ctaTexto", e.target.value)} placeholder={padrao.cta} aria-label="Texto do botão" /></Campo>
        <ListaEmLinhas rotulo="Perguntas frequentes (Pergunta | resposta)" dica="Deixe vazio para usar as perguntas de partida." valor={v.faq} aoMudar={(x) => set("faq", x.slice(0, 6))} paraTexto={(f) => `${f.p} | ${f.r}`} deTexto={(l) => { const [q, ...r] = partes(l); return q && r.length ? { p: q.slice(0, 100), r: r.join(" | ").slice(0, 300) } : null; }} placeholder="" linhas={3} />
      </Recolhe>

      <Recolhe titulo="Depois do pré-cadastro" resumo={v.mostrarPix ? "Mostra a chave Pix ao visitante" : "Só espera o seu contato"} data-testid="vendas-depois">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="font-bold text-corpo">Mostrar minha chave Pix ao visitante</div>
            <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">Ao terminar o pré-cadastro, o visitante já vê como pagar. Usa a chave configurada em Configurações. Desligado, ele só espera o seu contato.</div>
          </div>
          <Interruptor ligado={v.mostrarPix} onChange={() => set("mostrarPix", !v.mostrarPix)} rotulo="Mostrar chave Pix" />
        </div>
      </Recolhe>
    </>
  );
}

// Campos extras de cada plano (preço riscado, período, o que inclui, destaque).
export function CamposPlanoVendas({ s, i, mudarServico, haDestaque }) {
  const [cru, setCru] = useState(() => (s.itens || []).join("\n"));
  return (
    <div className="mt-1">
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Preço antes (riscado)"><input className={inputCls} value={s.precoDe ?? ""} onChange={(e) => mudarServico(i, "precoDe", e.target.value)} inputMode="decimal" placeholder="Opcional" aria-label={`Preço antes do plano ${i + 1}`} /></Campo>
        <Campo rotulo="Período"><input className={inputCls} value={s.periodo || ""} onChange={(e) => mudarServico(i, "periodo", e.target.value)} placeholder="por mês" maxLength={20} aria-label={`Período do plano ${i + 1}`} /></Campo>
      </div>
      <Campo rotulo="O que inclui (um por linha)">
        <textarea className={`${inputCls} min-h-[96px]`} value={cru} onChange={(e) => { setCru(e.target.value); mudarServico(i, "itens", e.target.value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 6)); }} placeholder={"Treino individual\nAjustes semanais\nSuporte no WhatsApp"} aria-label={`O que o plano ${i + 1} inclui`} />
      </Campo>
      <div className="flex items-center justify-between gap-3 pb-1">
        <div className="text-apoio font-bold">Destacar como "Mais escolhido"</div>
        <Interruptor ligado={s.destaque === true} onChange={() => mudarServico(i, "destaque", !s.destaque)} rotulo={`Destacar o plano ${i + 1}`} desabilitado={!s.destaque && haDestaque} />
      </div>
    </div>
  );
}
