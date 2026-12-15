import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import AprovarAluno from "../../components/AprovarAluno";
import { useAprovarAluno } from "../../hooks/useConvites";
import { alunoAtivo } from "../../lib/situacaoAluno";
import { useAlunos, usePeriodos, useTreinoAtribuido, useTreinosTemplates, useExercicios, useApiPost } from "../../hooks/useData";
import { Card, Avatar, PrimaryButton, OutlineButton, Spinner, EmptyState, ErrorState, SectionLabel, Sheet, Badge, Chip, inputCls, ListaSkeleton, Campo } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import AcessoAluno from "../../components/AcessoAluno";
import { useToast } from "../../components/Toast";
import Sparkline from "../../components/Sparkline";
import { apiGet } from "../../lib/api";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import ResumoPeriodizacao from "../../components/periodizacao/ResumoPeriodizacao";
import ProgressaoTreino from "../../components/ProgressaoTreino";
import HistoricoTreino from "../../components/HistoricoTreino";
import EvolucaoFotos from "../../components/EvolucaoFotos";
import AvaliacoesFisicas from "../../components/AvaliacoesFisicas";
import PlanoCobranca from "../../components/PlanoCobranca";
import CombinadosAluno from "../../components/CombinadosAluno";
import AvaliacaoDoAluno from "../../components/AvaliacaoDoAluno";
import ProvaProgresso from "../../components/ProvaProgresso";
import HistoricoCardio, { FcMaxAluno } from "../../components/HistoricoCardio";
import { NascimentoEFc, RotinaSemanal, textoDaRotina } from "../../components/FichaSaude";
import NotasDoCheckin from "../../components/NotasDoCheckin";
import { idadeDe } from "../../lib/idade";
import { resumoModelo } from "../../lib/montarTreino";
import { whatsappUrl } from "../../lib/format";
import { IconChevronLeft, IconDumbbell, IconBlocks, IconTrend, IconPlus, IconSend, IconPlay, IconMegaphone } from "../../icons";

// Uma ficha por assunto, em vez de uma página enorme.
const ABAS_ALUNO = [["resumo", "Resumo"], ["treino", "Treino"], ["evolucao", "Evolução"], ["avaliacoes", "Avaliações"], ["cardio", "Cardio"], ["cobranca", "Cobrança"], ["combinados", "Combinados"]];
const MEDIDAS_VAZIAS = { label: "", peso: "", cintura: "", gordura: "", engajamento: "", notasTreinador: "" };
const STATUS_ROTULO = { ativo: "Ativo", convite_enviado: "Convite enviado", inativo: "Inativo", aguardando: "Aguardando aprovação" };

const fmt = (v, un = "") => (v == null || v === "" ? "—" : `${v}${un}`);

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
  const [anamnese, setAnamnese] = useState(null);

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
  const [dados, setDados] = useState({});
  const [salvandoDados, setSalvandoDados] = useState(false);

  const aluno = (alunos || []).find((a) => a.id === alunoId);

  // Vindo das ações rápidas (?acao=avaliar|treino): rola até a seção certa.
  const [params] = useSearchParams();
  const acaoRapida = params.get("acao");
  const abaPedida = params.get("aba");
  const [aba, setAba] = useState(() => (ABAS_ALUNO.some(([v]) => v === abaPedida) ? abaPedida : acaoRapida === "avaliar" ? "avaliacoes" : acaoRapida === "treino" ? "treino" : "resumo"));
  useEffect(() => {
    if (!acaoRapida || !aluno) return;
    const t = setTimeout(() => document.getElementById(acaoRapida === "treino" ? "sec-treino" : "sec-avaliacoes")?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
    return () => clearTimeout(t);
  }, [acaoRapida, aluno]);

  // Um aviso (ex.: nova mensagem de um aluno) pode levar direto pra aba certa de um aluno que
  // o treinador já está vendo — o React reaproveita esta mesma instância do componente (só o
  // alunoId/aba da URL mudam), então sem isto a aba pedida era ignorada se a tela já estava aberta.
  useEffect(() => {
    if (abaPedida && ABAS_ALUNO.some(([v]) => v === abaPedida)) setAba(abaPedida);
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
        setLink(modo === "link" ? `${window.location.origin}/confirmando?demo=1` : "");
        setAcesso({ senha: modo === "senha" ? "K7M2-9QXA" : null, appUrl: window.location.origin, jaTemSenha: false });
        return;
      }
      const res = await post("/api/invite-student", {
        nome: aluno.nome,
        email: aluno.email,
        telefone: aluno.telefone,
        tipo: aluno.tipo === "presencial" ? "Presencial" : "Consultoria online",
        acesso: modo,
      });
      setLink(res.link || "");
      setAcesso({ senha: res.senhaProvisoria || null, appUrl: res.appUrl || window.location.origin, jaTemSenha: !!res.jaTemSenha });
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
        <Spinner size={24} color="rgb(var(--c-marca))" />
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
        <div className="text-sm text-muted">Aluno não encontrado.</div>
      </div>
    );
  }

  const pendente = aluno.status === "convite_enviado";
  const periodosRecentes = [...(periodos || [])].reverse();
  // Check-ins mensais que o aluno respondeu (notas e a pergunta de bebida alcoólica), do mais novo para o mais antigo.
  const checkinsDoAluno = periodosRecentes.filter((p) => p.ratings && p.ratings.adesao).slice(0, 3);

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="flex items-center gap-3">
        <Avatar initials={aluno.nome.slice(0, 2).toUpperCase()} src={aluno.fotoUrl} size={44} />
        <div className="flex-1 min-w-0">
          <div className="font-display text-[1.0625rem] font-bold break-words">{aluno.nome}</div>
          <div className="text-[0.75rem] text-muted mt-0.5">
            <span className="capitalize">{aluno.tipo}</span>
            {aluno.idade ? " · " + aluno.idade + " anos" : ""}
            {aluno.fcMaxEfetiva ? " · FC máx. " + aluno.fcMaxEfetiva + " bpm" : ""}
          </div>
          {aluno.rotina?.length > 0 && (
            <div data-testid="rotina-do-aluno" className="text-[0.75rem] text-greenText font-bold mt-0.5 truncate">
              {textoDaRotina(aluno.rotina)}
            </div>
          )}
        </div>
        <Badge
          color={aluno.status === "ativo" ? "rgb(var(--c-marca-texto))" : aluno.status === "inativo" ? "rgb(var(--c-muted))" : "#E8A23D"}
          bg={aluno.status === "ativo" ? "rgb(var(--c-marca) / 0.14)" : aluno.status === "inativo" ? "rgba(138,147,138,0.16)" : "rgba(232,162,61,0.14)"}
        >
          {STATUS_ROTULO[aluno.status] || aluno.status}
        </Badge>
      </div>

      {aluno.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {aluno.tags.map((t) => (
            <span key={t} className="text-[0.6875rem] font-bold px-2 py-1 rounded-full bg-surface2 text-muted">
              {t}
            </span>
          ))}
        </div>
      )}

      {aluno.status === "aguardando" && (
        <div className="mt-4">
          <AprovarAluno aluno={aluno} decidir={decidirCadastro} />
        </div>
      )}

      {alunoAtivo(aluno) && (
        <button onClick={() => navigate(`/treinador/atendimento/${aluno.id}`)} className="mt-4 w-full min-h-[56px] rounded-[20px] bg-green text-onGreen flex items-center justify-center gap-2.5 font-display font-extrabold text-[1rem] toque">
          <IconPlay size={18} color="rgb(var(--c-on-marca))" filled /> Atender agora (presencial)
        </button>
      )}

      <button onClick={() => navigate(`/treinador/alunos/${aluno.id}/mensagens`)} data-testid="abrir-mensagens" className="mt-3 w-full min-h-[52px] rounded-[20px] border-2 border-line bg-surface flex items-center justify-center gap-2.5 font-display font-extrabold text-[0.9375rem] toque relative">
        <IconMegaphone size={18} /> Mensagens
        {aluno.mensagensNaoLidas > 0 && (
          <span data-testid="mensagens-nao-lidas" aria-label={`${aluno.mensagensNaoLidas} ${aluno.mensagensNaoLidas === 1 ? "mensagem nova" : "mensagens novas"}`} className="min-w-[24px] h-6 px-1.5 rounded-full bg-coral text-white text-[0.75rem] font-extrabold flex items-center justify-center">
            {aluno.mensagensNaoLidas > 9 ? "9+" : aluno.mensagensNaoLidas}
          </span>
        )}
      </button>

      {pendente && (
        <Card className="mt-4 !p-3.5 border-[#E8A23D]/40">
          <div className="text-[0.75rem] font-bold">Ainda não entrou no app</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">O aluno vira "Ativo" no primeiro acesso. Se ele perdeu o acesso, gere uma nova senha provisória e mande pelo WhatsApp. Ele também pode entrar sozinho: digita o e-mail na tela de entrada e toca em "Primeiro acesso".</div>
          <div className="flex flex-wrap items-center gap-x-5 mt-1.5">
            <button onClick={() => handleGerarLink("senha")} disabled={gerandoLink} data-testid="reenviar-acesso" className="min-h-[44px] flex items-center gap-1.5 text-[0.75rem] font-bold text-greenText disabled:opacity-50">
              <IconSend size={14} /> Reenviar acesso
            </button>
            <button onClick={() => setExcluirAberto(true)} data-testid="excluir-cadastro" className="min-h-[44px] text-[0.75rem] font-bold text-coral">
              Excluir cadastro
            </button>
          </div>
        </Card>
      )}

      <nav aria-label="Seções do aluno" className="fileira mt-5">
        {ABAS_ALUNO.map(([v, r]) => (
          <Chip key={v} ativo={aba === v} onClick={() => setAba(v)}>
            {r}
          </Chip>
        ))}
      </nav>

      {aba === "resumo" && (
        <>
      <PrimaryButton onClick={() => navigate(`/treinador/alunos/${alunoId}/gerar-plano`)} className="mt-5">
        <IconBlocks size={16} color="rgb(var(--c-on-marca))" /> Montar periodização
      </PrimaryButton>
      <OutlineButton onClick={abrirEdicao}>Editar dados do aluno</OutlineButton>

      <OutlineButton onClick={handleResumo} disabled={gerandoResumo}>
        {gerandoResumo ? <Spinner size={15} /> : <IconSend size={15} />} Enviar resumo da semana (WhatsApp)
      </OutlineButton>
      <OutlineButton onClick={() => navigate(`/treinador/alunos/${alunoId}/relatorio`)}>Relatório para imprimir ou salvar em PDF</OutlineButton>

      {aluno.notaPrivada && (
        <>
          <SectionLabel>Sua nota privada</SectionLabel>
          <Card className="!p-3.5">
            <div className="text-[0.8125rem] leading-relaxed whitespace-pre-wrap">{aluno.notaPrivada}</div>
          </Card>
        </>
      )}

      <SectionLabel>Anamnese e termo</SectionLabel>
      <Card className="!p-3.5">
        {isDemo ? (
          <div className="text-[0.75rem] text-muted">Indisponível no modo demonstração.</div>
        ) : !anamnese ? (
          <div className="text-[0.75rem] text-muted">Carregando…</div>
        ) : !anamnese.respondida ? (
          <div className="text-[0.75rem] text-muted leading-relaxed">O aluno ainda não respondeu o questionário de saúde nem aceitou o termo. Ele só entra no app depois disso.</div>
        ) : (
          <div>
            <div className="text-[0.78125rem] font-bold" style={{ color: anamnese.alerta ? "#FF7A45" : "rgb(var(--c-marca))" }}>
              {anamnese.alerta ? "Atenção: respondeu SIM em alguma pergunta do PAR-Q" : "PAR-Q sem alertas"}
            </div>
            <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
              Termo aceito em {new Date(anamnese.respondidoEm).toLocaleDateString("pt-BR")}.
              {anamnese.alerta ? " Considere pedir liberação médica antes de intensificar o treino." : ""}
            </div>
            {anamnese.observacoes && <div className="text-[0.75rem] mt-2 leading-relaxed">Observações do aluno: "{anamnese.observacoes}"</div>}
          </div>
        )}
      </Card>

      {aluno.status !== "convite_enviado" && aluno.status !== "aguardando" &&
        (aluno.status === "inativo" || confirmarInativar ? (
          <div className="mt-8">
            {aluno.status !== "inativo" && <div className="text-[0.75rem] text-muted mb-2">O aluno perde o acesso ao app até você reativar. Confirmar?</div>}
            <div className="flex items-center gap-4">
              <button onClick={handleStatus} disabled={mudandoStatus} className="text-[0.75rem] font-bold text-coral disabled:opacity-50">
                {aluno.status === "inativo" ? "Reativar aluno" : "Sim, inativar"}
              </button>
              {aluno.status !== "inativo" && (
                <button onClick={() => setConfirmarInativar(false)} className="text-[0.75rem] text-muted">
                  Cancelar
                </button>
              )}
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirmarInativar(true)} className="mt-8 text-[0.75rem] font-bold text-muted underline">
            Inativar aluno
          </button>
        ))}

      {/* Quem ainda não entrou já tem "Excluir cadastro" no aviso lá em cima. */}
      {aluno.status !== "convite_enviado" && (
        <div className="mt-6 pt-4 border-t border-line">
          <button onClick={() => setExcluirAberto(true)} data-testid="excluir-aluno" className="min-h-[44px] text-[0.75rem] font-bold text-coral">
            Excluir aluno
          </button>
        </div>
      )}

        </>
      )}

      {aba === "treino" && (
        <>
      <SectionLabel>Treino atribuído</SectionLabel>
      {loadingTreino ? (
        <div className="flex justify-center py-6">
          <Spinner size={20} color="rgb(var(--c-marca))" />
        </div>
      ) : treino ? (
        <Card className="!p-3.5">
          <div className="font-bold text-[0.8125rem]">{treino.blocoNome || treino.treinoHoje?.title}</div>
          <div className="text-[0.75rem] text-muted mt-1">
            {treino.programa && treino.programa.dias.length > 1 ? treino.programa.dias.length + " treinos · fazendo agora: " + (treino.treinoHoje?.title || "") : treino.treinoHoje?.title}
            {treino.semanasTotais ? " · Semana " + treino.semanaNumero + "/" + treino.semanasTotais : ""}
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
        </Card>
      ) : (
        <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Atribua um template abaixo ou monte uma periodização completa." />
      )}
      {!loadingTreino && treino && <ResumoPeriodizacao alunoId={alunoId} treino={treino} />}

      <div id="sec-treino" />
      <SectionLabel>Atribuir template</SectionLabel>
      {!templates?.length ? (
        <div className="text-[0.75rem] text-muted">
          Nenhum template cadastrado ainda.{" "}
          <button onClick={() => navigate("/treinador/treinos")} className="text-greenText font-bold">
            Criar em Treinos
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <Card key={t.id} className="!p-3.5 flex items-center justify-between">
              <div>
                <div className="font-bold text-[0.78125rem]">{t.nome}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">
                  {resumoModelo(t)}
                </div>
              </div>
              <button onClick={() => setBuilder({ modo: "atribuir", inicial: t, templateId: t.id })} className="min-h-[44px] px-2 text-[0.8125rem] font-bold text-greenText flex-shrink-0">
                Personalizar e atribuir
              </button>
            </Card>
          ))}
        </div>
      )}

        </>
      )}

      {aba === "evolucao" && (
        <>
      <SectionLabel>Progresso</SectionLabel>
      <ProvaProgresso alunoId={alunoId} modo="treinador" nome={aluno.nome} />
      <SectionLabel>Corpo: peso e medidas</SectionLabel>
      <Card className="!p-3.5 space-y-3">
        <Sparkline rotulo="Peso" unidade=" kg" valores={(periodos || []).map((p) => p.peso)} melhorQuando="baixo" />
        <Sparkline rotulo="Cintura" unidade=" cm" valores={(periodos || []).map((p) => p.cintura)} melhorQuando="baixo" />
        <Sparkline rotulo="Gordura" unidade="%" valores={(periodos || []).map((p) => p.gordura)} melhorQuando="baixo" />
      </Card>
      <OutlineButton onClick={abrirMedidas}>
        <IconPlus size={16} /> Registrar peso e medidas
      </OutlineButton>
      <div className="mt-6">
        <EvolucaoFotos alunoId={alunoId} modo="treinador" aluno={aluno} />
      </div>

      {periodosRecentes.length > 0 && (
        <>
        <SectionLabel>Medidas registradas</SectionLabel>
        <div className="space-y-2">
          {periodosRecentes.slice(0, 4).map((p) => (
            <Card key={p.id} className="!p-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                <IconTrend size={14} />
              </div>
              <div>
                <div className="font-bold text-[0.75rem]">{p.label}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">
                  {fmt(p.peso, "kg")} · cintura {fmt(p.cintura, "cm")} · gordura {fmt(p.gordura, "%")}
                </div>
              </div>
            </Card>
          ))}
        </div>
        </>
      )}


      {checkinsDoAluno.length > 0 && (
        <>
          <SectionLabel>Check-ins do aluno</SectionLabel>
          <div className="space-y-2" data-testid="checkins-do-aluno">
            {checkinsDoAluno.map((p) => (
              <Card key={p.id} className="!p-3.5">
                <div className="font-bold text-[0.8125rem] mb-2.5">{p.label}</div>
                <NotasDoCheckin ratings={p.ratings} />
                {p.quote && <div className="text-[0.78125rem] italic text-ink/85 leading-relaxed mt-2.5">"{p.quote}"</div>}
              </Card>
            ))}
          </div>
        </>
      )}

      <SectionLabel>Treinos feitos</SectionLabel>
      <HistoricoTreino alunoId={alunoId} treinador />

      <SectionLabel>Progressão de carga</SectionLabel>
      <ProgressaoTreino alunoId={alunoId} />

        </>
      )}

      {aba === "avaliacoes" && (
        <>
      <div id="sec-avaliacoes" />
      <SectionLabel>Avaliações registradas</SectionLabel>
      <AvaliacoesFisicas alunoId={alunoId} modo="treinador" aluno={aluno} abrirAoEntrar={acaoRapida === "avaliar"} />

      <SectionLabel>Avaliação combinada</SectionLabel>
      <AvaliacaoDoAluno key={`${aluno.id}-${aluno.avaliacaoModeloId}-${aluno.avaliacaoIntervaloDias}`} aluno={aluno} onSalvo={refetchAlunos} />

        </>
      )}

      {aba === "cardio" && (
        <>
      <SectionLabel>Cardio</SectionLabel>
      <HistoricoCardio alunoId={alunoId} />
      <FcMaxAluno key={`${aluno.id}-${aluno.fcMax}`} aluno={aluno} onSalvo={refetchAlunos} />

        </>
      )}

      {aba === "cobranca" && (
        <>
      <SectionLabel>Plano de cobrança</SectionLabel>
      <PlanoCobranca key={`${aluno.id}-${aluno.mensalidadeValor}-${aluno.diaVencimento}-${aluno.cobrancaAuto}-${aluno.planoPagamentoId}-${aluno.intervaloMeses}`} aluno={aluno} onSalvo={refetchAlunos} />

        </>
      )}

      {aba === "combinados" && <CombinadosAluno key={aluno.id} aluno={aluno} onSalvo={refetchAlunos} />}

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
              {salvandoMedidas ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar medidas"}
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
                <option value="iniciante">Iniciante</option>
                <option value="intermediario">Intermediário</option>
                <option value="avancado">Avançado</option>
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
            <RotinaSemanal rotina={dados.rotina} presencial={dados.tipo === "presencial"} onChange={(r) => setDados((d) => ({ ...d, rotina: r }))} />
            <label className="block text-[0.75rem] font-extrabold tracking-wider uppercase text-muted" htmlFor="meta-semanal">Meta semanal de treinos</label>
            <select id="meta-semanal" className={inputCls} value={dados.metaSemanal} onChange={setD("metaSemanal")}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "dia" : "dias"} por semana
                </option>
              ))}
            </select>
            <div className="text-[0.75rem] text-muted leading-relaxed">Idade e gênero entram no cálculo de calorias do cardio, e a idade define a FC máxima das zonas. Modalidade e nível orientam o plano gerado. A data de nascimento também serve para o aviso de aniversário.</div>

            <Campo rotulo="Tags" dica="Separadas por vírgula. Só pra sua organização.">
              <input className={inputCls} placeholder="Ex.: vip, manhã, lesão no joelho" aria-label="Tags" value={dados.tags} onChange={setD("tags")} maxLength={300} />
            </Campo>
            <Campo rotulo="Nota privada" dica="Só você vê. O aluno nunca tem acesso a este campo.">
              <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Observações suas sobre este aluno" aria-label="Nota privada" value={dados.notaPrivada} onChange={setD("notaPrivada")} maxLength={2000} />
            </Campo>

            <PrimaryButton onClick={handleSalvarDados} disabled={salvandoDados}>
              {salvandoDados ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar dados"}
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
            <div data-testid="ja-tem-senha" className="text-[0.875rem] leading-relaxed">
              {aluno.nome.split(" ")[0]} já criou a própria senha, então ela não é trocada. Se ele esqueceu, é só tocar em "Esqueci minha senha" na tela de entrada.
            </div>
          ) : link ? (
            <LinkConvite link={link} nome={aluno.nome} telefone={aluno.telefone} />
          ) : (
            <>
              <AcessoAluno nome={aluno.nome} email={aluno.email} telefone={aluno.telefone} senha={acesso.senha} appUrl={acesso.appUrl} marca={profile?.treinador?.marca} />
              <button type="button" onClick={() => handleGerarLink("link")} className="mt-3 min-h-[44px] text-[0.75rem] font-bold text-muted underline">
                Prefere mandar um link em vez da senha?
              </button>
            </>
          )}
        </Sheet>
      )}

      {excluirAberto && (
        <Sheet title={pendente ? "Excluir cadastro?" : "Excluir aluno?"} onClose={fecharExcluir}>
          <div data-testid="confirmar-exclusao">
            {pendente || aluno.status === "aguardando" ? (
              <div className="text-[0.875rem] leading-relaxed">
                O cadastro de <b>{aluno.nome}</b> será removido. Como ele ainda não entrou no app, não há treinos nem dados para perder. O e-mail fica livre para um novo cadastro.
              </div>
            ) : (
              <>
                <div className="text-[0.875rem] leading-relaxed">
                  <b>{aluno.nome}</b> e tudo dele serão apagados de vez: treinos feitos, avaliações, fotos, cobranças e o acesso ao app. <b>Não dá para desfazer.</b>
                </div>
                <div className="text-[0.8125rem] text-muted mt-2 leading-relaxed">Se você só quer pausar, use "Inativar aluno": o histórico fica guardado.</div>
                <Campo rotulo="Digite EXCLUIR para confirmar" className="mt-4">
                  <input className={inputCls} value={confirmaExcluir} onChange={(e) => setConfirmaExcluir(e.target.value)} autoComplete="off" autoCapitalize="characters" aria-label="Digite EXCLUIR para confirmar" />
                </Campo>
              </>
            )}
            <button
              onClick={handleExcluir}
              disabled={excluindo || (!(pendente || aluno.status === "aguardando") && confirmaExcluir.trim().toUpperCase() !== "EXCLUIR")}
              data-testid="confirmar-excluir"
              className="btn-3d w-full mt-5 min-h-[54px] rounded-[20px] bg-coral text-white font-extrabold text-[0.875rem] uppercase tracking-[0.04em] disabled:opacity-50 flex items-center justify-center gap-2"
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
