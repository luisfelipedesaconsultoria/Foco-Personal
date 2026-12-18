import React, { useState } from "react";
import { Titulo, NoCampo } from "../../components/Campo";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAjustes, useRegistrarContato, useApiPost } from "../../hooks/useData";
import ListaInteressados from "../../components/ListaInteressados";
import AprovarAluno from "../../components/AprovarAluno";
import { useAprovarAluno } from "../../hooks/useConvites";
import { useToast } from "../../components/Toast";
import { textoContato, textoSemRetorno, textoRetorno } from "../../lib/atencao";
import ListaAjustes from "../../components/periodizacao/ListaAjustes";
import { ReposicoesDoAluno } from "../../components/Reposicao";
import { EmptyState, Recolhe, SectionLabel, Spinner } from "../../components/ui";
import { whatsappUrl } from "../../lib/format";
import { IconChevronRight, IconCheck } from "../../icons";

const COR = { pagamento: "rgb(var(--c-coral))", sumiu: "rgb(var(--c-coral))", faltas: "rgb(var(--c-coral))", queda: "rgb(var(--c-atencao-texto))", reposicao: "rgb(var(--c-roxo-texto))", sem_checkin: "rgb(var(--c-atencao-texto))", saude: "rgb(var(--c-atencao-texto))", ciclo: "rgb(var(--c-atencao-texto))", checkin_diario: "rgb(var(--c-atencao-texto))", sem_contato: "rgb(var(--c-muted))", convite_parado: "rgb(var(--c-atencao-texto))", sem_treino: "rgb(var(--c-muted))" };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function Linha({ titulo, detalhe, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 min-h-[56px] text-left toque">
      <span className="flex-1 min-w-0">
        <span className="block text-[0.9375rem] font-bold break-words">{titulo}</span>
        <span className="block text-[0.75rem] text-muted mt-0.5 truncate">{detalhe}</span>
      </span>
      <IconChevronRight size={16} color="rgb(var(--c-muted))" />
    </button>
  );
}

// Aviso de cuidado: sugestão pronta (aniversário, voltou a treinar, parabéns). O personal aprova e envia em um toque.
function CartaoCuidado({ item, agir }) {
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const rodar = async (acao, mensagem) => {
    setOcupado(true);
    try {
      await agir(acao, item);
      toast(mensagem, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível concluir.");
      setOcupado(false);
    }
  };
  return (
    <div role="listitem" className="f-linha !block">
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold text-[0.9375rem] break-words">{item.nome}</div>
        <span className="f-selo atn">{item.titulo}</span>
      </div>
      <div className="text-[0.8125rem] text-muted mt-1.5 leading-snug">{item.detalhe}</div>
      <div className="mt-2.5 border-l-[3px] border-green pl-3 py-0.5 text-[0.8125rem] leading-relaxed">{item.mensagem}</div>
      <div className="flex flex-wrap gap-2 mt-3">
        <button disabled={ocupado} onClick={() => rodar("enviar", `Aviso enviado para ${item.nome.split(" ")[0]}.`)} aria-label={`Enviar aviso de cuidado para ${item.nome}`} className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60">
          Enviar pelo app
        </button>
        <a
          href={whatsappUrl(item.telefone, item.mensagem)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => rodar("whatsapp", "Contato registrado.")}
          aria-label={`Enviar pelo WhatsApp para ${item.nome}`}
          className="min-h-[44px] px-4 rounded-[12px] bg-surface2 font-bold text-[0.8125rem] toque flex items-center"
        >
          WhatsApp
        </a>
        <button disabled={ocupado} onClick={() => rodar("dispensar", "Sugestão dispensada.")} aria-label={`Dispensar sugestão para ${item.nome}`} className="min-h-[44px] px-3 text-[0.8125rem] font-bold text-muted underline disabled:opacity-60">
          Dispensar
        </button>
      </div>
      {!item.pushAtivo && <div className="text-[0.6875rem] text-muted mt-1.5">Este aluno ainda não ativou os avisos no celular: o aviso fica só no sino do app dele.</div>}
    </div>
  );
}

// Atenção: uma pergunta só, "quem precisa de mim hoje?". Cada aluno com o motivo em uma frase e a mensagem pronta.
export default function Atencao() {
  const { atencao } = useOutletContext();
  const navigate = useNavigate();
  const registrarContato = useRegistrarContato();
  const post = useApiPost();
  const toast = useToast();
  const { data: aj, refetch: refetchAjustes } = useAjustes();
  const { interessados: novosContatos = [], todosInteressados = [], marcarInteressado, itensAlunos, novidades, videos, carregando, cuidados = [], agirCuidado, aguardando = [], recarregarAlunos, chamados = [], retornos = [] } = atencao;
  const decidirAluno = useAprovarAluno(recarregarAlunos);
  const [reposicao, setReposicao] = useState(null);
  const [verTodosAlunos, setVerTodosAlunos] = useState(false);
  const [verTodosCuidados, setVerTodosCuidados] = useState(false);
  const [recorte, setRecorte] = useState("todos");
  const itens = aj?.itens || [];
  const pendentes = itens.filter((i) => i.status === "pendente" || i.status === "aviso");
  const resolvidos = itens.filter((i) => i.status === "automatico" || i.status === "aprovado");
  const vazio = !carregando && !itensAlunos.length && !novidades && !videos && !pendentes.length && !cuidados.length && !novosContatos.length && !aguardando.length && !chamados.length && !retornos.length;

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
        <p className="frase !text-[1.25rem] order-2 mt-1 mb-1">{itensAlunos.length > 0 ? `${plural(itensAlunos.length, "aluno precisa", "alunos precisam")} de você hoje.` : "Quem precisa de você hoje."}</p>
      </NoCampo>

      {carregando ? (
        <div className="flex justify-center py-12" aria-busy="true" aria-label="Carregando"><Spinner size={24} color="rgb(var(--c-marca))" /></div>
      ) : vazio ? (
        <div className="mt-6">
          <EmptyState icon={IconCheck} title="Tudo em dia" description="Nenhum aluno, cobrança ou resposta esperando por você agora. Quando alguém precisar de uma conversa, aparece aqui." />
        </div>
      ) : (
        <>
          {aguardando.length > 0 && (
            <>
              <SectionLabel>Esperando sua aprovação · {aguardando.length}</SectionLabel>
              <div className="text-[0.75rem] text-muted -mt-1 mb-2.5 leading-relaxed">Cadastraram-se sozinhos com o seu código. Só entram no app depois que você aprovar.</div>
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
                <div className="f-abas-folha mb-1" role="tablist" aria-label="Filtrar alunos para chamar">
                  {[["todos", "Todos", itensAlunos.length], ["presencial", "Presencial", nPres], ["online", "Online", nOn]].map(([v, r, n]) => (
                    <button key={v} role="tab" aria-selected={recorte === v} onClick={() => setRecorte(v)}>{r}<sup>{n}</sup></button>
                  ))}
                </div>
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
                            <span className="s !text-[0.6875rem]" data-testid="sem-retorno">{textoSemRetorno(a.chamadoDias)}</span>
                          ) : (
                            a.contatoDias !== undefined && <span className="s !text-[0.6875rem]">{textoContato(a.contatoDias)}</span>
                          )}
                          <div className="flex flex-wrap gap-2 mt-3">
                            <a href={whatsappUrl(a.telefone, a.mensagem)} target="_blank" rel="noopener noreferrer" onClick={() => registrarContato(a.alunoId, "whatsapp", a.principal.tipo).then(() => atencao.refetch()).catch(() => {})} aria-label={`Enviar aviso para ${a.nome}`} className="f-btn-sm f-btn-p toque">
                              Enviar aviso
                            </a>
                            {a.motivos.some((m) => m.tipo === "reposicao") && (
                              <button onClick={() => setReposicao(a)} className="f-btn-sm f-btn-s toque" aria-label={`Marcar reposição de ${a.nome}`}>Marcar reposição</button>
                            )}
                            {a.motivos.some((m) => m.tipo === "ciclo") && (
                              <button onClick={() => navigate(`/treinador/alunos/${a.alunoId}/gerar-plano`)} className="f-btn-sm f-btn-s toque" aria-label={`Renovar o ciclo de ${a.nome}`} data-testid="renovar-ciclo">Renovar ciclo</button>
                            )}
                            {a.motivos.some((m) => m.tipo === "sem_treino") && (a.principal.diagnostico ? (
                              <button onClick={() => navigate(`/treinador/alunos/${a.alunoId}/gerar-plano?auto=1`)} className="f-btn-sm f-btn-s toque" aria-label={`Montar o treino de ${a.nome} com o diagnóstico`} data-testid="montar-com-diagnostico">Montar com o diagnóstico</button>
                            ) : (
                              <button onClick={() => pedirDiagnostico(a)} className="f-btn-sm f-btn-s toque" aria-label={`Pedir o diagnóstico a ${a.nome}`} data-testid="pedir-diagnostico">Pedir diagnóstico</button>
                            ))}
                            <button onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} className="f-btn-sm f-btn-s toque" aria-label={`Ver ${a.nome}`}>Ver aluno</button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {lista.length > 4 && (
                  <button type="button" onClick={() => setVerTodosAlunos((v) => !v)} aria-expanded={verTodosAlunos} data-testid="atencao-ver-todos" className="mt-2 w-full min-h-[48px] rounded-[14px] bg-surface text-[0.8125rem] font-extrabold toque">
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
                      <span className="s !text-[0.6875rem]">{a.chamadoDias === 0 ? "Chamado hoje" : `Chamado há ${plural(a.chamadoDias, "dia", "dias")}`}</span>
                      <div className="mt-3">
                        <button onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} className="f-btn-sm f-btn-s toque" aria-label={`Ver ${a.nome}`}>Ver aluno</button>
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
              <div className="divide-y divide-line border-y border-line" role="list" aria-label="Alunos que voltaram" data-testid="atencao-retornos">
                {retornos.map((r) => (
                  <Linha key={r.alunoId} titulo={r.nome} detalhe={textoRetorno(r)} onClick={() => navigate(`/treinador/alunos/${r.alunoId}`)} />
                ))}
              </div>
            </>
          )}

          {cuidados.length > 0 && (
            <>
              <SectionLabel>Cuidar dos alunos · {cuidados.length}</SectionLabel>
              <div className="text-[0.75rem] text-muted -mt-1 mb-2.5 leading-relaxed">Mensagens prontas para aprovar. Um toque e o aviso vai para o aluno.</div>
              <div role="list" aria-label="Avisos de cuidado">
                {(verTodosCuidados ? cuidados : cuidados.slice(0, 3)).map((c) => (
                  <CartaoCuidado key={`${c.alunoId}-${c.tipo}-${c.chave}`} item={c} agir={agirCuidado} />
                ))}
              </div>
              {cuidados.length > 3 && (
                <button type="button" onClick={() => setVerTodosCuidados((v) => !v)} aria-expanded={verTodosCuidados} className="mt-2 w-full min-h-[48px] rounded-[14px] bg-surface text-[0.8125rem] font-extrabold toque">
                  {verTodosCuidados ? "Mostrar só os 3 primeiros" : `Ver os outros ${cuidados.length - 3}`}
                </button>
              )}
            </>
          )}

          {(novidades > 0 || videos > 0) && (
            <>
              <SectionLabel>Esperando sua resposta</SectionLabel>
              <div className="divide-y divide-line border-y border-line">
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
        <button onClick={() => navigate("/treinador/ajustes")} className="mt-3 min-h-[44px] text-[0.8125rem] font-bold text-muted underline">
          Ver todos os ajustes dos treinos
        </button>
      )}

      {!carregando && resolvidos.length > 0 && (
        <div className="mt-6 border-t border-line pt-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-[12px] bg-greenDim text-greenText flex items-center justify-center flex-shrink-0"><IconCheck size={17} /></span>
            <div className="min-w-0">
              <div className="font-bold text-[0.875rem]">O app resolveu sozinho</div>
              <div className="text-[0.75rem] text-muted mt-0.5">{plural(resolvidos.length, "ajuste de carga já liberado ao aluno", "ajustes de carga já liberados aos alunos")}</div>
            </div>
          </div>
        </div>
      )}
      {reposicao && <ReposicoesDoAluno alunoId={reposicao.alunoId} nome={reposicao.nome} onClose={() => setReposicao(null)} onMudou={recarregar} />}
    </div>
  );
}
