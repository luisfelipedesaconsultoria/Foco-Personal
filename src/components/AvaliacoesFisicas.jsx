import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAvaliacoes, useAvaliacaoAcoes } from "../hooks/useData";
import { Card, EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton, Sheet, Spinner, inputCls } from "./ui";
import { useToast } from "./Toast";
import { MODELOS, modeloPorId, camposDoModelo, previa, linhasResultado, formatarDataBR, sentidoMelhora } from "../lib/avaliacoes";
import { IconPlus, IconTrend, IconTrash, IconChevronRight } from "../icons";

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const num = (n) => String(n).replace(".", ",");

// Folha com os modelos prontos: a pessoa escolhe o tipo e vai para o formulário (ou, no pedido, avisa o aluno).
function EscolherModelo({ titulo, onEscolher, onClose, opcaoQualquer }) {
  return (
    <Sheet title={titulo} onClose={onClose}>
      <div className="space-y-2.5">
        {MODELOS.map((m) => (
          <button key={m.id} onClick={() => onEscolher(m)} className="w-full text-left">
            <Card className="!p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
                <IconTrend size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[0.9375rem]">{m.nome}</div>
                <div className="text-[0.75rem] text-muted mt-0.5 leading-snug">{m.descricao}</div>
                <div className="text-[0.75rem] text-muted mt-1">
                  {m.tempo} · {m.material}
                </div>
              </div>
              <IconChevronRight size={15} color="rgb(var(--c-muted))" />
            </Card>
          </button>
        ))}
        {opcaoQualquer && <OutlineButton onClick={() => onEscolher(null)}>{opcaoQualquer}</OutlineButton>}
      </div>
    </Sheet>
  );
}

// Formulário do modelo escolhido, com a conta (IMC, % de gordura...) aparecendo enquanto digita.
function FormAvaliacao({ modelo, aluno, quem, onClose, onSalvar }) {
  const [valores, setValores] = useState({});
  const [data, setData] = useState(hoje());
  const [obs, setObs] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const precisaSexo = modelo.id === "dobras" && !["masculino", "feminino"].includes(aluno?.genero);
  const precisaIdade = modelo.id === "dobras" && !aluno?.idade;
  const sexo = aluno?.genero === "masculino" || aluno?.genero === "feminino" ? aluno.genero : valores.sexo;
  const campos = camposDoModelo(modelo, modelo.id === "dobras" ? sexo : undefined);
  const resultado = useMemo(() => previa(modelo.id, valores, aluno || {}), [modelo.id, valores, aluno]);
  const linhas = linhasResultado(resultado).filter((l) => l.rotulo !== "Aviso");

  const mudar = (k) => (e) => setValores((v) => ({ ...v, [k]: e.target.value }));

  const enviar = async () => {
    setErro("");
    const medidas = {};
    for (const c of campos) {
      const bruto = String(valores[c.key] ?? "").trim().replace(",", ".");
      if (!bruto) {
        if (c.obrigatorio) return setErro(`Informe ${c.label.toLowerCase()}.`);
        continue;
      }
      const n = Number(bruto);
      if (!Number.isFinite(n) || n < c.min || n > c.max) return setErro(`${c.label}: use um valor entre ${c.min} e ${c.max} ${c.unit}.`);
      medidas[c.key] = n;
    }
    if (!Object.keys(medidas).length) return setErro("Preencha pelo menos uma medida.");
    if (modelo.id === "dobras") {
      if (precisaSexo) {
        if (!valores.sexo) return setErro("Escolha o sexo para calcular o percentual de gordura.");
        medidas.sexo = valores.sexo;
      }
      if (precisaIdade) {
        const idade = Number(valores.idade);
        if (!idade || idade < 10 || idade > 100) return setErro("Informe a idade.");
        medidas.idade = idade;
      }
    }
    setSalvando(true);
    try {
      await onSalvar({ tipo: modelo.id, data, medidas, observacoes: obs.trim() || undefined });
    } catch (err) {
      setErro(err.message || "Não foi possível salvar.");
      setSalvando(false);
    }
  };

  return (
    <Sheet title={modelo.nome} onClose={onClose}>
      <p className="text-[0.8125rem] text-muted leading-relaxed -mt-1">{quem === "treinador" ? `Registrando para ${aluno?.nome || "o aluno"}. ` : ""}Material: {modelo.material}.</p>
      <div className="space-y-2.5 mt-3">
        <label className="block">
          <span className="text-[0.75rem] font-bold text-muted">Data da medição</span>
          <input type="date" className={inputCls} value={data} max={hoje()} onChange={(e) => setData(e.target.value || hoje())} />
        </label>
        {precisaSexo && (
          <label className="block">
            <span className="text-[0.75rem] font-bold text-muted">Sexo (para o cálculo)</span>
            <select className={inputCls} value={valores.sexo || ""} onChange={mudar("sexo")}>
              <option value="">Escolher…</option>
              <option value="feminino">Feminino</option>
              <option value="masculino">Masculino</option>
            </select>
          </label>
        )}
        {precisaIdade && (
          <label className="block">
            <span className="text-[0.75rem] font-bold text-muted">Idade</span>
            <input className={inputCls} inputMode="numeric" placeholder="anos" value={valores.idade || ""} onChange={mudar("idade")} />
          </label>
        )}
        {campos.map((c) => (
          <label key={c.key} className="block">
            <span className="text-[0.75rem] font-bold text-muted">
              {c.label} ({c.unit}){c.obrigatorio ? " *" : ""}
            </span>
            <input className={inputCls} inputMode="decimal" placeholder={c.unit} value={valores[c.key] ?? ""} onChange={mudar(c.key)} aria-label={`${c.label} em ${c.unit}`} />
            {c.dica && <span className="block text-[0.75rem] text-muted mt-1">{c.dica}</span>}
          </label>
        ))}
        <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Observações (opcional)" aria-label="Observações" value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} />
      </div>

      {linhas.length > 0 && (
        <div className="mt-3 rounded-2xl bg-greenDim px-4 py-3" aria-live="polite">
          {linhas.map((l) => (
            <div key={l.rotulo} className="flex justify-between gap-3 text-[0.8125rem]">
              <span className="text-greenText font-bold">{l.rotulo}</span>
              <span className="font-bold">
                {l.valor}
                {l.nota ? ` · ${l.nota}` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
      {erro && <div role="alert" className="mt-3 text-[0.8125rem] text-coral font-bold">{erro}</div>}
      <PrimaryButton onClick={enviar} disabled={salvando}>
        {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Salvar avaliação"}
      </PrimaryButton>
      <OutlineButton onClick={onClose}>Cancelar</OutlineButton>
    </Sheet>
  );
}

// Mudança de cada medida em relação à avaliação anterior do mesmo tipo.
function mudancas(av, anterior) {
  if (!anterior) return [];
  const modelo = modeloPorId(av.tipo);
  return (modelo?.campos || [])
    .filter((c) => av.medidas?.[c.key] !== undefined && anterior.medidas?.[c.key] !== undefined)
    .map((c) => {
      const d = Math.round((av.medidas[c.key] - anterior.medidas[c.key]) * 10) / 10;
      const sentido = sentidoMelhora(c.key);
      const bom = sentido === "neutro" || d === 0 ? null : sentido === "menor" ? d < 0 : d > 0;
      return { chave: c.key, rotulo: c.label, unidade: c.unit, delta: d, bom };
    })
    .filter((m) => m.delta !== 0);
}

function CartaoAvaliacao({ av, anterior, modo, onComentar, onExcluir, ocupado }) {
  const modelo = modeloPorId(av.tipo);
  const [comentario, setComentario] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const campos = (modelo?.campos || []).filter((c) => av.medidas?.[c.key] !== undefined);
  const resumo = linhasResultado(av.resultado);
  const mudou = mudancas(av, anterior);
  const podeExcluir = modo === "aluno" ? av.origem === "aluno" : av.origem === "treinador";

  return (
    <Card className="!p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-bold text-[0.9375rem]">{modelo?.nome || av.tipo}</div>
          <div className="text-[0.75rem] text-muted mt-0.5">
            {formatarDataBR(av.data)} · {av.origem === "aluno" ? (modo === "aluno" ? "registrada por você" : "registrada pelo aluno") : modo === "aluno" ? "registrada pelo seu treinador" : "registrada por você"}
          </div>
        </div>
        {podeExcluir &&
          (confirmar ? (
            <div className="flex items-center gap-3 flex-shrink-0">
              <button onClick={() => onExcluir(av.id)} disabled={ocupado} className="min-h-[44px] text-[0.75rem] font-bold text-coral">
                Apagar
              </button>
              <button onClick={() => setConfirmar(false)} className="min-h-[44px] text-[0.75rem] text-muted">
                Não
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmar(true)} aria-label="Apagar avaliação" className="w-11 h-11 -mt-2 -mr-2 flex items-center justify-center text-muted flex-shrink-0">
              <IconTrash size={16} />
            </button>
          ))}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3">
        {campos.map((c) => (
          <div key={c.key} className="flex justify-between gap-2 text-[0.8125rem]">
            <dt className="text-muted truncate">{c.label}</dt>
            <dd className="font-bold flex-shrink-0">
              {num(av.medidas[c.key])} {c.unit}
            </dd>
          </div>
        ))}
      </dl>

      {resumo.length > 0 && (
        <div className="mt-3 rounded-2xl bg-greenDim px-3.5 py-2.5 space-y-1">
          {resumo.map((l) => (
            <div key={l.rotulo} className="flex justify-between gap-3 text-[0.8125rem]">
              <span className="text-greenText font-bold">{l.rotulo}</span>
              <span className="font-bold text-right">
                {l.valor}
                {l.nota ? ` · ${l.nota}` : ""}
              </span>
            </div>
          ))}
        </div>
      )}

      {mudou.length > 0 && (
        <div className="mt-3">
          <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted mb-1.5">Desde a avaliação anterior</div>
          <div className="flex flex-wrap gap-1.5">
            {mudou.map((m) => (
              <span key={m.chave} className="text-[0.75rem] font-bold px-2.5 py-1 rounded-full bg-surface2" style={{ color: m.bom === null ? "rgb(var(--c-muted))" : m.bom ? "rgb(var(--c-marca-texto))" : "rgb(var(--c-coral))" }}>
                {m.rotulo} {m.delta > 0 ? "+" : ""}
                {num(m.delta)} {m.unidade}
              </span>
            ))}
          </div>
        </div>
      )}

      {av.observacoes && <p className="text-[0.8125rem] text-muted mt-3 leading-relaxed">“{av.observacoes}”</p>}

      {av.comentarioTreinador ? (
        <div className="mt-3 rounded-2xl border border-line px-3.5 py-3">
          <div className="text-[0.75rem] font-bold text-greenText">{modo === "aluno" ? "Seu treinador comentou" : "Seu comentário"}</div>
          <p className="text-[0.8125rem] mt-1 leading-relaxed">{av.comentarioTreinador}</p>
        </div>
      ) : (
        modo === "aluno" && <div className="text-[0.75rem] text-muted mt-3">Seu treinador foi avisado e pode comentar.</div>
      )}

      {modo === "treinador" && !av.comentarioTreinador && (
        <div className="mt-3">
          <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Comentar para o aluno (ele recebe um aviso)" aria-label="Comentário para o aluno" value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={600} />
          <button disabled={!comentario.trim() || ocupado} onClick={() => onComentar(av.id, comentario.trim())} className="mt-2 min-h-[44px] px-4 rounded-full bg-green text-onGreen font-extrabold text-[0.8125rem] disabled:opacity-50">
            Enviar comentário
          </button>
        </div>
      )}
    </Card>
  );
}

// Avaliações físicas: o aluno registra as dele (modelos prontos), o treinador vê, comenta, registra e pede.
export default function AvaliacoesFisicas({ alunoId, modo = "aluno", aluno }) {
  const { data, loading, error, reload, refetch } = useAvaliacoes(alunoId);
  const acoes = useAvaliacaoAcoes(alunoId, modo);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [escolhendo, setEscolhendo] = useState(null); // "nova" | "pedir" | null
  const [modelo, setModelo] = useState(() => (modo === "aluno" ? modeloPorId(params.get("nova")) : null));
  const [ocupado, setOcupado] = useState(false);

  const lista = data || [];
  // Anterior do mesmo tipo: a lista vem da mais nova para a mais antiga.
  const anteriorDe = (av) => lista.find((x) => x.tipo === av.tipo && (x.data < av.data || (x.data === av.data && x.criadoEm < av.criadoEm)));

  const fecharForm = () => {
    setModelo(null);
    if (params.get("nova")) {
      const p = new URLSearchParams(params);
      p.delete("nova");
      setParams(p, { replace: true });
    }
  };

  const salvar = async (corpo) => {
    await acoes.registrar(corpo);
    toast("Avaliação salva.", "ok");
    fecharForm();
    refetch();
  };

  const rodar = async (fn, ok) => {
    setOcupado(true);
    try {
      await fn();
      toast(ok, "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível concluir.");
    } finally {
      setOcupado(false);
    }
  };

  const pedir = async (m) => {
    setEscolhendo(null);
    await rodar(() => acoes.pedir(m ? m.id : undefined), "Pedido enviado ao aluno.");
  };

  return (
    <div>
      <div className="flex gap-2">
        <div className="flex-1">
          <PrimaryButton onClick={() => setEscolhendo("nova")}>
            <span className="inline-flex items-center gap-2">
              <IconPlus size={16} /> {modo === "aluno" ? "Nova avaliação" : "Registrar avaliação"}
            </span>
          </PrimaryButton>
        </div>
        {modo === "treinador" && (
          <div className="flex-1">
            <OutlineButton onClick={() => setEscolhendo("pedir")}>Pedir ao aluno</OutlineButton>
          </div>
        )}
      </div>
      {modo === "aluno" && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Escolha um dos modelos prontos, preencha o que tiver e salve. Seu treinador recebe um aviso e acompanha sua evolução.</div>}

      <div className="mt-4 space-y-3">
        {loading ? (
          <ListaSkeleton />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !lista.length ? (
          <EmptyState icon={IconTrend} title="Nenhuma avaliação ainda" description={modo === "aluno" ? "Comece pela avaliação básica: peso, altura e cintura levam 2 minutos e já mostram seu IMC." : "Registre uma avaliação ou peça ao aluno que registre a dele."} />
        ) : (
          lista.map((av) => <CartaoAvaliacao key={av.id} av={av} anterior={anteriorDe(av)} modo={modo} ocupado={ocupado} onComentar={(id, c) => rodar(() => acoes.comentar(id, c), "Comentário enviado.")} onExcluir={(id) => rodar(() => acoes.excluir(id), "Avaliação apagada.")} />)
        )}
      </div>

      {escolhendo === "nova" && <EscolherModelo titulo="Qual avaliação?" onClose={() => setEscolhendo(null)} onEscolher={(m) => { setEscolhendo(null); setModelo(m); }} />}
      {escolhendo === "pedir" && <EscolherModelo titulo="Pedir qual avaliação?" opcaoQualquer="Deixar o aluno escolher" onClose={() => setEscolhendo(null)} onEscolher={pedir} />}
      {modelo && <FormAvaliacao key={modelo.id} modelo={modelo} aluno={aluno} quem={modo} onClose={fecharForm} onSalvar={salvar} />}
    </div>
  );
}
