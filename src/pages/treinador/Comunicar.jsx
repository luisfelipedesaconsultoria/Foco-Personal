import React from "react";
import { useNavigate } from "react-router-dom";
import { useCaixa, useRevisoesVideo } from "../../hooks/useData";
import { Card } from "../../components/ui";
import { IconBell, IconMegaphone, IconCamera, IconVideo, IconReport, IconChevronRight, IconSettings } from "../../icons";

function Linha({ icone: Icone, titulo, detalhe, badge, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 min-h-[64px] py-3 text-left">
      <span className="w-10 h-10 rounded-2xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
        <Icone size={19} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold text-[0.9375rem]">{titulo}</span>
        <span className="block text-[0.75rem] text-muted mt-0.5">{detalhe}</span>
      </span>
      {badge > 0 && <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-coral text-white text-[0.75rem] font-extrabold flex items-center justify-center">{badge}</span>}
      <IconChevronRight size={16} color="rgb(var(--c-muted))" />
    </button>
  );
}

// Menu "Comunicar": tudo que fala com o aluno, ou que o aluno manda, num só lugar.
export default function Comunicar() {
  const navigate = useNavigate();
  const { data: caixa } = useCaixa();
  const { data: revisoes } = useRevisoesVideo();
  const pendentes = (revisoes || []).filter((r) => r.status === "pendente").length;
  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Comunicar</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5">Fale com os alunos e responda o que eles mandam.</div>

      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-6 mb-2">Do aluno para você</div>
      <Card className="!py-1 divide-y divide-line">
        <Linha icone={IconBell} titulo="Caixa de entrada" detalhe="Check-ins, avaliações, pagamentos e mensagens" badge={caixa?.naoLidos || 0} onClick={() => navigate("/treinador/caixa")} />
        <Linha icone={IconVideo} titulo="Correções de execução" detalhe="Vídeos que os alunos enviaram" badge={pendentes} onClick={() => navigate("/treinador/videos")} />
      </Card>

      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-6 mb-2">De você para o aluno</div>
      <Card className="!py-1 divide-y divide-line">
        <Linha icone={IconMegaphone} titulo="Avisar alunos" detalhe="Push e aviso no app, para todos ou para um" onClick={() => navigate("/treinador/notificacao")} />
        <Linha icone={IconCamera} titulo="Recado em vídeo" detalhe="Grave ou cole um link do YouTube" onClick={() => navigate("/treinador/recados")} />
        <Linha icone={IconReport} titulo="Relatório do período" detalhe="Fechamento para enviar ao aluno" onClick={() => navigate("/treinador/publicar-relatorio")} />
      </Card>

      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-6 mb-2">No automático</div>
      <Card className="!py-1">
        <Linha icone={IconSettings} titulo="Avisos e automações" detalhe="Escolha os push seus e dos alunos: já vem tudo pré-programado" onClick={() => navigate("/treinador/automacoes")} />
      </Card>
    </div>
  );
}
