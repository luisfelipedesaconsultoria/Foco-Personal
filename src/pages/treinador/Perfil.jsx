import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Card, Chip } from "../../components/ui";
import FotoPerfil from "../../components/FotoPerfil";
import { useToast } from "../../components/Toast";
import { useApiPost } from "../../hooks/useData";
import RedefinirSenha from "../../components/RedefinirSenha";
import ConfigPix from "../../components/ConfigPix";
import IdentidadeMarca from "../../components/IdentidadeMarca";

export default function Perfil() {
  const { treinador } = useOutletContext();
  const post = useApiPost();
  const toast = useToast();
  const [lembretes, setLembretes] = useState(!!treinador?.lembretesAuto);
  const [salvando, setSalvando] = useState(false);
  const [tolerancia, setTolerancia] = useState(treinador?.toleranciaAtrasoDias || 0);
  const [gamificacao, setGamificacao] = useState(treinador?.gamificacao !== false);
  if (!treinador) return null;

  const salvarRegra = async (campos, aplicar, mensagem) => {
    setSalvando(true);
    try {
      await post("/api/config-treinador", campos);
      aplicar();
      toast(mensagem, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const escolherTolerancia = (dias) =>
    salvarRegra({ toleranciaAtrasoDias: dias }, () => { setTolerancia(dias); treinador.toleranciaAtrasoDias = dias; }, dias === 0 ? "O aluno é bloqueado no dia seguinte ao vencimento." : `O aluno só é bloqueado ${dias} dias depois do vencimento.`);

  const alternarGamificacao = () => {
    const novo = !gamificacao;
    salvarRegra({ gamificacao: novo }, () => { setGamificacao(novo); treinador.gamificacao = novo; }, novo ? "Níveis e conquistas ligados." : "Níveis e conquistas desligados.");
  };

  const alternar = async () => {
    const novo = !lembretes;
    setSalvando(true);
    try {
      await post("/api/config-treinador", { lembretesAuto: novo });
      setLembretes(novo);
      toast(novo ? "Lembretes automáticos ligados." : "Lembretes automáticos desligados.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar a configuração.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold mb-4">Perfil</div>

      <Card>
        <FotoPerfil nome={treinador.nome} fotoUrl={treinador.fotoUrl} />
        <div className="text-[0.75rem] text-muted mt-3">{treinador.marca}</div>
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Identidade do app</div>
      <IdentidadeMarca corAtual={treinador.marcaCor} onSalvo={(hex) => { treinador.marcaCor = hex; }} />

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Recebimento por Pix</div>
      <ConfigPix pixAtual={treinador.pix} onSalvo={(novo) => { treinador.pix = novo; }} />

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Quando o aluno atrasa</div>
      <Card>
        <div className="font-bold text-[0.78125rem]">Dias de tolerância antes de bloquear</div>
        <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Com a mensalidade vencida, o aluno vê um aviso e, passada a tolerância, perde o acesso ao treino até você dar baixa.</div>
        <div className="flex gap-2 mt-3 flex-wrap" role="group" aria-label="Dias de tolerância">
          {[0, 3, 7, 15].map((d) => (
            <Chip key={d} ativo={tolerancia === d} disabled={salvando} onClick={() => escolherTolerancia(d)}>
              {d === 0 ? "Sem tolerância" : `${d} dias`}
            </Chip>
          ))}
        </div>
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">App dos alunos</div>
      <Card className="flex items-center justify-between gap-4">
        <div>
          <div className="font-bold text-[0.78125rem]">Níveis, XP e conquistas</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Mostra nível e medalhas no início do aluno. Desligue se seu público prefere algo mais sóbrio. A semana e a sequência continuam.</div>
        </div>
        <button
          role="switch"
          aria-checked={gamificacao}
          aria-label="Níveis, XP e conquistas"
          onClick={alternarGamificacao}
          disabled={salvando}
          className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors disabled:opacity-50 ${gamificacao ? "bg-green" : "bg-line"}`}
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${gamificacao ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Lembretes automáticos</div>
      <Card className="flex items-center justify-between gap-4">
        <div>
          <div className="font-bold text-[0.78125rem]">Push para quem sumiu</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
            Todo dia às 9h, o aluno com push ativado que ficou de 3 a 14 dias sem treinar recebe um lembrete. No máximo um a cada 4 dias.
          </div>
        </div>
        <button
          role="switch"
          aria-checked={lembretes}
          aria-label="Lembretes automáticos"
          onClick={alternar}
          disabled={salvando}
          className={`relative w-11 h-6 rounded-full flex-shrink-0 transition-colors disabled:opacity-50 ${lembretes ? "bg-green" : "bg-line"}`}
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${lembretes ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Conta</div>
      <RedefinirSenha />
    </div>
  );
}
