// Rotina de treino do aluno: em quais dias da semana ele treina e, no presencial, a que horas.
//   alunos.rotina = [{ dia: 0..6 (0 = domingo), hora: 'HH:MM' | null }]
// A rotina do ALUNO PRESENCIAL vira atendimentos semanais na agenda do personal (agenda.origem = 'rotina'): aparece no
// calendário, nos lembretes e na tela de início, sem o personal marcar um por um. Mudou a rotina, a agenda acompanha.
// O dia é o de Brasília (UTC-3, sem horário de verão).

const { FUSO_MS, hojeBR } = require('./tempo');

const DIA_MS = 24 * 60 * 60 * 1000;
const NOMES_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// Confere o que veio do app. Devolve { rotina } (ordenada por dia, sem repetir dia) ou { erro }.
// `presencial`: o horário é obrigatório; no online o horário é opcional.
function validarRotina(entrada, { presencial = false } = {}) {
  if (entrada === null || entrada === undefined || entrada === '') return { rotina: [] };
  if (!Array.isArray(entrada) || entrada.length > 7) return { erro: 'Rotina inválida.' };
  const vistos = new Set();
  const lista = [];
  for (const item of entrada) {
    const dia = Number(item && item.dia);
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) return { erro: 'Dia da semana inválido na rotina.' };
    if (vistos.has(dia)) return { erro: `${NOMES_DIA[dia]} aparece duas vezes na rotina.` };
    vistos.add(dia);
    const hora = item.hora === null || item.hora === undefined || item.hora === '' ? null : String(item.hora);
    if (hora !== null && !HORA.test(hora)) return { erro: `Horário inválido em ${NOMES_DIA[dia]}.` };
    if (presencial && hora === null) return { erro: `Informe o horário de ${NOMES_DIA[dia]}.` };
    lista.push({ dia, hora });
  }
  lista.sort((a, b) => a.dia - b.dia);
  return { rotina: lista };
}

const diaDaSemana = (diaISO) => new Date(`${diaISO}T12:00:00Z`).getUTCDay();
const somarDias = (diaISO, n) => new Date(Date.parse(`${diaISO}T00:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);

// Próxima vez (instante) em que cai `dia` às `hora`, a partir de `agora`.
function proximaOcorrencia({ dia, hora }, agora = Date.now()) {
  const hoje = hojeBR(agora);
  const falta = (dia - diaDaSemana(hoje) + 7) % 7;
  let alvo = Date.parse(`${somarDias(hoje, falta)}T${hora}:00-03:00`);
  if (alvo <= agora) alvo += 7 * DIA_MS;
  return new Date(alvo).toISOString();
}

// Dia da semana e horário (Brasília) de um instante de agenda.
function diaEHora(iso) {
  const br = new Date(Date.parse(iso) - FUSO_MS);
  return { dia: br.getUTCDay(), hora: br.toISOString().slice(11, 16) };
}

const chaveDe = (lista) => lista.map((r) => `${r.dia}@${r.hora}`).sort().join('|');

// Põe a agenda do personal de acordo com a rotina do aluno. Só mexe nas linhas que a própria rotina criou
// (origem = 'rotina'); atendimentos marcados à mão nunca são tocados. A série antiga termina ontem (o passado fica) e,
// se ainda não começou, é apagada. Rotina igual à que já vale: não muda nada.
async function sincronizarRotina(supabase, { treinadorId, alunoId, nome, tipo, rotina, agora = Date.now() }) {
  const quer = tipo === 'presencial' ? (rotina || []).filter((r) => r.hora) : [];
  const hoje = hojeBR(agora);
  const ontem = somarDias(hoje, -1);

  const { data: antigos, error } = await supabase.from('agenda').select('id, inicio, ate, status').eq('treinador_id', treinadorId).eq('aluno_id', alunoId).eq('origem', 'rotina');
  if (error) throw error;
  const vivos = (antigos || []).filter((a) => a.status !== 'cancelado' && (!a.ate || a.ate >= hoje));
  if (chaveDe(vivos.map((a) => diaEHora(a.inicio))) === chaveDe(quer)) return { mudou: false };

  const futuros = vivos.filter((a) => Date.parse(a.inicio) > agora).map((a) => a.id);
  const emAndamento = vivos.filter((a) => Date.parse(a.inicio) <= agora).map((a) => a.id);
  if (futuros.length) {
    const r = await supabase.from('agenda').delete().eq('treinador_id', treinadorId).in('id', futuros);
    if (r.error) throw r.error;
  }
  if (emAndamento.length) {
    const r = await supabase.from('agenda').update({ ate: ontem }).eq('treinador_id', treinadorId).in('id', emAndamento);
    if (r.error) throw r.error;
  }
  if (quer.length) {
    const titulo = `Treino · ${String(nome || 'Aluno').trim().slice(0, 60)}`;
    const linhas = quer.map((r) => ({ treinador_id: treinadorId, aluno_id: alunoId, titulo, inicio: proximaOcorrencia(r, agora), duracao_min: 60, repete: 'semanal', tipo: 'atendimento', status: 'agendado', origem: 'rotina' }));
    const r = await supabase.from('agenda').insert(linhas);
    if (r.error) throw r.error;
  }
  return { mudou: true, criadas: quer.length };
}

module.exports = { NOMES_DIA, validarRotina, proximaOcorrencia, diaEHora, sincronizarRotina };
