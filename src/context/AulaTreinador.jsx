import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useHRSlots } from "../hooks/useHRSlots";
import { useToast } from "../components/Toast";
import { apiGet, apiPost } from "../lib/api";
import { generateRoomCode, criarSala, observarSala, encerrarSala, removerParticipante } from "../lib/salaAoVivo";
import { classificar, interpretar, somarNaZona, totaisDaTurma } from "../lib/aoVivo";
import { estimateMaxHR } from "../lib/calorieCalc";
import { demoParticipantes, demoResultadoAula } from "../lib/demoData";
import { avaliarMeta } from "../lib/metas";
import { ENERGIA_PADRAO, marcosDaTurma, marcoDaTurma } from "../lib/gamificacao";
import { useCelebracoes } from "../hooks/useCelebracoes";
import { manterTelaAcesa } from "../lib/telaAcesa";

// A aula do personal vive aqui, acima das telas: trocar de menu não derruba braceletes, sala nem cronômetro.
// Só termina quando o personal finaliza (ou depois de 8 h, no servidor).
// Primeiro vem a SALA DE PREPARAÇÃO (aula aberta, sem relógio): alunos e braceletes conectam e o personal confere se está
// tudo pronto. O relógio e a medição só começam no comando de iniciar (`comecar`), que o servidor registra em comecouEm.
const ms = (v) => (v ? new Date(v).getTime() : null);
const Ctx = createContext(null);
export const useAulaTreinador = () => useContext(Ctx);

// Bracelete que já mediu algo (ligado, reconectando ou caído com a medição guardada); os outros ficam em "para conectar".
const medindo = (s) => !s.aguardando && (["connected", "reconnecting"].includes(s.status) || (s.status === "idle" && (s.elapsedSec > 0 || s.zonasSeg.some(Boolean))));

const lerLocal = (chave) => {
  try {
    return JSON.parse(window.localStorage.getItem(chave) || "null");
  } catch {
    return null;
  }
};
const gravarLocal = (chave, valor) => {
  try {
    if (valor == null) window.localStorage.removeItem(chave);
    else window.localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* sem armazenamento */
  }
};

export function AulaTreinadorProvider({ treinador, children }) {
  const { isDemo } = useAuth();
  const toast = useToast();
  const hr = useHRSlots();
  const tid = treinador?.id || "demo";
  const chaveAula = `foco:aula:${tid}`;
  const chaveSlots = `foco:aula-slots:${tid}`;
  const chaveChamados = `foco:aula-chamados:${tid}`;

  const [aula, setAula] = useState(() => lerLocal(chaveAula)); // { id, titulo, iniciadaEm, roomCode }
  const [carregando, setCarregando] = useState(!isDemo);
  const [remotos, setRemotos] = useState([]);
  const [chamados, setChamados] = useState(() => lerLocal(`foco:aula-chamados:${treinador?.id || "demo"}`) || []); // alunos que o personal incluiu e chamou pelo app: [{ aulaId, alunoId, nome, em }]
  const [salaErro, setSalaErro] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [iniciando, setIniciando] = useState(false);
  const [comecando, setComecando] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [versao, setVersao] = useState(0); // muda ao fim de cada aula: o histórico recarrega
  const [agora, setAgora] = useState(Date.now());
  const acumuloRemoto = useRef({}); // alunoId -> { zonas, ts } (pontos ao vivo de quem está no celular)
  const aulaRef = useRef(aula);
  aulaRef.current = aula;

  // ---- reconcilia com o servidor (a aula pode ter sido aberta ou fechada em outro aparelho) ----
  const sincronizar = useCallback(async () => {
    if (isDemo) return;
    try {
      const r = await apiGet("/api/aulas");
      const ativa = r.ativa ? { id: r.ativa.id, titulo: r.ativa.titulo, iniciadaEm: new Date(r.ativa.iniciadaEm).getTime(), comecouEm: ms(r.ativa.comecouEm), roomCode: r.ativa.roomCode, meta: r.ativa.meta || null } : null;
      setAula((atual) => (ativa ? { ...atual, ...ativa } : atual && atual.id && !atual.demo ? null : atual));
    } catch {
      /* sem rede: segue com o que está guardado */
    }
  }, [isDemo]);

  useEffect(() => {
    if (isDemo || !treinador?.id) {
      setCarregando(false);
      return undefined;
    }
    sincronizar().finally(() => setCarregando(false));
    const aoVoltar = () => document.visibilityState === "visible" && sincronizar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => document.removeEventListener("visibilitychange", aoVoltar);
  }, [isDemo, treinador?.id, sincronizar]);

  useEffect(() => gravarLocal(chaveAula, aula), [aula, chaveAula]);

  // ---- braceletes: depois de recarregar a página, a lista volta (cada um é só tocar em Conectar) ----
  const restaurado = useRef(false);
  useEffect(() => {
    if (restaurado.current || !aula) return;
    restaurado.current = true;
    (lerLocal(chaveSlots) || []).forEach((s) => hr.addSlot(s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aula]);
  useEffect(() => {
    if (aula) gravarLocal(chaveSlots, hr.slots.map(({ id, label, initials, profile, fotoUrl }) => ({ id, label, initials, profile, fotoUrl })));
  }, [hr.slots, aula, chaveSlots]);

  // ---- preparação: braceletes só mostram o batimento até o comando de iniciar ----
  const naPreparacao = !!aula && !aula.comecouEm;
  useEffect(() => {
    hr.definirAguardar(naPreparacao);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naPreparacao]);

  // ---- cronômetro e tela acesa enquanto a aula durar ----
  useEffect(() => {
    if (!aula) return undefined;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [aula]);

  useEffect(() => {
    if (!aula) return undefined;
    const soltarTela = manterTelaAcesa(); // Wake Lock, ou o vídeo mudo onde ele não existe (Bluefy no iPhone)
    const aviso = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    if (!isDemo) window.addEventListener("beforeunload", aviso); // recarregar derrubaria os braceletes
    return () => {
      window.removeEventListener("beforeunload", aviso);
      soltarTela();
    };
  }, [aula, isDemo]);

  // ---- sala dos alunos que entram pelo celular ----
  const codigo = aula?.roomCode;
  useEffect(() => {
    if (isDemo || !codigo || !treinador?.id) {
      setRemotos([]);
      return undefined;
    }
    let cancelado = false;
    let parar = null;
    observarSala(
      treinador.id,
      codigo,
      (lista) => {
        // Soma o tempo em cada zona a cada leitura nova (o aluno só envia o BPM).
        const agoraMs = Date.now();
        setRemotos(
          lista.map((d) => {
            const fcMax = d.fcMax || estimateMaxHR(d.idade);
            const ac = (acumuloRemoto.current[d.alunoId] = acumuloRemoto.current[d.alunoId] || { zonas: [0, 0, 0, 0, 0], ts: d.ts });
            const comeco = aulaRef.current?.comecouEm;
            if (!comeco) {
              if (d.ts) ac.ts = d.ts; // preparação: só acompanha o sinal, nada é somado
            } else if (d.fonte !== "entrada" && d.ts) {
              const desde = Math.max(ac.ts, comeco); // o que veio antes do comando não conta
              if (d.ts > desde) somarNaZona(ac.zonas, d.bpm, fcMax, Math.min((d.ts - desde) / 1000, 10));
              if (d.ts > ac.ts) ac.ts = d.ts;
            }
            return { ...d, fcMax, zonasSeg: ac.zonas.slice(), recebidoEm: agoraMs };
          })
        );
      },
      (err) => setSalaErro(err.message)
    )
      .then((fn) => {
        if (cancelado) fn?.();
        else parar = fn;
      })
      .catch((err) => setSalaErro(err.message));
    return () => {
      cancelado = true;
      parar?.();
    };
  }, [isDemo, codigo, treinador?.id]);

  // ---- demonstração: alunos de exemplo com batimentos que variam ----
  const [tDemo, setTDemo] = useState(0);
  useEffect(() => {
    if (!isDemo || !aula) return undefined;
    const t = setInterval(() => setTDemo((x) => x + 1), 1500);
    return () => clearInterval(t);
  }, [isDemo, aula]);

  // ---- participantes: braceletes deste aparelho + alunos da sala (ou os de exemplo) ----
  const participantes = useMemo(() => {
    if (!aula) return [];
    // Braceletes deste aparelho: na demonstração só aparecem se alguém realmente conectar um (o resto é de exemplo).
    const locais = hr.slots
      .filter(medindo)
      .map((s) => ({
        id: s.id,
        origem: "local",
        status: s.status,
        nome: s.label,
        iniciais: s.initials,
        fotoUrl: s.fotoUrl,
        alunoId: s.profile?.alunoId || null,
        bpm: s.bpm,
        fcMax: Number(s.profile?.fcMax) || undefined,
        idade: s.profile?.age,
        calorias: s.calories,
        elapsedSec: s.elapsedSec,
        zonasSeg: s.zonasSeg,
        bateria: s.battery,
        erro: s.error || s.aviso || null,
        quedas: s.quedas || 0,
        travou: s.travou || 0,
        ts: s.ts || (s.status === "connected" ? agora : null),
      }));
    const base = isDemo
      ? [...locais, ...demoParticipantes(tDemo, agora)]
      : [...locais, ...remotos.map((d) => ({ id: `r_${d.alunoId}`, origem: "remoto", status: "connected", alunoId: d.alunoId, ...d }))];
    // Na preparação ninguém acumula nada: só o sinal ao vivo.
    const lidos = naPreparacao ? base.map((p) => ({ ...p, calorias: 0, elapsedSec: 0, zonasSeg: [0, 0, 0, 0, 0] })) : base;
    return classificar(lidos.map((p) => interpretar(p, agora)));
  }, [aula, isDemo, hr.slots, remotos, agora, tDemo, naPreparacao]);

  const totais = useMemo(() => totaisDaTurma(participantes), [participantes]);

  // ---- energia da turma: a régua acompanha quantos alunos estão na aula; o personal pode ajustar (nível ou total) ----
  const energiaConfig = aula?.energia || ENERGIA_PADRAO;
  const energiaTurma = useMemo(() => {
    const marcos = marcosDaTurma(totais.presentes, energiaConfig);
    const m = marcoDaTurma(totais.pontos, marcos);
    return { config: energiaConfig, marcos, pontos: totais.pontos, presentes: totais.presentes, conquistados: marcos.filter((x) => totais.pontos >= x.pts).length, ...m };
  }, [totais.presentes, totais.pontos, energiaConfig]);
  const ajustarEnergia = useCallback((config) => setAula((a) => (a ? { ...a, energia: config } : a)), []);

  // ---- comemorações: meta batida (um aluno ou a turma toda) e marcos da energia da turma ----
  const gamificacaoLigada = treinador?.gamificacao !== false;
  const celebracoes = useCelebracoes({ ativo: !!aula?.comecouEm && gamificacaoLigada, participantes, meta: gamificacaoLigada ? aula?.meta : null, marcos: energiaTurma });

  // ---- alunos incluídos pelo personal (antes ou durante a aula): recebem o aviso e entram pelo app deles ----
  useEffect(() => gravarLocal(chaveChamados, chamados), [chamados, chaveChamados]);
  const chamarAlunos = useCallback(
    async (alunos) => {
      const atual = aulaRef.current;
      if (!atual || !alunos?.length) return false;
      try {
        let avisados = alunos.length;
        if (!isDemo) {
          const r = await apiPost("/api/aulas?acao=convidar", { id: atual.id, alunoIds: alunos.map((x) => x.id) });
          avisados = r?.convidados?.length ?? alunos.length;
        }
        const em = Date.now();
        setChamados((prev) => [...prev.filter((c) => !(c.aulaId === atual.id && alunos.some((x) => x.id === c.alunoId))), ...alunos.map((x) => ({ aulaId: atual.id, alunoId: x.id, nome: x.nome, em }))].slice(-200));
        toast(avisados === 1 ? `${alunos[0].nome.split(" ")[0]} foi chamado para a aula.` : `${avisados} alunos foram chamados para a aula.`, "ok");
        return true;
      } catch (err) {
        toast(err.message || "Não foi possível chamar os alunos agora.");
        return false;
      }
    },
    [isDemo, toast]
  );
  // Chamados que ainda não aparecem na aula (nem entraram pelo app, nem têm bracelete aqui).
  const esperando = useMemo(
    () => chamados.filter((c) => c.aulaId === aula?.id && !participantes.some((p) => p.alunoId === c.alunoId) && !hr.slots.some((s) => s.profile?.alunoId === c.alunoId)),
    [chamados, aula?.id, participantes, hr.slots]
  );
  const pendentes = hr.slots.filter((s) => !medindo(s));
  // O relógio da aula conta do comando de iniciar; na preparação fica parado em zero.
  const elapsedSec = aula?.comecouEm ? Math.max(0, Math.round((agora - aula.comecouEm) / 1000)) : 0;

  // ---- iniciar ----
  const iniciar = useCallback(
    async (titulo, meta = null, aviso = null) => {
      const nome = String(titulo || "").trim() || "Aula ao vivo";
      setIniciando(true);
      try {
        if (isDemo) {
          setAula({ id: "demo-aula", titulo: nome, iniciadaEm: Date.now(), comecouEm: null, roomCode: "DEMO42", demo: true, meta, avisoPara: aviso?.ativo ? aviso.alunoIds || null : undefined });
          if (aviso?.ativo) toast(aviso.alunoIds ? `${aviso.alunoIds.length} ${aviso.alunoIds.length === 1 ? "aluno foi avisado" : "alunos foram avisados"}.` : "Os alunos foram avisados.", "ok");
          return true;
        }
        const code = generateRoomCode();
        let sala = false;
        try {
          await criarSala(treinador.id, code);
          sala = true;
        } catch {
          toast("A sala para alunos entrarem pelo celular está indisponível. A aula segue só com os braceletes deste aparelho.");
        }
        const r = await apiPost("/api/aulas?acao=iniciar", { titulo: nome, roomCode: sala ? code : undefined, meta: meta || undefined, aviso: aviso?.ativo ? aviso : undefined });
        setAula({ id: r.aula.id, titulo: r.aula.titulo, iniciadaEm: new Date(r.aula.iniciadaEm).getTime(), comecouEm: ms(r.aula.comecouEm), roomCode: r.aula.roomCode, meta: r.aula.meta || null, avisoPara: aviso?.ativo ? aviso.alunoIds || null : undefined });
        if (aviso?.ativo && r.avisados) toast(r.avisados === 1 ? "1 aluno foi avisado no sininho." : `${r.avisados} alunos foram avisados no sininho.`, "ok");
        acumuloRemoto.current = {};
        return true;
      } catch (err) {
        toast(err.message || "Não foi possível iniciar a aula.");
        return false;
      } finally {
        setIniciando(false);
      }
    },
    [isDemo, treinador?.id, toast]
  );

  // ---- o comando de iniciar: a partir daqui o relógio e a medição de todos contam ----
  const comecar = useCallback(async (aviso = null) => {
    const atual = aulaRef.current;
    if (!atual || atual.comecouEm) return true;
    setComecando(true);
    try {
      if (isDemo) {
        setAula({ ...atual, comecouEm: Date.now() });
        return true;
      }
      const r = await apiPost("/api/aulas?acao=comecar", { id: atual.id, aviso: aviso?.ativo ? aviso : undefined });
      if (aviso?.ativo && r.avisados) toast(r.avisados === 1 ? "1 aluno foi avisado de que a aula começou." : `${r.avisados} alunos foram avisados de que a aula começou.`, "ok");
      acumuloRemoto.current = {};
      setAula((a) => (a && a.id === atual.id ? { ...a, comecouEm: ms(r.aula.comecouEm) || Date.now() } : a));
      return true;
    } catch (err) {
      toast(err.message || "Não foi possível iniciar a aula. Tente de novo.");
      return false;
    } finally {
      setComecando(false);
    }
  }, [isDemo, toast]);

  // ---- finalizar: grava a sessão de cada aluno, fecha a sala e mostra o resultado ----
  const finalizar = useCallback(async () => {
    const atual = aulaRef.current;
    if (!atual) return null;
    setFinalizando(true);
    try {
      if (isDemo) {
        const r = demoResultadoAula(atual, participantes);
        setResultado({ ...r, demo: true, energia: atual.energia || null });
        setAula(null);
        hr.limparTudo();
        gravarLocal(chaveSlots, null);
        return r;
      }
      let avulsos = 0;
      let falhas = 0;
      for (const slot of hr.slots) {
        const resumo = hr.finalizarSlot(slot.id);
        if (!resumo || resumo.durationSec <= 0) continue;
        if (!slot.profile?.alunoId) {
          avulsos += 1; // perfil só desta aula: não tem cadastro para guardar o histórico
          continue;
        }
        try {
          await apiPost("/api/hr-sessions", {
            alunoId: slot.profile.alunoId,
            aulaId: atual.id,
            modo: "turma",
            roomCode: atual.roomCode,
            deviceName: resumo.deviceName,
            avgBpm: resumo.avgBpm,
            maxBpm: resumo.maxBpm,
            minBpm: resumo.minBpm,
            calorias: resumo.calories,
            duracaoSeg: resumo.durationSec,
            fcMax: resumo.fcMax,
            zonasSeg: resumo.zonasSeg,
            serie: resumo.serie,
          });
        } catch {
          falhas += 1;
        }
      }
      // Alunos que estão pelo celular gravam a própria sessão quando o aplicativo deles percebe o fim da aula (pode levar
      // alguns segundos, ou mais se a tela estiver apagada). Para o resultado não sair zerado, o painel grava já uma sessão
      // provisória com o que acompanhou ao vivo; a sessão do próprio aluno substitui esta quando chegar (o servidor cuida disso).
      const jaGravados = new Set(hr.slots.map((s) => s.profile?.alunoId).filter(Boolean));
      for (const d of remotos) {
        if (!d.alunoId || jaGravados.has(d.alunoId)) continue;
        const dur = Math.round(Math.min(d.elapsedSec || 0, atual.comecouEm ? (Date.now() - atual.comecouEm) / 1000 : 0));
        if (dur <= 0) continue;
        try {
          await apiPost("/api/hr-sessions", {
            alunoId: d.alunoId,
            aulaId: atual.id,
            modo: "turma",
            roomCode: atual.roomCode,
            deviceName: "Painel da aula",
            avgBpm: null,
            maxBpm: null,
            minBpm: null,
            calorias: Math.round(d.calorias || 0),
            duracaoSeg: dur,
            fcMax: d.fcMax || null,
            zonasSeg: (d.zonasSeg || [0, 0, 0, 0, 0]).map((v) => Math.round(v)),
          });
        } catch {
          /* o aplicativo do aluno ainda grava a sessão dele */
        }
      }
      const r = await apiPost("/api/aulas?acao=finalizar", { id: atual.id });
      if (atual.roomCode) await encerrarSala(treinador.id, atual.roomCode).catch(() => {});
      hr.limparTudo();
      gravarLocal(chaveSlots, null);
      acumuloRemoto.current = {};
      restaurado.current = false;
      setResultado({ ...r, avulsos, falhas, alunosNoCelular: remotos.length, energia: atual.energia || null });
      setAula(null);
      setVersao((v) => v + 1);
      return r;
    } catch (err) {
      toast(err.message || "Não foi possível finalizar a aula. Tente de novo.");
      return null;
    } finally {
      setFinalizando(false);
    }
  }, [isDemo, participantes, hr, remotos, treinador?.id, chaveSlots, toast]);

  // ---- finalizar SEM registrar (foi sem querer): apaga a aula e as sessões dela e solta os braceletes ----
  const descartar = useCallback(async () => {
    const atual = aulaRef.current;
    if (!atual) return null;
    setFinalizando(true);
    try {
      if (!isDemo) {
        await apiPost("/api/aulas?acao=descartar", { id: atual.id });
        if (atual.roomCode) await encerrarSala(treinador.id, atual.roomCode).catch(() => {});
      }
      hr.limparTudo();
      gravarLocal(chaveSlots, null);
      acumuloRemoto.current = {};
      restaurado.current = false;
      setAula(null);
      setResultado(null);
      setVersao((v) => v + 1);
      toast("Aula encerrada sem registrar nada.", "ok");
      return true;
    } catch (err) {
      toast(err.message || "Não foi possível descartar a aula. Tente de novo.");
      return null;
    } finally {
      setFinalizando(false);
    }
  }, [isDemo, hr, treinador?.id, chaveSlots, toast]);

  // Dispensa um aluno com bracelete deste aparelho no meio da aula: a sessão dele já fica gravada na aula.
  const liberarLocal = useCallback(
    async (id) => {
      const slot = hr.slots.find((s) => s.id === id);
      const atual = aulaRef.current;
      if (!slot || !atual) return;
      const resumo = hr.finalizarSlot(id);
      if (!resumo || resumo.durationSec <= 0) return;
      if (isDemo) {
        hr.removeSlot(id);
        return;
      }
      if (!slot.profile?.alunoId) {
        toast("Perfil só desta aula: não tem cadastro para guardar o histórico.");
        hr.removeSlot(id);
        return;
      }
      try {
        await apiPost("/api/hr-sessions", {
          alunoId: slot.profile.alunoId,
          aulaId: atual.id,
          modo: "turma",
          roomCode: atual.roomCode,
          deviceName: resumo.deviceName,
          avgBpm: resumo.avgBpm,
          maxBpm: resumo.maxBpm,
          minBpm: resumo.minBpm,
          calorias: resumo.calories,
          duracaoSeg: resumo.durationSec,
          fcMax: resumo.fcMax,
          zonasSeg: resumo.zonasSeg,
          serie: resumo.serie,
        });
        toast(`Sessão de ${slot.label} salva na aula.`, "ok");
      } catch (err) {
        toast(err.message || "Não foi possível salvar a sessão.");
      }
    },
    [hr, isDemo, toast]
  );

  const removerRemoto = useCallback(
    async (alunoId) => {
      delete acumuloRemoto.current[alunoId];
      if (!isDemo && aulaRef.current?.roomCode) await removerParticipante(treinador.id, aulaRef.current.roomCode, alunoId);
    },
    [isDemo, treinador?.id]
  );

  const valor = {
    aula,
    ativa: !!aula,
    carregando,
    agora,
    elapsedSec,
    hr,
    participantes,
    pendentes,
    esperando,
    chamarAlunos,
    totais,
    energiaTurma,
    ajustarEnergia,
    celebracoes,
    salaErro,
    liberarLocal,
    removerRemoto,
    iniciar,
    iniciando,
    comecar,
    comecando,
    naPreparacao,
    finalizar,
    descartar,
    finalizando,
    resultado,
    fecharResultado: () => setResultado(null),
    versao,
    isDemo,
    treinador,
    gamificacao: treinador?.gamificacao !== false, // o personal pode desligar níveis, XP e metas
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
