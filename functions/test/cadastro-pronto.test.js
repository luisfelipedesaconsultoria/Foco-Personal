// O aluno nasce pronto: telefone com DDD, e cobrança sempre com valor.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const pagamentos = require('../api/pagamentos');
const convidar = require('../api/invite-student');
const alunosApi = require('../api/alunos');
const { validarTelefone } = require('../lib/telefone');
const { hojeBR } = require('../lib/agenda');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'u-t1' });

test('telefone: DDD + 9 dígitos (celular) ou 8 (fixo); aceita +55 e máscara; recusa truncado e sem DDD', () => {
  assert.deepEqual(validarTelefone('(11) 98888-7777'), { telefone: '11988887777' });
  assert.deepEqual(validarTelefone('+55 11 98888-7777'), { telefone: '11988887777' });
  assert.deepEqual(validarTelefone('1133334444'), { telefone: '1133334444' });
  assert.deepEqual(validarTelefone(''), { telefone: null }, 'vazio vale quando não é obrigatório');
  assert.ok(validarTelefone('', { obrigatorio: true }).erro);
  for (const ruim of ['98888-7777', '988887777', '11 8888-77777', '(00) 98888-7777', '11 78888-7777', '123']) assert.ok(validarTelefone(ruim).erro, `${ruim} deve ser recusado`);
});

test('API: cadastrar ou editar aluno com telefone sem DDD é recusado; com DDD guarda só os dígitos', async () => {
  estado.usuario = treinador();
  estado.banco = criarBanco({ treinadores: [{ id: 't1', nome: 'Ana', plano: 'ativo', firebase_uid: 'u-t1' }], alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Bia', status: 'ativo', telefone: null }], eventos: [] });
  const sem = await chamar(convidar, 'POST', {}, { nome: 'Novo', email: 'novo@x.com', telefone: '98888-7777' });
  assert.equal(sem.codigo, 400);
  assert.match(sem.corpo.error, /DDD/);
  const edit = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', telefone: '(11) 98888-7777' });
  assert.equal(edit.codigo, 200);
  assert.equal(estado.banco.tabelas.alunos[0].telefone, '11988887777');
  const ruim = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', telefone: '9999' });
  assert.equal(ruim.codigo, 400);
});

test('API: cobrança manual exige valor maior que zero', async () => {
  estado.usuario = treinador();
  estado.banco = criarBanco({ treinadores: [{ id: 't1', nome: 'Ana' }], alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Bia', status: 'ativo' }], pagamentos: [], eventos: [] });
  const base = { alunoId: 'a1', referencia: 'Dezembro/2026', data: hojeBR() };
  for (const valor of [undefined, null, '', 0, -5, 'abc']) assert.equal((await chamar(pagamentos, 'POST', {}, { ...base, valor })).codigo, 400, `valor ${String(valor)}`);
  assert.equal(estado.banco.tabelas.pagamentos.length, 0);
  const ok = await chamar(pagamentos, 'POST', {}, { ...base, valor: 15000 });
  assert.equal(ok.codigo, 200);
  assert.equal(estado.banco.tabelas.pagamentos[0].valor, 15000);
});
