// Finalizar a aula ao vivo sem registrar: apaga a aula e as sessões dela; quem ainda tentar gravar não salva nada.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const aulasApi = require('../api/aulas');
const hr = require('../api/hr-sessions');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1', treinadorId = 't1') => ({ role: 'aluno', treinadorId, alunoId: id, uid: `u-${id}` });
const sessao = (extra = {}) => ({ modo: 'turma', avgBpm: 140, maxBpm: 170, minBpm: 100, calorias: 300, duracaoSeg: 1800, fcMax: 188, zonasSeg: [0, 600, 600, 600, 0], ...extra });

function preparar() {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal' }, { id: 't2', nome: 'Outro' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca', push_token: null }, { id: 'a2', treinador_id: 't1', nome: 'Bruno', push_token: null }],
    aulas: [], foco_hr_sessions: [], treino_registros: [], periodos: [], notificacoes: [],
  });
  return estado.banco.tabelas;
}

test('descartar a aula apaga a aula e as sessões; o aluno que ainda gravar não salva nada', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const aberta = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Funcional' })).corpo.aula;
  estado.usuario = aluno('a1');
  assert.equal((await chamar(hr, 'POST', {}, sessao({ aulaId: aberta.id }))).codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1);

  estado.usuario = treinador();
  const r = await chamar(aulasApi, 'POST', { acao: 'descartar' }, { id: aberta.id });
  assert.equal(r.codigo, 200);
  assert.equal(t.aulas.length, 0);
  assert.equal(t.foco_hr_sessions.length, 0, 'as sessões da aula saem junto');

  estado.usuario = aluno('a2');
  const tarde = await chamar(hr, 'POST', {}, sessao({ aulaId: aberta.id }));
  assert.equal(tarde.codigo, 200);
  assert.equal(tarde.corpo.descartada, true);
  assert.equal(t.foco_hr_sessions.length, 0, 'nem como treino individual');

  estado.usuario = treinador();
  const nova = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Outra' });
  assert.equal(nova.corpo.jaAtiva, false, 'a sala fica livre para uma nova aula');
});

test('descartar: só o dono da aula, só com id válido e só nas últimas 24 h', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const aula = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, {})).corpo.aula;
  estado.usuario = treinador('t2');
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'descartar' }, { id: aula.id })).codigo, 404);
  assert.equal(t.aulas.length, 1);
  estado.usuario = aluno('a1');
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'descartar' }, { id: aula.id })).codigo, 403);
  estado.usuario = treinador();
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'descartar' }, { id: 'nao-existe' })).codigo, 404);
  t.aulas[0].encerrada_em = new Date(Date.now() - 30 * 3600 * 1000).toISOString();
  t.aulas[0].iniciada_em = new Date(Date.now() - 31 * 3600 * 1000).toISOString();
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'descartar' }, { id: aula.id })).codigo, 400);
  assert.equal(t.aulas.length, 1);
});

test('aula de outro personal continua valendo como treino individual (não é aula descartada)', async () => {
  const t = preparar();
  estado.usuario = treinador('t2');
  const alheia = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, {})).corpo.aula;
  estado.usuario = aluno('a1');
  const r = await chamar(hr, 'POST', {}, sessao({ aulaId: alheia.id }));
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.descartada, undefined);
  assert.equal(r.corpo.aulaIgnorada, true);
  assert.equal(t.foco_hr_sessions.length, 1);
  assert.equal(t.foco_hr_sessions[0].aula_id, null);
});
