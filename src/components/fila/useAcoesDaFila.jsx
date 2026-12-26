import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApiPost, useRegistrarContato, useAjustesAcoes } from "../../hooks/useData";
import { useAprovarAluno } from "../../hooks/useConvites";
import { useToast } from "../Toast";
import { Sheet } from "../ui";
import AprovarAluno from "../AprovarAluno";
import ListaInteressados from "../ListaInteressados";
import CartaoSugestao from "../CartaoSugestao";
import { PedidosRemarcacao, ReposicoesDoAluno, useAceitarRemarcacao, horarioTexto } from "../Reposicao";
import { TrocarPorDor } from "../periodizacao/ListaAjustes";

const primeiro = (nome) => String(nome || "").split(" ")[0];

// O que cada botão da fila faz. Ações que o cartão resolve sozinho (um toque) e as que pedem uma escolha a mais, que abrem
// uma folha por cima da Hoje com a mesma peça que já existia para aquele assunto.
export function useAcoesDaFila({ fila, atencao }) {
  const navigate = useNavigate();
  const toast = useToast();
  const post = useApiPost();
  const registrarContato = useRegistrarContato();
  const ajustes = useAjustesAcoes();
  const aceitarRemarcacao = useAceitarRemarcacao();
  const decidirAluno = useAprovarAluno(atencao.recarregarAlunos);
  const [folha, setFolha] = useState(null); // { tipo, d }
  const [ocupado, setOcupado] = useState(false);

  const fechar = () => setFolha(null);
  // Uma ação por vez; se falhar, a decisão continua na tela e o erro é dito.
  const rodar = async (fazer) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      await fazer();
    } catch (err) {
      toast(err.message || "Não foi possível concluir agora.");
    } finally {
      setOcupado(false);
    }
  };
  // Resolvida: sai da fila na hora e as fontes são relidas.
  const resolvida = (d, mensagem, desfazer = null) => {
    fila.ocultar(d.id);
    toast(mensagem, "ok", desfazer);
    fila.recarregar().catch(() => {});
  };

  const adiar = (d) => {
    fila.adiar(d.id);
    toast(`${primeiro(d.nome)} ficou para o fim da fila.`, "ok", { rotulo: "Desfazer", onClick: () => fila.trazer(d.id) });
  };

  // Abrir o WhatsApp é um link de verdade (o cartão desenha <a>): aqui só se registra o contato e passa para a próxima decisão.
  // Se o personal usa a espera pela resposta, o servidor tira o aluno da fila; se não usa, ele fica no fim dela.
  const conversou = (d) => {
    if (d.classe === "interessado") {
      atencao.marcarInteressado(d.dados.interessado.id, "contatado").catch(() => {});
      return;
    }
    registrarContato(d.alunoId, "whatsapp", d.dados?.item?.principal.tipo)
      .then(() => atencao.refetch())
      .catch(() => {});
    fila.adiar(d.id);
  };

  const executar = (d, nome) => {
    const ficha = `/treinador/alunos/${d.alunoId}`;
    const x = d.dados || {};
    switch (nome) {
      case "ficha":
        return navigate(ficha);
      case "atender":
        return navigate(`/treinador/atendimento/${d.alunoId}`);
      case "abrir":
        return navigate(x.destino);
      case "cobranca":
        return navigate(`${ficha}?aba=cobranca`);
      case "renovar":
        return navigate(`${ficha}/gerar-plano?renovar=1`);
      case "montar":
        return navigate(`${ficha}?acao=treino`);
      case "montar-diagnostico":
        return navigate(`${ficha}/gerar-plano?auto=1`);
      case "video":
        return navigate("/treinador/videos");
      case "abrir-link":
        return navigate(x.cuidado.link.caminho);
      case "reposicao":
      case "outro-horario":
      case "decidir":
      case "pedido":
      case "cuidado":
      case "trocar":
        return setFolha({ tipo: nome, d });
      case "pedir-diagnostico":
        return rodar(async () => {
          await post("/api/diagnostico", { acao: "pedir", alunoId: d.alunoId });
          toast(`Pedido enviado a ${primeiro(d.nome)}.`, "ok");
          fila.adiar(d.id);
        });
      case "pago":
        return rodar(async () => {
          await post("/api/pagamentos?acao=marcar", { id: x.pagamentoId, status: "pago" });
          resolvida(d, `Pagamento de ${primeiro(d.nome)} registrado.`, {
            rotulo: "Desfazer",
            onClick: () =>
              post("/api/pagamentos?acao=marcar", { id: x.pagamentoId, status: "pendente" })
                .then(() => {
                  fila.mostrar(d.id);
                  return fila.recarregar();
                })
                .catch((err) => toast(err.message || "Não foi possível reabrir a cobrança.")),
          });
        });
      case "aceitar":
        return rodar(async () => {
          await aceitarRemarcacao(x.falta, x.inicio);
          resolvida(d, `Remarcado para ${horarioTexto(x.inicio)}. O aluno foi avisado.`);
        });
      case "aprovar":
        return rodar(async () => {
          await decidirAluno(d.alunoId, "aprovar", x.tipo);
          resolvida(d, `${primeiro(d.nome)} aprovado. Já pode usar o app.`);
        });
      case "aprovar-carga":
        return rodar(async () => {
          const a = x.ajuste;
          await ajustes.aprovar({ alunoId: a.alunoId, exercicio: a.exercicio, carga: a.para, quando: a.quando });
          resolvida(d, `Carga nova liberada para ${primeiro(d.nome)}.`);
        });
      case "dispensar":
      case "entendi":
        return rodar(async () => {
          await ajustes.dispensar({ alunoId: x.ajuste.alunoId, chave: x.ajuste.chave });
          resolvida(d, "Ajuste resolvido.");
        });
      case "ver-treino": {
        const r = x.revisao;
        atencao.marcarRevisao({ itens: [{ tipo: r.tipo, id: r.id }], como: "aberto" }).catch(() => {});
        return navigate(r.tipo === "corrida" ? `${ficha}?aba=cardio` : `${ficha}?aba=treino&sessao=${r.id}`);
      }
      case "revisado":
        return rodar(async () => {
          await atencao.marcarRevisao({ itens: [{ tipo: x.revisao.tipo, id: x.revisao.id }] });
          resolvida(d, "Marcado como visto.");
        });
      case "enviar-cuidado":
        return rodar(async () => {
          await atencao.agirCuidado("enviar", x.cuidado);
          resolvida(d, `Aviso enviado para ${primeiro(d.nome)}.`);
        });
      default:
        return undefined;
    }
  };

  let folhaAberta = null;
  if (folha) {
    const { tipo, d } = folha;
    const x = d.dados || {};
    const concluir = () => {
      fila.ocultar(d.id);
      fila.recarregar().catch(() => {});
      fechar();
    };
    if (tipo === "reposicao") folhaAberta = <ReposicoesDoAluno alunoId={d.alunoId} nome={d.nome} onClose={fechar} onMudou={fila.recarregar} />;
    else if (tipo === "trocar") folhaAberta = <TrocarPorDor item={x.ajuste} onClose={fechar} onTrocado={concluir} />;
    else {
      const corpo = {
        "outro-horario": ["Remarcação", () => <PedidosRemarcacao somente={x.falta.id} onFeito={concluir} />],
        decidir: ["Novo cadastro", () => <AprovarAluno aluno={x.aluno} decidir={async (...args) => { await decidirAluno(...args); concluir(); }} abrirFicha={() => navigate(`/treinador/alunos/${d.alunoId}`)} />],
        pedido: ["Pedido para treinar", () => <ListaInteressados interessados={(atencao.todosInteressados || []).filter((i) => i.id === x.interessado.id)} marcar={atencao.marcarInteressado} />],
        cuidado: ["Aviso de cuidado", () => <CartaoSugestao item={x.cuidado} agir={async (...args) => { await atencao.agirCuidado(...args); concluir(); }} abrir={navigate} />],
      }[tipo];
      folhaAberta = (
        <Sheet title={corpo[0]} onClose={fechar}>
          {corpo[1]()}
        </Sheet>
      );
    }
  }

  return { executar, adiar, conversou, ocupado, folha: folhaAberta };
}
