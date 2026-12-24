import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useExercicios, useReferenciasTestes, useRegistrarTestes, useTestesDoAluno } from "../../hooks/useData";
import ReferenciaTeste from "./ReferenciaTeste";
import { useAuth } from "../../hooks/useAuth";
import { uploadVideo, apagarVideo, MAX_RECADO_MB } from "../../lib/uploadVideo";
import { ComparadorExecucao, GravarExecucao } from "./ExecucaoDoTeste";
import GuiaDoTeste, { decorrido } from "./GuiaDoTeste";
import { guiaDoTeste, mmss } from "../../lib/guiaTestes";
import { marcarAluno } from "../../lib/mesa";
import BotaoVoltar from "../BotaoVoltar";
import { useMesaVisivel } from "../atendimento/FaixaMesa";
import { useToast } from "../Toast";
import { Card, OutlineButton, PrimaryButton, Sheet, Spinner, TextoDestacado, BotaoPequeno } from "../ui";
import CaixaInfo from "./CaixaInfo";
import VideoCinema from "./VideoCinema";
import { EspacoVideo, Segmentos } from "./TelaExercicio";
import { Variacao, serieDoTeste, mudancaDoTeste } from "./ResultadosTestes";
import { chaveSelecao, lerSelecao } from "./TestesDeCarga";
import { nomeLimpo } from "../../lib/metodos";
import ZonasDeCorrida from "../ZonasDeCorrida";
import { ehVertical } from "../../lib/youtube";
import { GRUPOS, comparar, descricaoMedida, dicaDeMelhora, fmt, num, passoDoValor, protocolo, resultadoDoPonto, textoResultado, textoSerie, umRM } from "../../lib/testes";
import { IconCamera, IconCheck, IconChevronLeft, IconClose, IconExpand, IconInfo, IconTimer } from "../../icons";

// Testes do atendimento, passo 2: SÓ os exercícios escolhidos, um de cada vez, com o vídeo, a última vez e a entrada de resultado
// do jeito do teste (peso × reps, repetições, ou um valor em segundos, metros, centímetros...). Depois uma revisão e o registro,
// que vai para o histórico do aluno, para a tela dele (Evolução > Testes) e para os relatórios.

const numFonte = { fontStretch: "70%", fontWeight: 800, letterSpacing: "-0.01em" };
const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const chaveDados = (alunoId) => `foco:testes:${alunoId}:dados`;

const vazio = () => ({ tent: [{ carga: "", reps: "", valor: "" }], execucao: null, comentario: "", video: null });
const MAX_TENTATIVAS = 5;

// Séries válidas de um teste, já como o servidor espera ({ carga, reps, valor? }).
function seriesValidas(def, d) {
  const saida = [];
  for (const t of d.tent) {
    if (def.medida === "carga") {
      const carga = num(t.carga);
      const reps = num(t.reps);
      if (reps !== null && reps >= 1 && carga !== null && carga >= 0) saida.push({ carga, reps: Math.round(reps) });
    } else if (def.medida === "reps") {
      const reps = num(t.reps);
      if (reps !== null && reps >= 1) saida.push({ carga: 0, reps: Math.round(reps) });
    } else {
      const valor = num(t.valor);
      if (valor !== null && valor > 0) saida.push({ carga: 0, reps: Math.max(1, Math.round(valor)), valor });
    }
  }
  return saida;
}

// Tentativas que ficaram pela metade (só a carga, só as repetições...): não viram série, mas o servidor guarda o que foi digitado.
const preenchido = (v) => String(v ?? "").trim() !== "" && (num(v) ?? 0) > 0;
function tentativasIncompletas(def, d) {
  return d.tent
    .filter((t) => seriesValidas(def, { tent: [t] }).length === 0)
    .map((t) => ({ carga: preenchido(t.carga) ? num(t.carga) : undefined, reps: preenchido(t.reps) ? num(t.reps) : undefined, valor: preenchido(t.valor) ? num(t.valor) : undefined }))
    .filter((t) => t.carga !== undefined || t.reps !== undefined || t.valor !== undefined);
}

// Campo numérico grande (o número é o herói), com − e + do tamanho do polegar. Dá para digitar ou tocar.
function Entrada({ rotulo, valor, onChange, unidade, passo = 1, placeholder = "0", testid }) {
  const ajustar = (d) => {
    const atual = num(valor);
    const base = atual === null ? (num(placeholder) ?? 0) : atual;
    const novo = Math.max(0, Math.round((base + d) * 100) / 100);
    onChange(String(novo).replace(".", ","));
  };
  return (
    <div className="flex-1 min-w-0 rounded-cartao bg-superficie-2 border border-linha px-2.5 pt-2 pb-2.5">
      <div className="text-selo font-extrabold tracking-[0.16em] uppercase text-texto-2">{rotulo}</div>
      <div className="flex items-baseline justify-center gap-1.5 h-[46px] [@media(max-height:690px)]:h-[40px]">
        <input inputMode="decimal" autoComplete="off" value={valor} onChange={(e) => onChange(e.target.value.replace(/[^0-9,.]/g, "").slice(0, 8))} placeholder={placeholder} aria-label={rotulo} data-testid={testid} className="entrada-grande w-full min-w-0 bg-transparent text-center font-display leading-none outline-none placeholder:text-texto/25" style={numFonte} />
        {unidade && <span className="text-apoio font-bold text-texto-2 flex-shrink-0">{unidade}</span>}
      </div>
      <div className="flex gap-2 mt-1">
        <button type="button" onClick={() => ajustar(-passo)} aria-label={`Diminuir ${rotulo}`} className="flex-1 h-[44px] [@media(max-height:690px)]:h-[40px] rounded-controle bg-superficie border border-linha text-titulo font-bold toque">−</button>
        <button type="button" onClick={() => ajustar(passo)} aria-label={`Aumentar ${rotulo}`} className="flex-1 h-[44px] [@media(max-height:690px)]:h-[40px] rounded-controle bg-superficie border border-linha text-titulo font-bold toque">+</button>
      </div>
    </div>
  );
}

export default function SessaoTestes({ aluno, faixaMesa = null }) {
  const comFaixa = useMesaVisivel(aluno.id);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const registrar = useRegistrarTestes();
  const { isDemo } = useAuth();
  const { data: exercicios } = useExercicios();
  const { data: historico } = useTestesDoAluno(null);

  const [nomes, setNomes] = useState(() => (Array.isArray(location.state?.nomes) && location.state.nomes.length ? location.state.nomes : lerSelecao(aluno.id)));
  const [dados, setDados] = useState(() => {
    try {
      const salvo = JSON.parse(sessionStorage.getItem(chaveDados(aluno.id)) || "{}");
      return salvo && typeof salvo === "object" ? salvo : {};
    } catch {
      return {};
    }
  });
  const [indice, setIndice] = useState(0);
  const [fase, setFase] = useState("testando"); // testando | revisao | feito
  const [saindo, setSaindo] = useState(false);
  const [info, setInfo] = useState(false);
  const [obsAberta, setObsAberta] = useState(false);
  const [cinema, setCinema] = useState(false);
  const [lateral, setLateral] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [feito, setFeito] = useState(null);
  const [sobra, setSobra] = useState({ parciais: 0, vazios: 0 }); // ao encerrar antes do fim: anotações guardadas e testes não feitos
  // Na tela final: onde cada resultado cai na tabela oficial (só nos testes que têm tabela).
  const itensFeito = useMemo(() => (feito || []).map((x) => ({ nome: x.nome, valor: x.atual })), [feito]);
  const refsFeito = useReferenciasTestes(aluno.id, itensFeito);
  // Vídeo da execução (gravado pelo personal): envio em segundo plano por teste, prévia local e comparação com a vez anterior.
  const [gravando, setGravando] = useState(false);
  const [comparando, setComparando] = useState(false);
  const [envios, setEnvios] = useState({}); // { [teste]: { enviando, pct } }
  const [locais, setLocais] = useState({}); // { [teste]: URL do arquivo gravado neste aparelho }
  // Guia de aplicação (Preparar · Aplicar · Registrar), passos marcados por teste e o relógio do teste que estiver rodando.
  const [guiaAba, setGuiaAba] = useState("preparar");
  const [passosFeitos, setPassosFeitos] = useState({}); // { [teste]: [índices] }
  const [cron, setCron] = useState(null); // { nome, base (ms), inicio (ms | null) }
  const [, tick] = useState(0);

  const voltarParaEscolha = () => navigate(`/treinador/atendimento/${aluno.id}?aba=treino&modo=testes`, { replace: true });
  useEffect(() => {
    if (!nomes.length && fase !== "feito") voltarParaEscolha();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nomes.length, fase]);
  useEffect(() => {
    try {
      sessionStorage.setItem(chaveDados(aluno.id), JSON.stringify(dados));
      sessionStorage.setItem(chaveSelecao(aluno.id), JSON.stringify(nomes));
    } catch {
      /* sem armazenamento: o rascunho só vale nesta tela */
    }
  }, [dados, nomes, aluno.id]);
  useEffect(() => setTentativa(0), [indice]);
  // Relógio do teste: atualiza a cada instante enquanto roda e, nos testes com tempo fixo, encerra sozinho (com vibração).
  const correndo = !!cron?.inicio;
  useEffect(() => {
    if (!correndo) return undefined;
    const t = setInterval(() => {
      tick((n) => n + 1);
      setCron((c) => {
        if (!c?.inicio) return c;
        const alvo = guiaDoTeste(protocolo(c.nome)).tempo;
        if (alvo?.tipo === "regressiva" && decorrido(c) >= alvo.segundos) {
          try { navigator.vibrate?.([400, 150, 400, 150, 600]); } catch { /* sem vibração neste aparelho */ }
          return { nome: c.nome, base: alvo.segundos * 1000, inicio: null };
        }
        return c;
      });
    }, 250);
    let trava = null;
    try { navigator.wakeLock?.request("screen").then((l) => { trava = l; }).catch(() => {}); } catch { /* sem trava de tela */ }
    return () => { clearInterval(t); try { trava?.release?.(); } catch { /* nada a soltar */ } };
  }, [correndo]);

  const nome = nomes[Math.min(indice, Math.max(0, nomes.length - 1))];
  const def = useMemo(() => (nome ? protocolo(nome) : null), [nome]);
  const ex = useMemo(() => (exercicios || []).find((e) => e.nome === nome) || null, [exercicios, nome]);
  const porNome = useMemo(() => new Map((historico?.testes || []).map((t) => [t.nome, t.pontos])), [historico]);
  const dadosDe = (n) => dados[n] || vazio();
  const mudar = (n, fn) => setDados((d) => ({ ...d, [n]: fn(d[n] || vazio()) }));

  // Resultado atual de cada teste (a melhor tentativa) e o do último teste do aluno, para comparar.
  const resumoDe = (n) => {
    const d = protocolo(n);
    const series = seriesValidas(d, dadosDe(n));
    const atual = series.length ? resultadoDoPonto(d, { series }) : null;
    const pontos = porNome.get(n) || [];
    const serieAnt = serieDoTeste(d, pontos);
    const anterior = serieAnt.length ? serieAnt[serieAnt.length - 1] : null;
    return { def: d, series, atual, anterior, mudanca: atual != null && anterior ? comparar(d, anterior.v, atual) : null };
  };

  const iniciarRelogio = () => setCron((c) => ({ nome, base: c?.nome === nome ? c.base : 0, inicio: Date.now() }));
  const pararRelogio = () => setCron((c) => (c ? { nome: c.nome, base: (c.base || 0) + (c.inicio ? Date.now() - c.inicio : 0), inicio: null } : c));
  const zerarRelogio = () => setCron(null);
  const usarTempo = () => {
    const seg = decorrido(cron);
    if (!(seg > 0) || def.medida !== "valor") return;
    const v = def.unidade === "min" ? Math.round((seg / 60) * 100) / 100 : Math.round(seg * 100) / 100;
    mudar(nome, (x) => ({ ...x, tent: x.tent.map((t, i) => (i === Math.min(tentativa, x.tent.length - 1) ? { ...t, valor: String(v).replace(".", ",") } : t)) }));
    setInfo(false);
  };
  const marcarPasso = (i) => setPassosFeitos((p) => { const l = p[nome] || []; return { ...p, [nome]: l.includes(i) ? l.filter((x) => x !== i) : [...l, i] }; });

  const enviarVideo = async (n, arquivo) => {
    setEnvios((e) => ({ ...e, [n]: { enviando: true, pct: 0 } }));
    try {
      const caminho = isDemo ? `demo/${Date.now()}` : await uploadVideo(arquivo, (pct) => setEnvios((e) => ({ ...e, [n]: { enviando: true, pct } })), { pasta: "recados", maxMb: MAX_RECADO_MB });
      const antigo = dadosDe(n).video;
      if (antigo && !isDemo) apagarVideo(antigo);
      setLocais((l) => ({ ...l, [n]: URL.createObjectURL(arquivo) }));
      mudar(n, (x) => ({ ...x, video: caminho }));
    } catch (err) {
      toast(err.message || "Não foi possível enviar o vídeo.");
    } finally {
      setEnvios((e) => ({ ...e, [n]: { enviando: false, pct: 0 } }));
    }
  };
  const removerVideo = (n) => {
    const v = dadosDe(n).video;
    if (v && !isDemo) apagarVideo(v);
    setLocais((l) => ({ ...l, [n]: undefined }));
    mudar(n, (x) => ({ ...x, video: null }));
  };

  if (!nome || !def) return <div className="min-h-[100dvh] flex items-center justify-center"><Spinner size={24} color="rgb(var(--cor-marca))" /></div>;

  const primeiro = String(aluno.nome).split(" ")[0];
  const validos = nomes.filter((n) => resumoDe(n).atual != null);
  // Teste sem resultado completo mas com algo anotado (nota de execução, observação, tentativa pela metade): o servidor guarda como parcial.
  const anotacaoDe = (n) => { const dd = dadosDe(n); return !!dd.execucao || !!dd.comentario.trim() || tentativasIncompletas(protocolo(n), dd).length > 0; };
  const parciais = nomes.filter((n) => resumoDe(n).atual == null && anotacaoDe(n));
  const vazios = nomes.length - validos.length - parciais.length;
  const temAlgo = validos.length + parciais.length > 0;
  const enviandoAlgum = Object.values(envios).some((e) => e?.enviando);

  const salvar = async () => {
    setSalvando(true);
    try {
      const corpo = {
        exercicios: nomes.filter((n) => validos.includes(n) || parciais.includes(n)).map((n) => {
          const d = protocolo(n);
          const dd = dadosDe(n);
          return { nome: n, unidade: d.medida === "valor" ? d.unidade : undefined, series: seriesValidas(d, dd), incompletas: tentativasIncompletas(d, dd), execucao: dd.execucao || undefined, comentario: dd.comentario.trim() || undefined, videoPath: dd.video || undefined };
        }),
        previstos: nomes.length,
        observacao: observacao.trim() || undefined,
      };
      await registrar(corpo);
      marcarAluno(aluno.id, "ok");
      setSobra({ parciais: parciais.length, vazios });
      setFeito(validos.map((n) => ({ nome: n, ...resumoDe(n) })));
      try {
        sessionStorage.removeItem(chaveDados(aluno.id));
        sessionStorage.removeItem(chaveSelecao(aluno.id));
      } catch {
        /* nada a limpar */
      }
      setFase("feito");
      toast(validos.length ? "Testes registrados. O aluno já vê a evolução dele." : "Anotações guardadas no histórico.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível registrar os testes.");
    } finally {
      setSalvando(false);
    }
  };

  const sair = () => {
    setSaindo(false);
    voltarParaEscolha();
  };
  const descartar = () => {
    try {
      sessionStorage.removeItem(chaveDados(aluno.id));
      sessionStorage.removeItem(chaveSelecao(aluno.id));
    } catch {
      /* nada a limpar */
    }
    navigate(`/treinador/atendimento/${aluno.id}?aba=treino`, { replace: true });
  };

  // ---------- fase: feito ----------
  if (fase === "feito" && feito) {
    const comparaveis = feito.filter((x) => x.mudanca && x.mudanca.melhorou !== null);
    const comparados = comparaveis.length;
    const melhoraram = comparaveis.filter((x) => x.mudanca.melhorou === true).length;
    return (
      <div className="min-h-[100dvh] max-w-[420px] mx-auto px-[18px] pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] page-enter" data-testid="testes-salvos">
        <div className="w-14 h-14 rounded-cartao bg-marca-fraca text-marca-texto mx-auto flex items-center justify-center"><IconCheck size={26} /></div>
        <h1 className="font-display uppercase text-center text-numero-grande leading-tight mt-3" style={numFonte}>Resultado de {primeiro}</h1>
        <p className="text-center text-apoio text-texto-2 mt-1 leading-relaxed" data-testid="resumo-final">
          {feito.length} {feito.length === 1 ? "teste registrado" : "testes registrados"}
          {comparados > 0 ? ` · ${melhoraram} de ${comparados} ${comparados === 1 ? "melhorou" : "melhoraram"}` : feito.length ? " · ponto de partida para as próximas medições" : ""}.{feito.length > 0 && ` ${primeiro} recebeu um aviso e vê tudo em Evolução > Testes.`}
        </p>
        {(sobra.parciais > 0 || sobra.vazios > 0) && (
          <p className="text-center text-apoio text-texto-2 mt-1 leading-relaxed" data-testid="resumo-encerrado-antes">
            Encerrado antes do fim.{sobra.parciais > 0 && ` ${sobra.parciais} ${sobra.parciais === 1 ? "teste sem resultado completo teve" : "testes sem resultado completo tiveram"} o que foi anotado guardado no histórico.`}{sobra.vazios > 0 && ` ${sobra.vazios} ${sobra.vazios === 1 ? "não foi feito" : "não foram feitos"} e ${sobra.vazios === 1 ? "ficou" : "ficaram"} de fora.`}
          </p>
        )}
        <div className="mt-5 space-y-2">
          {feito.map((x) => {
            const ref = refsFeito.data && !refsFeito.data.oculto ? refsFeito.data.itens.find((i) => i.nome === x.nome) : null;
            return (
              <Card key={x.nome} className="!p-3" data-testid={`final-${x.nome}`}>
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-corpo leading-snug">{nomeLimpo(x.nome)}</div>
                    <div className="text-legenda text-texto-2">{x.anterior ? `Antes: ${textoResultado(x.def, x.anterior.v)} (${dia(x.anterior.data)})` : "Primeira medição: ponto de partida"}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-display text-numero-medio leading-none" style={numFonte}>{textoResultado(x.def, x.atual)}</div>
                    <div className="mt-1 flex justify-end"><Variacao mudanca={x.mudanca} /></div>
                  </div>
                </div>
                {ref && (
                  <div className="mt-2 border-t border-linha pt-2">
                    <ReferenciaTeste r={ref} modo="treinador" compacto />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
        {refsFeito.data && !refsFeito.data.oculto && refsFeito.data.liberadoAoAluno === false && refsFeito.data.itens.some((i) => i.aplicavel) && (
          <p className="text-legenda text-texto-2 mt-3 leading-snug text-center">As faixas ficam só com você: {primeiro} não as vê (Combinados &gt; Testes).</p>
        )}
        {feito.some((x) => /Cooper|Corrida de (2\.000|5 km)|Yo-Yo/.test(x.nome)) && <ZonasDeCorrida alunoId={aluno.id} modo="treinador" semVazio defaultAberto className="!mt-4" />}
        <PrimaryButton onClick={() => navigate(`/treinador/alunos/${aluno.id}?aba=evolucao`)} data-testid="ver-evolucao-aluno">Ver a evolução do aluno</PrimaryButton>
        <OutlineButton onClick={() => navigate(`/treinador/atendimento/${aluno.id}?aba=treino&modo=testes`, { replace: true })}>Registrar outros testes</OutlineButton>
        <OutlineButton onClick={() => navigate(`/treinador/atendimento/${aluno.id}?aba=treino`, { replace: true })}>Voltar ao atendimento</OutlineButton>
      </div>
    );
  }

  // ---------- fase: revisão ----------
  if (fase === "revisao") {
    return (
      <div className="min-h-[100dvh] max-w-[420px] mx-auto px-[18px] pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] page-enter" data-testid="revisao-testes">
        <BotaoVoltar onClick={() => setFase("testando")}>Voltar aos testes</BotaoVoltar>
        <h1 className="font-display uppercase text-numero-grande leading-tight" style={numFonte}>Revise e registre</h1>
        <p className="text-apoio text-texto-2 mt-0.5" data-testid="resumo-revisao">
          {validos.length} de {nomes.length} {nomes.length === 1 ? "teste com resultado" : "testes com resultado"}
          {parciais.length > 0 && ` · ${parciais.length} só com anotação`}{vazios > 0 && ` · ${vazios} não ${vazios === 1 ? "feito" : "feitos"}`}. {primeiro} vê os resultados na tela do aluno.
        </p>
        <div className="mt-4 space-y-2">
          {nomes.map((n, i) => {
            const r = resumoDe(n);
            const dd = dadosDe(n);
            const parcial = parciais.includes(n);
            return (
              <Card key={n} className={`!p-3 ${r.atual == null && !parcial ? "opacity-70" : ""}`} data-testid={`revisao-${n}`} data-estado={r.atual != null ? "completo" : parcial ? "parcial" : "vazio"}>
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-corpo leading-snug">{nomeLimpo(n)}</div>
                    <div className="text-legenda text-texto-2">
                      {r.atual == null ? (parcial ? "Resultado incompleto: o que foi anotado será guardado" : "Não feito: não será registrado") : r.series.map((s) => textoSerie(r.def, s)).join(" · ")}
                      {dd.execucao ? ` · execução ${dd.execucao}/5` : ""}{dd.video && r.atual != null ? " · com vídeo" : ""}
                      {dd.video && r.atual == null ? " · o vídeo só é guardado junto com um resultado" : ""}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {r.atual != null && <div className="font-display text-numero-medio leading-none" style={numFonte}>{textoResultado(r.def, r.atual)}</div>}
                    {r.mudanca && <div className="mt-1 flex justify-end"><Variacao mudanca={r.mudanca} /></div>}
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
                  <button type="button" onClick={() => { setIndice(i); setFase("testando"); }} className="flex-1 min-h-[40px] rounded-controle bg-superficie-2 text-apoio font-extrabold toque">Editar</button>
                  <button type="button" onClick={() => setNomes((l) => l.filter((x) => x !== n))} className="min-h-[40px] px-4 rounded-controle bg-superficie-2 text-apoio font-bold text-texto-2 toque" aria-label={`Tirar ${nomeLimpo(n)}`}>Tirar</button>
                </div>
              </Card>
            );
          })}
        </div>
        <textarea className="w-full mt-3 rounded-cartao bg-superficie-2 border border-linha p-3 text-corpo resize-none" rows={2} placeholder="Observação geral (opcional)" aria-label="Observação geral dos testes" maxLength={300} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
        <PrimaryButton seta onClick={salvar} disabled={salvando || enviandoAlgum || !temAlgo} data-testid="salvar-testes">
          {salvando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : enviandoAlgum ? "Enviando vídeo…" : validos.length ? `Registrar ${validos.length} ${validos.length === 1 ? "teste" : "testes"}${parciais.length ? ` e ${parciais.length} ${parciais.length === 1 ? "anotação" : "anotações"}` : ""}` : `Guardar ${parciais.length} ${parciais.length === 1 ? "anotação" : "anotações"}`}
        </PrimaryButton>
        {!temAlgo && <div className="text-legenda text-texto-2 text-center mt-2">Preencha o resultado ou anote algo de pelo menos um teste.</div>}
        {temAlgo && vazios > 0 && <div className="text-legenda text-texto-2 text-center mt-2">Dá para encerrar sem os {vazios} que {vazios === 1 ? "não foi feito" : "não foram feitos"}: eles ficam de fora do histórico.</div>}
      </div>
    );
  }

  // ---------- fase: testando ----------
  const d = dadosDe(nome);
  const r = resumoDe(nome);
  const grupo = GRUPOS.find((g) => g.id === def.grupo);
  const pontos = porNome.get(nome) || [];
  const serieAnt = serieDoTeste(def, pontos);
  const ultimo = serieAnt.length ? serieAnt[serieAnt.length - 1] : null;
  const melhorSerieAnt = ultimo ? ultimo.p.series.reduce((m, s) => (def.medida === "carga" ? (umRM(Number(s.carga), Number(s.reps)) > umRM(Number(m.carga), Number(m.reps)) ? s : m) : m), ultimo.p.series[0]) : null;
  const textoUltimo = ultimo ? `${def.medida === "carga" && melhorSerieAnt ? textoSerie(def, melhorSerieAnt) : textoResultado(def, ultimo.v)} · ${dia(ultimo.data)}` : null;
  const tent = d.tent[Math.min(tentativa, d.tent.length - 1)];
  const mudaTent = (campo, v) => mudar(nome, (x) => ({ ...x, tent: x.tent.map((t, i) => (i === tentativa ? { ...t, [campo]: v } : t)) }));
  const rotuloTent = def.medida === "carga" ? "Série" : "Tentativa";
  const ehUltimo = indice >= nomes.length - 1;
  const url = ex?.videoUrl || "";
  const vertical = !!url && ehVertical(url);
  const progressoDe = (n) => (resumoDe(n).atual != null ? 1 : 0);
  const itens = nomes.map((n) => ({ id: n }));
  const temResultado = r.atual != null;

  const lateralNode = vertical ? (
    <>
      <div className="rounded-controle bg-superficie-2 px-3 py-2 text-left">
        <div className="text-selo font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--cor-marca-texto))" }}>Última vez</div>
        <div className="font-num text-secao leading-tight mt-0.5">{textoUltimo || "Primeira vez"}</div>
        <div className="text-selo text-texto-2 mt-0.5 leading-snug">{descricaoMedida(def)}</div>
      </div>
      <button type="button" onClick={() => { setGuiaAba("preparar"); setInfo(true); }} className="rounded-controle bg-superficie-2 px-3 py-2 text-left">
        <div className="text-selo font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--cor-marca-texto))" }}>Guia do teste</div>
        <div className="text-legenda font-semibold text-texto-2 leading-snug mt-0.5" style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 4, overflow: "hidden" }}>{def.como}</div>
      </button>
      <button type="button" onClick={() => setCinema(true)} data-testid="ampliar-lateral" className="min-h-[44px] rounded-controle bg-superficie-2 border border-linha flex items-center justify-center gap-2 text-apoio font-bold toque flex-shrink-0">
        <IconExpand size={15} /> Ampliar vídeo
      </button>
    </>
  ) : null;

  // Progresso dos testes (segmentos, relógio do teste e contador): na primeira linha ao lado do X, ou na segunda quando há mesa de alunos.
  const progresso = (
    <div className="flex-1 min-w-0 flex items-center gap-2.5" aria-label="Progresso dos testes">
          <Segmentos itens={itens} atualId={nome} progressoDe={progressoDe} />
          {cron && (() => {
            const alvo = guiaDoTeste(protocolo(cron.nome)).tempo;
            const seg = decorrido(cron);
            const mostra = alvo?.tipo === "regressiva" ? Math.max(0, alvo.segundos - seg) : seg;
            return (
              <button type="button" onClick={() => { const i = nomes.indexOf(cron.nome); if (i >= 0) setIndice(i); setGuiaAba("aplicar"); setInfo(true); }} aria-label={`Relógio do teste ${nomeLimpo(cron.nome)}: ${mmss(mostra)}`} data-testid="relogio-mini" className="flex-shrink-0 inline-flex items-center gap-1 h-8 px-2.5 rounded-controle bg-marca-fraca text-marca-texto font-num text-apoio font-extrabold">
                <IconTimer size={13} /> {mmss(mostra)}
              </button>
            );
          })()}
          <span className="font-num text-legenda text-texto-2 flex-shrink-0" data-testid="contador-teste">{indice + 1}/{nomes.length}</span>
          {temAlgo && !ehUltimo && <BotaoPequeno type="button" onClick={() => setFase("revisao")} data-testid="encerrar-testes" className="flex-shrink-0 toque">Encerrar</BotaoPequeno>}
    </div>
  );

  return (
    <div data-tela-teste className="h-[100dvh] max-w-[420px] mx-auto px-4 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex flex-col overflow-hidden page-enter">
      <div className="flex items-center gap-2 flex-shrink-0">
        <button type="button" onClick={() => setSaindo(true)} aria-label="Sair dos testes" className="w-11 h-11 -ml-2 flex items-center justify-center text-texto-2 rounded-controle flex-shrink-0"><IconClose size={22} /></button>
        {/* Com vários alunos na mesa, os botões deles dividem a primeira linha com o X; o progresso desce para a segunda. */}
        {comFaixa ? <div className="flex-1 min-w-0 pr-1">{faixaMesa}</div> : progresso}
      </div>
      {comFaixa && <div className="flex items-center flex-shrink-0 -mt-1 mb-1">{progresso}</div>}

      <div className="flex-shrink-0 mt-0.5">
        <div className="text-selo font-extrabold tracking-[0.16em] uppercase flex items-center gap-1.5" style={{ color: "rgb(var(--cor-marca-texto))" }}>
          <span className="ponto-ao-vivo" /><span className="truncate">Teste {indice + 1} de {nomes.length}{grupo ? ` · ${grupo.curto}` : ""}</span>
        </div>
        <div className="text-legenda font-extrabold text-marca-texto mt-0.5 break-words">Atendimento · {aluno.nome}</div>
        <h1 className="font-display uppercase leading-[1.02] mt-1 break-words" style={{ ...numFonte, fontSize: nomeLimpo(nome).length > 34 ? "1.2rem" : nomeLimpo(nome).length > 22 ? "1.45rem" : "1.7rem" }} data-testid="titulo-teste">{nomeLimpo(nome)}</h1>
      </div>

      {url ? (
        <EspacoVideo key={nome} url={url} titulo={nomeLimpo(nome)} onAbrir={() => setCinema(true)} lateral={lateralNode} onLateral={setLateral} />
      ) : (
        <div className="relative flex-1 min-h-[48px] my-2.5 [@media(max-height:690px)]:my-1 rounded-cartao border border-dashed border-linha px-3.5 py-3 overflow-hidden" data-testid="sem-video">
          <div className="text-selo font-extrabold tracking-[0.14em] uppercase" style={{ color: "rgb(var(--cor-marca-texto))" }}>Como aplicar</div>
          <div className="text-corpo leading-snug mt-1">{def.como}</div>
          <div className="text-selo font-extrabold tracking-[0.14em] uppercase text-texto-2 mt-3">O que o teste mostra</div>
          <div className="text-apoio leading-snug mt-0.5 text-texto-2">{def.o}</div>
          <TextoDestacado compacto className="mt-3" texto={"Este exercício ainda não tem vídeo na biblioteca. Dá para anexar um na biblioteca de exercícios."} />
          <button type="button" onClick={() => { setGuiaAba("preparar"); setInfo(true); }} data-testid="abrir-guia" className="mt-3 min-h-[44px] w-full rounded-controle bg-superficie-2 border border-linha text-apoio font-extrabold toque">Abrir o guia completo do teste</button>
        </div>
      )}

      <div className="flex-shrink-0 space-y-1.5">
        {!(lateral && vertical) && <CaixaInfo rotulo="Última vez" testid="ultima-teste" aria={textoUltimo ? `Última vez: ${textoUltimo}` : "Primeira vez neste teste"}>{textoUltimo || `Primeira vez: serve de ponto de partida · ${descricaoMedida(def)}`}</CaixaInfo>}
        {url && <CaixaInfo rotulo="Guia" icone={IconInfo} onClick={() => { setGuiaAba("preparar"); setInfo(true); }} testid="como-aplicar" aria="Abrir o guia de aplicação deste teste">{def.como}</CaixaInfo>}
      </div>

      {/* tentativas e entrada do resultado */}
      <div className="flex-shrink-0 mt-2">
        <div className="flex items-center gap-1.5 mb-1.5" role="tablist" aria-label={`${rotuloTent}s`}>
          {d.tent.map((t, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === tentativa} onClick={() => setTentativa(i)} className={`h-9 min-w-[40px] px-2.5 rounded-controle border-[1.5px] text-legenda font-extrabold ${i === tentativa ? "bg-marca border-marca text-sobre-marca" : "border-linha bg-superficie text-texto-2"}`}>{i + 1}</button>
          ))}
          {d.tent.length < MAX_TENTATIVAS && (
            <button type="button" onClick={() => { mudar(nome, (x) => ({ ...x, tent: [...x.tent, { ...x.tent[x.tent.length - 1] }] })); setTentativa(d.tent.length); }} className="h-9 px-2.5 rounded-controle border-[1.5px] border-dashed border-linha text-legenda font-extrabold text-marca-texto" data-testid="mais-tentativa">+ {rotuloTent.toLowerCase()}</button>
          )}
          {guiaDoTeste(def).tempo && (
            <button type="button" onClick={() => { setGuiaAba("aplicar"); setInfo(true); }} aria-label="Abrir o relógio do teste" data-testid="abrir-relogio" className="h-9 w-9 rounded-controle border-[1.5px] border-linha bg-superficie text-marca-texto flex items-center justify-center flex-shrink-0"><IconTimer size={15} /></button>
          )}
          <span className="ml-auto text-legenda font-extrabold text-right truncate min-w-0" style={{ color: temResultado ? "rgb(var(--cor-marca-texto))" : undefined }} data-testid="resultado-atual">
            {temResultado ? <>{def.medida === "carga" ? "1RM est. " : d.tent.length > 1 ? "Melhor " : ""}{textoResultado(def, r.atual)}</> : <span className="text-texto-2">{dicaDeMelhora(def)}</span>}
          </span>
        </div>
        {def.medida === "carga" ? (
          <div className="flex gap-2">
            <Entrada rotulo="Carga" unidade="kg" valor={tent.carga} onChange={(v) => mudaTent("carga", v)} passo={2.5} placeholder={String(melhorSerieAnt ? fmt(melhorSerieAnt.carga, 1) : "0").replace(".", ",")} testid="entrada-carga" />
            <Entrada rotulo="Reps" valor={tent.reps} onChange={(v) => mudaTent("reps", v)} passo={1} placeholder="0" testid="entrada-reps" />
          </div>
        ) : def.medida === "reps" ? (
          <Entrada rotulo="Repetições" unidade={def.unidade === "reps" ? "" : def.unidade} valor={tent.reps} onChange={(v) => mudaTent("reps", v)} passo={1} placeholder={ultimo ? String(Math.round(ultimo.v)) : "0"} testid="entrada-reps" />
        ) : (
          <Entrada rotulo="Resultado" unidade={def.unidade} valor={tent.valor} onChange={(v) => mudaTent("valor", v)} passo={passoDoValor(def)} placeholder={ultimo ? String(fmt(ultimo.v, def.casas ?? 1)) : "0"} testid="entrada-valor" />
        )}
      </div>

      {/* execução (nota do personal) e observação */}
      <div className="flex items-center gap-2 flex-shrink-0 mt-2">
        <span className="text-selo font-extrabold tracking-[0.16em] uppercase text-texto-2 w-[62px] flex-shrink-0">Execução</span>
        <div className="flex-1 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Nota de execução do teste">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={d.execucao === n} aria-label={`Execução ${n} de 5`} onClick={() => mudar(nome, (x) => ({ ...x, execucao: x.execucao === n ? null : n }))} className={`h-[38px] rounded-controle border-[1.5px] text-corpo font-extrabold ${d.execucao === n ? "bg-marca border-marca text-sobre-marca" : "border-linha bg-superficie text-texto-2"}`}>{n}</button>
          ))}
        </div>
        <button type="button" onClick={() => setGravando(true)} aria-label={d.video ? "Execução gravada. Toque para ver ou trocar" : "Gravar a execução em vídeo"} data-testid="abrir-gravar-execucao" className={`relative w-[38px] h-[38px] rounded-controle border-[1.5px] flex items-center justify-center flex-shrink-0 ${d.video ? "border-marca text-marca-texto bg-marca-fraca" : "border-linha text-texto-2 bg-superficie"}`}>
          {envios[nome]?.enviando ? <Spinner size={14} color="rgb(var(--cor-marca))" /> : <IconCamera size={16} />}
        </button>
        <button type="button" onClick={() => setObsAberta(true)} aria-label="Observação do teste" className={`w-[38px] h-[38px] rounded-controle border-[1.5px] flex items-center justify-center flex-shrink-0 ${d.comentario ? "border-marca text-marca-texto bg-marca-fraca" : "border-linha text-texto-2 bg-superficie"}`}><IconInfo size={16} /></button>
      </div>

      <div className="flex gap-2 flex-shrink-0 mt-2.5">
        <button type="button" onClick={() => setIndice((i) => Math.max(0, i - 1))} disabled={indice === 0} aria-label="Teste anterior" className="w-[56px] min-h-[54px] [@media(max-height:690px)]:min-h-[50px] rounded-cartao bg-superficie-2 border border-linha flex items-center justify-center disabled:opacity-35 toque"><IconChevronLeft size={20} /></button>
        <PrimaryButton seta onClick={() => (ehUltimo ? setFase("revisao") : setIndice((i) => i + 1))} data-testid="proximo-teste" className="!mt-0 flex-1 !min-h-[54px] [@media(max-height:690px)]:!min-h-[50px]">
          <span className="truncate min-w-0">{ehUltimo ? "Revisar e registrar" : temResultado ? "Próximo teste" : "Pular para o próximo"}</span>
        </PrimaryButton>
      </div>

      {info && (
        <GuiaDoTeste
          def={def}
          titulo={nomeLimpo(nome)}
          explicacaoBiblioteca={ex?.explicacao}
          aba={guiaAba}
          onAba={setGuiaAba}
          feitos={passosFeitos[nome] || []}
          onPasso={marcarPasso}
          cron={cron && cron.nome === nome ? cron : null}
          onIniciar={iniciarRelogio}
          onParar={pararRelogio}
          onZerar={zerarRelogio}
          onUsar={usarTempo}
          onClose={() => setInfo(false)}
        />
      )}
      {obsAberta && (
        <Sheet title="Observação do teste" onClose={() => setObsAberta(false)}>
          <textarea className="w-full rounded-cartao bg-superficie-2 border border-linha p-3 text-corpo resize-none" rows={3} maxLength={200} autoFocus placeholder="Ex.: amplitude, ritmo, compensação" aria-label="Observação do teste" value={d.comentario} onChange={(e) => mudar(nome, (x) => ({ ...x, comentario: e.target.value }))} />
          <PrimaryButton onClick={() => setObsAberta(false)}>Pronto</PrimaryButton>
        </Sheet>
      )}
      {gravando && (
        <GravarExecucao
          nome={nomeLimpo(nome)}
          video={d.video}
          envio={envios[nome]}
          onArquivo={(f) => enviarVideo(nome, f)}
          onRemover={() => removerVideo(nome)}
          anterior={[...pontos].reverse().find((p) => p.temVideo) || null}
          onComparar={() => { setGravando(false); setComparando(true); }}
          onClose={() => setGravando(false)}
        />
      )}
      {comparando && <ComparadorExecucao nome={nome} titulo={nomeLimpo(nome)} pontos={pontos} atual={locais[nome] ? { url: locais[nome] } : null} onClose={() => setComparando(false)} />}
      {saindo && (
        <Sheet title="Sair dos testes?" onClose={() => setSaindo(false)}>
          <TextoDestacado compacto texto={"O que você lançou fica guardado neste aparelho: dá para voltar à escolha e continuar. Nada foi registrado no histórico do aluno ainda."} />
          <PrimaryButton onClick={() => setSaindo(false)}>Continuar testando</PrimaryButton>
          {temAlgo && <OutlineButton onClick={() => { setSaindo(false); setFase("revisao"); }} data-testid="encerrar-e-registrar">Encerrar e registrar o que foi feito</OutlineButton>}
          <OutlineButton onClick={sair}>Voltar à escolha dos testes</OutlineButton>
          <OutlineButton onClick={descartar}>Descartar tudo</OutlineButton>
        </Sheet>
      )}
      {cinema && url && <VideoCinema url={url} titulo={nomeLimpo(nome)} onFechar={() => setCinema(false)} />}
    </div>
  );
}
