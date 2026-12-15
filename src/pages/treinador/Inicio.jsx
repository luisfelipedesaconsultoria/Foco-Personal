import React, { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useChecklist, useAgenda, usePresenca, useAlunos } from "../../hooks/useData";
import { hojeLocal, horaDe } from "../../lib/agendaUi";
import { PrimaryButton } from "../../components/ui";
import { NoCampo } from "../../components/Campo";
import ProximosEventos from "../../components/ProximosEventos";
import { PedidosRemarcacao } from "../../components/Reposicao";
import { situacao } from "./Comunidade";
import { IconChevronRight, IconCheck, IconCalendar, IconTarget, IconArrowRight } from "../../icons";

// Valor sem centavos para caber no quadro pequeno do celular (o valor exato fica em Financeiro).
const reaisInteiros = (centavos) => (Math.round((centavos || 0) / 100)).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function Numero({ valor, rotulo, destaque, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className="toque">
      <div className={`numeral text-[1.875rem] truncate ${destaque ? "text-coral" : "text-ink"}`}>{valor}</div>
      <small>{rotulo}</small>
    </Tag>
  );
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// "Hoje": a frase do dia no campo; o herói (quem chegou ou o próximo atendimento), a agenda em linhas e o que precisa de você.
// A lista completa de assuntos mora em Atenção.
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

  // Frase do dia (no campo do topo): o que o dia tem e quem está na academia, como na projeção.
  const nAtend = atendimentosHoje.length;
  const horas = atendimentosHoje.map((e) => horaDe(e.quando));
  const horasTxt = horas.length > 1 ? `${horas.slice(0, -1).join(", ")} e ${horas[horas.length - 1]}` : horas[0];
  const nPrecisam = atencao.alunos?.length ? (atencao.alunos || []).length : 0;
  const fraseAgenda = nAtend > 0 ? <>{plural(nAtend, "atendimento", "atendimentos")} hoje.</> : <>Nenhum atendimento marcado hoje.</>;
  const fraseQuem = quemChegou ? <> <b>{String(quemChegou.nome).split(" ").slice(0, 2).join(" ")}</b> acabou de chegar.</> : atencao.total > 0 ? <> <b>{plural(atencao.total, "assunto", "assuntos")}</b> {atencao.total === 1 ? "espera" : "esperam"} por você.</> : <> Tudo em dia.</>;

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <NoCampo>
        <div data-testid="frase-do-dia">
          <p className="frase mt-1.5 mb-4">{fraseAgenda}{fraseQuem}</p>
          <div className="f-vidro">
            {horasTxt && <span><IconCalendar size={18} />{horasTxt}</span>}
            <span><IconTarget size={18} />{nPrecisam > 0 ? plural(nPrecisam, "aluno para chamar", "alunos para chamar") : "Ninguém para chamar"}</span>
          </div>
        </div>
      </NoCampo>

      {carregando && (
        <div className="mt-2" aria-busy="true" aria-label="Carregando">
          <div className="h-[190px] rounded-[28px] bg-surface animate-pulse" />
          <div className="h-[72px] rounded-[14px] bg-surface animate-pulse mt-4" />
          <div className="h-[74px] rounded-[14px] bg-surface animate-pulse mt-4" />
        </div>
      )}

      <div className="flex flex-col gap-[22px]">
        {/* Quem chegou é o herói enquanto houver alguém no local (o "Cheguei" do aluno); sem ninguém, o herói é o próximo atendimento. */}
        {!carregando && quemChegou && (
          <div className="f-agora" data-testid="heroi-chegou">
            <span className="f-pulso">Na academia agora</span>
            <div className="titulo-atleta text-[2.625rem] mt-3 mb-1.5 break-words">{quemChegou.nome}</div>
            <div className="text-[0.84rem] text-muted mb-4">Chegou {quemChegou.quando ? `às ${horaDe(quemChegou.quando)}` : "agora"}{quemChegou.emAtendimento ? " · em atendimento" : " · aguardando atendimento"}</div>
            <PrimaryButton seta onClick={() => navigate(`/treinador/atendimento/${quemChegou.alunoId}`)} className="!mt-0">
              {quemChegou.emAtendimento ? "Continuar atendimento" : "Atender agora"}
            </PrimaryButton>
            {outrosChegaram.length > 0 && (
              <div className="mt-3">
                {outrosChegaram.slice(0, 3).map((o) => (
                  <button key={o.alunoId} onClick={() => navigate(`/treinador/atendimento/${o.alunoId}`)} className="w-full min-h-[40px] flex items-center gap-2 text-left text-[0.8125rem] font-bold toque">
                    <span className="flex-1 min-w-0 break-words">{o.nome} também chegou{o.quando ? ` · ${horaDe(o.quando)}` : ""}</span>
                    <IconChevronRight size={14} />
                  </button>
                ))}
                {outrosChegaram.length > 3 && <div className="text-[0.75rem] font-bold text-muted">e mais {outrosChegaram.length - 3}</div>}
              </div>
            )}
          </div>
        )}

        {!carregando && !quemChegou && proximoAtendimento && (
          <div className="f-agora" data-testid="heroi-proximo">
            <span className="f-pulso">Próximo · {horaDe(proximoAtendimento.quando)}</span>
            <div className="titulo-atleta text-[2.625rem] mt-3 mb-1.5 break-words">{proximoAtendimento.nome || proximoAtendimento.titulo}</div>
            {proximoAtendimento.nome && proximoAtendimento.titulo && <div className="text-[0.84rem] text-muted mb-4 break-words">{proximoAtendimento.titulo}</div>}
            <PrimaryButton seta onClick={() => navigate(proximoAtendimento.destino)} className="!mt-0">Iniciar atendimento</PrimaryButton>
          </div>
        )}

        {!carregando && <PedidosRemarcacao />}

        {!carregando && (
          <section aria-label="Agenda de hoje">
            <div className="f-secao"><h2>Agenda de hoje</h2><button onClick={() => navigate("/treinador/agenda")} className="min-h-[44px] -my-3 toque">Ver agenda</button></div>
            <div className="f-tl mt-2">
              {atendimentosHoje.length === 0 && <div className="text-[0.875rem] text-muted pb-2">Nenhum atendimento marcado.</div>}
              {atendimentosHoje.map((e) => (
                <button key={e.id} onClick={() => navigate(e.destino)} className={`h toque ${e === proximoAtendimento ? "on" : ""}`}>
                  <span className="t">{horaDe(e.quando)}</span>
                  <span className="b"><b>{e.nome || e.titulo}</b>{e.nome && e.titulo && <span className="s">{e.titulo}</span>}</span>
                </button>
              ))}
            </div>
            <button onClick={() => navigate("/treinador/alunos?presenca=1")} className="f-linha toque !border-t !border-line">
              <IconCheck size={20} color="rgb(var(--c-marca-texto))" />
              <span className="g"><b>Presença de hoje</b></span>
              <span className="text-[0.75rem] text-muted">{treinaramHoje === 0 ? "ninguém ainda" : `${treinaramHoje} ${treinaramHoje === 1 ? "treinou" : "treinaram"}`}</span>
            </button>
          </section>
        )}

        {!carregando && !ocultos.includes("numeros") && (
          <div className="f-kpis">
            <Numero valor={reaisInteiros(resumo?.recebidoMes || 0)} rotulo="recebido neste mês" onClick={() => navigate("/treinador/financeiro")} />
            <Numero valor={reaisInteiros(resumo?.atrasado || 0)} rotulo="em atraso" destaque={(resumo?.atrasado || 0) > 0} onClick={() => navigate("/treinador/financeiro")} />
            <Numero valor={emRisco} rotulo={emRisco === 1 ? "aluno sumindo" : "alunos sumindo"} destaque={emRisco > 0} onClick={() => navigate("/treinador/alunos?filtro=risco")} />
          </div>
        )}

        {/* Uma faixa só: quantos assuntos esperam. O detalhe, com a mensagem pronta, fica em Atenção. */}
        {!carregando && !ocultos.includes("fila") && (
          <button
            onClick={() => navigate("/treinador/atencao")}
            aria-label="Atenção"
            className={`w-full text-left flex items-center gap-3 border-l-[3px] pl-4 pr-1 py-1 toque ${atencao.total > 0 ? "border-coral" : "border-green"}`}
          >
            <span className="flex-1 min-w-0">
              <span className="block rotulo-atleta text-muted">Atenção</span>
              <span className="block font-bold text-[0.9375rem] mt-1 leading-snug">{atencao.total > 0 ? plural(atencao.total, "assunto precisa de você", "assuntos precisam de você") : "Tudo em dia"}</span>
              <span className="block text-[0.75rem] text-muted truncate mt-0.5">{atencao.total > 0 ? atencao.resumo : "Nenhuma cobrança, vídeo ou aluno esperando por você"}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[0.8125rem] font-extrabold text-greenText flex-shrink-0">Ver <IconArrowRight size={16} /></span>
          </button>
        )}

        {!carregando && <ProximosEventos papel="treinador" />}

        {!carregando && proximoPasso && !ocultos.includes("passos") && (
          <button onClick={() => navigate(proximoPasso.ir)} className="w-full flex items-center gap-3 min-h-[56px] rounded-[14px] bg-surface px-4 text-left toque">
            <span className="w-7 h-7 rounded-[8px] border-2 border-green flex items-center justify-center flex-shrink-0">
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
    </div>
  );
}
