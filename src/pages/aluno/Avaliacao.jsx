import React, { useState } from "react";
import { Titulo, AbasCampo } from "../../components/Campo";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { usePeriodos, useDesempenhoCorrida } from "../../hooks/useData";
import DesempenhoCorrida from "../../components/DesempenhoCorrida";
import CurvaPeso from "../../components/CurvaPeso";
import { Recolhe, SectionLabel, Spinner, EmptyState, ErrorState, BotaoPequeno, ListaLinhas, LinhaLink } from "../../components/ui";
import ProgressaoTreino from "../../components/ProgressaoTreino";
import HistoricoTreino from "../../components/HistoricoTreino";
import EvolucaoFotos from "../../components/EvolucaoFotos";
import AvaliacoesFisicas from "../../components/AvaliacoesFisicas";
import Conquistas from "../../components/Conquistas";
import RelatoriosAluno from "../../components/RelatorioViews";
import ProvaProgresso from "../../components/ProvaProgresso";
import PainelTestes from "../../components/treino/ResultadosTestes";
import { AneisSemana } from "../../components/InicioAluno";
import JornadaAluno from "../../components/JornadaAluno";
import JornadaVisivel from "../../components/JornadaVisivel";
import { useResultadosEnviados } from "../../hooks/useResultados";
import { IconTrend, IconReport, IconVideo } from "../../icons";

// Medida ainda não registrada aparece como "—", nunca "NaN" nem "kg" solto.
const med = (v, unit) => (v == null ? "—" : `${v}${unit}`);

const METRICS = [
  { key: "peso", label: "Peso", unit: "kg", lowerBetter: true },
  { key: "cintura", label: "Cintura", unit: "cm", lowerBetter: true },
  { key: "gordura", label: "% Gordura", unit: "%", lowerBetter: true },
  { key: "engajamento", label: "Engajamento", unit: "%", lowerBetter: false },
];

// Evolução em quatro abas (D3): Progresso, Corpo (com Avaliações, Testes e Relatórios como seções), Treinos (com a Corrida, só para quem corre) e Conquistas.
// Links antigos (?aba=avaliacoes|testes|relatorios|corrida) abrem a aba nova já com a seção aberta.
const ABAS = [
  ["progresso", "Progresso"],
  ["corpo", "Corpo"],
  ["treinos", "Treinos"],
  ["conquistas", "Conquistas"],
];
const ABA_ANTIGA = { avaliacoes: "corpo", testes: "corpo", relatorios: "corpo", corrida: "treinos" };
const SECOES = ["avaliacoes", "testes", "relatorios"];

export default function Avaliacao() {
  const { aluno } = useOutletContext();
  const navigate = useNavigate();
  const { data: desempenho } = useDesempenhoCorrida();
  const [params, setParams] = useSearchParams();
  const pedida = params.get("aba");
  const aba = ABAS.some(([v]) => v === pedida) ? pedida : ABA_ANTIGA[pedida] || (params.get("nova") ? "corpo" : "progresso");
  const [secao, setSecao] = useState(() => (SECOES.includes(pedida) ? pedida : params.get("nova") ? "avaliacoes" : null));
  const trocar = (v) => setParams(v === "progresso" ? {} : { aba: v }, { replace: true });
  const abrirAvaliacoes = () => { setSecao("avaliacoes"); trocar("corpo"); };
  const resultadosEnviados = useResultadosEnviados();
  const sec = (chave) => ({ aberto: secao === chave, onToggle: () => setSecao((s) => (s === chave ? null : chave)) });

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Evolução</Titulo>
      <AbasCampo abas={ABAS} valor={aba} onChange={trocar} rotulo="Evolução" />
      {aba === "progresso" && (
        <>
          {/* Saíram do Início (A1): a semana completa com a rotina e o check-in, e o próximo passo da jornada. */}
          <div className="mb-6"><AneisSemana aluno={aluno} emEvolucao /></div>
          <JornadaAluno />
          <JornadaVisivel quem="aluno" className="mb-5" />
          <ProvaProgresso alunoId={aluno.id} modo="aluno" onRegistrar={abrirAvaliacoes} />
          <ListaLinhas className="mt-5">
            {resultadosEnviados && <LinhaLink icon={IconReport} titulo="Meu relatório de resultados" sub={`Aprovado pelo seu personal em ${new Date(resultadosEnviados.enviadoEm).toLocaleDateString("pt-BR")}`} onClick={() => navigate("/aluno/resultados")} data-testid="abrir-meus-resultados" />}
            <LinhaLink icon={IconVideo} titulo="Meus vídeos" sub="Vídeos de técnica que você mandou e a resposta do personal" onClick={() => navigate("/aluno/videos")} data-testid="abrir-meus-videos" />
          </ListaLinhas>
        </>
      )}
      {aba === "corpo" && (
        <>
          <EvolucaoCorpo aluno={aluno} irParaAvaliacoes={abrirAvaliacoes} />
          <Recolhe titulo="Avaliações" resumo="Você registra as suas e o personal comenta" {...sec("avaliacoes")} data-testid="evolucao-avaliacoes">
            <AvaliacoesFisicas modo="aluno" aluno={aluno} />
          </Recolhe>
          <Recolhe titulo="Testes físicos" resumo="Força, saltos, cardio e mobilidade" {...sec("testes")} data-testid="evolucao-testes">
            <PainelTestes modo="aluno" />
          </Recolhe>
          <Recolhe titulo="Relatórios" resumo="Semana de treino e comparação de avaliações" {...sec("relatorios")} data-testid="evolucao-relatorios">
            <RelatoriosAluno aluno={aluno} abaInicial={params.get("tipo") === "avaliacoes" ? "avaliacoes" : "semanal"} />
          </Recolhe>
        </>
      )}
      {aba === "treinos" && (
        <>
          <HistoricoTreino />
          <SectionLabel>Progressão de carga</SectionLabel>
          <ProgressaoTreino />
          {desempenho?.tem && (
            <Recolhe titulo="Corrida" resumo="Km por semana, ritmo, plano cumprido e melhores marcas" defaultAberto={pedida === "corrida"} data-testid="evolucao-corrida" className="mt-5">
              <DesempenhoCorrida />
            </Recolhe>
          )}
        </>
      )}
      {aba === "conquistas" && <Conquistas />}
    </div>
  );
}

function EvolucaoCorpo({ aluno, irParaAvaliacoes }) {
  const navigate = useNavigate();
  const { data: periodos, loading, error, reload } = usePeriodos(aluno.id);
  const [idx, setIdx] = useState(null);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size={22} color="rgb(var(--cor-marca))" />
      </div>
    );
  }

  if (!periodos?.length) {
    return (
      <div>
        <EvolucaoFotos modo="aluno" aluno={aluno} />
        {error && <ErrorState message={error} onRetry={reload} />}
        {!error && (
          <EmptyState
            icon={IconTrend}
            title="Sua evolução aparece aqui"
            description="Registre sua primeira avaliação (peso, altura e cintura levam 2 minutos) e acompanhe a mudança do seu corpo mês a mês. Seu treinador também pode registrar."
            acao={
              <div className="flex flex-col items-center gap-1">
                <button onClick={irParaAvaliacoes} className="mt-3 min-h-[44px] px-5 rounded-controle bg-marca text-sobre-marca text-apoio font-extrabold">
                  Registrar minha avaliação
                </button>
                <BotaoPequeno onClick={() => navigate("/aluno/checkin")}>
                  Fazer o balanço do mês
                </BotaoPequeno>
              </div>
            }
          />
        )}
      </div>
    );
  }

  const cur = periodos[idx ?? periodos.length - 1];
  const curIdx = idx ?? periodos.length - 1;
  const prev = periodos[curIdx - 1];
  const first = periodos[0];
  const comCurva = periodos.filter((p) => p.peso != null && p.createdAt && Number.isFinite(Date.parse(p.createdAt))).length >= 2;
  const pesoDelta = first?.peso != null && cur?.peso != null ? (cur.peso - first.peso).toFixed(1) : null;

  return (
    <div>
      {cur.peso != null && !comCurva ? (
        <div data-testid="peso-heroi">
          <div className="rotulo-atleta text-texto-2">Peso</div>
          <div className="flex items-end gap-3 mt-1.5 flex-wrap">
            <span className="numeral text-[4rem]">{cur.peso}<span className="text-numero-medio text-texto-2 font-bold ml-1.5">kg</span></span>
            {pesoDelta ? (
              <span className={`inline-flex items-center gap-1.5 h-7 px-2.5 mb-2 rounded-selo text-legenda font-extrabold ${(aluno.metaPesoKg != null ? Math.abs(cur.peso - Number(aluno.metaPesoKg)) <= Math.abs(first.peso - Number(aluno.metaPesoKg)) : Number(pesoDelta) <= 0) ? "bg-marca-fraca text-marca-texto" : "bg-erro-fill/15 text-erro"}`}>
                <span className="foco-ponto" aria-hidden="true" /> {Number(pesoDelta) > 0 ? "▲" : "▼"} {Math.abs(pesoDelta)} kg desde {first.label?.split(" ")[0]}
              </span>
            ) : null}
          </div>
          <div className="text-legenda text-texto-2 mt-1">Última medição em {cur.label} · índice geral {Math.round(cur.engajamento || 0)}</div>
        </div>
      ) : !comCurva ? (
        <div>
          <div className="rotulo-atleta text-texto-2">Evolução geral</div>
          <div className="numeral text-[3rem] mt-1.5">{Math.round(cur.engajamento || 0)}<span className="text-corpo text-texto-2 font-bold ml-1.5">índice</span></div>
          <div className="text-legenda text-texto-2 mt-1">Última medição em {cur.label}.</div>
        </div>
      ) : null}

      <CurvaPeso periodos={periodos} metaKg={aluno.metaPesoKg} />

      <div className="grid grid-cols-2 gap-2.5 mt-5">
        {METRICS.filter((m) => m.key !== "engajamento" && !(m.key === "peso" && comCurva)).map((m) => {
          const val = cur[m.key];
          let deltaEl = <div className="text-legenda font-bold mt-1 text-texto-2">Primeiro registro</div>;
          if (prev && val != null && prev[m.key] != null) {
            const diff = val - prev[m.key];
            const better = m.lowerBetter ? diff < 0 : diff > 0;
            const cls = Math.abs(diff) < 0.05 ? "text-texto-2" : better ? "text-marca-texto" : "text-erro";
            const arrow = diff > 0 ? "▲" : diff < 0 ? "▼" : "=";
            deltaEl = (
              <div className={`text-legenda font-bold mt-1 ${cls}`}>
                {arrow} {Math.abs(diff).toFixed(1)}
                {m.unit}
              </div>
            );
          }
          return (
            <div key={m.key} className="f-tile">
              <div className="l">{m.label}</div>
              <div className="numeral text-display">
                {val ?? "—"}
                <small className="text-apoio text-texto-2 font-bold ml-1">{m.unit}</small>
              </div>
              {deltaEl}
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <EvolucaoFotos modo="aluno" aluno={aluno} />
      </div>

      <SectionLabel>Comparar período</SectionLabel>
      <div className="flex gap-2 flex-wrap">
        {periodos.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setIdx(i)}
            className={`text-legenda font-bold px-3.5 py-2 rounded-controle border ${
              i === curIdx ? "bg-marca-fraca border-marca text-marca-texto" : "bg-superficie border-linha text-texto-2"
            }`}
          >
            {p.label?.split(" ")[0]}
          </button>
        ))}
      </div>

      <SectionLabel>Histórico de medições</SectionLabel>
      <div className="linhas">
        {periodos
          .slice()
          .reverse()
          .map((p) => (
            <div key={p.id} className="flex justify-between items-center py-3">
              <div>
                <div className="font-bold text-legenda">{p.label}</div>
                <div className="text-legenda text-texto-2 mt-0.5">
                  {med(p.peso, "kg")} · {med(p.cintura, "cm")} · {med(p.gordura, "%")} gordura
                </div>
              </div>
            </div>
          ))}
      </div>

      <SectionLabel>Relatórios</SectionLabel>
      <div className="space-y-2 mb-2">
        {periodos
          .slice()
          .reverse()
          .map((p) => (
            <button
              key={p.id}
              onClick={() => navigate(`/aluno/avaliacao/relatorio/${p.id}`)}
              className="w-full text-left flex items-center gap-3 bg-superficie rounded-cartao px-3.5 py-3"
            >
              <div className="w-9 h-9 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0">
                <IconReport size={16} duo />
              </div>
              <div className="flex-1">
                <div className="font-bold text-legenda">Relatório — {p.label}</div>
                <div className="text-legenda text-texto-2">Toque para abrir</div>
              </div>
            </button>
          ))}
      </div>
    </div>
  );
}
