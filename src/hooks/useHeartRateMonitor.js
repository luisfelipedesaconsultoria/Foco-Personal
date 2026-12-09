import { useCallback, useEffect, useRef, useState } from "react";
import { HeartRateMonitor, isBluetoothSupported } from "../lib/bluetoothHeartRate";
import { estimateMaxHR, getHRZone, caloriesPerMinute, kJtoKcal } from "../lib/calorieCalc";
import { somarNaZona } from "../lib/aoVivo";

const TENTATIVAS_RECONEXAO = 12;
const ESPERA_RECONEXAO_MS = 3000;

// `fcMax`: FC máxima definida pelo personal; sem ela vale 208 - 0,7 x idade.
// Além de média, máxima e calorias, guarda o tempo em cada zona (Z1 a Z5) e a curva da FC (um ponto a cada 10 s).
// Se o bracelete cair, tenta voltar sozinho (12 vezes, de 3 em 3 s) sem perder o que já foi medido.
// `reconectar` volta ao mesmo bracelete na hora, sem abrir a lista do Bluetooth; `connect({ manterDados: true })` troca de bracelete.
export function useHeartRateMonitor({ weightKg, age, gender, fcMax }) {
  const supported = isBluetoothSupported();
  const [status, setStatus] = useState("idle"); // idle | connecting | connected | reconnecting | error
  const [deviceName, setDeviceName] = useState(null);
  const [bpm, setBpm] = useState(null);
  const [battery, setBattery] = useState(null);
  const [calories, setCalories] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({ avg: null, max: null, min: null });
  const [zonasSeg, setZonasSeg] = useState([0, 0, 0, 0, 0]);
  const [temDados, setTemDados] = useState(false); // há medição que ainda não foi finalizada
  // Sala de preparação: o bracelete está ligado e lendo (para conferir sinal e bateria), mas o tempo, os pontos e as calorias
  // só passam a contar depois de `comecar()`.
  const [aguardando, setAguardando] = useState(false);
  const contandoRef = useRef(true);
  const statusRef = useRef("idle");
  statusRef.current = status;

  const monitorRef = useRef(null);
  const samplesRef = useRef({ n: 0, soma: 0, max: 0, min: 999 });
  const baseSecRef = useRef(0); // segundos medidos antes da conexão atual (pausas não contam)
  const segIniRef = useRef(null);
  const lastSampleAtRef = useRef(null);
  const caloriesAccRef = useRef(0);
  const baseEnergyRef = useRef(null);
  const intervalRef = useRef(null);
  const zonasRef = useRef([0, 0, 0, 0, 0]);
  const serieRef = useRef([]);
  const baldeRef = useRef({ inicio: 0, soma: 0, n: 0 });
  const manualRef = useRef(false); // desconexão pedida pela pessoa: não tenta reconectar
  const reconexaoRef = useRef(null);
  const deviceNameRef = useRef(null);

  const maxHR = Number(fcMax) || estimateMaxHR(age);
  const zone = getHRZone(bpm, maxHR);
  // As leituras chegam de um evento antigo: ele lê o perfil mais recente por aqui.
  const perfilRef = useRef({});
  perfilRef.current = { weightKg, age, gender, maxHR };

  const segundos = () => baseSecRef.current + (segIniRef.current ? (Date.now() - segIniRef.current) / 1000 : 0);

  const resetar = useCallback(() => {
    contandoRef.current = true;
    setAguardando(false);
    clearInterval(intervalRef.current);
    clearTimeout(reconexaoRef.current);
    samplesRef.current = { n: 0, soma: 0, max: 0, min: 999 };
    baseSecRef.current = 0;
    segIniRef.current = null;
    caloriesAccRef.current = 0;
    baseEnergyRef.current = null;
    zonasRef.current = [0, 0, 0, 0, 0];
    serieRef.current = [];
    baldeRef.current = { inicio: Date.now(), soma: 0, n: 0 };
    setBpm(null);
    setCalories(0);
    setElapsedSec(0);
    setStats({ avg: null, max: null, min: null });
    setZonasSeg([0, 0, 0, 0, 0]);
    setBattery(null);
    setTemDados(false);
  }, []);

  const iniciarRelogio = () => {
    clearInterval(intervalRef.current);
    segIniRef.current = Date.now();
    intervalRef.current = setInterval(() => setElapsedSec(Math.round(segundos())), 1000);
  };
  const pararRelogio = () => {
    clearInterval(intervalRef.current);
    baseSecRef.current = segundos();
    segIniRef.current = null;
  };

  const aoLeitura = useCallback((e) => {
    const { heartRate, energyExpended } = e.detail;
    const { weightKg: peso, age: idade, gender: genero, maxHR: fc } = perfilRef.current;
    const now = Date.now();
    if (!contandoRef.current) {
      // Preparação: só mostra o batimento; nada é medido nem guardado.
      setBpm(heartRate);
      lastSampleAtRef.current = now;
      return;
    }
    const s = samplesRef.current;
    s.n += 1;
    s.soma += heartRate;
    s.max = Math.max(s.max, heartRate);
    s.min = Math.min(s.min, heartRate);
    setBpm(heartRate);
    setTemDados(true);

    // Tempo em cada zona (abaixo de 50% da FC máxima não conta) e curva da FC a cada 10 s.
    const dt = Math.min((now - lastSampleAtRef.current) / 1000, 10);
    somarNaZona(zonasRef.current, heartRate, fc, dt);
    setZonasSeg(zonasRef.current.slice());
    const balde = baldeRef.current;
    balde.soma += heartRate;
    balde.n += 1;
    if (now - balde.inicio >= 10000 && serieRef.current.length < 360) {
      serieRef.current.push(Math.round(balde.soma / balde.n));
      baldeRef.current = { inicio: now, soma: 0, n: 0 };
    }

    if (energyExpended != null) {
      if (baseEnergyRef.current == null) baseEnergyRef.current = energyExpended;
      caloriesAccRef.current = kJtoKcal(energyExpended - baseEnergyRef.current);
    } else {
      caloriesAccRef.current += caloriesPerMinute({ bpm: heartRate, weightKg: peso, age: idade, gender: genero }) * ((now - lastSampleAtRef.current) / 60000);
    }
    lastSampleAtRef.current = now;
    setCalories(Math.round(caloriesAccRef.current));
    setStats({ avg: Math.round(s.soma / s.n), max: s.max, min: s.min });
  }, []);

  const tentarReconectar = useCallback((monitor, tentativa) => {
    if (manualRef.current || monitorRef.current !== monitor) return;
    if (tentativa > TENTATIVAS_RECONEXAO) {
      pararRelogio();
      setStatus("idle"); // sobrou o que já foi medido: a pessoa reconecta, troca de bracelete ou finaliza
      return;
    }
    reconexaoRef.current = setTimeout(async () => {
      if (manualRef.current || monitorRef.current !== monitor) return;
      try {
        await monitor.reconnect();
        lastSampleAtRef.current = Date.now();
        if (contandoRef.current && !segIniRef.current) iniciarRelogio(); // depois de desistir, o relógio estava parado
        setError(null);
        setStatus("connected");
      } catch {
        tentarReconectar(monitor, tentativa + 1);
      }
    }, ESPERA_RECONEXAO_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // `manterDados`: retoma a medição depois de uma queda, escolhendo o bracelete de novo, sem zerar nada.
  // `aguardar`: conecta em preparação (sem contar nada) até alguém chamar `comecar()`.
  const connect = useCallback(
    async ({ manterDados = false, aguardar = false } = {}) => {
      setStatus("connecting");
      setError(null);
      manualRef.current = false;
      try {
        monitorRef.current?.disconnect();
        const monitor = new HeartRateMonitor();
        monitorRef.current = monitor;
        if (!manterDados) resetar();
        if (aguardar) {
          contandoRef.current = false;
          setAguardando(true);
        }
        lastSampleAtRef.current = Date.now();

        monitor.addEventListener("heartrate", aoLeitura);
        monitor.addEventListener("battery", (e) => setBattery(e.detail.level));
        monitor.addEventListener("disconnected", () => {
          if (manualRef.current || monitorRef.current !== monitor) return;
          setStatus("reconnecting");
          tentarReconectar(monitor, 1);
        });

        const { name } = await monitor.connect();
        deviceNameRef.current = name;
        setDeviceName(name);
        setStatus("connected");
        if (contandoRef.current) iniciarRelogio();
      } catch (err) {
        if (err.name === "NotFoundError") {
          setStatus("idle");
        } else {
          setStatus("error");
          setError(err.message);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aoLeitura, resetar, tentarReconectar]
  );

  // O comando de começar: zera o que a preparação possa ter lido e passa a contar tempo, zonas e calorias a partir de agora.
  const comecar = useCallback(() => {
    contandoRef.current = true;
    setAguardando(false);
    samplesRef.current = { n: 0, soma: 0, max: 0, min: 999 };
    baseSecRef.current = 0;
    caloriesAccRef.current = 0;
    baseEnergyRef.current = null;
    zonasRef.current = [0, 0, 0, 0, 0];
    serieRef.current = [];
    baldeRef.current = { inicio: Date.now(), soma: 0, n: 0 };
    lastSampleAtRef.current = Date.now();
    setCalories(0);
    setElapsedSec(0);
    setStats({ avg: null, max: null, min: null });
    setZonasSeg([0, 0, 0, 0, 0]);
    setTemDados(true);
    if (["connected", "reconnecting"].includes(statusRef.current)) iniciarRelogio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Volta ao mesmo bracelete já (sem esperar a próxima tentativa e sem abrir a lista). Sem bracelete guardado, abre a lista.
  const reconectar = useCallback(async () => {
    const monitor = monitorRef.current;
    if (!monitor?.temAparelho) return connect({ manterDados: true });
    clearTimeout(reconexaoRef.current);
    manualRef.current = false;
    setStatus("reconnecting");
    try {
      await monitor.reconnect();
      lastSampleAtRef.current = Date.now();
      if (contandoRef.current && !segIniRef.current) iniciarRelogio();
      setError(null);
      setStatus("connected");
    } catch {
      tentarReconectar(monitor, 1);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connect, tentarReconectar]);

  const getSummary = useCallback(() => {
    const s = samplesRef.current;
    return {
      deviceName: deviceNameRef.current,
      avgBpm: s.n ? Math.round(s.soma / s.n) : null,
      maxBpm: s.n ? s.max : null,
      minBpm: s.n ? s.min : null,
      calories: Math.round(caloriesAccRef.current),
      durationSec: Math.round(segundos()),
      fcMax: perfilRef.current.maxHR,
      zonasSeg: zonasRef.current.map((v) => Math.round(v)),
      serie: serieRef.current.slice(),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disconnect = useCallback(() => {
    manualRef.current = true;
    clearTimeout(reconexaoRef.current);
    monitorRef.current?.disconnect();
    pararRelogio();
    setElapsedSec(Math.round(baseSecRef.current));
    setStatus("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      manualRef.current = true;
      clearTimeout(reconexaoRef.current);
      monitorRef.current?.disconnect();
      clearInterval(intervalRef.current);
    },
    []
  );

  return { supported, status, deviceName, bpm, battery, calories, elapsedSec, error, zone, maxHR, stats, zonasSeg, temDados, aguardando, comecar, connect, reconectar, disconnect, resetar, getSummary };
}
