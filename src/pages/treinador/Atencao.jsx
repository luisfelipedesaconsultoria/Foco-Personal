import React, { useState } from "react";
import { Titulo, NoCampo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAjustes, useRegistrarContato, useApiPost, useAssistente } from "../../hooks/useData";
import CartaoSugestao from "../../components/CartaoSugestao";
import ListaInteressados from "../../components/ListaInteressados";
import AprovarAluno from "../../components/AprovarAluno";
import { useAprovarAluno } from "../../hooks/useConvites";
import { useToast } from "../../components/Toast";
import { textoContato, textoSemRetorno, textoRetorno } from "../../lib/atencao";
import ListaAjustes from "../../components/periodizacao/ListaAjustes";
import { ReposicoesDoAluno, PedidosRemarcacao } from "../../components/Reposicao";
import TreinosParaRevisar from "../../components/TreinosParaRevisar";
import PendenciasConfig from "../../components/PendenciasConfig";
import CartaoRetencao from "../../components/CartaoRetencao";
import { Abas, EmptyState, ErrorState, Recolhe, SectionLabel, Spinner, TextoDestacado, BotaoPequeno } from "../../components/ui";
import { whatsappUrl, plural } from "../../lib/format";
import { IconChevronRight, IconCheck } from "../../icons";

const COR = { pagamento: "rgb(var(--cor-erro))", sumiu: "rgb(var(--cor-erro))", faltas: "rgb(var(--cor-erro))", queda: "rgb(var(--cor-atencao-texto))", reposicao: "rgb(var(--cor-roxo-texto))", sem_checkin: "rgb(var(--cor-atencao-texto))", saude: "rgb(var(--cor-atencao-texto))", ciclo: "rgb(var(--cor-atencao-texto))", checkin_diario: "rgb(var(--cor-atencao-texto))", sem_contato: "rgb(var(--cor-texto-2))", convite_parado: "rgb(var(--cor-atencao-texto))", sem_treino: "rgb(var(--cor-texto-2))" };

function Linha({ titulo, detalhe, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 min-h-[56px] text-left toque">
      <span className="flex-1 min-w-0">
        <span className="block text-corpo font-bold break-words">{titulo}</span>
        <span className="block text-legenda text-texto-2 mt-0.5 truncate">{detalhe}</span>
      </span>
      <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
    </button>
  );
}

// Atenção: uma pergunta só, "quem precisa de mim hoje?". Cada aluno com o motivo em uma frase e a mensagem pronta.
export default function Atencao() {
  const { atencao, treinador } = useOutletContext();
  const navigate = useNavigate();
  const registrarContato = useRegistrarContato();
  const post = useApiPost();
  const toast = useToast();
  const { data: aj, refetch: refetchAjustes } = useAjustes();
  const preparado = useAssistente();
  const { interessados: novosContatos = [], todosInteressados = [], marcarInteressado, itensAlunos, novidades, videos, carregando, cuidados = [], agirCuidado, aguardando = [], recarregarAlunos, chamados = [], retornos = [], remarcacoes = 0, revisoes = 0, semMensalidade = [], semPix = [] } = atencao;
  const decidirAluno = useAprovarAluno(recarregarAlunos);
  const [reposicao, setReposicao] = useState(null);
  const [verTodosAlunos, setVerTodosAlunos] = useState(false);
  const [verTodosCuidados, setVerTodosCuidados] = useState(false);
  const [recorte, setRecorte] = useState("todos");
  const itens = aj?.itens || [];
  const pendentes = itens.filter((i) => i.status === "pendente" || i.status === "aviso");
  const resolvidos = itens.filter((i) => i.status === "automatico" || i.status === "aprovado");
  const vazio = !carregando && !itensAlunos.length && !novidades && !videos && !pendentes.length && !cuidados.length && !novosContatos.length && !aguardando.length && !chamados.length && !retornos.length && !remarcacoes && !revisoes && !semMensalidade.length && !semPix.length;

  // Aluno sem treino que ainda não respondeu: um toque e ele recebe o aviso para responder o diagnóstico.
  const pedirDiagnostico = (a) =>
    post("/api/diagnostico", { acao: "pedir", alunoId: a.alunoId })
      .then(() => toast(`Pedido enviado a ${String(a.nome).split(" ")[0]}.`, "ok"))
      .catch((err) => toast(err.message || "Não foi possível pedir agora."));

  const recarregar = async () => {
    await refetchAjustes();
    atencao.refetch();
  };

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <Titulo>Atenção</Titulo>
      <NoCampo>
        <div className="text-apoio opacity-80 order-1 mt-0.5" data-testid="atencao-subtitulo">Retenção e pendências</div>
        <p className="frase !text-numero-medio order-2 mt-1 mb-1">{itensAlunos.length > 0 ? `${plural(itensAlunos.length, "aluno precisa", "alunos precisam")} de você hoje.` : "Quem precisa de você hoje."}</p>
      </NoCampo>

      {!carregando && !atencao.erro && <CartaoRetencao alunos={atencao.alunos} />}

      {!carregando && (
        <div className="flex flex-col gap-[22px] mt-4 empty:hidden">
          <PedidosRemarcacao />
          <TreinosParaRevisar />
        </div>
      )}

      {!carregando && <div className="mt-2"><PendenciasConfig atencao={atencao} treinador={treinador} /></div>}

      {preparado.itens.length > 0 && (
        <div className="divide-y divide-linha border-y border-linha mt-3" data-testid="atencao-preparado">
          <Linha titulo={`O sistema já preparou ${plural(preparado.itens.length, "ação", "ações")}`} detalhe="Mensagens, encaixes e ciclos prontos: um toque em cada" onClick={() => navigate("/treinador/preparado")} />
        </div>
      )}

      {carregando ? (
        <div className="flex justify-center py-12" aria-busy="true" aria-label="Carregando"><Spinner size={24} color="rgb(var(--cor-marca))" /></div>
      ) : atencao.erro ? (
        <ErrorState message={atencao.erro} onRetry={recarregar} />
      ) : vazio ? (
        <div className="mt-6">
          <EmptyState icon={IconCheck} title="Tudo em dia" description="Nenhum aluno, cobrança ou resposta esperando por você agora. Quando alguém precisar de uma conversa, aparece aqui." />
        </div>
      ) : (
        <>
          {aguardando.length > 0 && (
            <>
              <SectionLabel>Esperando sua aprovação · {aguardando.length}</SectionLabel>
              <TextoDestacado compacto className="-mt-1 mb-2.5" texto={"Cadastraram-se sozinhos com o seu código. Só entram no app depois que você aprovar."} />
              <div className="space-y-2.5" role="list" aria-label="Alunos esperando aprovação">
                {aguardando.map((a) => (
                  <AprovarAluno key={a.id} aluno={a} decidir={decidirAluno} abrirFicha={() => navigate(`/treinador/alunos/${a.id}`)} />
                ))}
              </div>
            </>
          )}
          {novosContatos.length > 0 && (
            <>
              <SectionLabel>Quem pediu para treinar · {novosContatos.length}</SectionLabel>
              <ListaInteressados interessados={todosInteressados} marcar={marcarInteressado} soPendentes />
            </>
          )}
          {itensAlunos.length > 0 && (() => {
            const nPres = itensAlunos.filter((x) => x.modalidade !== "online").length;
            const nOn = itensAlunos.filter((x) => x.modalidade === "online").length;
            const lista = itensAlunos.filter((x) => recorte === "todos" || (recorte === "online" ? x.modalidade === "online" : x.modalidade !== "online"));
            return (
              <>
                <div className="f-secao mt-6"><h2>Alunos para chamar · {itensAlunos.length}</h2></div>
                <Abas abas={[["todos", "Todos", itensAlunos.length], ["presencial", "Presencial", nPres], ["online", "Online", nOn]]} valor={recorte} onChange={setRecorte} rotulo="Filtrar alunos para chamar" className="mb-1" />
                <div role="list" aria-label="Alunos para chamar">
                  {(verTodosAlunos ? lista : lista.slice(0, 4)).map((a) => {
                    const tom = ["pagamento", "sumiu", "faltas"].includes(a.principal.tipo) ? "risco" : a.principal.tipo === "sem_treino" ? "info" : "atn";
                    return (
                      <div key={a.alunoId} role="listitem" className="f-linha !items-start">
                        <span className="f-av">{String(a.nome).slice(0, 2).toUpperCase()}{a.modalidade && <i className={`md ${a.modalidade === "online" ? "on" : ""}`} aria-hidden="true" />}</span>
                        <div className="g">
                          <b>{a.nome}</b>
                          {a.modalidade && <span className="sr-only" data-testid="modalidade">{a.modalidade === "online" ? "Online" : "Presencial"}</span>}
                          <span className={`f-selo ${tom}`} style={{ margin: "6px 0 4px" }}>{a.rotulo}</span>
                          {a.motivos.map((m) => (<span key={m.tipo} className="s">{m.texto}</span>))}
                          {a.chamadoDias !== undefined ? (
                            <span className="s !text-selo" data-testid="sem-retorno">{textoSemRetorno(a.chamadoDias)}</span>
                          ) : (
                            a.contatoDias !== undefined && <span className="s !text-selo">{textoContato(a.contatoDias)}</span>
                          )}
                          <div className="flex flex-wrap gap-2 mt-3">
                            <BotaoPequeno como="a" variante="primario" href={whatsappUrl(a.telefone, a.mensagem)} target="_blank" rel="noopener noreferrer" onClick={() => registrarContato(a.alunoId, "whatsapp", a.principal.tipo).then(() => atencao.refetch()).catch(() => {})} aria-label={`Enviar aviso para ${a.nome}`} className="toque">
                              Enviar aviso
                            </BotaoPequeno>
                            {a.motivos.some((m) => m.tipo === "reposicao") && (
                              <BotaoPequeno onClick={() => setReposicao(a)} className="toque" aria-label={`Marcar reposição de ${a.nome}`}>Marcar reposição</BotaoPequeno>
                            )}
                            {a.motivos.some((m) => m.tipo === "ciclo") && (
                              <BotaoPequeno onClick={() => navigate(`/treinador/alunos/${a.alunoId}/gerar-plano?renovar=1`)} className="toque" aria-label={`Renovar o ciclo de ${a.nome}`} data-testid="renovar-ciclo">Renovar ciclo</BotaoPequeno>
                            )}
                            {a.motivos.some((m) => m.tipo === "sem_treino") && (a.principal.diagnostico ? (
                              <BotaoPequeno onClick={() => navigate(`/treinador/alunos/${a.alunoId}/gerar-plano?auto=1`)} className="toque" aria-label={`Montar o treino de ${a.nome} com o diagnóstico`} data-testid="montar-com-diagnostico">Montar com o diagnóstico</BotaoPequeno>
                            ) : (
                              <BotaoPequeno onClick={() => pedirDiagnostico(a)} className="toque" aria-label={`Pedir o diagnóstico a ${a.nome}`} data-testid="pedir-diagnostico">Pedir diagnóstico</BotaoPequeno>
                            ))}
                            <BotaoPequeno onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} className="toque" aria-label={`Ver ${a.nome}`}>Ver aluno</BotaoPequeno>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {lista.length > 4 && (
                  <button type="button" onClick={() => setVerTodosAlunos((v) => !v)} aria-expanded={verTodosAlunos} data-testid="atencao-ver-todos" className="mt-2 w-full min-h-[48px] rounded-cartao bg-superficie text-apoio font-extrabold toque">
                    {verTodosAlunos ? "Mostrar só os 4 primeiros" : `Ver os outros ${lista.length - 4}`}
                  </button>
                )}
              </>
            );
          })()}

          {chamados.length > 0 && (
            <Recolhe titulo={`Já chamados · ${chamados.length}`} resumo="Esperando a resposta. Voltam para a frente se o aluno não responder" data-testid="atencao-chamados">
              <div role="list" aria-label="Alunos já chamados">
                {chamados.map((a) => (
                  <div key={a.alunoId} role="listitem" className="f-linha !items-start">
                    <span className="f-av">{String(a.nome).slice(0, 2).toUpperCase()}</span>
                    <div className="g">
                      <b>{a.nome}</b>
                      {a.motivos.map((m) => (<span key={m.tipo} className="s">{m.texto}</span>))}
                      <span className="s !text-selo">{a.chamadoDias === 0 ? "Chamado hoje" : `Chamado há ${plural(a.chamadoDias, "dia", "dias")}`}</span>
                      <div className="mt-3">
                        <BotaoPequeno onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} className="toque" aria-label={`Ver ${a.nome}`}>Ver aluno</BotaoPequeno>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Recolhe>
          )}

          {retornos.length > 0 && (
            <>
              <SectionLabel>Voltaram depois do seu contato · {retornos.length}</SectionLabel>
              <div className="divide-y divide-linha border-y border-linha" role="list" aria-label="Alunos que voltaram" data-testid="atencao-retornos">
                {retornos.map((r) => (
                  <Linha key={r.alunoId} titulo={r.nome} detalhe={textoRetorno(r)} onClick={() => navigate(`/treinador/alunos/${r.alunoId}`)} />
                ))}
              </div>
            </>
          )}

          {cuidados.length > 0 && (
            <>
              <SectionLabel>Cuidar dos alunos · {cuidados.length}</SectionLabel>
              <TextoDestacado compacto className="-mt-1 mb-2.5" texto={"Mensagens prontas para aprovar. Um toque e o aviso vai para o aluno."} />
              <div role="list" aria-label="Avisos de cuidado">
                {(verTodosCuidados ? cuidados : cuidados.slice(0, 3)).map((c) => (
                  <CartaoSugestao key={`${c.alunoId}-${c.tipo}-${c.chave}`} item={c} agir={agirCuidado} />
                ))}
              </div>
              {cuidados.length > 3 && (
                <button type="button" onClick={() => setVerTodosCuidados((v) => !v)} aria-expanded={verTodosCuidados} className="mt-2 w-full min-h-[48px] rounded-cartao bg-superficie text-apoio font-extrabold toque">
                  {verTodosCuidados ? "Mostrar só os 3 primeiros" : `Ver os outros ${cuidados.length - 3}`}
                </button>
              )}
            </>
          )}

          {(novidades > 0 || videos > 0) && (
            <>
              <SectionLabel>Esperando sua resposta</SectionLabel>
              <div className="divide-y divide-linha border-y border-linha">
                {videos > 0 && <Linha titulo={plural(videos, "vídeo para corrigir", "vídeos para corrigir")} detalhe="O aluno espera sua resposta" onClick={() => navigate("/treinador/videos")} />}
                {novidades > 0 && <Linha titulo={plural(novidades, "novidade dos alunos", "novidades dos alunos")} detalhe="Check-ins, avaliações, mensagens e pagamentos informados" onClick={() => navigate("/treinador/caixa")} />}
              </div>
            </>
          )}

          {pendentes.length > 0 && (
            <>
              <SectionLabel>Treinos · {pendentes.length}</SectionLabel>
              <ListaAjustes itens={pendentes} recarregar={recarregar} />
            </>
          )}
        </>
      )}

      {!carregando && itens.length > 0 && (
        <BotaoPequeno onClick={() => navigate("/treinador/ajustes")} className="mt-3">
          Ver todos os ajustes dos treinos
        </BotaoPequeno>
      )}

      {!carregando && resolvidos.length > 0 && (
        <div className="mt-6 border-t border-linha pt-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0"><IconCheck size={17} /></span>
            <div className="min-w-0">
              <div className="font-bold text-corpo">O app resolveu sozinho</div>
              <div className="text-legenda text-texto-2 mt-0.5">{plural(resolvidos.length, "ajuste de carga já liberado ao aluno", "ajustes de carga já liberados aos alunos")}</div>
            </div>
          </div>
        </div>
      )}
      {!carregando && <div className="mt-2"><PendenciasConfig atencao={atencao} treinador={treinador} parte="sugestoes" /></div>}
      {reposicao && <ReposicoesDoAluno alunoId={reposicao.alunoId} nome={reposicao.nome} onClose={() => setReposicao(null)} onMudou={recarregar} />}
    </div>
  );
}
