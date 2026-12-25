import AbasAlunos from "../../components/AbasAlunos";
import { itensDoAluno } from "../../components/ResumoAluno";
import { situacao, alunoAtivo } from "../../lib/situacaoAluno";
import React, { useMemo, useState } from "react";
import { Titulo, NoCampo } from "../../components/Campo";
import { textoDaRotina } from "../../components/FichaSaude";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { useAlunos, usePresenca } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import CompartilharImagem from "../../components/CompartilharImagem";
import { MudarTipoEmLote } from "../../components/TipoDoAluno";
import { tipoDe, ROTULOS, acaoDoTipo } from "../../lib/tipoAluno";
import { hojeLocal, somarDias, deIso } from "../../lib/agendaUi";
import { Abas, Card, Avatar, PrimaryButton, EmptyState, ErrorState, ListaSkeleton, Chip, inputCls } from "../../components/ui";
import { IconPlus, IconPeople, IconSearch, IconCheck, IconChevronLeft, IconChevronRight } from "../../icons";

const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export { situacao };

// Cinco filtros (um por tipo de aluno, mais "precisa de atenção") e uma busca (D3). Inativos ficam recolhidos no fim da lista; "Todos" mostra só quem está em atividade.
// Os filtros antigos da URL (em risco, sem treino, convite, aguardando) abrem "Precisa de atenção".
const PRECISA = ["aguardando", "risco", "sem-treino", "convite", "saldo-baixo"];
const ativoDoTipo = (tipo) => (s, a) => tipoDe(a) === tipo && s.chave !== "aguardando" && s.chave !== "inativo";
const FILTROS = [
  { valor: "todos", rotulo: "Todos", vale: (s) => s.chave !== "inativo" },
  { valor: "presencial", rotulo: "Presencial", vale: ativoDoTipo("presencial") },
  { valor: "consultoria", rotulo: "Consultoria", vale: ativoDoTipo("consultoria") },
  { valor: "avulso", rotulo: "Avulso", vale: ativoDoTipo("avulso") },
  { valor: "atencao", rotulo: "Precisa de atenção", vale: (s) => PRECISA.includes(s.chave) },
  { valor: "inativo", rotulo: "Inativos", vale: (s) => s.chave === "inativo" },
];
const filtroDaUrl = (v) => (PRECISA.includes(v) ? "atencao" : v === "online" ? "consultoria" : FILTROS.some((f) => f.valor === v) ? v : "todos");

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
  const [loteAberto, setLoteAberto] = useState(false);
  const filtro = filtroDaUrl(params.get("filtro"));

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

  // Selo da linha: o estado do aluno numa palavra, como na projeção.
  const selo = (s) => ({ "em-dia": ["ok", "Em dia"], avulso: ["", s.texto], "saldo-baixo": ["atn", s.texto], risco: ["risco", `${s.texto.replace("Sem treinar há ", "")} sem treinar`], "sem-treino": ["info", "Sem treino"], nunca: ["", "Não treinou"], convite: ["atn", "Convite enviado"], aguardando: ["atn", "Aguardando"], inativo: ["", "Inativo"] }[s.chave] || ["", s.texto]);
  const abasFiltro = FILTROS.filter((x) => x.valor !== "inativo");

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Alunos</Titulo>
      <NoCampo>
        <div className="order-2 flex justify-end -mt-[3.1rem] mb-2 relative z-10">
          <button onClick={() => navigate("/treinador/alunos/novo")} className="w-[42px] h-[42px] rounded-controle flex items-center justify-center toque" style={{ background: "rgb(var(--cor-on-marca) / 0.13)" }}>
            <IconPlus size={22} /><span className="sr-only">Cadastrar aluno</span>
          </button>
        </div>
        {(alunos?.length || 0) > 0 && (
          <label className="f-busca order-3 mt-1 mb-2">
            <IconSearch size={20} />
            <input type="search" placeholder="Buscar por nome" aria-label="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
        )}
      </NoCampo>
      <AbasAlunos />

      {(alunos?.length || 0) > 0 && (
        <Abas abas={abasFiltro.map((x) => [x.valor, x.rotulo, contagem[x.valor]])} valor={filtro} onChange={escolher} rotulo="Filtrar alunos" />
      )}

      {(alunos?.length || 0) > 0 && (
        <div className="mt-3 f-linha !py-2 !border-0" aria-label="Presença do dia">
          <button onClick={() => setDia((d) => somarDias(d, -1))} aria-label="Dia anterior" className="w-10 h-10 rounded-controle bg-superficie flex items-center justify-center flex-shrink-0 toque"><IconChevronLeft size={16} /></button>
          <div className="g text-center">
            <b className="capitalize">Presença · {rotuloDoDia(dia, hoje)}</b>
            <span className="s">{presentes.length === 0 ? "Toque no quadrado de quem treinou" : `${presentes.length} ${presentes.length === 1 ? "aluno treinou" : "alunos treinaram"}`}</span>
          </div>
          <button onClick={() => setDia((d) => (d < hoje ? somarDias(d, 1) : d))} disabled={dia >= hoje} aria-label="Próximo dia" className="w-10 h-10 rounded-controle bg-superficie flex items-center justify-center flex-shrink-0 toque disabled:opacity-40"><IconChevronRight size={16} /></button>
        </div>
      )}
      {presentes.length > 0 && (
        <div className="flex justify-center"><CompartilharImagem tipo="agenda" dados={dadosCard} nomeArquivo={`agenda-${dia}`} titulo="Agenda do dia" rotulo="Gerar card do dia" /></div>
      )}

      <div className="mt-1">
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
              <button onClick={() => navigate("/treinador/alunos/novo")} className="mt-3 min-h-[44px] px-5 rounded-cartao bg-marca text-sobre-marca text-apoio font-extrabold">
                Cadastrar aluno
              </button>
            }
          />
        ) : !visiveis.length ? (
          <EmptyState icon={IconSearch} title="Ninguém por aqui" description="Nenhum aluno bate com a busca ou o filtro escolhido." />
        ) : (
          <div className="md:grid md:grid-cols-2 md:gap-x-8">
            {visiveis.map(({ a, s }) => {
              const [tom, rotulo] = selo(s);
              const tipo = tipoDe(a);
              const online = tipo === "consultoria";
              const rotina = a.rotina?.length ? textoDaRotina(a.rotina) : "";
              const p = presenca.mapa[a.id];
              return (
                <div
                  key={a.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/treinador/alunos/${a.id}`)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate(`/treinador/alunos/${a.id}`)}
                  className="f-linha cursor-pointer toque"
                >
                  <span className="f-av">
                    {a.fotoUrl ? <img src={a.fotoUrl} alt="" /> : a.nome.slice(0, 2).toUpperCase()}
                    <i className={`md ${online ? "on" : ""}`} aria-hidden="true" />
                  </span>
                  <div className="g">
                    <b>{a.nome}</b>
                    <span className="s truncate"><span data-testid="modalidade">{ROTULOS[tipo]}</span>{rotina && acaoDoTipo("rotina", tipo) ? ` · ${rotina}` : ""}</span>
                    <Pendencias aluno={a} />
                  </div>
                  <span className={`f-selo ${tom}`} data-testid="situacao" title={s.texto}>{rotulo}</span>
                  {alunoAtivo(a) && (acaoDoTipo("presenca", tipo) || a.aulaHoje || p) && (
                    <button onClick={(e) => marcarPresenca(a, e)} aria-pressed={!!p} aria-label={p ? `${a.nome} presente (${ORIGEM_CURTA[p.origem] || "automático"}). ${p.manual ? "Toque para desmarcar." : ""}` : `Marcar presença de ${a.nome}`} className="flex flex-col items-center gap-0.5 min-w-[44px] flex-shrink-0 toque">
                      <span className={`w-10 h-10 rounded-controle border-2 flex items-center justify-center transition-colors ${p ? "bg-marca border-marca" : "border-linha bg-superficie"}`}>
                        {p && <IconCheck size={18} color="rgb(var(--cor-on-marca))" />}
                      </span>
                      <span className="text-selo font-bold text-texto-2 leading-none h-3">{p ? ORIGEM_CURTA[p.origem] : ""}</span>
                    </button>
                  )}
                </div>
              );
            })}
            <div className="flex gap-[18px] text-selo font-bold text-texto-2 mt-3">
              <span className="flex items-center gap-[7px]"><i className="w-[11px] h-[11px] rounded-segmento" style={{ background: "rgb(var(--cor-marca))" }} />presencial</span>
              <span className="flex items-center gap-[7px]"><i className="w-[11px] h-[11px] rounded-segmento" style={{ border: "2px solid rgb(var(--cor-marca-texto))" }} />consultoria e avulso</span>
            </div>
          </div>
        )}
      </div>
      {(alunos?.length || 0) > 1 && (
        <button onClick={() => setLoteAberto(true)} data-testid="mudar-tipo-lote" className="mt-4 w-full min-h-[48px] rounded-cartao bg-superficie text-apoio font-extrabold toque">
          Mudar o tipo de vários alunos
        </button>
      )}
      {loteAberto && <MudarTipoEmLote alunos={alunos} onClose={() => setLoteAberto(false)} onMudou={reload} />}
      {(alunos?.length || 0) > 0 && contagem.inativo > 0 && (
        <button onClick={() => escolher(filtro === "inativo" ? "todos" : "inativo")} aria-pressed={filtro === "inativo"} data-testid="ver-inativos" className="mt-4 w-full min-h-[48px] rounded-cartao bg-superficie text-apoio font-extrabold toque">
          {filtro === "inativo" ? "Voltar para os alunos ativos" : `Ver inativos (${contagem.inativo})`}
        </button>
      )}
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
        <span key={i.chave} className="text-selo font-extrabold rounded-selo px-2 py-0.5" style={{ color: i.tom === "ruim" ? "rgb(var(--cor-erro))" : "rgb(var(--cor-atencao-texto))", background: `color-mix(in srgb, ${i.tom === "ruim" ? "rgb(var(--cor-erro))" : "rgb(var(--cor-atencao-texto))"} 14%, transparent)` }}>
          {i.chave === "pag" && i.tom === "ruim" ? "Atrasada" : i.chave === "aval" ? (aluno.resumo?.avaliacao?.feita ? "Refazer avaliação" : "Sem avaliação") : i.chave === "pag" ? "Vence logo" : rotulos[i.chave]}
        </span>
      ))}
    </div>
  );
}
