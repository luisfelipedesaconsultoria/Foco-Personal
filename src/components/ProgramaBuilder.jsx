import React, { useMemo, useRef, useState } from "react";
import { Sheet, PrimaryButton, OutlineButton, Spinner, Chip, Badge, Recolhe, inputCls, TextoDestacado, BotaoPequeno } from "./ui";
import CampoNumero from "./CampoNumero";
import SeletorMetodo from "./SeletorMetodo";
import AntesDeAtribuir from "./AntesDeAtribuir";
import { temComplemento } from "./ExtrasDoSistema";
import { COMPLEMENTOS_VAZIO } from "./periodizacao/Complementos";
import { METODOS_VAZIO } from "./periodizacao/MetodosAvancados";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { diasDoModelo, enriquecerLinha } from "../lib/montarTreino";
import { youtubeId, miniatura, normalizarLink, linkValido } from "../lib/youtube";
import { METODOS, nomeLimpo, unidadeDoExercicio } from "../lib/metodos";
import { MODALIDADES, NIVEIS, OBJETIVOS, rotuloObjetivo } from "../lib/modalidades";
import { IconClose, IconPlus, IconPlay, IconSearch, IconArrowUp, IconArrowDown, IconTrash, IconCopy, IconCheck } from "../icons";
import { alunoAtivo } from "../lib/situacaoAluno";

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

// Troca pelos cuidados do aluno (só ao atribuir): o exercício novo entra no lugar, guardando de qual veio. A troca só vale se o exercício daquela posição ainda é o analisado.
function aplicarTroca(e, troca) {
  if (!troca || troca.de !== e.nome) return e;
  return { ...e, nome: troca.por.nome, videoUrl: troca.por.videoUrl || undefined, exercicioId: undefined, trocadoDe: e.nome };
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
  const [trocas, setTrocas] = useState({}); // trocas pelos cuidados do aluno: { "treino|posição": { de, por } }
  // Mobilidade, alongamento, cardio e métodos do sistema: só em programa solto (quem vem do assistente de periodização já os decidiu).
  const [compExtra, setCompExtra] = useState(COMPLEMENTOS_VAZIO);
  const [metExtra, setMetExtra] = useState(METODOS_VAZIO);
  const [contextoExtra, setContextoExtra] = useState({ regioes: [], local: "academia" });
  const oferecerExtras = modo === "atribuir" && !periodizacao && complementos === undefined;
  const [salvando, setSalvando] = useState(false);

  const dia = dias[Math.min(diaSel, dias.length - 1)];
  // O que o bloco "Antes de atribuir" confere: o programa como está no editor (só treinos com exercício, na mesma ordem em que vão ao aluno).
  const diasComExercicio = useMemo(() => dias.filter((d) => d.linhas.length), [dias]);
  const diasBase = useMemo(() => diasComExercicio.map((d) => ({ exercicios: d.linhas.map((l) => ({ nome: l.nome })) })), [diasComExercicio]);
  const resumoPrograma = useMemo(() => {
    const qtd = diasComExercicio.map((d) => d.linhas.filter((l) => !l.tipoComplemento).length);
    return { modalidade, nivel, dias: diasComExercicio.length, exercicios: qtd.length ? qtd.reduce((a, b) => a + b, 0) / qtd.length : 0 };
  }, [diasComExercicio, modalidade, nivel]);
  const idxDia = dias.indexOf(dia);

  const mudarDia = (patch) => setDias((ds) => ds.map((d, i) => (i === idxDia ? { ...d, ...patch } : d)));
  const mudarLinha = (key, patch) => mudarDia({ linhas: dia.linhas.map((l) => (l.key === key ? { ...l, ...patch } : l)) });
  // Remover tira na hora, mas o aviso oferece Desfazer (7 s): o exercício volta para a mesma posição do mesmo treino.
  const removerLinha = (key) => {
    const pos = dia.linhas.findIndex((l) => l.key === key);
    if (pos < 0) return;
    const linha = dia.linhas[pos];
    const diaKey = dia.key;
    mudarDia({ linhas: dia.linhas.filter((l) => l.key !== key) });
    toast(`${linha.nome} removido.`, "ok", {
      rotulo: "Desfazer",
      onClick: () => setDias((ds) => ds.map((d) => (d.key === diaKey && !d.linhas.some((l) => l.key === key) ? { ...d, linhas: [...d.linhas.slice(0, pos), linha, ...d.linhas.slice(pos)] } : d))),
    });
  };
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
    const removido = dia;
    const pos = idxDia;
    setDias((ds) => ds.filter((_, i) => i !== pos));
    setDiaSel(Math.max(0, pos - 1));
    toast(`${removido.nome} removido do programa.`, "ok", {
      rotulo: "Desfazer",
      onClick: () => {
        setDias((ds) => (ds.some((d) => d.key === removido.key) || ds.length >= 7 ? ds : [...ds.slice(0, pos), removido, ...ds.slice(pos)]));
        setDiaSel(pos);
      },
    });
  };

  // Cancelar com alterações não descarta em silêncio: pergunta antes. A foto do que estava no editor é tirada na primeira montagem.
  const estadoAtual = () => JSON.stringify({ nome, modalidade, nivel, objetivo, semanas, descricao, dias });
  const base = useRef(null);
  if (base.current === null) base.current = estadoAtual();
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);
  const tentarFechar = () => {
    if (salvando) return;
    if (estadoAtual() !== base.current) {
      toast.esconder?.(); // o "Desfazer" não fica por cima dos botões da confirmação
      setConfirmandoSaida(true);
    }
    else onClose();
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
      .map((d, i) => ({ nome: d.nome.trim() || `Treino ${letraDoDia(i)}`, exercicios: d.linhas.map((l, j) => aplicarTroca(linhaParaApi(l), modo === "modelo" ? null : trocas[`${i}|${j}`])) }));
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
        const corpo = { alunoId: alunoSel, blocoNome: comum.nome, descricao: comum.descricao, semanasTotais: periodizacao?.semanas?.length || (semanasNum > 0 ? semanasNum : null), dias: diasApi, ...(periodizacao ? { periodizacao } : {}), ...(complementos !== undefined ? { complementos } : {}), ...(oferecerExtras && temComplemento(compExtra) ? { complementos: { ...compExtra, ...contextoExtra } } : {}), ...(oferecerExtras && metExtra.incluir ? { metodos: { metodos: metExtra.metodos, intensidade: metExtra.intensidade } } : {}) };
        if (modo === "editar-atribuido") {
          await post("/api/treinos-atribuidos?acao=atualizar-programa", corpo);
          toast("Treino do aluno atualizado.", "ok");
        } else {
          await post("/api/treinos-atribuidos", { ...corpo, templateId });
          let modeloSalvo = true;
          if (guardar) {
            modeloSalvo = await post("/api/treinos-templates", { ...comumModelo, modalidade, nivel: nivel || null, objetivo: objetivo || null, semanas: semanasNum > 0 ? semanasNum : null }).then(() => true, () => false);
          }
          const alvo = (alunos || []).find((a) => a.id === alunoSel)?.nome;
          toast(`Treino atribuído${alvo ? ` a ${alvo}` : ""}. Ele já aparece no app do aluno.`, "feito");
          if (!modeloSalvo) toast("O treino foi atribuído, mas o modelo não foi guardado na sua biblioteca. Salve de novo pelo treino do aluno.");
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

  if (confirmandoSaida) {
    return (
      <Sheet title="Descartar as alterações?" onClose={() => setConfirmandoSaida(false)}>
        <p className="text-corpo text-texto-2 leading-relaxed">Você mudou este treino e ainda não salvou. Se sair agora, o que foi alterado se perde.</p>
        <PrimaryButton onClick={() => setConfirmandoSaida(false)} className="mt-4">Voltar e continuar editando</PrimaryButton>
        <BotaoPequeno onClick={onClose} className="mt-3 w-full" variante="destrutivo">Descartar alterações</BotaoPequeno>
      </Sheet>
    );
  }

  if (vendoBanco) {
    return (
      <Sheet title="Adicionar exercício" onClose={() => setVendoBanco(false)}>
        <BancoExercicios exercicios={exercicios} jaNoDia={dia.linhas.map((l) => l.nome)} onAdicionar={adicionarLinha} onVoltar={() => setVendoBanco(false)} total={dia.linhas.length} />
      </Sheet>
    );
  }

  const alunosAtivos = (alunos || []).filter(alunoAtivo);
  const resumoDetalhes = [modo === "modelo" && objetivo ? rotuloObjetivo(objetivo) : "", semanas ? `${semanas} semanas` : "", descricao.trim() ? "com observação" : ""].filter(Boolean).join(" · ");

  return (
    <Sheet title={titulo} onClose={tentarFechar}>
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
      </div>
      {modo === "modelo" && (
        <>
          <div className="fileira mt-3 !pb-1" role="group" aria-label="Modalidade">
            {MODALIDADES.map(([v, rotulo]) => (
              <Chip key={v} ativo={modalidade === v} onClick={() => setModalidade(v)}>
                {rotulo}
              </Chip>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1 mt-2 p-1 rounded-cartao bg-superficie-2" role="group" aria-label="Nível">
            {[["", "Todos"], ...NIVEIS].map(([v, rotulo]) => (
              <button key={v} type="button" aria-pressed={nivel === v} onClick={() => setNivel(v)} className={`min-h-[44px] rounded-controle text-legenda font-bold px-1 transition-colors ${nivel === v ? "bg-marca text-sobre-marca" : "text-texto-2"}`}>
                {rotulo}
              </button>
            ))}
          </div>
        </>
      )}
      <Recolhe titulo="Mais detalhes" resumo={resumoDetalhes || (modo === "modelo" ? "Objetivo, duração e observação" : "Duração e observação")} className="!bg-superficie-2">
        <div className="space-y-3">
          {modo === "modelo" && (
            <select className={inputCls} aria-label="Objetivo" value={objetivo} onChange={(e) => setObjetivo(e.target.value)}>
              <option value="">Sem objetivo definido</option>
              {OBJETIVOS.map(([v, rotulo]) => (
                <option key={v} value={v}>
                  Objetivo: {rotulo}
                </option>
              ))}
            </select>
          )}
          <CampoNumero rotulo="Duração do programa" sufixo="semanas" valor={semanas} onChange={setSemanas} min={1} max={52} opcional />
          <textarea className={`${inputCls} resize-none`} rows={2} placeholder="Observação geral para o aluno (opcional)" aria-label="Observação geral" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={300} />
        </div>
      </Recolhe>

      {/* Dias do programa */}
      <div className="f-secao mt-5 mb-2"><h2>Treinos do programa</h2></div>
      <div className="fileira !pb-1">
        {dias.map((d, i) => (
          <Chip key={d.key} ativo={i === idxDia} onClick={() => setDiaSel(i)}>
            {rotuloDia(d.nome)}
          </Chip>
        ))}
        <button onClick={adicionarDia} aria-label="Adicionar treino ao programa" className="flex-shrink-0 min-h-[40px] px-3.5 rounded-controle border-2 border-dashed border-marca text-marca-texto text-apoio font-bold flex items-center gap-1">
          <IconPlus size={14} /> Treino
        </button>
      </div>

      <div className="flex items-center gap-2 mt-3">
        <input className={`${inputCls} flex-1 !py-2.5`} placeholder="Nome deste treino (ex.: A · Peito e tríceps)" aria-label="Nome deste treino" value={dia.nome} onChange={(e) => mudarDia({ nome: e.target.value })} maxLength={80} />
        <button onClick={duplicarDia} aria-label="Duplicar este treino" className="w-11 h-11 rounded-controle border-2 border-linha text-texto-2 flex items-center justify-center flex-shrink-0">
          <IconCopy size={16} />
        </button>
        {dias.length > 1 && (
          <button onClick={removerDia} aria-label="Remover este treino do programa" className="w-11 h-11 rounded-controle border-2 border-linha text-erro flex items-center justify-center flex-shrink-0">
            <IconTrash size={16} />
          </button>
        )}
      </div>

      {/* Exercícios do dia */}
      <div className="f-secao mt-5 mb-2"><h2>Exercícios ({dia.linhas.length})</h2></div>
      {!dia.linhas.length && <div className="text-apoio text-texto-2 mb-2">Toque em "Adicionar exercício" para escolher do banco ou digitar o seu.</div>}
      <div className="space-y-2.5">
        {dia.linhas.map((l, i) => {
          const id = youtubeId(l.videoUrl);
          const expandido = aberto === l.key;
          const u = unidadeDoExercicio(l.nome);
          return (
            <div key={l.key} className="rounded-cartao border-2 border-linha p-3 bg-superficie">
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-controle bg-marca-fraca text-marca-texto text-legenda font-extrabold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0 font-bold text-corpo break-words">{nomeLimpo(l.nome)}</div>
                <button onClick={() => moverLinha(i, -1)} disabled={i === 0} aria-label={`Subir ${l.nome}`} className="w-11 h-11 flex items-center justify-center text-texto-2 disabled:opacity-30">
                  <IconArrowUp size={15} />
                </button>
                <button onClick={() => moverLinha(i, 1)} disabled={i === dia.linhas.length - 1} aria-label={`Descer ${l.nome}`} className="w-11 h-11 flex items-center justify-center text-texto-2 disabled:opacity-30">
                  <IconArrowDown size={15} />
                </button>
                <button onClick={() => removerLinha(l.key)} aria-label={`Remover ${l.nome}`} className="w-11 h-11 flex items-center justify-center text-erro">
                  <IconClose size={15} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-2.5 mt-2.5">
                <CampoNumero rotulo="Séries" valor={l.series} onChange={(v) => mudarLinha(l.key, { series: v })} min={1} max={12} />
                <CampoNumero rotulo={u.chave === "reps" ? "Repetições" : u.plural[0].toUpperCase() + u.plural.slice(1)} valor={l.reps} onChange={(v) => mudarLinha(l.key, { reps: v })} passo={u.passo} min={1} max={5000} />
                {!u.sem_carga && <CampoNumero rotulo="Carga" sufixo="kg" valor={l.carga} onChange={(v) => mudarLinha(l.key, { carga: v })} passo={2.5} opcional />}
                <CampoNumero rotulo="Descanso" sufixo="s" valor={l.descanso} onChange={(v) => mudarLinha(l.key, { descanso: v })} passo={15} max={600} opcional placeholder="auto" />
              </div>

              <BotaoPequeno onClick={() => setAberto(expandido ? null : l.key)} aria-expanded={expandido} className="mt-2.5 gap-2">
                <IconPlay size={13} color="rgb(var(--cor-marca-texto))" filled />
                {u.chave === "reps" ? "Método" : "Estímulo"}, vídeo e observação
                {(l.metodo || l.videoUrl || l.obs) && <Badge>{l.metodo ? METODOS[l.metodo]?.nome || "método" : l.videoUrl ? "com vídeo" : "com nota"}</Badge>}
              </BotaoPequeno>
              {expandido && (
                <div className="mt-1.5 space-y-2">
                  <SeletorMetodo nome={l.nome} modalidade={modalidade} valor={l.metodo} onChange={(v) => mudarLinha(l.key, { metodo: v })} />
                  <input
                    className={`${inputCls} !py-2.5 !text-apoio`}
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
                      <img src={miniatura(id)} alt="" className="w-28 aspect-video object-cover rounded-selo border border-linha" loading="lazy" />
                      <span className="text-legenda text-marca-texto font-bold flex items-center gap-1">
                        <IconCheck size={12} /> Vídeo do YouTube reconhecido
                      </span>
                    </div>
                  ) : l.videoUrl.trim() ? (
                    <div className="text-legenda text-texto-2">{linkValido(normalizarLink(l.videoUrl)) ? "Link comum: o aluno abre em outra aba." : "Cole o endereço completo do vídeo."}</div>
                  ) : l.dica ? (
                    <TextoDestacado compacto texto={"Sem vídeo. Cole um link do YouTube para o aluno assistir."} />
                  ) : null}
                  <textarea
                    className={`${inputCls} resize-none !py-2.5 !text-apoio`}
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

      {modo === "atribuir" && alunoSel && (
        <AntesDeAtribuir alunoId={alunoSel} nome={(alunos || []).find((a) => a.id === alunoSel)?.nome} programa={resumoPrograma} diasBase={diasBase} trocas={trocas} onTrocas={setTrocas} extras={oferecerExtras ? { complementos: compExtra, onComplementos: setCompExtra, metodos: metExtra, onMetodos: setMetExtra, onContexto: setContextoExtra } : null} />
      )}

      {modo === "atribuir" && (
        <label className="flex items-center gap-2.5 mt-4 text-apoio text-texto-2 min-h-[44px]">
          <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} className="w-5 h-5 accent-[rgb(var(--cor-marca))]" />
          Guardar esta versão na minha biblioteca
        </label>
      )}
      {modo === "editar-atribuido" && <TextoDestacado compacto className="mt-3" texto={"Ao salvar, o treino em andamento do aluno volta ao início. O histórico de cargas continua guardado."} />}

      <PrimaryButton onClick={salvar} disabled={salvando} className="mt-4">
        {salvando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : modo === "atribuir" ? "Atribuir ao aluno" : modo === "editar-atribuido" ? "Salvar alterações" : inicial?.id && inicial.editavel !== false ? "Salvar alterações" : "Criar modelo"}
      </PrimaryButton>
      <OutlineButton onClick={tentarFechar}>Cancelar</OutlineButton>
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
        <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-texto-2" />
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
        <button onClick={() => { onAdicionar({ nome: busca.trim() }); setBusca(""); }} className="w-full mt-3 text-left rounded-cartao border-2 border-dashed border-marca px-4 py-3 text-corpo font-bold text-marca-texto">
          + Adicionar "{busca.trim()}" como exercício novo
        </button>
      )}

      <div className="mt-3 space-y-1.5">
        {lista.map((e) => {
          const adicionado = jaNoDia.includes(e.nome);
          return (
            <button key={e.id} onClick={() => onAdicionar(e)} className="w-full flex items-center gap-3 rounded-cartao bg-superficie-2 px-3.5 py-3 text-left active:scale-[0.99] transition-transform">
              <div className="min-w-0 flex-1">
                <div className="font-bold text-corpo break-words">{e.nome}</div>
                <div className="text-legenda text-texto-2 truncate">{e.grupoMuscular || "Sem grupo"}{e.equipamento ? ` · ${e.equipamento}` : ""}{e.meu ? " · meu" : ""}</div>
              </div>
              {e.videoUrl && <IconPlay size={13} color="rgb(var(--cor-marca-texto))" filled aria-label="Tem vídeo" />}
              {adicionado ? <IconCheck size={16} color="rgb(var(--cor-marca-texto))" /> : <IconPlus size={16} />}
            </button>
          );
        })}
        {!lista.length && <TextoDestacado compacto className="py-3" texto={"Nada encontrado. Digite o nome completo para criar um exercício novo."} />}
      </div>

      <PrimaryButton onClick={onVoltar} className="mt-4">
        Pronto{total ? ` · ${total} no treino` : ""}
      </PrimaryButton>
    </>
  );
}
