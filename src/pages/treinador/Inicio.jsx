import React from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAlunos, usePagamentos, useNotificacoes, useRevisoesVideo } from "../../hooks/useData";
import { Card, ProgressRing, FeatureGrid, FeatureTile, SectionLabel, EmptyState } from "../../components/ui";
import { IconMegaphone, IconBell, IconPeople, IconDumbbell, IconWallet, IconHeartbeat, IconVideo, IconReport } from "../../icons";

export default function Inicio() {
  const { treinador } = useOutletContext();
  const navigate = useNavigate();
  const { data: alunos } = useAlunos();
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
      <div className="font-display text-[21px] font-bold">Painel do treinador</div>
      <div className="text-[11.5px] text-muted mt-0.5">{total} alunos ativos{treinador?.marca ? ` · ${treinador.marca}` : ""}</div>

      <Card featured className="mt-5 flex items-center gap-4">
        <ProgressRing pct={pct} size={92}>
          <span className="font-num text-[22px] text-green leading-none">{pct}%</span>
          <span className="text-[9px] text-muted font-semibold">EM DIA</span>
        </ProgressRing>
        <div>
          <div className="font-bold text-[14px]">Engajamento da base</div>
          <div className="text-[11.5px] text-muted mt-1 leading-relaxed">
            {ativos} de {total} alunos ativos na plataforma.
          </div>
        </div>
      </Card>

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
              <div className="font-bold text-[12.5px]">{n.titulo}</div>
              <div className="text-[11px] text-muted mt-0.5">
                {n.corpo} · {n.audience || "aluno específico"}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
