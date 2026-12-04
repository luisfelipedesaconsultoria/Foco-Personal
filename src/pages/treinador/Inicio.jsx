import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAlunos, useAlertas, useFinanceiro, useRevisoesVideo, useChecklist, useCaixa, useApiPost } from "../../hooks/useData";
import { Card, FeatureGrid, FeatureTile, SectionLabel, EmptyState, BarraProgresso } from "../../components/ui";
import { whatsappUrl, formatBRL } from "../../lib/format";
import { situacao } from "./Comunidade";
import { IconDumbbell, IconHeartbeat, IconVideo, IconReport, IconSend, IconCheck, IconChevronRight, IconCamera, IconMegaphone, IconPeople } from "../../icons";

function textoAlerta(a) {
  if (a.tipo === "sumiu") return `Sem atividade há ${a.dias} dias`;
  if (a.tipo === "convite_parado") return `Convite sem acesso há ${a.dias} dias`;
  return "Sem treino atribuído";
}

function mensagemAlerta(a) {
  const nome = String(a.nome || "").split(" ")[0];
  if (a.tipo === "sumiu") return `Oi, ${nome}! Notei que faz alguns dias que você não treina. Está tudo bem? Posso ajustar algo no seu plano pra ficar mais fácil?`;
  if (a.tipo === "convite_parado") return `Oi, ${nome}! Você conseguiu entrar no app do Foco? Se o link não funcionou, me avisa que eu te mando outro.`;
  return `Oi, ${nome}! Vou montar seu treino essa semana. Tem algum objetivo ou limitação que eu deva saber?`;
}

// Valor sem centavos para caber no cartão pequeno do celular (o valor exato fica em Financeiro).
const reaisInteiros = (centavos) => (Math.round((centavos || 0) / 100)).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function Numero({ valor, rotulo, destaque, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag onClick={onClick} className="flex-1 min-w-0 rounded-[20px] border border-line bg-surface p-3.5 shadow-card text-left">
      <div className={`font-num text-[1.625rem] leading-none truncate ${destaque ? "text-coral" : "text-ink"}`}>{valor}</div>
      <div className="text-[0.75rem] text-muted mt-1.5 leading-tight">{rotulo}</div>
    </Tag>
  );
}

// Item da fila "Fazer agora": uma coisa que precisa de você, com o caminho direto.
function Tarefa({ titulo, detalhe, cor, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 min-h-[56px] py-2.5 text-left">
      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cor }} />
      <span className="flex-1 min-w-0">
        <span className="block text-[0.9375rem] font-bold">{titulo}</span>
        {detalhe && <span className="block text-[0.75rem] text-muted mt-0.5">{detalhe}</span>}
      </span>
      <IconChevronRight size={16} color="rgb(var(--c-muted))" />
    </button>
  );
}

export default function Inicio() {
  const { treinador } = useOutletContext();
  const navigate = useNavigate();
  const { data: alunos } = useAlunos();
  const { data: alertas } = useAlertas();
  const { data: financeiro } = useFinanceiro();
  const { data: revisoes } = useRevisoesVideo();
  const { data: check } = useChecklist();
  const { data: caixa, refetch: refetchCaixa } = useCaixa();
  const post = useApiPost();
  const novidades = (caixa?.itens || []).filter((i) => !i.lido);

  // Abrir a novidade já a marca como lida.
  const abrirNovidade = async (item) => {
    post("/api/caixa?acao=lidas", { ids: [item.id] }).then(refetchCaixa).catch(() => {});
    navigate(item.tipo === "pagamento_recebido" ? "/treinador/financeiro" : item.alunoId ? `/treinador/alunos/${item.alunoId}` : "/treinador/alunos");
  };
  const marcarTodas = () => post("/api/caixa?acao=lidas", {}).then(refetchCaixa).catch(() => {});

  const lista = alunos || [];
  const ativos = lista.filter((a) => a.status === "ativo");
  const treinaramSemana = ativos.filter((a) => a.diasSemTreinar != null && a.diasSemTreinar <= 6).length;
  const pctSemana = ativos.length ? Math.round((treinaramSemana / ativos.length) * 100) : 0;
  const situacoes = lista.map(situacao);
  const emRisco = situacoes.filter((s) => s.chave === "risco").length;
  const semTreino = situacoes.filter((s) => s.chave === "sem-treino").length;
  const convites = situacoes.filter((s) => s.chave === "convite").length;
  const resumo = financeiro?.resumo;
  const revisoesPendentes = (revisoes || []).filter((r) => r.status === "pendente").length;

  // Primeiros passos: a ordem leva da conta vazia até a primeira cobrança.
  const passos = [
    { feito: check?.alunos > 0, titulo: "Cadastre seu primeiro aluno", dica: "Basta nome e WhatsApp. Mande o link pelo WhatsApp.", ir: "/treinador/alunos/novo" },
    { feito: !!check?.treinoAtribuido, titulo: "Atribua um treino", dica: "Escolha um modelo pronto e envie a um aluno.", ir: "/treinador/treinos" },
    { feito: !!check?.pix, titulo: "Cadastre sua chave Pix", dica: "Seus alunos pagam direto para você.", ir: "/treinador/perfil" },
    { feito: !!check?.cobranca, titulo: "Registre uma cobrança", dica: "O aluno recebe o QR code no app.", ir: "/treinador/financeiro" },
    { feito: !!check?.identidade, titulo: "Escolha a cor da sua marca", dica: "O app dos seus alunos fica com a sua cara.", ir: "/treinador/perfil" },
  ];
  const concluidos = passos.filter((p) => p.feito).length;
  const proximo = passos.find((p) => !p.feito);

  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const tarefas = [
    revisoesPendentes > 0 && { id: "videos", titulo: plural(revisoesPendentes, "vídeo para corrigir", "vídeos para corrigir"), detalhe: "O aluno espera sua resposta", cor: "#E8A23D", ir: "/treinador/videos" },
    resumo?.qtdAtrasadas > 0 && { id: "atraso", titulo: plural(resumo.qtdAtrasadas, "cobrança em atraso", "cobranças em atraso"), detalhe: `${formatBRL(resumo.atrasado)} para receber`, cor: "rgb(var(--c-coral))", ir: "/treinador/financeiro" },
    semTreino > 0 && { id: "sem-treino", titulo: plural(semTreino, "aluno esperando treino", "alunos esperando treino"), detalhe: "Atribua um modelo em 3 toques", cor: "#C98A1F", ir: "/treinador/alunos?filtro=sem-treino" },
    emRisco > 0 && { id: "risco", titulo: plural(emRisco, "aluno sem treinar há 7 dias ou mais", "alunos sem treinar há 7 dias ou mais"), detalhe: "Uma mensagem sua costuma trazer de volta", cor: "rgb(var(--c-coral))", ir: "/treinador/alunos?filtro=risco" },
    convites > 0 && { id: "convite", titulo: plural(convites, "convite sem acesso", "convites sem acesso"), detalhe: "Reenvie o link pelo WhatsApp", cor: "#C98A1F", ir: "/treinador/alunos?filtro=convite" },
  ].filter(Boolean);

  const recentes = lista
    .filter((a) => a.status !== "inativo" && a.diasSemTreinar != null)
    .sort((x, y) => x.diasSemTreinar - y.diasSemTreinar)
    .slice(0, 5);

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Olá, {String(treinador?.nome || "").split(" ")[0] || "treinador"}</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5">{treinador?.marca || "Seu painel de hoje"}</div>

      <div className="flex gap-2.5 mt-5">
        <Numero valor={reaisInteiros(resumo?.recebidoMes || 0)} rotulo="recebido neste mês" onClick={() => navigate("/treinador/financeiro")} />
        <Numero valor={ativos.length ? `${pctSemana}%` : "—"} rotulo={ativos.length ? `treinaram na semana (${treinaramSemana} de ${ativos.length})` : "treinaram na semana"} />
        <Numero valor={emRisco} rotulo={emRisco === 1 ? "aluno em risco de sumir" : "alunos em risco de sumir"} destaque={emRisco > 0} onClick={() => navigate("/treinador/alunos?filtro=risco")} />
      </div>

      {proximo && (
        <section className="mt-5 rounded-[24px] border border-line bg-surface p-4 shadow-card" aria-label="Primeiros passos">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-[1.0625rem]">Comece por aqui</h2>
            <span className="text-[0.8125rem] font-bold text-greenText">
              {concluidos} de {passos.length}
            </span>
          </div>
          <div className="mt-3">
            <BarraProgresso pct={(concluidos / passos.length) * 100} rotulo="Primeiros passos concluídos" />
          </div>
          <ul className="mt-3 divide-y divide-line">
            {passos.map((p) => (
              <li key={p.titulo}>
                <button onClick={() => navigate(p.ir)} className="w-full flex items-center gap-3 py-3 min-h-[56px] text-left">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border-2 ${p.feito ? "bg-green border-green" : p === proximo ? "border-green" : "border-line"}`}>
                    {p.feito && <IconCheck size={14} color="rgb(var(--c-on-marca))" />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-[0.9375rem] font-bold ${p.feito ? "text-muted line-through" : ""}`}>{p.titulo}</span>
                    {!p.feito && <span className="block text-[0.75rem] text-muted mt-0.5">{p.dica}</span>}
                  </span>
                  {!p.feito && <IconChevronRight size={16} color="rgb(var(--c-muted))" />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {novidades.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <SectionLabel>Novidades dos alunos ({novidades.length})</SectionLabel>
            <button onClick={marcarTodas} className="min-h-[44px] px-1 text-[0.75rem] font-bold text-muted underline">
              Marcar como lidas
            </button>
          </div>
          <Card className="!py-1.5 divide-y divide-line">
            {novidades.slice(0, 6).map((n) => (
              <Tarefa key={n.id} titulo={n.titulo} detalhe={n.corpo} cor={n.tipo === "pagamento_recebido" ? "#C98A1F" : "rgb(var(--c-marca))"} onClick={() => abrirNovidade(n)} />
            ))}
          </Card>
        </>
      )}

      <SectionLabel>Fazer agora</SectionLabel>
      {tarefas.length ? (
        <Card className="!py-1.5 divide-y divide-line">
          {tarefas.map((t) => (
            <Tarefa key={t.id} titulo={t.titulo} detalhe={t.detalhe} cor={t.cor} onClick={() => navigate(t.ir)} />
          ))}
        </Card>
      ) : (
        <Card className="!p-4">
          <div className="font-bold text-[0.9375rem]">Tudo em dia 🎉</div>
          <div className="text-[0.8125rem] text-muted mt-1">Nenhum vídeo, cobrança ou aluno esperando por você agora.</div>
        </Card>
      )}

      {alertas?.length > 0 && (
        <>
          <SectionLabel>Quem chamar hoje ({alertas.length})</SectionLabel>
          <div className="space-y-2 md:grid md:grid-cols-2 md:gap-2 md:space-y-0">
            {alertas.slice(0, 6).map((a) => (
              <Card key={a.alunoId} className="!p-3.5 flex items-center gap-3">
                <button onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} className="flex-1 min-w-0 text-left">
                  <div className="font-bold text-[0.9375rem] truncate">{a.nome}</div>
                  <div className="text-[0.8125rem] mt-0.5" style={{ color: a.tipo === "sumiu" ? "rgb(var(--c-coral))" : "#C98A1F" }}>
                    {textoAlerta(a)}
                  </div>
                </button>
                <a
                  href={whatsappUrl(a.telefone, mensagemAlerta(a))}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chamar ${a.nome} no WhatsApp`}
                  className="text-[0.8125rem] font-bold text-greenText flex items-center gap-1 flex-shrink-0 min-h-[44px] px-2"
                >
                  <IconSend size={14} /> Chamar
                </a>
              </Card>
            ))}
          </div>
          {alertas.length > 6 && (
            <button onClick={() => navigate("/treinador/alunos")} className="mt-2 min-h-[44px] text-[0.75rem] font-bold text-muted underline">
              + {alertas.length - 6} outros alunos. Ver todos em Alunos
            </button>
          )}
        </>
      )}

      <SectionLabel>Atividade dos alunos</SectionLabel>
      {!recentes.length ? (
        <EmptyState icon={IconPeople} title="Ninguém treinou ainda" description="Quando seus alunos começarem a treinar, os últimos a treinar aparecem aqui." />
      ) : (
        <div className="space-y-2 md:grid md:grid-cols-2 md:gap-2 md:space-y-0">
          {recentes.map((a) => {
            const s = situacao(a);
            return (
              <Card key={a.id} role="button" tabIndex={0} onClick={() => navigate(`/treinador/alunos/${a.id}`)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate(`/treinador/alunos/${a.id}`)} className="!p-3.5 flex items-center justify-between cursor-pointer">
                <div className="font-bold text-[0.875rem] truncate">{a.nome}</div>
                <div className="text-[0.75rem] font-semibold flex-shrink-0 ml-3" style={{ color: s.cor }}>
                  {s.texto}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <SectionLabel>Ferramentas</SectionLabel>
      <FeatureGrid amplo>
        <FeatureTile icon={IconDumbbell} label="Treinos" sublabel="Modelos e exercícios" accent="#5FA8FF" onClick={() => navigate("/treinador/treinos")} />
        <FeatureTile icon={IconCamera} label="Recado em vídeo" sublabel="Fale com seus alunos" accent="#FF5C93" onClick={() => navigate("/treinador/recados")} />
        <FeatureTile icon={IconVideo} label="Correções" sublabel="Vídeos dos alunos" accent="#E8A23D" badge={revisoesPendentes} onClick={() => navigate("/treinador/videos")} />
        <FeatureTile icon={IconMegaphone} label="Avisar alunos" sublabel="Notificação em massa" accent="#B98EFF" onClick={() => navigate("/treinador/notificacao")} />
        <FeatureTile icon={IconReport} label="Relatório" sublabel="Fechamento de período" accent="#5FA8FF" onClick={() => navigate("/treinador/publicar-relatorio")} />
        <FeatureTile icon={IconHeartbeat} label="Sala de cardio" sublabel="Monitor e telão" accent="#FF6B6B" onClick={() => navigate("/treinador/cardio")} />
      </FeatureGrid>
    </div>
  );
}
