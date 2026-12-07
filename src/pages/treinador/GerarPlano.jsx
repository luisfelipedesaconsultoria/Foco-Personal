import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useAlunos, useRecomendacao, useSemanasDoModelo, useTreinosTemplates, useTreinoAtribuido, useExercicios, useApiPost } from "../../hooks/useData";
import { Card, Chip, PrimaryButton, OutlineButton, Spinner, SectionLabel } from "../../components/ui";
import { useToast } from "../../components/Toast";
import CartaoModelo from "../../components/periodizacao/CartaoModelo";
import GradeSemanas from "../../components/periodizacao/GradeSemanas";
import ProgramaBuilder from "../../components/ProgramaBuilder";
import { suave } from "../../lib/tema";
import { IconChevronLeft, IconBlocks, IconCheck } from "../../icons";

const MARCA = "rgb(var(--c-marca))";
const OBJETIVOS = [["hipertrofia", "Ganhar massa"], ["forca", "Ficar mais forte"], ["emagrecimento", "Emagrecer"], ["condicionamento", "Condicionamento"], ["saude", "Saúde e longevidade"]];
const NIVEIS = [["iniciante", "Iniciante"], ["intermediario", "Intermediário"], ["avancado", "Avançado"]];
const LOCAIS = [["academia", "Academia completa"], ["maquinas", "Só máquinas"], ["casa", "Em casa"]];
const RESTRICOES = [["joelho", "Joelho"], ["lombar", "Lombar"], ["ombro", "Ombro"]];
const PASSOS = ["Perfil", "Sugestão", "Semanas"];

function Passos({ atual }) {
  return (
    <div className="flex items-center gap-2 mb-5" aria-label={`Passo ${atual} de 3`}>
      {PASSOS.map((p, i) => (
        <div key={p} className="flex-1">
          <div className="h-1.5 rounded-full" style={{ background: i + 1 <= atual ? MARCA : "rgb(var(--c-line))" }} />
          <div className={`text-[0.6875rem] font-extrabold tracking-wider uppercase mt-1.5 ${i + 1 === atual ? "text-greenText" : "text-muted"}`}>{p}</div>
        </div>
      ))}
    </div>
  );
}

const Grupo = ({ titulo, children }) => (
  <div className="mt-5">
    <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-2">{titulo}</div>
    <div className="fileira flex-wrap gap-2">{children}</div>
  </div>
);

// Assistente de periodização: perfil do aluno -> periodização indicada (com a explicação) e treinos da biblioteca que
// combinam -> semanas editáveis -> atribuir. Tudo pode ser mudado; o que o assistente faz é poupar os cliques.
// Com ?editar=1 abre direto nas semanas da periodização que o aluno já tem.
export default function GerarPlano() {
  const { alunoId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const post = useApiPost();
  const { data: alunos, loading: carregandoAlunos } = useAlunos();
  const { data: templates } = useTreinosTemplates();
  const { data: exercicios } = useExercicios();
  const { data: atual, loading: carregandoTreino } = useTreinoAtribuido(alunoId);
  const recomendar = useRecomendacao();
  const semanasDoModelo = useSemanasDoModelo();
  const aluno = (alunos || []).find((a) => a.id === alunoId);
  const perAtual = atual?.programa?.periodizacao || null;
  const editar = params.get("editar") === "1";

  const [passo, setPasso] = useState(1);
  const [perfil, setPerfil] = useState({ objetivo: "hipertrofia", nivel: "intermediario", dias: 3, local: "academia", restricoes: [], pausa: false });
  const [buscando, setBuscando] = useState(false);
  const [rec, setRec] = useState(null);
  const [modelo, setModelo] = useState(null);
  const [semanas, setSemanas] = useState([]);
  const [treinoSel, setTreinoSel] = useState(null);
  const [ajuste, setAjuste] = useState("automatico");
  const [sessoes, setSessoes] = useState(3);
  const [reiniciar, setReiniciar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [builder, setBuilder] = useState(false);
  const iniciou = useRef(false);

  // O nível do aluno já vem preenchido.
  useEffect(() => {
    if (aluno?.nivel && NIVEIS.some(([v]) => v === aluno.nivel)) setPerfil((p) => ({ ...p, nivel: aluno.nivel }));
  }, [aluno?.nivel]);

  // Modo editar: abre nas semanas que o aluno já tem.
  useEffect(() => {
    if (!editar || iniciou.current || carregandoTreino || !perAtual?.semanas) return;
    iniciou.current = true;
    setModelo({ chave: perAtual.modelo, nome: perAtual.nome, resumo: perAtual.explicacao, paraQuem: perAtual.paraQuem, evidencia: perAtual.evidencia });
    setSemanas(perAtual.semanas);
    setAjuste(perAtual.ajuste || "automatico");
    setSessoes(perAtual.sessoesPorSemana || atual?.programa?.dias?.length || 3);
    setTreinoSel("atual");
    setPasso(3);
  }, [editar, carregandoTreino, perAtual, atual]);

  const mudarPerfil = (patch) => setPerfil((p) => ({ ...p, ...patch }));
  const alternar = (lista, v) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

  const verSugestao = async () => {
    setBuscando(true);
    try {
      const r = await recomendar({ ...perfil, idade: aluno?.idade || undefined });
      setRec(r);
      setModelo(r.modelo);
      setSemanas(r.semanas);
      setSessoes(perfil.dias);
      setTreinoSel(r.treinos?.[0]?.id || (atual?.programa?.dias?.length ? "atual" : null));
      setPasso(2);
    } catch (err) {
      toast(err.message || "Não consegui montar a sugestão agora. Tente de novo.");
    } finally {
      setBuscando(false);
    }
  };

  const trocarModelo = async (m, n) => {
    setBuscando(true);
    try {
      const lista = await semanasDoModelo(m.chave, n || m.semanasPadrao);
      setModelo(m);
      setSemanas(lista);
    } catch (err) {
      toast(err.message || "Não foi possível carregar essa periodização.");
    } finally {
      setBuscando(false);
    }
  };

  const opcoesModelos = useMemo(() => (rec ? [rec.modelo, ...(rec.alternativas || [])] : []), [rec]);
  const tpl = (templates || []).find((t) => t.id === treinoSel) || null;
  const usandoAtual = treinoSel === "atual" && !!atual?.programa?.dias?.length;
  const periodizacao = modelo ? { modelo: modelo.chave, nome: modelo.nome, semanas, ajuste, sessoesPorSemana: sessoes, ...(reiniciar ? { inicio: new Date().toISOString() } : {}) } : null;

  const atribuir = async () => {
    if (!periodizacao || (!tpl && !usandoAtual)) {
      toast("Escolha o treino que combina com a periodização.");
      return;
    }
    setSalvando(true);
    try {
      if (usandoAtual) {
        await post("/api/treinos-atribuidos?acao=atualizar-programa", { alunoId, blocoNome: atual.blocoNome, descricao: atual.programa.descricao, semanasTotais: semanas.length, dias: atual.programa.dias, periodizacao });
        toast("Periodização atualizada. O aluno já vê a semana nova.", "ok");
      } else {
        await post("/api/treinos-atribuidos", { alunoId, blocoNome: tpl.nome, descricao: tpl.descricao, semanasTotais: semanas.length, dias: tpl.dias, templateId: tpl.id, periodizacao });
        toast(`Periodização atribuída${aluno ? ` a ${aluno.nome}` : ""}. Ela já aparece no app do aluno.`, "ok");
      }
      navigate(`/treinador/alunos/${alunoId}?aba=treino`);
    } catch (err) {
      toast(err.message || "Não foi possível atribuir agora.");
    } finally {
      setSalvando(false);
    }
  };

  const removerPeriodizacao = async () => {
    setSalvando(true);
    try {
      await post("/api/treinos-atribuidos?acao=atualizar-programa", { alunoId, blocoNome: atual.blocoNome, descricao: atual.programa.descricao, semanasTotais: atual.semanasTotais, dias: atual.programa.dias, periodizacao: null });
      toast("Periodização removida. Os treinos continuam como estão.", "ok");
      navigate(`/treinador/alunos/${alunoId}?aba=treino`);
    } catch (err) {
      toast(err.message || "Não foi possível remover agora.");
    } finally {
      setSalvando(false);
    }
  };

  if (carregandoAlunos || (editar && carregandoTreino)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={24} color={MARCA} />
      </div>
    );
  }
  if (!aluno) {
    return (
      <div className="px-[18px] pt-6">
        <div className="text-sm text-muted">Aluno não encontrado.</div>
      </div>
    );
  }

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <button onClick={() => (passo > 1 && !(editar && passo === 3) ? setPasso(passo - 1) : navigate(-1))} className="flex items-center gap-1 text-[0.75rem] text-muted mb-4 min-h-[44px]">
        <IconChevronLeft size={15} /> Voltar
      </button>

      <div className="flex items-center gap-2">
        <IconBlocks size={18} color={MARCA} />
        <div className="font-display text-[1.125rem] font-bold">Periodização · {aluno.nome}</div>
      </div>
      <div className="text-[0.75rem] text-muted mt-1 mb-5 leading-relaxed">
        Em poucos cliques o app sugere a periodização e os treinos. Você muda o que quiser. O aluno só vê o treino de cada semana, sem teoria.
      </div>

      <Passos atual={passo} />

      {passo === 1 && (
        <div>
          <Grupo titulo="Objetivo">
            {OBJETIVOS.map(([v, r]) => (
              <Chip key={v} ativo={perfil.objetivo === v} onClick={() => mudarPerfil({ objetivo: v })}>{r}</Chip>
            ))}
          </Grupo>
          <Grupo titulo="Nível">
            {NIVEIS.map(([v, r]) => (
              <Chip key={v} ativo={perfil.nivel === v} onClick={() => mudarPerfil({ nivel: v })}>{r}</Chip>
            ))}
          </Grupo>
          <Grupo titulo="Treinos por semana">
            {[2, 3, 4, 5, 6].map((n) => (
              <Chip key={n} ativo={perfil.dias === n} onClick={() => mudarPerfil({ dias: n })} aria-label={`${n} treinos por semana`}>{n}x</Chip>
            ))}
          </Grupo>
          <Grupo titulo="Onde treina">
            {LOCAIS.map(([v, r]) => (
              <Chip key={v} ativo={perfil.local === v} onClick={() => mudarPerfil({ local: v })}>{r}</Chip>
            ))}
          </Grupo>
          <Grupo titulo="Cuidados (opcional)">
            {RESTRICOES.map(([v, r]) => (
              <Chip key={v} ativo={perfil.restricoes.includes(v)} onClick={() => mudarPerfil({ restricoes: alternar(perfil.restricoes, v) })}>{r}</Chip>
            ))}
            <Chip ativo={perfil.pausa} onClick={() => mudarPerfil({ pausa: !perfil.pausa })}>Ficou parado há mais de 2 semanas</Chip>
          </Grupo>
          <PrimaryButton onClick={verSugestao} disabled={buscando} className="mt-7">
            {buscando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Ver a sugestão"}
          </PrimaryButton>
          {perAtual && !editar && <div className="text-[0.75rem] text-muted mt-3 text-center leading-relaxed">O aluno já tem a periodização “{perAtual.nome}”. Ao atribuir uma nova, ela substitui a atual.</div>}
        </div>
      )}

      {passo === 2 && rec && modelo && (
        <div>
          <CartaoModelo modelo={modelo} motivos={modelo.chave === rec.modelo.chave ? rec.motivos : null} destaque />

          {opcoesModelos.length > 1 && (
            <>
              <SectionLabel>Outras opções</SectionLabel>
              <div className="fileira" role="group" aria-label="Periodizações">
                {opcoesModelos.map((m) => (
                  <Chip key={m.chave} ativo={modelo.chave === m.chave} disabled={buscando} onClick={() => m.chave !== modelo.chave && trocarModelo(m)}>
                    {m.nome.split(" (")[0]}
                  </Chip>
                ))}
              </div>
            </>
          )}

          <SectionLabel>Treinos que combinam</SectionLabel>
          <div className="space-y-2" role="radiogroup" aria-label="Treinos">
            {atual?.programa?.dias?.length > 0 && (
              <button role="radio" aria-checked={treinoSel === "atual"} onClick={() => setTreinoSel("atual")} className="w-full text-left">
                <Card className="!p-3.5" style={treinoSel === "atual" ? { borderColor: suave(MARCA, 60) } : undefined}>
                  <div className="font-bold text-[0.875rem]">Manter os treinos atuais do aluno</div>
                  <div className="text-[0.75rem] text-muted mt-0.5">{atual.blocoNome} · {atual.programa.dias.length} {atual.programa.dias.length === 1 ? "treino" : "treinos"}. Só entra a periodização por cima.</div>
                </Card>
              </button>
            )}
            {(rec.treinos || []).map((t) => (
              <button key={t.id} role="radio" aria-checked={treinoSel === t.id} onClick={() => setTreinoSel(t.id)} className="w-full text-left">
                <Card className="!p-3.5" style={treinoSel === t.id ? { borderColor: suave(MARCA, 60) } : undefined}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-[0.875rem]">{t.nome}</div>
                    {treinoSel === t.id && <IconCheck size={16} color={MARCA} />}
                  </div>
                  <div className="text-[0.75rem] text-muted mt-0.5">{t.dias} {t.dias === 1 ? "treino" : "treinos"} por semana{t.porque?.length ? ` · ${t.porque.join(" · ")}` : ""}</div>
                </Card>
              </button>
            ))}
            {!rec.treinos?.length && !atual?.programa?.dias?.length && <div className="text-[0.8125rem] text-muted">Nenhum modelo combina bem. Monte os treinos do zero na tela seguinte.</div>}
          </div>

          <PrimaryButton onClick={atribuir} disabled={salvando || (!tpl && !usandoAtual)} className="mt-6">
            {salvando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : "Atribuir agora"}
          </PrimaryButton>
          <OutlineButton onClick={() => setPasso(3)}>Ajustar as semanas antes</OutlineButton>
        </div>
      )}

      {passo === 3 && modelo && (
        <div>
          {editar && <CartaoModelo modelo={modelo} />}
          {!editar && rec && modelo.semanasOpcoes?.length > 0 && (
            <Grupo titulo="Duração do ciclo">
              {modelo.semanasOpcoes.map((n) => (
                <Chip key={n} ativo={semanas.length === n} disabled={buscando} onClick={() => semanas.length !== n && trocarModelo(modelo, n)}>{n} semanas</Chip>
              ))}
            </Grupo>
          )}
          <SectionLabel>Semana a semana</SectionLabel>
          <div className="text-[0.75rem] text-muted leading-relaxed mb-3">Cada semana ajusta o treino-base: séries a mais ou a menos, faixa de repetições e esforço (quantas repetições o aluno deixa na reserva). Toque numa semana para editar.</div>
          <GradeSemanas semanas={semanas} onChange={setSemanas} />
          {!editar && (
            <button onClick={() => trocarModelo(modelo, semanas.length)} className="mt-3 min-h-[44px] text-[0.75rem] text-muted underline">Restaurar o modelo original</button>
          )}

          <SectionLabel>Treinos por semana</SectionLabel>
          <div className="fileira">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Chip key={n} ativo={sessoes === n} onClick={() => setSessoes(n)} aria-label={`${n} sessões por semana`}>{n}x</Chip>
            ))}
          </div>
          <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">A semana do ciclo avança quando o aluno cumpre a maior parte desses treinos. Quem falta fica na mesma semana, sem perder o ciclo.</div>

          <SectionLabel>Aumento de carga</SectionLabel>
          <div className="space-y-2" role="radiogroup" aria-label="Aumento de carga">
            {[["automatico", "Automático (recomendado)", "O aluno já vê a carga sugerida pelo desempenho dele. Reduzir e trocar por dor aparecem sempre para você."], ["aprovar", "Eu aprovo antes", "Aumentos de carga só aparecem para o aluno depois que você aprovar em “Ajustes da semana”."]].map(([v, t, d]) => (
              <button key={v} role="radio" aria-checked={ajuste === v} onClick={() => setAjuste(v)} className="w-full text-left">
                <Card className="!p-3.5" style={ajuste === v ? { borderColor: suave(MARCA, 60) } : undefined}>
                  <div className="font-bold text-[0.875rem]">{t}</div>
                  <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">{d}</div>
                </Card>
              </button>
            ))}
          </div>

          {editar && (
            <label className="flex items-center gap-2.5 mt-5 text-[0.8125rem] min-h-[44px]">
              <input type="checkbox" checked={reiniciar} onChange={(e) => setReiniciar(e.target.checked)} className="w-5 h-5" />
              Começar um novo ciclo agora (volta para a semana 1)
            </label>
          )}

          <PrimaryButton onClick={atribuir} disabled={salvando || (!tpl && !usandoAtual)} className="mt-6">
            {salvando ? <Spinner size={18} color="rgb(var(--c-on-marca))" /> : editar ? "Salvar periodização" : "Atribuir ao aluno"}
          </PrimaryButton>
          {(tpl || usandoAtual) && <OutlineButton onClick={() => setBuilder(true)}>Personalizar os treinos antes</OutlineButton>}
          {editar && <button onClick={removerPeriodizacao} disabled={salvando} className="mt-4 min-h-[44px] w-full text-[0.75rem] font-bold text-coral underline">Remover a periodização (os treinos ficam)</button>}
        </div>
      )}

      {builder && periodizacao && (
        <ProgramaBuilder
          key="personalizar"
          modo={usandoAtual ? "editar-atribuido" : "atribuir"}
          inicial={usandoAtual ? { nome: atual.blocoNome, descricao: atual.programa.descricao, semanasTotais: semanas.length, dias: atual.programa.dias } : tpl}
          templateId={usandoAtual ? undefined : tpl?.id}
          alunoId={alunoId}
          alunos={alunos}
          exercicios={exercicios}
          periodizacao={periodizacao}
          onClose={() => setBuilder(false)}
          onSaved={() => {
            setBuilder(false);
            navigate(`/treinador/alunos/${alunoId}?aba=treino`);
          }}
        />
      )}
    </div>
  );
}
