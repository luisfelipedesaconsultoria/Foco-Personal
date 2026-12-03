// Primeiro acesso x login com senha: o app só manda criar senha a quem ainda não tem uma.
// Regressão do erro em que TODO login caía na tela "Crie sua senha" (o Firebase não informa o
// hash da senha ao consultar um usuário, então o servidor achava que ninguém tinha senha).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const me = require('../api/me');

function preparar() {
  estado.falharConta = false;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Treinador', marca: 'Marca', plano: 'ativo', trial_termina_em: null, marca_cor: null, foto_url: null }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', email: 'ana@x.com', tipo: 'consultoria', status: 'ativo', push_token: null, meta_semanal: 3, foto_url: null }],
    anamneses: [],
  });
  // Conta recém-criada pelo convite: sem senha, sem claims, e com o hash "redigido" (undefined),
  // exatamente como o Admin SDK devolve na consulta individual.
  estado.contas = {
    uidAna: { uid: 'uidAna', customClaims: undefined, passwordHash: undefined, photoURL: null },
    uidT: { uid: 'uidT', customClaims: { outra: 'mantida' }, passwordHash: undefined, photoURL: null },
    uidAdm: { uid: 'uidAdm', customClaims: undefined, passwordHash: undefined, photoURL: 'https://foto' },
  };
}
const ana = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uidAna' };

test('primeiro acesso pelo link: sem marca de senha, precisa criar', async () => {
  preparar();
  estado.usuario = ana;
  const r = await chamar(me, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.temSenha, false);
});

test('entrou com e-mail e senha (?senha=1): não pede senha, e isso fica gravado', async () => {
  preparar();
  estado.usuario = ana;
  const r = await chamar(me, 'GET', { senha: '1' });
  assert.equal(r.corpo.temSenha, true);
  assert.equal(estado.contas.uidAna.customClaims.senhaDefinida, true);
  assert.equal(estado.contas.uidAna.customClaims.papel, 'aluno');
});

test('depois de marcado, todo login e toda recarga seguem sem pedir senha (mesmo com hash indisponível)', async () => {
  preparar();
  estado.usuario = ana;
  await chamar(me, 'GET', { senha: '1' });
  for (let i = 0; i < 3; i++) {
    const r = await chamar(me, 'GET');
    assert.equal(r.corpo.temSenha, true, `consulta ${i + 1}`);
    assert.equal(r.corpo.claimsAtualizadas, false, 'não força renovar o token à toa');
  }
});

test('criar a senha no app também grava a marca', async () => {
  preparar();
  estado.usuario = ana;
  assert.equal((await chamar(me, 'GET')).corpo.temSenha, false);
  const r = await chamar(me, 'GET', { senha: '1' }); // o app chama isto logo depois do updatePassword
  assert.equal(r.corpo.temSenha, true);
  assert.equal((await chamar(me, 'GET')).corpo.temSenha, true);
});

test('as outras claims da conta são preservadas ao gravar a marca (treinador)', async () => {
  preparar();
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'uidT' };
  await chamar(me, 'GET', { senha: '1' });
  assert.deepEqual(estado.contas.uidT.customClaims, { outra: 'mantida', papel: 'treinador', treinadorId: 't1', alunoId: null, senhaDefinida: true });
});

test('admin (sem linha no banco) também usa a marca', async () => {
  preparar();
  estado.usuario = { role: 'admin', uid: 'uidAdm', email: 'adm@x.com' };
  assert.equal((await chamar(me, 'GET')).corpo.temSenha, false);
  assert.equal((await chamar(me, 'GET', { senha: '1' })).corpo.temSenha, true);
  const r = await chamar(me, 'GET');
  assert.equal(r.corpo.temSenha, true);
  assert.equal(r.corpo.admin.fotoUrl, 'https://foto');
});

test('se o Firebase falhar ao consultar a conta, ninguém fica preso na tela de criar senha', async () => {
  preparar();
  estado.usuario = ana;
  estado.falharConta = true;
  const r = await chamar(me, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.temSenha, true);
});

test('quem tem hash de senha disponível também conta como já tendo senha', async () => {
  preparar();
  estado.contas.uidAna.passwordHash = 'abc';
  estado.usuario = ana;
  assert.equal((await chamar(me, 'GET')).corpo.temSenha, true);
});
