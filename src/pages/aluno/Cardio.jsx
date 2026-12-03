import React, { useCallback, useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import HeartRateWidget from "../../components/HeartRateWidget";
import { Card, SectionLabel, Spinner, PrimaryButton, inputCls, ListaSkeleton } from "../../components/ui";
import { useHRSessions } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../components/Toast";
import { apiPost } from "../../lib/api";
import { entrarNaSala } from "../../lib/salaAoVivo";
import { estimateMaxHR } from "../../lib/calorieCalc";
import { formatDuration } from "../../lib/format";
import { IconPeople } from "../../icons";
import BlockedScreen from "./BlockedScreen";

export default function Cardio() {
  const { aluno, isBlocked } = useOutletContext();
  const { isDemo } = useAuth();
  const toast = useToast();
  const { data: sessoes, loading, refetch } = useHRSessions(aluno.id);
  const [roomCode, setRoomCode] = useState("");
  const [aceito, setAceito] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [room, setRoom] = useState(null); // { code }
  const salaRef = useRef(null);

  // Cada leitura do bracelete vai para a sala (se o aluno estiver em uma).
  const handleTick = useCallback((data) => {
    salaRef.current?.enviar({ ...data, fonte: "bluetooth" });
  }, []);

  const sairDaSala = useCallback(async () => {
    const sala = salaRef.current;
    salaRef.current = null;
    setRoom(null);
    await sala?.sair();
  }, []);

  // Saiu da tela: sai da sala também (não deixa a FC sendo compartilhada em silêncio).
  useEffect(() => () => void salaRef.current?.sair(), []);

  const handleSessionEnd = useCallback(
    async (summary) => {
      if (!isDemo) {
        await apiPost("/api/hr-sessions", {
          modo: room ? "turma" : "individual",
          roomCode: room?.code,
          deviceName: summary.deviceName,
          avgBpm: summary.avgBpm,
          maxBpm: summary.maxBpm,
          minBpm: summary.minBpm,
          calorias: summary.calories,
          duracaoSeg: summary.durationSec,
        }).catch(() => toast("A sessão terminou, mas não foi possível salvá-la no histórico."));
      }
      refetch();
    },
    [isDemo, room, refetch, toast]
  );

  const handleJoinRoom = async () => {
    const codigo = roomCode.trim().toUpperCase();
    if (!codigo || !aluno.treinadorId) return;
    if (!aceito) {
      toast("Para entrar na sala, confirme que concorda em compartilhar sua frequência cardíaca.");
      return;
    }
    setEntrando(true);
    try {
      salaRef.current = await entrarNaSala({
        treinadorId: aluno.treinadorId,
        codigo,
        alunoId: aluno.id,
        nome: aluno.nome,
        fcMax: estimateMaxHR(aluno.idade),
      });
      setRoom({ code: codigo });
      toast("Você entrou na sala. Conecte seu bracelete abaixo.", "ok");
    } catch (err) {
      toast(err.message);
    } finally {
      setEntrando(false);
    }
  };

  if (isBlocked) return <BlockedScreen />;

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold mb-4">Frequência cardíaca</div>

      <HeartRateWidget weightKg={aluno.pesoKg} age={aluno.idade} gender={aluno.genero} onTick={handleTick} onSessionEnd={handleSessionEnd} />

      <SectionLabel>Modo turma / aula em grupo</SectionLabel>
      <Card className="!p-3.5">
        {room ? (
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[0.8125rem] font-bold">
                <IconPeople size={16} color="rgb(var(--c-marca))" />
                Sala {room.code}
              </div>
              <button onClick={sairDaSala} className="text-[0.75rem] font-bold text-coral py-2 px-1">
                Sair
              </button>
            </div>
            <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Seu treinador vê sua frequência cardíaca enquanto você estiver na sala. Ao sair, o compartilhamento para.</div>
          </div>
        ) : (
          <div>
            <div className="flex gap-2">
              <input
                className={`${inputCls} flex-1 uppercase`}
                placeholder="Código da sala"
                aria-label="Código da sala"
                autoCapitalize="characters"
                autoComplete="off"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                maxLength={6}
              />
              <button onClick={handleJoinRoom} disabled={entrando} className="bg-green text-onGreen font-extrabold text-[0.8125rem] px-4 rounded-xl min-w-[84px] flex items-center justify-center disabled:opacity-60">
                {entrando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Entrar"}
              </button>
            </div>
            <label className="flex items-start gap-2.5 mt-3 text-[0.75rem] text-muted leading-relaxed cursor-pointer">
              <input type="checkbox" checked={aceito} onChange={(e) => setAceito(e.target.checked)} className="mt-0.5 w-5 h-5 accent-[rgb(var(--c-marca))] flex-shrink-0" />
              <span>Concordo em compartilhar minha frequência cardíaca, em tempo real, com meu treinador durante esta aula. Posso sair da sala a qualquer momento.</span>
            </label>
          </div>
        )}
      </Card>

      <SectionLabel>Últimas sessões</SectionLabel>
      {loading ? (
        <ListaSkeleton />
      ) : !sessoes?.length ? (
        <Card className="!p-3.5 text-[0.75rem] text-muted text-center">Nenhuma sessão registrada ainda.</Card>
      ) : (
        <div className="space-y-2">
          {sessoes.map((s) => (
            <Card key={s.id} className="!p-3.5 flex items-center justify-between">
              <div>
                <div className="font-bold text-[0.78125rem]">{new Date(s.createdAt).toLocaleDateString("pt-BR")}</div>
                <div className="text-[0.75rem] text-muted mt-0.5 capitalize">{s.modo === "turma" ? "Aula em grupo" : "Individual"}</div>
              </div>
              <div className="text-right text-[0.75rem] text-muted">
                <div className="font-num text-[0.9375rem] text-ink">{s.avgBpm ?? "—"} bpm</div>
                {s.calorias ?? 0} kcal · {formatDuration(s.duracaoSeg)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
