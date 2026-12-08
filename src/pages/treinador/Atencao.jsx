import React, { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useAjustes } from "../../hooks/useData";
import ListaAjustes from "../../components/periodizacao/ListaAjustes";
import { ReposicoesDoAluno } from "../../components/Reposicao";
import { Card, Badge, EmptyState, SectionLabel, Spinner } from "../../components/ui";
import { whatsappUrl } from "../../lib/format";
import { suave } from "../../lib/tema";
import { IconChevronRight, IconCheck } from "../../icons";

const COR = { pagamento: "#FF7A45", sumiu: "#FF7A45", reposicao: "#7F77DD", convite_parado: "#C98A1F", sem_treino: "#7C8794" };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function Linha({ titulo, detalhe, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-3 min-h-[56px] text-left toque">
      <span className="flex-1 min-w-0">
        <span className="block text-[0.9375rem] font-bold truncate">{titulo}</span>
        <span className="block text-[0.75rem] text-muted mt-0.5 truncate">{detalhe}</span>
      </span>
      <IconChevronRight size={16} color="rgb(var(--c-muted))" />
    </button>
  );
}

// Atenção: uma pergunta só, "quem precisa de mim hoje?". Cada aluno com o motivo em uma frase e a mensagem pronta.
export default function Atencao() {
  const { atencao } = useOutletContext();
  const navigate = useNavigate();
  const { data: aj, refetch: refetchAjustes } = useAjustes();
  const { itensAlunos, novidades, videos, carregando } = atencao;
  const [reposicao, setReposicao] = useState(null);
  const itens = aj?.itens || [];
  const pendentes = itens.filter((i) => i.status === "pendente" || i.status === "aviso");
  const resolvidos = itens.filter((i) => i.status === "automatico" || i.status === "aprovado");
  const vazio = !carregando && !itensAlunos.length && !novidades && !videos && !pendentes.length;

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
          {itensAlunos.length > 0 && (
            <>
              <SectionLabel>Alunos para chamar · {itensAlunos.length}</SectionLabel>
              <div className="space-y-2.5" role="list" aria-label="Alunos para chamar">
                {itensAlunos.map((a) => {
                  const cor = COR[a.principal.tipo] || COR.sem_treino;
                  return (
                    <Card key={a.alunoId} role="listitem" className="!p-3.5" style={a.urgente ? { borderColor: suave(cor, 45) } : undefined}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-[0.9375rem] truncate">{a.nome}</div>
                        <Badge color={cor} bg={suave(cor, 16)}>{a.rotulo}</Badge>
                      </div>
                      <div className="mt-1.5 space-y-0.5">
                        {a.motivos.map((m) => (
                          <div key={m.tipo} className="text-[0.8125rem] text-muted leading-snug">{m.texto}</div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <a href={whatsappUrl(a.telefone, a.mensagem)} target="_blank" rel="noopener noreferrer" aria-label={`Enviar aviso para ${a.nome}`} className="min-h-[44px] px-4 rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] toque flex items-center">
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
