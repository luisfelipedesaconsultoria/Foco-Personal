import { useCallback, useEffect, useRef, useState } from "react";
import { HeartRateMonitor, isBluetoothSupported } from "../lib/bluetoothHeartRate";
import { estimateMaxHR, getHRZone, caloriesPerMinute, kJtoKcal } from "../lib/calorieCalc";
import { somarNaZona } from "../lib/aoVivo";

const TENTATIVAS_RECONEXAO = 8;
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

  const tentarReconectar = useCallback(
    (id, st, monitor, tentativa) => {
      if (st.manual || st.monitor !== monitor) return;
      if (tentativa > TENTATIVAS_RECONEXAO) {
        pararRelogio(st);
        updateSlot(id, { status: "idle", bpm: null, error: "Bracelete sem sinal. Toque em Conectar para retomar." });
        return;
      }
      st.timer = setTimeout(async () => {
        if (st.manual || st.monitor !== monitor) return;
        try {
          await monitor.reconnect();
          st.lastSampleAt = Date.now();
          updateSlot(id, { status: "connected", error: null });
        } catch {
          tentarReconectar(id, st, monitor, tentativa + 1);
        }
      }, ESPERA_RECONEXAO_MS);
    },
    [updateSlot]
  );

  // Conectar (ou retomar depois de uma queda: o que já foi medido continua).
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
        const { name } = await monitor.connect();
        updateSlot(id, { status: "connected", deviceName: name });
        iniciarRelogio(id, st);
      } catch (err) {
        if (err.name === "NotFoundError") updateSlot(id, { status: "idle" });
        else updateSlot(id, { status: "error", error: err.message });
      }
    },
    [aoLeitura, tentarReconectar, updateSlot]
  );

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

  return { supported, slots, addSlot, removeSlot, connectSlot, finalizarSlot, resumoDoSlot, limparTudo };
}
