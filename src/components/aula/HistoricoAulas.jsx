import React, { useEffect, useState } from "react";
import { Card, Sheet, ListaSkeleton, EmptyState, ErrorState } from "../ui";
import { Podio, StatTile, MedalhaPosicao, primeiroNome } from "./AulaUI";
import { DetalheResultadoAula } from "./AulaGlobais";
import { useAulas } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiGet } from "../../lib/api";
import { mmss } from "../../lib/aoVivo";
import { MEDALHAS } from "../../lib/gamificacao";
import { IconHeartbeat, IconPeople, IconFlame, IconTrophy, IconChevronRight } from "../../icons";
import { CORES } from "../../lib/cores";

const quando = (iso) => new Date(iso).toLocaleString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// Detalhe de uma aula já encerrada (ranking completo). Em demonstração monta o pódio com os três primeiros.
function DetalheAula({ aula, onClose }) {
  const { isDemo } = useAuth();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  useEffect(() => {
    if (isDemo) {
      setDados({ aula, ranking: (aula.top || []).map((t) => ({ ...t, calorias: 0, duracaoSeg: aula.duracaoSeg, zonasSeg: null })) });
      return;
    }
    apiGet(`/api/aulas?id=${aula.id}`).then(setDados).catch((e) => setErro(e.message || "Não foi possível carregar a aula."));
  }, [aula, isDemo]);
  return (
    <Sheet title="Resultado da aula" onClose={onClose}>
      {erro ? <ErrorState message={erro} /> : !dados ? <ListaSkeleton linhas={2} /> : <DetalheResultadoAula dados={dados} />}
    </Sheet>
  );
}

// Histórico do personal: resumo da semana e as aulas que ele deu, cada uma com seu pódio.
export function HistoricoAulasTreinador({ versao }) {
  const { data, loading, error } = useAulas(versao, "treinador");
  const [aberta, setAberta] = useState(null);
  if (loading) return <ListaSkeleton />;
  if (error) return <ErrorState message={error} />;
  const aulas = (data?.aulas || []).filter((a) => !a.ativa);
  const semana = data?.semana;

  return (
    <div>
      {semana && (
        <div className="grid grid-cols-3 gap-2.5">
          <StatTile icone={IconHeartbeat} valor={semana.aulas} rotulo="aulas · semana" />
          <StatTile icone={IconPeople} valor={semana.presencas} rotulo="presenças" />
          <StatTile icone={IconFlame} valor={semana.calorias} rotulo="kcal da turma" cor={CORES.alerta} />
        </div>
      )}
      <div className="space-y-2.5 mt-3">
        {!aulas.length ? (
          <EmptyState icon={IconTrophy} title="Nenhuma aula registrada ainda" description="Inicie uma aula, conecte os braceletes ou deixe os alunos entrarem pelo app. Ao finalizar, cada aluno ganha XP e a aula fica guardada aqui." />
        ) : (
          aulas.map((a) => (
            <button key={a.id} onClick={() => setAberta(a)} className="w-full text-left" aria-label={`Abrir a aula ${a.titulo}`}>
              <Card className="!p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display font-bold text-corpo break-words">{a.titulo}</div>
                    <div className="text-legenda text-texto-2 mt-0.5 capitalize">{quando(a.iniciadaEm)} · {mmss(a.duracaoSeg)}</div>
                  </div>
                  <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
                </div>
                <div className="flex items-center gap-4 mt-2.5 text-legenda text-texto-2 font-semibold">
                  <span className="inline-flex items-center gap-1"><IconPeople size={13} /> {a.participantes}</span>
                  <span className="inline-flex items-center gap-1" style={{ color: "rgb(var(--cor-laranja-texto))" }}><IconFlame size={13} /> <b className="text-texto">{a.calorias}</b> kcal</span>
                  <span><b className="text-marca-texto">{a.xp}</b> XP</span>
                </div>
                {a.top?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {a.top.map((t) => (
                      <span key={t.alunoId} className="inline-flex items-center gap-1.5 text-legenda font-bold rounded-controle pl-1 pr-2.5 py-1" style={{ background: "rgb(var(--cor-superficie-2))" }}>
                        <MedalhaPosicao posicao={t.posicao} size={18} />
                        {primeiroNome(t.nome)} <span className="text-texto-2 font-semibold">{t.xp}</span>
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            </button>
          ))
        )}
      </div>
      {aberta && <DetalheAula aula={aberta} onClose={() => setAberta(null)} />}
    </div>
  );
}

// Histórico do aluno: as aulas que ele fez, com a posição dele.
export function HistoricoAulasAluno({ versao }) {
  const { data, loading } = useAulas(versao, "aluno");
  if (loading) return <ListaSkeleton linhas={2} />;
  const aulas = data?.aulas || [];
  if (!aulas.length) return <Card className="!p-3.5 text-legenda text-texto-2 text-center">Você ainda não fez nenhuma aula ao vivo. Quando seu personal abrir uma, ela aparece aqui para você entrar.</Card>;
  return (
    <div className="space-y-2">
      {aulas.map((a) => (
        <Card key={a.id} className="!p-3.5 flex items-center gap-3">
          {a.participantes >= 3 ? (
            <span className="w-11 h-11 rounded-cartao flex flex-col items-center justify-center flex-shrink-0" style={{ background: MEDALHAS[a.posicao] ? `${MEDALHAS[a.posicao]}33` : "rgb(var(--cor-superficie-2))" }}>
              <span className="font-num text-titulo leading-none" style={{ color: MEDALHAS[a.posicao] || "rgb(var(--cor-texto))" }}>{a.posicao}º</span>
            </span>
          ) : (
            <span className="w-11 h-11 rounded-cartao bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0"><IconHeartbeat size={20} /></span>
          )}
          <div className="flex-1 min-w-0">
            <div className="font-bold text-apoio break-words">{a.titulo}</div>
            <div className="text-legenda text-texto-2 mt-0.5 capitalize">{quando(a.iniciadaEm)} · {a.calorias} kcal</div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="font-num text-numero-medio leading-none text-marca-texto">+{a.xp}</div>
            <div className="text-selo font-bold text-texto-2">XP · {a.posicao}º de {a.participantes}</div>
          </div>
        </Card>
      ))}
    </div>
  );
}
