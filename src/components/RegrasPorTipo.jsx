import React, { useState } from "react";
import { useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { inputCls, Chip } from "./ui";
import { AVISOS_DO_ALUNO } from "../lib/regras";
import { TIPOS, ROTULOS, automacaoSeAplica } from "../lib/tipoAluno";

// Regras por tipo de aluno: o padrão do personal vale para todos; aqui ele escolhe, tipo a tipo, o que muda.
// Ordem de quem vale: exceção do aluno > regra do tipo > padrão do personal > padrão do app. Sem escolha, o tipo segue o padrão.
const valorDe = (v) => (v === true ? "true" : v === false ? "false" : "padrao");
const lerValor = (s) => (s === "padrao" ? null : s === "true");

function LinhaTres({ id, nome, apoio, valor, onChange, desabilitado }) {
  return (
    <div className="py-2.5 border-t border-linha first:border-t-0">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-apoio font-bold flex-1 min-w-0">{nome}</label>
        <select id={id} className={`${inputCls} !w-auto !min-h-[44px] !py-2 text-apoio`} disabled={desabilitado} value={valorDe(valor)} onChange={(e) => onChange(lerValor(e.target.value))}>
          <option value="padrao">Como no padrão</option>
          <option value="true">Ligado</option>
          <option value="false">Desligado</option>
        </select>
      </div>
      {apoio && <div className="text-legenda text-texto-2 mt-0.5 leading-snug">{apoio}</div>}
    </div>
  );
}

const APOIO = {
  presencial: "Aluno com horários marcados: presença, falta, reposição e mensalidade.",
  consultoria: "Aluno online: sessões e mensalidade. Falta e reposição só valem para uma aula avulsa que ele contratar.",
  avulso: "Aluno que compra aula ou pacote: sem mensalidade. Falta e reposição valem na aula contratada.",
};

export default function RegrasPorTipo({ treinador }) {
  const post = useApiPost();
  const toast = useToast();
  const [tipo, setTipo] = useState("presencial");
  const [, forcar] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const atual = treinador?.regras?.porTipo?.[tipo] || {};

  const enviar = async (corpo, aplicar, mensagem) => {
    setSalvando(true);
    try {
      await post("/api/config-treinador", { regras: { porTipo: { [tipo]: corpo } } });
      const regras = { ...(treinador.regras || {}) };
      const porTipo = { ...(regras.porTipo || {}) };
      const dele = { ...(porTipo[tipo] || {}) };
      aplicar(dele);
      if (Object.keys(dele).length) porTipo[tipo] = dele;
      else delete porTipo[tipo];
      if (Object.keys(porTipo).length) regras.porTipo = porTipo;
      else delete regras.porTipo;
      treinador.regras = regras;
      forcar((n) => n + 1);
      toast(mensagem, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };
  const gravarGrupo = (grupo, chave, v, nome) =>
    enviar({ [grupo]: { [chave]: v } }, (dele) => {
      const g = { ...(dele[grupo] || {}) };
      if (v === null) delete g[chave];
      else g[chave] = v;
      if (Object.keys(g).length) dele[grupo] = g;
      else delete dele[grupo];
    }, v === null ? `${nome}: ${ROTULOS[tipo].toLowerCase()} volta ao padrão.` : `${nome}: ${v ? "ligado" : "desligado"} para aluno ${ROTULOS[tipo].toLowerCase()}.`);
  const gravarGamificacao = (v) =>
    enviar({ gamificacao: v }, (dele) => { if (v === null) delete dele.gamificacao; else dele.gamificacao = v; }, v === null ? "Níveis e conquistas voltam ao padrão." : `Níveis e conquistas ${v ? "ligados" : "desligados"} para aluno ${ROTULOS[tipo].toLowerCase()}.`);

  const avisos = AVISOS_DO_ALUNO.filter((a) => automacaoSeAplica(tipo, a.id));
  const semAvisos = AVISOS_DO_ALUNO.filter((a) => !automacaoSeAplica(tipo, a.id));

  return (
    <div data-testid="regras-por-tipo">
      <div className="text-apoio text-texto-2 leading-relaxed">Escolha o tipo e o que muda só para ele. Onde não houver escolha, vale o padrão acima. A exceção de um aluno na ficha dele ainda vale mais.</div>
      <div className="flex gap-2 flex-wrap mt-3" role="group" aria-label="Tipo de aluno">
        {TIPOS.map((t) => <Chip key={t} ativo={tipo === t} onClick={() => setTipo(t)} data-testid={`regras-tipo-${t}`}>{ROTULOS[t]}</Chip>)}
      </div>
      <div className="text-legenda text-texto-2 mt-2 leading-snug">{APOIO[tipo]}</div>
      <div className="mt-2">
        {tipo !== "avulso" && <LinhaTres id={`pt-bloqueio-${tipo}`} nome="Pausar o treino por mensalidade em atraso" valor={atual.bloqueio?.ativo} desabilitado={salvando} onChange={(v) => gravarGrupo("bloqueio", "ativo", v, "Mensalidade em atraso")} />}
        <LinhaTres id={`pt-falta-${tipo}`} nome="Faltas e reposição" valor={atual.falta?.ativo} desabilitado={salvando} onChange={(v) => gravarGrupo("falta", "ativo", v, "Faltas e reposição")} />
        <LinhaTres id={`pt-gam-${tipo}`} nome="Níveis e conquistas" valor={atual.gamificacao} desabilitado={salvando} onChange={gravarGamificacao} />
        {avisos.map((a) => (
          <LinhaTres key={a.id} id={`pt-aviso-${tipo}-${a.id}`} nome={a.nome} valor={atual.automacoes?.[a.id]} desabilitado={salvando} onChange={(v) => gravarGrupo("automacoes", a.id, v, a.nome)} />
        ))}
      </div>
      {semAvisos.length > 0 && (
        <div className="text-legenda text-texto-2 mt-2 leading-snug" data-testid="avisos-nao-se-aplicam">
          Não se aplicam a aluno {ROTULOS[tipo].toLowerCase()}, por isso nunca saem para ele: {semAvisos.map((a) => a.nome.toLowerCase()).join(", ")}.
        </div>
      )}
    </div>
  );
}
