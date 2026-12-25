import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import AprovarAluno from "../../components/AprovarAluno";
import { useAprovarAluno } from "../../hooks/useConvites";
import { alunoAtivo } from "../../lib/situacaoAluno";
import { useAlunos, usePeriodos, useTreinoAtribuido, useTreinosTemplates, useExercicios, useApiPost, useSaude } from "../../hooks/useData";
import SaudeDoAluno from "../../components/SaudeDoAluno";
import { resumoSaude } from "../../lib/saude";
import { NoCampo, Titulo } from "../../components/Campo";
import { Abas, Card, Avatar, PrimaryButton, OutlineButton, Spinner, EmptyState, ErrorState, SectionLabel, Sheet, Badge, Chip, inputCls, ListaSkeleton, Campo, ListaLinhas, LinhaLink, Recolhe, TextoDestacado, BotaoPequeno } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import AcessoAluno from "../../components/AcessoAluno";
import { useToast } from "../../components/Toast";
import GraficoMedidas from "../../components/GraficoMedidas";
import DesempenhoCorrida from "../../components/DesempenhoCorrida";
import { apiGet } from "../../lib/api";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import IndicadosParaAluno from "../../components/IndicadosParaAluno";
import ResumoPeriodizacao from "../../components/periodizacao/ResumoPeriodizacao";
import MontarTreino from "../../components/periodizacao/MontarTreino";
import ProgressaoTreino from "../../components/ProgressaoTreino";
import HistoricoTreino from "../../components/HistoricoTreino";
import EvolucaoFotos from "../../components/EvolucaoFotos";
import AvaliacoesFisicas from "../../components/AvaliacoesFisicas";
import PlanoCobranca from "../../components/PlanoCobranca";
import CombinadosAluno from "../../components/CombinadosAluno";
import AvaliacaoDoAluno from "../../components/AvaliacaoDoAluno";
import ProvaProgresso from "../../components/ProvaProgresso";
import JornadaVisivel from "../../components/JornadaVisivel";
import PainelTestes from "../../components/treino/ResultadosTestes";
import TestesSugeridos from "../../components/TestesSugeridos";
import ZonasDeCorrida from "../../components/ZonasDeCorrida";
import HistoricoCardio, { FcMaxAluno } from "../../components/HistoricoCardio";
import PlanoDeCorrida from "../../components/corrida/PlanoDeCorrida";
import { NascimentoEFc, RotinaSemanal, textoDaRotina } from "../../components/FichaSaude";
import NotasDoCheckin from "../../components/NotasDoCheckin";
import CheckinDoAluno from "../../components/CheckinDoAluno";
import ResumoAluno from "../../components/ResumoAluno";
import { NIVEIS, OBJETIVOS } from "../../lib/perfilAluno";
import { idadeDe } from "../../lib/idade";
import { resumoModelo } from "../../lib/montarTreino";
import { formatBRL, whatsappUrl } from "../../lib/format";
import { IconChevronLeft, IconDumbbell, IconBlocks, IconTrend, IconPlus, IconSend, IconPlay, IconMegaphone, IconHeartbeat, IconVideo, IconWallet, IconReport } from "../../icons";
import { origemDoApp } from "../../lib/endereco";
import { tipoDoConvite } from "../../lib/formatoAtendimento";
import { tipoDe, ROTULOS, acaoDoTipo } from "../../lib/tipoAluno";
import TipoDoAlunoSheet from "../../components/TipoDoAluno";

// Uma ficha por assunto, em vez de uma página enorme.
// Quatro abas (D3): Avaliações viraram seção de Evolução, Cardio é parte do Treino e Combinados são as "Exceções deste aluno" do Resumo.
// Links antigos (?aba=avaliacoes|cardio|combinados, de avisos e e-mails) continuam abrindo a aba nova.
const ABAS_ALUNO = [["resumo", "Resumo"], ["treino", "Treino"], ["evolucao", "Evolução"], ["cobranca", "Cobrança"]];
const ABA_ANTIGA = { avaliacoes: "evolucao", cardio: "treino", combinados: "resumo" };
const abaValida = (v) => (ABAS_ALUNO.some(([k]) => k === v) ? v : ABA_ANTIGA[v] || null);
const MEDIDAS_VAZIAS = { label: "", peso: "", cintura: "", gordura: "", engajamento: "", notasTreinador: "" };
const STATUS_ROTULO = { ativo: "Ativo", convite_enviado: "Convite enviado", inativo: "Inativo", aguardando: "Aguardando aprovação" };

const fmt = (v, un = "") => (v == null || v === "" ? "—" : `${v}${un}`);

const normBusca = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Modelos para atribuir: recolhido (a lista pode ter dezenas), com busca e só os primeiros à vista.
function AtribuirTemplate({ templates, onEscolher, abrirDeInicio = false, alunoId, nome }) {
  const [busca, setBusca] = useState("");
  const [todos, setTodos] = useState(false);
  const [indicados, setIndicados] = useState([]);
  const termo = normBusca(busca.trim());
  // Os indicados ficam no topo; a lista de baixo não os repete (a não ser que o personal esteja buscando).
  const achados = termo ? templates.filter((t) => normBusca(t.nome).includes(termo)) : templates.filter((t) => !indicados.includes(t.id));
  const visiveis = todos || termo ? achados : achados.slice(0, 5);
  return (
    <Recolhe titulo="Atribuir um modelo de treino" resumo={`${templates.length} modelo${templates.length === 1 ? "" : "s"} para personalizar e enviar`} defaultAberto={abrirDeInicio} id="sec-treino-modelos" data-testid="atribuir-template" className="!mt-5">
      {!termo && <IndicadosParaAluno alunoId={alunoId} nome={nome} templates={templates} onEscolher={onEscolher} onIndicados={setIndicados} />}
      {templates.length > 5 && (
        <input className={`${inputCls} mb-3`} placeholder="Buscar modelo" aria-label="Buscar modelo de treino" value={busca} onChange={(e) => setBusca(e.target.value)} />
      )}
      <div className="space-y-2">
        {visiveis.map((t) => (
          <div key={t.id} className="rounded-cartao bg-superficie-2 !p-3.5 p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-bold text-legenda">{t.nome}</div>
              <div className="text-legenda text-texto-2 mt-0.5">{resumoModelo(t)}</div>
            </div>
            <BotaoPequeno onClick={() => onEscolher(t)} className="flex-shrink-0">
              Personalizar e atribuir
            </BotaoPequeno>
          </div>
        ))}
        {!achados.length && <div className="text-apoio text-texto-2">Nenhum modelo com esse nome.</div>}
      </div>
      {!termo && achados.length > 5 && (
        <button type="button" onClick={() => setTodos((v) => !v)} className="mt-3 w-full min-h-[44px] rounded-controle bg-superficie-2 text-apoio font-extrabold toque">
          {todos ? "Mostrar menos" : `Ver todos os ${achados.length} modelos`}
        </button>
      )}
    </Recolhe>
  );
}

export default function AlunoDetalhe() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const { data: alunos, loading: loadingAlunos, error: errorAlunos, refetch: refetchAlunos, reload: reloadAlunos } = useAlunos();
  const { data: periodos, refetch: refetchPeriodos } = usePeriodos(alunoId);
  const { data: treino, loading: loadingTreino, refetch } = useTreinoAtribuido(alunoId);
  const { data: templates } = useTreinosTemplates();
  const { data: exercicios } = useExercicios();
  const post = useApiPost();
  const decidirCadastro = useAprovarAluno(refetchAlunos);
  const { isDemo, profile } = useAuth();
  const toast = useToast();
  const [builder, setBuilder] = useState(null); // { modo, inicial, templateId }
  const [gerandoResumo, setGerandoResumo] = useState(false);
  // Vindo do + (?acao=treino) a decisão de montar treino já chega aberta.
  const [escolhendoPeriodizacao, setEscolhendoPeriodizacao] = useState(() => new URLSearchParams(window.location.search).get("acao") === "treino");
  const [modelosAbertos, setModelosAbertos] = useState(0); // muda a chave do bloco de modelos para abri-lo
  const [anamnese, setAnamnese] = useState(null);
  const saude = useSaude(alunoId);

  // Situação da anamnese/termo do aluno (só o treinador dele consulta).
  React.useEffect(() => {
    if (!alunoId || isDemo) return;
    apiGet(`/api/anamnese?alunoId=${alunoId}`).then(setAnamnese).catch(() => setAnamnese(null));
  }, [alunoId, isDemo]);

  const [medidasAberto, setMedidasAberto] = useState(false);
  const [medidas, setMedidas] = useState(MEDIDAS_VAZIAS);
  const [salvandoMedidas, setSalvandoMedidas] = useState(false);

  const [conviteAberto, setConviteAberto] = useState(false);
  const [link, setLink] = useState("");
  const [acesso, setAcesso] = useState(null); // { senha, appUrl, jaTemSenha } do último acesso gerado
  const [gerandoLink, setGerandoLink] = useState(false);
  const [mudandoStatus, setMudandoStatus] = useState(false);
  const [confirmarInativar, setConfirmarInativar] = useState(false);
  const [excluirAberto, setExcluirAberto] = useState(false);
  const [confirmaExcluir, setConfirmaExcluir] = useState("");
  const [excluindo, setExcluindo] = useState(false);

  const [editando, setEditando] = useState(false);
  const [tipoAberto, setTipoAberto] = useState(false);
  const [dados, setDados] = useState({});
  const [salvandoDados, setSalvandoDados] = useState(false);

  const aluno = (alunos || []).find((a) => a.id === alunoId);

  // Vindo das ações rápidas (?acao=avaliar|treino): rola até a seção certa.
  const [params] = useSearchParams();
  const [saudeAberta, setSaudeAberta] = useState(params.get("saude") === "1"); // o aviso de saúde leva direto à ficha
  const acaoRapida = params.get("acao");
  const abaPedida = params.get("aba");
  const [aba, setAba] = useState(() => abaValida(abaPedida) || (acaoRapida === "avaliar" ? "evolucao" : acaoRapida === "treino" ? "treino" : "resumo"));
  // A seção que o link antigo pedia já chega aberta.
  const abrirAvaliacoes = abaPedida === "avaliacoes" || acaoRapida === "avaliar";
  useEffect(() => {
    if (!acaoRapida || !aluno) return;
    const t = setTimeout(() => document.getElementById(acaoRapida === "treino" ? "sec-treino" : "sec-avaliacoes")?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
    return () => clearTimeout(t);
  }, [acaoRapida, aluno]);

  // Um aviso (ex.: nova mensagem de um aluno) pode levar direto pra aba certa de um aluno que
  // o treinador já está vendo — o React reaproveita esta mesma instância do componente (só o
  // alunoId/aba da URL mudam), então sem isto a aba pedida era ignorada se a tela já estava aberta.
  useEffect(() => {
    if (abaValida(abaPedida)) setAba(abaValida(abaPedida));
    // Avisos antigos apontam para ?aba=mensagens: a conversa agora tem tela própria (botão Mensagens).
    if (abaPedida === "mensagens") navigate(`/treinador/alunos/${alunoId}/mensagens`, { replace: true });
  }, [abaPedida, alunoId]); // eslint-disable-line react-hooks/exhaustive-deps

  const setM = (campo) => (e) => setMedidas((m) => ({ ...m, [campo]: e.target.value }));

  const abrirMedidas = () => {
    // Sugere o nome do período pelo mês atual (ex.: "Dezembro/2026").
    const mes = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const rotulo = mes.charAt(0).toUpperCase() + mes.slice(1).replace(" de ", "/");
    setMedidas({ ...MEDIDAS_VAZIAS, label: rotulo });
    setMedidasAberto(true);
  };

  const handleSalvarMedidas = async () => {
    if (!medidas.label.trim()) {
      toast("Dê um nome ao período.");
      return;
    }
    if (![medidas.peso, medidas.cintura, medidas.gordura, medidas.engajamento].some((v) => v !== "")) {
      toast("Preencha pelo menos uma medida.");
      return;
    }
    setSalvandoMedidas(true);
    try {
      await post("/api/periodos", {
        alunoId,
        label: medidas.label.trim(),
        peso: medidas.peso,
        cintura: medidas.cintura,
        gordura: medidas.gordura,
        engajamento: medidas.engajamento,
        notasTreinador: medidas.notasTreinador.trim() || null,
      });
      toast("Medidas registradas.", "ok");
      setMedidasAberto(false);
      refetchPeriodos();
      refetchAlunos();
    } catch (err) {
      toast(err.message || "Não foi possível registrar as medidas.");
    } finally {
      setSalvandoMedidas(false);
    }
  };

  // Reenvia o acesso de quem ainda não entrou: uma senha provisória nova (padrão) ou, se o personal preferir, um link.
  const handleGerarLink = async (modo = "senha") => {
    setConviteAberto(true);
    setLink("");
    setAcesso(null);
    setGerandoLink(true);
    try {
      if (isDemo) {
        setLink(modo === "link" ? `${origemDoApp()}/confirmando?demo=1` : "");
        setAcesso({ senha: modo === "senha" ? "K7M2-9QXA" : null, appUrl: origemDoApp(), jaTemSenha: false });
        return;
      }
      const res = await post("/api/invite-student", {
        nome: aluno.nome,
        email: aluno.email,
        telefone: aluno.telefone,
        tipo: tipoDoConvite(aluno.tipo),
        acesso: modo,
      });
      setLink(res.link || "");
      setAcesso({ senha: res.senhaProvisoria || null, appUrl: res.appUrl || origemDoApp(), jaTemSenha: !!res.jaTemSenha });
    } catch (err) {
      toast(err.message || "Não foi possível gerar o acesso.");
      setConviteAberto(false);
    } finally {
      setGerandoLink(false);
    }
  };

  const abrirEdicao = () => {
    setDados({
      nome: aluno.nome || "",
      telefone: aluno.telefone || "",
      tipo: aluno.tipo || "consultoria",
      modalidade: aluno.modalidade || "",
      nivel: aluno.nivel || "",
      objetivo: aluno.objetivo || "",
      idade: aluno.dataNascimento ? "" : aluno.idade ?? "",
      metaSemanal: aluno.metaSemanal ?? 3,
      genero: aluno.genero || "",
      metaPesoKg: aluno.metaPesoKg != null ? String(aluno.metaPesoKg).replace(".", ",") : "",
      dataNascimento: aluno.dataNascimento || "",
      fcMax: aluno.fcMax ? String(aluno.fcMax) : "",
      rotina: (aluno.rotina || []).map((r) => ({ dia: r.dia, hora: r.hora || null })),
      tags: (aluno.tags || []).join(", "),
      notaPrivada: aluno.notaPrivada || "",
    });
    setEditando(true);
  };

  const setD = (campo) => (e) => setDados((d) => ({ ...d, [campo]: e.target.value }));

  const handleSalvarDados = async () => {
    if (!dados.nome.trim()) {
      toast("O nome não pode ficar vazio.");
      return;
    }
    if (dados.dataNascimento) {
      const idade = idadeDe(dados.dataNascimento);
      if (idade === null || idade < 10 || idade > 100) {
        toast("Confira a data de nascimento: a idade deve ficar entre 10 e 100 anos.");
        return;
      }
    }
    if (dados.metaPesoKg !== "" && !(Number(String(dados.metaPesoKg).replace(",", ".")) >= 20 && Number(String(dados.metaPesoKg).replace(",", ".")) <= 400)) {
      toast("A meta de peso deve ficar entre 20 e 400 kg.");
      return;
    }
    if (dados.fcMax && (Number(dados.fcMax) < 120 || Number(dados.fcMax) > 230)) {
      toast("A FC máxima deve ficar entre 120 e 230 bpm.");
      return;
    }
    if (dados.tipo === "presencial" && dados.rotina.some((r) => !r.hora)) {
      toast("Informe o horário de cada dia de treino.");
      return;
    }
    setSalvandoDados(true);
    try {
      const { idade: idadeDigitada, ...resto } = dados;
      await post("/api/alunos?acao=atualizar", {
        alunoId,
        ...resto,
        nome: dados.nome.trim(),
        // Com a data de nascimento a idade é calculada pelo sistema; sem ela vale a digitada.
        ...(dados.dataNascimento ? {} : { idade: idadeDigitada === "" ? null : idadeDigitada }),
        dataNascimento: dados.dataNascimento || null,
        fcMax: dados.fcMax === "" ? null : Number(dados.fcMax),
        metaPesoKg: dados.metaPesoKg === "" ? null : Number(String(dados.metaPesoKg).replace(",", ".")),
        rotina: dados.rotina,
        tags: dados.tags.split(",").map((t) => t.trim()).filter(Boolean),
        notaPrivada: dados.notaPrivada.trim() || null,
      });
      toast("Dados do aluno atualizados.", "ok");
      setEditando(false);
      refetchAlunos();
    } catch (err) {
      toast(err.message || "Não foi possível salvar os dados.");
    } finally {
      setSalvandoDados(false);
    }
  };

  // Monta o resumo da semana do aluno e abre o WhatsApp com a mensagem pronta.
  const handleResumo = async () => {
    setGerandoResumo(true);
    try {
      const r = isDemo ? null : await apiGet(`/api/resumo?alunoId=${alunoId}`);
      const nome = aluno.nome.split(" ")[0];
      const s = r?.semana;
      const linhas = [`Oi, ${nome}! Seu resumo da semana:`];
      if (s) {
        linhas.push(`• Treinos: ${s.diasTreinados} dia(s)${s.diasSemanaAnterior ? ` (semana passada: ${s.diasSemanaAnterior})` : ""}`);
        if (s.series) linhas.push(`• Séries feitas: ${s.series}${s.volumeKg ? ` · volume ${s.volumeKg} kg` : ""}`);
        if (s.cardioSessoes) linhas.push(`• Cardio: ${s.cardioSessoes} sessão(ões), ${s.cardioMinutos} min, ${s.cardioKcal} kcal`);
        if (r.peso?.atual != null) linhas.push(`• Peso: ${r.peso.atual} kg${r.peso.anterior != null ? ` (antes ${r.peso.anterior} kg)` : ""}`);
        if (r.semanasSeguidas > 1) linhas.push(`• ${r.semanasSeguidas} semanas seguidas treinando. Parabéns!`);
      }
      linhas.push("Qualquer dúvida, é só me chamar.");
      window.open(whatsappUrl(aluno.telefone, linhas.join("\n")), "_blank", "noopener,noreferrer");
    } catch (err) {
      toast(err.message || "Não foi possível montar o resumo.");
    } finally {
      setGerandoResumo(false);
    }
  };

  const handleStatus = async () => {
    const novo = aluno.status === "inativo" ? "ativo" : "inativo";
    setMudandoStatus(true);
    try {
      await post("/api/alunos?acao=status", { alunoId, status: novo });
      toast(novo === "inativo" ? "Aluno inativado. Ele não consegue mais entrar no app." : "Aluno reativado. O acesso foi liberado.", "ok");
      setConfirmarInativar(false);
      refetchAlunos();
    } catch (err) {
      toast(err.message || "Não foi possível mudar o status.");
    } finally {
      setMudandoStatus(false);
    }
  };

  const fecharExcluir = () => {
    if (excluindo) return;
    setExcluirAberto(false);
    setConfirmaExcluir("");
  };

  // Exclui o aluno de vez (dados, arquivos e login). Sem volta: quem só quer pausar usa "Inativar".
  const handleExcluir = async () => {
    setExcluindo(true);
    try {
      if (isDemo) {
        const { demoAlunos } = await import("../../lib/demoData");
        const i = demoAlunos.findIndex((x) => x.id === alunoId);
        if (i >= 0) demoAlunos.splice(i, 1);
      } else {
        await post("/api/alunos?acao=excluir", { alunoId, confirmar: "EXCLUIR" });
      }
      toast("Aluno excluído.", "ok");
      navigate("/treinador/alunos", { replace: true });
    } catch (err) {
      toast(err.message || "Não foi possível excluir o aluno.");
      setExcluindo(false);
    }
  };

  if (loadingAlunos) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="rgb(var(--cor-marca))" />
      </div>
    );
  }

  if (errorAlunos && !alunos) {
    return (
      <div className="px-[18px] pt-6">
        <ErrorState message={errorAlunos} onRetry={reloadAlunos} />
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

  const pendente = aluno.status === "convite_enviado";
  const periodosRecentes = [...(periodos || [])].reverse();
  // Check-ins mensais que o aluno respondeu (notas e a pergunta de bebida alcoólica), do mais novo para o mais antigo.
  const checkinsDoAluno = periodosRecentes.filter((p) => p.ratings && p.ratings.adesao).slice(0, 3);

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>{aluno.nome}</Titulo>
      <NoCampo>
        <div className="flex items-center gap-2 -ml-2.5 mt-1">
          <button onClick={() => navigate(-1)} aria-label="Voltar" className="w-11 h-11 flex-shrink-0 flex items-center justify-center text-sobre-marca rounded-controle toque">
            <IconChevronLeft size={18} />
          </button>
          <div className="f-vidro f-compacto flex-1 min-w-0">
            <span>{STATUS_ROTULO[aluno.status] || aluno.status}</span>
            <span data-testid="tipo-do-aluno">{ROTULOS[tipoDe(aluno)]}{aluno.idade ? " · " + aluno.idade + " anos" : ""}</span>
            {aluno.fcMaxEfetiva ? <span>FC máx. {aluno.fcMaxEfetiva} bpm</span> : null}
            {aluno.rotina?.length > 0 && <span data-testid="rotina-do-aluno">{textoDaRotina(aluno.rotina)}</span>}
          </div>
        </div>
      </NoCampo>

      {aluno.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {aluno.tags.map((tg) => (
            <span key={tg} className="f-selo">{tg}</span>
          ))}
        </div>
      )}

      {aluno.status === "aguardando" && (
        <div className="mt-4">
          <AprovarAluno aluno={aluno} decidir={decidirCadastro} />
        </div>
      )}

      {alunoAtivo(aluno) && (acaoDoTipo("presenca", aluno.tipo) || aluno.aulaHoje) && (
        <PrimaryButton seta onClick={() => navigate(`/treinador/atendimento/${aluno.id}`)} className="!mt-4" data-testid="atender-agora">
          {acaoDoTipo("presenca", aluno.tipo) ? "Atender agora (presencial)" : "Atender a aula de hoje"}
        </PrimaryButton>
      )}

      <button onClick={() => navigate(`/treinador/alunos/${aluno.id}/mensagens`)} data-testid="abrir-mensagens" className="mt-3 w-full min-h-[52px] rounded-cartao border-2 border-linha bg-superficie flex items-center justify-center gap-2.5 font-display font-extrabold text-corpo toque relative">
        <IconMegaphone size={18} /> Mensagens
        {aluno.mensagensNaoLidas > 0 && (
          <span data-testid="mensagens-nao-lidas" aria-label={`${aluno.mensagensNaoLidas} ${aluno.mensagensNaoLidas === 1 ? "mensagem nova" : "mensagens novas"}`} className="min-w-[24px] h-6 px-1.5 rounded-controle bg-erro-fill text-fundo text-legenda font-extrabold flex items-center justify-center">
            {aluno.mensagensNaoLidas > 9 ? "9+" : aluno.mensagensNaoLidas}
          </span>
        )}
      </button>

      {pendente && (
        <Card className="mt-4 !p-3.5 border-alerta/40">
          <div className="text-legenda font-bold">Ainda não entrou no app</div>
          <TextoDestacado compacto className="mt-1" texto={"O aluno vira \"Ativo\" no primeiro acesso. Se ele perdeu o acesso, gere uma nova senha provisória e mande pelo WhatsApp. Ele também pode entrar sozinho: digita o e-mail na tela de entrada e toca em \"Primeiro acesso\"."} />
          <div className="flex flex-wrap items-center gap-x-5 mt-1.5">
            <BotaoPequeno onClick={() => handleGerarLink("senha")} disabled={gerandoLink} data-testid="reenviar-acesso" className="gap-1.5">
              <IconSend size={14} /> Reenviar acesso
            </BotaoPequeno>
            <BotaoPequeno onClick={() => setExcluirAberto(true)} data-testid="excluir-cadastro"  variante="destrutivo">
              Excluir cadastro
            </BotaoPequeno>
          </div>
        </Card>
      )}

      <Abas abas={ABAS_ALUNO} valor={aba} onChange={setAba} rotulo="Seções do aluno" className="mt-5" />

      {aba === "resumo" && (
        <>
      {aluno.status !== "aguardando" && <ResumoAluno aluno={aluno} onAba={setAba} />}
      <CheckinDoAluno alunoId={alunoId} nome={aluno.nome} />
      <ListaLinhas className="mt-5" data-testid="acoes-do-aluno">
        <LinhaLink icon={IconVideo} titulo="Vídeo para este aluno" sub="Grave ou cole um vídeo só para ele" onClick={() => navigate(`/treinador/mensagens?aba=enviar&formato=video&aluno=${alunoId}`)} data-testid="video-deste-aluno" />
        <LinhaLink icon={IconHeartbeat} titulo="Avaliar este aluno" sub="Medidas, dobras e fotos, na aba Evolução" onClick={() => setAba("evolucao")} data-testid="avaliar-deste-aluno" />
        {acaoDoTipo("mensalidade", aluno.tipo) ? (
          <LinhaLink icon={IconWallet} titulo="Cobrar este aluno" sub="Nova cobrança com o Pix" onClick={() => navigate(`/treinador/financeiro?nova=1&aluno=${alunoId}`)} data-testid="cobrar-deste-aluno" />
        ) : (
          <LinhaLink icon={IconWallet} titulo="Vender aula ou pacote" sub={aluno.saldoAulas != null ? `Saldo: ${aluno.saldoAulas} ${aluno.saldoAulas === 1 ? "aula" : "aulas"}` : "Aluno avulso paga por aula ou pacote"} onClick={() => navigate(`/treinador/vender?aluno=${alunoId}`)} data-testid="vender-deste-aluno" />
        )}
        <LinhaLink icon={IconBlocks} titulo={`Tipo: ${ROTULOS[tipoDe(aluno)]}`} sub="Mudar o tipo e ver o histórico" onClick={() => setTipoAberto(true)} data-testid="abrir-tipo-aluno" />
        <LinhaLink icon={IconPlus} titulo="Editar dados do aluno" onClick={abrirEdicao} />
        <LinhaLink icon={IconSend} titulo="Enviar resumo da semana (WhatsApp)" onClick={handleResumo} disabled={gerandoResumo} />
        <LinhaLink icon={IconTrend} titulo="Relatório do aluno (PDF)" sub="Para imprimir ou salvar" onClick={() => navigate(`/treinador/alunos/${alunoId}/relatorio`)} />
      </ListaLinhas>

      <Recolhe titulo="Saúde e cuidados" resumo={resumoSaude(saude.data)} contagem={saude.data?.exigeLiberacao ? 1 : 0} aberto={saudeAberta} onToggle={() => setSaudeAberta((v) => !v)} data-testid="resumo-saude">
        {saude.data ? <SaudeDoAluno saude={saude.data} anamnese={anamnese} salvar={saude.salvar} /> : <div className="text-legenda text-texto-2">{saude.error || "Carregando…"}</div>}
      </Recolhe>

      <Recolhe titulo="Exceções deste aluno" resumo="Regras diferentes do seu padrão, só para ele" defaultAberto={abaPedida === "combinados"} data-testid="resumo-excecoes">
        <CombinadosAluno key={aluno.id} aluno={aluno} onSalvo={refetchAlunos} />
      </Recolhe>

      {aluno.notaPrivada && (
        <>
          <SectionLabel>Sua nota privada</SectionLabel>
          <Card className="!p-3.5">
            <div className="text-apoio leading-relaxed whitespace-pre-wrap">{aluno.notaPrivada}</div>
          </Card>
        </>
      )}

      {aluno.status !== "convite_enviado" && aluno.status !== "aguardando" &&
        (aluno.status === "inativo" || confirmarInativar ? (
          <div className="mt-8">
            {aluno.status !== "inativo" && <TextoDestacado compacto className="mb-2" texto={"O aluno perde o acesso ao app até você reativar. Confirmar?"} />}
            <div className="flex items-center gap-4">
              <BotaoPequeno onClick={handleStatus} disabled={mudandoStatus}  variante="destrutivo">
                {aluno.status === "inativo" ? "Reativar aluno" : "Sim, inativar"}
              </BotaoPequeno>
              {aluno.status !== "inativo" && (
                <button onClick={() => setConfirmarInativar(false)} className="text-legenda text-texto-2">
                  Cancelar
                </button>
              )}
            </div>
          </div>
        ) : (
          <BotaoPequeno onClick={() => setConfirmarInativar(true)} className="mt-6">
            Inativar aluno
          </BotaoPequeno>
        ))}

      {/* Quem ainda não entrou já tem "Excluir cadastro" no aviso lá em cima. */}
      {aluno.status !== "convite_enviado" && (
        <div className="mt-6 pt-4 border-t border-linha">
          <BotaoPequeno onClick={() => setExcluirAberto(true)} data-testid="excluir-aluno"  variante="destrutivo">
            Excluir aluno
          </BotaoPequeno>
        </div>
      )}

        </>
      )}

      {aba === "treino" && (
        <>
      <SectionLabel>Treino atribuído</SectionLabel>
      {!loadingTreino && !treino && <PrimaryButton onClick={() => setEscolhendoPeriodizacao(true)} data-testid="montar-treino" className="mb-3">Montar treino</PrimaryButton>}
      {loadingTreino ? (
        <div className="flex justify-center py-6">
          <Spinner size={20} color="rgb(var(--cor-marca))" />
        </div>
      ) : treino ? (
        <Card className="!p-3.5">
          <div className="font-bold text-apoio">{treino.blocoNome || treino.treinoHoje?.title}</div>
          <div className="text-legenda text-texto-2 mt-1">
            {treino.programa && treino.programa.dias.length > 1 ? treino.programa.dias.length + " treinos · fazendo agora: " + (treino.treinoHoje?.title || "") : treino.treinoHoje?.title}
            {treino.semanasTotais && treino.semanaNumero ? " · Semana " + treino.semanaNumero + "/" + treino.semanasTotais : ""}
          </div>
          <OutlineButton
            onClick={() =>
              setBuilder({
                modo: "editar-atribuido",
                inicial: {
                  nome: treino.blocoNome || treino.treinoHoje?.title,
                  semanasTotais: treino.semanasTotais,
                  descricao: treino.programa?.descricao,
                  dias: treino.programa?.dias || [{ nome: treino.treinoHoje?.title, exercicios: treino.treinoHoje?.exercicios || [] }],
                },
              })
            }
          >
            Editar treino deste aluno
          </OutlineButton>
          <OutlineButton onClick={() => setEscolhendoPeriodizacao(true)} data-testid="montar-treino">Montar outro treino</OutlineButton>
        </Card>
      ) : (
        <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Use o botão Montar treino: com o diagnóstico, a partir de um modelo ou do zero." />
      )}
      {!loadingTreino && treino && <ResumoPeriodizacao alunoId={alunoId} treino={treino} onMudou={refetch} />}

      <div id="sec-treino" />
      {!templates?.length ? (
        <>
          <SectionLabel>Atribuir template</SectionLabel>
          <div className="text-legenda text-texto-2">
            Nenhum template cadastrado ainda.{" "}
            <BotaoPequeno onClick={() => navigate("/treinador/treinos")}>
              Criar em Treinos
            </BotaoPequeno>
          </div>
        </>
      ) : (
        <AtribuirTemplate key={modelosAbertos} templates={templates} alunoId={alunoId} nome={aluno?.nome} abrirDeInicio={modelosAbertos > 0} onEscolher={(t) => setBuilder({ modo: "atribuir", inicial: t, templateId: t.id })} />
      )}

      <ZonasDeCorrida alunoId={alunoId} modo="treinador" />

      <Recolhe titulo="Corrida e cardio" resumo="Plano de corrida, histórico e frequência cardíaca máxima" icon={IconHeartbeat} defaultAberto={abaPedida === "cardio"} data-testid="treino-cardio">
        <PlanoDeCorrida alunoId={alunoId} />
        <HistoricoCardio alunoId={alunoId} />
        <FcMaxAluno key={`${aluno.id}-${aluno.fcMax}`} aluno={aluno} onSalvo={refetchAlunos} />
      </Recolhe>
        </>
      )}

      {aba === "evolucao" && (
        <>
      <JornadaVisivel alunoId={alunoId} nome={aluno.nome} quem="personal" className="mb-3" />
      <ListaLinhas className="mb-3">
        <LinhaLink icon={IconReport} titulo="Relatório de resultados" sub="Uma página pronta: confira e aprove em 1 toque" onClick={() => navigate(`/treinador/alunos/${alunoId}/resultados`)} data-testid="abrir-resultados" />
      </ListaLinhas>
      <OutlineButton onClick={() => navigate(`/treinador/mensagens?aba=enviar&formato=relatorio&aluno=${alunoId}`)} data-testid="enviar-relatorio">Enviar relatório semanal ou de avaliações</OutlineButton>
      <div id="sec-avaliacoes" />
      <Recolhe titulo="Avaliações" resumo="Medidas, fotos e a avaliação combinada" defaultAberto={abrirAvaliacoes} semMargem className="mb-3" data-testid="evolucao-avaliacoes">
        <AvaliacoesFisicas alunoId={alunoId} modo="treinador" aluno={aluno} abrirAoEntrar={acaoRapida === "avaliar"} />
        <SectionLabel>Avaliação combinada</SectionLabel>
        <AvaliacaoDoAluno key={`${aluno.id}-${aluno.avaliacaoModeloId}-${aluno.avaliacaoIntervaloDias}`} aluno={aluno} onSalvo={refetchAlunos} />
      </Recolhe>
      <Recolhe titulo="Desempenho da corrida" resumo="Km por semana, ritmo e FC, plano cumprido e melhores marcas" icon={IconHeartbeat} semMargem className="mb-3" data-testid="desempenho-recolhe">
        <DesempenhoCorrida alunoId={alunoId} />
      </Recolhe>
      <TestesSugeridos alunoId={alunoId} />
      <SectionLabel>Progresso</SectionLabel>
      <ProvaProgresso alunoId={alunoId} modo="treinador" nome={aluno.nome} />
      <Recolhe titulo="Corpo: peso e medidas" resumo={periodosRecentes.length ? `${periodosRecentes.length} registro${periodosRecentes.length === 1 ? "" : "s"} · último: ${periodosRecentes[0].label}` : "Nenhum registro ainda"} data-testid="evolucao-corpo">
      <GraficoMedidas periodos={periodos} metaKg={aluno.metaPesoKg} />
      <OutlineButton onClick={abrirMedidas}>
        <IconPlus size={16} /> Registrar peso e medidas
      </OutlineButton>
      {periodosRecentes.length > 0 && (
        <>
        <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-5 mb-2">Medidas registradas</div>
        <div className="space-y-2">
          {periodosRecentes.slice(0, 4).map((p) => (
            <Card key={p.id} className="!p-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0">
                <IconTrend size={14} />
              </div>
              <div>
                <div className="font-bold text-legenda">{p.label}</div>
                <div className="text-legenda text-texto-2 mt-0.5">
                  {fmt(p.peso, "kg")} · cintura {fmt(p.cintura, "cm")} · gordura {fmt(p.gordura, "%")}
                </div>
              </div>
            </Card>
          ))}
        </div>
        </>
      )}
      </Recolhe>

      <Recolhe titulo="Fotos de evolução" resumo="Antes e depois" data-testid="evolucao-fotos" semPadding>
        <div className="px-3.5 pb-3.5 pt-3">
          <EvolucaoFotos alunoId={alunoId} modo="treinador" aluno={aluno} />
        </div>
      </Recolhe>

      {checkinsDoAluno.length > 0 && (
        <Recolhe titulo="Check-ins do aluno" resumo={`${checkinsDoAluno.length} mais recente${checkinsDoAluno.length === 1 ? "" : "s"}`}>
          <div className="space-y-2" data-testid="checkins-do-aluno">
            {checkinsDoAluno.map((p) => (
              <Card key={p.id} className="!p-3.5">
                <div className="font-bold text-apoio mb-2.5">{p.label}</div>
                <NotasDoCheckin ratings={p.ratings} />
                {p.quote && <div className="text-legenda italic text-texto/85 leading-relaxed mt-2.5">"{p.quote}"</div>}
              </Card>
            ))}
          </div>
        </Recolhe>
      )}

      <Recolhe titulo="Testes físicos" resumo="Força, saltos, cardio e mobilidade, comparados com o próprio aluno" data-testid="evolucao-testes" semPadding>
        <div className="px-3.5 pb-3.5 pt-3">
          <PainelTestes alunoId={alunoId} modo="treinador" aoRegistrar={() => navigate(`/treinador/atendimento/${alunoId}?aba=treino&modo=testes`)} />
        </div>
      </Recolhe>

      <Recolhe titulo="Treinos feitos" resumo="Ritmo, últimos treinos e dor relatada" data-testid="evolucao-treinos" semPadding>
        <div className="px-3.5 pb-3.5 pt-3">
          <HistoricoTreino alunoId={alunoId} treinador abrirId={params.get("sessao")} />
        </div>
      </Recolhe>

      <Recolhe titulo="Progressão de carga" resumo="Evolução das cargas por exercício" data-testid="evolucao-progressao" semPadding>
        <div className="px-3.5 pb-3.5 pt-3">
          <ProgressaoTreino alunoId={alunoId} />
        </div>
      </Recolhe>

        </>
      )}

      {aba === "cobranca" && (
        <>
      {acaoDoTipo("mensalidade", aluno.tipo) ? (
        <>
      <Card className="!p-3.5" data-testid="cobranca-resumo">
        <div className="font-bold text-corpo">{aluno.mensalidadeValor ? `${formatBRL(aluno.mensalidadeValor)} por mês` : "Sem mensalidade combinada"}</div>
        <div className="text-apoio text-texto-2 mt-0.5">{aluno.diaVencimento ? `Vence todo dia ${aluno.diaVencimento}. ` : ""}As cobranças, os pagamentos e os recibos dele ficam no Financeiro.</div>
        <OutlineButton onClick={() => navigate(`/treinador/financeiro?aluno=${alunoId}`)} data-testid="cobranca-ver-financeiro">Ver no Financeiro</OutlineButton>
      </Card>
      <SectionLabel>Plano de cobrança</SectionLabel>
      <PlanoCobranca key={`${aluno.id}-${aluno.mensalidadeValor}-${aluno.diaVencimento}-${aluno.cobrancaAuto}-${aluno.planoPagamentoId}-${aluno.intervaloMeses}`} aluno={aluno} onSalvo={refetchAlunos} />
        </>
      ) : (
      <Card className="!p-3.5" data-testid="cobranca-avulso">
        <div className="font-bold text-corpo">{aluno.saldoAulas != null ? `${aluno.saldoAulas} ${aluno.saldoAulas === 1 ? "aula" : "aulas"} de saldo` : "Sem pacote aberto"}</div>
        <div className="text-apoio text-texto-2 mt-0.5">Aluno avulso não tem mensalidade: ele paga por aula ou por pacote. As vendas e os recibos dele ficam no Financeiro.</div>
        <PrimaryButton onClick={() => navigate(`/treinador/vender?aluno=${alunoId}`)} data-testid="cobranca-vender">Vender aula ou pacote</PrimaryButton>
        <OutlineButton onClick={() => navigate(`/treinador/financeiro?aluno=${alunoId}`)} data-testid="cobranca-ver-financeiro">Ver no Financeiro</OutlineButton>
      </Card>
      )}

        </>
      )}

      {tipoAberto && <TipoDoAlunoSheet aluno={aluno} onClose={() => setTipoAberto(false)} onMudou={refetchAlunos} />}

      {medidasAberto && (
        <Sheet title="Registrar medidas" onClose={() => setMedidasAberto(false)}>
          <div className="space-y-2.5">
            <Campo rotulo="Período">
              <input className={inputCls} placeholder="Ex.: Dezembro/2026" aria-label="Período" value={medidas.label} onChange={setM("label")} maxLength={60} />
            </Campo>
            <div className="grid grid-cols-2 gap-2.5">
              <Campo rotulo="Peso (kg)">
                <input className={inputCls} placeholder="0" aria-label="Peso em kg" type="number" inputMode="decimal" min="0" value={medidas.peso} onChange={setM("peso")} />
              </Campo>
              <Campo rotulo="Cintura (cm)">
                <input className={inputCls} placeholder="0" aria-label="Cintura em cm" type="number" inputMode="decimal" min="0" value={medidas.cintura} onChange={setM("cintura")} />
              </Campo>
              <Campo rotulo="Gordura (%)">
                <input className={inputCls} placeholder="0" aria-label="Percentual de gordura" type="number" inputMode="decimal" min="0" max="100" value={medidas.gordura} onChange={setM("gordura")} />
              </Campo>
              <Campo rotulo="Engajamento (%)">
                <input className={inputCls} placeholder="0" aria-label="Engajamento em porcentagem" type="number" inputMode="decimal" min="0" max="100" value={medidas.engajamento} onChange={setM("engajamento")} />
              </Campo>
            </div>
            <Campo rotulo="Observações" dica="Opcional. O aluno vê este texto junto das medidas.">
              <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Como o aluno está evoluindo" aria-label="Observações" value={medidas.notasTreinador} onChange={setM("notasTreinador")} maxLength={1000} />
            </Campo>
            <PrimaryButton onClick={handleSalvarMedidas} disabled={salvandoMedidas}>
              {salvandoMedidas ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Salvar medidas"}
            </PrimaryButton>
            <OutlineButton onClick={() => setMedidasAberto(false)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}

      {editando && (
        <Sheet title="Dados do aluno" onClose={() => setEditando(false)}>
          <div className="space-y-2.5">
            <Campo rotulo="Nome">
              <input className={inputCls} placeholder="Nome completo" aria-label="Nome" value={dados.nome} onChange={setD("nome")} maxLength={120} />
            </Campo>
            <Campo rotulo="Telefone / WhatsApp">
              <input className={inputCls} placeholder="(11) 91234-5678" aria-label="Telefone" inputMode="tel" value={dados.telefone} onChange={setD("telefone")} maxLength={30} />
            </Campo>
            <Campo rotulo="Tipo de atendimento">
              <select className={inputCls} aria-label="Tipo de atendimento" value={dados.tipo} onChange={setD("tipo")}>
                <option value="consultoria">Consultoria online</option>
                <option value="presencial">Presencial</option>
                <option value="avulso">Avulso (aula ou pacote)</option>
              </select>
            </Campo>
            <Campo rotulo="Modalidade">
              <select className={inputCls} aria-label="Modalidade" value={dados.modalidade} onChange={setD("modalidade")}>
                <option value="">Modalidade não definida</option>
                <option value="musculacao">Musculação</option>
                <option value="corrida">Corrida</option>
                <option value="ambos">Musculação e corrida</option>
              </select>
            </Campo>
            <Campo rotulo="Nível">
              <select className={inputCls} aria-label="Nível" value={dados.nivel} onChange={setD("nivel")}>
                <option value="">Nível não definido</option>
                {NIVEIS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Objetivo">
              <select className={inputCls} aria-label="Objetivo" value={dados.objetivo} onChange={setD("objetivo")}>
                <option value="">Objetivo não definido</option>
                {OBJETIVOS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Gênero">
              <select className={inputCls} aria-label="Gênero" value={dados.genero} onChange={setD("genero")}>
                <option value="">Gênero</option>
                <option value="feminino">Feminino</option>
                <option value="masculino">Masculino</option>
              </select>
            </Campo>
            <NascimentoEFc nascimento={dados.dataNascimento} onNascimento={(v) => setDados((d) => ({ ...d, dataNascimento: v }))} fcMax={dados.fcMax} onFcMax={(v) => setDados((d) => ({ ...d, fcMax: v }))} />
            {!dados.dataNascimento && (
              <Campo rotulo="Idade" dica="Só se você não souber a data de nascimento. Com a data, a idade é calculada sozinha.">
                <input className={inputCls} placeholder="Anos" aria-label="Idade" type="number" inputMode="numeric" min="10" max="100" value={dados.idade} onChange={setD("idade")} />
              </Campo>
            )}
            <Campo rotulo="Meta de peso (kg)" dica="Opcional. Com ela, o aluno vê na Evolução a projeção até a meta.">
              <input className={inputCls} placeholder="Ex.: 62" aria-label="Meta de peso em kg" type="text" inputMode="decimal" value={dados.metaPesoKg} onChange={setD("metaPesoKg")} />
            </Campo>
            {dados.tipo !== "avulso" && <RotinaSemanal rotina={dados.rotina} presencial={dados.tipo === "presencial"} onChange={(r) => setDados((d) => ({ ...d, rotina: r }))} />}
            <label className="block text-legenda font-extrabold tracking-wider uppercase text-texto-2" htmlFor="meta-semanal">Meta semanal de treinos</label>
            <select id="meta-semanal" className={inputCls} value={dados.metaSemanal} onChange={setD("metaSemanal")}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "dia" : "dias"} por semana
                </option>
              ))}
            </select>
            <TextoDestacado compacto texto={"Idade e gênero entram no cálculo de calorias do cardio, e a idade define a FC máxima das zonas. Modalidade e nível orientam o plano gerado. A data de nascimento também serve para o aviso de aniversário."} />

            <Campo rotulo="Tags" dica="Separadas por vírgula. Só pra sua organização.">
              <input className={inputCls} placeholder="Ex.: vip, manhã, lesão no joelho" aria-label="Tags" value={dados.tags} onChange={setD("tags")} maxLength={300} />
            </Campo>
            <Campo rotulo="Nota privada" dica="Só você vê. O aluno nunca tem acesso a este campo.">
              <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Observações suas sobre este aluno" aria-label="Nota privada" value={dados.notaPrivada} onChange={setD("notaPrivada")} maxLength={2000} />
            </Campo>

            <PrimaryButton onClick={handleSalvarDados} disabled={salvandoDados}>
              {salvandoDados ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Salvar dados"}
            </PrimaryButton>
            <OutlineButton onClick={() => setEditando(false)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}

      {builder && (
        <ProgramaBuilder
          key={builder.modo + (builder.inicial?.id || "")}
          modo={builder.modo}
          inicial={builder.inicial}
          templateId={builder.templateId}
          alunoId={alunoId}
          alunos={alunos}
          exercicios={exercicios}
          onClose={() => setBuilder(null)}
          onSaved={() => {
            setBuilder(null);
            refetch();
          }}
        />
      )}

      {conviteAberto && (
        <Sheet title="Acesso do aluno" onClose={() => setConviteAberto(false)}>
          {gerandoLink || !acesso ? (
            <ListaSkeleton />
          ) : acesso.jaTemSenha ? (
            <div data-testid="ja-tem-senha" className="text-corpo leading-relaxed">
              {aluno.nome.split(" ")[0]} já criou a própria senha, então ela não é trocada. Se ele esqueceu, é só tocar em "Esqueci minha senha" na tela de entrada.
            </div>
          ) : link ? (
            <LinkConvite link={link} nome={aluno.nome} telefone={aluno.telefone} />
          ) : (
            <>
              <AcessoAluno nome={aluno.nome} email={aluno.email} telefone={aluno.telefone} senha={acesso.senha} appUrl={acesso.appUrl} marca={profile?.treinador?.marca} />
              <BotaoPequeno type="button" onClick={() => handleGerarLink("link")} className="mt-3">
                Prefere mandar um link em vez da senha?
              </BotaoPequeno>
            </>
          )}
        </Sheet>
      )}

      {escolhendoPeriodizacao && <MontarTreino alunoId={alunoId} nome={String(aluno.nome || "").split(/\s+/)[0]} modalidade={aluno.modalidade} temModelos={!!templates?.length} onModelo={() => { setModelosAbertos((n) => n + 1); setTimeout(() => document.getElementById("sec-treino-modelos")?.scrollIntoView({ behavior: "smooth", block: "start" }), 200); }} onZero={() => setBuilder({ modo: "atribuir", inicial: null, templateId: null })} onClose={() => setEscolhendoPeriodizacao(false)} />}

      {excluirAberto && (
        <Sheet title={pendente ? "Excluir cadastro?" : "Excluir aluno?"} onClose={fecharExcluir}>
          <div data-testid="confirmar-exclusao">
            {pendente || aluno.status === "aguardando" ? (
              <div className="text-corpo leading-relaxed">
                O cadastro de <b>{aluno.nome}</b> será removido. Como ele ainda não entrou no app, não há treinos nem dados para perder. O e-mail fica livre para um novo cadastro.
              </div>
            ) : (
              <>
                <div className="text-corpo leading-relaxed">
                  <b>{aluno.nome}</b> e tudo dele serão apagados de vez: treinos feitos, avaliações, fotos, cobranças e o acesso ao app. <b>Não dá para desfazer.</b>
                </div>
                <div className="text-apoio text-texto-2 mt-2 leading-relaxed">Se você só quer pausar, use "Inativar aluno": o histórico fica guardado.</div>
                <Campo rotulo="Digite EXCLUIR para confirmar" className="mt-4">
                  <input className={inputCls} value={confirmaExcluir} onChange={(e) => setConfirmaExcluir(e.target.value)} autoComplete="off" autoCapitalize="characters" aria-label="Digite EXCLUIR para confirmar" />
                </Campo>
              </>
            )}
            <button
              onClick={handleExcluir}
              disabled={excluindo || (!(pendente || aluno.status === "aguardando") && confirmaExcluir.trim().toUpperCase() !== "EXCLUIR")}
              data-testid="confirmar-excluir"
              className="btn-3d w-full mt-5 min-h-[54px] rounded-cartao bg-erro-fill text-fundo font-extrabold text-corpo disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {excluindo ? <Spinner size={16} color="#fff" /> : pendente || aluno.status === "aguardando" ? "Excluir cadastro" : "Excluir definitivamente"}
            </button>
            <OutlineButton onClick={fecharExcluir} disabled={excluindo}>
              Cancelar
            </OutlineButton>
          </div>
        </Sheet>
      )}
    </div>
  );
}
