// Limite de cadastros por endereço: vale para todas as instâncias da função (fica na tabela), não só para a que atendeu.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado } = require('./_ambiente');
const { hashEndereco, cadastrosRecentes, passouDoLimite } = require('../lib/limite-endereco');
const { limparTentativas } = require('../jobs/retencao');

const DIA = 24 * 3600 * 1000;
const valido = (n) => ({ nome: 'Rafa Souza', marca: 'Rafa Fit', email: `rafa${n}@exemplo.com`, senha: 'senha-segura', plano: 'foco', aceito: true });

function preparar(extra = {}) {
  estado.contas = {};
  estado.banco = criarBanco({ treinadores: [], alunos: [], eventos: [], tentativas_codigo: [], ...extra });
  return estado.banco.tabelas;
}
// Como `chamar`, mas com o endereço de quem chama.
async function de(ip, handler, body) {
  const res = { codigo: 200, corpo: null, status(c) { this.codigo = c; return this; }, json(x) { this.corpo = x; return this; } };
  await handler({ method: 'POST', query: {}, body, headers: {}, ip, path: '/api/teste' }, res);
  return res;
}

test('o hash do endereço depende da rota e não guarda o endereço', () => {
  const a = hashEndereco('1.2.3.4', 'foco-cadastro-treinador');
  assert.notEqual(a, hashEndereco('1.2.3.4', 'foco-cadastro-aluno'));
  assert.ok(!a.includes('1.2.3.4'));
  assert.equal(a.length, 32);
});

test('passa do máximo na última hora: a tentativa seguinte é barrada e não é contada', async () => {
  const t = preparar();
  const h = hashEndereco('9.9.9.9', 'x');
  for (let i = 0; i < 3; i += 1) assert.equal(await passouDoLimite(estado.banco, h, 3), false);
  assert.equal(await passouDoLimite(estado.banco, h, 3), true);
  assert.equal(await cadastrosRecentes(estado.banco, h), 3);
  assert.equal(t.tentativas_codigo.length, 3);
  assert.equal(await passouDoLimite(estado.banco, hashEndereco('8.8.8.8', 'x'), 3), false, 'outro endereço não é afetado');
});

test('só conta a última hora; erros de código (ok=false) não entram na conta de cadastros', async () => {
  const h = hashEndereco('7.7.7.7', 'x');
  preparar({ tentativas_codigo: [
    { id: 1, ip_hash: h, ok: true, created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString() },
    { id: 2, ip_hash: h, ok: false, created_at: new Date().toISOString() },
    { id: 3, ip_hash: h, ok: true, created_at: new Date().toISOString() },
  ] });
  assert.equal(await cadastrosRecentes(estado.banco, h), 1);
});

test('o limite vale entre instâncias: tentativas gravadas por outra instância contam, sem nada em memória', async () => {
  const h = hashEndereco('6.6.6.6', 'x');
  const linhas = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, ip_hash: h, ok: true, created_at: new Date().toISOString() }));
  preparar({ tentativas_codigo: linhas });
  assert.equal(await passouDoLimite(estado.banco, h, 8), true);
});

test('cadastro de personal: a 9ª tentativa do mesmo endereço recebe 429; outro endereço segue', async () => {
  const cadastro = require('../api/cadastro-treinador');
  const t = preparar();
  let ultimo;
  for (let i = 0; i < 8; i += 1) ultimo = await de('5.5.5.5', cadastro, { ...valido(i), senha: 'curta' }); // 400 de validação, mas conta como tentativa
  assert.equal(ultimo.codigo, 400);
  assert.equal((await de('5.5.5.5', cadastro, valido(99))).codigo, 429);
  assert.equal(t.treinadores.length, 0, 'nada foi criado');
  assert.notEqual((await de('4.4.4.4', cadastro, valido(1))).codigo, 429);
});

test('limpeza diária: apaga as tentativas com mais de 2 dias e guarda as recentes', async () => {
  const AGORA = Date.parse('2026-12-10T12:00:00Z');
  const t = preparar({ tentativas_codigo: [
    { id: 1, ip_hash: 'a', ok: true, created_at: new Date(AGORA - 3 * DIA).toISOString() },
    { id: 2, ip_hash: 'a', ok: false, created_at: new Date(AGORA - 2.5 * DIA).toISOString() },
    { id: 3, ip_hash: 'a', ok: true, created_at: new Date(AGORA - 1 * DIA).toISOString() },
  ] });
  assert.deepEqual(await limparTentativas({ supabase: estado.banco, agora: AGORA }), { tentativas: 2 });
  assert.deepEqual(t.tentativas_codigo.map((x) => x.id), [3]);
});
