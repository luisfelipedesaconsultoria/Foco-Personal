// Atenção: junta o que já existe (alunos sumidos, cobranças atrasadas, convites parados) numa lista por aluno,
// com o motivo em uma frase e a mensagem pronta. Sem tela de configuração: o personal só decide quando falar.

import { textoDaLeitura } from "./checkinDiario";
import { hojeLocal, plural } from "./format.js";
import { tipoDe } from "./tipoAluno.js";

const DIA_MS = 24 * 60 * 60 * 1000;

// Mais urgente primeiro: dinheiro e quem sumiu pedem conversa; convite parado e aluno sem treino são rotina.
const PESO = { pagamento: 0, sumiu: 1, faltas: 2, ciclo: 2.5, queda: 3, checkin_diario: 3.5, reposicao: 4, saldo: 4.5, sem_checkin: 5, saude: 6, sem_contato: 7, convite_parado: 8, sem_treino: 9 };
const ROTULO = { pagamento: "Pagamento", sumiu: "Sumiu", faltas: "Faltas", queda: "Treina menos", reposicao: "Reposição", saldo: "Saldo de aulas", sem_checkin: "Check-in", saude: "Saúde", ciclo: "Ciclo terminou", checkin_diario: "Check-in diário", sem_contato: "Sem contato", convite_parado: "Convite", sem_treino: "Sem treino" };
const URGENTES = ["pagamento", "sumiu", "faltas"];

const primeiroNome = (nome) => String(nome || "").split(" ")[0];

function diasDesde(dataIso, hojeIso) {
  const a = Date.parse(`${String(dataIso).slice(0, 10)}T12:00:00Z`);
  const b = Date.parse(`${String(hojeIso).slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / DIA_MS));
}

// Quando o personal já chamou e o prazo de espera passou: o pedido volta para a frente dizendo isso.
export const textoSemRetorno = (dias) => `Você o chamou ${dias === 0 ? "hoje" : `há ${dias === 1 ? "1 dia" : `${dias} dias`}`} e ele ainda não voltou`;
export const textoRetorno = (r) => `Chamado há ${r.chamadoDias === 0 ? "menos de 1 dia" : r.chamadoDias === 1 ? "1 dia" : `${r.chamadoDias} dias`} · voltou ${r.voltouDias === 0 ? "hoje" : r.voltouDias === 1 ? "ontem" : `há ${r.voltouDias} dias`}`;

export const textoContato = (dias) => (dias === null || dias === undefined ? "Sem contato registrado nos últimos 60 dias" : dias === 0 ? "Último contato: hoje" : `Último contato há ${dias === 1 ? "1 dia" : `${dias} dias`}`);


function textoMotivo(m) {
  if (m.tipo === "pagamento") return m.avulso ? `Pagamento pendente há ${plural(m.dias, "dia", "dias")}` : `Mensalidade atrasada há ${plural(m.dias, "dia", "dias")}`;
  if (m.tipo === "saldo") return m.situacao === "acabou" ? `Pacote acabou há ${plural(m.dias, "dia", "dias")}` : `${plural(m.saldo, "aula", "aulas")} de saldo${m.dias != null ? ` · vence em ${plural(m.dias, "dia", "dias")}` : ""}`;
  if (m.tipo === "sumiu") return `Sem atividade há ${plural(m.dias, "dia", "dias")}`;
  if (m.tipo === "faltas") return `${m.qtd} faltas nas últimas 3 semanas`;
  if (m.tipo === "queda") return `Treinou ${plural(m.agora, "dia", "dias")} nas últimas 2 semanas, contra ${m.antes} nas 2 anteriores`;
  if (m.tipo === "sem_checkin") return `Sem responder o check-in há ${plural(m.dias, "dia", "dias")}`;
  if (m.tipo === "ciclo") return `Ciclo de ${m.semanas} semanas terminou · aderência de ${m.aderencia}% (${m.feitas} de ${m.previstas} sessões) · ${m.decisao === "progredir" ? "o próximo pode progredir" : "sugiro recomeçar mais leve"}`;
  if (m.tipo === "checkin_diario") return (m.leituras || []).slice(0, 2).map((l) => textoDaLeitura(l, "personal")).join(" ");
  if (m.tipo === "saude") return "Aval médico pendente (PAR-Q com alerta ou condição informada) e sem liberação registrada";
  if (m.tipo === "sem_contato") return `Sem nenhum contato há ${plural(m.dias, "dia", "dias")}`;
  if (m.tipo === "reposicao") return `${plural(m.creditos || 1, "reposição", "reposições")} para marcar · ${m.dias <= 0 ? "vence hoje" : `vence em ${plural(m.dias, "dia", "dias")}`}`;
  if (m.tipo === "convite_parado") return `Convite sem acesso há ${plural(m.dias, "dia", "dias")}`;
  if (m.diagnostico === true) return "Sem treino atribuído · já respondeu o diagnóstico: a periodização sai pronta";
  if (m.diagnostico === false) return "Sem treino atribuído · ainda não respondeu o diagnóstico";
  return "Sem treino atribuído";
}

function mensagemPara(item) {
  const nome = primeiroNome(item.nome);
  const tipo = item.principal.tipo;
  if (tipo === "saldo") return `Oi, ${nome}! Seu pacote de aulas está acabando. Quer renovar para continuar treinando? Me diz o melhor dia e eu já deixo reservado.`;
  if (tipo === "pagamento" && item.principal.avulso) return `Oi, ${nome}! Tem um pagamento de aula em aberto. Consegue acertar pelo Pix no app? Qualquer dúvida, me chama.`;
  if (tipo === "pagamento") return `Oi, ${nome}! Sua mensalidade está em aberto. Consegue acertar pelo Pix no app? Qualquer dúvida, me chama.`;
  if (tipo === "sumiu") return `Oi, ${nome}! Notei que faz alguns dias que você não treina. Está tudo bem? Posso ajustar algo no seu plano pra ficar mais fácil?`;
  if (tipo === "faltas") return `Oi, ${nome}! Vi que você faltou algumas vezes nas últimas semanas. Aconteceu alguma coisa? Podemos ajustar os horários pra ficar mais fácil pra você.`;
  if (tipo === "queda") return `Oi, ${nome}! Percebi que a sua frequência caiu um pouco nas últimas semanas. Está tudo bem? Se a rotina apertou, a gente adapta o treino.`;
  if (tipo === "sem_checkin") return `Oi, ${nome}! Faz um tempo que não recebo o seu check-in da semana. Leva 3 toques e me ajuda a cuidar do seu treino. Como você está?`;
  if (tipo === "ciclo") return `Oi, ${nome}! Seu ciclo de treino terminou. Como você está se sentindo? Vou preparar o próximo e ajustar ao que você conseguiu fazer.`;
  if (tipo === "checkin_diario") return `Oi, ${nome}! Pelos seus últimos check-ins vi que você não está tão bem nos últimos dias. Quer me contar o que está pegando? Se precisar, deixo o treino mais leve.`;
  if (tipo === "saude") return `Oi, ${nome}! Para cuidar bem do seu treino, preciso saber se você já tem liberação do seu médico para treinar. Pode me mandar o atestado ou o que ele disse?`;
  if (tipo === "sem_contato") return `Oi, ${nome}! Faz alguns dias que a gente não conversa. Como estão os treinos e o resto da rotina? Qualquer coisa, me chama.`;
  if (tipo === "reposicao") return `Oi, ${nome}! Você tem aula para repor. Qual dia e horário ficam bons pra você nos próximos dias?`;
  if (tipo === "convite_parado") return `Oi, ${nome}! Você conseguiu entrar no app do Foco Personal? Se o link não funcionou, me avisa que eu te mando outro.`;
  if (item.principal.diagnostico === true) return `Oi, ${nome}! Recebi as suas respostas e já estou montando o seu treino. Em breve ele aparece no app.`;
  return `Oi, ${nome}! Vou montar seu treino essa semana. Responda o seu perfil de treino no app (leva 2 minutos): objetivo, rotina e dores que eu preciso saber.`;
}

// alertas: /api/alertas · pendencias: cobranças pendentes de /api/pagamentos · alunos: para achar o telefone.
// Devolve um item por aluno: { alunoId, nome, telefone, motivos: [{ tipo, dias, texto }], principal, mensagem, urgente }.
export function montarItensAlunos({ alertas = [], pendencias = [], alunos = [], hojeIso }) {
  const hoje = hojeIso || hojeLocal();
  const telefones = new Map((alunos || []).map((a) => [a.id, a.telefone]));
  const modalidades = new Map((alunos || []).map((a) => [a.id, tipoDe(a)]));
  const porAluno = new Map();
  const pegar = (alunoId, nome, telefone) => {
    if (!porAluno.has(alunoId)) porAluno.set(alunoId, { alunoId, nome, telefone: telefone || telefones.get(alunoId) || null, modalidade: modalidades.get(alunoId) || null, motivos: [] });
    return porAluno.get(alunoId);
  };

  for (const a of alertas || []) {
    const item = pegar(a.alunoId, a.nome, a.telefone);
    item.motivos.push({ tipo: a.tipo, dias: a.dias ?? (a.tipo === "saldo" ? null : 0), ...(a.tipo === "saldo" ? { saldo: a.saldo, situacao: a.situacao } : {}), ...(a.creditos ? { creditos: a.creditos } : {}), ...(a.diagnostico !== undefined ? { diagnostico: a.diagnostico } : {}), ...(a.qtd ? { qtd: a.qtd } : {}), ...(a.antes !== undefined ? { antes: a.antes, agora: a.agora } : {}), ...(a.aguardando ? { aguardando: true } : {}), ...(a.chamadoDias !== undefined ? { chamadoDias: a.chamadoDias } : {}), ...(a.leituras ? { leituras: a.leituras } : {}), ...(a.tipo === "ciclo" ? { aderencia: a.aderencia, feitas: a.feitas, previstas: a.previstas, semanas: a.semanas, decisao: a.decisao } : {}) });
    if (a.contatoDias !== undefined) item.contatoDias = a.contatoDias;
  }
  // Cobrança vencida: uma linha por aluno, pela mais antiga.
  const atrasoPorAluno = new Map();
  for (const p of pendencias || []) {
    if (String(p.data).slice(0, 10) >= hoje.slice(0, 10)) continue;
    const dias = diasDesde(p.data, hoje);
    const atual = atrasoPorAluno.get(p.alunoId);
    if (!atual || dias > atual.dias) atrasoPorAluno.set(p.alunoId, { dias, nome: p.alunoNome });
  }
  for (const [alunoId, { dias, nome }] of atrasoPorAluno) {
    const item = pegar(alunoId, nome);
    item.motivos.push({ tipo: "pagamento", dias, ...(item.modalidade === "avulso" ? { avulso: true } : {}) });
  }

  const itens = [];
  for (const item of porAluno.values()) {
    item.motivos.sort((x, y) => PESO[x.tipo] - PESO[y.tipo] || y.dias - x.dias);
    item.motivos = item.motivos.map((m) => ({ ...m, texto: textoMotivo(m) }));
    item.principal = item.motivos[0];
    item.rotulo = ROTULO[item.principal.tipo];
    item.urgente = item.motivos.some((m) => URGENTES.includes(m.tipo));
    // Já chamado: todos os motivos esperam a resposta do aluno (o servidor decide pelo prazo que o personal escolheu).
    item.aguardando = item.motivos.every((m) => m.aguardando);
    const chamados = item.motivos.filter((m) => m.chamadoDias !== undefined).map((m) => m.chamadoDias);
    if (chamados.length) item.chamadoDias = Math.min(...chamados);
    item.mensagem = mensagemPara(item);
    itens.push(item);
  }
  itens.sort((x, y) => PESO[x.principal.tipo] - PESO[y.principal.tipo] || y.principal.dias - x.principal.dias || String(x.nome).localeCompare(String(y.nome), "pt-BR"));
  return itens;
}

// Resumo em uma linha, para a faixa de "Hoje": "2 alunos para chamar · 1 vídeo para corrigir".
export function resumoAtencao({ itensAlunos = [], novidades = 0, videos = 0, ajustes = 0, cuidados = 0, aguardando = 0, chamados = 0, interessados = 0, remarcacoes = 0, revisoes = 0, semMensalidade = 0, semPix = false }) {
  const partes = [];
  if (aguardando) partes.push(plural(aguardando, "aluno esperando aprovação", "alunos esperando aprovação"));
  if (interessados) partes.push(plural(interessados, "pedido para treinar", "pedidos para treinar"));
  if (itensAlunos.length) partes.push(plural(itensAlunos.length, "aluno para chamar", "alunos para chamar"));
  if (remarcacoes) partes.push(plural(remarcacoes, "pedido de remarcação", "pedidos de remarcação"));
  if (revisoes) partes.push(plural(revisoes, "treino para revisar", "treinos para revisar"));
  if (semMensalidade) partes.push(plural(semMensalidade, "aluno sem mensalidade", "alunos sem mensalidade"));
  if (semPix) partes.push("chave Pix por cadastrar");
  if (videos) partes.push(plural(videos, "vídeo para corrigir", "vídeos para corrigir"));
  if (ajustes) partes.push(plural(ajustes, "ajuste de treino", "ajustes de treino"));
  if (novidades) partes.push(plural(novidades, "novidade", "novidades"));
  if (cuidados) partes.push(plural(cuidados, "aviso de cuidado", "avisos de cuidado"));
  if (chamados) partes.push(plural(chamados, "aluno aguardando retorno", "alunos aguardando retorno"));
  return partes.join(" · ");
}

export function totalAtencao({ itensAlunos = [], novidades = 0, videos = 0, ajustes = 0, cuidados = 0, aguardando = 0, interessados = 0, remarcacoes = 0, revisoes = 0, semMensalidade = 0, semPix = false }) {
  return (semMensalidade > 0 ? 1 : 0) + (semPix ? 1 : 0) + (aguardando || 0) + (interessados || 0) + itensAlunos.length + (videos > 0 ? 1 : 0) + (novidades > 0 ? 1 : 0) + (ajustes || 0) + (cuidados || 0) + (remarcacoes || 0) + (revisoes > 0 ? 1 : 0);
}

// Pedidos de remarcação: o aluno avisou que não vai e sugeriu horários, e ainda não foi resolvido. A mesma regra vale na lista (Reposicao.jsx) e na contagem da Atenção.
export const pedidosDeRemarcacao = (faltas = [], resolvidos = new Set()) => faltas.filter((f) => !resolvidos.has(f.id) && f.origem === "aluno" && f.estado !== "reposta" && (f.sugestoes || []).length > 0);
