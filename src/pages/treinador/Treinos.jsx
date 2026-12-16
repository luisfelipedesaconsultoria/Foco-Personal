import AbasAlunos from "../../components/AbasAlunos";
import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import { useTreinosTemplates, useExercicios, useDuplicarTemplate, useApiPost, useAlunos } from "../../hooks/useData";
import { Card, Badge, ErrorState, Sheet, PrimaryButton, OutlineButton, inputCls, Chip, Poster, Fileira, ListaSkeleton, EmptyState } from "../../components/ui";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import BibliotecaExercicios from "../../components/BibliotecaExercicios";
import FiltrosSheet, { contarFiltros } from "../../components/FiltrosSheet";
import { useToast } from "../../components/Toast";
import { diasDoModelo, resumoModelo } from "../../lib/montarTreino";
import { metodoVisivel, nomeLimpo, unidadeDoExercicio } from "../../lib/metodos";
import { IconDumbbell, IconHeartbeat, IconFlame, IconPlus, IconSearch } from "../../icons";

const PADRAO_MODELOS = { modalidade: "todos", objetivo: "todos", nivel: "todos", duracao: "todas", origem: "todos", ordem: "az" };
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Cor e ícone de cada modalidade nos cartões da biblioteca.
const VISUAL = {
  musculacao: { cor: "rgb(var(--c-marca))", icone: IconDumbbell, rotulo: "Musculação" },
  funcional: { cor: "#FF8A3D", icone: IconFlame, rotulo: "Funcional" },
  corrida: { cor: "#1FC8BE", icone: IconHeartbeat, rotulo: "Corrida" },
  futebol: { cor: "#4CD964", icone: IconFlame, rotulo: "Futebol" },
  ambos: { cor: "#A27BFF", icone: IconDumbbell, rotulo: "Misto" },
};
const visual = (m) => VISUAL[m] || VISUAL.musculacao;
const NIVEL = { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado" };
const ORDEM_NIVEL = { iniciante: 0, intermediario: 1, avancado: 2 };
// Objetivos dos programas prontos, na ordem em que aparecem na tela.
const OBJETIVO = { hipertrofia: "Hipertrofia", forca: "Força", emagrecimento: "Emagrecimento", condicionamento: "Condicionamento", saude: "Saúde e bem-estar", futebol: "Futebol", corrida: "Corrida de rua" };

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
  const duplicar = useDuplicarTemplate();
  const post = useApiPost();
  const toast = useToast();

  const [builder, setBuilder] = useState(null); // null | { modo, inicial, templateId }
  const [aberto, setAberto] = useState(null); // modelo em visualização
  const [ocupado, setOcupado] = useState(false);
  const [confirmarExcluir, setConfirmarExcluir] = useState(false);

  const [buscaModelo, setBuscaModelo] = useState("");

  const [filtrosModelo, setFiltrosModelo] = useState(PADRAO_MODELOS);
  const [filtrosModeloAberto, setFiltrosModeloAberto] = useState(false);

  const objetivosPresentes = Object.keys(OBJETIVO).filter((k) => (templates || []).some((t) => t.objetivo === k));
  const modalidadesPresentes = useMemo(() => Array.from(new Set((templates || []).map((t) => t.modalidade).filter(Boolean))), [templates]);
  const termoModelo = norm(buscaModelo.trim());
  const doFiltro = (templates || [])
    .filter((t) => {
      if (filtrosModelo.modalidade !== "todos" && t.modalidade !== filtrosModelo.modalidade) return false;
      if (filtrosModelo.objetivo !== "todos" && t.objetivo !== filtrosModelo.objetivo) return false;
      if (filtrosModelo.nivel !== "todos" && t.nivel !== filtrosModelo.nivel) return false;
      const nDias = diasDoModelo(t).length;
      if (filtrosModelo.duracao === "1" && nDias !== 1) return false;
      if (filtrosModelo.duracao === "2-3" && (nDias < 2 || nDias > 3)) return false;
      if (filtrosModelo.duracao === "4+" && nDias < 4) return false;
      if (filtrosModelo.origem === "meus" && t.compartilhado) return false;
      if (filtrosModelo.origem === "prontos" && !t.compartilhado) return false;
      if (termoModelo && !norm(`${t.nome} ${t.descricao || ""}`).includes(termoModelo)) return false;
      return true;
    })
    .sort((a, b) => (filtrosModelo.ordem === "usos" ? (b.usos || 0) - (a.usos || 0) || a.nome.localeCompare(b.nome, "pt-BR") : a.nome.localeCompare(b.nome, "pt-BR")));
  const nFiltrosModelo = contarFiltros(filtrosModelo, PADRAO_MODELOS);
  const gruposFiltroModelo = [
    ...(modalidadesPresentes.length > 1 ? [{ chave: "modalidade", titulo: "Modalidade", opcoes: [["todos", "Todas"], ...modalidadesPresentes.map((m) => [m, visual(m).rotulo])] }] : []),
    ...(objetivosPresentes.length > 0 ? [{ chave: "objetivo", titulo: "Objetivo do programa", opcoes: [["todos", "Todos"], ...objetivosPresentes.map((k) => [k, OBJETIVO[k]])] }] : []),
    { chave: "nivel", titulo: "Nível", opcoes: [["todos", "Todos"], ["iniciante", "Iniciante"], ["intermediario", "Intermediário"], ["avancado", "Avançado"]] },
    { chave: "duracao", titulo: "Dias por semana", opcoes: [["todas", "Todos"], ["1", "1 dia"], ["2-3", "2 a 3 dias"], ["4+", "4 ou mais"]] },
    { chave: "origem", titulo: "Origem", opcoes: [["todos", "Todos"], ["meus", "Meus modelos"], ["prontos", "Prontos da plataforma"]] },
    { chave: "ordem", titulo: "Ordenar por", opcoes: [["az", "A a Z"], ["usos", "Mais usados"]] },
  ];
  const filtrando = !!termoModelo || nFiltrosModelo > 0;
  const meus = doFiltro.filter((t) => !t.compartilhado);
  const programasProntos = doFiltro.filter((t) => t.compartilhado && diasDoModelo(t).length > 1).sort((a, b) => (ORDEM_NIVEL[a.nivel] ?? 3) - (ORDEM_NIVEL[b.nivel] ?? 3) || a.nome.localeCompare(b.nome, "pt-BR"));
  const avulsosProntos = doFiltro.filter((t) => t.compartilhado && diasDoModelo(t).length <= 1);

  const fechar = () => {
    setAberto(null);
    setConfirmarExcluir(false);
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

  const poster = (t) => {
    const v = visual(t.modalidade);
    return <Poster key={t.id} titulo={t.nome} subtitulo={resumoModelo(t)} icon={v.icone} accent={v.cor} selo={NIVEL[t.nivel] || v.rotulo} onClick={() => setAberto(t)} />;
  };

  const dias = aberto ? diasDoModelo(aberto) : [];

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <AbasAlunos />
      <Titulo>Treinos</Titulo>
      <div className="flex items-center gap-2">
        <Chip ativo={aba === "modelos"} onClick={() => setAba("modelos")}>
          Programas e treinos
        </Chip>
        <Chip ativo={aba === "exercicios"} onClick={() => setAba("exercicios")}>
          Exercícios{exercicios?.length ? ` (${exercicios.length})` : ""}
        </Chip>
        {aba === "modelos" && (
          <button onClick={() => setBuilder({ modo: "modelo", inicial: null })} aria-label="Criar modelo de treino" className="btn-3d ml-auto w-11 h-11 rounded-[12px] bg-green text-onGreen flex items-center justify-center flex-shrink-0">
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
            <div className="flex items-center gap-2 mt-3">
              <div className="relative flex-1 min-w-0">
                <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input className={`${inputCls} !pl-11`} placeholder="Buscar programa ou treino" aria-label="Buscar programa ou treino" value={buscaModelo} onChange={(e) => setBuscaModelo(e.target.value)} />
              </div>
              <button onClick={() => setFiltrosModeloAberto(true)} className="min-h-[48px] px-4 rounded-[12px] border-2 border-line text-[0.8125rem] font-bold flex-shrink-0">
                Filtros{nFiltrosModelo ? ` (${nFiltrosModelo})` : ""}
              </button>
            </div>
            <div className="flex items-center justify-between mt-1.5 min-h-[32px]">
              <div className="text-[0.8125rem] text-muted" aria-live="polite">
                {doFiltro.length} {doFiltro.length === 1 ? "modelo" : "modelos"}
              </div>
              {(nFiltrosModelo > 0 || buscaModelo) && (
                <button onClick={() => { setFiltrosModelo(PADRAO_MODELOS); setBuscaModelo(""); }} className="min-h-[32px] px-2 text-[0.8125rem] font-bold text-muted underline">
                  Limpar
                </button>
              )}
            </div>

            <Fileira titulo="Meus treinos e programas" recolhivel defaultAberto>
              {meus.length ? (
                meus.map(poster)
              ) : (
                <button onClick={() => setBuilder({ modo: "modelo", inicial: null })} className="w-[148px] h-[195px] rounded-[14px] border-2 border-dashed border-line flex flex-col items-center justify-center gap-2 text-muted flex-shrink-0">
                  <IconPlus size={26} />
                  <span className="text-[0.8125rem] font-bold px-3 text-center">Criar do zero</span>
                </button>
              )}
            </Fileira>
            {Object.keys(OBJETIVO).map((k) => {
              const grupo = programasProntos.filter((t) => t.objetivo === k);
              return grupo.length ? (
                <Fileira key={k} titulo={`${OBJETIVO[k]} (${grupo.length})`} recolhivel forcarAberto={filtrando}>
                  {grupo.map(poster)}
                </Fileira>
              ) : null;
            })}
            {programasProntos.filter((t) => !OBJETIVO[t.objetivo]).length > 0 && <Fileira titulo="Programas prontos (vários dias)" recolhivel forcarAberto={filtrando}>{programasProntos.filter((t) => !OBJETIVO[t.objetivo]).map(poster)}</Fileira>}
            {avulsosProntos.length > 0 && <Fileira titulo="Treinos prontos" recolhivel forcarAberto={filtrando}>{avulsosProntos.map(poster)}</Fileira>}
            {!doFiltro.length && (
              <div className="mt-4">
                <EmptyState icon={IconDumbbell} title={templates?.length ? "Nada com esse filtro" : "Nenhum modelo ainda"} description={templates?.length ? "Tente outra busca ou outra modalidade." : "Crie seu primeiro modelo de treino."} />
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

      {/* Visualização do modelo */}
      {aberto && (
        <Sheet title={aberto.nome} onClose={fechar}>
          <div className="flex flex-wrap gap-2">
            <Badge>{visual(aberto.modalidade).rotulo}</Badge>
            {aberto.objetivo && OBJETIVO[aberto.objetivo] && <Badge>{OBJETIVO[aberto.objetivo]}</Badge>}
            {aberto.nivel && (
              <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">
                {NIVEL[aberto.nivel] || aberto.nivel}
              </Badge>
            )}
            <Badge color="rgb(var(--c-muted))" bg="rgb(var(--c-surface2))">
              {resumoModelo(aberto)}
            </Badge>
          </div>
          {aberto.descricao && <p className="text-[0.875rem] text-muted leading-relaxed mt-3">{aberto.descricao}</p>}

          <div className="mt-4 space-y-4">
            {dias.map((d, di) => (
              <div key={di}>
                {dias.length > 1 && <div className="font-display font-bold text-[0.9375rem] mb-2">{d.nome}</div>}
                <ol className="space-y-1.5">
                  {(d.exercicios || []).map((e, i) => (
                    <li key={i} className="flex items-center gap-3 rounded-[14px] bg-surface2 px-3.5 py-2.5">
                      <span className="w-6 h-6 rounded-[12px] bg-greenDim text-greenText text-[0.75rem] font-extrabold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                      <span className="flex-1 min-w-0 font-bold text-[0.8125rem]">
                        {nomeLimpo(e.nome)}
                        {metodoVisivel(e.metodo) && <span className="block text-[0.75rem] font-semibold text-greenText">{metodoVisivel(e.metodo).nome}</span>}
                      </span>
                      <span className="text-[0.8125rem] text-muted flex-shrink-0">
                        {e.series?.length || 0} × {e.series?.[0]?.reps ?? "—"}{unidadeDoExercicio(e.nome).chave !== "reps" ? ` ${unidadeDoExercicio(e.nome).curto}` : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>

          <PrimaryButton onClick={() => { setBuilder({ modo: "atribuir", inicial: aberto, templateId: aberto.id }); fechar(); }}>Personalizar e atribuir a um aluno</PrimaryButton>
          <div className="text-[0.75rem] text-muted text-center mt-2 leading-relaxed">Você poderá trocar exercícios, séries, vídeos e observações antes de enviar.</div>

          {aberto.compartilhado ? (
            <OutlineButton onClick={salvarCopia} disabled={ocupado}>
              Salvar na minha biblioteca para editar
            </OutlineButton>
          ) : (
            <div className="flex gap-2">
              <OutlineButton
                onClick={() => {
                  setBuilder({ modo: "modelo", inicial: aberto });
                  fechar();
                }}
              >
                Editar
              </OutlineButton>
              <OutlineButton onClick={salvarCopia} disabled={ocupado}>
                Duplicar
              </OutlineButton>
            </div>
          )}
          {aberto.editavel &&
            (confirmarExcluir ? (
              <div className="mt-4 flex items-center justify-center gap-5">
                <button onClick={excluir} disabled={ocupado} className="min-h-[44px] text-[0.8125rem] font-bold text-coral">
                  Confirmar exclusão
                </button>
                <button onClick={() => setConfirmarExcluir(false)} className="min-h-[44px] text-[0.8125rem] text-muted">
                  Não
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmarExcluir(true)} className="mt-3 w-full min-h-[44px] text-[0.8125rem] font-bold text-coral">
                Excluir modelo
              </button>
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
