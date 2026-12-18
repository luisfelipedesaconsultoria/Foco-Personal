import React, { useEffect, useState } from "react";
import { Titulo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useConvites } from "../../hooks/useConvites";
import { useToast } from "../../components/Toast";
import { Badge, Card, Chip, ErrorState, SectionLabel, Spinner, inputCls, rotuloCls } from "../../components/ui";
import Interruptor from "../../components/Interruptor";
import { whatsappUrl } from "../../lib/format";
import { suave } from "../../lib/tema";
import BotaoVoltar from "../../components/BotaoVoltar";

const VALIDADES = [3, 7, 15, 30];
const ESTADO = {
  aberto: { rotulo: "Aberto", cor: "#2FA37A" },
  usado: { rotulo: "Já usado", cor: "#7F77DD" },
  vencido: { rotulo: "Vencido", cor: "rgb(var(--c-muted))" },
  revogado: { rotulo: "Cancelado", cor: "rgb(var(--c-muted))" },
};

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = texto;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(t);
    return ok;
  }
}

function QrDoLink({ link }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let ativo = true;
    // A biblioteca de QR só é baixada quando esta tela abre.
    import("qrcode")
      .then((m) => (m.default || m).toDataURL(link, { margin: 1, width: 360 }))
      .then((u) => ativo && setUrl(u))
      .catch(() => ativo && setUrl(""));
    return () => {
      ativo = false;
    };
  }, [link]);
  if (!url) return null;
  return <img src={url} alt="QR code do seu link de cadastro" width={168} height={168} className="rounded-xl bg-white p-2 mx-auto mt-4" data-testid="qr-codigo" />;
}

const textoConvite = (nome, link, marca) => `${nome ? `Oi, ${nome.split(" ")[0]}! ` : "Oi! "}Para entrar no meu app de treino${marca ? ` (${marca})` : ""}, crie sua conta por este link: ${link}`;

// Convidar alunos: o código do personal (para qualquer aluno) e convites individuais (um por pessoa, uso único).
export default function ConvidarAlunos() {
  const navigate = useNavigate();
  const toast = useToast();
  const { treinador } = useOutletContext() || {};
  const c = useConvites();
  const [trocando, setTrocando] = useState(false);
  const [confirmarTroca, setConfirmarTroca] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [form, setForm] = useState({ nome: "", telefone: "", dias: 7 });
  const [criado, setCriado] = useState(null);
  const marca = treinador?.marca || treinador?.nome || "";

  const guardar = async (fn, ok) => {
    setOcupado(true);
    try {
      await fn();
      if (ok) toast(ok, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setOcupado(false);
    }
  };

  const criar = async (e) => {
    e.preventDefault();
    if (form.nome.trim() && form.nome.trim().length < 2) return toast("Digite o nome completo ou deixe em branco.");
    setOcupado(true);
    try {
      const novo = await c.criar({ nome: form.nome.trim() || undefined, telefone: form.telefone.trim() || undefined, dias: form.dias });
      setCriado(novo);
      setForm({ nome: "", telefone: "", dias: form.dias });
    } catch (err) {
      toast(err.message || "Não foi possível criar o convite.");
    } finally {
      setOcupado(false);
    }
  };

  if (c.erro && !c.data) {
    return (
      <div className="px-[18px] pt-6">
        <ErrorState message={c.erro} onRetry={c.recarregar} />
      </div>
    );
  }
  if (!c.data) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size={24} color="rgb(var(--c-marca))" />
      </div>
    );
  }
  const { geral, aprovacao, diagnostico, convites } = c.data;

  return (
    <div className="px-[18px] pt-5 pb-8 page-enter" data-testid="convidar-alunos">
      <BotaoVoltar onClick={() => navigate("/treinador/mais")}>Mais</BotaoVoltar>
      <Titulo>Convidar alunos</Titulo>
      <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">O aluno cria a própria conta na tela de entrada do app, com o seu código. Você decide quem entra.</div>

      <SectionLabel>Seu código</SectionLabel>
      <Card className={geral.ativo ? "" : "opacity-70"}>
        <div className="text-center">
          <div className="font-num text-[2.25rem] tracking-[0.2em] text-greenText leading-none" data-testid="codigo-geral" aria-label={`Seu código: ${geral.codigo.split("").join(" ")}`}>
            {geral.codigo}
          </div>
          <div className="text-[0.75rem] text-muted mt-2">{geral.ativo ? "Serve para qualquer aluno novo" : "Pausado: ninguém consegue usar agora"}</div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4 justify-center">
          <button onClick={async () => toast((await copiar(geral.codigo)) ? "Código copiado." : "Não foi possível copiar.", "ok")} className="min-h-[44px] px-4 rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque">
            Copiar código
          </button>
          <button onClick={async () => toast((await copiar(geral.link)) ? "Link copiado." : "Não foi possível copiar.", "ok")} className="min-h-[44px] px-4 rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque">
            Copiar link
          </button>
          <a href={whatsappUrl("", textoConvite("", geral.link, marca))} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-4 rounded-[14px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque flex items-center">
            Enviar no WhatsApp
          </a>
        </div>
        {geral.ativo && <QrDoLink link={geral.link} />}
        <div className="mt-4 pt-3 border-t border-line">
          {confirmarTroca ? (
            <div className="rounded-xl bg-surface2 px-3 py-3">
              <div className="text-[0.8125rem] leading-relaxed">Trocar o código? O atual para de funcionar na hora, e quem ainda não se cadastrou vai precisar do novo.</div>
              <div className="flex gap-2 mt-2.5">
                <button
                  disabled={trocando}
                  onClick={async () => {
                    setTrocando(true);
                    try {
                      await c.trocarCodigo();
                      toast("Código trocado.", "ok");
                      setConfirmarTroca(false);
                    } catch (err) {
                      toast(err.message || "Não foi possível trocar.");
                    } finally {
                      setTrocando(false);
                    }
                  }}
                  className="min-h-[44px] px-4 rounded-[14px] bg-coral text-bg font-extrabold text-[0.8125rem] toque disabled:opacity-60"
                >
                  Sim, trocar
                </button>
                <button onClick={() => setConfirmarTroca(false)} className="min-h-[44px] px-4 rounded-[14px] bg-surface font-bold text-[0.8125rem] toque">
                  Voltar
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => setConfirmarTroca(true)} className="min-h-[44px] text-[0.8125rem] font-bold text-muted underline">
              Gerar outro código
            </button>
          )}
        </div>
      </Card>

      <SectionLabel>Você decide</SectionLabel>
      <Card className="!py-1 !px-3.5 divide-y divide-line">
        <div className="py-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="font-bold text-[0.875rem]">Aceitar cadastros com o código</div>
            <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">Desligue para pausar: o código para de funcionar, mas os convites individuais continuam valendo.</div>
          </div>
          <Interruptor ligado={geral.ativo} rotulo="Aceitar cadastros com o código" desabilitado={ocupado} onChange={() => guardar(() => c.mudarRegra({ codigoAtivo: !geral.ativo }), geral.ativo ? "Código pausado." : "Código ligado.")} />
        </div>
        <div className="py-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="font-bold text-[0.875rem]">Aprovar cada aluno antes de entrar</div>
            <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">
              {aprovacao ? "Quem se cadastra com o código espera você aprovar em Atenção. Só depois usa o app." : "Quem se cadastra com o código entra direto, sem esperar você."}
            </div>
          </div>
          <Interruptor ligado={aprovacao} rotulo="Aprovar cada aluno antes de entrar" desabilitado={ocupado} onChange={() => guardar(() => c.mudarRegra({ aprovacao: !aprovacao }), aprovacao ? "Alunos novos entram direto." : "Você aprova cada aluno novo.")} />
        </div>
        <div className="py-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="font-bold text-[0.875rem]">Pedir o perfil de treino ao aluno novo</div>
            <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">
              {diagnostico ? "Depois do termo de saúde, o aluno responde objetivo, rotina e dores. A periodização sai sugerida para você ajustar." : "O aluno entra direto no app. Você ainda pode pedir o perfil de treino quando quiser, aluno a aluno."}
            </div>
          </div>
          <Interruptor ligado={diagnostico} rotulo="Pedir o perfil de treino ao aluno novo" desabilitado={ocupado} onChange={() => guardar(() => c.mudarRegra({ diagnostico: !diagnostico }), diagnostico ? "O perfil de treino não é mais pedido no cadastro." : "Aluno novo responde o perfil de treino.")} />
        </div>
      </Card>
      <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">O convite individual abaixo já entra sem aprovação: foi você quem escolheu a pessoa.</div>

      <SectionLabel>Convite individual</SectionLabel>
      <Card>
        <form onSubmit={criar} noValidate data-testid="form-convite">
          <label htmlFor="cv-nome" className={rotuloCls}>Nome do aluno</label>
          <input id="cv-nome" className={inputCls} value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} maxLength={80} placeholder="Opcional" autoComplete="off" />
          <label htmlFor="cv-tel" className={`${rotuloCls} mt-3`}>WhatsApp</label>
          <input id="cv-tel" type="tel" className={inputCls} value={form.telefone} onChange={(e) => setForm((f) => ({ ...f, telefone: e.target.value }))} inputMode="tel" placeholder="Para abrir a conversa já com o link" autoComplete="off" />
          <div className={`${rotuloCls} mt-3`}>Vale por</div>
          <div className="flex gap-2 flex-wrap" role="group" aria-label="Validade do convite">
            {VALIDADES.map((d) => (
              <Chip key={d} type="button" ativo={form.dias === d} onClick={() => setForm((f) => ({ ...f, dias: d }))}>{d} dias</Chip>
            ))}
          </div>
          <button type="submit" disabled={ocupado} className="btn-3d w-full mt-4 min-h-[50px] bg-green text-onGreen font-extrabold text-[0.875rem] rounded-[14px] disabled:opacity-50">
            Criar convite
          </button>
        </form>

        {criado && (
          <div className="mt-4 rounded-xl bg-surface2 px-3.5 py-3.5" data-testid="convite-criado">
            <div className="text-[0.75rem] font-extrabold uppercase tracking-wide text-muted">Convite pronto{criado.nome ? ` para ${criado.nome}` : ""}</div>
            <div className="font-num text-[1.5rem] tracking-[0.18em] text-greenText mt-1">{criado.codigo}</div>
            <div className="flex flex-wrap gap-2 mt-3">
              <a href={whatsappUrl(criado.telefone || "", textoConvite(criado.nome || "", criado.link, marca))} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-4 rounded-[14px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque flex items-center">
                Enviar no WhatsApp
              </a>
              <button onClick={async () => toast((await copiar(criado.link)) ? "Link copiado." : "Não foi possível copiar.", "ok")} className="min-h-[44px] px-4 rounded-[14px] bg-surface font-bold text-[0.8125rem] toque">
                Copiar link
              </button>
            </div>
          </div>
        )}
      </Card>

      {convites.length > 0 && (
        <>
          <SectionLabel>Seus convites · {convites.length}</SectionLabel>
          <div className="space-y-2.5" role="list" aria-label="Convites individuais">
            {convites.map((cv) => {
              const e = ESTADO[cv.estado] || ESTADO.vencido;
              return (
                <Card key={cv.id} role="listitem" className="!p-3.5" data-testid="convite">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-[0.9375rem] break-words">{cv.nome || "Sem nome"}</div>
                      <div className="font-num text-[0.875rem] tracking-[0.14em] text-muted mt-0.5">{cv.codigo}</div>
                    </div>
                    <Badge color={e.cor} bg={suave(e.cor, 16)}>{e.rotulo}</Badge>
                  </div>
                  {cv.estado === "aberto" && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      <a href={whatsappUrl(cv.telefone || "", textoConvite(cv.nome || "", cv.link, marca))} target="_blank" rel="noopener noreferrer" className="min-h-[44px] px-4 rounded-[14px] bg-surface2 font-bold text-[0.8125rem] toque flex items-center">
                        Enviar de novo
                      </a>
                      <button disabled={ocupado} onClick={() => guardar(() => c.revogar(cv.id), "Convite cancelado.")} aria-label={`Cancelar convite ${cv.codigo}`} className="min-h-[44px] px-3 text-[0.8125rem] font-bold text-muted underline">
                        Cancelar
                      </button>
                    </div>
                  )}
                  {cv.estado === "usado" && cv.alunoId && (
                    <button onClick={() => navigate(`/treinador/alunos/${cv.alunoId}`)} className="mt-2 min-h-[44px] text-[0.8125rem] font-bold text-greenText underline">
                      Ver o aluno
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
