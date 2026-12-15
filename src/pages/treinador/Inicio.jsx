import React, { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useChecklist, useAgenda, usePresenca, useAlunos } from "../../hooks/useData";
import { hojeLocal, horaDe } from "../../lib/agendaUi";
import { Card } from "../../components/ui";
import ProximosEventos from "../../components/ProximosEventos";
import { PedidosRemarcacao } from "../../components/Reposicao";
import { situacao } from "./Comunidade";
import { IconChevronRight, IconCheck, IconCalendar, IconAlert } from "../../icons";

// Valor sem centavos para caber no cartão pequeno do celular (o valor exato fica em Financeiro).
const reaisInteiros = (centavos) => (Math.round((centavos || 0) / 100)).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function Numero({ valor, rotulo, destaque, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className="flex-1 min-w-0 rounded-[22px] border border-line bg-surface p-3.5 shadow-card text-left">
      <div className={`font-num text-[1.625rem] leading-none truncate ${destaque ? "text-coral" : "text-ink"}`}>{valor}</div>
      <div className="text-[0.75rem] text-muted mt-2 leading-tight">{rotulo}</div>
    </Tag>
  );
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// "Hoje": o dia (agenda e presença) e uma faixa só para o que precisa de você. A lista completa mora em Atenção.
export default function Inicio() {
  const { treinador, atencao } = useOutletContext();
  const navigate = useNavigate();
  const rCheck = useChecklist();
  const { data: check } = rCheck;
  // Só mostra o que depende dos dados quando eles chegaram (antes aparecia "Comece por aqui" por 2 segundos).
  const carregando = atencao.carregando || (rCheck.loading && rCheck.data == null);
  const hojeIso = hojeLocal();
  const rAgenda = useAgenda(hojeIso, hojeIso, null, "treinador");
  const rPresenca = usePresenca(hojeIso);
  const atendimentosHoje = (rAgenda.data?.eventos || []).filter((e) => e.tipo === "agendado").slice(0, 4);
  const treinaramHoje = Object.keys(rPresenca.mapa || {}).length;
  // Quem apertou "Cheguei" hoje, na ordem de chegada. A lista se atualiza sozinha enquanto a tela está aberta.
  const { data: todosAlunos } = useAlunos();
  const refazerPresenca = rPresenca.refetch;
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") refazerPresenca(); }, 30000);
    return () => clearInterval(t);
  }, [refazerPresenca]);
  const nomeDoAluno = Object.fromEntries((todosAlunos || []).map((a) => [a.id, a.nome]));
  const chegaram = (rPresenca.data?.presentes || [])
    .filter((p) => (p.origens || []).includes("chegada") && nomeDoAluno[p.alunoId])
    .sort((a, b) => String(a.quando || "").localeCompare(String(b.quando || "")))
    .map((p) => ({ alunoId: p.alunoId, nome: nomeDoAluno[p.alunoId], quando: p.quando, emAtendimento: (p.origens || []).includes("atendimento") }));
  const [quemChegou, ...outrosChegaram] = chegaram;
  const agoraMs = Date.now();
  const proximoAtendimento = atendimentosHoje.find((e) => new Date(e.quando).getTime() >= agoraMs - 30 * 60000) || null;
  // O personal escolhe em Perfil → Meu painel quais blocos aparecem aqui.
  const ocultos = treinador?.vitrine?.painel?.ocultos || [];

  const situacoes = (atencao.alunos || []).map(situacao);
  const emRisco = situacoes.filter((s) => s.chave === "risco").length;
  const resumo = atencao.financeiro?.resumo;

  // Primeiros passos: só o próximo, em uma linha, enquanto a conta é nova.
  const passos = [
    { feito: check?.alunos > 0, titulo: "Cadastre seu primeiro aluno", ir: "/treinador/alunos/novo" },
    { feito: !!check?.treinoAtribuido, titulo: "Atribua um treino", ir: "/treinador/treinos" },
    { feito: !!check?.pix, titulo: "Cadastre sua chave Pix", ir: "/treinador/financeiro#pix" },
    { feito: !!check?.cobranca, titulo: "Registre uma cobrança", ir: "/treinador/financeiro" },
    { feito: !!check?.identidade, titulo: "Escolha a cor da sua marca", ir: "/treinador/perfil" },
  ];
  const concluidos = passos.filter((p) => p.feito).length;
  const proximoPasso = passos.find((p) => !p.feito);

  const hojeTexto = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Olá, {String(treinador?.nome || "").split(" ")[0] || "treinador"}</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5 first-letter:uppercase">{hojeTexto}</div>

      {carregando && (
        <div className="mt-5" aria-busy="true" aria-label="Carregando">
          <div className="h-[72px] rounded-[20px] bg-surface animate-pulse" />
          <div className="h-[170px] rounded-[22px] bg-surface animate-pulse mt-4" />
          <div className="flex gap-2.5 mt-4">
            {[0, 1, 2].map((i) => <div key={i} className="flex-1 h-[74px] rounded-[18px] bg-surface animate-pulse" />)}
          </div>
        </div>
      )}

      {/* Uma faixa só: quantos assuntos esperam e de que tipo. O detalhe, com a mensagem pronta, fica em Atenção. */}
      {!carregando && !ocultos.includes("fila") && (
        <button
          onClick={() => navigate("/treinador/atencao")}
          aria-label="Atenção"
          className={`mt-5 w-full flex items-center gap-3 min-h-[68px] rounded-[20px] border px-4 text-left shadow-card toque ${atencao.total > 0 ? "border-[rgb(var(--c-marca)/0.5)] bg-[rgb(var(--c-marca)/0.08)]" : "border-line bg-surface"}`}
        >
          <span className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${atencao.total > 0 ? "bg-green text-onGreen" : "bg-greenDim text-greenText"}`}>
            {atencao.total > 0 ? <IconAlert size={20} /> : <IconCheck size={20} />}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-[0.9375rem]">{atencao.total > 0 ? plural(atencao.total, "assunto precisa de você", "assuntos precisam de você") : "Tudo em dia"}</span>
            <span className="block text-[0.75rem] text-muted truncate">{atencao.total > 0 ? atencao.resumo : "Nenhuma cobrança, vídeo ou aluno esperando por você"}</span>
          </span>
          <IconChevronRight size={16} color="rgb(var(--c-muted))" />
        </button>
      )}

      {/* Quem chegou é o herói enquanto houver alguém no local (o "Cheguei" do aluno); sem ninguém, o herói é o próximo atendimento. */}
      {!carregando && quemChegou && (
        <div className="mt-3 rounded-[28px] bg-green text-onGreen p-5 relative overflow-hidden" data-testid="heroi-chegou">
          <div className="rotulo-atleta opacity-80 flex items-center gap-2"><span className="ponto-ao-vivo" aria-hidden="true" /> Na academia agora</div>
          <div className="titulo-atleta text-[2.1rem] mt-1.5 break-words">{quemChegou.nome}</div>
          <div className="text-[0.875rem] font-bold opacity-80 mt-1">Chegou {quemChegou.quando ? `às ${horaDe(quemChegou.quando)}` : "agora"}{quemChegou.emAtendimento ? " · em atendimento" : ""}</div>
          <button onClick={() => navigate(`/treinador/atendimento/${quemChegou.alunoId}`)} className="btn-3d mt-4 w-full min-h-[54px] rounded-[20px] flex items-center justify-center gap-2 font-extrabold text-[0.875rem] uppercase tracking-[0.04em]" style={{ background: "rgb(var(--c-on-marca))", color: "rgb(var(--c-marca-texto))" }}>
            {quemChegou.emAtendimento ? "Continuar atendimento" : "Atender agora"} <IconChevronRight size={15} />
          </button>
          {outrosChegaram.length > 0 && (
            <div className="mt-3 space-y-1">
              {outrosChegaram.slice(0, 3).map((o) => (
                <button key={o.alunoId} onClick={() => navigate(`/treinador/atendimento/${o.alunoId}`)} className="w-full min-h-[40px] flex items-center gap-2 text-left text-[0.8125rem] font-bold toque">
                  <span className="flex-1 min-w-0 break-words">{o.nome} também chegou{o.quando ? ` · ${horaDe(o.quando)}` : ""}</span>
                  <IconChevronRight size={14} />
                </button>
              ))}
              {outrosChegaram.length > 3 && <div className="text-[0.75rem] font-bold opacity-80">e mais {outrosChegaram.length - 3}</div>}
            </div>
          )}
        </div>
      )}

      {/* O próximo atendimento é o herói da tela quando ninguém chegou: um bloco amarelo com o botão para começar. */}
      {!carregando && !quemChegou && proximoAtendimento && (
        <div className="mt-3 rounded-[28px] bg-green text-onGreen p-5 relative overflow-hidden">
          <div className="rotulo-atleta opacity-80">Próximo · {horaDe(proximoAtendimento.quando)}</div>
          <div className="titulo-atleta text-[2.1rem] mt-1.5 break-words">{proximoAtendimento.nome || proximoAtendimento.titulo}</div>
          {proximoAtendimento.nome && proximoAtendimento.titulo && <div className="text-[0.875rem] font-bold opacity-80 mt-1 break-words">{proximoAtendimento.titulo}</div>}
          <button onClick={() => navigate(proximoAtendimento.destino)} className="mt-4 min-h-[48px] rounded-full px-5 inline-flex items-center gap-2 font-extrabold text-[0.8125rem] uppercase tracking-[0.04em] toque" style={{ background: "rgb(24 16 2)", color: "rgb(var(--c-marca-texto))" }}>
            Iniciar atendimento <IconChevronRight size={15} />
          </button>
        </div>
      )}

      {!carregando && (
        <Card className="!p-0 mt-3 overflow-hidden">
          <button onClick={() => navigate("/treinador/agenda")} className="w-full flex items-center gap-3 min-h-[60px] px-4 text-left toque">
            <span className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: "#7F77DD26", color: "#7F77DD" }}>
              <IconCalendar size={20} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold text-[0.9375rem]">Agenda de hoje</span>
              <span className="block text-[0.75rem] text-muted truncate">{atendimentosHoje.length ? plural(atendimentosHoje.length, "atendimento marcado", "atendimentos marcados") : "Nenhum atendimento marcado"}</span>
            </span>
            <IconChevronRight size={16} color="rgb(var(--c-muted))" />
          </button>
          {atendimentosHoje.map((e) => (
            <button key={e.id} onClick={() => navigate(e.destino)} className="w-full flex items-center gap-3 min-h-[48px] px-4 border-t border-line text-left toque">
              <span className="font-num text-[0.8125rem] text-muted w-12">{horaDe(e.quando)}</span>
              <span className="flex-1 min-w-0 text-[0.875rem] font-bold break-words">{e.nome || e.titulo}</span>
              <span className="text-[0.75rem] font-extrabold text-greenText">Atender</span>
            </button>
          ))}
          <button onClick={() => navigate("/treinador/alunos?presenca=1")} className="w-full flex items-center gap-3 min-h-[48px] px-4 border-t border-line text-left toque">
            <span className="w-10 flex justify-center text-greenText"><IconCheck size={16} /></span>
            <span className="flex-1 text-[0.875rem] font-bold">Presença de hoje</span>
            <span className="text-[0.75rem] text-muted">{treinaramHoje === 0 ? "ninguém ainda" : `${treinaramHoje} ${treinaramHoje === 1 ? "treinou" : "treinaram"}`}</span>
          </button>
        </Card>
      )}

      {!carregando && <PedidosRemarcacao className="mt-3" />}

      {!carregando && <ProximosEventos papel="treinador" className="mt-3" />}

      {!carregando && !ocultos.includes("numeros") && (
        <div className="flex gap-2.5 mt-3">
          <Numero valor={reaisInteiros(resumo?.recebidoMes || 0)} rotulo="recebido neste mês" onClick={() => navigate("/treinador/financeiro")} />
          <Numero valor={reaisInteiros(resumo?.atrasado || 0)} rotulo="em atraso" destaque={(resumo?.atrasado || 0) > 0} onClick={() => navigate("/treinador/financeiro")} />
          <Numero valor={emRisco} rotulo={emRisco === 1 ? "aluno sumindo" : "alunos sumindo"} destaque={emRisco > 0} onClick={() => navigate("/treinador/alunos?filtro=risco")} />
        </div>
      )}

      {!carregando && proximoPasso && !ocultos.includes("passos") && (
        <button onClick={() => navigate(proximoPasso.ir)} className="mt-4 w-full flex items-center gap-3 min-h-[56px] rounded-[20px] border border-line bg-surface px-4 text-left shadow-card">
          <span className="w-7 h-7 rounded-full border-2 border-green flex items-center justify-center flex-shrink-0">
            <IconCheck size={13} color="rgb(var(--c-marca))" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[0.75rem] font-bold text-greenText">Comece por aqui · {concluidos} de {passos.length}</span>
            <span className="block text-[0.9375rem] font-bold break-words">{proximoPasso.titulo}</span>
          </span>
          <IconChevronRight size={16} color="rgb(var(--c-muted))" />
        </button>
      )}
    </div>
  );
}
