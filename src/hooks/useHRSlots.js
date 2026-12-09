import { useCallback, useEffect, useRef, useState } from "react";
import { HeartRateMonitor, isBluetoothSupported } from "../lib/bluetoothHeartRate";
import { estimateMaxHR, getHRZone, caloriesPerMinute, kJtoKcal } from "../lib/calorieCalc";
import { somarNaZona } from "../lib/aoVivo";

const TENTATIVAS_RECONEXAO = 12;
const ESPERA_RECONEXAO_MS = 3000;

const novoSlot = (id, dados) => ({
  id,
  status: "idle", // idle | connecting | connected | reconnecting | error
  bpm: null,
  ts: null,
  calories: 0,
  elapsedSec: 0,
  battery: null,
  deviceName: null,
  zone: null,
  avg: null,
  max: null,
  min: null,
  zonasSeg: [0, 0, 0, 0, 0],
  error: null,
  ...dados,
});

// Várias conexões de bracelete ao mesmo tempo (o personal conectando um por aluno numa aula presencial).
// Cada bracelete guarda o tempo em cada zona (para pontos e XP ao vivo), a curva da FC e as calorias, e volta
// sozinho se a conexão cair. A medição fica no hook até `finalizarSlot` devolver o resumo.
export function useHRSlots() {
  const supported = isBluetoothSupported();
  const [slots, setSlots] = useState([]);
  const slotsRef = useRef([]);
  slotsRef.current = slots;
  // Sala de preparação: os braceletes conectam e mostram o batimento, mas nada é contado até `definirAguardar(false)`.
  const aguardandoRef = useRef(false);
  const rt = useRef({}); // id -> { monitor, samples, baseSec, segIni, lastSampleAt, caloriesAcc, baseEnergy, interval, zonas, serie, balde, manual, timer }

  const updateSlot = useCallback((id, patch) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const estado = (id) => {
    if (!rt.current[id]) {
      rt.current[id] = { monitor: null, samples: { n: 0, soma: 0, max: 0, min: 999 }, baseSec: 0, segIni: null, lastSampleAt: Date.now(), caloriesAcc: 0, baseEnergy: null, interval: null, zonas: [0, 0, 0, 0, 0], serie: [], balde: { inicio: Date.now(), soma: 0, n: 0 }, manual: false, timer: null };
    }
    return rt.current[id];
  };
  const segundos = (st) => st.baseSec + (st.segIni ? (Date.now() - st.segIni) / 1000 : 0);

  const parar = (id) => {
    const st = rt.current[id];
    if (!st) return;
    st.manual = true;
    clearTimeout(st.timer);
    clearInterval(st.interval);
    st.monitor?.disconnect();
  };

  // Liga/desliga a preparação. Ao desligar (o comando de iniciar), a medição de cada bracelete começa do zero, agora.
  const definirAguardar = useCallback((aguardar) => {
    const estava = aguardandoRef.current;
    aguardandoRef.current = !!aguardar;
    if (!estava || aguardar) return;
    const agora = Date.now();
    Object.entries(rt.current).forEach(([id, st]) => {
      st.samples = { n: 0, soma: 0, max: 0, min: 999 };
      st.baseSec = 0;
      st.caloriesAcc = 0;
      st.baseEnergy = null;
      st.zonas = [0, 0, 0, 0, 0];
      st.serie = [];
      st.balde = { inicio: agora, soma: 0, n: 0 };
      st.lastSampleAt = agora;
      const conectado = ["connected", "reconnecting"].includes(slotsRef.current.find((s) => s.id === id)?.status);
      if (conectado) iniciarRelogio(id, st);
      else st.segIni = null;
      updateSlot(id, { calories: 0, elapsedSec: 0, avg: null, max: null, min: null, zonasSeg: [0, 0, 0, 0, 0] });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Meta do cardio (gamificação) escolhida antes de começar: { tipo, alvo } ou null.
  const definirMeta = useCallback((id, meta) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, meta: meta || null } : s)));
  }, []);

  const addSlot = useCallback((slotData) => {
    const id = slotData.id || "slot_" + Date.now() + Math.random().toString(36).slice(2, 6);
    setSlots((prev) => [...prev, novoSlot(id, slotData)]);
    return id;
  }, []);

  const removeSlot = useCallback((id) => {
    parar(id);
    delete rt.current[id];
    setSlots((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const iniciarRelogio = (id, st) => {
    clearInterval(st.interval);
    st.segIni = Date.now();
    st.interval = setInterval(() => updateSlot(id, { elapsedSec: Math.round(segundos(st)) }), 1000);
  };
  const pararRelogio = (st) => {
    clearInterval(st.interval);
    st.baseSec = segundos(st);
    st.segIni = null;
  };

  const aoLeitura = useCallback(
    (id, st, e) => {
      const { heartRate, energyExpended } = e.detail;
      const slot = slotsRef.current.find((s) => s.id === id);
      const perfil = slot?.profile || {};
      const maxHR = Number(perfil.fcMax) || estimateMaxHR(perfil.age);
      const now = Date.now();
      if (aguardandoRef.current) {
        // Preparação: só o batimento ao vivo, para conferir o sinal. Nada entra na medição.
        st.lastSampleAt = now;
        updateSlot(id, { bpm: heartRate, ts: now, zone: getHRZone(heartRate, maxHR) });
        return;
      }
      const sm = st.samples;
      sm.n += 1;
      sm.soma += heartRate;
      sm.max = Math.max(sm.max, heartRate);
      sm.min = Math.min(sm.min, heartRate);

      somarNaZona(st.zonas, heartRate, maxHR, Math.min((now - st.lastSampleAt) / 1000, 10));
      st.balde.soma += heartRate;
      st.balde.n += 1;
      if (now - st.balde.inicio >= 10000 && st.serie.length < 360) {
        st.serie.push(Math.round(st.balde.soma / st.balde.n));
        st.balde = { inicio: now, soma: 0, n: 0 };
      }

      if (energyExpended != null) {
        if (st.baseEnergy == null) st.baseEnergy = energyExpended;
        st.caloriesAcc = kJtoKcal(energyExpended - st.baseEnergy);
      } else {
        st.caloriesAcc += caloriesPerMinute({ bpm: heartRate, weightKg: perfil.weightKg, age: perfil.age, gender: perfil.gender }) * ((now - st.lastSampleAt) / 60000);
      }
      st.lastSampleAt = now;

      updateSlot(id, {
        bpm: heartRate,
        ts: now,
        calories: Math.round(st.caloriesAcc),
        avg: Math.round(sm.soma / sm.n),
        max: sm.max,
        min: sm.min,
        zone: getHRZone(heartRate, maxHR),
        zonasSeg: st.zonas.slice(),
      });
    },
    [updateSlot]
  );

  // Uma volta ao mesmo bracelete, sem abrir a lista do Bluetooth. Devolve true se voltou a medir.
  const voltar = useCallback(
    async (id, st, monitor) => {
      if (st.manual || st.monitor !== monitor || st.voltando) return false;
      st.voltando = true;
      try {
        await monitor.reconnect();
        if (st.manual || st.monitor !== monitor) return false;
        st.lastSampleAt = Date.now();
        if (!aguardandoRef.current && !st.segIni) iniciarRelogio(id, st); // depois de desistir, o relógio estava parado
        updateSlot(id, { status: "connected", error: null });
        return true;
      } catch {
        return false;
      } finally {
        st.voltando = false;
      }
    },
    [updateSlot]
  );

  const tentarReconectar = useCallback(
    (id, st, monitor, tentativa) => {
      if (st.manual || st.monitor !== monitor) return;
      if (tentativa > TENTATIVAS_RECONEXAO) {
        pararRelogio(st);
        updateSlot(id, { status: "idle", bpm: null, error: "Bracelete sem sinal. Toque em Reconectar para retomar." });
        return;
      }
      clearTimeout(st.timer);
      st.timer = setTimeout(async () => {
        if (!(await voltar(id, st, monitor))) tentarReconectar(id, st, monitor, tentativa + 1);
      }, ESPERA_RECONEXAO_MS);
    },
    [updateSlot, voltar]
  );

  // Bracelete que caiu: volta ao mesmo aparelho já na hora (sem esperar a próxima tentativa e sem abrir a lista).
  // Se não voltar, segue tentando sozinho; sem aparelho guardado, abre a lista do Bluetooth.
  const reconectarSlot = useCallback(
    async (id) => {
      const st = rt.current[id];
      const monitor = st?.monitor;
      if (!monitor?.temAparelho) return connectSlotRef.current(id);
      clearTimeout(st.timer);
      st.manual = false;
      updateSlot(id, { status: "reconnecting", error: null });
      if (!(await voltar(id, st, monitor))) tentarReconectar(id, st, monitor, 1);
      return undefined;
    },
    [tentarReconectar, updateSlot, voltar]
  );

  // Braceletes que já estão ligados a outro participante: escolher um deles de novo derrubaria os dois.
  const idsEmUso = (exceto) =>
    Object.entries(rt.current)
      .filter(([k, s]) => k !== exceto && s.monitor?.deviceId && ["connected", "reconnecting"].includes(slotsRef.current.find((x) => x.id === k)?.status))
      .map(([, s]) => s.monitor.deviceId);

  // Conectar escolhendo o bracelete na lista (ou trocar o bracelete depois de uma queda: o que já foi medido continua).
  const connectSlot = useCallback(
    async (id) => {
      const st = estado(id);
      st.manual = false;
      updateSlot(id, { status: "connecting", error: null });
      try {
        st.monitor?.disconnect();
        const monitor = new HeartRateMonitor();
        st.monitor = monitor;
        st.lastSampleAt = Date.now();
        monitor.addEventListener("heartrate", (e) => aoLeitura(id, st, e));
        monitor.addEventListener("battery", (e) => updateSlot(id, { battery: e.detail.level }));
        monitor.addEventListener("disconnected", () => {
          if (st.manual || st.monitor !== monitor) return;
          updateSlot(id, { status: "reconnecting" });
          tentarReconectar(id, st, monitor, 1);
        });
        const { name } = await monitor.connect({ emUso: idsEmUso(id) });
        updateSlot(id, { status: "connected", deviceName: name, error: null });
        if (!aguardandoRef.current) iniciarRelogio(id, st);
      } catch (err) {
        // Com medição guardada o slot continua na lista dos que medem (volta a "idle"), só com o aviso do que houve.
        const status = st.samples.n ? "idle" : "error";
        if (err.name === "NotFoundError") updateSlot(id, { status: "idle" });
        else updateSlot(id, { status, error: err.message });
      }
    },
    [aoLeitura, tentarReconectar, updateSlot]
  );
  const connectSlotRef = useRef(connectSlot);
  connectSlotRef.current = connectSlot;

  // Resumo da medição de um bracelete (ou null se não mediu nada).
  const resumoDoSlot = useCallback((id) => {
    const st = rt.current[id];
    const slot = slotsRef.current.find((s) => s.id === id);
    if (!st || !slot || !st.samples.n) return null;
    const perfil = slot.profile || {};
    return {
      deviceName: slot.deviceName,
      avgBpm: Math.round(st.samples.soma / st.samples.n),
      maxBpm: st.samples.max,
      minBpm: st.samples.min,
      calories: Math.round(st.caloriesAcc),
      durationSec: Math.round(segundos(st)),
      fcMax: Number(perfil.fcMax) || estimateMaxHR(perfil.age),
      zonasSeg: st.zonas.map((v) => Math.round(v)),
      serie: st.serie.slice(),
    };
  }, []);

  // Encerra a medição: desconecta, devolve o resumo e deixa o bracelete pronto para uma medição nova.
  const finalizarSlot = useCallback(
    (id) => {
      const resumo = resumoDoSlot(id);
      parar(id);
      delete rt.current[id];
      updateSlot(id, { status: "idle", bpm: null, ts: null, calories: 0, elapsedSec: 0, avg: null, max: null, min: null, zone: null, zonasSeg: [0, 0, 0, 0, 0], error: null });
      return resumo;
    },
    [resumoDoSlot, updateSlot]
  );

  const limparTudo = useCallback(() => {
    Object.keys(rt.current).forEach(parar);
    rt.current = {};
    setSlots([]);
  }, []);

  useEffect(
    () => () => {
      Object.keys(rt.current).forEach(parar);
    },
    []
  );

  return { supported, slots, addSlot, removeSlot, definirMeta, definirAguardar, connectSlot, reconectarSlot, finalizarSlot, resumoDoSlot, limparTudo };
}
