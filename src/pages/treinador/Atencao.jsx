import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAjustes, useRegistrarContato } from "../../hooks/useData";
import { useInteressados } from "../../hooks/usePaginaPublica";
import ListaInteressados from "../../components/ListaInteressados";
import AprovarAluno from "../../components/AprovarAluno";
import { useAprovarAluno } from "../../hooks/useConvites";
import { useToast } from "../../components/Toast";
import { textoContato } from "../../lib/atencao";
import ListaAjustes from "../../components/periodizacao/ListaAjustes";
import { ReposicoesDoAluno } from "../../components/Reposicao";
import { Card, Badge, EmptyState, SectionLabel, Spinner } from "../../components/ui";
import { whatsappUrl } from "../../lib/format";
import { suave } from "../../lib/tema";
import { IconChevronRight, IconCheck } from "../../icons";

const COR = { pagamento: "rgb(var(--c-coral))", sumiu: "rgb(var(--c-coral))", faltas: "rgb(var(--c-coral))", queda: "rgb(var(--c-atencao-texto))", reposicao: "rgb(var(--c-roxo-texto))", sem_checkin: "rgb(var(--c-atencao-texto))", sem_contato: "rgb(var(--c-muted))", convite_parado: "rgb(var(--c-atencao-texto))", sem_treino: "rgb(var(--c-muted))" };
const COR_CUIDADO = "rgb(var(--c-sucesso-texto))";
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
    <Card role="listitem" className="!p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold text-[0.9375rem] break-words">{item.nome}</div>
        <Badge color={COR_CUIDADO} bg={suave(COR_CUIDADO, 16)}>{item.titulo}</Badge>
      </div>
      <div className="text-[0.8125rem] text-muted mt-1.5 leading-snug">{item.detalhe}</div>
      <div className="mt-2.5 rounded-xl bg-surface2 px-3 py-2.5 text-[0.8125rem] leading-relaxed">{item.mensagem}</div>
      <div className="flex flex-wrap gap-2 mt-3">
        <button disabled={ocupado} onClick={() => rodar("enviar", `Aviso enviado para ${item.nome.split(" ")[0]}.`)} aria-label={`Enviar aviso de cuidado para ${item.nome}`} className="min-h-[44px] px-4 rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] toque disabled:opacity-60">
          Enviar pelo app
        </button>
        <a
          href={whatsappUrl(item.telefone, item.mensagem)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => rodar("whatsapp", "Contato registrado.")}
          aria-label={`Enviar pelo WhatsApp para ${item.nome}`}
          className="min-h-[44px] px-4 rounded-2xl bg-surface2 font-bold text-[0.8125rem] toque flex items-center"
        >
          WhatsApp
        </a>
        <button disabled={ocupado} onClick={() => rodar("dispensar", "Sugestão dispensada.")} aria-label={`Dispensar sugestão para ${item.nome}`} className="min-h-[44px] px-3 text-[0.8125rem] font-bold text-muted underline disabled:opacity-60">
          Dispensar
        </button>
      </div>
      {!item.pushAtivo && <div className="text-[0.6875rem] text-muted mt-1.5">Este aluno ainda não ativou os avisos no celular: o aviso fica só no sino do app dele.</div>}
    </Card>
  );
}

// Atenção: uma pergunta só, "quem precisa de mim hoje?". Cada aluno com o motivo em uma frase e a mensagem pronta.
export default function Atencao() {
  const { atencao } = useOutletContext();
  const navigate = useNavigate();
  const registrarContato = useRegistrarContato();
  const { data: aj, refetch: refetchAjustes } = useAjustes();
  const interessados = useInteressados();
  const novosContatos = interessados.data ? interessados.data.interessados.filter((i) => i.status === "novo") : [];
  const { itensAlunos, novidades, videos, carregando, cuidados = [], agirCuidado, aguardando = [], recarregarAlunos } = atencao;
  const decidirAluno = useAprovarAluno(recarregarAlunos);
  const [reposicao, setReposicao] = useState(null);
  const itens = aj?.itens || [];
  const pendentes = itens.filter((i) => i.status === "pendente" || i.status === "aviso");
  const resolvidos = itens.filter((i) => i.status === "automatico" || i.status === "aprovado");
  const vazio = !carregando && !itensAlunos.length && !novidades && !videos && !pendentes.length && !cuidados.length && !novosContatos.length && !aguardando.length;

  const recarregar = async () => {
    await refetchAjustes();
    atencao.refetch();
  };

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter">
      <h1 className="font-display text-[1.625rem] font-bold leading-tight">Atenção</h1>
      <div className="text-[0.8125rem] text-muted mt-0.5">Quem precisa de você hoje</div>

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
              <ListaInteressados interessados={interessados.data.interessados} marcar={interessados.marcar} soNovos />
            </>
          )}
          {itensAlunos.length > 0 && (
            <>
              <SectionLabel>Alunos para chamar · {itensAlunos.length}</SectionLabel>
              <div className="space-y-2.5" role="list" aria-label="Alunos para chamar">
                {itensAlunos.map((a) => {
                  const cor = COR[a.principal.tipo] || COR.sem_treino;
                  return (
                    <Card key={a.alunoId} role="listitem" className="!p-3.5" style={a.urgente ? { borderColor: suave(cor, 45) } : undefined}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-[0.9375rem] break-words">{a.nome}</div>
                          {a.modalidade && <div className="text-[0.6875rem] font-extrabold uppercase tracking-wider text-muted mt-0.5" data-testid="modalidade">{a.modalidade === "online" ? "Online" : "Presencial"}</div>}
                        </div>
                        <Badge color={cor} bg={suave(cor, 16)}>{a.rotulo}</Badge>
                      </div>
                      <div className="mt-1.5 space-y-0.5">
                        {a.motivos.map((m) => (
                          <div key={m.tipo} className="text-[0.8125rem] text-muted leading-snug">{m.texto}</div>
                        ))}
                      </div>
                      {a.contatoDias !== undefined && <div className="text-[0.6875rem] text-muted mt-1.5">{textoContato(a.contatoDias)}</div>}
                      <div className="flex flex-wrap gap-2 mt-3">
                        <a href={whatsappUrl(a.telefone, a.mensagem)} target="_blank" rel="noopener noreferrer" onClick={() => registrarContato(a.alunoId, "whatsapp", a.principal.tipo).then(() => atencao.refetch()).catch(() => {})} aria-label={`Enviar aviso para ${a.nome}`} className="min-h-[44px] px-4 rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] toque flex items-center">
                          Enviar aviso
                        </a>
                        {a.motivos.some((m) => m.tipo === "reposicao") && (
                          <button onClick={() => setReposicao(a)} className="min-h-[44px] px-4 rounded-2xl bg-surface2 font-bold text-[0.8125rem] toque" aria-label={`Marcar reposição de ${a.nome}`}>
                            Marcar reposição
                          </button>
                        )}
                        <button onClick={() => navigate(`/treinador/alunos/${a.alunoId}`)} className="min-h-[44px] px-4 rounded-2xl bg-surface2 font-bold text-[0.8125rem] toque" aria-label={`Ver ${a.nome}`}>
                          Ver aluno
                        </button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </>
          )}

          {cuidados.length > 0 && (
            <>
              <SectionLabel>Cuidar dos alunos · {cuidados.length}</SectionLabel>
              <div className="text-[0.75rem] text-muted -mt-1 mb-2.5 leading-relaxed">Mensagens prontas para aprovar. Um toque e o aviso vai para o aluno.</div>
              <div className="space-y-2.5" role="list" aria-label="Avisos de cuidado">
                {cuidados.map((c) => (
                  <CartaoCuidado key={`${c.alunoId}-${c.tipo}-${c.chave}`} item={c} agir={agirCuidado} />
                ))}
              </div>
            </>
          )}

          {(novidades > 0 || videos > 0) && (
            <>
              <SectionLabel>Esperando sua resposta</SectionLabel>
              <Card className="!py-1 !px-3.5 divide-y divide-line">
                {videos > 0 && <Linha titulo={plural(videos, "vídeo para corrigir", "vídeos para corrigir")} detalhe="O aluno espera sua resposta" onClick={() => navigate("/treinador/videos")} />}
                {novidades > 0 && <Linha titulo={plural(novidades, "novidade dos alunos", "novidades dos alunos")} detalhe="Check-ins, avaliações, mensagens e pagamentos informados" onClick={() => navigate("/treinador/caixa")} />}
              </Card>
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
        <Card className="!p-3.5 mt-6 border-dashed" style={{ background: "transparent" }}>
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-greenDim text-greenText flex items-center justify-center flex-shrink-0"><IconCheck size={17} /></span>
            <div className="min-w-0">
              <div className="font-bold text-[0.875rem]">O app resolveu sozinho</div>
              <div className="text-[0.75rem] text-muted mt-0.5">{plural(resolvidos.length, "ajuste de carga já liberado ao aluno", "ajustes de carga já liberados aos alunos")}</div>
            </div>
          </div>
        </Card>
      )}
      {reposicao && <ReposicoesDoAluno alunoId={reposicao.alunoId} nome={reposicao.nome} onClose={() => setReposicao(null)} onMudou={recarregar} />}
    </div>
  );
}
