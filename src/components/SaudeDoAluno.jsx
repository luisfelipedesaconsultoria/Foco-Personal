import React, { useState } from "react";
import { Chip, TextoDestacado } from "./ui";
import Interruptor from "./Interruptor";
import { useToast } from "./Toast";
import { REGIOES_CUIDADO, dataDaLiberacao } from "../lib/saude";

// Ficha de saúde do aluno, no perfil dele: o PAR-Q que ele respondeu, onde há cuidado e a liberação médica.
// O que o personal marca aqui vale em todo lugar (periodização, mobilidade e alongamento, métodos, testes e Atenção).
//   saude      o que o servidor devolve (regioes, liberacao, parq, exigeLiberacao, sugestoes)
//   anamnese   detalhes do termo (data e observações do aluno); não existe na demonstração
//   salvar     grava e recarrega (useSaude)
export default function SaudeDoAluno({ saude, anamnese, salvar }) {
  const toast = useToast();
  const [gravando, setGravando] = useState(false);

  const gravar = async (corpo, aviso) => {
    setGravando(true);
    try {
      await salvar(corpo);
      if (aviso) toast(aviso, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar agora.");
    } finally {
      setGravando(false);
    }
  };

  const alternarRegiao = (chave) => gravar({ regioes: saude.regioes.includes(chave) ? saude.regioes.filter((r) => r !== chave) : [...saude.regioes, chave] });
  const precisaLiberacao = saude.parq === "alerta" || !!saude.liberacao;

  return (
    <div data-testid="ficha-saude">
      <div className="text-[0.78125rem] font-bold" style={{ color: saude.parq === "alerta" ? "rgb(var(--c-atencao-texto))" : "rgb(var(--c-marca))" }}>
        {saude.parq === "alerta" ? "Atenção: respondeu SIM em alguma pergunta do PAR-Q" : saude.parq === "sem_alerta" ? "PAR-Q sem alertas" : "PAR-Q ainda não respondido"}
      </div>
      {saude.parq === "sem_resposta" && <TextoDestacado compacto className="mt-1" texto={"O aluno ainda não respondeu o questionário de saúde nem aceitou o termo. Ele só entra no app depois disso."} />}
      {anamnese?.respondida && (
        <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
          Termo aceito em {new Date(anamnese.respondidoEm).toLocaleDateString("pt-BR")}.
          {anamnese.observacoes && <span className="text-ink"> Observações do aluno: “{anamnese.observacoes}”</span>}
        </div>
      )}

      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-4">Cuidados do aluno</div>
      <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Marque uma vez: vale na periodização, na mobilidade e no alongamento, nos métodos e nos testes.</div>
      <div className="flex flex-wrap gap-2 mt-2">
        {REGIOES_CUIDADO.map(([v, r]) => (
          <Chip key={v} ativo={saude.regioes.includes(v)} disabled={gravando} onClick={() => alternarRegiao(v)} data-testid={`cuidado-${v}`}>{r}</Chip>
        ))}
      </div>

      {saude.sugestoes.map((s) => (
        <div key={s.regiao} className="mt-3 rounded-[12px] p-3 bg-surface2" data-testid={`sugestao-${s.regiao}`}>
          <div className="text-[0.8125rem] leading-relaxed">Relatou dor no <b>{s.rotulo}</b> em {s.vezes} treinos recentes. Incluir nos cuidados?</div>
          <div className="flex gap-2 mt-2">
            <button type="button" disabled={gravando} onClick={() => gravar({ regioes: [...saude.regioes, s.regiao] }, `Cuidado com ${s.rotulo} incluído.`)} className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen text-[0.8125rem] font-bold disabled:opacity-50">Incluir</button>
            <button type="button" disabled={gravando} onClick={() => gravar({ dispensar: s.regiao })} className="min-h-[44px] px-4 rounded-[12px] border-[1.5px] border-line text-muted text-[0.8125rem] font-bold disabled:opacity-50">Ignorar</button>
          </div>
        </div>
      ))}

      {precisaLiberacao && (
        <div className="mt-4 pt-3 border-t border-line flex items-start justify-between gap-4" data-testid="liberacao-medica">
          <div className="min-w-0">
            <div className="font-bold text-[0.875rem]">Liberação médica registrada</div>
            <div className="text-[0.75rem] text-muted mt-0.5 leading-relaxed">
              {saude.liberacao ? `Registrada em ${dataDaLiberacao(saude.liberacao.em)}.` : "Com alerta no PAR-Q, o questionário orienta ter a liberação do médico antes de intensificar o treino."}
            </div>
          </div>
          <Interruptor ligado={!!saude.liberacao} desabilitado={gravando} rotulo="Liberação médica registrada" onChange={() => gravar({ liberacao: { registrada: !saude.liberacao } })} />
        </div>
      )}
    </div>
  );
}
