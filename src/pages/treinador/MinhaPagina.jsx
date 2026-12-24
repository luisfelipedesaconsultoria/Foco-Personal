import React, { useEffect, useMemo, useState } from "react";
import { NoCampo, Titulo } from "../../components/Campo";
import { Link, useNavigate } from "react-router-dom";
import { useMinhaPagina, useInteressados } from "../../hooks/usePaginaPublica";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { Card, Chip, PrimaryButton, SectionLabel, Spinner, inputCls, Recolhe, TextoDestacado, BotaoPequeno } from "../../components/ui";
import Interruptor from "../../components/Interruptor";
import { pedeAcao } from "../../lib/paginaPublica";
import EditorVendas, { CamposPlanoVendas } from "../../components/vendas/EditorVendas";
import { PAGINA_VAZIA, SERVICOS_MAX, slugDe, urlDaPagina } from "../../lib/paginaPublica";
import { formatBRL, whatsappUrl } from "../../lib/format";
import { IconCopy, IconCheck, IconPlus, IconTrash, IconSend } from "../../icons";
import BotaoVoltar from "../../components/BotaoVoltar";

function Campo({ rotulo, dica, children }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">{rotulo}</span>
      {children}
      {dica && <span className="block text-legenda text-texto-2 mt-1.5 leading-relaxed">{dica}</span>}
    </label>
  );
}

function Linha({ nome, texto, ligado, onChange, desabilitado }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-t border-linha first:border-t-0">
      <div className="min-w-0">
        <div className="font-bold text-corpo">{nome}</div>
        <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">{texto}</div>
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
  // O preço mora em Financeiro > Planos: a página só escolhe quais planos mostrar.
  const planosRecorrentes = ((treinador && treinador.planosPagamento) || []).filter((pl) => !pl.tipo);
  const planosLivres = p ? planosRecorrentes.filter((pl) => !p.servicos.some((x) => x.planoId === pl.id)) : [];
  const ligarPlano = (i, pl) => mudar("servicos", p.servicos.map((x, j) => (j === i ? { ...x, planoId: pl.id, nome: pl.nome, preco: pl.valor / 100 } : x)));
  const adicionarDoPlano = (pl) => mudar("servicos", [...p.servicos, { id: `s${Date.now().toString(36)}`, planoId: pl.id, nome: pl.nome, descricao: "", preco: pl.valor / 100 }]);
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

  const novos = lista.data ? lista.data.interessados.filter(pedeAcao).length : 0;

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <NoCampo><BotaoVoltar onClick={() => navigate(-1)} sobreCampo>Voltar</BotaoVoltar></NoCampo>
      <Titulo>Sua página pública</Titulo>
      <div className="text-apoio text-texto-2 mt-0.5 leading-relaxed">Um endereço para colocar no Instagram: quem chega vê o que você oferece e pede para treinar.</div>

      {carregando || (!p && !erro) ? (
        <div className="flex justify-center py-12" aria-busy="true" aria-label="Carregando"><Spinner size={24} color="rgb(var(--cor-marca))" /></div>
      ) : erro ? (
        <div className="mt-6 text-corpo text-erro font-bold" role="alert">{erro}</div>
      ) : (
        <>
          <Card className="mt-5">
            <Linha nome="Página no ar" texto={p.ativa ? "Qualquer pessoa com o endereço consegue abrir." : "Desligada: ninguém consegue abrir. Ligue quando estiver pronta."} ligado={p.ativa} onChange={() => mudar("ativa", !p.ativa)} />
            <Campo rotulo="Endereço" dica="Só letras, números e hífen. Escolha algo fácil de digitar.">
              <div className="flex items-center gap-2">
                <span className="text-apoio text-texto-2 whitespace-nowrap">/t/</span>
                <input className={inputCls} value={p.slug} onChange={(e) => mudar("slug", slugDe(e.target.value))} aria-label="Endereço da página" maxLength={40} />
              </div>
            </Campo>
            {url && (
              <div className="rounded-controle bg-superficie-2 p-3 text-legenda break-all select-all" data-testid="url-pagina">{url}</div>
            )}
            {url && publicada && !sujo && (
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={copiar} className="min-h-[44px] px-4 rounded-cartao bg-superficie-2 font-bold text-apoio toque flex items-center gap-2">
                  {copiado ? <IconCheck size={16} /> : <IconCopy size={16} />} {copiado ? "Copiado" : "Copiar endereço"}
                </button>
                <a href={url} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-4 rounded-cartao bg-superficie-2 font-bold text-apoio toque flex items-center">Abrir a página</a>
                <a href={whatsappUrl("", `Conheça meu trabalho e peça seu treino: ${url}`)} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-4 rounded-cartao bg-superficie-2 font-bold text-apoio toque flex items-center gap-2"><IconSend size={14} /> Compartilhar</a>
              </div>
            )}
          </Card>

          <Recolhe titulo="O que aparece" resumo="Título e apresentação" className="!mt-5" data-testid="pagina-aparece">
            <Campo rotulo="Título"><input className={inputCls} value={p.titulo} onChange={(e) => mudar("titulo", e.target.value)} placeholder="Ex.: Treino com a Ana" maxLength={70} /></Campo>
            <Campo rotulo="Apresentação"><textarea className={`${inputCls} min-h-[110px]`} value={p.apresentacao} onChange={(e) => mudar("apresentacao", e.target.value)} placeholder="Quem você atende, como trabalha, resultados." maxLength={600} /></Campo>
            <div className="rounded-controle bg-superficie-2 px-3 py-2.5 text-apoio" data-testid="contato-do-perfil">
              <div>WhatsApp: <b>{p.whatsapp || "não informado"}</b> · CREF: <b>{p.cref || "não informado"}</b></div>
              <div className="text-legenda text-texto-2 mt-0.5">Vêm de Perfil e marca. <Link to="/treinador/perfil" className="underline inline-flex items-center min-h-[44px]">Mudar lá</Link></div>
            </div>
          </Recolhe>

          <Recolhe titulo="Serviços" resumo={p.servicos.length ? `${p.servicos.length} serviço${p.servicos.length === 1 ? "" : "s"} · ${p.servicos.map((s) => s.nome).filter(Boolean).join(", ") || "sem nome"}` : "Nenhum serviço ainda"} data-testid="pagina-servicos">
          <div className="space-y-2.5">
            {p.servicos.map((s, i) => (
              <Card key={s.id || i} className="!p-3.5" data-testid="servico-editor">
                {!s.planoId && <Campo rotulo="Nome"><input className={inputCls} value={s.nome} onChange={(e) => mudarServico(i, "nome", e.target.value)} maxLength={50} aria-label={`Nome do serviço ${i + 1}`} /></Campo>}
                <Campo rotulo="Descrição (opcional)"><input className={inputCls} value={s.descricao || ""} onChange={(e) => mudarServico(i, "descricao", e.target.value)} maxLength={160} aria-label={`Descrição do serviço ${i + 1}`} /></Campo>
                <div className="flex items-start gap-3 mb-1">
                  <div className="flex-1 min-w-0">
                    {s.planoId ? (
                      <div className="rounded-controle bg-superficie-2 px-3 py-2.5" data-testid="servico-do-plano">
                        <div className="text-apoio"><b>{s.nome}</b>{s.preco != null ? ` · ${formatBRL(Math.round(s.preco * 100))}` : ""}</div>
                        <div className="text-legenda text-texto-2 mt-0.5 leading-snug">Nome e preço vêm do plano, em Financeiro. Para mudar, edite lá.</div>
                      </div>
                    ) : (
                      <div data-testid="servico-sem-plano">
                        {s.preco != null && s.preco !== "" && <div className="text-legenda text-texto-2 mb-1.5">Preço escrito à mão: {formatBRL(Math.round(Number(String(s.preco).replace(",", ".")) * 100))}. Ligue a um plano para o preço vir do Financeiro.</div>}
                        <div className="text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">Ligar a um plano</div>
                        <div className="flex flex-wrap gap-2">
                          {planosLivres.length ? planosLivres.map((pl) => <Chip key={pl.id} onClick={() => ligarPlano(i, pl)} data-testid={`ligar-${pl.id}`}>{pl.nome} · {formatBRL(pl.valor)}</Chip>) : <span className="text-legenda text-texto-2">Cadastre planos em Financeiro para mostrar o preço.</span>}
                        </div>
                      </div>
                    )}
                  </div>
                  <button onClick={() => mudar("servicos", p.servicos.filter((_, j) => j !== i))} aria-label={`Remover serviço ${s.nome || i + 1}`} className="min-h-[48px] min-w-[48px] rounded-cartao bg-superficie-2 flex items-center justify-center toque"><IconTrash size={16} /></button>
                </div>
                {p.vendas && p.vendas.ativo && <CamposPlanoVendas s={s} i={i} mudarServico={mudarServico} haDestaque={p.servicos.some((x, j) => j !== i && x.destaque)} />}
              </Card>
            ))}
            {p.servicos.length < SERVICOS_MAX && (
              <div data-testid="adicionar-servico">
                <div className="text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5">Adicionar serviço a partir de um plano</div>
                <div className="flex flex-wrap gap-2">
                  {planosLivres.map((pl) => <Chip key={pl.id} onClick={() => adicionarDoPlano(pl)} data-testid={`adicionar-${pl.id}`}><IconPlus size={14} /> {pl.nome} · {formatBRL(pl.valor)}</Chip>)}
                  <Chip onClick={() => mudar("servicos", [...p.servicos, { id: `s${Date.now().toString(36)}`, nome: "", descricao: "", preco: "" }])} data-testid="adicionar-sem-plano"><IconPlus size={14} /> Sem preço</Chip>
                </div>
                {!planosRecorrentes.length && <div className="text-legenda text-texto-2 mt-2 leading-relaxed">Os preços ficam em um lugar só: Financeiro, aba Planos. Cadastre lá e volte para ligar aqui.</div>}
              </div>
            )}
          </div>
          </Recolhe>

          <EditorVendas p={p} mudar={mudar} />

          <Recolhe titulo="Você decide" resumo="Preços, botão do WhatsApp e formulário" data-testid="pagina-decide">
            <Linha nome="Mostrar os preços" texto="Desligado, o visitante vê só o nome do serviço e combina o valor com você." ligado={p.mostrarPrecos} onChange={() => mudar("mostrarPrecos", !p.mostrarPrecos)} />
            <Linha nome="Botão do WhatsApp" texto={p.whatsapp ? "Quem visita chama você direto." : "Informe o WhatsApp em Perfil e marca para usar."} ligado={p.botaoWhatsapp && !!p.whatsapp} desabilitado={!p.whatsapp} onChange={() => mudar("botaoWhatsapp", !p.botaoWhatsapp)} />
            <Linha nome={'Formulário "Quero treinar"'} texto="O visitante deixa nome e WhatsApp e você recebe um aviso na Atenção." ligado={p.formulario} onChange={() => mudar("formulario", !p.formulario)} />
          <TextoDestacado compacto className="mt-2" texto={"Os contatos ficam guardados por 90 dias e só você os vê. O visitante precisa aceitar que você fale com ele."} />
          </Recolhe>

          <PrimaryButton onClick={gravar} disabled={salvando || !sujo}>{salvando ? "Salvando…" : sujo ? "Salvar página" : "Tudo salvo"}</PrimaryButton>

          <Card className="mt-3" data-testid="pagina-pedidos">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-corpo">Quem pediu para treinar</div>
                <div className="text-apoio text-texto-2 mt-0.5">{lista.data?.interessados?.length ? `${lista.data.interessados.length} pedido${lista.data.interessados.length === 1 ? "" : "s"}${novos ? ` · ${novos} esperando resposta` : ""}` : "Ninguém ainda"}</div>
              </div>
              <BotaoPequeno onClick={() => navigate("/treinador/atencao")} data-testid="ver-pedidos-atencao" className="flex-shrink-0">Ver na Atenção</BotaoPequeno>
            </div>
            <div className="text-legenda text-texto-2 mt-2 leading-relaxed">Os pedidos da sua página são tratados na Atenção, junto com o resto do que precisa de você.</div>
          </Card>
          <div className="mt-6 text-legenda text-texto-2"><Link to="/privacidade" className="underline inline-flex items-center min-h-[44px]">Política de privacidade</Link></div>
        </>
      )}
    </div>
  );
}
