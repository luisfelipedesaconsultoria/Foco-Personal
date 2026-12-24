import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { NoCampo, Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import BarraDePassos from "../../components/BarraDePassos";
import { Chip, ErrorState, ListaSkeleton, OutlineButton, PrimaryButton, inputCls } from "../../components/ui";
import { useToast } from "../../components/Toast";
import { useDiagnosticoAluno, useSalvarDiagnostico } from "../../hooks/useData";
import { PASSOS, progresso } from "../../lib/diagnostico";
import { hojeLocal } from "../../lib/format";

const vazio = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

// "Não tenho nada" vale sozinho: marcar um item solta o "nenhum" e marcar o "nenhum" solta os outros.
function alternarVarios(atual, v) {
  const lista = Array.isArray(atual) ? atual : [];
  if (v === "nenhum") return lista.includes("nenhum") ? [] : ["nenhum"];
  const sem = lista.filter((x) => x !== "nenhum");
  return sem.includes(v) ? sem.filter((x) => x !== v) : [...sem, v];
}

function Pergunta({ p, valor, onChange }) {
  return (
    <section className="mt-5" data-testid={`pergunta-${p.id}`}>
      <div className="font-display font-bold text-corpo leading-snug">{p.titulo}</div>
      {p.tipo === "texto" && (
        p.max > 150 ? (
          <textarea className={`${inputCls} resize-none mt-2`} rows={3} maxLength={p.max} value={valor || ""} placeholder={p.marcador} aria-label={p.titulo} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input className={`${inputCls} mt-2`} maxLength={p.max} value={valor || ""} placeholder={p.marcador} aria-label={p.titulo} onChange={(e) => onChange(e.target.value)} />
        )
      )}
      {p.tipo === "data" && <input type="date" className={`${inputCls} mt-2`} value={valor || ""} min={hojeLocal(14)} aria-label={p.titulo} onChange={(e) => onChange(e.target.value)} />}
      {(p.tipo === "um" || p.tipo === "varios") && (
        <div className="flex flex-wrap gap-2 mt-2.5" role="group" aria-label={p.titulo}>
          {p.opcoes.map(([v, r]) => {
            const ativo = p.tipo === "um" ? valor === v : (valor || []).includes(v);
            return (
              <Chip key={String(v)} ativo={ativo} className="!min-h-[44px] min-w-[44px]" onClick={() => onChange(p.tipo === "um" ? (ativo ? undefined : v) : alternarVarios(valor, v))}>
                {r}
              </Chip>
            );
          })}
        </div>
      )}
    </section>
  );
}

// Seu perfil de treino (diagnóstico): o aluno conta objetivo, experiência, rotina, saúde, esporte e recuperação em passos curtos.
// Tudo é opcional: o que ficar em branco o personal vê na hora de prescrever, com a alternativa que o sistema usou.
// Qualquer pergunta pode ser pulada e a pessoa volta a editar quando quiser (Conta > Meu perfil de treino).
export default function Diagnostico() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const primeira = params.get("primeira") === "1";
  const { data, loading, error, reload } = useDiagnosticoAluno();
  const salvar = useSalvarDiagnostico();
  const [passo, setPasso] = useState(1);
  const [respostas, setRespostas] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [carregado, setCarregado] = useState(false);

  // As respostas de antes voltam preenchidas (editar o diagnóstico).
  useEffect(() => {
    if (data && !carregado) {
      setRespostas(data.respostas || {});
      setCarregado(true);
    }
  }, [data, carregado]);

  const contexto = data ? data.contexto || null : null;
  // Passos que valem para esta pessoa (o de corrida só aparece para quem corre ou quer correr).
  const passos = useMemo(() => PASSOS.filter((p) => !p.quando || p.quando(respostas, contexto)), [respostas, contexto]);
  const atual = passos[Math.min(passo, passos.length) - 1];
  const perguntas = useMemo(() => atual.perguntas.filter((p) => !p.quando || p.quando(respostas, contexto)), [atual, respostas, contexto]);
  const { feitas, total } = progresso(respostas, contexto);
  const ultimo = passo >= passos.length;
  const sair = () => navigate(primeira ? "/aluno" : "/aluno/perfil", { replace: primeira });
  const mudar = (id) => (v) => setRespostas((r) => {
    const novo = { ...r };
    if (vazio(v)) delete novo[id];
    else novo[id] = v;
    if (id === "local" && v !== "casa") delete novo.equipamentos;
    if (id === "cuidados" && !(novo.cuidados || []).some((c) => c !== "nenhum")) delete novo.dorTexto;
    return novo;
  });

  const enviar = async () => {
    setSalvando(true);
    try {
      await salvar(respostas);
      toast(feitas ? "Obrigado! Seu personal já pode montar o seu treino." : "Tudo bem, você pode responder depois.", "ok");
      navigate("/aluno", { replace: true });
    } catch (err) {
      toast(err.message || "Não foi possível salvar agora. Tente de novo.");
      setSalvando(false);
    }
  };

  return (
    <div className="px-[18px] pt-4 pb-4 page-enter" data-testid="diagnostico-aluno">
      <NoCampo><BotaoVoltar onClick={sair} sobreCampo>{primeira ? "Responder depois" : "Conta"}</BotaoVoltar></NoCampo>
      <Titulo>Seu perfil de treino</Titulo>
      <div className="text-apoio text-texto-2 mt-0.5 leading-relaxed">{primeira ? "Dois minutos para seu personal montar um treino sob medida. " : "Atualize quando algo mudar. "}Pode pular qualquer pergunta.</div>

      {loading ? (
        <ListaSkeleton />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <div className="mt-5"><BarraDePassos passos={passos.map((p) => p.titulo.replace(/^Sua? /, "").replace(/^Seu /, ""))} atual={passo} className="mb-1" /></div>
          <div className="text-legenda text-texto-2 mt-3" data-testid="diagnostico-progresso">{feitas} de {total} perguntas respondidas</div>
          <div className="font-display font-bold text-numero-medio mt-4">{atual.titulo}</div>
          <div className="text-apoio text-texto-2 mt-0.5">{atual.dica}</div>
          {perguntas.map((p) => <Pergunta key={p.id} p={p} valor={respostas[p.id]} onChange={mudar(p.id)} />)}

          <div className="mt-7">
            {ultimo ? (
              <PrimaryButton onClick={enviar} disabled={salvando} data-testid="diagnostico-enviar">{salvando ? "Enviando…" : feitas ? "Enviar respostas" : "Concluir sem responder"}</PrimaryButton>
            ) : (
              <PrimaryButton onClick={() => setPasso(passo + 1)} data-testid="diagnostico-continuar">Continuar</PrimaryButton>
            )}
            {passo > 1 && <OutlineButton onClick={() => setPasso(passo - 1)}>Voltar</OutlineButton>}
            {primeira && passo === 1 && <OutlineButton onClick={sair} data-testid="diagnostico-depois">Responder depois</OutlineButton>}
          </div>
        </>
      )}
    </div>
  );
}
