import AbasAlunos from "../../components/AbasAlunos";
import ResumoAluno, { itensDoAluno } from "../../components/ResumoAluno";
import { situacao, alunoAtivo } from "../../lib/situacaoAluno";
import React, { useMemo, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { useAlunos, usePresenca } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import CompartilharImagem from "../../components/CompartilharImagem";
import { hojeLocal, somarDias, deIso } from "../../lib/agendaUi";
import { Card, Avatar, PrimaryButton, EmptyState, ErrorState, ListaSkeleton, Chip, inputCls } from "../../components/ui";
import { IconUserPlus, IconPeople, IconSearch, IconCheck, IconChevronLeft, IconChevronRight } from "../../icons";

const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export { situacao };

const FILTROS = [
  { valor: "todos", rotulo: "Todos", vale: () => true },
  { valor: "presencial", rotulo: "Presencial", vale: (s, a) => a.tipo !== "consultoria" && s.chave !== "aguardando" },
  { valor: "online", rotulo: "Online", vale: (s, a) => a.tipo === "consultoria" && s.chave !== "aguardando" },
  { valor: "aguardando", rotulo: "Aguardando aprovação", vale: (s) => s.chave === "aguardando" },
  { valor: "risco", rotulo: "Em risco", vale: (s) => s.chave === "risco" },
  { valor: "sem-treino", rotulo: "Sem treino", vale: (s) => s.chave === "sem-treino" },
  { valor: "convite", rotulo: "Convite pendente", vale: (s) => s.chave === "convite" },
  { valor: "inativo", rotulo: "Inativos", vale: (s) => s.chave === "inativo" },
];

const ORIGEM_CURTA = { atendimento: "atendimento", treino: "treino", aula: "aula", cardio: "cardio", chegada: "chegou", manual: "marcado" };

// Rótulo do dia da presença: "Hoje", "Ontem" ou "qui, 3 dez".
function rotuloDoDia(dia, hoje) {
  if (dia === hoje) return "Hoje";
  if (dia === somarDias(hoje, -1)) return "Ontem";
  return deIso(dia).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" }).replace(".", "");
}

export default function Comunidade() {
  const navigate = useNavigate();
  const toast = useToast();
  const { treinador } = useOutletContext() || {};
  const hoje = hojeLocal();
  const [dia, setDia] = useState(hoje);
  const presenca = usePresenca(dia);
  const [params, setParams] = useSearchParams();
  const { data: alunos, loading, error, reload } = useAlunos();
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(null); // aluno cujo resumo está aberto
  const filtro = FILTROS.some((f) => f.valor === params.get("filtro")) ? params.get("filtro") : "todos";

  const linhas = useMemo(() => (alunos || []).map((a) => ({ a, s: situacao(a) })), [alunos]);
  const contagem = useMemo(() => Object.fromEntries(FILTROS.map((f) => [f.valor, linhas.filter((l) => f.vale(l.s, l.a)).length])), [linhas]);

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim());
    const vale = FILTROS.find((f) => f.valor === filtro).vale;
    return linhas
      .filter((l) => vale(l.s, l.a) && (!termo || semAcento(l.a.nome).includes(termo) || semAcento(l.a.email).includes(termo) || (l.a.tags || []).some((t) => semAcento(t).includes(termo))))
      .sort((x, y) => x.s.peso - y.s.peso || (y.a.diasSemTreinar || 0) - (x.a.diasSemTreinar || 0) || String(x.a.nome).localeCompare(String(y.a.nome), "pt-BR"));
  }, [linhas, filtro, busca]);

  const marcarPresenca = async (a, e) => {
    e.stopPropagation();
    const p = presenca.mapa[a.id];
    if (p && !p.manual) return toast(`${a.nome.split(" ")[0]} já está presente: ${ORIGEM_CURTA[p.origem] || "automático"}.`, "ok");
    try {
      await presenca.marcar(a.id, !p);
    } catch (err) {
      toast(err.message || "Não foi possível marcar agora.");
    }
  };

  // Quem treinou no dia, na ordem em que chegou: vira o card "agenda presencial".
  const presentes = useMemo(
    () =>
      (alunos || [])
        .filter((a) => presenca.mapa[a.id])
        .sort((x, y) => String(presenca.mapa[x.id].quando || "~").localeCompare(String(presenca.mapa[y.id].quando || "~")) || String(x.nome).localeCompare(String(y.nome), "pt-BR")),
    [alunos, presenca.mapa]
  );
  const dadosCard = useMemo(
    () => ({ dia, alunos: presentes.map((a) => ({ nome: a.nome })), fotos: presentes.map((a) => a.fotoUrl || null), identidade: { treinador: treinador?.nome || null, marca: treinador?.marca || null, fotoUrl: treinador?.fotoUrl || null, logoUrl: treinador?.logoUrl || null } }),
    [dia, presentes, treinador]
  );

  const escolher = (valor) => setParams(valor === "todos" ? {} : { filtro: valor }, { replace: true });

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <AbasAlunos />
      <div className="flex items-center justify-between gap-3 mb-4">
        <h1 className="font-display text-[1.625rem] font-bold">Alunos{alunos?.length ? <span className="text-muted font-semibold"> · {alunos.length}</span> : null}</h1>
        <PrimaryButton onClick={() => navigate("/treinador/alunos/novo")} className="!mt-0 !w-auto px-4 !min-h-[44px] !text-[0.8125rem]">
          <IconUserPlus size={16} color="rgb(var(--c-on-marca))" /> Cadastrar aluno
        </PrimaryButton>
      </div>

      {(alunos?.length || 0) > 0 && (
        <Card className="!p-3 mb-3" aria-label="Presença do dia">
          <div className="flex items-center gap-1.5">
            <button onClick={() => setDia((d) => somarDias(d, -1))} aria-label="Dia anterior" className="w-11 h-11 rounded-full bg-surface2 flex items-center justify-center flex-shrink-0 toque">
              <IconChevronLeft size={16} />
            </button>
            <div className="flex-1 min-w-0 text-center">
              <div className="font-display font-bold text-[1rem] capitalize leading-tight">Presença · {rotuloDoDia(dia, hoje)}</div>
              <div className="text-[0.75rem] text-muted">{presentes.length === 0 ? "Toque no círculo de quem treinou" : `${presentes.length} ${presentes.length === 1 ? "aluno treinou" : "alunos treinaram"}`}</div>
            </div>
            <button onClick={() => setDia((d) => (d < hoje ? somarDias(d, 1) : d))} disabled={dia >= hoje} aria-label="Próximo dia" className="w-11 h-11 rounded-full bg-surface2 flex items-center justify-center flex-shrink-0 toque disabled:opacity-40">
              <IconChevronRight size={16} />
            </button>
          </div>
          {presentes.length > 0 ? (
            <div className="flex justify-center mt-1">
              <CompartilharImagem tipo="agenda" dados={dadosCard} nomeArquivo={`agenda-${dia}`} titulo="Agenda do dia" rotulo="Gerar card do dia" />
            </div>
          ) : (
            <div className="text-[0.75rem] text-muted text-center mt-1 leading-relaxed">Quem treina pelo app (ou no atendimento) entra sozinho. Marque os demais com um toque.</div>
          )}
        </Card>
      )}

      {(alunos?.length || 0) > 0 && (
        <>
          <div className="relative">
            <IconSearch size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input className={`${inputCls} pl-10`} type="search" placeholder="Buscar aluno por nome ou e-mail" aria-label="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-[18px] px-[18px] mt-3 pb-1" role="group" aria-label="Filtrar alunos">
            {FILTROS.filter((f) => f.valor === "todos" || contagem[f.valor] > 0 || filtro === f.valor).map((f) => (
              <Chip key={f.valor} ativo={filtro === f.valor} onClick={() => escolher(f.valor)}>
                {f.rotulo} {contagem[f.valor] > 0 || f.valor === "todos" ? `(${contagem[f.valor]})` : ""}
              </Chip>
            ))}
          </div>
        </>
      )}

      <div className="mt-4">
        {loading ? (
          <ListaSkeleton />
        ) : error && !alunos ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !alunos?.length ? (
          <EmptyState
            icon={IconPeople}
            title="Nenhum aluno cadastrado"
            description="Cadastre o primeiro: basta nome e WhatsApp. O app gera o link de acesso para você mandar."
            acao={
              <button onClick={() => navigate("/treinador/alunos/novo")} className="mt-3 min-h-[44px] px-5 rounded-full bg-green text-onGreen text-[0.8125rem] font-extrabold">
                Cadastrar aluno
              </button>
            }
          />
        ) : !visiveis.length ? (
          <EmptyState icon={IconSearch} title="Ninguém por aqui" description="Nenhum aluno bate com a busca ou o filtro escolhido." />
        ) : (
          <div className="grid gap-2.5 md:grid-cols-2">
            {visiveis.map(({ a, s }) => (
              <Card
                key={a.id}
                role="button"
                tabIndex={0}
                onClick={() => setAberto(a.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setAberto(a.id)}
                className="w-full flex items-center gap-3 text-left cursor-pointer"
              >
                <Avatar initials={a.nome.slice(0, 2).toUpperCase()} src={a.fotoUrl} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[0.875rem] break-words">{a.nome}</div>
                  <div className="text-[0.75rem] mt-0.5 font-semibold" style={{ color: s.cor }}>
                    {s.texto}
                  </div>
                  <div className="text-[0.75rem] mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span data-testid="modalidade" className={`font-extrabold px-2 py-0.5 rounded-full text-[0.6875rem] ${a.tipo === "consultoria" ? "bg-[rgb(var(--c-azul-texto)/0.16)] text-[rgb(var(--c-azul-texto))]" : "bg-greenDim text-greenText"}`}>{a.tipo === "consultoria" ? "Online" : "Presencial"}</span>
                    {a.pushAtivo && <span className="text-muted">push ativo</span>}
                  </div>
                  {a.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {a.tags.map((t) => (
                        <span key={t} className="text-[0.625rem] font-bold px-1.5 py-0.5 rounded-full bg-surface2 text-muted">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  <Pendencias aluno={a} />
                </div>
                {alunoAtivo(a) && (() => {
                  const p = presenca.mapa[a.id];
                  return (
                    <button onClick={(e) => marcarPresenca(a, e)} aria-pressed={!!p} aria-label={p ? `${a.nome} presente (${ORIGEM_CURTA[p.origem] || "automático"}). ${p.manual ? "Toque para desmarcar." : ""}` : `Marcar presença de ${a.nome}`} className="flex flex-col items-center gap-0.5 min-w-[52px] flex-shrink-0 toque">
                      <span className={`w-11 h-11 rounded-full border-2 flex items-center justify-center transition-colors ${p ? "bg-green border-green" : "border-line bg-surface"}`}>
                        {p && <IconCheck size={19} color="rgb(var(--c-on-marca))" />}
                      </span>
                      <span className="text-[0.625rem] font-bold text-muted leading-none h-3">{p ? ORIGEM_CURTA[p.origem] : ""}</span>
                    </button>
                  );
                })()}
              </Card>
            ))}
          </div>
        )}
      </div>
      {aberto && alunos?.find((x) => x.id === aberto) && <ResumoAluno aluno={alunos.find((x) => x.id === aberto)} onClose={() => setAberto(null)} onMudou={reload} />}
    </div>
  );
}

// Selos curtos na linha: só o que pede ação (mensalidade, avaliação, aceite). O resto fica no resumo.
function Pendencias({ aluno }) {
  if (!alunoAtivo(aluno)) return null;
  const itens = itensDoAluno(aluno).filter((i) => (i.tom === "ruim" || i.tom === "atencao") && ["pag", "aval", "aceite"].includes(i.chave));
  if (!itens.length) return null;
  const rotulos = { pag: "Mensalidade", aval: "Avaliação", aceite: "Aceite pendente" };
  return (
    <div className="flex flex-wrap gap-1 mt-1" data-testid="pendencias">
      {itens.slice(0, 3).map((i) => (
        <span key={i.chave} className="text-[0.6875rem] font-extrabold rounded-full px-2 py-0.5" style={{ color: i.tom === "ruim" ? "rgb(var(--c-coral))" : "rgb(var(--c-atencao-texto))", background: `color-mix(in srgb, ${i.tom === "ruim" ? "rgb(var(--c-coral))" : "rgb(var(--c-atencao-texto))"} 14%, transparent)` }}>
          {i.chave === "pag" && i.tom === "ruim" ? "Atrasada" : i.chave === "aval" ? (aluno.resumo?.avaliacao?.feita ? "Refazer avaliação" : "Sem avaliação") : i.chave === "pag" ? "Vence logo" : rotulos[i.chave]}
        </span>
      ))}
    </div>
  );
}
