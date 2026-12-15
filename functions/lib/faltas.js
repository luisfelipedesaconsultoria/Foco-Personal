// Falta e reposição. O aluno avisa que não vai (ou o personal registra que ele faltou) e, conforme a regra que o
// personal escolheu para aquele aluno, a aula vira um crédito de reposição com prazo ou é considerada dada.
// Cada ocorrência de um atendimento (inclusive das séries semanais) tem no máximo uma linha em agenda_faltas.

// (agenda.js usa este arquivo: as datas são pedidas na hora de usar, para não criar dependência circular)
const datas = () => require('./agenda');

const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;
const HORA_MS = 60 * 60 * 1000;

// A ocorrência pedida existe mesmo neste atendimento? (evita marcar falta em horário inventado)
function ocorrenciaExiste(item, ocorrenciaIso) {
  const alvo = Date.parse(ocorrenciaIso);
  const base = Date.parse(item.inicio);
  if (Number.isNaN(alvo) || Number.isNaN(base)) return false;
  if (item.repete !== 'semanal') return alvo === base;
  if (alvo < base || (alvo - base) % SEMANA_MS !== 0) return false;
  const { inicioDoDia, somarDias } = datas();
  if (item.ate && alvo >= Date.parse(inicioDoDia(somarDias(item.ate, 1)))) return false;
  return true;
}

// Com a regra do aluno: avisou a tempo? Gera crédito de reposição? Até quando?
function classificar(regra, ocorrenciaIso, agora = Date.now(), tipoForcado = null) {
  const { somarDias, diaDe } = datas();
  const horasAntes = (Date.parse(ocorrenciaIso) - agora) / HORA_MS;
  const tipo = tipoForcado || (horasAntes >= regra.avisoHoras ? 'avisada' : 'sem_aviso');
  const comReposicao = tipo === 'avisada' || regra.semAviso === 'repoe';
  return { tipo, horasAntes, reposicaoAte: comReposicao ? somarDias(diaDe(ocorrenciaIso), regra.reporDias) : null };
}

// Estado de uma falta, para a tela: aberta (dá para repor), vencida (o prazo passou), reposta ou sem reposição.
function estadoDaFalta(f, hoje = datas().hojeBR()) {
  if (f.reposicao_agenda_id) return 'reposta';
  if (f.dispensada || !f.reposicao_ate) return 'sem_reposicao';
  return String(f.reposicao_ate).slice(0, 10) < hoje ? 'vencida' : 'aberta';
}

// Horários que o aluno sugere ao avisar que não vai: até 2, no futuro (até 60 dias), sem repetir, em ordem. Devolve { sugestoes } ou { erro }.
function limparSugestoes(entrada, agora = Date.now()) {
  if (entrada === undefined || entrada === null) return { sugestoes: [] };
  if (!Array.isArray(entrada)) return { erro: 'Os horários sugeridos são inválidos.' };
  if (entrada.length > 2) return { erro: 'Sugira no máximo 2 horários.' };
  const vistos = new Set();
  for (const s of entrada) {
    const t = Date.parse(s);
    if (Number.isNaN(t)) return { erro: 'Horário sugerido inválido.' };
    if (t <= agora) return { erro: 'Sugira horários que ainda não passaram.' };
    if (t > agora + 60 * 24 * HORA_MS) return { erro: 'Sugira horários dos próximos 60 dias.' };
    vistos.add(new Date(t).toISOString());
  }
  return { sugestoes: [...vistos].sort() };
}

module.exports = { ocorrenciaExiste, classificar, estadoDaFalta, limparSugestoes };
