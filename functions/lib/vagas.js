// Vagas e lista de espera dos eventos da agenda (corrida, workshop...).
//  - O personal define `agenda.vagas`. Sem vagas, o evento não tem inscrição pelo app e tudo continua como era.
//  - O aluno se inscreve em UMA ocorrência (eventos semanais têm uma por semana). Quem chega com a turma cheia entra na espera,
//    se o personal deixou a regra `agenda.filaDeEspera` ligada; senão recebe "turma cheia".
//  - Quem desiste libera a vaga: o primeiro da espera (ordem de chegada) é promovido e avisado.
// A conta é sempre refeita pela ordem de chegada (`reordenar`), então inscrever, desistir, remover e mudar o número de vagas usam a mesma regra.

const { expandirAgenda, diaDe, somarDias } = require('./agenda');
const { notificarAluno } = require('./notificar');
const { efetivas } = require('./regras');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const iso = (t) => new Date(t).toISOString();
const horaBR = (t) => new Date(Date.parse(t) - 3 * 3600 * 1000).toISOString().slice(11, 16);
const diaBR = (t) => {
  const d = diaDe(t);
  return `${d.slice(8, 10)}/${d.slice(5, 7)}`;
};

// Refaz a situação de todos de uma ocorrência: os primeiros `vagas` por ordem de chegada ficam confirmados, o resto espera.
// Devolve os que foram promovidos da espera para confirmados.
async function reordenar(supabase, { agendaId, ocorrencia, vagas }) {
  const { data, error } = await supabase.from('agenda_inscricoes').select('id, aluno_id, situacao, criada_em').eq('agenda_id', agendaId).eq('ocorrencia', iso(ocorrencia)).order('criada_em', { ascending: true });
  if (error) throw error;
  const linhas = (data || []).slice().sort((a, b) => (a.criada_em < b.criada_em ? -1 : a.criada_em > b.criada_em ? 1 : a.id < b.id ? -1 : 1));
  const promovidos = [];
  for (let i = 0; i < linhas.length; i += 1) {
    const deve = i < vagas ? 'confirmada' : 'espera';
    if (linhas[i].situacao === deve) continue;
    const r = await supabase.from('agenda_inscricoes').update({ situacao: deve }).eq('id', linhas[i].id);
    if (r.error) throw r.error;
    if (deve === 'confirmada') promovidos.push(linhas[i].aluno_id);
  }
  return promovidos;
}

async function avisarPromovidos(supabase, { treinadorId, titulo, quando, local }, alunoIds) {
  for (const alunoId of alunoIds) {
    await notificarAluno(supabase, {
      treinadorId,
      alunoId,
      titulo: 'Abriu uma vaga para você',
      corpo: `${titulo}: ${diaBR(quando)} às ${horaBR(quando)}${local ? ` · ${local}` : ''}. Sua inscrição foi confirmada.`,
      tipo: 'aula',
      caminho: '/aluno/agenda',
    }).catch(() => {});
  }
}

// Evento do personal que aceita inscrição, com a ocorrência escolhida conferida (não dá para inventar um horário).
async function carregarOcorrencia(supabase, { treinadorId, agendaId, ocorrencia }) {
  const t = Date.parse(ocorrencia);
  if (Number.isNaN(t)) throw erro(400, 'Escolha o dia do evento.');
  const { data: it, error } = await supabase.from('agenda').select('id, titulo, inicio, repete, ate, status, tipo, local, para_todos, vagas, treinador_id').eq('id', agendaId).eq('treinador_id', treinadorId).maybeSingle();
  if (error) throw error;
  if (!it || it.status === 'cancelado' || it.tipo !== 'evento') throw erro(404, 'Evento não encontrado.');
  if (!it.vagas) throw erro(400, 'Este evento não tem inscrição pelo app.');
  const dia = diaDe(new Date(t).toISOString());
  const existe = expandirAgenda([it], somarDias(dia, -1), somarDias(dia, 1)).some((o) => Date.parse(o.quando) === t);
  if (!existe) throw erro(404, 'Esse dia não faz parte do evento.');
  return { item: it, quando: iso(t) };
}

async function inscrever(supabase, { aluno, treinador, agendaId, ocorrencia }) {
  if (aluno.status && aluno.status !== 'ativo') throw erro(403, 'Só aluno ativo pode se inscrever.');
  const { item, quando } = await carregarOcorrencia(supabase, { treinadorId: aluno.treinador_id, agendaId, ocorrencia });
  if (Date.parse(quando) <= Date.now()) throw erro(400, 'Esse evento já aconteceu.');
  const jaTem = await supabase.from('agenda_inscricoes').select('id').eq('agenda_id', agendaId).eq('ocorrencia', quando).eq('aluno_id', aluno.id).maybeSingle();
  if (jaTem.error) throw jaTem.error;
  if (jaTem.data) throw erro(409, 'Você já está nesta lista.');
  const ins = await supabase.from('agenda_inscricoes').insert({ treinador_id: aluno.treinador_id, agenda_id: agendaId, aluno_id: aluno.id, ocorrencia: quando, situacao: 'espera' });
  if (ins.error) throw ins.error;
  await reordenar(supabase, { agendaId, ocorrencia: quando, vagas: item.vagas });
  const minha = await supabase.from('agenda_inscricoes').select('id, situacao').eq('agenda_id', agendaId).eq('ocorrencia', quando).eq('aluno_id', aluno.id).maybeSingle();
  if (minha.error) throw minha.error;
  const fila = efetivas(treinador, aluno).agenda.filaDeEspera;
  if (minha.data && minha.data.situacao === 'espera' && !fila) {
    await supabase.from('agenda_inscricoes').delete().eq('id', minha.data.id);
    throw erro(409, 'A turma está cheia.');
  }
  return { situacao: minha.data ? minha.data.situacao : 'espera' };
}

// Saída do aluno (ou remoção pelo personal): libera a vaga e promove quem estava esperando.
async function sair(supabase, { treinadorId, agendaId, ocorrencia, alunoId }) {
  const { item, quando } = await carregarOcorrencia(supabase, { treinadorId, agendaId, ocorrencia });
  const r = await supabase.from('agenda_inscricoes').delete().eq('agenda_id', agendaId).eq('ocorrencia', quando).eq('aluno_id', alunoId).select('id');
  if (r.error) throw r.error;
  if (!(r.data || []).length) throw erro(404, 'Essa inscrição não existe.');
  const promovidos = await reordenar(supabase, { agendaId, ocorrencia: quando, vagas: item.vagas });
  await avisarPromovidos(supabase, { treinadorId, titulo: item.titulo, quando, local: item.local }, promovidos);
  return { promovidos: promovidos.length };
}

// O personal mudou o número de vagas: aumentar promove a espera, diminuir manda os últimos de volta para a espera (ninguém é apagado).
async function ajustarVagas(supabase, { treinadorId, item, vagas }) {
  const { data, error } = await supabase.from('agenda_inscricoes').select('ocorrencia').eq('agenda_id', item.id);
  if (error) throw error;
  const dias = [...new Set((data || []).map((r) => iso(r.ocorrencia)))];
  for (const quando of dias) {
    const promovidos = await reordenar(supabase, { agendaId: item.id, ocorrencia: quando, vagas });
    await avisarPromovidos(supabase, { treinadorId, titulo: item.titulo, quando, local: item.local }, promovidos);
  }
}

// Quem está na lista de uma ocorrência (só o personal vê os nomes).
async function inscritosDaOcorrencia(supabase, { treinadorId, agendaId, ocorrencia }) {
  const { quando } = await carregarOcorrencia(supabase, { treinadorId, agendaId, ocorrencia });
  const { data, error } = await supabase.from('agenda_inscricoes').select('aluno_id, situacao, criada_em').eq('agenda_id', agendaId).eq('ocorrencia', quando).order('criada_em', { ascending: true });
  if (error) throw error;
  const ids = (data || []).map((r) => r.aluno_id);
  const nomes = ids.length ? await supabase.from('alunos').select('id, nome').in('id', ids) : { data: [] };
  if (nomes.error) throw nomes.error;
  const nome = Object.fromEntries((nomes.data || []).map((a) => [a.id, a.nome]));
  return (data || []).map((r) => ({ alunoId: r.aluno_id, nome: nome[r.aluno_id] || 'Aluno', situacao: r.situacao }));
}

// Anexa vagas, confirmados e espera aos eventos que têm limite; o aluno também recebe a própria situação (e a posição na espera).
async function anexarVagas(supabase, eventos, { alunoId = null } = {}) {
  const comVagas = eventos.filter((e) => e.vagas && e.agendaId);
  if (!comVagas.length) return eventos;
  const ids = [...new Set(comVagas.map((e) => e.agendaId))];
  const { data, error } = await supabase.from('agenda_inscricoes').select('agenda_id, ocorrencia, aluno_id, situacao, criada_em').in('agenda_id', ids).order('criada_em', { ascending: true });
  if (error) throw error;
  const porOcorrencia = new Map();
  for (const r of data || []) {
    const k = `${r.agenda_id}@${iso(r.ocorrencia)}`;
    if (!porOcorrencia.has(k)) porOcorrencia.set(k, []);
    porOcorrencia.get(k).push(r);
  }
  for (const e of comVagas) {
    const lista = porOcorrencia.get(`${e.agendaId}@${iso(e.quando)}`) || [];
    const confirmados = lista.filter((r) => r.situacao === 'confirmada').length;
    const espera = lista.filter((r) => r.situacao === 'espera');
    e.confirmados = confirmados;
    e.naEspera = espera.length;
    if (alunoId) {
      const meu = lista.find((r) => r.aluno_id === alunoId);
      e.minha = meu ? { situacao: meu.situacao, posicao: meu.situacao === 'espera' ? espera.findIndex((r) => r.aluno_id === alunoId) + 1 : null } : null;
    }
  }
  return eventos;
}

module.exports = { inscrever, sair, ajustarVagas, inscritosDaOcorrencia, anexarVagas, reordenar };
