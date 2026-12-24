import React, { useEffect, useMemo, useRef, useState } from "react";
import { NoCampo } from "../../components/Campo";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useAlunos, useRecomendacao, useTreinoMontado, useSemanasDoModelo, useCatalogoPeriodizacao, useTreinosTemplates, useTreinoAtribuido, useExercicios, useApiPost, useComplementosSugeridos, useMetodosSugeridos, useSaude, useCicloDoAluno, useDiagnosticoDoAluno } from "../../hooks/useData";
import { Card, Chip, PrimaryButton, OutlineButton, Recolhe, Spinner, SectionLabel, TextoDestacado, BotaoPequeno } from "../../components/ui";
import { useToast } from "../../components/Toast";
import CartaoModelo from "../../components/periodizacao/CartaoModelo";
import GradeSemanas from "../../components/periodizacao/GradeSemanas";
import SeletorTipo from "../../components/periodizacao/SeletorTipo";
import Variaveis, { VARIAVEIS_PADRAO, resumoVariaveis } from "../../components/periodizacao/Variaveis";
import RecadoAluno from "../../components/periodizacao/RecadoAluno";
import Secao from "../../components/periodizacao/Secao";
import Complementos, { COMPLEMENTOS_VAZIO, resumoComplementos, complementosDosDias } from "../../components/periodizacao/Complementos";
import NomesDoPrograma from "../../components/periodizacao/NomesDoPrograma";
import MetodosAvancados, { METODOS_VAZIO, resumoMetodos, metodosDosDias } from "../../components/periodizacao/MetodosAvancados";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import { suave } from "../../lib/tema";
import { IconBlocks, IconCheck } from "../../icons";
import BotaoVoltar from "../../components/BotaoVoltar";
import AvisoSaude from "../../components/AvisoSaude";
import MontadoDoZero from "../../components/treino/MontadoDoZero";
import { Sugerido } from "../../components/corrida/FiltrosManuais";
import BarraDePassos from "../../components/BarraDePassos";
import CicloDoAluno from "../../components/CicloDoAluno";
import DiagnosticoDoAluno from "../../components/DiagnosticoDoAluno";
import AdaptarTreino, { chaveTroca } from "../../components/periodizacao/AdaptarTreino";
import { REGIOES_CUIDADO as RESTRICOES } from "../../lib/saude";
import { NIVEIS, OBJETIVOS } from "../../lib/perfilAluno";
import { MODOS } from "../../lib/corridaUi";

const MARCA = "rgb(var(--cor-marca))";
const LOCAIS = [["academia", "Academia completa"], ["maquinas", "Só máquinas"], ["casa", "Em casa"]];
// Foco opcional do modelo: o app sobe na lista os treinos prontos com esse foco (feminino, glúteos, abdômen, peito, costas, implementos, Hyrox, endurance).
const FOCOS = [["feminino", "Feminino"], ["gluteo", "Glúteos"], ["abdomen", "Abdômen e core"], ["peito", "Peitoral"], ["costas", "Costas"], ["implementos", "Funcional com implementos"], ["hyrox", "Hyrox"], ["endurance", "Endurance"]];
// O que o personal escolheu por último (mobilidade, alongamento, cardio) vira o ponto de partida do próximo aluno.
const CHAVE_PADRAO_COMPLEMENTOS = "foco:complementos:padrao";
const lerPadraoComplementos = () => {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE_PADRAO_COMPLEMENTOS) || "null");
    return v && typeof v === "object" ? { ...COMPLEMENTOS_VAZIO, ...v } : COMPLEMENTOS_VAZIO;
  } catch {
    return COMPLEMENTOS_VAZIO;
  }
};
const temComplemento = (c) => !!c && (c.mobilidade || c.alongamento || c.cardio);
const nomeDe = (lista, chave) => (lista.find(([v]) => v === chave) || [])[1] || "";
// Três passos nomeados para quem monta: Objetivo (como montar e o que pedir) → Plano sugerido → Ajustes. Por dentro são quatro telas
// (modo e filtros formam o Objetivo); o número do passo na barra é calculado por `passoNaBarra`.
const PASSOS = ["Objetivo", "Plano sugerido", "Ajustes"];
const passoNaBarra = (passo) => (passo <= 2 ? 1 : passo - 1);
// O treino do zero existe para musculação (e as modalidades que a usam); as outras seguem pelos modelos da biblioteca.
const MODALIDADES_DO_ZERO = ["musculacao", "ambos", "idosos", "jovens"];

const Grupo = ({ titulo, children }) => (
  <div className="mt-5">
    <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mb-2">{titulo}</div>
    <div className="fileira flex-wrap gap-2">{children}</div>
  </div>
);

const Bloco = ({ titulo, dica, children }) => (
  <section className="mt-7">
    <div className="font-display font-bold text-corpo">{titulo}</div>
    {dica && <TextoDestacado compacto className="mt-0.5" texto={dica} />}
    {children}
  </section>
);

const body = (v) => ({ volume: v.volume, esforco: v.esforco, reps: v.reps || null, leve: v.leve || null });

// Assistente de periodização. Modo automático: o app sugere o tipo pelo perfil. Modo manual: o personal escolhe o tipo.
// Nos dois: filtros (nível, tipo, variáveis) -> sugestão de periodização e treinos -> ajustes semana a semana e o recado
// para o aluno -> atribuir. Tudo pode ser mudado. Com ?editar=1 abre direto nos ajustes da periodização que o aluno já tem.
export default function GerarPlano() {
  const { alunoId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const post = useApiPost();
  const { data: alunos, loading: carregandoAlunos } = useAlunos();
  const { data: templates } = useTreinosTemplates();
  const { data: exercicios } = useExercicios();
  const { data: catalogo } = useCatalogoPeriodizacao();
  const { data: atual, loading: carregandoTreino } = useTreinoAtribuido(alunoId);
  const recomendar = useRecomendacao();
  const montar = useTreinoMontado();
  const semanasDoModelo = useSemanasDoModelo();
  const aluno = (alunos || []).find((a) => a.id === alunoId);
  const perAtual = atual?.programa?.periodizacao || null;
  const editar = params.get("editar") === "1";
  // A ficha de saúde do aluno é a fonte dos cuidados: o plano já nasce com o que está registrado e o que o personal marca aqui volta para a ficha.
  const saude = useSaude(alunoId);
  // Como foi o ciclo anterior: aderência e se o próximo progride ou recomeça mais leve (a decisão é do personal).
  const ciclo = useCicloDoAluno(alunoId);
  // O diagnóstico que o aluno respondeu (ou as alternativas do sistema onde ficou em branco). Com ?auto=1 a sugestão já sai montada com ele.
  const diag = useDiagnosticoDoAluno(alunoId);
  // ?renovar=1: o ciclo terminou. Abre a sugestão já montada com o diagnóstico; se a aderência ficou abaixo do mínimo, o próximo ciclo já vem mais leve.
  const renovar = params.get("renovar") === "1";
  const auto = params.get("auto") === "1" || renovar;

  const [passo, setPasso] = useState(1);
  const [modo, setModo] = useState("auto");
  const [perfil, setPerfil] = useState({ objetivo: "hipertrofia", nivel: "intermediario", dias: 3, local: "academia", restricoes: [], pausa: false });
  const [tipo, setTipo] = useState(null);
  const [variaveis, setVariaveis] = useState(VARIAVEIS_PADRAO);
  const [buscando, setBuscando] = useState(false);
  const [rec, setRec] = useState(null);
  const [modelo, setModelo] = useState(null);
  const [semanas, setSemanas] = useState([]);
  const [avisos, setAvisos] = useState([]);
  const [treinoSel, setTreinoSel] = useState(null);
  const [montado, setMontado] = useState(null); // o treino montado do zero para o perfil
  const [ajMontado, setAjMontado] = useState({}); // o que o personal mexeu com um toque: divisao, volume, minutos, enfase, variar
  const [montando, setMontando] = useState(false);
  const [ajuste, setAjuste] = useState("automatico");
  const [modoLiberacao, setModoLiberacao] = useState(null); // null: vale a regra padrão do personal (Combinados)
  const [sessoes, setSessoes] = useState(3);
  const [reiniciar, setReiniciar] = useState(false);
  const [porque, setPorque] = useState("");
  const [orientacao, setOrientacao] = useState("");
  const [porqueMexido, setPorqueMexido] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [builder, setBuilder] = useState(false);
  const iniciou = useRef(false);
  const sugerirComplementos = useComplementosSugeridos();
  const [modalidade, setModalidade] = useState("musculacao");
  const [aberta, setAberta] = useState("modalidade");
  const sugerirMetodos = useMetodosSugeridos();
  const [metodosCfg, setMetodosCfg] = useState(METODOS_VAZIO);
  const [metodosMexido, setMetodosMexido] = useState(false);
  const [sugMetodos, setSugMetodos] = useState(null);
  const [complementos, setComplementos] = useState(lerPadraoComplementos);
  const [compMexido, setCompMexido] = useState(false);
  const [sug, setSug] = useState(null);
  const [nomePrograma, setNomePrograma] = useState("");
  const [nomesDias, setNomesDias] = useState([]);
  // Trocas de exercício aceitas em "Adaptar aos cuidados": { "dia|indice": { de, por } }. Valem só para o treino escolhido.
  const [trocas, setTrocas] = useState({});
  const [abertaFim, setAbertaFim] = useState(null);
  const [todosTreinos, setTodosTreinos] = useState(false);
  // O que o diagnóstico acrescenta ao perfil: tempo por treino, cuidado com o esforço e semanas até a meta do aluno.
  const [extras, setExtras] = useState({ minutos: null, conservador: false, semanas: null });
  const [abertaDiag, setAbertaDiag] = useState(null);
  const autoFeito = useRef(false);

  const modelos = catalogo?.modelos || [];
  const familias = catalogo?.familias || [];
  const modalidades = catalogo?.modalidades || [];

  // O nível do aluno já vem preenchido.
  useEffect(() => {
    if (aluno?.nivel && NIVEIS.some(([v]) => v === aluno.nivel)) setPerfil((p) => ({ ...p, nivel: aluno.nivel }));
  }, [aluno?.nivel]);

  // O objetivo da ficha também já vem escolhido.
  useEffect(() => {
    if (aluno?.objetivo && OBJETIVOS.some(([v]) => v === aluno.objetivo)) setPerfil((p) => ({ ...p, objetivo: aluno.objetivo }));
  }, [aluno?.objetivo]);

  // A modalidade do cadastro do aluno já vem escolhida.
  useEffect(() => {
    if (aluno?.modalidade && modalidades.some((m) => m.chave === aluno.modalidade)) setModalidade(aluno.modalidade);
  }, [aluno?.modalidade, modalidades.length]);

  // Sugestão de mobilidade, alongamento e cardio para este aluno: muda com o perfil, a modalidade e os cuidados.
  const chaveSugestao = JSON.stringify([aluno?.id, perfil.objetivo, perfil.nivel, perfil.restricoes, perfil.pausa, modalidade, aluno?.idade, extras.conservador]);
  useEffect(() => {
    if (!aluno) return undefined;
    let vivo = true;
    const t = setTimeout(() => {
      sugerirComplementos({ alunoId: aluno.id, objetivo: perfil.objetivo, nivel: perfil.nivel, idade: aluno.idade || undefined, restricoes: perfil.restricoes, pausa: perfil.pausa, modalidade, conservador: extras.conservador })
        .then((r) => vivo && setSug(r))
        .catch(() => vivo && setSug(null));
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveSugestao]);

  // Sugestão de métodos avançados pelo perfil. Enquanto o personal não mexeu, a escolha acompanha a sugestão.
  const chaveMetodos = JSON.stringify([aluno?.id, perfil.objetivo, perfil.nivel, perfil.dias, perfil.restricoes, perfil.pausa, modalidade, aluno?.idade, extras.conservador]);
  useEffect(() => {
    if (!aluno) return undefined;
    let vivo = true;
    const t = setTimeout(() => {
      sugerirMetodos({ objetivo: perfil.objetivo, nivel: perfil.nivel, dias: perfil.dias, idade: aluno.idade || undefined, restricoes: perfil.restricoes, pausa: perfil.pausa, modalidade, conservador: extras.conservador })
        .then((r) => {
          if (!vivo) return;
          setSugMetodos(r);
          setMetodosCfg((atual) => (metodosMexido || editar ? atual : { incluir: !!r.incluir, metodos: r.metodos || [], intensidade: r.intensidade || "moderada" }));
        })
        .catch(() => vivo && setSugMetodos(null));
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveMetodos]);

  // Modo editar: abre nos ajustes da periodização que o aluno já tem.
  useEffect(() => {
    if (!editar || iniciou.current || carregandoTreino || !perAtual?.semanas) return;
    iniciou.current = true;
    const doCatalogo = modelos.find((m) => m.chave === perAtual.modelo);
    setModelo(doCatalogo || { chave: perAtual.modelo, nome: perAtual.nome, resumo: perAtual.explicacao, paraQuem: perAtual.paraQuem, evidencia: perAtual.evidencia });
    setSemanas(perAtual.semanas);
    setAjuste(perAtual.ajuste || "automatico");
    setSessoes(perAtual.sessoesPorSemana || atual?.programa?.dias?.length || 3);
    setPorque(perAtual.porque || "");
    setOrientacao(perAtual.orientacao || "");
    setPorqueMexido(true);
    if (perAtual.variaveis) setVariaveis({ ...VARIAVEIS_PADRAO, ...perAtual.variaveis, reps: perAtual.variaveis.reps || "", leve: perAtual.variaveis.leve === 0 ? "nenhuma" : perAtual.variaveis.leve ? String(perAtual.variaveis.leve) : "" });
    setTreinoSel("atual");
    setComplementos(complementosDosDias(atual?.programa?.dias) || COMPLEMENTOS_VAZIO);
    setMetodosCfg(metodosDosDias(atual?.programa?.dias) || METODOS_VAZIO);
    setPasso(4);
  }, [editar, carregandoTreino, perAtual, atual, modelos]);

  const mudarPerfil = (patch) => setPerfil((p) => ({ ...p, ...patch }));
  const cuidadosDaFicha = useRef(false);
  useEffect(() => {
    if (cuidadosDaFicha.current || !saude.data) return;
    cuidadosDaFicha.current = true;
    if (saude.data.regioes.length) setPerfil((p) => ({ ...p, restricoes: saude.data.regioes }));
  }, [saude.data]);
  const alternarCuidado = (v) => {
    const lista = alternar(perfil.restricoes, v);
    mudarPerfil({ restricoes: lista });
    saude.salvar({ regioes: lista }).catch((err) => toast(err.message || "Não consegui guardar o cuidado na ficha do aluno."));
  };
  const mudarComplementos = (c) => {
    setCompMexido(true);
    setComplementos(c);
  };
  const mudarMetodos = (c) => {
    setMetodosMexido(true);
    setMetodosCfg(c);
  };
  const usarSugestaoMetodos = () => mudarMetodos({ incluir: !!sugMetodos?.incluir, metodos: sugMetodos?.metodos || [], intensidade: sugMetodos?.intensidade || "moderada" });
  const usarSugestao = () => mudarComplementos({ mobilidade: !!sug?.mobilidade, alongamento: sug?.alongamento || null, cardio: sug?.cardio || null, cardioMin: sug?.cardioMin || 10 });
  const alternar = (lista, v) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);
  const textoPorque = (m, motivos) => (m ? [m.paraAluno || m.resumo, ...(motivos || []).filter((x) => !/^Atenção|^Você escolheu/.test(x)).slice(0, 2)].join(" ").slice(0, 600) : "");

  const escolherModo = (m) => {
    setModo(m);
    setAberta(m === "manual" ? "tipo" : "modalidade");
    if (m === "manual" && !tipo) setTipo(modelos.find((x) => x.niveis?.includes(perfil.nivel) && x.objetivos?.includes(perfil.objetivo))?.chave || modelos[0]?.chave || null);
    if (m === "auto") setTipo(null);
    setPasso(2);
  };

  // O perfil que o montador do zero recebe: o mesmo da sugestão, sem as variáveis da periodização.
  const consultaMontado = (p, mod, x) => ({ ...p, modalidade: mod, idade: aluno?.idade || undefined, genero: aluno?.genero || undefined, ...(x.minutos ? { minutos: x.minutos } : {}), ...(x.conservador ? { conservador: true } : {}) });
  const ajustarMontado = async (patch) => {
    const novo = { ...ajMontado, ...patch };
    setAjMontado(novo);
    setMontando(true);
    try {
      setMontado(await montar(consultaMontado(perfil, modalidade, extras), novo));
    } catch (err) {
      toast(err.message || "Não consegui refazer o treino agora.");
    } finally {
      setMontando(false);
    }
  };

  // Sem argumento usa o que está na tela; o diagnóstico passa o perfil dele para a sugestão sair de uma vez.
  const verSugestao = async (de = {}) => {
    const p = de.perfil || perfil;
    const x = de.extras || extras;
    setBuscando(true);
    try {
      const r = await recomendar({ ...p, modalidade: de.modalidade || modalidade, idade: aluno?.idade || undefined, genero: aluno?.genero || undefined, tipo: tipo || undefined, ...body(de.variaveis || variaveis), ...(x.minutos ? { minutos: x.minutos } : {}), ...(x.conservador ? { conservador: true } : {}), ...(x.semanas ? { semanas: x.semanas } : {}) });
      const m = MODALIDADES_DO_ZERO.includes(de.modalidade || modalidade) ? await montar(consultaMontado(p, de.modalidade || modalidade, x)).catch(() => null) : null;
      setMontado(m);
      setAjMontado({});
      setRec(r);
      setModelo(r.modelo);
      setSemanas(r.semanas);
      setAvisos(r.avisos || []);
      setSessoes(p.dias);
      // Com o diagnóstico, o porquê já abre escrito com o que o aluno respondeu (o personal revisa e muda o que quiser).
      if (!porqueMexido) setPorque(de.recado ? `${de.recado} ${r.porque || textoPorque(r.modelo, r.motivos)}`.slice(0, 600) : r.porque || textoPorque(r.modelo, r.motivos));
      setTreinoSel(m ? "montado" : r.treinos?.[0]?.id || (atual?.programa?.dias?.length ? "atual" : null));
      setPasso(3);
    } catch (err) {
      toast(err.message || "Não consegui montar a sugestão agora. Tente de novo.");
    } finally {
      setBuscando(false);
    }
  };

  // Perfil do diagnóstico direto na sugestão: objetivo, nível, dias, local, cuidados, pausa, foco, modalidade, esforço, semana leve, tempo e meta.
  const montarComDiagnostico = async () => {
    const pf = diag.data?.perfil;
    if (!pf) return;
    const recomecarLeve = renovar && ciclo.data?.decisao === "reconstruir";
    const novoPerfil = { objetivo: pf.objetivo, nivel: pf.nivel, dias: Math.min(6, Math.max(1, pf.dias)), local: pf.local, restricoes: pf.restricoes, condicoes: pf.condicoes || [], pausa: pf.pausa || recomecarLeve, foco: pf.foco };
    const novaModalidade = modalidades.some((m) => m.chave === pf.modalidade) ? pf.modalidade : "musculacao";
    const novasVariaveis = { ...VARIAVEIS_PADRAO, esforco: pf.esforco, leve: pf.leve || "" };
    const novosExtras = { minutos: pf.minutos, conservador: pf.conservador, semanas: pf.semanas || null };
    cuidadosDaFicha.current = true;
    setPerfil(novoPerfil);
    setModalidade(novaModalidade);
    setVariaveis(novasVariaveis);
    setExtras(novosExtras);
    setModo("auto");
    setTipo(null);
    await verSugestao({ perfil: novoPerfil, modalidade: novaModalidade, variaveis: novasVariaveis, extras: novosExtras, recado: diag.data.recado });
  };

  // Chegou pelo aviso "aluno respondeu o diagnóstico" (ou por "Montar com o diagnóstico"): a sugestão já abre pronta no passo 3.
  useEffect(() => {
    if (!auto || editar || autoFeito.current) return;
    if (!aluno || !diag.data || !saude.data || !catalogo || carregandoTreino || (renovar && ciclo.loading)) return;
    autoFeito.current = true;
    montarComDiagnostico();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, editar, aluno, diag.data, saude.data, catalogo, carregandoTreino, ciclo.loading]);

  const trocarModelo = async (m, n, vars = variaveis) => {
    setBuscando(true);
    try {
      const r = await semanasDoModelo(m.chave, n || m.semanasPadrao, body(vars));
      setModelo(m);
      setSemanas(r.semanas);
      setAvisos(r.avisos || []);
      if (!porqueMexido && m.chave !== modelo?.chave) setPorque(textoPorque(m, []));
    } catch (err) {
      toast(err.message || "Não foi possível carregar essa periodização.");
    } finally {
      setBuscando(false);
    }
  };

  const opcoesModelos = useMemo(() => (rec ? [rec.modelo, ...(rec.alternativas || [])] : []), [rec]);
  const tpl = (templates || []).find((t) => t.id === treinoSel) || null;
  const usandoAtual = treinoSel === "atual" && !!atual?.programa?.dias?.length;
  const periodizacao = modelo ? { modelo: modelo.chave, nome: modelo.nome, semanas, ajuste, sessoesPorSemana: sessoes, porque: porque.trim(), orientacao: orientacao.trim(), variaveis: body(variaveis), ...(modoLiberacao && !usandoAtual ? { liberacao: { modo: modoLiberacao, liberadas: [] } } : {}), ...(reiniciar ? { inicio: new Date().toISOString() } : {}) } : null;
  const resumoVar = resumoVariaveis(variaveis);
  const usandoMontado = treinoSel === "montado" && !!montado;
  const temTreino = !!tpl || usandoAtual || usandoMontado;
  const nomeOriginal = usandoAtual ? atual?.blocoNome : usandoMontado ? montado.nome : tpl?.nome;
  const diasBase = usandoAtual ? atual.programa.dias : usandoMontado ? montado.dias : tpl?.dias || [];

  // Os nomes do programa e de cada treino vêm do treino escolhido e o personal troca como quiser.
  useEffect(() => {
    setNomePrograma(nomeOriginal || "");
    setNomesDias(diasBase.map((d) => ({ nome: d.nome || "", original: d.nome || "" })));
    setTrocas({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treinoSel, tpl?.id, usandoAtual, atual?.blocoNome, montado]);

  const regioes = useMemo(() => [...new Set([...(perfil.restricoes || []), ...(sug?.regioes || [])])], [perfil.restricoes, sug]);
  const cfgComplementos = temComplemento(complementos) ? { ...complementos, regioes, local: perfil.local } : null;
  const diasComNomes = diasBase.map((d, i) => ({
    ...d,
    nome: (nomesDias[i]?.nome || "").trim() || d.nome,
    exercicios: (d.exercicios || []).map((e, j) => {
      const t = trocas[chaveTroca(i, j)];
      return t ? { ...e, nome: t.por.nome, videoUrl: t.por.videoUrl || undefined, exercicioId: undefined, trocadoDe: e.trocadoDe || e.nome } : e;
    }),
  }));
  const nomeFinal = (nomePrograma || "").trim() || nomeOriginal || "";
  // Em um programa que o aluno já tem, mobilidade/alongamento/cardio só mudam se o personal mexeu neles.
  const corpoComplementos = usandoAtual ? (compMexido ? { complementos: cfgComplementos } : {}) : cfgComplementos ? { complementos: cfgComplementos } : {};

  // Métodos avançados: só vão se o personal ligou (ou, em programa que já existe, mexeu). Desligar tira os que o sistema pôs.
  const corpoMetodos = usandoAtual && !metodosMexido ? {} : { metodos: metodosCfg.incluir ? { metodos: metodosCfg.metodos, intensidade: metodosCfg.intensidade } : { metodos: [], intensidade: "leve" } };

  const atribuir = async () => {
    if (!periodizacao || !temTreino) {
      toast("Escolha o treino que combina com a periodização.");
      return;
    }
    setSalvando(true);
    try {
      if (usandoAtual) {
        await post("/api/treinos-atribuidos?acao=atualizar-programa", { alunoId, blocoNome: nomeFinal, descricao: atual.programa.descricao, semanasTotais: semanas.length, dias: diasComNomes, periodizacao, ...corpoComplementos, ...corpoMetodos });
        toast("Periodização atualizada. O aluno já vê a semana nova.", "ok");
      } else {
        await post("/api/treinos-atribuidos", { alunoId, blocoNome: nomeFinal, descricao: usandoMontado ? montado.descricao : tpl.descricao, semanasTotais: semanas.length, dias: diasComNomes, ...(usandoMontado ? {} : { templateId: tpl.id }), periodizacao, ...corpoComplementos, ...corpoMetodos });
        if (cfgComplementos) {
          try {
            localStorage.setItem(CHAVE_PADRAO_COMPLEMENTOS, JSON.stringify({ mobilidade: complementos.mobilidade, alongamento: complementos.alongamento, cardio: complementos.cardio, cardioMin: complementos.cardioMin }));
          } catch {
            /* sem armazenamento: o padrão só não é lembrado */
          }
        }
        toast(`Periodização atribuída${aluno ? ` a ${aluno.nome}` : ""}. Ela já aparece no app do aluno.`, "ok");
      }
      navigate(`/treinador/alunos/${alunoId}?aba=treino`);
    } catch (err) {
      toast(err.message || "Não foi possível atribuir agora.");
    } finally {
      setSalvando(false);
    }
  };

  const removerPeriodizacao = async () => {
    setSalvando(true);
    try {
      await post("/api/treinos-atribuidos?acao=atualizar-programa", { alunoId, blocoNome: atual.blocoNome, descricao: atual.programa.descricao, semanasTotais: atual.semanasTotais, dias: atual.programa.dias, periodizacao: null });
      toast("Periodização removida. Os treinos continuam como estão.", "ok");
      navigate(`/treinador/alunos/${alunoId}?aba=treino`);
    } catch (err) {
      toast(err.message || "Não foi possível remover agora.");
    } finally {
      setSalvando(false);
    }
  };

  if (carregandoAlunos || (editar && carregandoTreino)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color={MARCA} />
      </div>
    );
  }
  if (!aluno) {
    return (
      <div className="px-[18px] pt-6">
        <div className="text-sm text-texto-2">Aluno não encontrado.</div>
      </div>
    );
  }

  // O painel do diagnóstico abre sozinho na sugestão quando há algo que o personal precisa conferir.
  const diagAberto = abertaDiag ?? (passo === 3 && (diag.data?.avisos || []).some((a) => a.tipo === "atencao"));
  const alternarSecao = (id) => setAberta((x) => (x === id ? null : id));
  const alternarFim = (id) => setAbertaFim((x) => (x === id ? null : id));
  const blocoFinal = (
    <>
      {diasBase.length > 0 && <AdaptarTreino alunoId={alunoId} dias={diasBase} regioes={regioes} trocas={trocas} onTrocas={setTrocas} />}
      <SectionLabel>Personalizar</SectionLabel>
      <Secao id="nomes" titulo="Nome do programa e dos treinos" resumo={nomeFinal || "Dê um nome"} aberto={abertaFim === "nomes"} onToggle={() => alternarFim("nomes")} feito={!!nomeFinal}>
        <NomesDoPrograma programa={nomePrograma} onPrograma={setNomePrograma} dias={nomesDias} onDias={setNomesDias} original={nomeOriginal} />
      </Secao>
      {!usandoAtual && (
        <Secao id="liberacao" titulo="Quem libera as semanas" resumo={modoLiberacao ? nomeDe(MODOS, modoLiberacao) : "Padrão das suas regras"} aberto={abertaFim === "liberacao"} onToggle={() => alternarFim("liberacao")} feito={!!modoLiberacao}>
          <div className="space-y-1.5" role="radiogroup" aria-label="Quem libera as semanas">
            <Chip ativo={modoLiberacao == null} onClick={() => setModoLiberacao(null)} className="w-full text-left">Padrão das suas regras</Chip>
            {MODOS.map(([id, rotulo, dica]) => (
              <Chip key={id} ativo={modoLiberacao === id} onClick={() => setModoLiberacao(id)} className="w-full !justify-start text-left !h-auto py-2">{rotulo}<span className="block text-legenda font-normal opacity-80">{dica}</span></Chip>
            ))}
          </div>
        </Secao>
      )}
      <Secao id="complementos-fim" titulo="Mobilidade, alongamento e cardio" resumo={resumoComplementos(temComplemento(complementos) ? complementos : null)} aberto={abertaFim === "complementos"} onToggle={() => alternarFim("complementos")} feito={temComplemento(complementos)}>
        <Complementos valor={complementos} onChange={mudarComplementos} sugestao={sug} onUsarSugestao={usarSugestao} mexido={compMexido} />
      </Secao>
      <Secao id="metodos-fim" titulo="Métodos avançados" resumo={resumoMetodos(metodosCfg)} aberto={abertaFim === "metodos"} onToggle={() => alternarFim("metodos")} feito={metodosCfg.incluir && metodosCfg.metodos.length > 0}>
        <MetodosAvancados valor={metodosCfg} onChange={mudarMetodos} sugestao={sugMetodos} onUsarSugestao={usarSugestaoMetodos} />
      </Secao>
    </>
  );

  // O que o sistema sugere para o aluno em cada filtro (do diagnóstico, da ficha e do histórico). O personal escolhe qualquer opção.
  const pf = diag.data?.perfil;
  const sugeridoPerfil = (campo, texto) => {
    if (!pf || !texto) return null;
    const valor = campo === "dias" ? Math.min(6, Math.max(1, pf.dias)) : pf[campo];
    return <Sugerido texto={texto} igual={perfil[campo] === valor} onUsar={() => mudarPerfil({ [campo]: valor })} className="-mt-1 mb-2" />;
  };
  const voltar = () => (passo > 1 && !(editar && passo === 4) ? setPasso(passo === 4 ? 3 : passo - 1) : navigate(-1));
  const cartaoTreinos = (
    <>
      <SectionLabel>Treinos que combinam</SectionLabel>
      <div className="space-y-2" role="radiogroup" aria-label="Treinos">
        <MontadoDoZero montado={montado} selecionado={usandoMontado} ocupado={montando} onEscolher={() => setTreinoSel("montado")} onAjustar={ajustarMontado} />
        {atual?.programa?.dias?.length > 0 && (
          <button role="radio" aria-checked={treinoSel === "atual"} onClick={() => setTreinoSel("atual")} className="w-full text-left">
            <Card className="!p-3.5" style={treinoSel === "atual" ? { borderColor: suave(MARCA, 60) } : undefined}>
              <div className="font-bold text-corpo">Manter os treinos atuais do aluno</div>
              <div className="text-legenda text-texto-2 mt-0.5">{atual.blocoNome} · {atual.programa.dias.length} {atual.programa.dias.length === 1 ? "treino" : "treinos"}. Só entra a periodização por cima.</div>
            </Card>
          </button>
        )}
        {(rec?.treinos || []).map((t) => (
          <button key={t.id} role="radio" aria-checked={treinoSel === t.id} onClick={() => setTreinoSel(t.id)} className="w-full text-left">
            <Card className="!p-3.5" style={treinoSel === t.id ? { borderColor: suave(MARCA, 60) } : undefined}>
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-corpo">{t.nome}</div>
                {treinoSel === t.id && <IconCheck size={16} color={MARCA} />}
              </div>
              <div className="text-legenda text-texto-2 mt-0.5">{t.dias} {t.dias === 1 ? "treino" : "treinos"} por semana{t.porque?.length ? ` · ${t.porque.join(" · ")}` : ""}</div>
            </Card>
          </button>
        ))}
        {!montado && !rec?.treinos?.length && !atual?.programa?.dias?.length && <TextoDestacado compacto texto={"Nenhum modelo combina bem. Monte os treinos do zero em “Personalizar os treinos”."} />}
      </div>
    </>
  );

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <NoCampo><BotaoVoltar onClick={voltar} sobreCampo>Voltar</BotaoVoltar></NoCampo>

      <div className="flex items-center gap-2">
        <IconBlocks size={18} color={MARCA} />
        <div className="font-display text-secao font-bold">Periodização · {aluno.nome}</div>
      </div>
      <TextoDestacado compacto className="mt-1 mb-5" texto="Escolha o jeito de montar, filtre o que importa e receba a sugestão de periodização e treinos. Você muda o que quiser antes de atribuir." />

      <AvisoSaude saude={saude.data} alunoId={alunoId} nome={aluno.nome} travado={!!saude.data?.travado} className="mb-4" />

      {diag.data && (
        <div className="mb-4">
          <DiagnosticoDoAluno diag={diag} semAlertaParq={!!saude.data?.exigeLiberacao} aberto={diagAberto} onToggle={() => setAbertaDiag(!diagAberto)} />
        </div>
      )}

      {!editar && <CicloDoAluno ciclo={ciclo.data} leve={perfil.pausa} onLeve={() => mudarPerfil({ pausa: !perfil.pausa })} className="mb-4" />}

      <BarraDePassos passos={PASSOS} atual={passoNaBarra(passo)} />

      {passo === 1 && (
        <div className="space-y-3" role="radiogroup" aria-label="Como montar">
          {!editar && diag.data && (
            <button role="radio" aria-checked={false} onClick={montarComDiagnostico} disabled={buscando} className="w-full text-left" aria-label="Montar com o diagnóstico do aluno" data-testid="montar-com-diagnostico">
              <Card className="!p-4" style={{ borderColor: suave(MARCA, 60) }}>
                <div className="font-display font-bold text-corpo">{buscando ? "Montando…" : "Montar com o diagnóstico"}</div>
                <TextoDestacado compacto className="mt-1" texto={diag.data.respondido ? "Usa tudo que o aluno respondeu: já sai a periodização e os treinos, e você só ajusta." : "O aluno ainda não respondeu: o sistema usa alternativas seguras e avisa o que assumiu."} />
              </Card>
            </button>
          )}
          {[
            ["auto", "Automática", "Você informa o nível, o objetivo e as variáveis. O app sugere o tipo de periodização e os treinos, explicando o motivo."],
            ["manual", "Manual", "Você escolhe o tipo de periodização e as variáveis. O app monta as semanas e sugere os treinos que combinam."],
          ].map(([v, t, d]) => (
            <button key={v} role="radio" aria-checked={modo === v} onClick={() => escolherModo(v)} className="w-full text-left" aria-label={`Montar de forma ${t.toLowerCase()}`}>
              <Card className="!p-4" style={modo === v ? { borderColor: suave(MARCA, 60) } : undefined}>
                <div className="font-display font-bold text-corpo">{t}</div>
                <TextoDestacado compacto className="mt-1" texto={d} />
              </Card>
            </button>
          ))}
          {perAtual && !editar && <TextoDestacado compacto className="mt-1" texto={`O aluno já tem a periodização “${perAtual.nome}”. Ao atribuir uma nova, ela substitui a atual.`} />}
        </div>
      )}

      {passo === 2 && (
        <div>
          <div className="text-legenda font-extrabold tracking-wider uppercase text-marca-texto">{modo === "auto" ? "Modo automático" : "Modo manual"}</div>

          <Secao id="modalidade" titulo="Modalidade" resumo={nomeDe(modalidades.map((m) => [m.chave, m.nome]), modalidade) || "Escolha"} aberto={aberta === "modalidade"} onToggle={() => alternarSecao("modalidade")} feito>
            <TextoDestacado compacto texto={"Para qual modalidade é esta periodização? O app monta a sugestão a partir dela."} />
            <div className="fileira flex-wrap gap-2 mt-3" role="radiogroup" aria-label="Modalidade">
              {modalidades.map((m) => (
                <Chip key={m.chave} ativo={modalidade === m.chave} role="radio" aria-checked={modalidade === m.chave} onClick={() => { setModalidade(m.chave); setAberta(modo === "manual" ? "tipo" : "perfil"); }}>{m.nome}</Chip>
              ))}
            </div>
            {modalidades.find((m) => m.chave === modalidade)?.dica && <TextoDestacado compacto className="mt-2.5" texto={modalidades.find((m) => m.chave === modalidade).dica} />}
          </Secao>

          {modo === "manual" && (
            <Secao id="tipo" titulo="Tipo de periodização" resumo={modelos.find((m) => m.chave === tipo)?.nome.split(" (")[0] || "Escolha um tipo"} aberto={aberta === "tipo"} onToggle={() => alternarSecao("tipo")} feito={!!tipo}>
              <SeletorTipo modelos={modelos} familias={familias} valor={tipo} onChange={setTipo} perfil={perfil} />
            </Secao>
          )}

          <Secao id="perfil" titulo="Perfil do aluno" resumo={`${nomeDe(NIVEIS, perfil.nivel)} · ${nomeDe(OBJETIVOS, perfil.objetivo)} · ${perfil.dias}x · ${nomeDe(LOCAIS, perfil.local)}${perfil.restricoes.length ? ` · cuidado: ${perfil.restricoes.map((r) => nomeDe(RESTRICOES, r).toLowerCase()).join(", ")}` : ""}`} aberto={aberta === "perfil"} onToggle={() => alternarSecao("perfil")} feito>
            <Grupo titulo="Nível">
              {NIVEIS.map(([v, r]) => (
                <Chip key={v} ativo={perfil.nivel === v} onClick={() => mudarPerfil({ nivel: v })}>{r}</Chip>
              ))}
            </Grupo>
            {sugeridoPerfil("nivel", nomeDe(NIVEIS, pf?.nivel))}
            <Grupo titulo="Objetivo">
              {OBJETIVOS.map(([v, r]) => (
                <Chip key={v} ativo={perfil.objetivo === v} onClick={() => mudarPerfil({ objetivo: v })}>{r}</Chip>
              ))}
            </Grupo>
            {sugeridoPerfil("objetivo", nomeDe(OBJETIVOS, pf?.objetivo))}
            <Grupo titulo="Treinos por semana">
              {[2, 3, 4, 5, 6].map((n) => (
                <Chip key={n} ativo={perfil.dias === n} onClick={() => mudarPerfil({ dias: n })} aria-label={`${n} treinos por semana`}>{n}x</Chip>
              ))}
            </Grupo>
            {sugeridoPerfil("dias", pf ? `${Math.min(6, Math.max(1, pf.dias))}x` : "")}
            <Grupo titulo="Onde treina">
              {LOCAIS.map(([v, r]) => (
                <Chip key={v} ativo={perfil.local === v} onClick={() => mudarPerfil({ local: v })}>{r}</Chip>
              ))}
            </Grupo>
            {sugeridoPerfil("local", nomeDe(LOCAIS, pf?.local))}
            <Grupo titulo="Foco do treino (opcional)">
              {FOCOS.map(([v, r]) => (
                <Chip key={v} ativo={perfil.foco === v} onClick={() => mudarPerfil({ foco: perfil.foco === v ? undefined : v })} data-testid={`foco-${v}`}>{r}</Chip>
              ))}
            </Grupo>
            <Grupo titulo="Cuidados (ficam salvos na ficha do aluno)">
              {RESTRICOES.map(([v, r]) => (
                <Chip key={v} ativo={perfil.restricoes.includes(v)} onClick={() => alternarCuidado(v)}>{r}</Chip>
              ))}
              <Chip ativo={perfil.pausa} onClick={() => mudarPerfil({ pausa: !perfil.pausa })}>Parado há mais de 2 semanas</Chip>
            </Grupo>
          </Secao>

          {modo === "auto" && (
            <Secao id="tipo" titulo="Tipo de periodização" resumo={modelos.find((m) => m.chave === tipo)?.nome.split(" (")[0] || "O app escolhe pelo perfil"} aberto={aberta === "tipo"} onToggle={() => alternarSecao("tipo")} feito>
              <SeletorTipo modelos={modelos} familias={familias} valor={tipo} onChange={setTipo} perfil={perfil} permitirAuto />
            </Secao>
          )}

          <Recolhe titulo="Ajustes avançados (opcional)" resumo="Complementos, métodos e variáveis. O padrão já é um bom começo." data-testid="ajustes-avancados">
            <Secao id="complementos" titulo="Mobilidade, alongamento e cardio" resumo={resumoComplementos(temComplemento(complementos) ? complementos : null)} aberto={aberta === "complementos"} onToggle={() => alternarSecao("complementos")} feito={temComplemento(complementos)}>
              <Complementos valor={complementos} onChange={mudarComplementos} sugestao={sug} onUsarSugestao={usarSugestao} mexido={compMexido} />
            </Secao>

            <Secao id="metodos" titulo="Métodos avançados" resumo={resumoMetodos(metodosCfg)} aberto={aberta === "metodos"} onToggle={() => alternarSecao("metodos")} feito={metodosCfg.incluir && metodosCfg.metodos.length > 0}>
              <MetodosAvancados valor={metodosCfg} onChange={mudarMetodos} sugestao={sugMetodos} onUsarSugestao={usarSugestaoMetodos} />
            </Secao>

            <Secao id="variaveis" titulo="Variáveis" resumo={resumoVar || "Padrão do tipo"} aberto={aberta === "variaveis"} onToggle={() => alternarSecao("variaveis")} feito={!!resumoVar}>
              <TextoDestacado compacto className="mb-1" texto={"Ajustes que valem para o ciclo todo. Tudo no padrão do tipo é um bom começo."} />
              <Variaveis valor={variaveis} onChange={setVariaveis} />
            </Secao>
          </Recolhe>

          <PrimaryButton onClick={() => verSugestao()} disabled={buscando || (modo === "manual" && !tipo)} className="mt-6">
            {buscando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : modo === "auto" ? "Ver a sugestão" : "Montar com este tipo"}
          </PrimaryButton>
        </div>
      )}

      {passo === 3 && rec && modelo && (
        <div>
          <CartaoModelo modelo={modelo} motivos={modelo.chave === rec.modelo.chave ? rec.motivos : null} destaque />
          {avisos.length > 0 && (
            <div className="mt-3 rounded-cartao px-3.5 py-2.5 text-apoio leading-relaxed" style={{ background: "rgba(232,162,61,0.16)" }} role="status">
              {avisos.map((a, i) => (
                <div key={i}>{a}</div>
              ))}
            </div>
          )}
          <div className="text-legenda text-texto-2 mt-3 leading-relaxed">
            {resumoVar ? `Variáveis aplicadas: ${resumoVar}. ` : "Variáveis no padrão do tipo. "}
            <BotaoPequeno onClick={() => setPasso(2)}>Mudar filtros</BotaoPequeno>
          </div>

          {opcoesModelos.length > 1 && (
            <>
              <SectionLabel>Outras opções</SectionLabel>
              <div className="fileira" role="group" aria-label="Periodizações">
                {opcoesModelos.map((m) => (
                  <Chip key={m.chave} ativo={modelo.chave === m.chave} disabled={buscando} onClick={() => m.chave !== modelo.chave && trocarModelo(m)}>
                    {m.nome.split(" (")[0]}
                  </Chip>
                ))}
              </div>
            </>
          )}

          {modelo.semanasOpcoes?.length > 0 && (
            <Grupo titulo="Duração do ciclo">
              {modelo.semanasOpcoes.map((n) => (
                <Chip key={n} ativo={semanas.length === n} disabled={buscando} onClick={() => semanas.length !== n && trocarModelo(modelo, n)}>{n} semanas</Chip>
              ))}
            </Grupo>
          )}

          {cartaoTreinos}

          {blocoFinal}

          <SectionLabel>O que o aluno vai ler</SectionLabel>
          <RecadoAluno porque={porque} orientacao={orientacao} onPorque={(v) => { setPorque(v); setPorqueMexido(true); }} onOrientacao={setOrientacao} />

          <PrimaryButton onClick={atribuir} disabled={salvando || saude.data?.travado || !temTreino} className="mt-6">
            {salvando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : "Atribuir agora"}
          </PrimaryButton>
          <OutlineButton onClick={() => setPasso(4)}>Ajustar as semanas antes</OutlineButton>
        </div>
      )}

      {passo === 4 && modelo && (
        <div>
          {editar && <CartaoModelo modelo={modelo} />}
          {editar && blocoFinal}
          <SectionLabel>Semana a semana</SectionLabel>
          <TextoDestacado compacto className="mb-3" texto={"Cada semana ajusta o treino-base: séries a mais ou a menos, faixa de repetições e esforço (quantas repetições o aluno deixa na reserva). Toque numa semana para editar."} />
          <GradeSemanas semanas={semanas} onChange={setSemanas} />
          {!editar && (
            <BotaoPequeno onClick={() => trocarModelo(modelo, semanas.length)} className="mt-3">Restaurar o modelo original</BotaoPequeno>
          )}

          <SectionLabel>Treinos por semana</SectionLabel>
          <div className="fileira">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Chip key={n} ativo={sessoes === n} onClick={() => setSessoes(n)} aria-label={`${n} sessões por semana`}>{n}x</Chip>
            ))}
          </div>
          <TextoDestacado compacto className="mt-2" texto={"A semana do ciclo avança quando o aluno cumpre a maior parte desses treinos. Quem falta fica na mesma semana, sem perder o ciclo."} />

          <SectionLabel>Aumento de carga</SectionLabel>
          <div className="space-y-2" role="radiogroup" aria-label="Aumento de carga">
            {[["automatico", "Automático (recomendado)", "O aluno já vê a carga sugerida pelo desempenho dele. Reduzir e trocar por dor aparecem sempre para você."], ["aprovar", "Eu aprovo antes", "Aumentos de carga só aparecem para o aluno depois que você aprovar em “Ajustes da semana”."]].map(([v, t, d]) => (
              <button key={v} role="radio" aria-checked={ajuste === v} onClick={() => setAjuste(v)} className="w-full text-left">
                <Card className="!p-3.5" style={ajuste === v ? { borderColor: suave(MARCA, 60) } : undefined}>
                  <div className="font-bold text-corpo">{t}</div>
                  <TextoDestacado compacto className="mt-0.5" texto={d} />
                </Card>
              </button>
            ))}
          </div>

          {editar && (
            <>
              <SectionLabel>O que o aluno vai ler</SectionLabel>
              <RecadoAluno porque={porque} orientacao={orientacao} onPorque={(v) => { setPorque(v); setPorqueMexido(true); }} onOrientacao={setOrientacao} />
              <label className="flex items-center gap-2.5 mt-5 text-apoio min-h-[44px]">
                <input type="checkbox" checked={reiniciar} onChange={(e) => setReiniciar(e.target.checked)} className="w-5 h-5" />
                Começar um novo ciclo agora (volta para a semana 1)
              </label>
            </>
          )}

          <PrimaryButton onClick={atribuir} disabled={salvando || saude.data?.travado || !temTreino} className="mt-6">
            {salvando ? <Spinner size={18} color="rgb(var(--cor-on-marca))" /> : editar ? "Salvar periodização" : "Atribuir ao aluno"}
          </PrimaryButton>
          {temTreino && <OutlineButton onClick={() => setBuilder(true)}>Personalizar os treinos antes</OutlineButton>}
          {editar && <BotaoPequeno onClick={removerPeriodizacao} disabled={salvando} className="mt-4 w-full" variante="destrutivo">Remover a periodização (os treinos ficam)</BotaoPequeno>}
        </div>
      )}

      {builder && periodizacao && (
        <ProgramaBuilder
          key="personalizar"
          modo={usandoAtual ? "editar-atribuido" : "atribuir"}
          inicial={usandoAtual ? { nome: atual.blocoNome, descricao: atual.programa.descricao, semanasTotais: semanas.length, dias: atual.programa.dias } : usandoMontado ? { nome: montado.nome, descricao: montado.descricao, dias: montado.dias } : tpl}
          templateId={usandoAtual || usandoMontado ? undefined : tpl?.id}
          alunoId={alunoId}
          alunos={alunos}
          exercicios={exercicios}
          periodizacao={periodizacao}
          onClose={() => setBuilder(false)}
          onSaved={() => {
            setBuilder(false);
            navigate(`/treinador/alunos/${alunoId}?aba=treino`);
          }}
        />
      )}
    </div>
  );
}
