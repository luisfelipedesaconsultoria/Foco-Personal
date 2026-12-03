import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAlunos, useAlertas, usePagamentos, useNotificacoes, useRevisoesVideo } from "../../hooks/useData";
import { Card, ProgressRing, FeatureGrid, FeatureTile, SectionLabel, EmptyState } from "../../components/ui";
import { whatsappUrl } from "../../lib/format";
import { IconMegaphone, IconBell, IconPeople, IconDumbbell, IconWallet, IconHeartbeat, IconVideo, IconReport, IconSend } from "../../icons";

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

export default function Inicio() {
  const { treinador } = useOutletContext();
  const navigate = useNavigate();
  const { data: alunos } = useAlunos();
  const { data: alertas } = useAlertas();
  const { data: pendencias } = usePagamentos();
  const { data: notificacoes } = useNotificacoes();
  const { data: revisoes } = useRevisoesVideo();

  const total = alunos?.length || 0;
  const ativos = (alunos || []).filter((a) => a.status === "ativo").length;
  const pct = total ? Math.round((ativos / total) * 100) : 0;
  const enviados = (notificacoes || []).filter((n) => !n.tipo?.includes("recebido"));
  const revisoesPendentes = (revisoes || []).filter((r) => r.status === "pendente").length;

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold">Painel do treinador</div>
      <div className="text-[0.75rem] text-muted mt-0.5">{ativos} {ativos === 1 ? "aluno ativo" : "alunos ativos"} de {total}{treinador?.marca ? ` · ${treinador.marca}` : ""}</div>

      <Card featured className="mt-5 flex items-center gap-4">
        <ProgressRing pct={pct} size={92}>
          <span className="font-num text-[1.375rem] text-green leading-none">{pct}%</span>
          <span className="text-[0.75rem] text-muted font-semibold">EM DIA</span>
        </ProgressRing>
        <div>
          <div className="font-bold text-[0.875rem]">Engajamento da base</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
            {ativos} de {total} alunos ativos na plataforma.
          </div>
        </div>
      </Card>

      {alertas?.length > 0 && (
        <>
          <SectionLabel>Precisam de atenção ({alertas.length})</SectionLabel>
          <div className="space-y-2">
            {alertas.slice(0, 5).map((a) => (
              <Card key={a.alunoId} className="!p-3.5 flex items-center gap-3">
                <button onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} className="flex-1 min-w-0 text-left">
                  <div className="font-bold text-[0.78125rem] truncate">{a.nome}</div>
                  <div className="text-[0.75rem] mt-0.5" style={{ color: a.tipo === "sumiu" ? "#FF7A45" : "#E8A23D" }}>
                    {textoAlerta(a)}
                  </div>
                </button>
                <a
                  href={whatsappUrl(a.telefone, mensagemAlerta(a))}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chamar ${a.nome} no WhatsApp`}
                  className="text-[0.75rem] font-bold text-green flex items-center gap-1 flex-shrink-0"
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
        <FeatureTile icon={IconPeople} label="Comunidade" sublabel="Feed e conquistas" accent="#31E17A" onClick={() => navigate("/treinador/comunidade")} />
        <FeatureTile icon={IconDumbbell} label="Treinos" sublabel="Templates e exercícios" accent="#5FA8FF" onClick={() => navigate("/treinador/treinos")} />
        <FeatureTile icon={IconVideo} label="Vídeos" sublabel="Fila de revisão" accent="#E8A23D" badge={revisoesPendentes} onClick={() => navigate("/treinador/videos")} />
        <FeatureTile icon={IconHeartbeat} label="Cardio ao vivo" sublabel="Monitor Bluetooth" accent="#FF6B6B" onClick={() => navigate("/treinador/cardio")} />
        <FeatureTile icon={IconWallet} label="Financeiro" sublabel="Pagamentos" accent="#31E17A" badge={pendencias?.length} onClick={() => navigate("/treinador/financeiro")} />
        <FeatureTile icon={IconMegaphone} label="Notificação" sublabel="Avisar a base" accent="#B98EFF" onClick={() => navigate("/treinador/notificacao")} />
        <FeatureTile icon={IconReport} label="Publicar relatório" sublabel="Fechamento de período" accent="#5FA8FF" onClick={() => navigate("/treinador/publicar-relatorio")} />
      </FeatureGrid>

      <SectionLabel>Últimos envios</SectionLabel>
      {!enviados?.length ? (
        <EmptyState icon={IconBell} title="Nenhum envio ainda" description="Suas notificações e relatórios publicados aparecem aqui." />
      ) : (
        <div className="space-y-2">
          {enviados.slice(0, 4).map((n) => (
            <Card key={n.id} className="!p-3.5">
              <div className="font-bold text-[0.78125rem]">{n.titulo}</div>
              <div className="text-[0.75rem] text-muted mt-0.5">
                {n.corpo} · {n.audience || "aluno específico"}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
