import AbasAlunos from "../../components/AbasAlunos";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import { useTreinosTemplates, useExercicios, useDuplicarTemplate, useApiPost, useAlunos, useAjustesResumo } from "../../hooks/useData";
import { ErrorState, Sheet, PrimaryButton, OutlineButton, inputCls, Chip, ListaSkeleton, EmptyState, BotaoPequeno, ListaLinhas, LinhaLink } from "../../components/ui";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import BibliotecaExercicios from "../../components/BibliotecaExercicios";
import FiltrosSheet, { contarFiltros } from "../../components/FiltrosSheet";
import FiltroModelos from "../../components/FiltroModelos";
import LinhaModelo from "../../components/LinhaModelo";
import MaisItens from "../../components/MaisItens";
import { useToast } from "../../components/Toast";
import { diasDoModelo, resumoModelo } from "../../lib/montarTreino";
import { metodoVisivel, nomeLimpo, unidadeDoExercicio } from "../../lib/metodos";
import { OBJETIVOS, rotuloModalidade, rotuloNivel, rotuloObjetivo, ordemNivel } from "../../lib/modalidades";
import { IconDumbbell, IconPlus, IconSearch, IconTrend } from "../../icons";

// Modalidade e nível ficam sempre à vista; os outros filtros ficam no botão "Filtros".
const PADRAO_MODELOS = { objetivo: "todos", duracao: "todas", origem: "todos", ordem: "az" };
const PASSO_LISTA = 12;
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Lista que mostra poucos itens de cada vez; volta ao começo quando o filtro muda (`reinicia`).
function ListaModelos({ itens, reinicia, renderItem }) {
  const [limite, setLimite] = useState(PASSO_LISTA);
  useEffect(() => setLimite(PASSO_LISTA), [reinicia]);
  return (
    <>
      <div className="space-y-1.5">{itens.slice(0, limite).map(renderItem)}</div>
      <MaisItens restantes={itens.length - limite} passo={PASSO_LISTA} onMais={() => setLimite((n) => n + PASSO_LISTA)} />
    </>
  );
}

export default function Treinos() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [aba, setAba] = useState(params.get("aba") === "exercicios" ? "exercicios" : "modelos");
  // Vindo dos testes do atendimento: abre o formulário do exercício que faltava e, ao salvar, volta para lá (só caminhos internos).
  const criarNome = aba === "exercicios" && params.has("novo") ? (params.get("novo") || "").slice(0, 120) : undefined;
  const volta = params.get("volta") || "";
  const voltaSegura = /^\/(treinador|atendimento)\//.test(volta) && !volta.includes("//") && !volta.includes("..") ? volta : null;
  const { data: templates, loading: loadingT, error: errorT, refetch, reload: reloadT } = useTreinosTemplates();
  const { data: exercicios, loading: loadingE, error: errorE, refetch: refetchE, reload: reloadE } = useExercicios();
  const { data: alunos } = useAlunos();
  const { data: ajustes } = useAjustesResumo();
  const duplicar = useDuplicarTemplate();
  const post = useApiPost();
  const toast = useToast();

  const [builder, setBuilder] = useState(null); // null | { modo, inicial, templateId }
  const [aberto, setAberto] = useState(null); // modelo em visualização
  const [diaVer, setDiaVer] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [confirmarExcluir, setConfirmarExcluir] = useState(false);

  const [buscaModelo, setBuscaModelo] = useState("");
  const [modalidade, setModalidade] = useState("todos");
  const [nivel, setNivel] = useState("todos");
  const [filtrosModelo, setFiltrosModelo] = useState(PADRAO_MODELOS);
  const [filtrosModeloAberto, setFiltrosModeloAberto] = useState(false);

  const termoModelo = norm(buscaModelo.trim());
  // Passa em todos os filtros, menos o que for citado em `sem` (para contar quantos modelos cada botão traria).
  const passa = (t, sem) => {
    if (sem !== "modalidade" && modalidade !== "todos" && t.modalidade !== modalidade) return false;
    if (sem !== "nivel" && nivel !== "todos" && t.nivel !== nivel) return false;
    if (filtrosModelo.objetivo !== "todos" && t.objetivo !== filtrosModelo.objetivo) return false;
    const nDias = diasDoModelo(t).length;
    if (filtrosModelo.duracao === "1" && nDias !== 1) return false;
    if (filtrosModelo.duracao === "2-3" && (nDias < 2 || nDias > 3)) return false;
    if (filtrosModelo.duracao === "4+" && nDias < 4) return false;
    if (filtrosModelo.origem === "meus" && t.compartilhado) return false;
    if (filtrosModelo.origem === "prontos" && !t.compartilhado) return false;
    if (termoModelo && !norm(`${t.nome} ${t.descricao || ""}`).includes(termoModelo)) return false;
    return true;
  };
  const todos = templates || [];
  const contar = (sem, campo) => {
    const r = {};
    for (const t of todos) if (passa(t, sem) && t[campo]) r[t[campo]] = (r[t[campo]] || 0) + 1;
    return r;
  };
  const porModalidade = useMemo(() => contar("modalidade", "modalidade"), [templates, nivel, filtrosModelo, termoModelo]); // eslint-disable-line react-hooks/exhaustive-deps
  const porNivel = useMemo(() => contar("nivel", "nivel"), [templates, modalidade, filtrosModelo, termoModelo]); // eslint-disable-line react-hooks/exhaustive-deps

  const objetivosPresentes = OBJETIVOS.filter(([k]) => todos.some((t) => t.objetivo === k));
  const doFiltro = todos
    .filter((t) => passa(t))
    .sort((a, b) => (filtrosModelo.ordem === "usos" ? (b.usos || 0) - (a.usos || 0) : (ordemNivel(a.nivel) + 1 || 9) - (ordemNivel(b.nivel) + 1 || 9)) || a.nome.localeCompare(b.nome, "pt-BR"));
  const nFiltrosModelo = contarFiltros(filtrosModelo, PADRAO_MODELOS);
  const gruposFiltroModelo = [
    ...(objetivosPresentes.length > 0 ? [{ chave: "objetivo", titulo: "Objetivo do programa", opcoes: [["todos", "Todos"], ...objetivosPresentes] }] : []),
    { chave: "duracao", titulo: "Dias por semana", opcoes: [["todas", "Todos"], ["1", "1 dia"], ["2-3", "2 a 3 dias"], ["4+", "4 ou mais"]] },
    { chave: "origem", titulo: "Origem", opcoes: [["todos", "Todos"], ["meus", "Meus modelos"], ["prontos", "Prontos da plataforma"]] },
    { chave: "ordem", titulo: "Ordenar por", opcoes: [["az", "Nível e nome"], ["usos", "Mais usados"]] },
  ];
  const filtrando = !!termoModelo || nFiltrosModelo > 0 || modalidade !== "todos" || nivel !== "todos";
  const reinicia = `${modalidade}|${nivel}|${termoModelo}|${JSON.stringify(filtrosModelo)}`;
  const meus = doFiltro.filter((t) => !t.compartilhado);
  const prontos = doFiltro.filter((t) => t.compartilhado);

  const fechar = () => {
    setAberto(null);
    setConfirmarExcluir(false);
  };
  const abrir = (t) => {
    setDiaVer(0);
    setAberto(t);
  };
  const limparFiltros = () => {
    setFiltrosModelo(PADRAO_MODELOS);
    setBuscaModelo("");
    setModalidade("todos");
    setNivel("todos");
  };

  const salvarCopia = async () => {
    setOcupado(true);
    try {
      await duplicar(aberto.id);
      toast("Modelo salvo na sua biblioteca. Agora você pode editar.", "ok");
      fechar();
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível salvar o modelo.");
    } finally {
      setOcupado(false);
    }
  };

  const excluir = async () => {
    setOcupado(true);
    try {
      await post(`/api/treinos-templates?acao=excluir&id=${aberto.id}`, {});
      toast("Modelo excluído.", "ok");
      fechar();
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível excluir.");
    } finally {
      setOcupado(false);
    }
  };

  const linha = (t) => <LinhaModelo key={t.id} modelo={t} resumo={resumoModelo(t)} onClick={() => abrir(t)} />;
  const dias = aberto ? diasDoModelo(aberto) : [];
  const diaAtual = dias[Math.min(diaVer, dias.length - 1)];
  const contexto = aberto ? [rotuloModalidade(aberto.modalidade), rotuloNivel(aberto.nivel), rotuloObjetivo(aberto.objetivo)].filter(Boolean).join(" · ") : "";

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <AbasAlunos />
      <Titulo>Biblioteca de treinos</Titulo>
      <div className="flex flex-wrap items-center gap-2">
        <Chip ativo={aba === "modelos"} onClick={() => setAba("modelos")}>
          Programas e treinos
        </Chip>
        <Chip ativo={aba === "exercicios"} onClick={() => setAba("exercicios")}>
          Biblioteca de exercícios{exercicios?.length ? ` (${exercicios.length})` : ""}
        </Chip>
        {aba === "modelos" && (
          <button onClick={() => setBuilder({ modo: "modelo", inicial: null })} aria-label="Criar modelo de treino" className="btn-3d ml-auto w-11 h-11 rounded-controle bg-marca text-sobre-marca flex items-center justify-center flex-shrink-0">
            <IconPlus size={20} />
          </button>
        )}
      </div>

      {aba === "modelos" ? (
        loadingT ? (
          <ListaSkeleton />
        ) : errorT && !templates ? (
          <ErrorState message={errorT} onRetry={reloadT} />
        ) : (
          <>
            <FiltroModelos modalidade={modalidade} nivel={nivel} porModalidade={porModalidade} porNivel={porNivel} onModalidade={setModalidade} onNivel={setNivel} />
            <div className="flex items-center gap-2 mt-3">
              <div className="relative flex-1 min-w-0">
                <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-texto-2" />
                <input className={`${inputCls} !pl-11`} placeholder="Buscar programa ou treino" aria-label="Buscar programa ou treino" value={buscaModelo} onChange={(e) => setBuscaModelo(e.target.value)} />
              </div>
              <button onClick={() => setFiltrosModeloAberto(true)} className="min-h-[48px] px-4 rounded-controle border-2 border-linha text-apoio font-bold flex-shrink-0">
                Filtros{nFiltrosModelo ? ` (${nFiltrosModelo})` : ""}
              </button>
            </div>
            <div className="flex items-center justify-between mt-1 min-h-[36px]">
              <div className="text-apoio text-texto-2" aria-live="polite">
                {doFiltro.length} {doFiltro.length === 1 ? "modelo" : "modelos"}
              </div>
              {filtrando && (
                <BotaoPequeno onClick={limparFiltros}>
                  Limpar filtros
                </BotaoPequeno>
              )}
            </div>

            {(meus.length > 0 || !filtrando) && (
              <section>
                <div className="f-secao mb-2"><h2>Meus treinos e programas{meus.length ? ` (${meus.length})` : ""}</h2></div>
                {meus.length ? (
                  <ListaModelos itens={meus} reinicia={reinicia} renderItem={linha} />
                ) : (
                  <button onClick={() => setBuilder({ modo: "modelo", inicial: null })} className="w-full min-h-[60px] rounded-cartao border-2 border-dashed border-linha flex items-center justify-center gap-2 text-texto-2 font-bold text-apoio">
                    <IconPlus size={18} /> Criar do zero
                  </button>
                )}
              </section>
            )}
            {prontos.length > 0 && (
              <section className="mt-5">
                <div className="f-secao mb-2"><h2>Prontos da plataforma ({prontos.length})</h2></div>
                <ListaModelos itens={prontos} reinicia={reinicia} renderItem={linha} />
              </section>
            )}
            <ListaLinhas className="mt-5">
              <LinhaLink icon={IconTrend} titulo="Ajustes de carga dos treinos" sub={ajustes?.pendentes ? `${ajustes.pendentes} ${ajustes.pendentes === 1 ? "sugestão espera" : "sugestões esperam"} a sua aprovação` : "O que os alunos mostraram nos treinos e o app sugere mudar"} onClick={() => navigate("/treinador/ajustes")} data-testid="treinos-ajustes" />
            </ListaLinhas>
            {!doFiltro.length && (
              <div className="mt-4">
                <EmptyState icon={IconDumbbell} title={templates?.length ? "Nada com esse filtro" : "Nenhum modelo ainda"} description={templates?.length ? "Tente outro nível, outra modalidade ou limpe a busca." : "Crie seu primeiro modelo de treino."} />
              </div>
            )}
          </>
        )
      ) : (
        <BibliotecaExercicios modo="treinador" exercicios={exercicios} loading={loadingE} error={errorE} onReload={reloadE} onChanged={refetchE} criarNome={criarNome} aoCriar={(nome) => {
          if (voltaSegura) navigate(`${voltaSegura}${voltaSegura.includes("?") ? "&" : "?"}criado=${encodeURIComponent(nome)}`, { replace: true });
          else if (params.get("novo")) setParams({ aba: "exercicios" }, { replace: true });
        }} />
      )}

      {/* Visualização do modelo: o que é, os treinos (um por vez) e o que fazer com ele */}
      {aberto && (
        <Sheet title={aberto.nome} onClose={fechar}>
          <div className="text-apoio font-bold text-marca-texto">{contexto}</div>
          <div className="text-apoio text-texto-2 mt-0.5">{resumoModelo(aberto)}</div>
          {aberto.descricao && <p className="text-corpo text-texto-2 leading-relaxed mt-2">{aberto.descricao}</p>}

          {dias.length > 1 && (
            <div className="fileira mt-3 !pb-1" role="group" aria-label="Treino do programa">
              {dias.map((d, i) => (
                <Chip key={i} ativo={i === Math.min(diaVer, dias.length - 1)} onClick={() => setDiaVer(i)}>
                  {String(d.nome || `Treino ${i + 1}`).split(" · ")[0]}
                </Chip>
              ))}
            </div>
          )}
          {diaAtual && (
            <div className="mt-3">
              {dias.length > 1 && <div className="font-display font-bold text-corpo mb-2">{diaAtual.nome}</div>}
              <ol className="space-y-1.5">
                {(diaAtual.exercicios || []).map((e, i) => {
                  const u = unidadeDoExercicio(e.nome);
                  return (
                    <li key={i} className="flex items-center gap-3 rounded-cartao bg-superficie-2 px-3.5 py-2.5">
                      <span className="w-6 h-6 rounded-controle bg-marca-fraca text-marca-texto text-legenda font-extrabold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                      <span className="flex-1 min-w-0 font-bold text-apoio">
                        {nomeLimpo(e.nome)}
                        {metodoVisivel(e.metodo) && <span className="block text-legenda font-semibold text-marca-texto">{metodoVisivel(e.metodo).nome}</span>}
                      </span>
                      <span className="text-apoio text-texto-2 flex-shrink-0">
                        {e.series?.length || 0} × {e.series?.[0]?.reps ?? "—"}{u.chave !== "reps" ? ` ${u.curto}` : ""}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <PrimaryButton onClick={() => { setBuilder({ modo: "atribuir", inicial: aberto, templateId: aberto.id }); fechar(); }}>Personalizar e atribuir a um aluno</PrimaryButton>

          {aberto.compartilhado ? (
            <OutlineButton onClick={salvarCopia} disabled={ocupado}>
              Salvar na minha biblioteca para editar
            </OutlineButton>
          ) : (
            <div className="flex gap-2">
              <OutlineButton onClick={() => { setBuilder({ modo: "modelo", inicial: aberto }); fechar(); }}>Editar</OutlineButton>
              <OutlineButton onClick={salvarCopia} disabled={ocupado}>Duplicar</OutlineButton>
            </div>
          )}
          {aberto.editavel &&
            (confirmarExcluir ? (
              <div className="mt-4 flex items-center justify-center gap-5">
                <BotaoPequeno onClick={excluir} disabled={ocupado}  variante="destrutivo">
                  Confirmar exclusão
                </BotaoPequeno>
                <button onClick={() => setConfirmarExcluir(false)} className="min-h-[44px] text-apoio text-texto-2">
                  Não
                </button>
              </div>
            ) : (
              <BotaoPequeno onClick={() => setConfirmarExcluir(true)} className="mt-3 w-full" variante="destrutivo">
                Excluir modelo
              </BotaoPequeno>
            ))}
        </Sheet>
      )}

      {filtrosModeloAberto && <FiltrosSheet grupos={gruposFiltroModelo} valores={filtrosModelo} padrao={PADRAO_MODELOS} onChange={setFiltrosModelo} onClose={() => setFiltrosModeloAberto(false)} />}

      {builder && (
        <ProgramaBuilder
          key={`${builder.modo}-${builder.inicial?.id || "novo"}`}
          modo={builder.modo}
          inicial={builder.inicial}
          templateId={builder.templateId}
          exercicios={exercicios}
          alunos={alunos}
          onClose={() => setBuilder(null)}
          onSaved={() => {
            setBuilder(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}
