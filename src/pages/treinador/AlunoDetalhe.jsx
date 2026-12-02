import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAlunos, usePeriodos, useTreinoAtribuido, useTreinosTemplates, useAtribuirTreino, useApiPost } from "../../hooks/useData";
import { Card, Avatar, PrimaryButton, OutlineButton, Spinner, EmptyState, ErrorState, SectionLabel, Sheet, Badge, inputCls } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import { useToast } from "../../components/Toast";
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
  const toast = useToast();
  const [atribuindo, setAtribuindo] = useState(false);

  const [medidasAberto, setMedidasAberto] = useState(false);
  const [medidas, setMedidas] = useState(MEDIDAS_VAZIAS);
  const [salvandoMedidas, setSalvandoMedidas] = useState(false);

  const [conviteAberto, setConviteAberto] = useState(false);
  const [link, setLink] = useState("");
  const [gerandoLink, setGerandoLink] = useState(false);
  const [mudandoStatus, setMudandoStatus] = useState(false);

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

  const handleStatus = async () => {
    const novo = aluno.status === "inativo" ? "ativo" : "inativo";
    setMudandoStatus(true);
    try {
      await post("/api/alunos?acao=status", { alunoId, status: novo });
      toast(novo === "inativo" ? "Aluno marcado como inativo." : "Aluno reativado.", "ok");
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
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-muted mb-4">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="flex items-center gap-3">
        <Avatar initials={aluno.nome.slice(0, 2).toUpperCase()} size={44} />
        <div className="flex-1 min-w-0">
          <div className="font-display text-[17px] font-bold truncate">{aluno.nome}</div>
          <div className="text-[11px] text-muted capitalize mt-0.5">{aluno.tipo}</div>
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
          <div className="text-[12px] font-bold">Ainda não entrou no app</div>
          <div className="text-[11px] text-muted mt-1 leading-relaxed">O aluno vira "Ativo" no primeiro acesso. Se o link expirou ou se perdeu, gere um novo e mande pelo WhatsApp.</div>
          <button onClick={handleGerarLink} disabled={gerandoLink} className="flex items-center gap-1.5 mt-2.5 text-[11.5px] font-bold text-green disabled:opacity-50">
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

      <SectionLabel>Treino atribuído</SectionLabel>
      {loadingTreino ? (
        <div className="flex justify-center py-6">
          <Spinner size={20} color="#31E17A" />
        </div>
      ) : treino ? (
        <Card className="!p-3.5">
          <div className="font-bold text-[13px]">{treino.treinoHoje?.title}</div>
          <div className="text-[11px] text-muted mt-1">
            {treino.blocoNome} · Semana {treino.semanaNumero}/{treino.semanasTotais}
          </div>
        </Card>
      ) : (
        <EmptyState icon={IconDumbbell} title="Nenhum treino atribuído" description="Atribua um template abaixo ou gere um plano completo." />
      )}

      <SectionLabel>Atribuir template</SectionLabel>
      {!templates?.length ? (
        <div className="text-[11.5px] text-muted">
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
                <div className="font-bold text-[12.5px]">{t.nome}</div>
                <div className="text-[10.5px] text-muted mt-0.5 capitalize">
                  {t.modalidade || "geral"} · {t.exercicios?.length || 0} exercícios
                </div>
              </div>
              <button onClick={() => handleAtribuir(t)} disabled={atribuindo} className="text-[11.5px] font-bold text-green flex-shrink-0 disabled:opacity-50">
                Atribuir
              </button>
            </Card>
          ))}
        </div>
      )}

      <SectionLabel>Histórico de avaliações</SectionLabel>
      {!periodosRecentes.length ? (
        <div className="text-[11.5px] text-muted">Nenhum período registrado ainda. Use "Registrar medidas" para começar.</div>
      ) : (
        <div className="space-y-2">
          {periodosRecentes.slice(0, 6).map((p) => (
            <Card key={p.id} className="!p-3.5 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-greenDim text-green flex items-center justify-center flex-shrink-0">
                <IconTrend size={14} />
              </div>
              <div>
                <div className="font-bold text-[12px]">{p.label}</div>
                <div className="text-[10.5px] text-muted mt-0.5">
                  {fmt(p.peso, "kg")} · cintura {fmt(p.cintura, "cm")} · gordura {fmt(p.gordura, "%")}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {aluno.status !== "convite_enviado" && (
        <button onClick={handleStatus} disabled={mudandoStatus} className="mt-8 text-[11.5px] font-bold text-muted underline disabled:opacity-50">
          {aluno.status === "inativo" ? "Reativar aluno" : "Marcar aluno como inativo"}
        </button>
      )}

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

      {conviteAberto && (
        <Sheet title="Convite do aluno" onClose={() => setConviteAberto(false)}>
          {gerandoLink || !link ? (
            <div className="flex justify-center py-8">
              <Spinner size={22} color="#31E17A" />
            </div>
          ) : (
            <LinkConvite link={link} nome={aluno.nome} telefone={aluno.telefone} />
          )}
        </Sheet>
      )}
    </div>
  );
}
