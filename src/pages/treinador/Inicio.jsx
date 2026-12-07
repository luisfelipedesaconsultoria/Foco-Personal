import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAlunos, useAlertas, useFinanceiro, useRevisoesVideo, useChecklist, useCaixa, useAgenda, usePresenca, useAjustesResumo } from "../../hooks/useData";
import { hojeLocal, horaDe } from "../../lib/agendaUi";
import { Card, SectionLabel } from "../../components/ui";
import { whatsappUrl, formatBRL } from "../../lib/format";
import { situacao } from "./Comunidade";
import { IconChevronRight, IconCheck, IconWallet, IconCalendar, IconBlocks } from "../../icons";

function textoAlerta(a) {
  if (a.tipo === "sumiu") return `Sem atividade há ${a.dias} dias`;
  if (a.tipo === "convite_parado") return `Convite sem acesso há ${a.dias} dias`;
  return "Sem treino atribuído";
}

function mensagemAlerta(a) {
  const nome = String(a.nome || "").split(" ")[0];
  if (a.tipo === "sumiu") return `Oi, ${nome}! Notei que faz alguns dias que você não treina. Está tudo bem? Posso ajustar algo no seu plano pra ficar mais fácil?`;
  if (a.tipo === "convite_parado") return `Oi, ${nome}! Você conseguiu entrar no app do Foco Personal? Se o link não funcionou, me avisa que eu te mando outro.`;
  return `Oi, ${nome}! Vou montar seu treino essa semana. Tem algum objetivo ou limitação que eu deva saber?`;
}

// Valor sem centavos para caber no cartão pequeno do celular (o valor exato fica em Financeiro).
const reaisInteiros = (centavos) => (Math.round((centavos || 0) / 100)).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function Numero({ valor, rotulo, destaque, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className="flex-1 min-w-0 rounded-[18px] border border-line bg-surface p-3 shadow-card text-left">
      <div className={`font-num text-[1.1875rem] leading-none truncate ${destaque ? "text-coral" : "text-ink"}`}>{valor}</div>
      <div className="text-[0.75rem] text-muted mt-1.5 leading-tight">{rotulo}</div>
    </Tag>
  );
}

// Linha da fila "Precisa de você": o assunto e, quando faz sentido, a ação direto na linha.
function Item({ titulo, detalhe, cor, acao, onClick }) {
  return (
    <div className="flex items-center gap-3 min-h-[60px] py-2">
      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cor }} />
      <button onClick={onClick} className="flex-1 min-w-0 text-left">
        <span className="block text-[0.9375rem] font-bold truncate">{titulo}</span>
        {detalhe && <span className="block text-[0.75rem] text-muted mt-0.5 truncate">{detalhe}</span>}
      </button>
      {acao}
    </div>
  );
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// "Hoje": três números, a fila do que precisa de você (no máximo 5 linhas) e nada mais.
// O resto fica no menu de cada assunto e no botão central de ações rápidas.
export default function Inicio() {
  const { treinador } = useOutletContext();
  const navigate = useNavigate();
  const rAlunos = useAlunos();
  const rAlertas = useAlertas();
  const rFinanceiro = useFinanceiro();
  const rRevisoes = useRevisoesVideo();
  const rCheck = useChecklist();
  const rCaixa = useCaixa();
  const { data: alunos } = rAlunos;
  const { data: alertas } = rAlertas;
  const { data: financeiro } = rFinanceiro;
  const { data: ajustesResumo } = useAjustesResumo();
  const { data: revisoes } = rRevisoes;
  const { data: check } = rCheck;
  const { data: caixa } = rCaixa;
  // Só mostra o que depende dos dados quando eles chegaram (antes aparecia "Comece por aqui" por 2 segundos).
  const carregando = [rAlunos, rAlertas, rFinanceiro, rRevisoes, rCheck, rCaixa].some((r) => r.loading && r.data == null);
  const hojeIso = hojeLocal();
  const rAgenda = useAgenda(hojeIso, hojeIso, null, "treinador");
  const rPresenca = usePresenca(hojeIso);
  const atendimentosHoje = (rAgenda.data?.eventos || []).filter((e) => e.tipo === "agendado").slice(0, 4);
  const treinaramHoje = Object.keys(rPresenca.mapa || {}).length;
  const [verTodos, setVerTodos] = useState(false);
  // O personal escolhe em Perfil → Meu painel quais blocos aparecem aqui.
  const ocultos = treinador?.vitrine?.painel?.ocultos || [];

  const lista = alunos || [];
  const situacoes = lista.map(situacao);
  const emRisco = situacoes.filter((s) => s.chave === "risco").length;
  const resumo = financeiro?.resumo;
  const revisoesPendentes = (revisoes || []).filter((r) => r.status === "pendente").length;
  const naoLidos = caixa?.naoLidos || 0;

  // Primeiros passos: só o próximo, em uma linha, enquanto a conta é nova.
  const passos = [
    { feito: check?.alunos > 0, titulo: "Cadastre seu primeiro aluno", ir: "/treinador/alunos/novo" },
    { feito: !!check?.treinoAtribuido, titulo: "Atribua um treino", ir: "/treinador/treinos" },
    { feito: !!check?.pix, titulo: "Cadastre sua chave Pix", ir: "/treinador/perfil" },
    { feito: !!check?.cobranca, titulo: "Registre uma cobrança", ir: "/treinador/financeiro" },
    { feito: !!check?.identidade, titulo: "Escolha a cor da sua marca", ir: "/treinador/perfil" },
  ];
  const concluidos = passos.filter((p) => p.feito).length;
  const proximoPasso = passos.find((p) => !p.feito);

  // Fila única, do mais urgente para o menos: dinheiro, respostas que o aluno espera, alunos para chamar.
  const fila = [
    resumo?.qtdAtrasadas > 0 && { id: "atraso", titulo: plural(resumo.qtdAtrasadas, "cobrança em atraso", "cobranças em atraso"), detalhe: `${formatBRL(resumo.atrasado)} para receber`, cor: "rgb(var(--c-coral))", ir: "/treinador/financeiro" },
    naoLidos > 0 && { id: "caixa", titulo: plural(naoLidos, "novidade dos alunos", "novidades dos alunos"), detalhe: "Check-ins, avaliações, mensagens e pagamentos informados", cor: "rgb(var(--c-marca))", ir: "/treinador/caixa" },
    revisoesPendentes > 0 && { id: "videos", titulo: plural(revisoesPendentes, "vídeo para corrigir", "vídeos para corrigir"), detalhe: "O aluno espera sua resposta", cor: "#E8A23D", ir: "/treinador/videos" },
    ...(alertas || []).map((a) => ({
      id: `al-${a.alunoId}`,
      titulo: a.nome,
      detalhe: textoAlerta(a),
      cor: a.tipo === "sumiu" ? "rgb(var(--c-coral))" : "#C98A1F",
      ir: `/treinador/alunos/${a.alunoId}`,
      acao: (
        <a href={whatsappUrl(a.telefone, mensagemAlerta(a))} target="_blank" rel="noopener noreferrer" aria-label={`Chamar ${a.nome} no WhatsApp`} className="text-[0.8125rem] font-bold text-greenText flex items-center min-h-[44px] px-2 flex-shrink-0">
          Chamar
        </a>
      ),
    })),
  ].filter(Boolean);
  const visiveis = verTodos ? fila : fila.slice(0, 5);

  const hojeTexto = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Olá, {String(treinador?.nome || "").split(" ")[0] || "treinador"}</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5 first-letter:uppercase">{hojeTexto}</div>

      {carregando && (
        <div className="mt-5" aria-busy="true" aria-label="Carregando">
          <div className="flex gap-2.5">
            {[0, 1, 2].map((i) => <div key={i} className="flex-1 h-[74px] rounded-[18px] bg-surface animate-pulse" />)}
          </div>
          <div className="h-[56px] rounded-[20px] bg-surface animate-pulse mt-4" />
          <div className="h-[170px] rounded-[22px] bg-surface animate-pulse mt-9" />
        </div>
      )}
      {!carregando && !ocultos.includes("numeros") && <div className="flex gap-2.5 mt-5">
        <Numero valor={reaisInteiros(resumo?.recebidoMes || 0)} rotulo="recebido neste mês" onClick={() => navigate("/treinador/financeiro")} />
        <Numero valor={reaisInteiros(resumo?.atrasado || 0)} rotulo="em atraso" destaque={(resumo?.atrasado || 0) > 0} onClick={() => navigate("/treinador/financeiro")} />
        <Numero valor={emRisco} rotulo={emRisco === 1 ? "aluno sumindo" : "alunos sumindo"} destaque={emRisco > 0} onClick={() => navigate("/treinador/alunos?filtro=risco")} />
      </div>}

      {/* Financeiro fica fixo aqui (saiu do menu de baixo): um toque para cobrar, receber e ver os atrasos. */}
      {!carregando && (
        <button onClick={() => navigate("/treinador/financeiro")} className="mt-3 w-full flex items-center gap-3 min-h-[64px] rounded-[20px] border border-line bg-surface px-4 text-left shadow-card toque">
          <span className="w-10 h-10 rounded-2xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
            <IconWallet size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-[0.9375rem]">Financeiro</span>
            <span className="block text-[0.75rem] text-muted truncate">
              {resumo ? `${reaisInteiros(resumo.aReceber)} a receber · ${resumo.qtdAtrasadas > 0 ? plural(resumo.qtdAtrasadas, "em atraso", "em atraso") : "nada em atraso"}` : "Cobranças, Pix e recibos"}
            </span>
          </span>
          <IconChevronRight size={16} color="rgb(var(--c-muted))" />
        </button>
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
              <span className="flex-1 min-w-0 text-[0.875rem] font-bold truncate">{e.nome || e.titulo}</span>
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

      {!carregando && (
        <button onClick={() => navigate("/treinador/ajustes")} className="mt-3 w-full flex items-center gap-3 min-h-[60px] rounded-[20px] border border-line bg-surface px-4 text-left shadow-card toque" aria-label="Ajustes da semana">
          <span className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: "#2E9E6A26", color: "#2E9E6A" }}>
            <IconBlocks size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-bold text-[0.9375rem]">Ajustes da semana</span>
            <span className="block text-[0.75rem] text-muted truncate">{ajustesResumo?.pendentes > 0 ? plural(ajustesResumo.pendentes, "ajuste para você olhar", "ajustes para você olhar") : "Cargas, dor e retorno dos alunos: tudo em dia"}</span>
          </span>
          {ajustesResumo?.pendentes > 0 && <span className="min-w-[24px] h-6 px-2 rounded-full bg-green text-onGreen text-[0.75rem] font-extrabold flex items-center justify-center">{ajustesResumo.pendentes}</span>}
          <IconChevronRight size={16} color="rgb(var(--c-muted))" />
        </button>
      )}

      {!carregando && proximoPasso && !ocultos.includes("passos") && (
        <button onClick={() => navigate(proximoPasso.ir)} className="mt-4 w-full flex items-center gap-3 min-h-[56px] rounded-[20px] border border-line bg-surface px-4 text-left shadow-card">
          <span className="w-7 h-7 rounded-full border-2 border-green flex items-center justify-center flex-shrink-0">
            <IconCheck size={13} color="rgb(var(--c-marca))" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[0.75rem] font-bold text-greenText">Comece por aqui · {concluidos} de {passos.length}</span>
            <span className="block text-[0.9375rem] font-bold truncate">{proximoPasso.titulo}</span>
          </span>
          <IconChevronRight size={16} color="rgb(var(--c-muted))" />
        </button>
      )}

      {!carregando && !ocultos.includes("fila") && <SectionLabel>Precisa de você</SectionLabel>}
      {carregando || ocultos.includes("fila") ? null : fila.length ? (
        <>
          <Card className="!py-1.5 !px-3.5 divide-y divide-line">
            {visiveis.map((t) => (
              <Item key={t.id} titulo={t.titulo} detalhe={t.detalhe} cor={t.cor} acao={t.acao} onClick={() => navigate(t.ir)} />
            ))}
          </Card>
          {fila.length > 5 && (
            <button onClick={() => setVerTodos((v) => !v)} className="mt-2 min-h-[44px] text-[0.8125rem] font-bold text-muted underline">
              {verTodos ? "Mostrar menos" : `Ver todos (${fila.length})`}
            </button>
          )}
        </>
      ) : (
        <Card className="!p-4">
          <div className="font-bold text-[0.9375rem]">Tudo em dia</div>
          <div className="text-[0.8125rem] text-muted mt-1">Nenhuma cobrança, vídeo ou aluno esperando por você agora. Use o botão + para avaliar, cobrar ou avisar.</div>
        </Card>
      )}
    </div>
  );
}
