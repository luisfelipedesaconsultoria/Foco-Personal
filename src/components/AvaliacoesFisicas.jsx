import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAvaliacoes, useAvaliacaoAcoes, useModelosAvaliacao, useApiPost } from "../hooks/useData";
import { Card, EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton, Sheet, Spinner, inputCls } from "./ui";
import CampoFoto from "./CampoFoto";
import ComparadorFotos from "./ComparadorFotos";
import { useToast } from "./Toast";
import { MODELOS, itemDoCatalogo, acharModelo, camposDoModelo, camposDaAvaliacao, tipoDoCampo, previa, linhasResultado, formatarDataBR, sentidoMelhora } from "../lib/avaliacoes";
import { IconPlus, IconTrend, IconTrash, IconChevronRight, IconReport, IconCamera } from "../icons";

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const num = (n) => String(n).replace(".", ",");

// Resumo de um modelo (pronto ou do personal) para a lista de escolha.
function resumoDoModelo(m) {
  if (m.descricao) return m.descricao;
  const t = (m.campos || []).reduce((a, c) => ({ ...a, [tipoDoCampo(c)]: (a[tipoDoCampo(c)] || 0) + 1 }), {});
  const partes = [];
  if (t.foto) partes.push(`${t.foto} ${t.foto === 1 ? "foto" : "fotos"}`);
  const resto = (m.campos || []).length - (t.foto || 0);
  if (resto) partes.push(`${resto} ${resto === 1 ? "item" : "itens"}`);
  return partes.join(" e ") || "Modelo do seu personal";
}

// Folha com os modelos: os prontos do app e os que o personal montou. A pessoa escolhe e vai para o formulário
// (ou, no pedido do treinador, avisa o aluno).
function EscolherModelo({ titulo, personalizados, onEscolher, onClose, opcaoQualquer }) {
  const cartao = (m, extra) => (
    <button key={m.id} onClick={() => onEscolher(m)} className="w-full text-left">
      <Card className="!p-3.5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0">
          <IconTrend size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-bold text-[0.9375rem]">{m.nome}</div>
          <div className="text-[0.75rem] text-muted mt-0.5 leading-snug">{resumoDoModelo(m)}</div>
          {extra && <div className="text-[0.75rem] text-muted mt-1">{extra}</div>}
        </div>
        <IconChevronRight size={15} color="rgb(var(--c-muted))" />
      </Card>
    </button>
  );
  return (
    <Sheet title={titulo} onClose={onClose}>
      <div className="space-y-2.5">
        {personalizados.length > 0 && (
          <>
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted">Do seu personal</div>
            {personalizados.map((m) => cartao(m))}
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted pt-1">Modelos prontos</div>
          </>
        )}
        {MODELOS.map((m) => cartao(m, `${m.tempo} · ${m.material}`))}
        {opcaoQualquer && <OutlineButton onClick={() => onEscolher(null)}>{opcaoQualquer}</OutlineButton>}
      </div>
    </Sheet>
  );
}

// Formulário do modelo escolhido: números, notas de 1 a 5, sim ou não, texto e fotos. A conta (IMC,
// % de gordura...) aparece enquanto digita.
function FormAvaliacao({ modelo, aluno, quem, onClose, onSalvar }) {
  const [valores, setValores] = useState({});
  const [fotos, setFotos] = useState({});
  const [data, setData] = useState(hoje());
  const [obs, setObs] = useState("");
  const [consentimento, setConsentimento] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const dobras = modelo.id === "dobras";
  const precisaSexo = dobras && !["masculino", "feminino"].includes(aluno?.genero);
  const precisaIdade = dobras && !aluno?.idade;
  const sexo = aluno?.genero === "masculino" || aluno?.genero === "feminino" ? aluno.genero : valores.sexo;
  const campos = camposDoModelo(modelo, dobras ? sexo : undefined);
  const temFoto = campos.some((c) => tipoDoCampo(c) === "foto");
  const precisaConsentir = temFoto && !aluno?.consentimentoFotos;
  const resultado = useMemo(() => previa(modelo.id, valores, aluno || {}), [modelo.id, valores, aluno]);
  const linhas = linhasResultado(resultado).filter((l) => l.rotulo !== "Aviso");

  const mudar = (k) => (e) => setValores((v) => ({ ...v, [k]: e.target.value }));
  const definir = (k, v) => setValores((x) => ({ ...x, [k]: v }));

  const enviar = async () => {
    setErro("");
    const medidas = {};
    for (const c of campos) {
      const t = tipoDoCampo(c);
      if (t === "foto") continue;
      const bruto = valores[c.key];
      if (t === "sim_nao") {
        if (bruto !== undefined) medidas[c.key] = bruto;
        continue;
      }
      const texto = String(bruto ?? "").trim();
      if (!texto) {
        if (c.obrigatorio) return setErro(`Informe ${c.label.toLowerCase()}.`);
        continue;
      }
      if (t === "numero") {
        const n = Number(texto.replace(",", "."));
        if (!Number.isFinite(n) || n < c.min || n > c.max) return setErro(`${c.label}: use um valor entre ${c.min} e ${c.max} ${c.unit || ""}.`);
        medidas[c.key] = n;
      } else {
        medidas[c.key] = texto;
      }
    }
    const listaFotos = campos.filter((c) => tipoDoCampo(c) === "foto" && fotos[c.key]).map((c) => ({ campo: c.key, path: fotos[c.key].path, previa: fotos[c.key].previa }));
    if (!Object.keys(medidas).length && !listaFotos.length) return setErro("Preencha pelo menos um item ou envie uma foto.");
    if (listaFotos.length && precisaConsentir && !consentimento) return setErro("Marque a autorização para usar as fotos.");
    if (dobras) {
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
      await onSalvar({ tipo: modelo.id, data, medidas, fotos: listaFotos, consentimentoFotos: listaFotos.length && precisaConsentir ? true : undefined, observacoes: obs.trim() || undefined });
    } catch (err) {
      setErro(err.message || "Não foi possível salvar.");
      setSalvando(false);
    }
  };

  return (
    <Sheet title={modelo.nome} onClose={onClose}>
      <p className="text-[0.8125rem] text-muted leading-relaxed -mt-1">
        {quem === "treinador" ? `Registrando para ${aluno?.nome || "o aluno"}. ` : ""}
        {modelo.material ? `Material: ${modelo.material}.` : ""}
      </p>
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
        {campos.map((c) => {
          const t = tipoDoCampo(c);
          if (t === "foto") return <CampoFoto key={c.key} rotulo={c.label} valor={fotos[c.key]} onChange={(f) => setFotos((x) => ({ ...x, [c.key]: f }))} />;
          if (t === "escala")
            return (
              <div key={c.key}>
                <div className="text-[0.75rem] font-bold text-muted mb-1">{c.label} (1 a 5)</div>
                <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={c.label}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={valores[c.key] === n} onClick={() => definir(c.key, n)} className={`min-h-[44px] rounded-xl border-2 font-extrabold ${valores[c.key] === n ? "bg-greenDim border-green text-greenText" : "border-line text-muted"}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            );
          if (t === "sim_nao")
            return (
              <div key={c.key}>
                <div className="text-[0.75rem] font-bold text-muted mb-1">{c.label}</div>
                <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={c.label}>
                  {[[true, "Sim"], [false, "Não"]].map(([v, r]) => (
                    <button key={r} type="button" role="radio" aria-checked={valores[c.key] === v} onClick={() => definir(c.key, v)} className={`min-h-[44px] rounded-xl border-2 font-extrabold ${valores[c.key] === v ? "bg-greenDim border-green text-greenText" : "border-line text-muted"}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            );
          if (t === "texto")
            return (
              <label key={c.key} className="block">
                <span className="text-[0.75rem] font-bold text-muted">{c.label}</span>
                <textarea className={`${inputCls} resize-none`} rows={2} maxLength={300} value={valores[c.key] ?? ""} onChange={mudar(c.key)} aria-label={c.label} />
              </label>
            );
          return (
            <label key={c.key} className="block">
              <span className="text-[0.75rem] font-bold text-muted">
                {c.label} ({c.unit}){c.obrigatorio ? " *" : ""}
              </span>
              <input className={inputCls} inputMode="decimal" placeholder={c.unit} value={valores[c.key] ?? ""} onChange={mudar(c.key)} aria-label={`${c.label} em ${c.unit}`} />
              {c.dica && <span className="block text-[0.75rem] text-muted mt-1">{c.dica}</span>}
            </label>
          );
        })}
        <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Observações (opcional)" aria-label="Observações" value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} />
      </div>

      {precisaConsentir && (
        <label className="flex items-start gap-3 mt-3 text-[0.8125rem] leading-relaxed">
          <input type="checkbox" className="mt-1 w-5 h-5 flex-shrink-0" checked={consentimento} onChange={(e) => setConsentimento(e.target.checked)} />
          <span>
            {quem === "treinador" ? "Confirmo que o aluno autorizou" : "Autorizo"} o uso das fotos do corpo para o acompanhamento da evolução. Só o personal vê as fotos, que ficam privadas e são apagadas junto com a conta.
          </span>
        </label>
      )}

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

// Mudança de cada medida numérica em relação à avaliação anterior do mesmo modelo.
function mudancas(av, anterior) {
  if (!anterior) return [];
  return camposDaAvaliacao(av)
    .filter((c) => tipoDoCampo(c) === "numero" && typeof av.medidas?.[c.key] === "number" && typeof anterior.medidas?.[c.key] === "number")
    .map((c) => {
      const d = Math.round((av.medidas[c.key] - anterior.medidas[c.key]) * 10) / 10;
      const sentido = sentidoMelhora(c.key);
      const bom = sentido === "neutro" || d === 0 ? null : sentido === "menor" ? d < 0 : d > 0;
      return { chave: c.key, rotulo: c.label, unidade: c.unit, delta: d, bom };
    })
    .filter((m) => m.delta !== 0);
}

function valorDoCampo(c, v) {
  const t = tipoDoCampo(c);
  if (t === "escala") return `${v} de 5`;
  if (t === "sim_nao") return v ? "Sim" : "Não";
  if (t === "texto") return v;
  return `${num(v)} ${c.unit || ""}`.trim();
}

function CartaoAvaliacao({ av, anterior, modo, alunoId, onComentar, onExcluir, ocupado }) {
  const navigate = useNavigate();
  const [comentario, setComentario] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const campos = camposDaAvaliacao(av).filter((c) => tipoDoCampo(c) !== "foto" && av.medidas?.[c.key] !== undefined);
  const resumo = linhasResultado(av.resultado);
  const mudou = mudancas(av, anterior);
  const podeExcluir = modo === "aluno" ? av.origem === "aluno" : av.origem === "treinador";
  const fotos = (av.fotos || []).filter((f) => f.url);

  return (
    <Card className="!p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-bold text-[0.9375rem]">{av.nomeModelo || "Avaliação"}</div>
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

      {fotos.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5 mt-3">
          {fotos.map((f) => (
            <figure key={f.campo} className="m-0">
              <img src={f.url} alt={f.rotulo} loading="lazy" className="w-full aspect-[3/4] object-cover rounded-xl border border-line" />
              <figcaption className="text-[0.6875rem] text-muted text-center mt-0.5 truncate">{f.rotulo}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {campos.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-3">
          {campos.map((c) => (
            <div key={c.key} className={`flex justify-between gap-2 text-[0.8125rem] ${tipoDoCampo(c) === "texto" ? "col-span-2" : ""}`}>
              <dt className="text-muted truncate">{c.label}</dt>
              <dd className="font-bold flex-shrink-0 text-right">{valorDoCampo(c, av.medidas[c.key])}</dd>
            </div>
          ))}
        </dl>
      )}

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

      <button onClick={() => navigate(modo === "treinador" ? `/treinador/alunos/${alunoId}/laudo/${av.id}` : `/aluno/laudo/${av.id}`)} className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] text-[0.8125rem] font-bold text-muted">
        <IconReport size={14} /> Laudo em PDF
      </button>
    </Card>
  );
}

// Avaliações físicas: o aluno registra as dele (modelos prontos ou do personal), o treinador vê, comenta,
// registra e pede. Fotos têm comparador de antes e depois.
export default function AvaliacoesFisicas({ alunoId, modo = "aluno", aluno, abrirAoEntrar = false }) {
  const { data, loading, error, reload, refetch } = useAvaliacoes(alunoId);
  const { data: personalizados, refetch: refetchModelos } = useModelosAvaliacao();
  const post = useApiPost();
  const acoes = useAvaliacaoAcoes(alunoId, modo);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [escolhendo, setEscolhendo] = useState(null); // "nova" | "pedir" | null
  const [modeloId, setModeloId] = useState(() => (modo === "aluno" ? params.get("nova") : null));
  const [comparando, setComparando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const customs = personalizados || [];
  const modelo = modeloId ? acharModelo(modeloId, customs) : null;
  const padrao = aluno?.avaliacaoModeloId ? acharModelo(aluno.avaliacaoModeloId, customs) : null;

  // "Avaliar" nas ações rápidas: abre direto o modelo combinado com o aluno (ou pergunta qual).
  useEffect(() => {
    if (!abrirAoEntrar) return;
    if (aluno?.avaliacaoModeloId && (acharModelo(aluno.avaliacaoModeloId, customs) || !personalizados)) setModeloId(aluno.avaliacaoModeloId);
    else setEscolhendo("nova");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abrirAoEntrar, !!personalizados]);

  const lista = data || [];
  const comFotos = lista.filter((a) => a.fotos?.some((f) => f.url)).length;
  const ultimaComFotos = lista.find((a) => a.fotos?.some((f) => f.url));
  // Modelo só de fotos (frente, lado e costas): o personal cria na primeira vez e depois só reaproveita.
  const modeloFotos = customs.find((m) => (m.campos || []).length > 0 && m.campos.every((c) => tipoDoCampo(c) === "foto"));
  const anteriorDe = (av) => lista.find((x) => x.tipo === av.tipo && (x.data < av.data || (x.data === av.data && x.criadoEm < av.criadoEm)));

  const fecharForm = () => {
    setModeloId(null);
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

  // "Registrar fotos agora" e "Pedir fotos ao aluno": usam o modelo só de fotos, criado sozinho se ainda não existir.
  const iniciarFotos = async (acao) => {
    setOcupado(true);
    try {
      let id = modeloFotos?.id;
      if (!id) {
        const r = await post("/api/modelos-avaliacao", { nome: "Fotos de acompanhamento", campos: ["foto_frente", "foto_lado", "foto_costas"].map(itemDoCatalogo) });
        id = r.id;
        await refetchModelos();
      }
      if (acao === "pedir") {
        await acoes.pedir(id);
        toast("Pedido de fotos enviado ao aluno.", "ok");
        refetch();
      } else {
        setModeloId(id);
      }
    } catch (err) {
      toast(err.message || "Não foi possível abrir as fotos.");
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
          <PrimaryButton onClick={() => (modo === "treinador" && padrao ? setModeloId(padrao.id) : setEscolhendo("nova"))}>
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
      {modo === "treinador" && padrao && (
        <button onClick={() => setEscolhendo("nova")} className="mt-1 min-h-[44px] text-[0.8125rem] font-bold text-muted underline">
          Modelo combinado: {padrao.nome}. Usar outro
        </button>
      )}
      {modo === "aluno" && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Escolha um dos modelos, preencha o que tiver e salve. Seu treinador recebe um aviso e acompanha sua evolução.</div>}
      <Card className="mt-3 !p-4" aria-label="Acompanhamento por fotos">
        <div className="flex items-center gap-2 font-bold text-[0.9375rem]">
          <IconCamera size={16} color="rgb(var(--c-marca-texto))" /> Acompanhamento por fotos
        </div>
        <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
          {comFotos ? `${comFotos} ${comFotos === 1 ? "avaliação com fotos" : "avaliações com fotos"}, a última em ${formatarDataBR(ultimaComFotos.data)}.` : "Frente, lado e costas para comparar o antes e o depois. Só o personal vê as fotos, que ficam privadas."}
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          {(modo === "treinador" || modeloFotos) && (
            <button onClick={() => iniciarFotos("registrar")} disabled={ocupado} className="min-h-[46px] rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] px-2 disabled:opacity-50">
              {modo === "aluno" ? "Enviar minhas fotos" : "Registrar fotos agora"}
            </button>
          )}
          {modo === "treinador" && (
            <button onClick={() => iniciarFotos("pedir")} disabled={ocupado} className="min-h-[46px] rounded-2xl border-2 border-green text-greenText font-extrabold text-[0.8125rem] px-2 disabled:opacity-50">
              Pedir fotos ao aluno
            </button>
          )}
          <button onClick={() => setComparando(true)} disabled={comFotos < 2} className="min-h-[46px] rounded-2xl border-2 border-line font-extrabold text-[0.8125rem] px-2 disabled:opacity-45 col-span-2">
            Comparar fotos (antes e depois)
          </button>
        </div>
        {modo === "aluno" && !modeloFotos && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Seu treinador ainda não liberou a avaliação por fotos. Peça a ele e ela aparece aqui.</div>}
        {comFotos < 2 && (modo === "treinador" || modeloFotos) && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Para comparar, são necessárias 2 avaliações com fotos{comFotos === 1 ? " (falta 1)" : ""}.</div>}
      </Card>

      <div className="mt-4 space-y-3">
        {loading ? (
          <ListaSkeleton />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !lista.length ? (
          <EmptyState icon={IconTrend} title="Nenhuma avaliação ainda" description={modo === "aluno" ? "Comece pela avaliação básica: peso, altura e cintura levam 2 minutos e já mostram seu IMC." : "Registre uma avaliação ou peça ao aluno que registre a dele."} />
        ) : (
          lista.map((av) => <CartaoAvaliacao key={av.id} av={av} alunoId={alunoId} anterior={anteriorDe(av)} modo={modo} ocupado={ocupado} onComentar={(id, c) => rodar(() => acoes.comentar(id, c), "Comentário enviado.")} onExcluir={(id) => rodar(() => acoes.excluir(id), "Avaliação apagada.")} />)
        )}
      </div>

      {escolhendo === "nova" && <EscolherModelo titulo="Qual avaliação?" personalizados={customs} onClose={() => setEscolhendo(null)} onEscolher={(m) => { setEscolhendo(null); setModeloId(m.id); }} />}
      {escolhendo === "pedir" && <EscolherModelo titulo="Pedir qual avaliação?" personalizados={customs} opcaoQualquer="Deixar o aluno escolher" onClose={() => setEscolhendo(null)} onEscolher={pedir} />}
      {modelo && <FormAvaliacao key={modelo.id} modelo={modelo} aluno={aluno} quem={modo} onClose={fecharForm} onSalvar={salvar} />}
      {comparando && <ComparadorFotos avaliacoes={lista} onClose={() => setComparando(false)} />}
    </div>
  );
}
