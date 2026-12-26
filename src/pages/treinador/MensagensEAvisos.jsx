import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Titulo, NoCampo, AbasCampo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import { Chip, Card, OutlineButton } from "../../components/ui";
import { useAutomacoes, useCaixa, useRevisoesVideo } from "../../hooks/useData";
import Caixa from "./Caixa";
import Notificacao from "./Notificacao";
import Recados from "./Recados";
import DicasAlunos from "./DicasAlunos";
import PublicarRelatorio from "./PublicarRelatorio";

// Mensagens, vídeos e avisos (D2): uma casa, três segmentos. A regra vale no app inteiro:
//   chegou → Receber · vou mandar → Enviar · sai sozinho → Automático.
// Recado, Dica e Relatório são formatos do Enviar (não destinos). O WhatsApp é um canal escolhido dentro do compositor e sempre registra o contato.
const ABAS = [["receber", "Receber"], ["enviar", "Enviar"], ["automatico", "Automático"]];
const FORMATOS = [["aviso", "Aviso"], ["video", "Vídeo para o aluno"], ["dica", "Dica"], ["relatorio", "Relatório"]];

function Enviar() {
  const [params, setParams] = useSearchParams();
  const formato = FORMATOS.some(([k]) => k === params.get("formato")) ? params.get("formato") : "aviso";
  const escolher = (k) => setParams((p) => { const n = new URLSearchParams(p); n.set("formato", k); n.delete("novo"); return n; }, { replace: true });
  return (
    <div data-testid="enviar">
      <div className="text-apoio text-texto-2 mb-2">Escolha o formato. Para um aluno só, escolha também o canal.</div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-[18px] px-[18px] pb-1 mb-4" role="group" aria-label="Formato da mensagem">
        {FORMATOS.map(([k, rotulo]) => <Chip key={k} ativo={formato === k} onClick={() => escolher(k)} data-testid={`formato-${k}`}>{rotulo}</Chip>)}
      </div>
      {formato === "aviso" && <Notificacao />}
      {formato === "video" && <Recados />}
      {formato === "dica" && <DicasAlunos />}
      {formato === "relatorio" && <PublicarRelatorio />}
    </div>
  );
}

// O que sai sozinho mora em Regras e avisos automáticos; aqui só se vê quantos avisos estão ligados e se vai até lá.
function Automatico() {
  const navigate = useNavigate();
  const { data } = useAutomacoes();
  const regras = data?.regras || [];
  const ligados = regras.filter((r) => r.ativo).length;
  return (
    <div data-testid="automatico">
      <Card featured>
        <div className="font-bold text-corpo">O que sai sozinho</div>
        <p className="text-apoio text-texto-2 leading-relaxed mt-1">
          {regras.length ? `${ligados} de ${regras.length} avisos automáticos ligados${data?.sumiu?.ativo ? ", e a mensagem para quem some" : ""}.` : "Lembretes de treino, pagamento e check-in, no tempo certo, sem você precisar lembrar."}
        </p>
        <OutlineButton onClick={() => navigate("/treinador/regras?aba=avisos")} data-testid="abrir-regras">Abrir regras e avisos automáticos</OutlineButton>
      </Card>
    </div>
  );
}

export default function MensagensEAvisos() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const aba = ABAS.some(([k]) => k === params.get("aba")) ? params.get("aba") : "receber";
  const trocar = (k) => setParams(k === "receber" ? {} : { aba: k }, { replace: true });
  const { data: caixa } = useCaixa();
  const { data: revisoes } = useRevisoesVideo();
  // O que espera resposta (mensagens e vídeos para corrigir) aparece no próprio segmento Receber.
  const esperando = (caixa?.naoLidos || 0) + (revisoes || []).filter((r) => r.status === "pendente").length;
  const abas = ABAS.map(([k, r]) => [k, k === "receber" && esperando > 0 ? `${r} · ${esperando}` : r]);
  return (
    <div className="px-[18px] pt-5 pb-8 page-enter" data-testid="mensagens-e-avisos">
      <NoCampo><BotaoVoltar onClick={() => navigate("/treinador/negocio")} sobreCampo>Negócio</BotaoVoltar></NoCampo>
      <Titulo>Mensagens, vídeos e avisos</Titulo>
      <AbasCampo abas={abas} valor={aba} onChange={trocar} rotulo="Mensagens, vídeos e avisos" />
      <div className="mt-4">
        {aba === "receber" && <Caixa />}
        {aba === "enviar" && <Enviar />}
        {aba === "automatico" && <Automatico />}
      </div>
    </div>
  );
}
