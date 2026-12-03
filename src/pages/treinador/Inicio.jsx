import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAlunos, useAlertas, usePagamentos, useNotificacoes, useRevisoesVideo, useChecklist } from "../../hooks/useData";
import { Card, FeatureGrid, FeatureTile, SectionLabel, EmptyState, BarraProgresso } from "../../components/ui";
import { whatsappUrl } from "../../lib/format";
import { IconMegaphone, IconBell, IconPeople, IconDumbbell, IconWallet, IconHeartbeat, IconVideo, IconReport, IconSend, IconCheck, IconChevronRight, IconCamera } from "../../icons";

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

function Numero({ valor, rotulo, destaque }) {
  return (
    <div className="flex-1 rounded-[20px] border border-line bg-surface p-3.5 shadow-card">
      <div className={`font-num text-[2rem] leading-none ${destaque ? "text-coral" : "text-ink"}`}>{valor}</div>
      <div className="text-[0.75rem] text-muted mt-1.5 leading-tight">{rotulo}</div>
    </div>
  );
}

export default function Inicio() {
  const { treinador } = useOutletContext();
  const navigate = useNavigate();
  const { data: alunos } = useAlunos();
  const { data: alertas } = useAlertas();
  const { data: pendencias } = usePagamentos();
  const { data: notificacoes } = useNotificacoes();
  const { data: revisoes } = useRevisoesVideo();
  const { data: check } = useChecklist();

  const total = alunos?.length || 0;
  const ativos = (alunos || []).filter((a) => a.status === "ativo").length;
  const enviados = (notificacoes || []).filter((n) => !n.tipo?.includes("recebido"));
  const revisoesPendentes = (revisoes || []).filter((r) => r.status === "pendente").length;

  // Primeiros passos: a ordem leva da conta vazia até a primeira cobrança.
  const passos = [
    { feito: check?.alunos > 0, titulo: "Cadastre seu primeiro aluno", dica: "Gere o link e mande pelo WhatsApp.", ir: "/treinador/comunidade/novo" },
    { feito: !!check?.treinoAtribuido, titulo: "Atribua um treino", dica: "Escolha um modelo pronto e envie a um aluno.", ir: "/treinador/treinos" },
    { feito: !!check?.pix, titulo: "Cadastre sua chave Pix", dica: "Seus alunos pagam direto para você.", ir: "/treinador/perfil" },
    { feito: !!check?.cobranca, titulo: "Registre uma cobrança", dica: "O aluno recebe o QR code no app.", ir: "/treinador/financeiro" },
    { feito: !!check?.identidade, titulo: "Escolha a cor da sua marca", dica: "O app dos seus alunos fica com a sua cara.", ir: "/treinador/perfil" },
  ];
  const concluidos = passos.filter((p) => p.feito).length;
  const proximo = passos.find((p) => !p.feito);

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Olá, {String(treinador?.nome || "").split(" ")[0] || "treinador"}</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5">{treinador?.marca || "Seu painel de hoje"}</div>

      <div className="flex gap-2.5 mt-5">
        <Numero valor={ativos} rotulo={`${ativos === 1 ? "aluno ativo" : "alunos ativos"} de ${total}`} />
        <Numero valor={pendencias?.length || 0} rotulo="cobranças pendentes" destaque={(pendencias?.length || 0) > 0} />
        <Numero valor={revisoesPendentes} rotulo="vídeos para avaliar" destaque={revisoesPendentes > 0} />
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

      {alertas?.length > 0 && (
        <>
          <SectionLabel>Precisam de atenção ({alertas.length})</SectionLabel>
          <div className="space-y-2">
            {alertas.slice(0, 5).map((a) => (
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
            {alertas.length > 5 && <div className="text-[0.75rem] text-muted">+ {alertas.length - 5} outros alunos. Veja a lista em Comunidade.</div>}
          </div>
        </>
      )}

      <SectionLabel>Funções</SectionLabel>
      <FeatureGrid>
        <FeatureTile icon={IconPeople} label="Comunidade" sublabel="Alunos e conquistas" accent="rgb(var(--c-marca))" onClick={() => navigate("/treinador/comunidade")} />
        <FeatureTile icon={IconDumbbell} label="Treinos" sublabel="Modelos e exercícios" accent="#5FA8FF" onClick={() => navigate("/treinador/treinos")} />
        <FeatureTile icon={IconCamera} label="Recado em vídeo" sublabel="Fale com seus alunos" accent="#FF5C93" onClick={() => navigate("/treinador/recados")} />
        <FeatureTile icon={IconVideo} label="Vídeos" sublabel="Fila de revisão" accent="#E8A23D" badge={revisoesPendentes} onClick={() => navigate("/treinador/videos")} />
        <FeatureTile icon={IconHeartbeat} label="Cardio ao vivo" sublabel="Monitor e telão" accent="#FF6B6B" onClick={() => navigate("/treinador/cardio")} />
        <FeatureTile icon={IconWallet} label="Financeiro" sublabel="Cobranças e Pix" accent="rgb(var(--c-marca))" badge={pendencias?.length} onClick={() => navigate("/treinador/financeiro")} />
        <FeatureTile icon={IconMegaphone} label="Notificação" sublabel="Avisar a base" accent="#B98EFF" onClick={() => navigate("/treinador/notificacao")} />
        <FeatureTile icon={IconReport} label="Relatório" sublabel="Fechamento de período" accent="#5FA8FF" onClick={() => navigate("/treinador/publicar-relatorio")} />
      </FeatureGrid>

      <SectionLabel>Últimos envios</SectionLabel>
      {!enviados?.length ? (
        <EmptyState icon={IconBell} title="Nenhum envio ainda" description="Suas notificações e relatórios publicados aparecem aqui." />
      ) : (
        <div className="space-y-2">
          {enviados.slice(0, 4).map((n) => (
            <Card key={n.id} className="!p-3.5">
              <div className="font-bold text-[0.875rem]">{n.titulo}</div>
              <div className="text-[0.8125rem] text-muted mt-0.5">
                {n.corpo} · {n.audience || "aluno específico"}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
