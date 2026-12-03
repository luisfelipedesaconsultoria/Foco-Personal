import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useAlunos, usePeriodos, useTreinoAtribuido, useTreinosTemplates, useAtribuirTreino, useApiPost } from "../../hooks/useData";
import { Card, Avatar, PrimaryButton, OutlineButton, Spinner, EmptyState, ErrorState, SectionLabel, Sheet, Badge, inputCls, ListaSkeleton } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import { useToast } from "../../components/Toast";
import Sparkline from "../../components/Sparkline";
import { apiGet } from "../../lib/api";
import { whatsappUrl } from "../../lib/format";
import { IconChevronLeft, IconDumbbell, IconBlocks, IconTrend, IconPlus, IconSend } from "../../icons";

const MEDIDAS_VAZIAS = { label: "", peso: "", cintura: "", gordura: "", engajamento: "", notasTreinador: "" };
const STATUS_ROTULO = { ativo: "Ativo", convite_enviado: "Convite enviado", inativo: "Inativo" };

const fmt = (v, un = "") => (v == null || v === "" ? "—" : `${v}${un}`);

export default function AlunoDetalhe() {
  const { alunoId } = useParams();
  const navigate = useNavigate();
  const { data: alunos, loading: loadingAlunos, error: errorAlunos, refetch: refetchAlunos, reload: reloadAlunos } = useAlunos();
  const { data: periodos, refetch: refetchPeriodos } = usePeriodos(alunoId);
  const { data: treino, loading: loadingTreino, refetch } = useTreinoAtribuido(alunoId);
  const { data: templates } = useTreinosTemplates();
  const atribuirTreino = useAtribuirTreino();
  const post = useApiPost();
  const { isDemo } = useAuth();
  const toast = useToast();
  const [atribuindo, setAtribuindo] = useState(false);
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
  const [gerandoLink, setGerandoLink] = useState(false);
  const [mudandoStatus, setMudandoStatus] = useState(false);
  const [confirmarInativar, setConfirmarInativar] = useState(false);

  const [editando, setEditando] = useState(false);
  const [dados, setDados] = useState({});
  const [salvandoDados, setSalvandoDados] = useState(false);

  const aluno = (alunos || []).find((a) => a.id === alunoId);

  const handleAtribuir = async (template) => {
    setAtribuindo(true);
    try {
      await atribuirTreino({
        alunoId,
        templateId: template.id,
        blocoNome: template.nome,
        semanaNumero: 1,
        semanasTotais: 10,
        planoSemana: [
          { day: "S", done: false, today: true },
          { day: "T", done: false, today: false },
          { day: "Q", done: false, today: false },
          { day: "Q", done: false, today: false },
          { day: "S", done: false, today: false },
          { day: "S", done: false, today: false },
          { day: "D", done: false, today: false },
        ],
        treinoHoje: {
          title: template.nome,
          exercicios: (template.exercicios || []).map((e, i) => ({
            id: `${template.id}-${i}`,
            nome: e.nome || e,
            concluido: false,
            atual: i === 0,
            series: (e.series || [{ reps: 10, carga: null }]).map((s) => ({ reps: s.reps, carga: s.carga ?? null, feita: false })),
          })),
        },
      });
      toast("Treino atribuído.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível atribuir o treino.");
    } finally {
      setAtribuindo(false);
    }
  };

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

  const handleGerarLink = async () => {
    setConviteAberto(true);
    setLink("");
    setGerandoLink(true);
    try {
      const res = await post("/api/invite-student", {
        nome: aluno.nome,
        email: aluno.email,
        telefone: aluno.telefone,
        tipo: aluno.tipo === "presencial" ? "Presencial" : "Consultoria online",
      });
      setLink(res.link || "");
    } catch (err) {
      toast(err.message || "Não foi possível gerar o link.");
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
      idade: aluno.idade ?? "",
      genero: aluno.genero || "",
    });
    setEditando(true);
  };

  const setD = (campo) => (e) => setDados((d) => ({ ...d, [campo]: e.target.value }));

  const handleSalvarDados = async () => {
    if (!dados.nome.trim()) {
      toast("O nome não pode ficar vazio.");
      return;
    }
    setSalvandoDados(true);
    try {
      await post("/api/alunos?acao=atualizar", { alunoId, ...dados, nome: dados.nome.trim(), idade: dados.idade === "" ? null : dados.idade });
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

  if (loadingAlunos) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color="#31E17A" />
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

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[0.75rem] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="flex items-center gap-3">
        <Avatar initials={aluno.nome.slice(0, 2).toUpperCase()} size={44} />
        <div className="flex-1 min-w-0">
          <div className="font-display text-[1.0625rem] font-bold truncate">{aluno.nome}</div>
          <div className="text-[0.75rem] text-muted capitalize mt-0.5">{aluno.tipo}</div>
        </div>
        <Badge
          color={aluno.status === "ativo" ? "#31E17A" : aluno.status === "inativo" ? "#8A938A" : "#E8A23D"}
          bg={aluno.status === "ativo" ? "rgba(49,225,122,0.14)" : aluno.status === "inativo" ? "rgba(138,147,138,0.16)" : "rgba(232,162,61,0.14)"}
        >
          {STATUS_ROTULO[aluno.status] || aluno.status}
        </Badge>
      </div>

      {pendente && (
        <Card className="mt-4 !p-3.5 border-[#E8A23D]/40">
          <div className="text-[0.75rem] font-bold">Ainda não entrou no app</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">O aluno vira "Ativo" no primeiro acesso. Se o link expirou ou se perdeu, gere um novo e mande pelo WhatsApp.</div>
          <button onClick={handleGerarLink} disabled={gerandoLink} className="flex items-center gap-1.5 mt-2.5 text-[0.75rem] font-bold text-green disabled:opacity-50">
            <IconSend size={14} /> Reenviar convite
          </button>
        </Card>
      )}

      <PrimaryButton onClick={() => navigate(`/treinador/alunos/${alunoId}/gerar-plano`)} className="mt-5">
        <IconBlocks size={16} color="#04140A" /> Gerar plano
      </PrimaryButton>
      <OutlineButton onClick={abrirMedidas}>
        <IconPlus size={16} /> Registrar medidas
      </OutlineButton>
      <OutlineButton onClick={abrirEdicao}>Editar dados do aluno</OutlineButton>

      <SectionLabel>Treino atribuído</SectionLabel>
      {loadingTreino ? (
        <div className="flex justify-center py-6">
          <Spinner size={20} color="#31E17A" />
        </div>
      ) : treino ? (
        <Card className="!p-3.5">
          <div className="font-bold text-[0.8125rem]">{treino.treinoHoje?.title}</div>
          <div className="text-[0.75rem] text-muted mt-1">
            {treino.blocoNome} · Semana {treino.semanaNumero}/{treino.semanasTotais}
          </div>
        </Card>
      ) : (
        <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Atribua um template abaixo ou gere um plano completo." />
      )}

      <SectionLabel>Atribuir template</SectionLabel>
      {!templates?.length ? (
        <div className="text-[0.75rem] text-muted">
          Nenhum template cadastrado ainda.{" "}
          <button onClick={() => navigate("/treinador/treinos")} className="text-green font-bold">
            Criar em Treinos
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {templates.map((t) => (
            <Card key={t.id} className="!p-3.5 flex items-center justify-between">
              <div>
                <div className="font-bold text-[0.78125rem]">{t.nome}</div>
                <div className="text-[0.75rem] text-muted mt-0.5 capitalize">
                  {t.modalidade || "geral"} · {t.exercicios?.length || 0} exercícios
                </div>
              </div>
              <button onClick={() => handleAtribuir(t)} disabled={atribuindo} className="text-[0.75rem] font-bold text-green flex-shrink-0 disabled:opacity-50">
                Atribuir
              </button>
            </Card>
          ))}
        </div>
      )}

      <SectionLabel>Acompanhamento</SectionLabel>
      <Card className="!p-3.5 space-y-3">
        <Sparkline rotulo="Peso" unidade=" kg" valores={(periodos || []).map((p) => p.peso)} melhorQuando="baixo" />
        <Sparkline rotulo="Cintura" unidade=" cm" valores={(periodos || []).map((p) => p.cintura)} melhorQuando="baixo" />
        <Sparkline rotulo="Gordura" unidade="%" valores={(periodos || []).map((p) => p.gordura)} melhorQuando="baixo" />
      </Card>
      <OutlineButton onClick={handleResumo} disabled={gerandoResumo}>
        {gerandoResumo ? <Spinner size={15} /> : <IconSend size={15} />} Enviar resumo da semana (WhatsApp)
      </OutlineButton>
      <OutlineButton onClick={() => navigate(`/treinador/alunos/${alunoId}/relatorio`)}>Relatório para imprimir ou salvar em PDF</OutlineButton>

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
            <div className="text-[0.78125rem] font-bold" style={{ color: anamnese.alerta ? "#FF7A45" : "#31E17A" }}>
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

      <SectionLabel>Histórico de avaliações</SectionLabel>
      {!periodosRecentes.length ? (
        <div className="text-[0.75rem] text-muted">Nenhum período registrado ainda. Use "Registrar medidas" para começar.</div>
      ) : (
        <div className="space-y-2">
          {periodosRecentes.slice(0, 6).map((p) => (
            <Card key={p.id} className="!p-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-greenDim text-green flex items-center justify-center flex-shrink-0">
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
      )}

      {aluno.status !== "convite_enviado" &&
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

      {medidasAberto && (
        <Sheet title="Registrar medidas" onClose={() => setMedidasAberto(false)}>
          <div className="space-y-2.5">
            <input className={inputCls} placeholder="Período (ex.: Dezembro/2026)" aria-label="Período" value={medidas.label} onChange={setM("label")} maxLength={60} />
            <div className="grid grid-cols-2 gap-2.5">
              <input className={inputCls} placeholder="Peso (kg)" aria-label="Peso em kg" type="number" inputMode="decimal" min="0" value={medidas.peso} onChange={setM("peso")} />
              <input className={inputCls} placeholder="Cintura (cm)" aria-label="Cintura em cm" type="number" inputMode="decimal" min="0" value={medidas.cintura} onChange={setM("cintura")} />
              <input className={inputCls} placeholder="Gordura (%)" aria-label="Percentual de gordura" type="number" inputMode="decimal" min="0" max="100" value={medidas.gordura} onChange={setM("gordura")} />
              <input className={inputCls} placeholder="Engajamento (%)" aria-label="Engajamento em porcentagem" type="number" inputMode="decimal" min="0" max="100" value={medidas.engajamento} onChange={setM("engajamento")} />
            </div>
            <textarea className={`${inputCls} resize-none`} rows={3} placeholder="Observações do treinador (opcional)" aria-label="Observações" value={medidas.notasTreinador} onChange={setM("notasTreinador")} maxLength={1000} />
            <PrimaryButton onClick={handleSalvarMedidas} disabled={salvandoMedidas}>
              {salvandoMedidas ? <Spinner size={16} color="#04140A" /> : "Salvar medidas"}
            </PrimaryButton>
            <OutlineButton onClick={() => setMedidasAberto(false)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}

      {editando && (
        <Sheet title="Dados do aluno" onClose={() => setEditando(false)}>
          <div className="space-y-2.5">
            <input className={inputCls} placeholder="Nome" aria-label="Nome" value={dados.nome} onChange={setD("nome")} maxLength={120} />
            <input className={inputCls} placeholder="Telefone / WhatsApp" aria-label="Telefone" inputMode="tel" value={dados.telefone} onChange={setD("telefone")} maxLength={30} />
            <select className={inputCls} aria-label="Tipo de atendimento" value={dados.tipo} onChange={setD("tipo")}>
              <option value="consultoria">Consultoria online</option>
              <option value="presencial">Presencial</option>
            </select>
            <select className={inputCls} aria-label="Modalidade" value={dados.modalidade} onChange={setD("modalidade")}>
              <option value="">Modalidade não definida</option>
              <option value="musculacao">Musculação</option>
              <option value="corrida">Corrida</option>
              <option value="ambos">Musculação e corrida</option>
            </select>
            <select className={inputCls} aria-label="Nível" value={dados.nivel} onChange={setD("nivel")}>
              <option value="">Nível não definido</option>
              <option value="iniciante">Iniciante</option>
              <option value="intermediario">Intermediário</option>
              <option value="avancado">Avançado</option>
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <input className={inputCls} placeholder="Idade" aria-label="Idade" type="number" inputMode="numeric" min="10" max="100" value={dados.idade} onChange={setD("idade")} />
              <select className={inputCls} aria-label="Gênero" value={dados.genero} onChange={setD("genero")}>
                <option value="">Gênero</option>
                <option value="feminino">Feminino</option>
                <option value="masculino">Masculino</option>
              </select>
            </div>
            <div className="text-[0.75rem] text-muted leading-relaxed">Idade e gênero entram no cálculo de calorias do cardio. Modalidade e nível orientam o plano gerado.</div>
            <PrimaryButton onClick={handleSalvarDados} disabled={salvandoDados}>
              {salvandoDados ? <Spinner size={16} color="#04140A" /> : "Salvar dados"}
            </PrimaryButton>
            <OutlineButton onClick={() => setEditando(false)}>Cancelar</OutlineButton>
          </div>
        </Sheet>
      )}

      {conviteAberto && (
        <Sheet title="Convite do aluno" onClose={() => setConviteAberto(false)}>
          {gerandoLink || !link ? (
            <ListaSkeleton />
          ) : (
            <LinkConvite link={link} nome={aluno.nome} telefone={aluno.telefone} />
          )}
        </Sheet>
      )}
    </div>
  );
}
