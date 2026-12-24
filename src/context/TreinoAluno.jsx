import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useHeartRateMonitor } from "../hooks/useHeartRateMonitor";
import { useToast } from "../components/Toast";
import { apiGet, apiPost } from "../lib/api";
import { manterTelaAcesa } from "../lib/telaAcesa";
import { aCadaComAbaVisivel } from "../lib/relogioVisivel";
import { entrarNaSala } from "../lib/salaAoVivo";
import { estimateMaxHR, getHRZone } from "../lib/calorieCalc";
import { calcularXP, nivelDoXP, xpAoVivo } from "../lib/gamificacao";
import { avaliarMeta, META_XP } from "../lib/metas";
import { somarNaZona } from "../lib/aoVivo";
import { demoAluno, demoAulaAtiva } from "../lib/demoData";

// O treino do aluno vive aqui, acima das telas: bracelete, sala da aula e cronômetro continuam ligados
// quando ele troca de menu ou abre o treino de musculação. Só termina quando ele finaliza, ou quando o
// personal finaliza a aula (aí a sessão é gravada sozinha).
const Ctx = createContext(null);
export const useTreinoAluno = () => useContext(Ctx);

const POLL_ATIVA_MS = 8000; // dentro da aula: a cada 8 s (o fim da aula grava a sessão logo)
const POLL_PREPARO_MS = 4000; // esperando o personal iniciar a aula: a cada 4 s (o relógio começa logo depois do comando)
const POLL_OCIOSO_MS = 60000; // fora dela: a cada minuto

// `atendimento` ({ alunoId, aluno }): o personal está atendendo o aluno presencialmente e liga o bracelete DELE no celular do
// personal. Vale o mesmo treino com bracelete do app do aluno (conectar, acompanhar, gravar), mas sem aula ao vivo, sem sala e
// gravando a medição em nome do aluno atendido.
// `somenteAtendimento`: o contexto fica montado acima das telas do personal (a central do atendimento e o treino em tela
// cheia), para o bracelete conectado numa continuar ligado na outra. Fora de um atendimento ele fica parado, e ao sair do
// atendimento (ou trocar de aluno) solta o bracelete.
export function TreinoAlunoProvider({ children, atendimento = null, somenteAtendimento = false }) {
  const { isDemo, profile } = useAuth();
  const toast = useToast();
  const aluno = atendimento ? atendimento.aluno : somenteAtendimento ? null : isDemo ? demoAluno : profile?.aluno;
  const hr = useHeartRateMonitor({ weightKg: aluno?.pesoKg, age: aluno?.idade, gender: aluno?.genero, fcMax: aluno?.fcMax });

  const [aulaAtiva, setAulaAtiva] = useState(isDemo ? demoAulaAtiva : null);
  const [sala, setSala] = useState(null); // { aulaId, titulo, code, meta }
  const [metaEscolhida, setMetaEscolhida] = useState(null); // meta do cardio individual, escolhida antes do play: { tipo, alvo }
  const gam = aluno?.gamificacao !== false; // metas fazem parte da gamificação: o personal liga ou desliga para cada aluno
  const metaAtual = gam ? (sala ? sala.meta || null : metaEscolhida) : null; // dentro da aula vale a meta da aula
  const salaRef = useRef(null); // { enviar, sair }
  const salaInfoRef = useRef(null);
  const [resultado, setResultado] = useState(null);
  const [finalizando, setFinalizando] = useState(false);
  const [versao, setVersao] = useState(0); // muda ao fim de cada treino: o histórico recarrega
  const [entrando, setEntrando] = useState(false);

  // ---- demonstração: bracelete simulado ----
  const [demo, setDemo] = useState(null); // { bpm, calories, elapsedSec, zonasSeg } enquanto "treina"
  const demoRef = useRef(null);
  useEffect(() => {
    if (!isDemo || !demo) return undefined;
    const t = setInterval(() => {
      const d = demoRef.current;
      if (!d) return; // o treino acabou de ser encerrado: o efeito limpa este relógio logo em seguida
      if (d.esperando) {
        // Preparação: o batimento aparece, mas nada é contado.
        demoRef.current = { ...d, bpm: Math.round(112 + Math.sin(Date.now() / 3000) * 6) };
        setDemo(demoRef.current);
        return;
      }
      const seg = d.elapsedSec + 1;
      const bpm = Math.round(138 + Math.sin(seg / 6) * 22 + Math.sin(seg / 2.3) * 4);
      const fc = aluno?.fcMax || estimateMaxHR(aluno?.idade);
      const zonasSeg = somarNaZona(d.zonasSeg.slice(), bpm, fc, 1);
      demoRef.current = { bpm, elapsedSec: seg, calories: Math.round(seg * 0.17), zonasSeg };
      setDemo(demoRef.current);
    }, 1000);
    return () => clearInterval(t);
  }, [isDemo, !!demo, aluno?.fcMax, aluno?.idade]); // eslint-disable-line react-hooks/exhaustive-deps

  const maxHR = Number(aluno?.fcMax) || estimateMaxHR(aluno?.idade);
  const fonte = isDemo
    ? { status: demo ? "connected" : "idle", aguardando: !!demo?.esperando, bpm: demo?.bpm ?? null, calories: demo?.calories ?? 0, elapsedSec: demo?.elapsedSec ?? 0, zonasSeg: demo?.zonasSeg || [0, 0, 0, 0, 0], battery: demo ? 84 : null, deviceName: demo ? "Bracelete de demonstração" : null, temDados: !!demo, error: null }
    : { status: hr.status, aguardando: hr.aguardando, bpm: hr.bpm, calories: hr.calories, elapsedSec: hr.elapsedSec, zonasSeg: hr.zonasSeg, battery: hr.battery, deviceName: hr.deviceName, temDados: hr.temDados, error: hr.error };
  const xpLive = xpAoVivo({ zonasSeg: fonte.zonasSeg, elapsedSec: fonte.elapsedSec, naAula: !!sala });
  const treino = {
    ...fonte,
    supported: isDemo ? true : hr.supported,
    maxHR,
    pct: fonte.bpm ? fonte.bpm / maxHR : 0,
    zone: getHRZone(fonte.bpm, maxHR),
    ...xpLive,
  };
  const noAr = fonte.status !== "idle" || fonte.temDados; // treino em andamento (ligado, reconectando ou pausado)

  // ---- a aula do personal: pergunta se continua aberta ----
  const finalizarRef = useRef(null);
  const atualizar = useCallback(async () => {
    if (isDemo || atendimento) return;
    try {
      const r = await apiGet("/api/aulas?ativa=1");
      setAulaAtiva(r.ativa);
      // O personal finalizou a aula (ou abriu outra): grava a sessão do aluno e encerra.
      const s = salaInfoRef.current;
      if (s && (!r.ativa || r.ativa.id !== s.aulaId)) finalizarRef.current?.({ porAula: true });
    } catch {
      /* sem rede: tenta no próximo ciclo */
    }
  }, [isDemo, atendimento]);

  useEffect(() => {
    if (isDemo || atendimento || !aluno?.id) return undefined;
    atualizar();
    const parar = aCadaComAbaVisivel(atualizar, sala ? (fonte.aguardando ? POLL_PREPARO_MS : POLL_ATIVA_MS) : POLL_OCIOSO_MS);
    const aoVoltar = () => document.visibilityState === "visible" && atualizar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      parar();
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [isDemo, aluno?.id, sala, fonte.aguardando, atualizar]);

  // ---- cada leitura vai para a sala (quando o aluno está numa aula) ----
  const ultimoEnvio = useRef(0);
  useEffect(() => {
    if (isDemo || hr.status !== "connected" || !salaRef.current) return;
    const agora = Date.now();
    if (agora - ultimoEnvio.current < 900) return;
    ultimoEnvio.current = agora;
    salaRef.current.enviar({ bpm: hr.bpm, calorias: hr.calories, elapsedSec: hr.elapsedSec, battery: hr.battery, fonte: "bluetooth" });
  }, [isDemo, hr.bpm, hr.status, hr.calories, hr.elapsedSec, hr.battery]);

  // ---- tela acesa e aviso antes de fechar enquanto o treino está no ar ----
  useEffect(() => {
    if (!noAr) return undefined;
    const soltarTela = manterTelaAcesa(); // Wake Lock, ou o vídeo mudo onde ele não existe (Bluefy no iPhone)
    const aviso = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    if (!isDemo) window.addEventListener("beforeunload", aviso);
    return () => {
      window.removeEventListener("beforeunload", aviso);
      soltarTela();
    };
  }, [noAr, isDemo]);

  // ---- ações ----
  // `aguardar`: conecta o bracelete em preparação (mostra o batimento, mas o tempo e os pontos só contam em `comecarTreino`).
  const iniciarTreino = useCallback(async ({ aguardar = false } = {}) => {
    if (isDemo) {
      demoRef.current = { bpm: 110, elapsedSec: 0, calories: 0, zonasSeg: [0, 0, 0, 0, 0], esperando: aguardar === true };
      setDemo(demoRef.current);
      return;
    }
    await hr.connect({ aguardar: aguardar === true });
  }, [isDemo, hr]);
  const prepararTreino = useCallback(() => iniciarTreino({ aguardar: true }), [iniciarTreino]);

  // O comando de começar do aluno (treino individual) ou a entrada dele numa aula que já está rolando.
  const comecarTreino = useCallback(() => {
    if (isDemo) {
      demoRef.current = { ...(demoRef.current || { bpm: 110 }), esperando: false, elapsedSec: 0, calories: 0, zonasSeg: [0, 0, 0, 0, 0] };
      setDemo(demoRef.current);
      return;
    }
    hr.comecar();
  }, [isDemo, hr]);

  // Volta ao mesmo bracelete (sem abrir a lista do Bluetooth); `trocarBracelete` abre a lista para escolher outro.
  const retomarTreino = useCallback(async () => {
    if (!isDemo) await hr.reconectar();
  }, [isDemo, hr]);
  const trocarBracelete = useCallback(async () => {
    if (!isDemo) await hr.connect({ manterDados: true });
  }, [isDemo, hr]);

  const sairDaSala = useCallback(async () => {
    const s = salaRef.current;
    salaRef.current = null;
    salaInfoRef.current = null;
    setSala(null);
    await s?.sair?.();
  }, []);

  // Desiste da preparação: solta o bracelete e sai da sala, sem registrar nada.
  const cancelarPreparo = useCallback(async () => {
    await sairDaSala();
    if (isDemo) {
      demoRef.current = null;
      setDemo(null);
    } else {
      hr.disconnect();
      hr.resetar();
    }
  }, [isDemo, hr, sairDaSala]);

  // Saiu do atendimento (ou passou para outro aluno): o bracelete e a medição daquele aluno saem junto.
  const soltarRef = useRef(null);
  soltarRef.current = cancelarPreparo;
  const chaveAtendimento = somenteAtendimento ? atendimento?.alunoId || null : null;
  useEffect(() => {
    if (!somenteAtendimento) return undefined;
    return () => {
      soltarRef.current?.();
    };
  }, [somenteAtendimento, chaveAtendimento]);

  const esperavaInicio = useRef(false); // entrou na sala antes da aula começar: o relógio dele começa sozinho no comando do personal

  const entrarNaAula = useCallback(async () => {
    if (!aulaAtiva || !aluno) return false;
    setEntrando(true);
    try {
      if (isDemo) {
        salaRef.current = { enviar() {}, sair: async () => {} };
      } else if (aulaAtiva.roomCode) {
        salaRef.current = await entrarNaSala({ treinadorId: aluno.treinadorId, codigo: aulaAtiva.roomCode, alunoId: aluno.id, nome: aluno.nome, fcMax: aluno.fcMax || estimateMaxHR(aluno.idade), criadaEm: aulaAtiva.iniciadaEm ? Date.parse(aulaAtiva.iniciadaEm) : undefined });
      } else {
        salaRef.current = { enviar() {}, sair: async () => {} }; // aula sem sala: a sessão ainda conta na aula
      }
      salaInfoRef.current = { aulaId: aulaAtiva.id, titulo: aulaAtiva.titulo, code: aulaAtiva.roomCode, meta: aulaAtiva.meta || null };
      setSala(salaInfoRef.current);
      toast("Você entrou na aula.", "ok");
      esperavaInicio.current = !aulaAtiva.comecouEm;
      // Em preparação: confere o bracelete e o sinal; o tempo só conta depois do comando de iniciar.
      if (!noAr) await iniciarTreino({ aguardar: true });
      return true;
    } catch (err) {
      salaRef.current = null;
      toast(err.message || "Não foi possível entrar na aula.");
      return false;
    } finally {
      setEntrando(false);
    }
  }, [aulaAtiva, aluno, isDemo, noAr, iniciarTreino, toast]);

  // O personal deu o comando: quem estava esperando na sala começa a contar agora.
  useEffect(() => {
    if (!sala || !fonte.aguardando || !esperavaInicio.current) return;
    if (aulaAtiva?.id === sala.aulaId && aulaAtiva.comecouEm) {
      esperavaInicio.current = false;
      comecarTreino();
    }
  }, [sala, fonte.aguardando, aulaAtiva, comecarTreino]);

  // Finaliza: grava a sessão (com a aula, se estiver numa), calcula o XP e mostra o resultado.
  // Se não conseguir gravar, a medição fica guardada (pausada) para tentar de novo.
  const finalizarTreino = useCallback(
    // treinoSessaoId: o treino de musculação ao qual a medição pertence (o bracelete ligado dentro do treino).
    // semResultado: quem chama mostra o resultado na própria tela (o resumo do treino), então não abre a folha de resultado.
    async ({ porAula = false, descartar = false, treinoSessaoId = null, semResultado = false } = {}) => {
      if (finalizando) return null;
      setFinalizando(true);
      try {
        const info = salaInfoRef.current;
        const resumo = isDemo
          ? { deviceName: "Demonstração", avgBpm: 142, maxBpm: 171, minBpm: 101, calories: demoRef.current?.calories || 0, durationSec: demoRef.current?.elapsedSec || 0, fcMax: maxHR, zonasSeg: (demoRef.current?.zonasSeg || [0, 0, 0, 0, 0]).map(Math.round), serie: [] }
          : hr.getSummary();
        if (!isDemo) hr.disconnect();

        // Finalizar sem registrar (foi sem querer): sai da sala e zera a medição, sem gravar nada.
        if (descartar) {
          await sairDaSala();
          if (isDemo) {
            demoRef.current = null;
            setDemo(null);
          } else {
            hr.resetar();
          }
          setMetaEscolhida(null);
          setResultado(null);
          toast("Treino descartado: nada foi registrado.", "ok");
          return { descartado: true };
        }

        let descartadaPelaAula = false;
        let xpAntes = null;
        let ganho = xpAoVivo({ zonasSeg: resumo.zonasSeg, elapsedSec: resumo.durationSec, naAula: !!info }).xp;
        let aulaId = info?.aulaId || null;
        // Meta: dentro da aula vale a da aula (o servidor confere); fora dela, a escolhida antes de começar.
        const metaDaSessao = gam ? (info ? info.meta || null : metaEscolhida) : null;
        let metaResultado = metaDaSessao ? avaliarMeta(metaDaSessao, { calorias: resumo.calories, zonasSeg: resumo.zonasSeg }) : null;
        let medidoXp = 0;
        if (resumo.durationSec > 0) {
          if (isDemo) {
            xpAntes = 1550 + 297;
            if (metaResultado?.atingida) ganho += META_XP;
          } else {
            xpAntes = atendimento ? null : await apiGet("/api/resumo").then(calcularXP).catch(() => null);
            try {
              const r = await apiPost("/api/hr-sessions", {
                alunoId: atendimento?.alunoId, // o personal grava em nome do aluno atendido; no app do aluno o servidor usa o login
                modo: info ? "turma" : "individual",
                aulaId: info?.aulaId,
                roomCode: info?.code,
                deviceName: resumo.deviceName,
                avgBpm: resumo.avgBpm,
                maxBpm: resumo.maxBpm,
                minBpm: resumo.minBpm,
                calorias: resumo.calories,
                duracaoSeg: resumo.durationSec,
                fcMax: resumo.fcMax,
                zonasSeg: resumo.zonasSeg,
                serie: resumo.serie,
                meta: info ? undefined : metaDaSessao || undefined,
                treinoSessaoId: treinoSessaoId || undefined,
              });
              if (r.descartada) descartadaPelaAula = true;
              ganho = r.xp ?? ganho;
              aulaId = r.aulaId || null;
              metaResultado = r.meta || null;
              medidoXp = r.medidoXp || 0;
            } catch (err) {
              toast("Não foi possível salvar o treino agora. Toque em Finalizar de novo para tentar outra vez.");
              return null;
            }
          }
        }
        await sairDaSala();
        if (isDemo) {
          demoRef.current = null;
          setDemo(null);
        } else {
          hr.resetar();
        }
        setMetaEscolhida(null);
        if (descartadaPelaAula) {
          setResultado(null);
          toast("O personal encerrou a aula sem registro: seu treino desta aula não foi salvo.");
          return { descartado: true };
        }
        const antes = xpAntes != null ? nivelDoXP(xpAntes) : null;
        const depois = xpAntes != null ? nivelDoXP(xpAntes + ganho) : null;
        const sessao = { ...resumo, xp: ganho, ...xpAoVivo({ zonasSeg: resumo.zonasSeg, elapsedSec: resumo.durationSec, naAula: !!aulaId }), meta: metaResultado, metaXp: metaResultado?.atingida ? META_XP : 0, medidoXp, treinoVinculado: !!treinoSessaoId };
        const r = { sessao, aula: info ? { id: info.aulaId, titulo: info.titulo } : null, aulaId, porAula, nivelAntes: antes, nivelDepois: depois, subiuDeNivel: !!(antes && depois && depois.numero > antes.numero), vazio: resumo.durationSec <= 0 };
        if (!semResultado) setResultado(r);
        setVersao((v) => v + 1);
        return r;
      } finally {
        setFinalizando(false);
      }
    },
    [finalizando, isDemo, atendimento, hr, maxHR, sairDaSala, toast, gam, metaEscolhida]
  );
  finalizarRef.current = finalizarTreino;

  const valor = useMemo(
    () => ({
      aluno,
      isDemo,
      atendimento: !!atendimento,
      treino,
      noAr,
      aulaAtiva,
      sala,
      naAula: !!sala,
      entrando,
      iniciarTreino,
      prepararTreino,
      comecarTreino,
      cancelarPreparo,
      retomarTreino,
      trocarBracelete,
      finalizarTreino,
      entrarNaAula,
      sairDaSala,
      finalizando,
      resultado,
      fecharResultado: () => setResultado(null),
      versao,
      atualizar,
      gam,
      meta: metaAtual,
      escolherMeta: setMetaEscolhida,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aluno, isDemo, fonte.status, fonte.aguardando, fonte.bpm, fonte.calories, fonte.elapsedSec, fonte.battery, fonte.zonasSeg, fonte.temDados, fonte.error, noAr, aulaAtiva, sala, entrando, finalizando, resultado, versao, hr.supported, metaAtual, gam]
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
