import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { NoCampo, Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import Interruptor from "../../components/Interruptor";
import { Card, Chip, EmptyState, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton, Sheet, Campo, inputCls } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useDicasPersonal, useAcaoDicas, useApiPost } from "../../hooks/useData";
import { NIVEIS, OBJETIVOS } from "../../lib/perfilAluno";
import FiltroAssunto from "../../components/FiltroAssunto";
import MaisItens from "../../components/MaisItens";
import { CATEGORIAS, DIAS_SEMANA, PASSO_LISTA, filtrarPorAssunto, publicoDaDica, alunosDaDica, rotuloCategoria } from "../../lib/dicas";
import { IconBolt } from "../../icons";

// Marca ou desmarca um valor de uma lista (nível e objetivo da dica). Lista vazia = vale para todos.
const alternarItem = (lista, v) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

// Folha para escrever ou editar uma dica: texto, assunto e para quem vai (nível e objetivo).
function EditorDica({ dica, onClose, onSalvar, onPausar, onApagar }) {
  const nova = !dica.id;
  const [titulo, setTitulo] = useState(dica.titulo || "");
  const [corpo, setCorpo] = useState(dica.corpo || "");
  const [categoria, setCategoria] = useState(dica.categoria || "treino");
  const [niveis, setNiveis] = useState(dica.niveis || []);
  const [objetivos, setObjetivos] = useState(dica.objetivos || []);
  const [salvando, setSalvando] = useState(false);
  const [confirmaApagar, setConfirmaApagar] = useState(false);
  const pronto = titulo.trim() && corpo.trim();

  const salvar = async () => {
    setSalvando(true);
    try {
      await onSalvar({ id: dica.id, titulo: titulo.trim(), corpo: corpo.trim(), categoria, niveis, objetivos });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Sheet title={nova ? "Nova dica" : "Editar dica"} onClose={onClose}>
      <div className="space-y-4" data-testid="editor-dica">
        <Campo rotulo="Título">
          <input className={inputCls} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} placeholder="Ex.: Água ao longo do dia" />
        </Campo>
        <Campo rotulo="A dica" dica={`${corpo.length} de 600 caracteres. Escreva como você falaria com o aluno.`}>
          <textarea className={`${inputCls} resize-none`} rows={5} value={corpo} onChange={(e) => setCorpo(e.target.value)} maxLength={600} placeholder="Escreva a dica em poucas linhas." />
        </Campo>
        <div>
          <div className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5">Assunto</div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.map(([v, r]) => <Chip key={v} ativo={categoria === v} onClick={() => setCategoria(v)} className="!min-h-[44px]">{r}</Chip>)}
          </div>
        </div>
        <div>
          <div className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5">Para quem vai</div>
          <div className="text-[0.75rem] text-muted mb-2 leading-relaxed">Marque o nível e o objetivo. Sem nada marcado, a dica vale para todos os alunos.</div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Nível">
            {NIVEIS.map(([v, r]) => <Chip key={v} ativo={niveis.includes(v)} onClick={() => setNiveis(alternarItem(niveis, v))} className="!min-h-[44px]">{r}</Chip>)}
          </div>
          <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Objetivo">
            {OBJETIVOS.map(([v, r]) => <Chip key={v} ativo={objetivos.includes(v)} onClick={() => setObjetivos(alternarItem(objetivos, v))} className="!min-h-[44px]">{r}</Chip>)}
          </div>
        </div>
      </div>
      <PrimaryButton onClick={salvar} disabled={!pronto || salvando} data-testid="salvar-dica">{salvando ? "Salvando…" : "Salvar dica"}</PrimaryButton>
      {!nova && (
        <div className="flex gap-2">
          <OutlineButton onClick={() => onPausar(dica)}>{dica.ativa ? "Pausar dica" : "Reativar dica"}</OutlineButton>
          {confirmaApagar ? (
            <OutlineButton onClick={() => onApagar(dica)} data-testid="confirmar-apagar-dica" className="!text-coral">Apagar mesmo</OutlineButton>
          ) : (
            <OutlineButton onClick={() => setConfirmaApagar(true)}>Apagar</OutlineButton>
          )}
        </div>
      )}
    </Sheet>
  );
}

// Folha com as sugestões prontas: cada toque em Adicionar passa a dica para a sua lista (e dá para editar).
function Sugestoes({ modelos, onAdicionar, onClose }) {
  const [assunto, setAssunto] = useState("");
  const [qtd, setQtd] = useState(PASSO_LISTA);
  const lista = filtrarPorAssunto(modelos, assunto);
  const faltam = lista.filter((m) => !m.adicionada);
  return (
    <Sheet title="Sugestões prontas" onClose={onClose}>
      <div className="text-[0.8125rem] text-muted mb-3 leading-relaxed">Textos gerais e seguros, de treino, alimentação, rotina, comportamento e mais. Depois de adicionar, edite à vontade. Não há limite de dicas.</div>
      <FiltroAssunto dicas={modelos} valor={assunto} onChange={(v) => { setAssunto(v); setQtd(PASSO_LISTA); }} rotulo="Filtrar sugestões por assunto" />
      <OutlineButton className="!mt-2" disabled={!faltam.length} onClick={() => onAdicionar(faltam.map((m) => m.chave))} data-testid="adicionar-todas">
        {faltam.length ? `Adicionar ${assunto ? "todas deste assunto" : "todas"} (${faltam.length})` : "Tudo já adicionado"}
      </OutlineButton>
      <ul className="divide-y divide-line mt-2" data-testid="lista-sugestoes">
        {lista.slice(0, qtd).map((m) => (
          <li key={m.chave} className="py-3 flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-bold text-[0.9375rem] leading-tight">{m.titulo}</div>
              <div className="text-[0.6875rem] font-bold text-muted mt-0.5">{rotuloCategoria(m.categoria)} · {publicoDaDica(m)}</div>
              <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">{m.corpo}</div>
            </div>
            <button onClick={() => onAdicionar([m.chave])} disabled={m.adicionada} aria-label={m.adicionada ? `${m.titulo}: já adicionada` : `Adicionar ${m.titulo}`} className={`min-h-[44px] px-3.5 rounded-[12px] text-[0.8125rem] font-extrabold flex-shrink-0 ${m.adicionada ? "text-muted" : "bg-greenDim text-greenText"}`}>
              {m.adicionada ? "Adicionada" : "Adicionar"}
            </button>
          </li>
        ))}
      </ul>
      <MaisItens restantes={lista.length - qtd} passo={PASSO_LISTA} onMais={() => setQtd((q) => q + PASSO_LISTA)} />
    </Sheet>
  );
}

// Dicas para alunos: o personal escreve (ou escolhe sugestões prontas), diz para qual nível e objetivo cada dica vale, liga o envio
// e escolhe os dias da semana. O aluno recebe um aviso por dia marcado e lê todas em Conta > Dicas do seu personal.
export default function DicasAlunos() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload, refetch } = useDicasPersonal();
  const agir = useAcaoDicas();
  const post = useApiPost();
  const [ligadoLocal, setLigadoLocal] = useState(null);
  const [diasLocal, setDiasLocal] = useState(null);
  const [editando, setEditando] = useState(null);
  const [sugestoes, setSugestoes] = useState(false);
  const [assunto, setAssunto] = useState("");
  const [qtd, setQtd] = useState(PASSO_LISTA);

  const ligado = ligadoLocal ?? data?.ligado;
  const dias = diasLocal ?? data?.dias ?? [];

  const guardar = async (acao, corpo, ok) => {
    try {
      await agir({ acao, ...corpo });
      if (ok) toast(ok, "ok");
      refetch();
      return true;
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
      return false;
    }
  };

  const alternarEnvio = async () => {
    const novo = !ligado;
    setLigadoLocal(novo);
    try {
      await post("/api/automacoes", { ativo: { dicas: novo } });
      toast(novo ? "Dicas ligadas: os alunos recebem nos dias marcados." : "Dicas desligadas: ninguém recebe aviso.", "ok");
    } catch (err) {
      setLigadoLocal(!novo);
      toast(err.message || "Não foi possível salvar.");
    }
  };

  const alternarDia = async (d) => {
    const novos = dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d];
    if (!novos.length) {
      toast("Escolha pelo menos um dia da semana.");
      return;
    }
    const antes = dias;
    setDiasLocal(novos);
    try {
      await post("/api/automacoes", { dicasDias: novos });
    } catch (err) {
      setDiasLocal(antes);
      toast(err.message || "Não foi possível salvar.");
    }
  };

  const salvarDica = async ({ id, ...campos }) => {
    if (await guardar(id ? "editar" : "criar", { id, ...campos }, id ? "Dica atualizada." : "Dica criada.")) setEditando(null);
  };
  const pausar = async (d) => {
    if (await guardar("editar", { id: d.id, ativa: !d.ativa }, d.ativa ? "Dica pausada: não será mais enviada." : "Dica reativada.")) setEditando(null);
  };
  const apagar = async (d) => {
    if (await guardar("apagar", { id: d.id }, "Dica apagada.")) setEditando(null);
  };

  const semPerfil = data ? Math.max(data.semNivel, data.semObjetivo) : 0;
  const visiveis = data ? filtrarPorAssunto(data.dicas, assunto) : [];

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="dicas-alunos">
      <NoCampo><BotaoVoltar onClick={() => navigate("/treinador/comunicar")} sobreCampo>Comunicar</BotaoVoltar></NoCampo>
      <Titulo>Dicas para alunos</Titulo>
      <div className="text-[0.8125rem] text-muted mt-0.5 leading-relaxed">Suas dicas, entregues nos dias que você escolher, para o nível e o objetivo de cada aluno.</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <Card className="!p-4 mt-4" data-testid="dicas-envio">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[0.9375rem]">Enviar dicas aos alunos</div>
                <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">{ligado ? "Cada aluno recebe uma dica por dia marcado, às 9h." : "Desligado: ninguém recebe aviso, mas os alunos já leem as dicas em Conta."}</div>
              </div>
              <Interruptor ligado={!!ligado} rotulo="Enviar dicas aos alunos" onChange={alternarEnvio} />
            </div>
            {ligado && (
              <div className="flex justify-between gap-1 mt-3" role="group" aria-label="Dias da semana em que as dicas saem">
                {DIAS_SEMANA.map(([d, curto, nome]) => (
                  <button key={d} type="button" aria-pressed={dias.includes(d)} aria-label={nome} onClick={() => alternarDia(d)} className={`w-11 h-11 flex-shrink-0 rounded-[12px] border-[1.5px] text-[0.75rem] font-extrabold ${dias.includes(d) ? "bg-green border-green text-onGreen" : "border-line text-muted bg-surface"}`}>
                    {curto}
                  </button>
                ))}
              </div>
            )}
          </Card>

          {semPerfil > 0 && data.dicas.some((d) => d.niveis.length || d.objetivos.length) && (
            <div className="text-[0.75rem] text-muted mt-3 leading-relaxed" data-testid="dicas-sem-perfil">
              {semPerfil} de {data.alunosAtivos} alunos estão sem nível ou objetivo na ficha: eles só recebem dicas para todos. Preencha em Editar dados, na ficha do aluno.
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 mt-3">
            <PrimaryButton className="!mt-0" onClick={() => setEditando({})} data-testid="nova-dica">Nova dica</PrimaryButton>
            <OutlineButton className="!mt-0" onClick={() => setSugestoes(true)} data-testid="abrir-sugestoes">Sugestões prontas</OutlineButton>
          </div>

          <div className="f-secao mt-5 mb-2"><h2>Suas dicas · {data.dicas.length}</h2></div>
          <FiltroAssunto dicas={data.dicas} valor={assunto} onChange={(v) => { setAssunto(v); setQtd(PASSO_LISTA); }} />
          {data.dicas.length ? (
            <>
            <Card className="!py-1 divide-y divide-line mt-2" data-testid="lista-dicas">
              {visiveis.slice(0, qtd).map((d) => (
                <button key={d.id} onClick={() => setEditando(d)} className={`w-full min-h-[64px] py-3 text-left flex items-center gap-3 toque ${d.ativa ? "" : "opacity-60"}`} aria-label={`Editar a dica ${d.titulo}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-[0.9375rem] leading-tight">{d.titulo}</span>
                    <span className="block text-[0.75rem] text-muted mt-0.5">{rotuloCategoria(d.categoria)} · {publicoDaDica(d)} · {alunosDaDica(d.alcance)}</span>
                  </span>
                  {!d.ativa && <span className="text-[0.6875rem] font-extrabold text-muted bg-surface2 px-2 py-1 rounded-[8px] flex-shrink-0">Pausada</span>}
                </button>
              ))}
            </Card>
            <MaisItens restantes={visiveis.length - qtd} passo={PASSO_LISTA} onMais={() => setQtd((q) => q + PASSO_LISTA)} />
            </>
          ) : (
            <EmptyState icon={IconBolt} title="Nenhuma dica ainda" description="Comece pelas sugestões prontas ou escreva a sua. Quando ligar o envio, cada aluno recebe a dica certa nos dias que você marcar." />
          )}
        </>
      )}

      {editando && <EditorDica dica={editando} onClose={() => setEditando(null)} onSalvar={salvarDica} onPausar={pausar} onApagar={apagar} />}
      {sugestoes && data && <Sugestoes modelos={data.modelos} onClose={() => setSugestoes(false)} onAdicionar={(chaves) => guardar("modelos", { modelos: chaves }, chaves.length > 1 ? `${chaves.length} dicas adicionadas à sua lista.` : "Dica adicionada à sua lista.")} />}
    </div>
  );
}
