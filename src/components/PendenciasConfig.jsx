import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { SectionLabel, BotaoPequeno } from "./ui";
import Recomendadas, { useRecomendadasPendentes } from "./Recomendadas";
import { ativarPush } from "../lib/push";
import { IconChevronRight } from "../icons";
import { plural } from "../lib/format";


function Linha({ titulo, detalhe, onClick, ...rest }) {
  return (
    <button type="button" onClick={onClick} className="w-full flex items-center gap-3 min-h-[56px] text-left toque" {...rest}>
      <span className="flex-1 min-w-0">
        <span className="block text-corpo font-bold break-words">{titulo}</span>
        <span className="block text-legenda text-texto-2 mt-0.5">{detalhe}</span>
      </span>
      <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
    </button>
  );
}

// O que falta configurar para o sistema cuidar dos alunos (A5), dentro da Atenção:
//  - alunos ativos sem mensalidade (sem valor não há cobrança, lembrete nem bloqueio): uma linha por aluno, um toque abre a cobrança dele;
//  - aluno com o treino pausado e sem a sua chave Pix (ele só vê "combine com o treinador" e continua parado);
//  - avisos do celular desligados neste aparelho (ativar ou recusar de propósito, uma vez);
//  - os três ajustes recomendados que vêm desligados (lembrete do treino, quem sumiu, faltas e reposição).
// Os dois primeiros entram no selo da Atenção; os outros dois são sugestões e não contam.
// `parte`: "itens" (o que conta no selo, no alto da Atenção) ou "sugestoes" (no fim da tela).
export default function PendenciasConfig({ atencao, treinador, parte = "itens" }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { isDemo, firebaseUser } = useAuth();
  const [verTodos, setVerTodos] = useState(false);
  const chaveRecusa = `avisos:recusou:${firebaseUser?.uid || "demo"}`;
  const [recusou, setRecusou] = useState(() => window.localStorage.getItem(chaveRecusa) === "1");
  const [ativado, setAtivado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [ligouAgora, setLigouAgora] = useState(false);
  const recomendadas = useRecomendadasPendentes(treinador);
  const { semMensalidade = [], semPix = [] } = atencao;

  const ativar = async () => {
    setOcupado(true);
    try {
      if (!isDemo) await ativarPush();
      setAtivado(true);
      toast("Avisos ativados neste aparelho.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível ativar os avisos.");
    } finally {
      setOcupado(false);
    }
  };
  const recusar = () => {
    window.localStorage.setItem(chaveRecusa, "1");
    setRecusou(true);
  };

  const mostrarAvisos = treinador && !treinador.pushAtivo && !ativado && !recusou;
  const mostrarRecomendadas = recomendadas.length > 0 && !ligouAgora;
  const lista = verTodos ? semMensalidade : semMensalidade.slice(0, 3);
  const itens = parte === "itens";
  if (itens ? !semMensalidade.length && !semPix.length : !mostrarAvisos && !mostrarRecomendadas) return null;

  return (
    <div data-testid={itens ? "atencao-configuracao" : "atencao-sugestoes"}>
      {itens && semMensalidade.length > 0 && (
        <>
          <SectionLabel>{plural(semMensalidade.length, "aluno sem mensalidade definida", "alunos sem mensalidade definida")}</SectionLabel>
          <div className="divide-y divide-linha border-y border-linha" role="list" aria-label="Alunos sem mensalidade" data-testid="sem-mensalidade">
            {lista.map((a) => (
              <div key={a.id} role="listitem">
                <Linha titulo={a.nome} detalhe="Sem valor combinado não há cobrança nem lembrete. Toque para definir." onClick={() => navigate(`/treinador/alunos/${a.id}?aba=cobranca`)} />
              </div>
            ))}
          </div>
          {semMensalidade.length > 3 && (
            <button type="button" onClick={() => setVerTodos((v) => !v)} aria-expanded={verTodos} className="mt-1 w-full min-h-[44px] text-apoio font-bold text-marca-texto toque">
              {verTodos ? "Mostrar só os 3 primeiros" : `Ver os outros ${semMensalidade.length - 3}`}
            </button>
          )}
        </>
      )}

      {itens && semPix.length > 0 && (
        <>
          <SectionLabel>Cadastre sua chave Pix</SectionLabel>
          <div className="divide-y divide-linha border-y border-linha" data-testid="sem-pix">
            <Linha
              titulo={`${plural(semPix.length, "aluno está", "alunos estão")} com o treino pausado e não consegue pagar pelo app`}
              detalhe="Sem a sua chave Pix, ele só vê “combine com seu treinador” e continua parado. Toque para cadastrar."
              onClick={() => navigate("/treinador/financeiro#pix")}
            />
          </div>
        </>
      )}

      {!itens && (mostrarAvisos || mostrarRecomendadas) && (
        <>
          <SectionLabel>Sugestões para o sistema trabalhar por você</SectionLabel>
          <div className="divide-y divide-linha border-y border-linha">
            {mostrarAvisos && (
              <div className="py-3" data-testid="ativar-avisos-personal">
                <div className="text-corpo font-bold">Ative os avisos neste aparelho</div>
                <div className="text-legenda text-texto-2 leading-snug mt-0.5">Receba na hora quando um aluno chegar, avisar que vai faltar ou relatar dor.</div>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  <BotaoPequeno type="button" onClick={ativar} disabled={ocupado}>{ocupado ? "Ativando…" : "Ativar avisos"}</BotaoPequeno>
                  <BotaoPequeno type="button" onClick={recusar}  data-testid="recusar-avisos">Agora não</BotaoPequeno>
                </div>
              </div>
            )}
            {mostrarRecomendadas && <Recomendadas treinador={treinador} pendentes={recomendadas} aoLigar={() => setLigouAgora(true)} />}
          </div>
        </>
      )}
    </div>
  );
}
