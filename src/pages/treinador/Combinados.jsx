import React, { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useApiPost } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, Chip } from "../../components/ui";
import Interruptor from "../../components/Interruptor";
import { IconChevronLeft, IconChevronRight } from "../../icons";
import { TOLERANCIAS, AVISO_HORAS, REPOR_DIAS, PADRAO_REGRAS, rotuloTolerancia, rotuloAviso, rotuloPrazo, resumoBloqueio, resumoFalta } from "../../lib/regras";

function Bloco({ titulo, resumo, ligado, onChange, rotulo, desabilitado, children }) {
  return (
    <Card className="mt-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="font-bold text-[0.9375rem]">{titulo}</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">{resumo}</div>
        </div>
        <Interruptor ligado={ligado} onChange={onChange} rotulo={rotulo} desabilitado={desabilitado} />
      </div>
      {ligado && children}
    </Card>
  );
}

function Opcoes({ rotulo, children }) {
  return (
    <div className="mt-4">
      <div className="text-[0.75rem] font-bold text-muted mb-2">{rotulo}</div>
      <div className="flex gap-2 flex-wrap" role="group" aria-label={rotulo}>{children}</div>
    </div>
  );
}

// Regras e combinados do personal: o padrão para todos os alunos. Cada aluno pode ter uma exceção na ficha dele.
export default function Combinados() {
  const navigate = useNavigate();
  const { treinador } = useOutletContext();
  const post = useApiPost();
  const toast = useToast();
  const base = treinador?.regras || PADRAO_REGRAS;
  const [bloqueio, setBloqueio] = useState({ ...PADRAO_REGRAS.bloqueio, ...(base.bloqueio || {}), toleranciaDias: treinador?.toleranciaAtrasoDias || 0 });
  const [falta, setFalta] = useState({ ...PADRAO_REGRAS.falta, ...(base.falta || {}) });
  const [gamificacao, setGamificacao] = useState(treinador?.gamificacao !== false);
  const [salvando, setSalvando] = useState(false);
  if (!treinador) return null;

  const salvar = async (corpo, aplicar, mensagem) => {
    setSalvando(true);
    try {
      await post("/api/config-treinador", corpo);
      aplicar();
      toast(mensagem, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };
  const guardar = (regras) => { treinador.regras = { ...(treinador.regras || {}), ...regras }; };

  const alternarBloqueio = () => {
    const ativo = !bloqueio.ativo;
    salvar({ regras: { bloqueio: { ativo } } }, () => { setBloqueio((b) => ({ ...b, ativo })); guardar({ bloqueio: { ...bloqueio, ativo } }); }, ativo ? "Bloqueio por atraso ligado." : "Bloqueio por atraso desligado. Ninguém perde o acesso por atraso.");
  };
  const escolherTolerancia = (dias) =>
    salvar({ toleranciaAtrasoDias: dias }, () => { setBloqueio((b) => ({ ...b, toleranciaDias: dias })); treinador.toleranciaAtrasoDias = dias; }, dias === 0 ? "O treino pausa no dia seguinte ao vencimento." : `O treino só pausa ${dias} dias depois do vencimento.`);

  const mudarFalta = (campos, mensagem) =>
    salvar({ regras: { falta: campos } }, () => { const novo = { ...falta, ...campos }; setFalta(novo); guardar({ falta: novo }); }, mensagem);

  const alternarGamificacao = () => {
    const novo = !gamificacao;
    salvar({ gamificacao: novo }, () => { setGamificacao(novo); treinador.gamificacao = novo; }, novo ? "Níveis e conquistas ligados." : "Níveis e conquistas desligados.");
  };

  return (
    <div className="px-[18px] pt-5 pb-8 page-enter">
      <button onClick={() => navigate("/treinador/mais")} className="min-h-[44px] -ml-1 pr-3 flex items-center gap-1 text-[0.8125rem] font-bold text-muted toque">
        <IconChevronLeft size={16} /> Mais
      </button>
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Regras e combinados</h1>
      <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">
        O app oferece as funções; você decide quais valem. Isto é o padrão para todos os seus alunos. Para um aluno específico, abra a ficha dele em <b>Combinados</b>.
      </div>

      <Bloco titulo="Mensalidade em atraso" resumo={resumoBloqueio(bloqueio)} ligado={bloqueio.ativo} onChange={alternarBloqueio} rotulo="Pausar o treino quando a mensalidade atrasar" desabilitado={salvando}>
        <Opcoes rotulo="Tolerância depois do vencimento">
          {TOLERANCIAS.map((d) => (
            <Chip key={d} ativo={bloqueio.toleranciaDias === d} disabled={salvando} onClick={() => escolherTolerancia(d)}>{rotuloTolerancia(d)}</Chip>
          ))}
        </Opcoes>
        <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">O aluno vê um aviso e, passada a tolerância, o treino fica pausado até você dar baixa. A trava vale no app e no servidor.</div>
      </Bloco>

      <Bloco titulo="Faltas e reposição" resumo={resumoFalta(falta)} ligado={falta.ativo} onChange={() => mudarFalta({ ativo: !falta.ativo }, falta.ativo ? "Faltas e reposição desligadas." : "Faltas e reposição ligadas.")} rotulo="Usar faltas e reposição" desabilitado={salvando}>
        <Opcoes rotulo="Quanto antes o aluno precisa avisar">
          {AVISO_HORAS.map((h) => (
            <Chip key={h} ativo={falta.avisoHoras === h} disabled={salvando} onClick={() => mudarFalta({ avisoHoras: h }, `Aviso ${rotuloAviso(h).toLowerCase()}.`)}>{rotuloAviso(h)}</Chip>
          ))}
        </Opcoes>
        <Opcoes rotulo="Prazo para repor a aula">
          {REPOR_DIAS.map((d) => (
            <Chip key={d} ativo={falta.reporDias === d} disabled={salvando} onClick={() => mudarFalta({ reporDias: d }, `Reposição em até ${d} dias.`)}>{rotuloPrazo(d)}</Chip>
          ))}
        </Opcoes>
        <Opcoes rotulo="Se o aluno avisar tarde ou faltar sem avisar">
          <Chip ativo={falta.semAviso === "perde"} disabled={salvando} onClick={() => mudarFalta({ semAviso: "perde" }, "Aviso tarde: a aula é considerada dada.")}>A aula é dada</Chip>
          <Chip ativo={falta.semAviso === "repoe"} disabled={salvando} onClick={() => mudarFalta({ semAviso: "repoe" }, "Aviso tarde: o aluno ainda pode repor.")}>Ainda pode repor</Chip>
        </Opcoes>
        <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">O aluno avisa pelo app, a aula vira reposição com prazo e você marca o novo horário. Em qualquer caso, você pode dar ou tirar a reposição de uma aula.</div>
      </Bloco>

      <Bloco titulo="Níveis, XP e conquistas" resumo={gamificacao ? "Mostra nível e medalhas no início do aluno" : "Desligado: só a semana e a sequência aparecem"} ligado={gamificacao} onChange={alternarGamificacao} rotulo="Níveis, XP e conquistas" desabilitado={salvando} />

      <Link to="/treinador/automacoes" className="block mt-3">
        <Card className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[0.9375rem]">Avisos automáticos</div>
            <div className="text-[0.75rem] text-muted mt-1">Lembretes de pagamento, check-in, resumo e mais. Também dá para ligar ou desligar por aluno.</div>
          </div>
          <IconChevronRight size={16} color="rgb(var(--c-muted))" />
        </Card>
      </Link>
    </div>
  );
}
