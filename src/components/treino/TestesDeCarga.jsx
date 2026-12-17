import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useExercicios, useSaude, useTestesDoAluno } from "../../hooks/useData";
import AvisoSaude from "../AvisoSaude";
import { Card, ListaSkeleton, PrimaryButton, inputCls } from "../ui";
import { nomeLimpo } from "../../lib/metodos";
import { youtubeId, miniatura } from "../../lib/youtube";
import { GRUPOS, TESTES, descricaoMedida, norm, protocolo, resultadoDoPonto, sugeridosPara, textoResultado } from "../../lib/testes";
import { IconCheck, IconPlay, IconPlus, IconSearch } from "../../icons";

// Testes do atendimento, passo 1: ESCOLHER. Uma lista compacta por modalidade (sugeridos para o aluno, depois cada tipo de teste),
// com busca em toda a biblioteca. O teste só vale com um exercício da biblioteca: se não existir, o personal cria lá (a tela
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

function Linha({ nome, ex, marcado, ultimo, def, onToggle, faltando }) {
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
        <span className="block font-bold text-[0.9375rem] leading-snug truncate">{nomeLimpo(nome)}</span>
        <span className="block text-[0.75rem] text-muted leading-snug truncate">
          {faltando ? "Ainda não está na sua biblioteca · toque para criar" : `${descricaoMedida(def)}${ultimo ? ` · último ${textoResultado(def, ultimo.v)} (${dia(ultimo.data)})` : " · primeira vez"}`}
        </span>
      </span>
      <span className={`w-7 h-7 rounded-[9px] flex items-center justify-center flex-shrink-0 border-2 ${marcado ? "bg-green border-green text-onGreen" : "border-line text-transparent"}`}>
        {faltando ? <IconPlus size={14} color="rgb(var(--c-muted))" /> : <IconCheck size={15} />}
      </span>
    </button>
  );
}

export default function TestesDeCarga({ aluno }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data: exercicios, loading: carregandoEx, error: erroEx } = useExercicios();
  const { data: historico } = useTestesDoAluno(null);
  const sugestao = sugeridosPara(aluno?.modalidade);
  const [aba, setAba] = useState("sugeridos");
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
    if (aba === "sugeridos") return sugestao;
    return TESTES.filter((t) => t.grupo === aba).map((t) => t.nome);
  }, [termo, aba, exercicios, sugestao]);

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
  const comecar = () => navigate(`/atendimento/${aluno.id}/testes`, { state: { nomes: marcados } });
  const primeiro = String(aluno.nome).split(" ")[0];
  const saude = useSaude(aluno.id);
  const abas = [["sugeridos", NOME_MODALIDADE[aluno?.modalidade] ? `Para ${NOME_MODALIDADE[aluno.modalidade]}` : "Sugeridos"], ...GRUPOS.map((g) => [g.id, g.curto])];

  return (
    <div data-testid="testes-de-carga">
      <div className="font-extrabold text-[1.0625rem]">Quais testes fazer com {primeiro}?</div>
      <AvisoSaude saude={saude.data} alunoId={aluno.id} nome={aluno.nome} className="mt-3" />

      <div className="relative mt-3">
        <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} !mt-0 !pl-11`} placeholder="Buscar na biblioteca de exercícios" aria-label="Buscar exercício na biblioteca" value={busca} onChange={(e) => setBusca(e.target.value)} data-testid="busca-teste" />
      </div>

      {!termo && (
        <div className="fileira mt-2.5" role="tablist" aria-label="Tipos de teste">
          {abas.map(([id, rotulo]) => (
            <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)} data-testid={`aba-teste-${id}`} className={`flex-shrink-0 min-h-[40px] px-3.5 rounded-[12px] border-[1.5px] text-[0.8125rem] font-bold whitespace-nowrap ${aba === id ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"}`}>
              {rotulo}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 space-y-2" aria-live="polite">
        {carregandoEx && !exercicios ? (
          <ListaSkeleton linhas={4} />
        ) : erroEx && !exercicios ? (
          <Card className="text-[0.8125rem] text-muted">Não foi possível abrir a biblioteca de exercícios agora. Tente de novo em instantes.</Card>
        ) : lista.length ? (
          lista.map((n) => <Linha key={n} nome={n} ex={biblioteca.get(n)} def={protocolo(n)} marcado={marcados.includes(n)} ultimo={ultimos.get(n)} onToggle={() => alternar(n)} faltando={!carregandoEx && !biblioteca.has(n)} />)
        ) : (
          <Card className="text-center !p-5">
            <div className="font-bold text-[0.9375rem]">Nenhum exercício com “{busca.trim()}”</div>
            <div className="text-[0.8125rem] text-muted mt-1">Todo teste usa um exercício da biblioteca. Crie esse exercício lá e volte: ele já entra marcado.</div>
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
