// Fila de decisões da Hoje: junta o que antes se dividia entre o Hoje e a Atenção numa fila só, uma decisão por vez.
// Não há regra nova aqui: quem aparece e por quê continua vindo do servidor e das regras que o personal ligou.
// Este arquivo só ordena e escreve o que o cartão mostra. Cada decisão traz as ações pelo nome (`acao`); quem executa é a tela.
import { plural } from "./format.js";
import { tipoDe } from "./tipoAluno.js";

const MIN = 60000;
const DIA = 24 * 60 * 60000;

// Posto de cada decisão: o menor vem primeiro. Quem está no local passa na frente de tudo; depois dor, horário e dinheiro.
const POSTO = { chegou: 0, proximo: 1, dor: 2, remarcacao: 3, aprovar: 4, urgente: 5, saldo: 6, interessado: 7, video: 8, aluno: 9, ajuste: 10, revisao: 11, cuidado: 12, rotina: 13 };

const URGENTES = ["pagamento", "sumiu", "faltas"];
const ROTINA = ["convite_parado", "sem_treino", "sem_contato"];
const VERMELHO = ["pagamento", "sumiu", "faltas"];

const hora = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const diaMes = (iso) => `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)}`;
const diasDesde = (iso, agoraMs) => {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : Math.max(0, Math.floor((agoraMs - t) / DIA));
};
export const reais = (centavos) => (Number(centavos || 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: centavos % 100 ? 2 : 0, maximumFractionDigits: 2 });
const kg = (n) => String(Math.round(Number(n) * 100) / 100).replace(".", ",");
const diaOuDias = (n) => (n === 1 ? "dia" : "dias");

const selo = (tom, texto) => ({ tom, texto });
const tomDoMotivo = (tipo) => (VERMELHO.includes(tipo) ? "erro" : "atn");
const acao = (nome, rotulo) => ({ acao: nome, rotulo });

const FICHA = acao("ficha", "Abrir a ficha");

// Aluno sem treino: o botão depende de ele já ter respondido o diagnóstico.
const acaoSemTreino = (m) => (m.diagnostico === true ? acao("montar-diagnostico", "Montar com o diagnóstico") : m.diagnostico === false ? acao("pedir-diagnostico", "Pedir diagnóstico") : acao("montar", "Montar treino"));

// Quem apertou "Cheguei". Os que esperam vêm antes de quem já está em atendimento, na ordem de chegada.
function deChegada({ presentes, porId, itensAlunos, eventos, agoraMs }) {
  return (presentes || [])
    .filter((p) => (p.origens || []).includes("chegada") && porId.has(p.alunoId))
    .map((p) => ({ ...p, emAtendimento: (p.origens || []).includes("atendimento") }))
    .sort((a, b) => a.emAtendimento - b.emAtendimento || String(a.quando || "").localeCompare(String(b.quando || "")))
    .map((p) => {
      const aluno = porId.get(p.alunoId);
      const pendencias = (itensAlunos || []).find((i) => i.alunoId === p.alunoId)?.motivos || [];
      const minutos = p.quando ? Math.max(0, Math.round((agoraMs - Date.parse(p.quando)) / MIN)) : null;
      const contaMinutos = !p.emAtendimento && minutos !== null && minutos <= 99;
      const marcado = (eventos || []).find((e) => e.alunoId === p.alunoId);
      return {
        id: `chegou:${p.alunoId}`,
        posto: POSTO.chegou,
        classe: "chegou",
        alunoId: p.alunoId,
        nome: aluno.nome,
        selos: [selo("ok", "✓ Chegou"), ...pendencias.slice(0, 2).map((m) => selo(tomDoMotivo(m.tipo), m.rotulo))],
        numero: contaMinutos ? String(minutos) : p.quando ? hora(p.quando) : null,
        unidade: contaMinutos ? (minutos === 1 ? "minuto esperando" : "minutos esperando") : p.emAtendimento ? "chegou, em atendimento" : "chegou",
        frase: p.emAtendimento ? "O atendimento está aberto." : `${marcado ? `Marcado às ${hora(marcado.quando)}. ` : ""}Abre o treino do dia, as cargas e a presença.`,
        motivo: p.emAtendimento ? "Em atendimento" : "Chegou",
        tom: "ok",
        primario: acao("atender", p.emAtendimento ? "Continuar atendimento" : "Atender agora"),
        secundario: FICHA,
      };
    });
}

// O próximo compromisso, quando está em cima da hora: até 60 minutos antes e 30 depois do horário.
function deProximo({ eventos, porId, jaNoLocal, agoraMs }) {
  const e = (eventos || []).find((x) => {
    const t = Date.parse(x.quando);
    return t >= agoraMs - 30 * MIN && t <= agoraMs + 60 * MIN;
  });
  if (!e || (e.alunoId && jaNoLocal.has(e.alunoId))) return [];
  const atende = String(e.destino || "").startsWith("/treinador/atendimento/");
  return [{
    id: `proximo:${e.id}`,
    posto: POSTO.proximo,
    classe: "proximo",
    alunoId: e.alunoId && porId.has(e.alunoId) ? e.alunoId : null,
    nome: e.nome || e.titulo,
    selos: [],
    numero: hora(e.quando),
    unidade: "horário marcado",
    frase: e.nome && e.titulo ? e.titulo : "",
    motivo: `Às ${hora(e.quando)}`,
    tom: "ok",
    primario: acao("abrir", atende ? "Iniciar atendimento" : "Abrir"),
    secundario: e.alunoId ? FICHA : null,
    dados: { destino: e.destino },
  }];
}

// Um aluno para chamar: uma decisão por aluno, com o número do motivo principal.
function deAluno(item, pendencias, hojeIso) {
  const m = item.principal;
  const tipo = m.tipo;
  const base = {
    id: `aluno:${item.alunoId}:${tipo}`,
    posto: URGENTES.includes(tipo) ? POSTO.urgente : tipo === "saldo" ? POSTO.saldo : ROTINA.includes(tipo) ? POSTO.rotina : POSTO.aluno,
    classe: "aluno",
    alunoId: item.alunoId,
    nome: item.nome,
    selos: item.motivos.slice(0, 3).map((x) => selo(tomDoMotivo(x.tipo), x.rotulo)),
    numero: null,
    unidade: "",
    frase: `“${item.mensagem}”`,
    nota: item.motivos.length > 1 ? `Também: ${item.motivos.slice(1).map((x) => x.texto).join(". ")}` : "",
    motivo: item.motivos.map((x) => x.rotulo).join(" · "),
    tom: tomDoMotivo(tipo),
    primario: acao("whatsapp", "Enviar mensagem"),
    secundario: FICHA,
    extras: [],
    dados: { item },
  };
  const comNumero = (numero, unidade) => Object.assign(base, { numero: String(numero), unidade });

  if (tipo === "pagamento") {
    // A cobrança vencida mais antiga: a mesma conta que a lista usa para dizer há quantos dias está em atraso.
    const vencidas = (pendencias || []).filter((p) => p.alunoId === item.alunoId && String(p.data).slice(0, 10) < hojeIso).sort((a, b) => String(a.data).localeCompare(String(b.data)));
    const atraso = `venceu há ${plural(m.dias, "dia", "dias")}`;
    if (vencidas[0]?.valor) comNumero(reais(vencidas[0].valor), `reais, ${atraso}`);
    else comNumero(m.dias, `${diaOuDias(m.dias)} de atraso`);
    base.primario = acao("whatsapp", "Cobrar no WhatsApp");
    if (vencidas[0]?.id) {
      base.secundario = acao("pago", "Já recebi");
      base.dados.pagamentoId = vencidas[0].id;
    }
  } else if (tipo === "sumiu") comNumero(m.dias, `${diaOuDias(m.dias)} sem treinar`);
  else if (tipo === "faltas") comNumero(m.qtd, "faltas em 3 semanas");
  else if (tipo === "queda") comNumero(m.agora, `${diaOuDias(m.agora)} de treino em 2 semanas, contra ${m.antes} antes`);
  else if (tipo === "sem_checkin") comNumero(m.dias, `${diaOuDias(m.dias)} sem responder o check-in`);
  else if (tipo === "sem_contato") comNumero(m.dias, `${diaOuDias(m.dias)} sem contato`);
  else if (tipo === "convite_parado") comNumero(m.dias, `${diaOuDias(m.dias)} com o convite sem acesso`);
  else if (tipo === "ciclo") {
    comNumero(`${m.aderencia}%`, `de aderência: ${m.feitas} de ${m.previstas} sessões em ${m.semanas} semanas`);
    // O que decide o botão é a sugestão; a mensagem segue pronta no "Enviar mensagem".
    base.frase = m.decisao === "progredir" ? "O próximo ciclo pode progredir." : "Sugiro recomeçar mais leve.";
    base.primario = acao("renovar", "Renovar ciclo");
    base.secundario = acao("whatsapp", "Enviar mensagem");
  } else if (tipo === "saldo") {
    if (m.situacao === "acabou") comNumero(m.dias, `${diaOuDias(m.dias)} com o pacote acabado`);
    else comNumero(m.saldo, `${m.saldo === 1 ? "aula restante" : "aulas restantes"}${m.dias != null ? `, vence em ${plural(m.dias, "dia", "dias")}` : ""}`);
    base.primario = acao("whatsapp", "Oferecer pacote");
    base.secundario = acao("cobranca", "Ver o pacote");
  } else if (tipo === "reposicao") {
    comNumero(m.creditos || 1, `${(m.creditos || 1) === 1 ? "reposição" : "reposições"} para marcar, ${m.dias <= 0 ? "vence hoje" : `vence em ${plural(m.dias, "dia", "dias")}`}`);
    base.primario = acao("reposicao", "Marcar reposição");
    base.secundario = acao("whatsapp", "Enviar mensagem");
  } else if (tipo === "sem_treino") {
    base.frase = m.texto;
    base.primario = acaoSemTreino(m);
    base.secundario = acao("whatsapp", "Enviar mensagem");
  } else {
    base.frase = m.texto;
  }

  // As ações que antes eram botões extras na Atenção continuam à mão quando o motivo não é o principal.
  const tem = (t) => item.motivos.some((x) => x.tipo === t);
  const usadas = [base.primario.acao, base.secundario?.acao];
  if (tem("reposicao") && !usadas.includes("reposicao")) base.extras.push(acao("reposicao", "Marcar reposição"));
  if (tem("ciclo") && !usadas.includes("renovar")) base.extras.push(acao("renovar", "Renovar ciclo"));
  if (tem("sem_treino") && tipo !== "sem_treino") base.extras.push(acaoSemTreino(item.motivos.find((x) => x.tipo === "sem_treino")));
  return base;
}

function deRemarcacao(f, agoraMs) {
  const primeira = f.sugestoes[0];
  return {
    id: `remarcacao:${f.id}`,
    posto: POSTO.remarcacao,
    classe: "remarcacao",
    alunoId: f.alunoId,
    nome: f.alunoNome,
    selos: [selo("atn", "Pediu para remarcar")],
    numero: diaMes(f.ocorrencia),
    unidade: `às ${hora(f.ocorrencia)}, não vai poder`,
    frase: `${f.motivo ? `${f.motivo}. ` : ""}Sugeriu ${f.sugestoes.map((s) => `${diaMes(s)} às ${hora(s)}`).join(" ou ")}.`,
    motivo: "Remarcação",
    tom: "atn",
    primario: acao("aceitar", `Aceitar ${diaMes(primeira)} às ${hora(primeira)}`),
    secundario: acao("outro-horario", "Outros horários"),
    dados: { falta: f, inicio: primeira, atrasado: Date.parse(primeira) < agoraMs },
  };
}

const TIPO_ESCOLHIDO = { presencial: "presencial", consultoria: "consultoria", avulso: "avulso" };

function deAprovacao(a, agoraMs) {
  const dias = a.criadoEm ? diasDesde(a.criadoEm, agoraMs) : 0;
  const tipo = TIPO_ESCOLHIDO[a.tipo] || "consultoria";
  return {
    id: `aprovar:${a.id}`,
    posto: POSTO.aprovar,
    classe: "aprovar",
    alunoId: a.id,
    nome: a.nome,
    selos: [selo("atn", "Aguardando aprovação")],
    numero: dias > 0 ? String(dias) : null,
    unidade: dias > 0 ? `${diaOuDias(dias)} esperando` : "",
    frase: "Cadastrou-se com o seu código. Só entra no app depois que você aprovar.",
    motivo: "Aprovar",
    tom: "atn",
    primario: acao("aprovar", `Aprovar como ${tipo}`),
    secundario: acao("decidir", "Escolher ou recusar"),
    dados: { aluno: a, tipo },
  };
}

function deInteressado(i, agoraMs) {
  const dias = i.retomar ? i.chamadoDias : diasDesde(i.criadoEm, agoraMs);
  return {
    id: `interessado:${i.id}`,
    posto: POSTO.interessado,
    classe: "interessado",
    alunoId: null,
    nome: i.nome,
    selos: [selo("atn", i.retomar ? "Sem resposta" : "Quer treinar")],
    numero: dias > 0 ? String(dias) : null,
    unidade: dias > 0 ? (i.retomar ? `${diaOuDias(dias)} desde o seu contato` : `${diaOuDias(dias)} desde o pedido`) : "",
    frase: i.mensagem ? i.mensagem.replace("[Pré-cadastro] ", "") : i.servico ? `Pediu: ${i.servico}.` : "Pediu pela sua página pública.",
    motivo: "Novo pedido",
    tom: "atn",
    primario: acao("chamar", "Chamar no WhatsApp"),
    secundario: acao("pedido", "Ver o pedido"),
    dados: { interessado: i },
  };
}

function deVideo(v, agoraMs) {
  const dias = diasDesde(v.enviadoEm, agoraMs);
  return {
    id: `video:${v.id}`,
    posto: POSTO.video,
    classe: "video",
    alunoId: v.alunoId,
    nome: v.alunoNome,
    selos: [selo("atn", "Espera resposta")],
    numero: dias > 0 ? String(dias) : null,
    unidade: dias > 0 ? `${diaOuDias(dias)} esperando` : "",
    frase: `Vídeo de técnica: ${v.exercicioNome}.`,
    motivo: "Vídeo",
    tom: "atn",
    primario: acao("video", "Assistir e responder"),
    secundario: FICHA,
  };
}

const AJUSTE = { subir: ["ok", "Subir carga"], reduzir: ["atn", "Reduzir carga"], trocar: ["erro", "Dor: trocar exercício"], atrasado: ["atn", "Treino parado"], retorno: ["atn", "Voltando de pausa"] };

function deAjuste(i) {
  const [tom, rotulo] = AJUSTE[i.acao] || AJUSTE.reduzir;
  const d = {
    id: `ajuste:${i.alunoId}:${i.chave}`,
    posto: i.acao === "trocar" ? POSTO.dor : POSTO.ajuste,
    classe: "ajuste",
    alunoId: i.alunoId,
    nome: i.alunoNome,
    selos: [selo(tom, rotulo)],
    numero: null,
    unidade: "",
    frase: i.motivo,
    motivo: rotulo,
    tom,
    primario: acao("entendi", "Entendi"),
    secundario: FICHA,
    dados: { ajuste: i },
  };
  if (i.acao === "subir" && i.status === "pendente") {
    Object.assign(d, { numero: kg(i.para), unidade: `kg em ${i.exercicio}, hoje está em ${kg(i.de)}`, primario: acao("aprovar-carga", `Aprovar ${kg(i.para)} kg`), secundario: acao("dispensar", `Manter ${kg(i.de)} kg`) });
  } else if (i.acao === "trocar") {
    Object.assign(d, { primario: acao("trocar", "Trocar o exercício"), secundario: acao("dispensar", "Dispensar") });
  }
  return d;
}

const SINAL = { dor: ["erro", "Dor"], esforco: ["atn", "Esforço alto"], parcial: ["atn", "Parou antes"] };

function deRevisao(i) {
  const r = i.resumo || {};
  const corrida = i.tipo === "corrida";
  const sinais = i.sinais || [];
  return {
    id: `revisao:${i.tipo}:${i.id}`,
    posto: sinais.includes("dor") ? POSTO.dor : POSTO.revisao,
    classe: "revisao",
    alunoId: i.alunoId,
    nome: i.nome,
    selos: sinais.length ? sinais.map((s) => selo(SINAL[s][0], SINAL[s][1])) : [selo("ok", "✓ Treinou")],
    numero: corrida ? (r.km != null ? String(r.km).replace(".", ",") : null) : r.series != null ? `${r.series}/${r.previstas}` : null,
    unidade: corrida ? "km de corrida" : "séries feitas",
    frase: [i.titulo, r.minutos ? `${r.minutos} min` : null, r.esforco ? `esforço ${r.esforco}` : null].filter(Boolean).join(" · "),
    motivo: sinais.includes("dor") ? "Dor" : "Para revisar",
    tom: sinais.includes("dor") ? "erro" : "ok",
    primario: acao("ver-treino", corrida ? "Ver a corrida" : "Ver o treino"),
    secundario: acao("revisado", "Marcar como visto"),
    dados: { revisao: i },
  };
}

function deCuidado(c) {
  const encaixe = c.tipo === "agenda";
  return {
    id: `cuidado:${c.alunoId}:${c.tipo}:${c.chave}`,
    posto: POSTO.cuidado,
    classe: "cuidado",
    alunoId: c.alunoId,
    nome: c.nome,
    selos: [selo("atn", c.titulo)],
    numero: null,
    unidade: "",
    frase: c.mensagem ? `“${c.mensagem}”` : c.detalhe,
    // O que motivou o aviso e, antes do toque, o que ele vai fazer: os horários do encaixe e se o celular do aluno será avisado.
    nota: [c.mensagem ? c.detalhe : "", c.resumoProposta ? `Horários propostos: ${c.resumoProposta}` : "", c.mensagem && !encaixe && c.pushAtivo === false ? "Sem aviso no celular: fica só no sino do app." : ""].filter(Boolean).join(" · "),
    motivo: c.titulo,
    tom: "atn",
    primario: c.mensagem ? acao("enviar-cuidado", encaixe ? "Encaixar e avisar" : "Enviar pelo app") : acao("abrir-link", c.link?.rotulo || "Abrir"),
    secundario: acao("cuidado", "Ver opções"),
    dados: { cuidado: c },
  };
}

// Monta a fila inteira. Tudo é opcional: fonte que não carregou simplesmente não entra.
export function montarFila({ agoraMs = Date.now(), hojeIso = "", alunos = [], presentes = [], eventos = [], itensAlunos = [], pendencias = [], aguardando = [], interessados = [], pedidos = [], videos = [], ajustes = [], revisoes = [], cuidados = [] } = {}) {
  const porId = new Map((alunos || []).map((a) => [a.id, a]));
  const chegadas = deChegada({ presentes, porId, itensAlunos, eventos, agoraMs });
  const jaNoLocal = new Set((presentes || []).map((p) => p.alunoId));
  const itens = [
    ...chegadas,
    ...deProximo({ eventos, porId, jaNoLocal, agoraMs }),
    ...ajustes.filter((i) => i.status === "pendente" || i.status === "aviso").map(deAjuste),
    ...revisoes.map(deRevisao),
    ...pedidos.map((f) => deRemarcacao(f, agoraMs)),
    ...aguardando.map((a) => deAprovacao(a, agoraMs)),
    ...itensAlunos.map((i) => deAluno(i, pendencias, hojeIso)),
    ...interessados.map((i) => deInteressado(i, agoraMs)),
    ...videos.filter((v) => v.status === "pendente").map((v) => deVideo(v, agoraMs)),
    ...cuidados.map(deCuidado),
  ];
  // O tipo do aluno (presencial, consultoria ou avulso) acompanha a decisão: é o que o cartão e o filtro mostram.
  for (const d of itens) d.modalidade = d.alunoId && porId.has(d.alunoId) ? tipoDe(porId.get(d.alunoId)) : null;
  return itens.map((d, ordem) => ({ d, ordem })).sort((a, b) => a.d.posto - b.d.posto || a.ordem - b.ordem).map((x) => x.d);
}

// "Depois" manda para o fim da fila (na ordem em que foi adiado); o que o personal escolhe em "Ver fila" passa para a frente.
export function ordenarFila(itens, { adiados = [], frente = null } = {}) {
  const fim = new Map(adiados.map((id, k) => [id, k]));
  const antes = itens.filter((d) => !fim.has(d.id));
  const depois = itens.filter((d) => fim.has(d.id)).sort((a, b) => fim.get(a.id) - fim.get(b.id));
  const lista = [...antes, ...depois];
  const escolhido = frente ? lista.find((d) => d.id === frente) : null;
  return escolhido ? [escolhido, ...lista.filter((d) => d !== escolhido)] : lista;
}

// "3 de 7": o que já passou pela fila hoje e não está mais nela conta como resolvido.
export function progressoDaFila(vistos, itens) {
  const atuais = new Set(itens.map((d) => d.id));
  const resolvidos = (vistos || []).filter((id) => !atuais.has(id)).length;
  const total = resolvidos + itens.length;
  return { resolvidos, total, posicao: itens.length ? resolvidos + 1 : total };
}

export const filtrarPorModalidade = (itens, modalidade) => (modalidade === "todos" ? itens : itens.filter((d) => d.modalidade === modalidade));
