import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { useExercicios, useTreinosTemplates, useApiPost } from "../../hooks/useData";
import { Card, Badge, Chip, EmptyState, ErrorState, ListaSkeleton, inputCls } from "../../components/ui";
import BibliotecaExercicios from "../../components/BibliotecaExercicios";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import { useToast } from "../../components/Toast";
import { diasDoModelo, resumoModelo } from "../../lib/montarTreino";
import { IconDumbbell, IconPlus, IconSearch } from "../../icons";

const NIVEL = { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado" };
const MODALIDADE = { musculacao: "Musculação", funcional: "Funcional", corrida: "Corrida", futebol: "Futebol", ambos: "Misto", jovens: "Crianças e jovens", idosos: "Idosos", performance: "Performance", taf: "Concursos (TAF)" };
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Modelos de treino da plataforma: o admin cria, edita e apaga; todos os treinadores veem.
function ModelosDaPlataforma() {
  const { data: templates, loading, error, refetch, reload } = useTreinosTemplates();
  const { data: exerciciosBanco } = useExercicios();
  const post = useApiPost();
  const toast = useToast();
  const [busca, setBusca] = useState("");
  const [nivel, setNivel] = useState("todos");
  const [modalidade, setModalidade] = useState("todas");
  const [builder, setBuilder] = useState(null);
  const [confirmar, setConfirmar] = useState(null);

  const lista = (templates || [])
    .filter((t) => t.compartilhado !== false)
    .map((t) => ({ ...t, editavel: true }))
    .filter((t) => (nivel === "todos" || t.nivel === nivel) && (modalidade === "todas" || t.modalidade === modalidade) && (!busca.trim() || norm(t.nome).includes(norm(busca.trim()))))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const excluir = async (t) => {
    try {
      await post(`/api/treinos-templates?acao=excluir&id=${t.id}`, {});
      toast("Modelo apagado.", "ok");
      setConfirmar(null);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível apagar.");
    }
  };

  return (
    <div>
      <div className="flex gap-2 mt-4">
        <div className="relative flex-1">
          <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-texto-2" />
          <input className={`${inputCls} !pl-11`} placeholder="Buscar modelo" aria-label="Buscar modelo" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <button onClick={() => setBuilder({ inicial: null })} aria-label="Novo modelo da plataforma" className="btn-3d w-12 h-12 rounded-controle bg-marca text-sobre-marca flex items-center justify-center flex-shrink-0 self-center">
          <IconPlus size={20} />
        </button>
      </div>
      <div className="fileira mt-3">
        {[["todos", "Qualquer nível"], ...Object.entries(NIVEL)].map(([v, r]) => (
          <Chip key={v} ativo={nivel === v} onClick={() => setNivel(v)}>{r}</Chip>
        ))}
      </div>
      <div className="fileira mt-2">
        {[["todas", "Todas as modalidades"], ...Object.entries(MODALIDADE)].map(([v, r]) => (
          <Chip key={v} ativo={modalidade === v} onClick={() => setModalidade(v)}>{r}</Chip>
        ))}
      </div>
      <div className="text-apoio text-texto-2 mt-3" aria-live="polite">
        {lista.length} {lista.length === 1 ? "modelo" : "modelos"}
      </div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !templates ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !lista.length ? (
        <div className="mt-4">
          <EmptyState icon={IconDumbbell} title={templates?.length ? "Nada com esses filtros" : "Nenhum modelo da plataforma"} description={templates?.length ? "Tire algum filtro ou busque outro nome." : "Crie o primeiro no botão +. Todos os treinadores poderão usar."} />
        </div>
      ) : (
        <div className="space-y-2.5 mt-2">
          {lista.map((t) => (
            <Card key={t.id} className="!p-3.5">
              <div className="flex items-start gap-3">
                <button onClick={() => setBuilder({ inicial: t })} className="min-w-0 flex-1 text-left">
                  <div className="font-bold text-corpo break-words">{t.nome}</div>
                  <div className="text-legenda text-texto-2 mt-0.5">{resumoModelo(t)} · usado {t.usos || 0}×</div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {t.modalidade && <Badge>{MODALIDADE[t.modalidade] || t.modalidade}</Badge>}
                    {t.nivel && <Badge color="rgb(var(--cor-texto-2))" bg="rgb(var(--cor-superficie-2))">{NIVEL[t.nivel] || t.nivel}</Badge>}
                    <Badge color="rgb(var(--cor-texto-2))" bg="rgb(var(--cor-superficie-2))">{diasDoModelo(t).length} {diasDoModelo(t).length === 1 ? "dia" : "dias"}</Badge>
                  </div>
                </button>
                {confirmar === t.id ? (
                  <div className="flex flex-col items-end flex-shrink-0">
                    <button onClick={() => excluir(t)} className="min-h-[44px] text-legenda font-bold text-erro">Apagar</button>
                    <button onClick={() => setConfirmar(null)} className="min-h-[44px] text-legenda text-texto-2">Não</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmar(t.id)} className="min-h-[44px] px-2 text-legenda font-bold text-erro flex-shrink-0">Excluir</button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {builder && (
        <ProgramaBuilder
          key={builder.inicial?.id || "novo"}
          modo="modelo"
          inicial={builder.inicial}
          exercicios={exerciciosBanco}
          alunos={[]}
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

export default function AdminBiblioteca() {
  const [aba, setAba] = useState("exercicios");
  const { data: exercicios, loading, error, refetch, reload } = useExercicios();

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>Biblioteca</Titulo>
      <div className="text-legenda text-texto-2 mt-0.5">Exercícios e modelos compartilhados com todos os treinadores. Os treinadores não podem apagar o que você cadastra aqui.</div>
      <div className="flex gap-2 mt-4">
        <Chip ativo={aba === "exercicios"} onClick={() => setAba("exercicios")}>Exercícios{exercicios?.length ? ` (${exercicios.length})` : ""}</Chip>
        <Chip ativo={aba === "modelos"} onClick={() => setAba("modelos")}>Modelos de treino</Chip>
      </div>
      {aba === "exercicios" ? (
        <BibliotecaExercicios modo="admin" exercicios={exercicios} loading={loading} error={error} onReload={reload} onChanged={refetch} />
      ) : (
        <ModelosDaPlataforma />
      )}
    </div>
  );
}
