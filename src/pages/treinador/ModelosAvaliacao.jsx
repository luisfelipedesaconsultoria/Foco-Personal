import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useModelosAvaliacao, useApiPost } from "../../hooks/useData";
import AbasAlunos from "../../components/AbasAlunos";
import { Card, Chip, EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton, Sheet, Spinner, inputCls, Campo } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { MODELOS, CATALOGO, INICIOS, itemDoCatalogo, tipoDoCampo } from "../../lib/avaliacoes";
import { IconPlus, IconTrend } from "../../icons";

const NOME_TIPO = { texto: "Texto", escala: "Nota de 1 a 5", sim_nao: "Sim ou não" };

// Construtor: o personal escolhe só o que quer receber (uma avaliação pode ser só foto, por exemplo).
function Construtor({ inicial, onClose, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const [nome, setNome] = useState(inicial?.nome || "");
  const [campos, setCampos] = useState(() => (inicial?.campos || []).map((c) => ({ ...c, tipo: tipoDoCampo(c) })));
  const [pergunta, setPergunta] = useState("");
  const [tipoPergunta, setTipoPergunta] = useState("texto");
  const [salvando, setSalvando] = useState(false);

  const tem = (key) => campos.some((c) => c.key === key);
  const alternar = (item) => setCampos((lista) => (lista.some((c) => c.key === item.key) ? lista.filter((c) => c.key !== item.key) : [...lista, item]));
  const comecar = (chaves) => {
    setCampos(chaves.map((k) => itemDoCatalogo(k)).filter(Boolean));
    if (!nome.trim()) setNome(INICIOS.find((i) => i.chaves === chaves)?.nome || "");
  };
  const adicionarPergunta = () => {
    const label = pergunta.trim();
    if (!label) return;
    const key = `pergunta_${Date.now().toString(36)}`;
    setCampos((l) => [...l, { key, label: label.slice(0, 60), tipo: tipoPergunta }]);
    setPergunta("");
  };

  const salvar = async () => {
    if (!nome.trim()) return toast("Dê um nome ao modelo.");
    if (!campos.length) return toast("Escolha pelo menos um item.");
    setSalvando(true);
    try {
      const corpo = { nome: nome.trim(), campos };
      if (inicial?.id) await post(`/api/modelos-avaliacao?acao=atualizar&id=${inicial.id}`, corpo);
      else await post("/api/modelos-avaliacao", corpo);
      toast("Modelo salvo.", "ok");
      onSalvo();
    } catch (err) {
      toast(err.message || "Não foi possível salvar o modelo.");
      setSalvando(false);
    }
  };

  const perguntas = campos.filter((c) => c.key.startsWith("pergunta_"));
  return (
    <Sheet title={inicial?.id ? "Editar modelo" : "Novo modelo de avaliação"} onClose={onClose}>
      <Campo rotulo="Nome do modelo">
        <input className={inputCls} placeholder="Ex.: Check-in do mês" aria-label="Nome do modelo" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} />
      </Campo>
      {!inicial?.id && (
        <div className="mt-3">
          <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted mb-1.5">Começar de um modelo</div>
          <div className="fileira">
            {INICIOS.map((i) => (
              <Chip key={i.nome} ativo={false} onClick={() => comecar(i.chaves)}>{i.nome}</Chip>
            ))}
          </div>
        </div>
      )}
      {CATALOGO.map((g) => (
        <div key={g.grupo} className="mt-4">
          <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted mb-1.5">{g.grupo}</div>
          <div className="flex flex-wrap gap-2">
            {g.itens.map((i) => (
              <Chip key={i.key} ativo={tem(i.key)} onClick={() => alternar(i)}>
                {i.label}
              </Chip>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-4">
        <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted mb-1.5">Suas perguntas</div>
        {perguntas.map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-2 min-h-[44px] text-[0.875rem]">
            <span className="break-words">{p.label} <span className="text-muted">· {NOME_TIPO[p.tipo]}</span></span>
            <button onClick={() => setCampos((l) => l.filter((c) => c.key !== p.key))} className="min-h-[44px] px-2 text-[0.75rem] font-bold text-coral">Tirar</button>
          </div>
        ))}
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Campo rotulo="Nova pergunta">
            <input className={inputCls} placeholder="Ex.: Como está sua alimentação?" aria-label="Nova pergunta" value={pergunta} onChange={(e) => setPergunta(e.target.value)} maxLength={60} />
          </Campo>
          <Campo rotulo="Resposta">
            <select className={inputCls} aria-label="Tipo da resposta" value={tipoPergunta} onChange={(e) => setTipoPergunta(e.target.value)}>
              {Object.entries(NOME_TIPO).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
            </select>
          </Campo>
        </div>
        <button onClick={adicionarPergunta} disabled={!pergunta.trim()} className="mt-1 min-h-[44px] text-[0.8125rem] font-bold text-greenText disabled:opacity-40">Adicionar pergunta</button>
      </div>
      <div className="text-[0.8125rem] text-muted mt-3" aria-live="polite">{campos.length} {campos.length === 1 ? "item escolhido" : "itens escolhidos"}</div>
      <PrimaryButton onClick={salvar} disabled={salvando}>{salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar modelo"}</PrimaryButton>
      <OutlineButton onClick={onClose}>Cancelar</OutlineButton>
    </Sheet>
  );
}

// Modelos de avaliação: os prontos do app e os do personal. Cada aluno recebe o modelo e o intervalo combinados.
export default function ModelosAvaliacao() {
  const { data, loading, error, refetch, reload } = useModelosAvaliacao();
  const post = useApiPost();
  const toast = useToast();
  const [construtor, setConstrutor] = useState(null); // null | { inicial }
  const [confirmar, setConfirmar] = useState(null);
  const [params, setParams] = useSearchParams();

  // Atalhos das outras telas: ?novo=fotos abre o construtor já com as três fotos; ?novo=livre, em branco.
  useEffect(() => {
    const novo = params.get("novo");
    if (!novo) return;
    setConstrutor({ inicial: novo === "fotos" ? { nome: "Fotos de acompanhamento", campos: ["foto_frente", "foto_lado", "foto_costas"].map(itemDoCatalogo) } : null });
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const excluir = async (m) => {
    try {
      await post(`/api/modelos-avaliacao?acao=excluir&id=${m.id}`, {});
      toast("Modelo apagado.", "ok");
      setConfirmar(null);
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível apagar.");
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <AbasAlunos />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-[1.625rem] font-bold leading-tight">Avaliações</h1>
          <div className="text-[0.8125rem] text-muted mt-0.5">Monte o que você quer receber de cada aluno</div>
        </div>
        <button onClick={() => setConstrutor({ inicial: null })} aria-label="Novo modelo de avaliação" className="btn-3d w-12 h-12 rounded-full bg-green text-onGreen flex items-center justify-center flex-shrink-0">
          <IconPlus size={20} />
        </button>
      </div>

      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-6 mb-2">Meus modelos</div>
      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState icon={IconTrend} title="Crie seu primeiro modelo" description="Só fotos, só peso e cintura, ou um check-in de bem-estar: você escolhe os itens e define para cada aluno, na ficha dele." acao={<button onClick={() => setConstrutor({ inicial: null })} className="mt-3 min-h-[44px] px-5 rounded-full bg-green text-onGreen text-[0.8125rem] font-extrabold">Criar modelo</button>} />
      ) : (
        <div className="space-y-2.5">
          {data.map((m) => (
            <Card key={m.id} className="!p-3.5">
              <div className="flex items-start gap-3">
                <button onClick={() => setConstrutor({ inicial: m })} className="flex-1 min-w-0 text-left">
                  <div className="font-bold text-[0.9375rem] break-words">{m.nome}</div>
                  <div className="text-[0.75rem] text-muted mt-0.5 break-words">{m.campos.map((c) => c.label).join(" · ")}</div>
                </button>
                {confirmar === m.id ? (
                  <div className="flex flex-col items-end flex-shrink-0">
                    <button onClick={() => excluir(m)} className="min-h-[44px] text-[0.75rem] font-bold text-coral">Apagar</button>
                    <button onClick={() => setConfirmar(null)} className="min-h-[44px] text-[0.75rem] text-muted">Não</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmar(m.id)} className="min-h-[44px] px-2 text-[0.75rem] font-bold text-coral flex-shrink-0">Excluir</button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-7 mb-2">Modelos prontos</div>
      <div className="space-y-2.5">
        {MODELOS.map((m) => (
          <Card key={m.id} className="!p-3.5">
            <div className="font-bold text-[0.9375rem]">{m.nome}</div>
            <div className="text-[0.75rem] text-muted mt-0.5 leading-snug">{m.descricao}</div>
            <button onClick={() => setConstrutor({ inicial: { nome: `${m.nome} (meu)`, campos: m.campos } })} className="mt-1 min-h-[44px] text-[0.8125rem] font-bold text-greenText">Usar como base e personalizar</button>
          </Card>
        ))}
      </div>

      {construtor && <Construtor key={construtor.inicial?.id || construtor.inicial?.nome || "novo"} inicial={construtor.inicial} onClose={() => setConstrutor(null)} onSalvo={() => { setConstrutor(null); refetch(); }} />}
    </div>
  );
}
