// Treino revisado: a fila do personal, o um-toque (revisei / abri), o prazo da fila, a regra e o "Visto" do aluno.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const api = require('../api/revisoes');
const sessoesApi = require('../api/treino-sessoes');
const { efetivas } = require('../lib/regras');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id });
const ha = (dias) => new Date(Date.now() - dias * 86400000).toISOString();

function preparar({ regrasT, regrasA } = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', regras: regrasT || {} }, { id: 't2', nome: 'Outro' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', regras: regrasA || {} }, { id: 'a2', treinador_id: 't1', nome: 'Beto', regras: {} }, { id: 'a3', treinador_id: 't2', nome: 'Fora', regras: {} }],
    treino_sessoes: [
      { id: 's1', aluno_id: 'a1', titulo: 'Treino A', encerrada_em: ha(1), iniciada_em: ha(1), status: 'concluida', series_feitas: 12, series_previstas: 12, esforco: 6, duracao_seg: 3000, registrada_por: 'aluno' },
      { id: 's2', aluno_id: 'a2', titulo: 'Treino B', encerrada_em: ha(2), iniciada_em: ha(2), status: 'parcial', series_feitas: 5, series_previstas: 12, esforco: 9, duracao_seg: 1500, registrada_por: 'aluno' },
      { id: 's3', aluno_id: 'a1', titulo: 'Treino A', encerrada_em: ha(30), iniciada_em: ha(30), status: 'concluida', series_feitas: 12, series_previstas: 12, esforco: 5, registrada_por: 'aluno' },
      { id: 's4', aluno_id: 'a1', titulo: 'Treino A', encerrada_em: ha(1), iniciada_em: ha(1), status: 'concluida', series_feitas: 9, series_previstas: 9, esforco: 5, registrada_por: 'treinador' },
      { id: 's5', aluno_id: 'a3', titulo: 'De outro personal', encerrada_em: ha(1), iniciada_em: ha(1), status: 'concluida', series_feitas: 9, series_previstas: 9, registrada_por: 'aluno' },
      { id: 's6', aluno_id: 'a1', titulo: 'Testes físicos', encerrada_em: ha(1), iniciada_em: ha(1), status: 'concluida', series_feitas: 3, series_previstas: 3, registrada_por: 'aluno' },
    ],
    treino_feedbacks: [{ id: 'f1', sessao_id: 's1', aluno_id: 'a1', exercicio_nome: 'Agachamento', dor: true, dor_local: 'joelho' }],
    corridas_registradas: [{ id: 'c1', aluno_id: 'a1', treinador_id: 't1', data: '2026-12-18', distancia_m: 8000, duracao_seg: 2880, esforco: 5, dor: false, criado_em: ha(1) }],
    revisoes_sessao: [],
    treino_registros: [],
    treinos_atribuidos: [],
  });
  return estado.banco.tabelas;
}

test('a fila traz o que o aluno fez sozinho, com dor e esforço alto na frente, e some o que já saiu da janela', async () => {
  preparar();
  estado.usuario = treinador();
  const r = await chamar(api, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.ativa, true);
  const ids = r.corpo.itens.map((i) => i.id);
  assert.deepEqual(ids.slice().sort(), ['c1', 's1', 's2'], 'sem o treino antigo, o do atendimento, o de outro personal e os testes');
  assert.equal(r.corpo.itens[0].id, 's1', 'dor vem primeiro');
  assert.deepEqual(r.corpo.itens[0].sinais, ['dor']);
  assert.deepEqual(r.corpo.itens[1].sinais.sort(), ['esforco', 'parcial']);
  const corrida = r.corpo.itens.find((i) => i.tipo === 'corrida');
  assert.equal(corrida.resumo.km, 8);
  assert.equal(corrida.resumo.ritmoSegKm, 360);
});

test('um toque marca como revisado e a sessão sai da fila; sessão de outro personal é ignorada', async () => {
  const t = preparar();
  estado.usuario = treinador();
  let r = await chamar(api, 'POST', {}, { itens: [{ tipo: 'treino', id: 's1' }, { tipo: 'treino', id: 's5' }] });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.revisadas, 1);
  assert.equal(t.revisoes_sessao.length, 1);
  assert.equal(t.revisoes_sessao[0].como, 'revisado');
  r = await chamar(api, 'GET');
  assert.ok(!r.corpo.itens.some((i) => i.id === 's1'));
  r = await chamar(api, 'POST', {}, { itens: [{ tipo: 'treino', id: 's2' }], como: 'aberto' });
  assert.equal(r.corpo.revisadas, 1);
  assert.equal(t.revisoes_sessao.find((x) => x.sessao_id === 's2').como, 'aberto');
});

test('marcar de novo não duplica, e "todos" revisa a fila inteira (musculação e corrida)', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(api, 'POST', {}, { itens: [{ tipo: 'treino', id: 's1' }] });
  await chamar(api, 'POST', {}, { itens: [{ tipo: 'treino', id: 's1' }] });
  assert.equal(t.revisoes_sessao.filter((x) => x.sessao_id === 's1').length, 1);
  const r = await chamar(api, 'POST', {}, { todos: true });
  assert.equal(r.corpo.revisadas, 2);
  assert.equal((await chamar(api, 'GET')).corpo.total, 0);
  assert.equal((await chamar(api, 'POST', {}, {})).codigo, 400);
});

test('regra: desligada, a fila some; a janela muda quantos dias a sessão espera', async () => {
  preparar({ regrasT: { revisao: { ativa: false } } });
  estado.usuario = treinador();
  const off = await chamar(api, 'GET');
  assert.equal(off.corpo.ativa, false);
  assert.equal(off.corpo.itens.length, 0);
  preparar({ regrasT: { revisao: { janelaDias: 3 } } });
  const curta = await chamar(api, 'GET');
  assert.equal(curta.corpo.itens.length, 3);
  assert.equal(efetivas({}, {}).revisao.janelaDias, 7);
  assert.equal(efetivas({ regras: { revisao: { aluno: false } } }, { regras: { revisao: { aluno: true } } }).revisao.aluno, true, 'a exceção do aluno vale mais que o padrão');
});

test('aluno não acessa a fila do personal', async () => {
  preparar();
  estado.usuario = aluno();
  assert.notEqual((await chamar(api, 'GET')).codigo, 200);
});

test('o aluno vê "visto pelo personal" no histórico, e só se a regra deixar', async () => {
  preparar();
  estado.usuario = treinador();
  await chamar(api, 'POST', {}, { itens: [{ tipo: 'treino', id: 's1' }] });
  estado.usuario = aluno();
  let r = await chamar(sessoesApi, 'GET');
  assert.equal(r.codigo, 200);
  const s1 = r.corpo.sessoes.find((s) => s.id === 's1');
  assert.ok(s1 && s1.revisadaEm, 'o aluno vê o selo');
  assert.ok(!r.corpo.sessoes.find((s) => s.id === 's3').revisadaEm);
  preparar({ regrasT: { revisao: { aluno: false } } });
  estado.usuario = treinador();
  await chamar(api, 'POST', {}, { itens: [{ tipo: 'treino', id: 's1' }] });
  estado.usuario = aluno();
  r = await chamar(sessoesApi, 'GET');
  assert.ok(!r.corpo.sessoes.find((s) => s.id === 's1').revisadaEm, 'desligado, o aluno não vê');
});
