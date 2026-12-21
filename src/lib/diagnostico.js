import { OBJETIVOS } from "./perfilAluno.js";
import { REGIOES_CUIDADO, rotuloRegiao } from "./saude.js";
import { MODALIDADES } from "./modalidades.js";

// Diagnóstico do aluno (as mesmas opções de functions/lib/diagnostico.js; um teste confere que não se separam).
// Cada pergunta diz o tipo da resposta e em que passo do formulário aparece. Tudo é opcional: o que o aluno deixar em branco
// vira aviso ao personal na hora de prescrever, com a alternativa que o sistema usou.
export { MODALIDADES };
export const EXPERIENCIAS = [["nunca", "Nunca treinei"], ["ate6m", "Menos de 6 meses"], ["6m_2a", "De 6 meses a 2 anos"], ["mais2a", "Mais de 2 anos"]];
export const SITUACOES = [["treinando", "Estou treinando"], ["parou_1_3m", "Parei há 1 a 3 meses"], ["parou_3m_mais", "Parei há mais de 3 meses"]];
export const MINUTOS = [[30, "30 min"], [45, "45 min"], [60, "1 hora"], [90, "1h30"]];
export const LOCAIS = [["academia", "Academia completa"], ["maquinas", "Academia simples (só máquinas)"], ["casa", "Em casa"]];
export const EQUIPAMENTOS = [["halteres", "Halteres"], ["elasticos", "Elásticos"], ["barra", "Barra fixa"], ["banco", "Banco"], ["nenhum", "Nada, só o peso do corpo"]];
export const CONDICOES = [["hipertensao", "Pressão alta"], ["diabetes", "Diabetes"], ["cardiopatia", "Problema de coração"], ["asma", "Asma"], ["osteoporose", "Osteoporose"], ["gestante", "Gestação"], ["cirurgia", "Cirurgia recente"], ["hernia", "Hérnia de disco"], ["nenhum", "Nenhuma dessas"]];
export const SONOS = [["menos6", "Menos de 6 h"], ["6a7", "6 a 7 h"], ["7a8", "7 a 8 h"], ["mais8", "Mais de 8 h"]];
export const ESTRESSES = [["baixo", "Baixo"], ["medio", "Médio"], ["alto", "Alto"]];
export const FOCOS = [["gluteo", "Glúteos"], ["abdomen", "Abdômen e core"], ["peito", "Peitoral"], ["costas", "Costas"], ["nenhum", "Sem preferência"]];
export const CUIDADOS = [...REGIOES_CUIDADO, ["nenhum", "Não sinto nada"]];
// Perguntas que alimentam os testes sugeridos (functions/lib/testes-sugeridos.js).
export const ESPORTES = [["futebol", "Futebol"], ["corrida", "Corrida de rua"], ["lutas", "Lutas"], ["natacao", "Natação"], ["ciclismo", "Ciclismo"], ["outro", "Outro esporte"], ["nenhum", "Nenhum"]];
export const CONCURSOS = [["pf", "Polícia Federal"], ["prf", "PRF"], ["espcex", "Exército (EsPCEx)"], ["bombeiros", "Bombeiros"], ["outro", "Outro concurso"], ["nenhum", "Não vou prestar"]];
export const QUEDAS = [["caiu", "Caí pelo menos uma vez"], ["instavel", "Me sinto instável ao andar"], ["medo", "Tenho medo de cair"], ["nenhum", "Nenhuma destas"]];
export const FUNCOES = [["tranquilo", "Sim, com facilidade"], ["custa", "Sim, mas custa"], ["nao_consigo", "Não consigo"]];
export const RECURSOS = [["cadeira", "Cadeira firme"], ["rua", "Rua ou pista plana"], ["barra", "Barra fixa"], ["piscina", "Piscina"], ["nenhum", "Nada disso"]];
// Anamnese de corrida (alimenta a sugestão de plano do personal; functions/lib/corrida-sugestao.js).
export const CORRIDA_TEMPO = [["nunca", "Nunca corri"], ["ate6m", "Menos de 6 meses"], ["6m_2a", "De 6 meses a 2 anos"], ["mais2a", "Mais de 2 anos"]];
export const CORRIDA_KM = [["zero", "Hoje não corro"], ["ate10", "Até 10 km por semana"], ["10a25", "10 a 25 km"], ["25a45", "25 a 45 km"], ["mais45", "Mais de 45 km"]];
export const CORRIDA_PROVAS = [["5k", "5 km"], ["10k", "10 km"], ["15k", "15 km"], ["21k", "Meia maratona (21 km)"], ["30k", "30 km"], ["42k", "Maratona (42 km)"], ["55k", "55 km"], ["ultra", "Ultramaratona"], ["nenhuma", "Ainda não sei"]];
export const CORRIDA_DIAS = [3, 4, 5, 6].map((n) => [n, String(n)]);
export const CORRIDA_5K = [["nao_sei", "Não sei"], ["ate20", "Menos de 20 min"], ["20a25", "20 a 25 min"], ["25a30", "25 a 30 min"], ["30a40", "30 a 40 min"], ["mais40", "Mais de 40 min"]];
export const CORRIDA_LESOES = [["joelho", "Joelho"], ["canela", "Canela"], ["tendao", "Tendão de Aquiles"], ["pe", "Pé ou fascite"], ["quadril", "Quadril"], ["costas", "Costas"], ["nenhum", "Nenhuma"]];
export const CORRIDA_LONGAO = [["sabado", "Sábado"], ["domingo", "Domingo"], ["livre", "Tanto faz"]];
export const CORRIDA_SEGUIDO = [["nao", "Não consigo correr 1 minuto"], ["ate5", "Até 5 minutos"], ["5a10", "De 5 a 10 minutos"], ["10a20", "De 10 a 20 minutos"], ["20a30", "De 20 a 30 minutos"], ["mais30", "Mais de 30 minutos"]];
export const CORRIDA_MAIOR = [["nenhum", "Nenhum, não corro"], ["ate3", "Até 3 km"], ["3a6", "De 3 a 6 km"], ["6a10", "De 6 a 10 km"], ["10a16", "De 10 a 16 km"], ["mais16", "Mais de 16 km"]];
export const CORRIDA_RETORNO = [["nao", "Não"], ["liberado", "Sim, e já fui liberado para correr"], ["aguardando", "Sim, ainda sem liberação"]];
const correndo = (r) => ["corrida", "ambos"].includes(r.modalidade) || r.esporte === "corrida" || ["5k", "10k", "15k", "21k", "30k", "42k", "55k", "ultra"].includes(r.corridaProva);
// Pergunta que só aparece para quem tem 60 anos ou mais.
const idoso = (r, c) => !!c && c.idade !== null && c.idade >= 60;

// Os passos do formulário e as perguntas de cada um. tipo: um (uma escolha) · varios (várias) · texto · data.
export const PASSOS = [
  { id: "objetivo", titulo: "Seu objetivo", dica: "Para o treino ter a sua cara.", perguntas: [
    { id: "objetivo", titulo: "Qual é o seu principal objetivo?", tipo: "um", opcoes: OBJETIVOS },
    { id: "modalidade", titulo: "O que você quer treinar?", tipo: "um", opcoes: MODALIDADES },
    { id: "foco", titulo: "Quer dar mais atenção a alguma parte do corpo?", tipo: "um", opcoes: FOCOS },
    { id: "metaTexto", titulo: "Tem um evento ou meta com data? (opcional)", tipo: "texto", max: 120, marcador: "Ex.: casamento, corrida de 10 km" },
    { id: "metaData", titulo: "Para quando?", tipo: "data" },
  ] },
  { id: "rotina", titulo: "Sua rotina de treino", dica: "Para montar a semana que cabe na sua vida.", perguntas: [
    { id: "experiencia", titulo: "Há quanto tempo você treina?", tipo: "um", opcoes: EXPERIENCIAS },
    { id: "situacao", titulo: "Como está o seu treino hoje?", tipo: "um", opcoes: SITUACOES },
    { id: "dias", titulo: "Quantos dias por semana você consegue treinar?", tipo: "um", opcoes: [1, 2, 3, 4, 5, 6].map((n) => [n, String(n)]) },
    { id: "minutos", titulo: "Quanto tempo você tem por treino?", tipo: "um", opcoes: MINUTOS },
    { id: "local", titulo: "Onde você vai treinar?", tipo: "um", opcoes: LOCAIS },
    { id: "equipamentos", titulo: "Que equipamentos você tem em casa?", tipo: "varios", opcoes: EQUIPAMENTOS, quando: (r) => r.local === "casa" },
  ] },
  { id: "saude", titulo: "Sua saúde", dica: "Só o seu personal vê estas respostas.", perguntas: [
    { id: "cuidados", titulo: "Sente dor ou tem lesão em algum lugar?", tipo: "varios", opcoes: CUIDADOS },
    { id: "dorTexto", titulo: "Quer explicar? (opcional)", tipo: "texto", max: 200, marcador: "Ex.: dor no joelho direito ao agachar", quando: (r) => (r.cuidados || []).some((c) => c !== "nenhum") },
    { id: "condicoes", titulo: "Tem alguma destas condições?", tipo: "varios", opcoes: CONDICOES },
    { id: "quedas", titulo: "No último ano, aconteceu alguma destas coisas?", tipo: "varios", opcoes: QUEDAS, quando: idoso },
    { id: "funcao", titulo: "Você consegue levantar de uma cadeira sem apoiar as mãos?", tipo: "um", opcoes: FUNCOES, quando: idoso },
  ] },
  { id: "recuperacao", titulo: "Sua recuperação", dica: "Sono e estresse mudam o quanto o corpo aguenta.", perguntas: [
    { id: "sono", titulo: "Quanto você dorme, em média?", tipo: "um", opcoes: SONOS },
    { id: "estresse", titulo: "Como está o seu nível de estresse?", tipo: "um", opcoes: ESTRESSES },
  ] },
  { id: "corrida", titulo: "Sua corrida", dica: "Para o seu personal montar o plano de corrida.", quando: correndo, perguntas: [
    { id: "corridaTempo", titulo: "Há quanto tempo você corre?", tipo: "um", opcoes: CORRIDA_TEMPO },
    { id: "corridaKm", titulo: "Quanto você corre por semana hoje?", tipo: "um", opcoes: CORRIDA_KM },
    { id: "corridaProva", titulo: "Qual prova você quer fazer?", tipo: "um", opcoes: CORRIDA_PROVAS },
    { id: "corridaDias", titulo: "Quantos dias por semana pode correr?", tipo: "um", opcoes: CORRIDA_DIAS },
    { id: "corridaMelhor5k", titulo: "Qual o seu melhor tempo nos 5 km?", tipo: "um", opcoes: CORRIDA_5K },
    { id: "corridaLongao", titulo: "Qual dia é melhor para o treino longo?", tipo: "um", opcoes: CORRIDA_LONGAO },
    { id: "corridaLesao", titulo: "Já teve lesão de corrida?", tipo: "varios", opcoes: CORRIDA_LESOES },
    { id: "corridaSeguido", titulo: "Por quanto tempo consegue correr sem parar hoje?", tipo: "um", opcoes: CORRIDA_SEGUIDO },
    { id: "corridaMaior", titulo: "Qual foi o seu maior treino de corrida nos últimos 2 meses?", tipo: "um", opcoes: CORRIDA_MAIOR },
    { id: "corridaRetorno", titulo: "Está voltando de uma lesão ou cirurgia séria?", tipo: "um", opcoes: CORRIDA_RETORNO },
  ] },
  { id: "provas", titulo: "Esporte e provas", dica: "Ajuda o seu personal a indicar os testes certos para você.", perguntas: [
    { id: "esporte", titulo: "Você pratica ou compete em algum esporte?", tipo: "um", opcoes: ESPORTES },
    { id: "concurso", titulo: "Vai prestar concurso com prova física (TAF)?", tipo: "um", opcoes: CONCURSOS },
    { id: "recursos", titulo: "O que você tem à mão para fazer testes em casa?", tipo: "varios", opcoes: RECURSOS, quando: (r, c) => !!c && c.online },
  ] },
  { id: "fechar", titulo: "Para fechar", dica: "Pode pular se não tiver nada a dizer.", perguntas: [
    { id: "evitar", titulo: "Algum exercício que você não gosta ou não pode fazer?", tipo: "texto", max: 200, marcador: "Ex.: não gosto de burpee" },
    { id: "observacoes", titulo: "Algo mais que seu personal deva saber?", tipo: "texto", max: 500, marcador: "Escreva aqui" },
  ] },
];

const todasAsPerguntas = PASSOS.flatMap((p) => p.perguntas.map((q) => (p.quando ? { ...q, quando: (r, c) => p.quando(r, c) && (!q.quando || q.quando(r, c)) } : q)));
export const PERGUNTAS = todasAsPerguntas;
const rotulo = (lista, v) => (lista.find(([x]) => x === v) || [v, String(v)])[1];

// Quantas perguntas já foram respondidas (conta só as que aparecem para a pessoa).
export function progresso(respostas, contexto = null) {
  const visiveis = todasAsPerguntas.filter((p) => p.tipo !== "data" && (!p.quando || p.quando(respostas, contexto)));
  const feitas = visiveis.filter((p) => {
    const v = respostas[p.id];
    return Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== "";
  });
  return { feitas: feitas.length, total: visiveis.length };
}

// Como cada assunto do diagnóstico aparece para o personal (rótulo curto + o texto da resposta).
export const ASSUNTOS = {
  objetivo: "Objetivo", nivel: "Nível", situacao: "Situação", dias: "Dias por semana", minutos: "Tempo por treino", local: "Local", equipamentos: "Equipamentos em casa",
  modalidade: "Modalidade", cuidados: "Cuidados", dorTexto: "Dor ou lesão", condicoes: "Condições de saúde", recuperacao: "Sono e estresse", foco: "Foco", meta: "Meta com data",
  evitar: "Exercícios a evitar", observacoes: "Observações",
};
const NIVEIS_TEXTO = { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado" };
const dataBR = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR");

export function textoDoItem(item) {
  const v = item.valor;
  switch (item.id) {
    case "objetivo": return rotulo(OBJETIVOS, v);
    case "nivel": return NIVEIS_TEXTO[v] || v;
    case "situacao": return rotulo(SITUACOES, v);
    case "dias": return `${v} ${v === 1 ? "dia" : "dias"} por semana`;
    case "minutos": return rotulo(MINUTOS, v);
    case "local": return rotulo(LOCAIS, v);
    case "modalidade": return rotulo(MODALIDADES, v);
    case "foco": return v ? rotulo(FOCOS, v) : "Sem preferência";
    case "equipamentos": return (v || []).map((e) => rotulo(EQUIPAMENTOS, e)).join(", ");
    case "cuidados": return !v || !v.length || v[0] === "nenhum" ? "Nenhum" : v.map(rotuloRegiao).join(", ");
    case "condicoes": return !v || !v.length || v[0] === "nenhum" ? "Nenhuma" : v.map((c) => rotulo(CONDICOES, c)).join(", ");
    case "recuperacao": return [v && v.sono ? `dorme ${rotulo(SONOS, v.sono).toLowerCase()}` : null, v && v.estresse ? `estresse ${rotulo(ESTRESSES, v.estresse).toLowerCase()}` : null].filter(Boolean).join(" · ") || "Não informado";
    case "meta": return [v && v.texto, v && v.data ? `até ${dataBR(v.data)}` : null].filter(Boolean).join(" · ");
    default: return String(v ?? "");
  }
}
