// O dia do app é o de Brasília (UTC-3, sem horário de verão desde 2019). O servidor roda em UTC, então tudo que depende
// de "hoje", "este mês" ou "esta semana" passa por aqui em vez de usar `new Date()` e getMonth()/getDate() (que viram
// o dia seguinte depois das 21h).

const FUSO_MS = 3 * 60 * 60 * 1000;

// AAAA-MM-DD de hoje em Brasília.
const hojeBR = (agora = Date.now()) => new Date(agora - FUSO_MS).toISOString().slice(0, 10);

// Segunda-feira 00:00 (Brasília) da semana de `agora`, como instante.
function inicioDaSemana(agora = Date.now()) {
  const br = new Date(agora - FUSO_MS);
  const dow = (br.getUTCDay() + 6) % 7;
  return Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate() - dow) + FUSO_MS;
}

// Primeiro dia do mês de hoje e do mês seguinte (AAAA-MM-DD), em Brasília.
function limitesDoMes(agora = Date.now()) {
  const [ano, mes] = hojeBR(agora).split('-').map(Number);
  const iso = (a, m) => new Date(Date.UTC(a, m - 1, 1)).toISOString().slice(0, 10);
  return { inicioMes: iso(ano, mes), inicioProx: iso(ano, mes + 1) };
}

module.exports = { FUSO_MS, hojeBR, inicioDaSemana, limitesDoMes };
