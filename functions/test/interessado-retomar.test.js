// Interessado em ciclo fechado: quem foi chamado e não virou aluno (nem foi descartado) volta para a Atenção depois do prazo do personal.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const api = require('../api/pagina-publica');
const { efetivas } = require('../lib/regras');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'u-t1' });
const atras = (dias) => new Date(Date.now() - dias * 86400000 - 60000).toISOString();
const lead = (id, status, contatadoDias, extra = {}) => ({ id, treinador_id: 't1', nome: `Lead ${id}`, telefone: '11988887777', status, created_at: atras(20), contatado_em: contatadoDias == null ? null : atras(contatadoDias), ...extra });

function preparar(regras) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Ana', ...(regras ? { regras } : {}) }],
    alunos: [], notificacoes: [],
    interessados: [lead('novo', 'novo', null), lead('recente', 'contatado', 2), lead('parado', 'contatado', 6), lead('virou', 'aluno', 9), lead('descartado', 'descartado', 9)],
  });
  return estado.banco.tabelas;
}
const listar = async () => {
  estado.usuario = treinador();
  const r = await chamar(api, 'GET', { acao: 'interessados' });
  assert.equal(r.codigo, 200);
  return r.corpo;
};
const retomar = (c) => c.interessados.filter((i) => i.retomar).map((i) => i.id);

test('regra: lembrar do interessado vem em 5 dias; 0 desliga; valor fora das opções volta ao padrão', () => {
  assert.equal(efetivas({}, {}).atencao.interessado, 5);
  assert.equal(efetivas({ regras: { atencao: { interessado: 0 } } }, {}).atencao.interessado, 0);
  assert.equal(efetivas({ regras: { atencao: { interessado: 4 } } }, {}).atencao.interessado, 5);
});

test('só volta quem foi chamado há mais que o prazo e não teve desfecho', async () => {
  preparar();
  const c = await listar();
  assert.deepEqual(retomar(c), ['parado']);
  assert.equal(c.retomar, 1);
  assert.equal(c.novos, 1);
  assert.equal(c.interessados.find((i) => i.id === 'parado').chamadoDias, 6);
  assert.equal(c.interessados.find((i) => i.id === 'recente').chamadoDias, 2);
  assert.equal(c.interessados.find((i) => i.id === 'novo').chamadoDias, null);
});

test('o prazo é escolha do personal: 14 dias espera mais, 0 não lembra', async () => {
  preparar({ atencao: { interessado: 14 } });
  assert.deepEqual(retomar(await listar()), []);
  preparar({ atencao: { interessado: 3 } });
  assert.deepEqual(retomar(await listar()), ['parado', 'recente'].filter((id) => id === 'parado'), 'com 3 dias, o chamado há 2 ainda espera');
  preparar({ atencao: { interessado: 0 } });
  assert.deepEqual(retomar(await listar()), []);
});

test('chamar de novo zera a espera; descartar e virar aluno tiram da fila', async () => {
  preparar();
  estado.usuario = treinador();
  assert.equal((await chamar(api, 'POST', { acao: 'interessado' }, { id: 'parado', status: 'contatado' })).codigo, 200);
  assert.deepEqual(retomar(await listar()), [], 'recontatado hoje: volta a esperar');
  preparar();
  estado.usuario = treinador();
  await chamar(api, 'POST', { acao: 'interessado' }, { id: 'parado', status: 'descartado' });
  assert.deepEqual(retomar(await listar()), []);
});
