import React from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { useChecklist } from "../../hooks/useData";
import { useFila } from "../../hooks/useFila";
import { useAcoesDaFila } from "../../components/fila/useAcoesDaFila";
import CartaoDecisao from "../../components/fila/CartaoDecisao";
import FolhaFila from "../../components/fila/FolhaFila";
import { horaDe } from "../../lib/agendaUi";

const MARCAS = 12;

// "Hoje" executa, não indexa: uma decisão por vez, na ordem em que pede o personal (quem chegou vem primeiro). A fila inteira,
// com o filtro por tipo de aluno, abre em "Ver fila". A busca de função e os avisos ficam no topo (TopBar).
export default function Inicio() {
  const { atencao, treinador } = useOutletContext();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const vendoFila = params.get("fila") === "1";
  const verFila = (abrir) => setParams(abrir ? { fila: "1" } : {}, { replace: true });
  const fila = useFila(atencao);
  const acoes = useAcoesDaFila({ fila, atencao });
  const rCheck = useChecklist();
  const check = rCheck.data;
  const carregando = fila.carregando || (rCheck.loading && check == null);

  // Primeiros passos: os cinco trabalhos do personal, um por vez, enquanto a conta é nova. Cada um abre a casa real da função
  // e se marca sozinho quando ela é usada (o servidor confere o que já existe; nada é marcado à mão).
  const semAluno = !(check?.alunos > 0);
  const passos = !check
    ? []
    : [
        { feito: !!check.treinoAtribuido, titulo: semAluno ? "Atender e treinar: cadastre um aluno e atribua um treino" : "Atender e treinar: atribua um treino", ir: semAluno ? "/treinador/alunos/novo" : "/treinador/treinos" },
        { feito: !!check.avaliacao, titulo: "Avaliar e evoluir: faça uma avaliação", ir: semAluno ? "/treinador/avaliacao-avulsa" : "/treinador/alunos" },
        { feito: !!check.video, titulo: "Comunicar e reter: grave um vídeo para o aluno", ir: "/treinador/mensagens?aba=enviar&formato=video" },
        { feito: !!check.cobranca, titulo: check.pix ? "Vender e cobrar: registre uma cobrança" : "Vender e cobrar: cadastre o Pix e registre uma cobrança", ir: check.pix ? "/treinador/financeiro" : "/treinador/financeiro#pix" },
        { feito: !!check.identidade, titulo: "Configurar: escolha a cor da sua marca", ir: "/treinador/perfil" },
      ];
  const proximoPasso = passos.find((p) => !p.feito);

  const atual = fila.itens[0] || null;
  // Quem chegou e não está no cartão (ficou para depois, ou chegou outro antes) continua à vista no rodapé.
  const esperando = fila.itens.slice(1).find((d) => d.classe === "chegou" && d.motivo === "Chegou");
  // A linha do rodapé mostra o que vem depois do que já está no cartão.
  const aSeguir = fila.eventos.find((e) => Date.parse(e.quando) >= fila.agoraMs - 30 * 60000 && atual?.id !== `proximo:${e.id}` && !(atual?.classe === "chegou" && atual.alunoId === e.alunoId));
  const { posicao, total, resolvidos } = fila.progresso;
  const cheias = total > MARCAS ? Math.round(((resolvidos + 1) / total) * MARCAS) : resolvidos + 1;

  return (
    <div className="hoje px-3.5 pt-1 pb-2 page-enter flex flex-col gap-1.5" data-testid="hoje">
      {carregando ? (
        <div aria-busy="true" aria-label="Carregando" className="flex-1 flex">
          <div className="flex-1 min-h-[300px] mt-11 chanfro c16 bg-superficie animate-pulse" />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {atual && <span className="text-apoio text-texto-2 tabular-nums" data-testid="fila-contador">{posicao} de {total}</span>}
            <span className="flex-1 flex gap-[3px]" aria-hidden="true">
              {atual && Array.from({ length: Math.min(total, MARCAS) }, (_, i) => <span key={i} className={`fila-marca ${i < cheias ? "cheia" : ""}`} />)}
            </span>
            <button type="button" onClick={() => verFila(true)} data-testid="ver-fila" className="min-h-[44px] px-1 text-apoio font-bold toque">Ver fila</button>
          </div>

          {fila.erro && (
            <div role="alert" className="chanfro c9 bg-superficie px-3 py-2 flex items-center gap-3 text-apoio">
              <span className="flex-1 min-w-0 fila-tom-erro font-bold">Não consegui conferir tudo agora.</span>
              <button type="button" onClick={() => fila.recarregar().catch(() => {})} className="min-h-[44px] font-bold underline underline-offset-4">Tentar de novo</button>
            </div>
          )}

          {atual ? (
            <CartaoDecisao key={atual.id} d={atual} onExecutar={acoes.executar} onAdiar={acoes.adiar} onConversou={acoes.conversou} ocupado={acoes.ocupado} />
          ) : (
            !fila.erro && (
              <section className="chanfro c16 bg-superficie px-4 py-5 flex flex-col gap-2.5" data-testid="fila-zerada">
                <h1 className="text-secao font-bold">{resolvidos > 0 ? "Fila zerada" : "Nada esperando você agora"}</h1>
                <p className="text-corpo leading-snug">Quando um aluno tocar em “Cheguei”, a decisão aparece aqui na hora.</p>
                {proximoPasso && (
                  <button type="button" onClick={() => navigate(proximoPasso.ir)} className="chanfro c9 bg-superficie-2 min-h-[56px] px-3 py-2 text-left toque" data-testid="comece-por-aqui">
                    <span className="block text-legenda font-bold text-marca-texto">Comece por aqui · {passos.filter((p) => p.feito).length} de {passos.length}</span>
                    <span className="block text-corpo font-bold">{proximoPasso.titulo}</span>
                  </button>
                )}
              </section>
            )
          )}

          <div className="mt-auto pt-1 flex-shrink-0">
            {esperando ? (
              <button type="button" onClick={() => fila.trazer(esperando.id)} className="w-full min-h-[44px] text-left text-legenda font-bold truncate toque" data-testid="tambem-chegou">
                {esperando.nome} {atual?.classe === "chegou" ? "também chegou" : "está esperando na academia"}
              </button>
            ) : (
              <button type="button" onClick={() => navigate(aSeguir ? aSeguir.destino : "/treinador/agenda")} className="w-full min-h-[44px] text-left text-legenda text-texto-2 truncate toque" data-testid="a-seguir">
                {aSeguir ? (
                  <>
                    <b className="text-texto tabular-nums">{horaDe(aSeguir.quando)}</b> {aSeguir.nome || aSeguir.titulo}, a seguir na agenda
                  </>
                ) : (
                  "Nada mais na agenda de hoje"
                )}
              </button>
            )}
          </div>
        </>
      )}

      {vendoFila && !carregando && (
        <FolhaFila
          itens={fila.itens}
          atencao={atencao}
          ajustes={fila.ajustes}
          treinador={treinador}
          passos={passos}
          onEscolher={(id) => {
            fila.trazer(id);
            verFila(false);
          }}
          onClose={() => verFila(false)}
        />
      )}
      {acoes.folha}
    </div>
  );
}
