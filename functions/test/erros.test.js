// Captura de erros: scrub de dado pessoal, uma linha por impressão, alerta só quando é novo (com teto por hora) e job que falha avisa.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, arquivos, chamar } = require('./_ambiente');
const { registrarErro, limpar, rotaNormalizada, impressaoDe, ALERTAS_POR_HORA } = require('../lib/erros');
const erroCliente = require('../api/erro-cliente');
const adminErros = require('../api/admin/erros');

function preparar() {
  estado.banco = criarBanco({ erros_sistema: [], admin_aparelhos: [{ token: 'tok-admin', atualizado_em: '2026-01-01' }], treinadores: [], alunos: [] });
  arquivos.pushes.length = 0;
  return estado.banco.tabelas;
}
const doAdmin = () => arquivos.pushes.filter((p) => p.data && p.data.para === 'admin');

test('scrub: e-mail, telefone, token e query string não chegam ao banco', () => {
  const t = limpar('Falha com ana@exemplo.com tel 11987654321 Bearer abc.def.ghi token=XYZ123 e JWT eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghij', 400);
  assert.ok(!/ana@exemplo|11987654321|XYZ123|eyJhbGci/.test(t), t);
  assert.equal(rotaNormalizada('/treinador/alunos/3f9a1c2b7d?aba=treino&email=a@b.com'), '/treinador/alunos/:id');
  assert.equal(rotaNormalizada('/aluno/treino'), '/aluno/treino');
});

test('mesma falha em alunos diferentes é a mesma impressão; rota ou erro diferente não é', () => {
  const a = impressaoDe({ origem: 'cliente', mensagem: 'x is undefined (id 123)', pilha: 'at Foo (/assets/a-1b2c3d4e.js:10:5)', rota: '/treinador/alunos/abc123def' });
  const b = impressaoDe({ origem: 'cliente', mensagem: 'x is undefined (id 456)', pilha: 'at Foo (/assets/a-9f8e7d6c.js:99:1)', rota: '/treinador/alunos/fed987cba' });
  assert.equal(a, b);
  assert.notEqual(a, impressaoDe({ origem: 'cliente', mensagem: 'x is undefined (id 123)', pilha: 'at Foo (/assets/a.js:1:1)', rota: '/aluno/treino' }));
});

test('erro novo grava e avisa a administração; repetido só soma e não reavisa no mesmo dia', async () => {
  const t = preparar();
  const dado = { origem: 'cliente', mensagem: 'Cannot read properties of undefined', pilha: 'TypeError\n at Tela (/assets/x.js:1:1)', rota: '/aluno/treino', papel: 'aluno', versao: 'abc1234' };
  assert.deepEqual(await registrarErro(estado.banco, dado, { agora: 1_000_000 }), { gravado: true, novo: true });
  assert.equal(doAdmin().length, 1);
  assert.equal(doAdmin()[0].notification.title, 'Erro novo no app');
  await registrarErro(estado.banco, dado, { agora: 2_000_000 });
  await registrarErro(estado.banco, dado, { agora: 3_000_000 });
  assert.equal(t.erros_sistema.length, 1);
  assert.equal(t.erros_sistema[0].ocorrencias, 3);
  assert.equal(doAdmin().length, 1, 'sem aviso repetido');
  await registrarErro(estado.banco, dado, { agora: 1_000_000 + 25 * 3600 * 1000 });
  assert.equal(doAdmin().length, 2, 'reaparece depois de 24 h: avisa de novo');
});

test('falha de job avisa como "Falha em tarefa automática" e há teto de alertas por hora', async () => {
  preparar();
  await registrarErro(estado.banco, { origem: 'job', area: 'lembretesDiarios', mensagem: 'banco fora do ar' }, { agora: 5_000_000 });
  assert.equal(doAdmin()[0].notification.title, 'Falha em tarefa automática');
  arquivos.pushes.length = 0;
  for (let i = 0; i < ALERTAS_POR_HORA + 4; i += 1) await registrarErro(estado.banco, { origem: 'cliente', mensagem: `erro diferente ${'a'.repeat(i + 1)}`, rota: '/x' }, { agora: 5_000_100 + i });
  assert.ok(doAdmin().length <= ALERTAS_POR_HORA - 1, `no máximo ${ALERTAS_POR_HORA} alertas por hora (houve ${doAdmin().length + 1} contando o do job)`);
});

test('POST /api/erro-cliente é público, responde 200, ignora lixo e grava limpo; só o admin lista', async () => {
  const t = preparar();
  estado.usuario = null;
  let r = await chamar(erroCliente, 'POST', {}, { mensagem: 'quebrou para ana@exemplo.com', pilha: 'at X', rota: '/aluno?token=segredo', papel: 'aluno', versao: 'abc1234 · 23/12/2026', area: 'aluno' });
  assert.equal(r.codigo, 200);
  r = await chamar(erroCliente, 'POST', {}, { mensagem: '   ' });
  assert.equal(r.codigo, 200);
  r = await chamar(erroCliente, 'POST', {}, 'texto solto');
  assert.equal(r.codigo, 200);
  assert.equal((await chamar(erroCliente, 'GET')).codigo, 405);
  assert.equal(t.erros_sistema.length, 1);
  assert.ok(!JSON.stringify(t.erros_sistema).includes('ana@exemplo.com') && !JSON.stringify(t.erros_sistema).includes('segredo'));
  estado.usuario = { role: 'treinador', uid: 'u-t1', treinadorId: 't1' };
  assert.equal((await chamar(adminErros, 'GET')).codigo, 403);
  estado.usuario = { role: 'admin', uid: 'adm', email: 'adm@exemplo.com' };
  const l = await chamar(adminErros, 'GET');
  assert.equal(l.codigo, 200);
  assert.equal(l.corpo.erros.length, 1);
  assert.equal(l.corpo.erros[0].papel, 'aluno');
});
