import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useExercicios, useSaude, useTestesDoAluno } from "../../hooks/useData";
import AvisoSaude from "../AvisoSaude";
import { Card, ListaSkeleton, PrimaryButton, inputCls, TextoDestacado } from "../ui";
import { nomeLimpo } from "../../lib/metodos";
import { youtubeId, miniatura } from "../../lib/youtube";
import { BATERIAS, GRUPOS, PUBLICOS, TESTES, TESTES_DO_PUBLICO, adaptadosDe, descricaoMedida, norm, padraoDe, protocolo, resultadoDoPonto, sugeridosPara, textoResultado } from "../../lib/testes";
import { IconAthlete, IconCheck, IconGrid, IconHeartbeat, IconPeople, IconPlay, IconPlus, IconSearch, IconTarget, IconBolt, IconSwap } from "../../icons";

// Testes do atendimento, passo 1: ESCOLHER. Uma lista compacta por público (sugeridos para o aluno, crianças e jovens, idosos,
// performance, concursos) com baterias prontas, filtro por tipo de teste e versão adaptada de um toque, e busca em toda a biblioteca. O teste só vale com um exercício da biblioteca: se não existir, o personal cria lá (a tela
// leva até o formulário e volta). "Começar testes" abre a tela só com o que foi escolhido (SessaoTestes).

const NOME_MODALIDADE = { musculacao: "musculação", funcional: "funcional", calistenia: "calistenia", corrida: "corrida", ciclismo: "ciclismo", natacao: "natação", lutas: "lutas", futebol: "futebol", ambos: "musculação e corrida" };
export const chaveSelecao = (alunoId) => `foco:testes:${alunoId}:sel`;
export const lerSelecao = (alunoId) => {
  try {
    const v = JSON.parse(sessionStorage.getItem(chaveSelecao(alunoId)) || "[]");
    return Array.isArray(v) ? v.filter((n) => typeof n === "string").slice(0, 12) : [];
  } catch {
    return [];
  }
};
const MAX_TESTES = 12;
const ICONE_PUBLICO = { sugeridos: IconAthlete, criancas: IconPeople, idosos: IconHeartbeat, performance: IconBolt, taf: IconTarget, todos: IconGrid };
const dia = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

function Miniatura({ video, ativo }) {
  const id = youtubeId(video);
  return (
    <span className="relative w-12 h-12 rounded-[10px] overflow-hidden bg-surface2 flex-shrink-0 flex items-center justify-center border border-line" aria-hidden="true">
      {id ? <img src={miniatura(id)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /> : null}
      <span className={`relative w-5 h-5 rounded-full flex items-center justify-center ${id ? "bg-black/55" : ""}`}>{id ? <IconPlay size={9} color="#fff" filled /> : <span className="text-muted text-[0.6875rem] font-extrabold">{ativo ? "" : "·"}</span>}</span>
    </span>
  );
}

function Linha({ nome, ex, marcado, ultimo, def, onToggle, faltando, adaptado }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcado}
      onClick={onToggle}
      data-testid={`teste-escolher-${nome}`}
      className={`w-full flex items-center gap-3 px-3 py-2 min-h-[64px] rounded-[14px] border-[1.5px] text-left toque ${marcado ? "border-green bg-greenDim" : "border-line bg-surface"} ${faltando ? "opacity-80" : ""}`}
    >
      <Miniatura video={ex?.videoUrl} ativo={marcado} />
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-[0.9375rem] leading-snug line-clamp-2">{nomeLimpo(nome)}</span>
        <span className="block text-[0.75rem] text-muted leading-snug truncate">
          {faltando ? "Ainda não está na sua biblioteca · toque para criar" : `${adaptado ? "Adaptado · " : ""}${descricaoMedida(def)}${ultimo ? ` · último ${textoResultado(def, ultimo.v)} (${dia(ultimo.data)})` : " · primeira vez"}`}
        </span>
      </span>
      <span className={`w-7 h-7 rounded-[9px] flex items-center justify-center flex-shrink-0 border-2 ${marcado ? "bg-green border-green text-onGreen" : "border-line text-transparent"}`}>
        {faltando ? <IconPlus size={14} color="rgb(var(--c-muted))" /> : <IconCheck size={15} />}
      </span>
    </button>
  );
}

// Bateria pronta: um toque marca todos os testes que a fonte (ou o edital) define; outro toque desmarca.
function Bateria({ b, completa, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={completa}
      data-testid={`bateria-${b.id}`}
      className={`flex-shrink-0 w-[10.5rem] min-h-[76px] rounded-[14px] border-[1.5px] px-3 py-2 text-left toque ${completa ? "border-green bg-greenDim" : "border-line bg-surface"}`}
    >
      <span className="flex items-center gap-1.5">
        <span className="font-extrabold text-[0.875rem] leading-tight flex-1 min-w-0 line-clamp-1">{b.nome}</span>
        {completa && <IconCheck size={14} />}
      </span>
      <span className="block text-[0.75rem] text-muted leading-snug mt-0.5 line-clamp-2">{b.detalhe}</span>
      <span className="block text-[0.6875rem] font-extrabold text-greenText mt-1">{completa ? "Toque para tirar" : `${b.testes.length} testes`}</span>
    </button>
  );
}

// Versão adaptada (ou volta ao teste padrão) de um toque: troca um pelo outro na escolha, sem sair da lista.
function ChipAdaptado({ rotulo, ativo, onToggle, teste }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={ativo}
      data-testid={`adaptado-${teste}`}
      className={`w-full min-h-[44px] flex items-center gap-2 px-3 rounded-[12px] border-[1.5px] text-left text-[0.8125rem] font-bold toque ${ativo ? "border-green bg-greenDim text-greenText" : "border-line bg-surface2 text-muted"}`}
    >
      <IconSwap size={14} />
      <span className="min-w-0 flex-1 truncate">{rotulo}</span>
      <span className="text-[0.75rem] font-extrabold flex-shrink-0">{ativo ? "Marcado" : "Usar"}</span>
    </button>
  );
}

export default function TestesDeCarga({ aluno }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data: exercicios, loading: carregandoEx, error: erroEx } = useExercicios();
  const { data: historico } = useTestesDoAluno(null);
  const sugestao = sugeridosPara(aluno?.modalidade);
  const [publico, setPublico] = useState("sugeridos");
  const [grupo, setGrupo] = useState(null);
  const [avisoBateria, setAvisoBateria] = useState("");
  const [busca, setBusca] = useState("");
  const [marcados, setMarcados] = useState(() => lerSelecao(aluno.id));
  const aviso = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(chaveSelecao(aluno.id), JSON.stringify(marcados));
    } catch {
      /* sem armazenamento: a escolha só vale nesta tela */
    }
  }, [marcados, aluno.id]);

  // Voltando da biblioteca com o exercício recém-criado: ele já entra marcado.
  const criado = params.get("criado");
  useEffect(() => {
    if (!criado) return;
    setMarcados((m) => (m.includes(criado) || m.length >= MAX_TESTES ? m : [...m, criado]));
    const p = new URLSearchParams(params);
    p.delete("criado");
    setParams(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [criado]);

  const biblioteca = useMemo(() => new Map((exercicios || []).map((e) => [e.nome, e])), [exercicios]);
  const ultimos = useMemo(() => {
    const m = new Map();
    for (const t of historico?.testes || []) {
      const def = protocolo(t.nome);
      const p = t.pontos[t.pontos.length - 1];
      const v = p ? resultadoDoPonto(def, p) : null;
      if (v != null) m.set(t.nome, { v, data: p.data });
    }
    return m;
  }, [historico]);

  const termo = norm(busca.trim());
  const lista = useMemo(() => {
    if (termo) {
      // Busca em toda a biblioteca (os testes prontos primeiro).
      const prontos = new Set(TESTES.map((t) => t.nome));
      return (exercicios || [])
        .filter((e) => norm(`${e.nome} ${e.grupoMuscular || ""} ${e.categoria || ""}`).includes(termo))
        .sort((a, b) => Number(prontos.has(b.nome)) - Number(prontos.has(a.nome)) || a.nome.localeCompare(b.nome, "pt-BR"))
        .slice(0, 30)
        .map((e) => e.nome);
    }
    const base = publico === "sugeridos" ? sugestao : publico === "todos" ? TESTES.map((t) => t.nome) : TESTES_DO_PUBLICO[publico] || [];
    return grupo ? base.filter((n) => protocolo(n).grupo === grupo) : base;
  }, [termo, publico, grupo, exercicios, sugestao]);
  const baterias = useMemo(() => (termo ? [] : BATERIAS.filter((b) => b.publico === publico)), [termo, publico]);

  const criarNaBiblioteca = (nome) => {
    const volta = `/treinador/atendimento/${aluno.id}?aba=treino&modo=testes`;
    navigate(`/treinador/treinos?aba=exercicios&novo=${encodeURIComponent(nome || "")}&volta=${encodeURIComponent(volta)}`);
  };
  const alternar = (nome) => {
    if (!biblioteca.has(nome) && !carregandoEx) {
      criarNaBiblioteca(nome);
      return;
    }
    setMarcados((m) => (m.includes(nome) ? m.filter((n) => n !== nome) : m.length >= MAX_TESTES ? m : [...m, nome]));
  };
  // Marca (ou tira) todos os testes da bateria que já estão na biblioteca do personal.
  const alternarBateria = (b) => {
    const existentes = b.testes.filter((n) => biblioteca.has(n));
    setAvisoBateria(existentes.length < b.testes.length ? `${b.testes.length - existentes.length} teste(s) desta bateria ainda não estão na sua biblioteca. Abra a biblioteca de exercícios e volte em instantes.` : "");
    setMarcados((m) => {
      if (existentes.length && existentes.every((n) => m.includes(n))) return m.filter((n) => !existentes.includes(n));
      return [...new Set([...m, ...existentes])].slice(0, MAX_TESTES);
    });
  };
  // Troca o teste pela versão adaptada (ou pelo padrão) na escolha; tocar de novo desmarca.
  const trocar = (de, para) => {
    if (!biblioteca.has(para) && !carregandoEx) {
      criarNaBiblioteca(para);
      return;
    }
    setMarcados((m) => (m.includes(para) ? m.filter((n) => n !== para) : [...m.filter((n) => n !== de), para].slice(0, MAX_TESTES)));
  };
  const escolherGrupo = (id) => {
    setGrupo((g) => (g === id ? null : id));
    if (publico === "sugeridos") setPublico("todos");
  };
  const comecar = () => navigate(`/atendimento/${aluno.id}/testes`, { state: { nomes: marcados } });
  const primeiro = String(aluno.nome).split(" ")[0];
  const saude = useSaude(aluno.id);
  const publicos = [["sugeridos", NOME_MODALIDADE[aluno?.modalidade] ? `Para ${NOME_MODALIDADE[aluno.modalidade]}` : "Sugeridos"], ...PUBLICOS.map((p) => [p.id, p.curto]), ["todos", "Todos"]];
  const detalhePublico = PUBLICOS.find((p) => p.id === publico)?.detalhe;

  return (
    <div data-testid="testes-de-carga">
      <div className="font-extrabold text-[1.0625rem]">Quais testes fazer com {primeiro}?</div>
      <AvisoSaude saude={saude.data} alunoId={aluno.id} nome={aluno.nome} className="mt-3" />

      <div className="relative mt-3">
        <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} !mt-0 !pl-11`} placeholder="Buscar na biblioteca de exercícios" aria-label="Buscar exercício na biblioteca" value={busca} onChange={(e) => setBusca(e.target.value)} data-testid="busca-teste" />
      </div>

      {!termo && (
        <>
          <div className="fileira mt-2.5" role="tablist" aria-label="Para quem é o teste">
            {publicos.map(([id, rotulo]) => {
              const Icone = ICONE_PUBLICO[id];
              const ativo = publico === id;
              return (
                <button key={id} type="button" role="tab" aria-selected={ativo} onClick={() => { setPublico(id); setAvisoBateria(""); }} data-testid={id === "sugeridos" ? "aba-teste-sugeridos" : `publico-teste-${id}`} className={`flex-shrink-0 min-h-[40px] px-3.5 rounded-[12px] border-[1.5px] text-[0.8125rem] font-bold whitespace-nowrap inline-flex items-center gap-1.5 ${ativo ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"}`}>
                  <Icone size={14} /> {rotulo}
                </button>
              );
            })}
          </div>
          {detalhePublico && <div className="text-[0.75rem] text-muted mt-1.5 leading-snug" data-testid="detalhe-publico">{detalhePublico}</div>}
          {baterias.length > 0 && (
            <div className="mt-2.5">
              <div className="text-[0.6875rem] font-extrabold tracking-[0.12em] uppercase text-muted mb-1.5">Baterias prontas</div>
              <div className="fileira" data-testid="baterias">
                {baterias.map((b) => (
                  <Bateria key={b.id} b={b} completa={b.testes.filter((n) => biblioteca.has(n)).length > 0 && b.testes.filter((n) => biblioteca.has(n)).every((n) => marcados.includes(n))} onToggle={() => alternarBateria(b)} />
                ))}
              </div>
              {avisoBateria && <div className="text-[0.75rem] text-muted mt-1.5 leading-snug" data-testid="aviso-bateria">{avisoBateria}</div>}
            </div>
          )}
          <div className="fileira mt-2.5" role="group" aria-label="Tipo de teste">
            {GRUPOS.map((g) => (
              <button key={g.id} type="button" aria-pressed={grupo === g.id} onClick={() => escolherGrupo(g.id)} data-testid={`aba-teste-${g.id}`} className={`flex-shrink-0 min-h-[40px] px-3.5 rounded-[12px] border-[1.5px] text-[0.8125rem] font-bold whitespace-nowrap ${grupo === g.id ? "bg-greenDim border-green text-greenText" : "border-line text-muted bg-surface"}`}>
                {g.curto}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-3 space-y-2" aria-live="polite">
        {carregandoEx && !exercicios ? (
          <ListaSkeleton linhas={4} />
        ) : erroEx && !exercicios ? (
          <Card className="text-[0.8125rem] text-muted">Não foi possível abrir a biblioteca de exercícios agora. Tente de novo em instantes.</Card>
        ) : lista.length ? (
          lista.map((n) => {
            const adaptados = adaptadosDe(n);
            const padrao = padraoDe(n);
            return (
              <div key={n} className="space-y-1">
                <Linha nome={n} ex={biblioteca.get(n)} def={protocolo(n)} marcado={marcados.includes(n)} ultimo={ultimos.get(n)} onToggle={() => alternar(n)} faltando={!carregandoEx && !biblioteca.has(n)} adaptado={!!padrao} />
                {adaptados.map((a) => <ChipAdaptado key={a} teste={a} ativo={marcados.includes(a)} rotulo={`Versão adaptada: ${nomeLimpo(a)}`} onToggle={() => trocar(n, a)} />)}
                {padrao && <ChipAdaptado teste={padrao} ativo={marcados.includes(padrao)} rotulo={`Teste padrão: ${nomeLimpo(padrao)}`} onToggle={() => trocar(n, padrao)} />}
              </div>
            );
          })
        ) : (
          <Card className="text-center !p-5">
            <div className="font-bold text-[0.9375rem]">Nenhum exercício com “{busca.trim()}”</div>
            <TextoDestacado compacto className="mt-1" texto={"Todo teste usa um exercício da biblioteca. Crie esse exercício lá e volte: ele já entra marcado."} />
          </Card>
        )}
      </div>

      <button type="button" onClick={() => criarNaBiblioteca(busca.trim())} data-testid="criar-na-biblioteca" className="mt-3 w-full min-h-[48px] rounded-[14px] border-[1.5px] border-dashed border-line text-[0.8125rem] font-extrabold text-greenText flex items-center justify-center gap-2 toque">
        <IconPlus size={15} /> {busca.trim() ? `Criar “${busca.trim().slice(0, 40)}” na biblioteca` : "Não achou? Criar exercício na biblioteca"}
      </button>

      {/* O botão acompanha a rolagem, acima do menu, para não precisar descer até o fim da lista. */}
      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mt-4 -mx-1 px-1 pb-1 pt-2 bg-gradient-to-t from-[rgb(var(--c-bg))] via-[rgb(var(--c-bg))] to-transparent">
        <PrimaryButton seta onClick={comecar} disabled={!marcados.length} data-testid="comecar-testes" className="!mt-0 !min-h-[54px]">
          {marcados.length ? `Começar testes (${marcados.length})` : "Escolha ao menos um teste"}
        </PrimaryButton>
        {marcados.length >= MAX_TESTES && <div ref={aviso} className="text-[0.75rem] text-muted text-center mt-1">Máximo de {MAX_TESTES} testes por rodada.</div>}
      </div>
    </div>
  );
}
