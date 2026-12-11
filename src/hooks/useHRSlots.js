import { useCallback, useEffect, useRef, useState } from "react";
import { HeartRateMonitor, isBluetoothSupported } from "../lib/bluetoothHeartRate";
import { estimateMaxHR, getHRZone, caloriesPerMinute, kJtoKcal } from "../lib/calorieCalc";
import { somarNaZona } from "../lib/aoVivo";

const TENTATIVAS_RECONEXAO = 40; // ~2 minutos tentando sozinho antes de pedir o Reconectar
const ESPERA_RECONEXAO_MS = 3000;
// Bracelete que continua "conectado" mas parou de mandar leitura (o Bluetooth do celular às vezes trava sem avisar):
// passado esse tempo sem nenhuma leitura, a conexão é derrubada e refeita sozinha.
const SEM_LEITURA_MS = 12000;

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
    clearTimeout(st.avisoTimer);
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

  // O comando de começar de um bracelete só (cardio individual): zera o que a preparação leu e passa a medir a partir de agora.
  const comecarSlot = useCallback((id) => {
    const st = rt.current[id];
    if (!st) return;
    st.aguardar = false;
    const agora = Date.now();
    st.samples = { n: 0, soma: 0, max: 0, min: 999 };
    st.baseSec = 0;
    st.caloriesAcc = 0;
    st.baseEnergy = null;
    st.zonas = [0, 0, 0, 0, 0];
    st.serie = [];
    st.balde = { inicio: agora, soma: 0, n: 0 };
    st.lastSampleAt = agora;
    const conectado = ["connected", "reconnecting"].includes(slotsRef.current.find((s) => s.id === id)?.status);
    if (conectado && !aguardandoRef.current) iniciarRelogio(id, st);
    updateSlot(id, { aguardando: false, calories: 0, elapsedSec: 0, avg: null, max: null, min: null, zonasSeg: [0, 0, 0, 0, 0] });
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
      const { heartRate, energyExpended, contactSupported, contactDetected } = e.detail;
      st.recebeu = true;
      st.lastRecvAt = Date.now();
      // Bracelete que manda 0 (ou avisa que não toca a pele) não está lendo: não entra na medição e o personal vê o motivo.
      const aviso = !heartRate || (contactSupported && !contactDetected) ? "Sem contato com a pele" : null;
      const slot = slotsRef.current.find((s) => s.id === id);
      const perfil = slot?.profile || {};
      const maxHR = Number(perfil.fcMax) || estimateMaxHR(perfil.age);
      const now = Date.now();
      if (aguardandoRef.current || st.aguardar) {
        // Preparação (da aula toda ou só deste bracelete): só o batimento ao vivo, para conferir o sinal. Nada entra na medição.
        st.lastSampleAt = now;
        updateSlot(id, { bpm: heartRate || null, ts: now, zone: heartRate ? getHRZone(heartRate, maxHR) : null, aviso });
        return;
      }
      if (!heartRate) {
        st.lastSampleAt = now;
        updateSlot(id, { bpm: null, ts: now, aviso });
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
        aviso,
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
        st.lastRecvAt = Date.now();
        if (!aguardandoRef.current && !st.aguardar && !st.segIni) iniciarRelogio(id, st); // depois de desistir, o relógio estava parado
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
  // `aguardar`: conecta em preparação (só o batimento aparece); a medição deste bracelete começa em `comecarSlot`.
  const connectSlot = useCallback(
    async (id, { aguardar = false } = {}) => {
      const st = estado(id);
      st.manual = false;
      if (aguardar === true) st.aguardar = true;
      updateSlot(id, { status: "connecting", error: null, aguardando: !!st.aguardar });
      try {
        st.monitor?.disconnect();
        const monitor = new HeartRateMonitor();
        st.monitor = monitor;
        st.lastSampleAt = Date.now();
        monitor.addEventListener("heartrate", (e) => aoLeitura(id, st, e));
        monitor.addEventListener("battery", (e) => updateSlot(id, { battery: e.detail.level }));
        monitor.addEventListener("disconnected", () => {
          if (st.manual || st.monitor !== monitor) return;
          setSlots((prev) => prev.map((x) => (x.id === id ? { ...x, status: "reconnecting", quedas: (x.quedas || 0) + 1 } : x)));
          tentarReconectar(id, st, monitor, 1);
        });
        const { name } = await monitor.connect({ emUso: idsEmUso(id) });
        updateSlot(id, { status: "connected", deviceName: name, error: null, aviso: null });
        // Conectou mas nenhuma leitura chegou: o bracelete não está transmitindo batimento (fora do pulso, transmissão desligada...).
        st.recebeu = false;
        st.lastRecvAt = Date.now();
        clearTimeout(st.avisoTimer);
        st.avisoTimer = setTimeout(() => {
          if (!st.recebeu && !st.manual && st.monitor === monitor) updateSlot(id, { aviso: "Conectado, mas sem batimento" });
        }, 8000);
        if (!aguardandoRef.current && !st.aguardar) iniciarRelogio(id, st);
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
      updateSlot(id, { status: "idle", aguardando: false, bpm: null, ts: null, calories: 0, elapsedSec: 0, avg: null, max: null, min: null, zone: null, zonasSeg: [0, 0, 0, 0, 0], error: null });
      return resumo;
    },
    [resumoDoSlot, updateSlot]
  );

  const limparTudo = useCallback(() => {
    Object.keys(rt.current).forEach(parar);
    rt.current = {};
    setSlots([]);
  }, []);

  // Vigia: bracelete "conectado" que parou de mandar leitura é derrubado e volta pelo caminho normal de reconexão.
  useEffect(() => {
    const vigiar = () => {
      const agora = Date.now();
      Object.entries(rt.current).forEach(([id, st]) => {
        const slot = slotsRef.current.find((s) => s.id === id);
        if (!st.monitor || st.manual || st.voltando || slot?.status !== "connected" || !st.recebeu) return;
        if (agora - (st.lastRecvAt || agora) < SEM_LEITURA_MS) return;
        const monitor = st.monitor;
        updateSlot(id, { status: "reconnecting", error: null, travou: (slot.travou || 0) + 1 });
        try { monitor.derrubar(); } catch { /* já estava caído */ }
        tentarReconectar(id, st, monitor, 1);
      });
    };
    const t = setInterval(vigiar, 4000);
    // Ao voltar para o app (tela desligada, outra aba), confere na hora.
    const aoVoltar = () => document.visibilityState === "visible" && vigiar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [tentarReconectar, updateSlot]);

  // Voltou para o app depois de um tempo fora (outro app, tela apagada) e algum bracelete desistiu de reconectar:
  // tenta de novo na hora, sem esperar o toque em Reconectar. O aparelho já foi autorizado, então não abre a lista.
  useEffect(() => {
    const retomar = () => {
      if (document.visibilityState !== "visible") return;
      Object.entries(rt.current).forEach(([id, st]) => {
        const slot = slotsRef.current.find((s) => s.id === id);
        if (!st.monitor?.temAparelho || st.manual || st.voltando || slot?.status !== "idle" || !slot?.error) return;
        reconectarSlot(id);
      });
    };
    document.addEventListener("visibilitychange", retomar);
    return () => document.removeEventListener("visibilitychange", retomar);
  }, [reconectarSlot]);

  useEffect(
    () => () => {
      Object.keys(rt.current).forEach(parar);
    },
    []
  );

  return { supported, slots, addSlot, removeSlot, definirMeta, definirAguardar, comecarSlot, connectSlot, reconectarSlot, finalizarSlot, resumoDoSlot, limparTudo };
}
