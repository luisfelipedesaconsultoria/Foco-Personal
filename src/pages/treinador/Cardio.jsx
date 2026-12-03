import React, { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useHRSlots } from "../../hooks/useHRSlots";
import { useAlunos } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { apiPost } from "../../lib/api";
import { generateRoomCode, criarSala, observarSala, encerrarSala, removerParticipante, SALA_DURACAO_MIN } from "../../lib/salaAoVivo";
import PainelAoVivo from "../../components/PainelAoVivo";
import { formatDuration } from "../../lib/format";
import { useToast } from "../../components/Toast";
import { Card, Avatar, PrimaryButton, OutlineButton, Spinner } from "../../components/ui";
import { IconBluetooth, IconPeople, IconCopy, IconClose } from "../../icons";

export default function Cardio() {
  const { treinador } = useOutletContext();
  const [mode, setMode] = useState("direct");

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <div className="font-display text-[1.3125rem] font-bold mb-4">Monitor ao vivo</div>
      <div className="flex gap-2 mb-5">
        <TabButton active={mode === "direct"} onClick={() => setMode("direct")}>Braceletes neste aparelho</TabButton>
        <TabButton active={mode === "remote"} onClick={() => setMode("remote")}>Sala remota</TabButton>
      </div>
      {mode === "direct" ? <DirectMode /> : <RemoteMode treinadorId={treinador?.id} />}
    </div>
  );
}

function TabButton({ active, children, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 text-[0.75rem] font-bold px-3 py-2.5 rounded-xl border ${
        active ? "bg-greenDim border-green text-greenText" : "bg-surface border-line text-muted"
      }`}
    >
      {children}
    </button>
  );
}

function DirectMode() {
  const { supported, slots, addSlot, removeSlot, connectSlot, disconnectSlot } = useHRSlots();
  const { data: alunos } = useAlunos();
  const { isDemo } = useAuth();
  const [showForm, setShowForm] = useState(false);

  const handleDisconnect = async (slot) => {
    const summary = disconnectSlot(slot.id);
    if (summary && slot.profile?.alunoId && summary.durationSec > 0 && !isDemo) {
      await apiPost("/api/hr-sessions", {
        alunoId: slot.profile.alunoId,
        modo: "individual",
        deviceName: summary.deviceName,
        avgBpm: summary.avgBpm,
        maxBpm: summary.maxBpm,
        minBpm: summary.minBpm,
        calorias: summary.calories,
        duracaoSeg: summary.durationSec,
      }).catch(() => {});
    }
  };

  if (!supported) {
    return (
      <Card className="text-center !p-6">
        <div className="font-bold text-sm mb-2">Bluetooth indisponível</div>
        <div className="text-xs text-muted leading-relaxed">
          Use Chrome ou Edge (computador ou Android). No iPhone, abra pelo app <strong>Bluefy – Web BLE Browser</strong>.
        </div>
      </Card>
    );
  }

  // Modo demonstração: alunos de exemplo para mostrar o painel funcionando.
  const demo = useDemoAoVivo(isDemo);
  const conectados = slots.filter((s) => s.status === "connected");
  const outros = slots.filter((s) => s.status !== "connected");
  const participantes = demo || conectados.map((s) => ({
    id: s.id,
    nome: s.label,
    iniciais: s.initials,
    bpm: s.bpm,
    fcMax: undefined,
    idade: s.profile?.age,
    calorias: s.calories,
    elapsedSec: s.elapsedSec,
    ts: Date.now(),
  }));

  return (
    <div className="space-y-2.5">
      {outros.map((slot) => (
        <SlotCard key={slot.id} slot={slot} onConnect={() => connectSlot(slot.id)} onDisconnect={() => handleDisconnect(slot)} onRemove={() => removeSlot(slot.id)} />
      ))}

      <PainelAoVivo
        participantes={participantes}
        renderAcao={(p) => (
          <button onClick={() => handleDisconnect(conectados.find((c) => c.id === p.id))} className="text-[0.75rem] font-bold text-coral flex-shrink-0 px-2 py-2">
            Desconectar
          </button>
        )}
      />

      {showForm ? (
        <AddSlotForm
          alunos={alunos}
          existingIds={slots.map((s) => s.profile?.alunoId).filter(Boolean)}
          onAdd={(data) => {
            addSlot(data);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      ) : (
        <OutlineButton onClick={() => setShowForm(true)}>+ Adicionar bracelete</OutlineButton>
      )}
    </div>
  );
}

// Alunos de exemplo com batimentos que variam (só no modo demonstração).
function useDemoAoVivo(ativo) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!ativo) return undefined;
    const id = setInterval(() => setT((x) => x + 1), 1500);
    return () => clearInterval(id);
  }, [ativo]);
  if (!ativo) return null;
  const agora = Date.now();
  const base = [
    { id: "d1", nome: "Ana Souza", bpm: 128, fcMax: 188 },
    { id: "d2", nome: "Bruno Lima", bpm: 171, fcMax: 186 },
    { id: "d3", nome: "Carla Dias", bpm: 149, fcMax: 190 },
    { id: "d4", nome: "Diego Alves", bpm: 0, fcMax: 184 },
  ];
  return base.map((p, i) => ({ ...p, bpm: p.bpm ? p.bpm + Math.round(Math.sin(t + i) * 4) : 0, iniciais: p.nome.slice(0, 2).toUpperCase(), calorias: 40 + t * (i + 1), elapsedSec: 600 + t * 2, ts: p.bpm ? agora : agora - 60000 }));
}

function SlotCard({ slot, onConnect, onDisconnect, onRemove }) {
  const color = slot.zone?.color || "rgb(var(--c-marca))";
  return (
    <Card className="!p-3.5" style={slot.status === "connected" ? { borderTopColor: color, borderTopWidth: 3 } : undefined}>
      <div className="flex items-center gap-3">
        <Avatar initials={slot.initials} color={color} />
        <div className="flex-1">
          <div className="font-bold text-[0.8125rem]">{slot.label}</div>
          {slot.status === "connected" ? (
            <div className="text-[0.75rem] text-muted mt-0.5">
              {slot.bpm} bpm · {slot.calories} kcal · {formatDuration(slot.elapsedSec)}
            </div>
          ) : slot.status === "connecting" ? (
            <div className="text-[0.75rem] text-muted mt-0.5">Conectando…</div>
          ) : (
            <div className="text-[0.75rem] text-muted mt-0.5">{slot.error || "Desconectado"}</div>
          )}
        </div>
        {slot.status === "connected" ? (
          <button onClick={onDisconnect} className="text-[0.75rem] font-bold text-coral">Desconectar</button>
        ) : (
          <div className="flex items-center gap-2">
            <button onClick={onConnect} className="bg-green text-onGreen font-extrabold text-[0.75rem] px-3 py-1.5 rounded-full flex items-center gap-1">
              <IconBluetooth size={12} color="rgb(var(--c-on-marca))" /> Conectar
            </button>
            <button onClick={onRemove} className="text-muted">
              <IconClose size={14} />
            </button>
          </div>
        )}
      </div>
    </Card>
  );
}

function AddSlotForm({ alunos, existingIds, onAdd, onCancel }) {
  const [tab, setTab] = useState("aluno");
  const [alunoId, setAlunoId] = useState("");
  const [nome, setNome] = useState("");
  const [genero, setGenero] = useState("masculino");

  const disponiveis = (alunos || []).filter((a) => !existingIds.includes(a.id));

  const confirm = () => {
    if (tab === "aluno") {
      const a = disponiveis.find((x) => x.id === alunoId);
      if (!a) return;
      onAdd({ label: a.nome, initials: a.nome.slice(0, 2).toUpperCase(), profile: { alunoId: a.id, age: a.idade, weightKg: a.pesoKg, gender: a.genero } });
    } else {
      if (!nome.trim()) return;
      onAdd({ label: nome, initials: nome.slice(0, 2).toUpperCase(), profile: { age: 30, weightKg: 70, gender: genero } });
    }
  };

  return (
    <Card className="!p-3.5">
      <div className="flex gap-2 mb-3">
        <TabButton active={tab === "aluno"} onClick={() => setTab("aluno")}>Aluno cadastrado</TabButton>
        <TabButton active={tab === "avulso"} onClick={() => setTab("avulso")}>Perfil só desta sessão</TabButton>
      </div>
      {tab === "aluno" ? (
        <select className={inputCls} value={alunoId} onChange={(e) => setAlunoId(e.target.value)}>
          <option value="">Selecione o aluno</option>
          {disponiveis.map((a) => (
            <option key={a.id} value={a.id}>{a.nome}</option>
          ))}
        </select>
      ) : (
        <div className="space-y-2.5">
          <input className={inputCls} placeholder="Nome (só pra essa sessão)" value={nome} onChange={(e) => setNome(e.target.value)} />
          <select className={inputCls} value={genero} onChange={(e) => setGenero(e.target.value)}>
            <option value="masculino">Masculino</option>
            <option value="feminino">Feminino</option>
          </select>
        </div>
      )}
      <div className="flex gap-2 mt-3">
        <OutlineButton onClick={onCancel} className="mt-0">Cancelar</OutlineButton>
        <PrimaryButton onClick={confirm} className="mt-0">Adicionar</PrimaryButton>
      </div>
    </Card>
  );
}

function RemoteMode({ treinadorId }) {
  const { isDemo } = useAuth();
  const toast = useToast();
  const chave = "sala-ao-vivo:" + (treinadorId || "");
  const [room, setRoom] = useState(null); // { code, expiraEm }
  const [lista, setLista] = useState([]);
  const [iniciando, setIniciando] = useState(false);
  const pararRef = useRef(null);

  const observar = async (code) => {
    pararRef.current?.();
    pararRef.current = await observarSala(treinadorId, code, setLista, (err) => toast(err.message));
  };

  // Voltando para esta tela, retoma a sala que ainda não expirou.
  useEffect(() => {
    if (isDemo || !treinadorId) return undefined;
    try {
      const salva = JSON.parse(sessionStorage.getItem(chave) || "null");
      if (salva && salva.expiraEm > Date.now()) {
        setRoom(salva);
        observar(salva.code).catch(() => {});
      }
    } catch {
      /* sem sala salva */
    }
    return () => pararRef.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treinadorId, isDemo]);

  const startRoom = async () => {
    setIniciando(true);
    const code = generateRoomCode();
    try {
      await criarSala(treinadorId, code);
      const nova = { code, expiraEm: Date.now() + SALA_DURACAO_MIN * 60000 };
      sessionStorage.setItem(chave, JSON.stringify(nova));
      setRoom(nova);
      await observar(code);
    } catch (err) {
      toast(err.message || "Não foi possível abrir a sala.");
    } finally {
      setIniciando(false);
    }
  };

  const endRoom = async () => {
    pararRef.current?.();
    pararRef.current = null;
    if (room) await encerrarSala(treinadorId, room.code);
    sessionStorage.removeItem(chave);
    setRoom(null);
    setLista([]);
  };

  if (isDemo) {
    return (
      <Card className="text-center !p-6">
        <div className="text-[0.75rem] text-muted">Sala remota indisponível em modo demonstração — faça login de verdade.</div>
      </Card>
    );
  }

  if (!room) {
    return (
      <Card className="text-center !p-6 flex flex-col items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-greenDim text-greenText flex items-center justify-center">
          <IconPeople size={20} />
        </div>
        <div className="text-[0.78125rem] text-muted leading-relaxed">
          Cada aluno conecta o próprio bracelete no aparelho dele e entra com o código. Só você vê os dados, e a sala fecha sozinha em {SALA_DURACAO_MIN / 60} horas.
        </div>
        <PrimaryButton onClick={startRoom} disabled={iniciando} className="max-w-[220px]">
          {iniciando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Iniciar sala"}
        </PrimaryButton>
      </Card>
    );
  }

  const participantes = lista.map((d) => ({ id: d.alunoId, ...d }));

  return (
    <div>
      <Card className="!p-3.5 flex items-center justify-between mb-3">
        <div>
          <div className="text-[0.75rem] font-bold text-muted uppercase">Código da sala</div>
          <div className="font-num text-[1.875rem] text-greenText flex items-center gap-2">
            {room.code}
            <button onClick={() => navigator.clipboard?.writeText(room.code)} aria-label="Copiar código da sala" className="p-2">
              <IconCopy size={18} color="rgb(var(--c-marca))" />
            </button>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[0.75rem] text-muted">{participantes.length} conectado(s)</div>
          <button onClick={endRoom} className="text-[0.75rem] font-bold text-coral mt-1 py-1">Encerrar sala</button>
        </div>
      </Card>

      <PainelAoVivo
        participantes={participantes}
        vazio={<Card className="text-center !p-5 text-[0.75rem] text-muted">Aguardando alunos entrarem com o código…</Card>}
        renderAcao={(p) => (
          <button onClick={() => removerParticipante(treinadorId, room.code, p.id)} aria-label={`Remover ${p.nome} da sala`} className="text-muted p-2 flex-shrink-0">
            <IconClose size={16} />
          </button>
        )}
      />
    </div>
  );
}

const inputCls = "w-full bg-surface2 border border-line rounded-xl px-3.5 py-2.5 text-ink text-[0.8125rem] outline-none focus:border-green";
