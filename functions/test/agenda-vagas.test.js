// Vagas e lista de espera dos eventos: inscrever, esperar, desistir, promover, remover e mudar o número de vagas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const agenda = require('../api/agenda');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = (id) => ({ role: 'aluno', alunoId: id, treinadorId: 't1', uid: `uid-${id}` });
const A1 = 'a1';
const A2 = 'a2';
const A3 = 'a3';
// Relógio fixo: dia(n) sempre devolve o mesmo instante, senão dois cálculos em milissegundos diferentes não batem.
const AGORA = Date.now();
const dia = (n) => new Date(AGORA + n * 86400000).toISOString();
const QUANDO = dia(10);

function preparar({ vagas = 2, regras = {}, evento = {} } = {}) {
  estado.banco = criarBanco({
    alunos: [A1, A2, A3].map((id) => ({ id, treinador_id: 't1', nome: `Aluno ${id}`, foto_url: null, push_token: null, status: 'ativo', regras: {} })).concat([{ id: 'x1', treinador_id: 't2', nome: 'Outro', foto_url: null, push_token: null, status: 'ativo', regras: {} }]),
    treino_sessoes: [], treino_registros: [], foco_hr_sessions: [], avaliacoes: [], pagamentos: [], periodos: [], revisoes_video: [], presencas: [], aulas: [], recados_video: [], agenda_faltas: [],
    notificacoes: [], treinadores: [{ id: 't1', push_token: null, regras, automacoes: {} }, { id: 't2', push_token: null, regras: {}, automacoes: {} }],
    agenda: [{ id: 'ev1', treinador_id: 't1', aluno_id: null, titulo: 'Corrida', inicio: QUANDO, duracao_min: 90, repete: 'nenhuma', ate: null, status: 'agendado', obs: null, tipo: 'evento', local: 'Parque', para_todos: true, vagas, ...evento }],
    agenda_inscricoes: [],
  });
  return estado.banco.tabelas;
}
const inscrever = (id, corpo = { agendaId: 'ev1', ocorrencia: QUANDO }) => { estado.usuario = aluno(id); return chamar(agenda, 'POST', { acao: 'inscrever' }, corpo); };
const desistir = (id) => { estado.usuario = aluno(id); return chamar(agenda, 'POST', { acao: 'desistir' }, { agendaId: 'ev1', ocorrencia: QUANDO }); };
const situacoes = (t) => Object.fromEntries(t.agenda_inscricoes.map((r) => [r.aluno_id, r.situacao]));

test('vagas: confirma até o limite, o resto entra na espera, e o aluno vê a própria posição', async () => {
  const t = preparar();
  assert.equal((await inscrever(A1)).corpo.situacao, 'confirmada');
  assert.equal((await inscrever(A2)).corpo.situacao, 'confirmada');
  assert.equal((await inscrever(A3)).corpo.situacao, 'espera');
  assert.deepEqual(situacoes(t), { [A1]: 'confirmada', [A2]: 'confirmada', [A3]: 'espera' });

  estado.usuario = aluno(A3);
  const r = await chamar(agenda, 'GET', { de: dia(8).slice(0, 10), ate: dia(12).slice(0, 10) });
  const ev = r.corpo.eventos.find((e) => e.agendaId === 'ev1');
  assert.deepEqual([ev.vagas, ev.confirmados, ev.naEspera], [2, 2, 1]);
  assert.deepEqual(ev.minha, { situacao: 'espera', posicao: 1 });
  assert.equal(JSON.stringify(r.corpo).includes('Aluno a1'), false, 'o aluno não vê o nome de quem está na lista');

  assert.equal((await inscrever(A3)).codigo, 409, 'não entra duas vezes');
});

test('vagas: quem desiste libera a vaga, o primeiro da espera é promovido e avisado', async () => {
  const t = preparar();
  await inscrever(A1);
  await inscrever(A2);
  await inscrever(A3);
  const r = await desistir(A1);
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.promovidos, 1);
  assert.deepEqual(situacoes(t), { [A2]: 'confirmada', [A3]: 'confirmada' });
  assert.ok(t.notificacoes.some((n) => n.aluno_id === A3 && /vaga/i.test(n.titulo)), 'o promovido recebe aviso');
  assert.equal((await desistir(A1)).codigo, 404, 'desistir de novo não faz nada');
});

test('vagas: com a lista de espera desligada, turma cheia vira "turma cheia" e nada é gravado', async () => {
  const t = preparar({ vagas: 1, regras: { agenda: { filaDeEspera: false } } });
  assert.equal((await inscrever(A1)).corpo.situacao, 'confirmada');
  const r = await inscrever(A2);
  assert.equal(r.codigo, 409);
  assert.match(r.corpo.error, /cheia/);
  assert.deepEqual(situacoes(t), { [A1]: 'confirmada' });
});

test('vagas: só vale para evento com vagas, dia que existe, no futuro e do próprio personal', async () => {
  preparar({ vagas: null });
  assert.equal((await inscrever(A1)).codigo, 400, 'sem vagas não há inscrição pelo app');
  preparar();
  assert.equal((await inscrever(A1, { agendaId: 'ev1', ocorrencia: dia(11) })).codigo, 404, 'não dá para inventar um horário');
  assert.equal((await inscrever(A1, { agendaId: 'ev1', ocorrencia: 'ontem' })).codigo, 400);
  preparar({ evento: { inicio: dia(-3) } });
  assert.equal((await inscrever(A1, { agendaId: 'ev1', ocorrencia: dia(-3) })).codigo, 400, 'evento que já passou');
  preparar();
  estado.usuario = aluno('x1');
  const r = await chamar(agenda, 'POST', { acao: 'inscrever' }, { agendaId: 'ev1', ocorrencia: QUANDO });
  assert.equal(r.codigo, 404, 'aluno de outro personal não enxerga o evento');
  estado.usuario = aluno(A1);
  assert.equal((await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'x', inicio: QUANDO })).codigo, 403, 'aluno não marca na agenda');
});

test('vagas: evento semanal tem lista separada por semana', async () => {
  const t = preparar({ vagas: 1, evento: { repete: 'semanal' } });
  const outra = new Date(Date.parse(QUANDO) + 7 * 86400000).toISOString();
  assert.equal((await inscrever(A1)).corpo.situacao, 'confirmada');
  assert.equal((await inscrever(A2, { agendaId: 'ev1', ocorrencia: outra })).corpo.situacao, 'confirmada', 'na outra semana a vaga está livre');
  assert.equal((await inscrever(A3)).corpo.situacao, 'espera');
  assert.equal(t.agenda_inscricoes.length, 3);
});

test('vagas: o personal vê a lista, remove alguém e mudar as vagas promove a espera', async () => {
  const t = preparar();
  await inscrever(A1);
  await inscrever(A2);
  await inscrever(A3);
  estado.usuario = treinador();
  let r = await chamar(agenda, 'GET', { inscritos: '1', agendaId: 'ev1', ocorrencia: QUANDO });
  assert.deepEqual(r.corpo.inscritos.map((i) => [i.alunoId, i.situacao]), [[A1, 'confirmada'], [A2, 'confirmada'], [A3, 'espera']]);
  estado.usuario = aluno(A1);
  assert.equal((await chamar(agenda, 'GET', { inscritos: '1', agendaId: 'ev1', ocorrencia: QUANDO })).codigo, 403, 'aluno não vê a lista');

  estado.usuario = treinador();
  r = await chamar(agenda, 'POST', { acao: 'remover' }, { agendaId: 'ev1', ocorrencia: QUANDO, alunoId: A1 });
  assert.equal(r.codigo, 200);
  assert.deepEqual(situacoes(t), { [A2]: 'confirmada', [A3]: 'confirmada' });

  await inscrever(A1);
  assert.equal(situacoes(t)[A1], 'espera');
  estado.usuario = treinador();
  r = await chamar(agenda, 'POST', { acao: 'atualizar' }, { id: 'ev1', vagas: 3 });
  assert.equal(r.codigo, 200);
  assert.equal(situacoes(t)[A1], 'confirmada', 'aumentar as vagas promove quem esperava');
  r = await chamar(agenda, 'POST', { acao: 'atualizar' }, { id: 'ev1', vagas: 1 });
  assert.deepEqual(situacoes(t), { [A2]: 'confirmada', [A3]: 'espera', [A1]: 'espera' }, 'diminuir manda os últimos para a espera, sem apagar ninguém');
  assert.equal((await chamar(agenda, 'POST', { acao: 'atualizar' }, { id: 'ev1', vagas: 0 })).codigo, 400);
});

test('vagas: só evento para todos os alunos pode ter vagas', async () => {
  const t = preparar();
  estado.usuario = treinador();
  let r = await chamar(agenda, 'POST', { acao: 'criar' }, { tipo: 'atendimento', titulo: 'Atendimento', inicio: QUANDO, alunoId: A1, vagas: 3, avisar: false });
  assert.equal(r.codigo, 400);
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { tipo: 'evento', titulo: 'Workshop', inicio: QUANDO, vagas: 20, avisar: false });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda.find((i) => i.titulo === 'Workshop').vagas, 20);
  r = await chamar(agenda, 'POST', { acao: 'atualizar' }, { id: t.agenda.find((i) => i.titulo === 'Workshop').id, vagas: null });
  assert.equal(r.codigo, 200, 'tirar o limite volta ao evento sem inscrição');
});
