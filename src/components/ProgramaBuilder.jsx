import React, { useMemo, useState } from "react";
import { Sheet, PrimaryButton, OutlineButton, Spinner, Chip, Badge, inputCls } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { diasDoModelo, enriquecerLinha } from "../lib/montarTreino";
import { youtubeId, miniatura, normalizarLink, linkValido } from "../lib/youtube";
import { GRUPOS_METODO, METODOS, METODOS_BLOCO } from "../lib/metodos";
import { IconClose, IconPlus, IconPlay, IconSearch, IconArrowUp, IconArrowDown, IconTrash, IconCopy, IconCheck } from "../icons";
import { alunoAtivo } from "../lib/situacaoAluno";

const MODALIDADES = [
  { v: "musculacao", label: "Musculação" },
  { v: "corrida", label: "Corrida" },
  { v: "funcional", label: "Funcional" },
  { v: "futebol", label: "Futebol" },
  { v: "ambos", label: "Misto" },
];
const OBJETIVOS = [
  { v: "hipertrofia", label: "Hipertrofia" },
  { v: "forca", label: "Força" },
  { v: "emagrecimento", label: "Emagrecimento" },
  { v: "condicionamento", label: "Condicionamento" },
  { v: "saude", label: "Saúde e bem-estar" },
  { v: "futebol", label: "Futebol" },
  { v: "corrida", label: "Corrida" },
];
const NIVEIS = [
  { v: "iniciante", label: "Iniciante" },
  { v: "intermediario", label: "Intermediário" },
  { v: "avancado", label: "Avançado" },
];

let contador = 0;
const novaChave = () => `k${++contador}`;

// O treino guarda as séries uma a uma (o aluno marca cada série), mas montar é
// mais rápido com "N séries de X repetições". Convertemos nos dois sentidos.
// `orig` guarda as séries originais: se ninguém mexeu em séries/reps/carga, elas voltam intactas.
function linhaDoApi(e, banco) {
  const base = enriquecerLinha(typeof e === "string" ? { nome: e } : e, banco);
  const series = Array.isArray(base.series) && base.series.length ? base.series : [{ reps: 10, carga: null }];
  const linha = {
    key: novaChave(),
    exercicioId: base.exercicioId,
    nome: base.nome,
    series: String(series.length),
    reps: String(series[0].reps ?? 10),
    carga: series[0].carga == null ? "" : String(series[0].carga),
    descanso: base.descanso ? String(base.descanso) : "",
    metodo: base.metodo || "",
    videoUrl: base.videoUrl || "",
    obs: base.obs || "",
    dica: base.dica,
    tipoComplemento: base.tipoComplemento,
    fase: base.fase,
  };
  linha.orig = { n: linha.series, reps: linha.reps, carga: linha.carga, series: series.map((s) => ({ reps: s.reps, carga: s.carga ?? null })) };
  return linha;
}

function linhaParaApi(l) {
  const n = Math.min(12, Math.max(1, parseInt(l.series, 10) || 1));
  const reps = Math.max(1, parseInt(l.reps, 10) || 10);
  const carga = l.carga === "" ? null : Number(l.carga);
  const inalterada = l.orig && String(n) === l.orig.n && l.reps === l.orig.reps && l.carga === l.orig.carga;
  const series = inalterada ? l.orig.series : Array.from({ length: n }, () => ({ reps, carga: Number.isFinite(carga) ? carga : null }));
  const descanso = parseInt(l.descanso, 10);
  return {
    exercicioId: l.exercicioId,
    nome: l.nome,
    series,
    descanso: descanso > 0 ? descanso : undefined,
    metodo: l.metodo && l.metodo !== "normal" ? l.metodo : undefined,
    videoUrl: l.videoUrl.trim() ? normalizarLink(l.videoUrl) : undefined,
    obs: l.obs.trim() || undefined,
    tipoComplemento: l.tipoComplemento,
    fase: l.fase,
  };
}

const rotuloDia = (nome) => {
  const primeiro = String(nome || "").split(" · ")[0].trim();
  return primeiro.length > 16 ? primeiro.slice(0, 15) + "…" : primeiro || "Treino";
};

const letraDoDia = (i) => String.fromCharCode(65 + (i % 26));

function paraDias(inicial, banco) {
  const dias = diasDoModelo(inicial);
  const lista = dias.length ? dias : [{ nome: "Treino A", exercicios: [] }];
  return lista.map((d) => ({ key: novaChave(), nome: d.nome || "", linhas: (d.exercicios || []).map((e) => linhaDoApi(e, banco)) }));
}

// Editor de programas: serve para criar/editar um modelo da biblioteca, para
// personalizar um modelo na hora de atribuir e para editar o treino de um aluno.
//   modo: "modelo" | "atribuir" | "editar-atribuido"
export default function ProgramaBuilder({ modo = "modelo", inicial, exercicios, alunos, alunoId, templateId, periodizacao, complementos, onClose, onSaved }) {
  const post = useApiPost();
  const toast = useToast();
  const [nome, setNome] = useState(inicial?.nome || inicial?.blocoNome || "");
  const [modalidade, setModalidade] = useState(inicial?.modalidade || "musculacao");
  const [nivel, setNivel] = useState(inicial?.nivel || "");
  const [objetivo, setObjetivo] = useState(inicial?.objetivo || "");
  const [semanas, setSemanas] = useState(inicial?.semanas || inicial?.semanasTotais ? String(inicial?.semanas || inicial?.semanasTotais) : "");
  const [descricao, setDescricao] = useState(inicial?.descricao || "");
  const [dias, setDias] = useState(() => paraDias(inicial, exercicios));
  const [diaSel, setDiaSel] = useState(0);
  const [aberto, setAberto] = useState(null); // chave da linha com vídeo/observação aberta
  const [vendoBanco, setVendoBanco] = useState(false);
  const [alunoSel, setAlunoSel] = useState(alunoId || "");
  const [guardar, setGuardar] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const dia = dias[Math.min(diaSel, dias.length - 1)];
  const idxDia = dias.indexOf(dia);

  const mudarDia = (patch) => setDias((ds) => ds.map((d, i) => (i === idxDia ? { ...d, ...patch } : d)));
  const mudarLinha = (key, patch) => mudarDia({ linhas: dia.linhas.map((l) => (l.key === key ? { ...l, ...patch } : l)) });
  const removerLinha = (key) => mudarDia({ linhas: dia.linhas.filter((l) => l.key !== key) });
  const moverLinha = (i, delta) => {
    const j = i + delta;
    if (j < 0 || j >= dia.linhas.length) return;
    const copia = [...dia.linhas];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    mudarDia({ linhas: copia });
  };
  const adicionarLinha = (ex) => {
    const linha = linhaDoApi({ exercicioId: ex.id, nome: ex.nome, videoUrl: ex.videoUrl, series: [{ reps: 10, carga: null }, { reps: 10, carga: null }, { reps: 10, carga: null }] }, exercicios);
    mudarDia({ linhas: [...dia.linhas, linha] });
  };

  const adicionarDia = () => {
    if (dias.length >= 7) {
      toast("Um programa pode ter até 7 treinos.");
      return;
    }
    setDias((ds) => [...ds, { key: novaChave(), nome: `Treino ${letraDoDia(ds.length)}`, linhas: [] }]);
    setDiaSel(dias.length);
  };
  const duplicarDia = () => {
    if (dias.length >= 7) {
      toast("Um programa pode ter até 7 treinos.");
      return;
    }
    const copia = { key: novaChave(), nome: `${dia.nome} (cópia)`, linhas: dia.linhas.map((l) => ({ ...l, key: novaChave() })) };
    setDias((ds) => [...ds.slice(0, idxDia + 1), copia, ...ds.slice(idxDia + 1)]);
    setDiaSel(idxDia + 1);
  };
  const removerDia = () => {
    if (dias.length <= 1) return;
    setDias((ds) => ds.filter((_, i) => i !== idxDia));
    setDiaSel(Math.max(0, idxDia - 1));
  };

  const salvar = async () => {
    if (!nome.trim()) {
      toast(modo === "modelo" ? "Dê um nome ao modelo." : "Dê um nome ao treino.");
      return;
    }
    if (modo === "atribuir" && !alunoSel) {
      toast("Escolha o aluno.");
      return;
    }
    const diasApi = dias
      .filter((d) => d.linhas.length)
      .map((d, i) => ({ nome: d.nome.trim() || `Treino ${letraDoDia(i)}`, exercicios: d.linhas.map(linhaParaApi) }));
    if (!diasApi.length) {
      toast("Adicione pelo menos um exercício.");
      return;
    }
    const semanasNum = parseInt(semanas, 10);
    const comum = { nome: nome.trim(), descricao: descricao.trim() || null, dias: diasApi };
    // Modelo da biblioteca não leva mobilidade, alongamento e cardio: esses entram por aluno.
    const comumModelo = { ...comum, dias: diasApi.map((d) => ({ ...d, exercicios: d.exercicios.filter((e) => !e.tipoComplemento) })) };
    setSalvando(true);
    try {
      if (modo === "modelo") {
        const corpo = { ...comumModelo, modalidade, nivel: nivel || null, objetivo: objetivo || null, semanas: semanasNum > 0 ? semanasNum : null };
        if (inicial?.id && inicial.editavel !== false) await post(`/api/treinos-templates?acao=atualizar&id=${inicial.id}`, corpo);
        else await post("/api/treinos-templates", corpo);
        toast(inicial?.id ? "Modelo atualizado." : "Modelo criado.", "ok");
      } else {
        // `periodizacao` (vinda do assistente de periodização) vai junto com os treinos; sem ela, a que o aluno já tem é mantida.
        const corpo = { alunoId: alunoSel, blocoNome: comum.nome, descricao: comum.descricao, semanasTotais: periodizacao?.semanas?.length || (semanasNum > 0 ? semanasNum : null), dias: diasApi, ...(periodizacao ? { periodizacao } : {}), ...(complementos !== undefined ? { complementos } : {}) };
        if (modo === "editar-atribuido") {
          await post("/api/treinos-atribuidos?acao=atualizar-programa", corpo);
          toast("Treino do aluno atualizado.", "ok");
        } else {
          await post("/api/treinos-atribuidos", { ...corpo, templateId });
          if (guardar) {
            await post("/api/treinos-templates", { ...comumModelo, modalidade, nivel: nivel || null, objetivo: objetivo || null, semanas: semanasNum > 0 ? semanasNum : null }).catch(() => {});
          }
          const alvo = (alunos || []).find((a) => a.id === alunoSel)?.nome;
          toast(`Treino atribuído${alvo ? ` a ${alvo}` : ""}. Ele já aparece no app do aluno.`, "ok");
        }
      }
      onSaved?.();
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const titulo = modo === "atribuir" ? "Atribuir treino" : modo === "editar-atribuido" ? "Editar treino do aluno" : inicial?.id && inicial.editavel !== false ? "Editar modelo" : "Novo modelo";

  if (vendoBanco) {
    return (
      <Sheet title="Adicionar exercício" onClose={() => setVendoBanco(false)}>
        <BancoExercicios exercicios={exercicios} jaNoDia={dia.linhas.map((l) => l.nome)} onAdicionar={adicionarLinha} onVoltar={() => setVendoBanco(false)} total={dia.linhas.length} />
      </Sheet>
    );
  }

  const num = "w-full bg-surface2 border-2 border-line rounded-xl px-2 py-2 text-ink text-[0.8125rem] outline-none focus:border-green text-center";
  const alunosAtivos = (alunos || []).filter(alunoAtivo);

  return (
    <Sheet title={titulo} onClose={onClose}>
      <div className="space-y-2.5">
        {modo === "atribuir" && !alunoId && (
          <select className={inputCls} aria-label="Aluno" value={alunoSel} onChange={(e) => setAlunoSel(e.target.value)}>
            <option value="">Escolha o aluno…</option>
            {alunosAtivos.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        )}
        <input className={inputCls} placeholder="Nome do treino (ex.: ABC · Hipertrofia)" aria-label="Nome do treino" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
        {modo === "modelo" && (
          <div className="grid grid-cols-2 gap-2">
            <select className={`${inputCls} col-span-2`} aria-label="Objetivo" value={objetivo} onChange={(e) => setObjetivo(e.target.value)}>
              <option value="">Sem objetivo definido</option>
              {OBJETIVOS.map((o) => (
                <option key={o.v} value={o.v}>
                  Objetivo: {o.label}
                </option>
              ))}
            </select>
            <select className={inputCls} aria-label="Modalidade" value={modalidade} onChange={(e) => setModalidade(e.target.value)}>
              {MODALIDADES.map((m) => (
                <option key={m.v} value={m.v}>
                  {m.label}
                </option>
              ))}
            </select>
            <select className={inputCls} aria-label="Nível" value={nivel} onChange={(e) => setNivel(e.target.value)}>
              <option value="">Todos os níveis</option>
              {NIVEIS.map((n) => (
                <option key={n.v} value={n.v}>
                  {n.label}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="grid grid-cols-[1fr_auto] gap-2 items-center">
          <label className="text-[0.8125rem] text-muted" htmlFor="pb-semanas">
            Duração do programa (semanas)
          </label>
          <input id="pb-semanas" className={`${num} !w-20`} type="number" inputMode="numeric" min="1" max="52" placeholder="—" value={semanas} onChange={(e) => setSemanas(e.target.value)} />
        </div>
        <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Observação geral para o aluno (opcional)" aria-label="Observação geral" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={300} />
      </div>

      {/* Dias do programa */}
      <div className="f-secao mt-5 mb-2"><h2>Treinos do programa</h2></div>
      <div className="fileira !pb-1">
        {dias.map((d, i) => (
          <Chip key={d.key} ativo={i === idxDia} onClick={() => setDiaSel(i)}>
            {rotuloDia(d.nome)}
          </Chip>
        ))}
        <button onClick={adicionarDia} aria-label="Adicionar treino ao programa" className="flex-shrink-0 min-h-[40px] px-3.5 rounded-[12px] border-2 border-dashed border-green text-greenText text-[0.8125rem] font-bold flex items-center gap-1">
          <IconPlus size={14} /> Treino
        </button>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <input className={`${inputCls} flex-1 !py-2.5`} placeholder="Nome deste treino (ex.: A · Peito e tríceps)" aria-label="Nome deste treino" value={dia.nome} onChange={(e) => mudarDia({ nome: e.target.value })} maxLength={80} />
        <button onClick={duplicarDia} aria-label="Duplicar este treino" className="w-11 h-11 rounded-xl border-2 border-line text-muted flex items-center justify-center flex-shrink-0">
          <IconCopy size={16} />
        </button>
        {dias.length > 1 && (
          <button onClick={removerDia} aria-label="Remover este treino do programa" className="w-11 h-11 rounded-xl border-2 border-line text-coral flex items-center justify-center flex-shrink-0">
            <IconTrash size={16} />
          </button>
        )}
      </div>

      {/* Exercícios do dia */}
      <div className="f-secao mt-5 mb-2"><h2>Exercícios ({dia.linhas.length})</h2></div>
      {!dia.linhas.length && <div className="text-[0.8125rem] text-muted mb-2">Toque em "Adicionar exercício" para escolher do banco ou digitar o seu.</div>}
      <div className="space-y-2.5">
        {dia.linhas.map((l, i) => {
          const id = youtubeId(l.videoUrl);
          const expandido = aberto === l.key;
          return (
            <div key={l.key} className="rounded-[14px] border-2 border-line p-3 bg-surface">
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-[12px] bg-greenDim text-greenText text-[0.75rem] font-extrabold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0 font-bold text-[0.875rem] break-words">{l.nome}</div>
                <button onClick={() => moverLinha(i, -1)} disabled={i === 0} aria-label={`Subir ${l.nome}`} className="w-9 h-9 flex items-center justify-center text-muted disabled:opacity-30">
                  <IconArrowUp size={15} />
                </button>
                <button onClick={() => moverLinha(i, 1)} disabled={i === dia.linhas.length - 1} aria-label={`Descer ${l.nome}`} className="w-9 h-9 flex items-center justify-center text-muted disabled:opacity-30">
                  <IconArrowDown size={15} />
                </button>
                <button onClick={() => removerLinha(l.key)} aria-label={`Remover ${l.nome}`} className="w-9 h-9 flex items-center justify-center text-coral">
                  <IconClose size={15} />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2 mt-2.5">
                <label className="text-[0.75rem] text-muted">
                  Séries
                  <input className={num} type="number" inputMode="numeric" min="1" max="12" value={l.series} onChange={(e) => mudarLinha(l.key, { series: e.target.value })} />
                </label>
                <label className="text-[0.75rem] text-muted">
                  Reps
                  <input className={num} type="number" inputMode="numeric" min="1" max="5000" value={l.reps} onChange={(e) => mudarLinha(l.key, { reps: e.target.value })} />
                </label>
                <label className="text-[0.75rem] text-muted">
                  Carga kg
                  <input className={num} type="number" inputMode="decimal" min="0" placeholder="—" value={l.carga} onChange={(e) => mudarLinha(l.key, { carga: e.target.value })} />
                </label>
                <label className="text-[0.75rem] text-muted">
                  Descanso s
                  <input className={num} type="number" inputMode="numeric" min="0" max="600" placeholder="auto" value={l.descanso} onChange={(e) => mudarLinha(l.key, { descanso: e.target.value })} />
                </label>
              </div>

              <button onClick={() => setAberto(expandido ? null : l.key)} aria-expanded={expandido} className="mt-2.5 min-h-[40px] flex items-center gap-2 text-[0.8125rem] font-bold text-greenText">
                <IconPlay size={13} color="rgb(var(--c-marca-texto))" filled />
                Método, vídeo e observação
                {(l.metodo || l.videoUrl || l.obs) && <Badge>{l.metodo ? METODOS[l.metodo]?.nome || "método" : l.videoUrl ? "com vídeo" : "com nota"}</Badge>}
              </button>
              {expandido && (
                <div className="mt-1.5 space-y-2">
                  <select className={`${inputCls} !py-2.5 !text-[0.8125rem]`} aria-label={`Método de ${l.nome}`} value={l.metodo || "normal"} onChange={(e) => mudarLinha(l.key, { metodo: e.target.value === "normal" ? "" : e.target.value })}>
                    <option value="normal">{METODOS.normal.nome}</option>
                    {GRUPOS_METODO.map(([id, titulo, chaves]) => (
                      <optgroup key={id} label={titulo}>
                        {chaves.map((chave) => (
                          <option key={chave} value={chave}>
                            {METODOS[chave].nome}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {l.metodo && METODOS[l.metodo] && <div className="text-[0.75rem] text-muted leading-relaxed">{METODOS[l.metodo].resumo} O aluno vê a explicação completa na hora do treino.</div>}
                  {l.metodo && METODOS_BLOCO[l.metodo] && (
                    <div className="text-[0.75rem] leading-relaxed rounded-xl bg-surface2 px-3 py-2">
                      <b>Bloco em sequência.</b> Marque o mesmo método nos exercícios seguidos ({METODOS_BLOCO[l.metodo] === 2 ? "de 2 em 2" : METODOS_BLOCO[l.metodo] === 3 ? "de 3 em 3" : "todos os seguidos"}). O aluno vê o bloco inteiro numa tela só e faz uma rodada de cada vez; o número de séries de cada exercício é o número de rodadas.
                    </div>
                  )}
                  <input
                    className={`${inputCls} !py-2.5 !text-[0.8125rem]`}
                    type="url"
                    inputMode="url"
                    placeholder="Link do vídeo (YouTube)"
                    aria-label={`Link do vídeo de ${l.nome}`}
                    value={l.videoUrl}
                    onChange={(e) => mudarLinha(l.key, { videoUrl: e.target.value })}
                    maxLength={300}
                  />
                  {id ? (
                    <div className="flex items-center gap-3">
                      <img src={miniatura(id)} alt="" className="w-28 aspect-video object-cover rounded-lg border border-line" loading="lazy" />
                      <span className="text-[0.75rem] text-greenText font-bold flex items-center gap-1">
                        <IconCheck size={12} /> Vídeo do YouTube reconhecido
                      </span>
                    </div>
                  ) : l.videoUrl.trim() ? (
                    <div className="text-[0.75rem] text-muted">{linkValido(normalizarLink(l.videoUrl)) ? "Link comum: o aluno abre em outra aba." : "Cole o endereço completo do vídeo."}</div>
                  ) : l.dica ? (
                    <div className="text-[0.75rem] text-muted">Sem vídeo. Cole um link do YouTube para o aluno assistir.</div>
                  ) : null}
                  <textarea
                    className={`${inputCls} resize-none !py-2.5 !text-[0.8125rem]`}
                    rows={2}
                    placeholder="Observação para o aluno (ex.: descida em 3 segundos)"
                    aria-label={`Observação de ${l.nome}`}
                    value={l.obs}
                    onChange={(e) => mudarLinha(l.key, { obs: e.target.value })}
                    maxLength={400}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <OutlineButton onClick={() => setVendoBanco(true)}>
        <IconPlus size={16} /> Adicionar exercício
      </OutlineButton>

      {modo === "atribuir" && (
        <label className="flex items-center gap-2.5 mt-4 text-[0.8125rem] text-muted min-h-[44px]">
          <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} className="w-5 h-5 accent-[rgb(var(--c-marca))]" />
          Guardar esta versão na minha biblioteca
        </label>
      )}
      {modo === "editar-atribuido" && <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">Ao salvar, o treino em andamento do aluno volta ao início. O histórico de cargas continua guardado.</div>}

      <PrimaryButton onClick={salvar} disabled={salvando} className="mt-4">
        {salvando ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : modo === "atribuir" ? "Atribuir ao aluno" : modo === "editar-atribuido" ? "Salvar alterações" : inicial?.id && inicial.editavel !== false ? "Salvar alterações" : "Criar modelo"}
      </PrimaryButton>
      <OutlineButton onClick={onClose}>Cancelar</OutlineButton>
    </Sheet>
  );
}

// Escolha de exercício: busca, filtro por grupo e opção de criar um nome livre.
function BancoExercicios({ exercicios, jaNoDia, onAdicionar, onVoltar, total }) {
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("Todos");
  const [equip, setEquip] = useState("Todos");
  const [soMeus, setSoMeus] = useState(false);
  const grupos = useMemo(() => ["Todos", ...Array.from(new Set((exercicios || []).map((e) => e.grupoMuscular).filter(Boolean))).sort()], [exercicios]);
  const equipamentos = useMemo(() => ["Todos", ...Array.from(new Set((exercicios || []).map((e) => e.equipamento).filter(Boolean))).sort()], [exercicios]);
  const temMeus = (exercicios || []).some((e) => e.meu);
  const semAcento = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const termo = semAcento(busca.trim());
  const lista = (exercicios || []).filter((e) => (grupo === "Todos" || e.grupoMuscular === grupo) && (equip === "Todos" || e.equipamento === equip) && (!soMeus || e.meu) && (!termo || semAcento(e.nome).includes(termo)));
  const exato = (exercicios || []).some((e) => semAcento(e.nome) === termo);

  return (
    <>
      <div className="relative">
        <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} !pl-11`} placeholder="Buscar exercício" aria-label="Buscar exercício" value={busca} onChange={(e) => setBusca(e.target.value)} autoFocus />
      </div>
      <div className="fileira mt-3">
        {temMeus && (
          <Chip ativo={soMeus} onClick={() => setSoMeus((v) => !v)}>
            Meus exercícios
          </Chip>
        )}
        {grupos.map((g) => (
          <Chip key={g} ativo={grupo === g} onClick={() => setGrupo(g)}>
            {g}
          </Chip>
        ))}
      </div>
      {equipamentos.length > 2 && (
        <div className="fileira mt-2">
          {equipamentos.map((q) => (
            <Chip key={q} ativo={equip === q} onClick={() => setEquip(q)}>
              {q === "Todos" ? "Qualquer equipamento" : q}
            </Chip>
          ))}
        </div>
      )}

      {termo && !exato && (
        <button onClick={() => { onAdicionar({ nome: busca.trim() }); setBusca(""); }} className="w-full mt-3 text-left rounded-[14px] border-2 border-dashed border-green px-4 py-3 text-[0.875rem] font-bold text-greenText">
          + Adicionar "{busca.trim()}" como exercício novo
        </button>
      )}

      <div className="mt-3 space-y-1.5">
        {lista.map((e) => {
          const adicionado = jaNoDia.includes(e.nome);
          return (
            <button key={e.id} onClick={() => onAdicionar(e)} className="w-full flex items-center gap-3 rounded-[14px] bg-surface2 px-3.5 py-3 text-left active:scale-[0.99] transition-transform">
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[0.875rem] break-words">{e.nome}</div>
                <div className="text-[0.75rem] text-muted truncate">{e.grupoMuscular || "Sem grupo"}{e.equipamento ? ` · ${e.equipamento}` : ""}{e.meu ? " · meu" : ""}</div>
              </div>
              {e.videoUrl && <IconPlay size={13} color="rgb(var(--c-marca-texto))" filled aria-label="Tem vídeo" />}
              {adicionado ? <IconCheck size={16} color="rgb(var(--c-marca-texto))" /> : <IconPlus size={16} />}
            </button>
          );
        })}
        {!lista.length && <div className="text-[0.8125rem] text-muted py-3">Nada encontrado. Digite o nome completo para criar um exercício novo.</div>}
      </div>

      <PrimaryButton onClick={onVoltar} className="mt-4">
        Pronto{total ? ` · ${total} no treino` : ""}
      </PrimaryButton>
    </>
  );
}
