// A memória das listas (src/lib/cacheDados.js) só mostra o que é seguro mostrar: do dono certo, dentro da validade,
// e nunca o que uma leitura anterior a uma gravação trouxe.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const carregar = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/cacheDados.js')).href);

test('guarda e devolve o dado do mesmo dono, recurso e parâmetros', async () => {
  const c = await carregar();
  c.invalidar();
  const k = c.chaveDe('uid1|', 'alunos', []);
  assert.equal(c.guardar(k, [{ id: 'a' }], c.geracaoAtual()), true);
  assert.deepEqual(c.ler(k).dados, [{ id: 'a' }]);
});

test('outro usuário, outro aluno em atendimento ou outro parâmetro não enxerga o dado', async () => {
  const c = await carregar();
  c.invalidar();
  c.guardar(c.chaveDe('uid1|', 'agenda', ['2026-12-01', '2026-12-31']), { x: 1 }, c.geracaoAtual());
  assert.equal(c.ler(c.chaveDe('uid2|', 'agenda', ['2026-12-01', '2026-12-31'])), null);
  assert.equal(c.ler(c.chaveDe('uid1|alunoZ', 'agenda', ['2026-12-01', '2026-12-31'])), null);
  assert.equal(c.ler(c.chaveDe('uid1|', 'agenda', ['2026-12-02', '2026-12-31'])), null);
});

test('passou da validade, some', async () => {
  const c = await carregar();
  c.invalidar();
  const k = c.chaveDe('u|', 'resumo', []);
  c.guardar(k, { s: 1 }, c.geracaoAtual(), 1000);
  assert.ok(c.ler(k, 1000 + 14 * 60 * 1000));
  assert.equal(c.ler(k, 1000 + 16 * 60 * 1000), null);
  assert.equal(c.tamanho(), 0);
});

test('uma gravação apaga tudo e descarta a leitura que saiu antes dela', async () => {
  const c = await carregar();
  c.invalidar();
  const k = c.chaveDe('u|', 'financeiro', []);
  c.guardar(k, { v: 1 }, c.geracaoAtual());
  const geracaoDaLeitura = c.geracaoAtual(); // a leitura sai...
  c.invalidar(); // ...a gravação acontece...
  assert.equal(c.ler(k), null); // o que estava guardado some
  assert.equal(c.guardar(k, { v: 'velho' }, geracaoDaLeitura), false); // ...e a leitura antiga não volta a guardar
  assert.equal(c.ler(k), null);
});

test('não guarda vazio nem parâmetro sem nome', async () => {
  const c = await carregar();
  c.invalidar();
  assert.equal(c.chaveDe('u|', '', []), null);
  assert.equal(c.guardar(null, { a: 1 }, c.geracaoAtual()), false);
  assert.equal(c.guardar(c.chaveDe('u|', 'x', []), null, c.geracaoAtual()), false);
  const circular = {};
  circular.eu = circular;
  assert.equal(c.chaveDe('u|', 'x', [circular]), null);
});

test('limite de itens: o mais antigo sai primeiro', async () => {
  const c = await carregar();
  c.invalidar();
  for (let i = 0; i < 62; i++) c.guardar(c.chaveDe('u|', 'r', [i]), { i }, c.geracaoAtual());
  assert.equal(c.tamanho(), 60);
  assert.equal(c.ler(c.chaveDe('u|', 'r', [0])), null);
  assert.ok(c.ler(c.chaveDe('u|', 'r', [61])));
});
