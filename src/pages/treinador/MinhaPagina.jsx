import React, { useEffect, useMemo, useState } from "react";
import { NoCampo, Titulo } from "../../components/Campo";
import { Link, useNavigate } from "react-router-dom";
import { useMinhaPagina, useInteressados } from "../../hooks/usePaginaPublica";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { Card, PrimaryButton, SectionLabel, Spinner, inputCls, Recolhe } from "../../components/ui";
import Interruptor from "../../components/Interruptor";
import ListaInteressados from "../../components/ListaInteressados";
import EditorVendas, { CamposPlanoVendas } from "../../components/vendas/EditorVendas";
import { PAGINA_VAZIA, SERVICOS_MAX, slugDe, urlDaPagina } from "../../lib/paginaPublica";
import { whatsappUrl } from "../../lib/format";
import { IconChevronLeft, IconCopy, IconCheck, IconPlus, IconTrash, IconSend } from "../../icons";

function Campo({ rotulo, dica, children }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5">{rotulo}</span>
      {children}
      {dica && <span className="block text-[0.75rem] text-muted mt-1.5 leading-relaxed">{dica}</span>}
    </label>
  );
}

function Linha({ nome, texto, ligado, onChange, desabilitado }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-t border-line first:border-t-0">
      <div className="min-w-0">
        <div className="font-bold text-[0.875rem]">{nome}</div>
        <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">{texto}</div>
      </div>
      <Interruptor ligado={ligado} onChange={onChange} rotulo={nome} desabilitado={desabilitado} />
    </div>
  );
}

// O personal monta a página pública (/t/nome): o que aparece, se mostra preço e como o visitante fala com ele.
// Nasce desligada; ele liga quando quiser.
export default function MinhaPagina() {
  const navigate = useNavigate();
  const toast = useToast();
  const { profile } = useAuth();
  const treinador = profile && profile.treinador;
  const { data, carregando, erro, salvar } = useMinhaPagina();
  const lista = useInteressados();
  const [p, setP] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (data && !p) {
      const base = { ...PAGINA_VAZIA, ...(data.pagina || {}) };
      if (!base.slug) base.slug = slugDe((treinador && (treinador.marca || treinador.nome)) || "");
      setP(base);
    }
  }, [data, p, treinador]);

  const mudar = (campo, valor) => {
    setP((x) => ({ ...x, [campo]: valor }));
    setSujo(true);
  };
  const mudarServico = (i, campo, valor) => mudar("servicos", p.servicos.map((s, j) => (j === i ? { ...s, [campo]: valor } : s)));
  const url = useMemo(() => (p && p.slug ? urlDaPagina(slugDe(p.slug)) : ""), [p]);
  const publicada = !!(data && data.pagina && data.pagina.ativa);

  const gravar = async () => {
    setSalvando(true);
    try {
      const r = await salvar({ ...p, slug: slugDe(p.slug), servicos: p.servicos.map((s) => ({ ...s, preco: s.preco === "" || s.preco == null ? null : s.preco, precoDe: s.precoDe === "" || s.precoDe == null ? null : s.precoDe })) });
      setP({ ...PAGINA_VAZIA, ...r.pagina });
      setSujo(false);
      toast(r.pagina.ativa ? "Página publicada." : "Rascunho salvo. A página continua desligada.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast("Não foi possível copiar. Selecione o endereço e copie.");
    }
  };

  const novos = lista.data ? lista.data.interessados.filter((i) => i.status === "novo").length : 0;

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <NoCampo><button onClick={() => navigate(-1)} className="flex items-center gap-1 min-h-[44px] text-[0.75rem] font-bold text-onGreen opacity-80">
        <IconChevronLeft size={16} /> Voltar
      </button></NoCampo>
      <Titulo>Sua página pública</Titulo>
      <div className="text-[0.8125rem] text-muted mt-0.5 leading-relaxed">Um endereço para colocar no Instagram: quem chega vê o que você oferece e pede para treinar.</div>

      {carregando || (!p && !erro) ? (
        <div className="flex justify-center py-12" aria-busy="true" aria-label="Carregando"><Spinner size={24} color="rgb(var(--c-marca))" /></div>
      ) : erro ? (
        <div className="mt-6 text-[0.875rem] text-coral font-bold" role="alert">{erro}</div>
      ) : (
        <>
          <Card className="mt-5">
            <Linha nome="Página no ar" texto={p.ativa ? "Qualquer pessoa com o endereço consegue abrir." : "Desligada: ninguém consegue abrir. Ligue quando estiver pronta."} ligado={p.ativa} onChange={() => mudar("ativa", !p.ativa)} />
            <Campo rotulo="Endereço" dica="Só letras, números e hífen. Escolha algo fácil de digitar.">
              <div className="flex items-center gap-2">
                <span className="text-[0.8125rem] text-muted whitespace-nowrap">/t/</span>
                <input className={inputCls} value={p.slug} onChange={(e) => mudar("slug", slugDe(e.target.value))} aria-label="Endereço da página" maxLength={40} />
              </div>
            </Campo>
            {url && (
              <div className="rounded-xl bg-surface2 p-3 text-[0.75rem] break-all select-all" data-testid="url-pagina">{url}</div>
            )}
            {url && publicada && !sujo && (
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={copiar} className="min-h-[44px] px-4 rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque flex items-center gap-2">
                  {copiado ? <IconCheck size={16} /> : <IconCopy size={16} />} {copiado ? "Copiado" : "Copiar endereço"}
                </button>
                <a href={url} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-4 rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque flex items-center">Abrir a página</a>
                <a href={whatsappUrl("", `Conheça meu trabalho e peça seu treino: ${url}`)} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-4 rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque flex items-center gap-2"><IconSend size={14} /> Compartilhar</a>
              </div>
            )}
          </Card>

          <Recolhe titulo="O que aparece" resumo="Título, apresentação, CREF e WhatsApp" className="!mt-5" data-testid="pagina-aparece">
            <Campo rotulo="Título"><input className={inputCls} value={p.titulo} onChange={(e) => mudar("titulo", e.target.value)} placeholder="Ex.: Treino com a Ana" maxLength={70} /></Campo>
            <Campo rotulo="Apresentação"><textarea className={`${inputCls} min-h-[110px]`} value={p.apresentacao} onChange={(e) => mudar("apresentacao", e.target.value)} placeholder="Quem você atende, como trabalha, resultados." maxLength={600} /></Campo>
            <div className="grid grid-cols-2 gap-3">
              <Campo rotulo="CREF"><input className={inputCls} value={p.cref} onChange={(e) => mudar("cref", e.target.value)} maxLength={40} /></Campo>
              <Campo rotulo="WhatsApp"><input className={inputCls} value={p.whatsapp} onChange={(e) => mudar("whatsapp", e.target.value)} inputMode="tel" placeholder="(00) 00000-0000" /></Campo>
            </div>
          </Recolhe>

          <Recolhe titulo="Serviços" resumo={p.servicos.length ? `${p.servicos.length} serviço${p.servicos.length === 1 ? "" : "s"} · ${p.servicos.map((s) => s.nome).filter(Boolean).join(", ") || "sem nome"}` : "Nenhum serviço ainda"} data-testid="pagina-servicos">
          <div className="space-y-2.5">
            {p.servicos.map((s, i) => (
              <Card key={s.id || i} className="!p-3.5" data-testid="servico-editor">
                <Campo rotulo="Nome"><input className={inputCls} value={s.nome} onChange={(e) => mudarServico(i, "nome", e.target.value)} maxLength={50} aria-label={`Nome do serviço ${i + 1}`} /></Campo>
                <Campo rotulo="Descrição (opcional)"><input className={inputCls} value={s.descricao || ""} onChange={(e) => mudarServico(i, "descricao", e.target.value)} maxLength={160} aria-label={`Descrição do serviço ${i + 1}`} /></Campo>
                <div className="flex items-end gap-3">
                  <div className="flex-1"><Campo rotulo="Preço (R$)"><input className={inputCls} value={s.preco ?? ""} onChange={(e) => mudarServico(i, "preco", e.target.value)} inputMode="decimal" placeholder="Opcional" aria-label={`Preço do serviço ${i + 1}`} /></Campo></div>
                  <button onClick={() => mudar("servicos", p.servicos.filter((_, j) => j !== i))} aria-label={`Remover serviço ${s.nome || i + 1}`} className="mb-3.5 min-h-[48px] min-w-[48px] rounded-[14px] bg-surface2 flex items-center justify-center toque"><IconTrash size={16} /></button>
                </div>
                {p.vendas && p.vendas.ativo && <CamposPlanoVendas s={s} i={i} mudarServico={mudarServico} haDestaque={p.servicos.some((x, j) => j !== i && x.destaque)} />}
              </Card>
            ))}
            {p.servicos.length < SERVICOS_MAX && (
              <button onClick={() => mudar("servicos", [...p.servicos, { id: `s${Date.now().toString(36)}`, nome: "", descricao: "", preco: "" }])} className="w-full min-h-[48px] rounded-[14px] border-2 border-dashed border-line text-[0.875rem] font-bold text-muted flex items-center justify-center gap-2 toque">
                <IconPlus size={16} /> Adicionar serviço
              </button>
            )}
          </div>
          </Recolhe>

          <EditorVendas p={p} mudar={mudar} />

          <Recolhe titulo="Você decide" resumo="Preços, botão do WhatsApp e formulário" data-testid="pagina-decide">
            <Linha nome="Mostrar os preços" texto="Desligado, o visitante vê só o nome do serviço e combina o valor com você." ligado={p.mostrarPrecos} onChange={() => mudar("mostrarPrecos", !p.mostrarPrecos)} />
            <Linha nome="Botão do WhatsApp" texto={p.whatsapp ? "Quem visita chama você direto." : "Informe o WhatsApp acima para usar."} ligado={p.botaoWhatsapp && !!p.whatsapp} desabilitado={!p.whatsapp} onChange={() => mudar("botaoWhatsapp", !p.botaoWhatsapp)} />
            <Linha nome={'Formulário "Quero treinar"'} texto="O visitante deixa nome e WhatsApp e você recebe um aviso na Atenção." ligado={p.formulario} onChange={() => mudar("formulario", !p.formulario)} />
          <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Os contatos ficam guardados por 90 dias e só você os vê. O visitante precisa aceitar que você fale com ele.</div>
          </Recolhe>

          <PrimaryButton onClick={gravar} disabled={salvando || !sujo}>{salvando ? "Salvando…" : sujo ? "Salvar página" : "Tudo salvo"}</PrimaryButton>

          <Recolhe titulo="Quem pediu para treinar" resumo={lista.data?.interessados?.length ? `${lista.data.interessados.length} pedido${lista.data.interessados.length === 1 ? "" : "s"}` : "Ninguém ainda"} contagem={novos} defaultAberto={novos > 0} data-testid="pagina-pedidos">
          {lista.data && lista.data.interessados.length ? (
            <ListaInteressados interessados={lista.data.interessados} marcar={lista.marcar} />
          ) : (
            <div className="text-[0.8125rem] text-muted">Ninguém ainda. Quando alguém preencher o formulário da sua página, aparece aqui e na Atenção.</div>
          )}
          </Recolhe>
          <div className="mt-6 text-[0.75rem] text-muted"><Link to="/privacidade" className="underline">Política de privacidade</Link></div>
        </>
      )}
    </div>
  );
}
