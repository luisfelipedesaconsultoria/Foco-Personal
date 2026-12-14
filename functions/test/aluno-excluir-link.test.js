// Personal cadastra, manda o acesso e exclui aluno; o link de acesso sai no endereço do app.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, arquivos, chamar } = require('./_ambiente');
const convidar = require('../api/invite-student');
const alunosApi = require('../api/alunos');
const conta = require('../api/conta');
const { linkNoApp } = require('../lib/link-acesso');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });

function preparar() {
  estado.contas = { 'u-t1': { uid: 'u-t1', email: 'ana@x.com', customClaims: {}, providerData: [] } };
  arquivos.usuariosApagados.length = 0;
  arquivos.prefixosApagados.length = 0;
  arquivos.apagados.length = 0;
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Ana Personal', email: 'ana@x.com', plano: 'ativo', firebase_uid: 'u-t1' },
      { id: 't2', nome: 'Bia Personal', email: 'bia@x.com', plano: 'ativo' },
    ],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Pendente', email: 'pendente@x.com', status: 'convite_enviado', firebase_uid: 'u-a1' },
      { id: 'a2', treinador_id: 't1', nome: 'Ativo', email: 'ativo@x.com', status: 'ativo', firebase_uid: 'u-a2' },
      { id: 'a3', treinador_id: 't2', nome: 'Da Bia', email: 'dabia@x.com', status: 'ativo', firebase_uid: 'u-a3' },
    ],
    avaliacoes: [{ id: 'v1', aluno_id: 'a2', fotos: [{ path: 'avaliacoes/a2/frente.jpg' }] }],
    eventos: [],
  });
  for (const [uid, email] of [['u-a1', 'pendente@x.com'], ['u-a2', 'ativo@x.com'], ['u-a3', 'dabia@x.com']]) estado.contas[uid] = { uid, email, customClaims: {}, providerData: [] };
  return estado.banco.tabelas;
}

test('o link de acesso sai no endereço do app, curto e sem o endereço antigo do Firebase', async () => {
  preparar();
  estado.usuario = treinador('t1');
  const r = await chamar(convidar, 'POST', {}, { nome: 'Novo Aluno', email: 'novo@x.com', telefone: '11988887777', tipo: 'Consultoria online' });
  assert.equal(r.codigo, 200);
  const u = new URL(r.corpo.link);
  assert.equal(u.origin, 'https://sistemafocopersonal.web.app');
  assert.equal(u.pathname, '/confirmando');
  assert.equal(u.searchParams.get('mode'), 'signIn');
  assert.ok(u.searchParams.get('oobCode') && u.searchParams.get('apiKey'), 'leva o código e a chave que o app usa para concluir');
  assert.equal(u.searchParams.get('lang'), 'pt-BR');
  assert.ok(!/firebaseapp\.com|continueUrl/.test(r.corpo.link), 'nada do endereço antigo');
  assert.ok(r.corpo.alunoId);
});

test('linkNoApp: se o Firebase mudar o formato, devolve o link original em vez de quebrar', () => {
  assert.equal(linkNoApp('https://x.example/qualquer?coisa=1'), 'https://x.example/qualquer?coisa=1');
  assert.equal(linkNoApp('não é link'), 'não é link');
});

test('"só cadastrar": cria a ficha como convite enviado, sem gerar link, e reenvio não duplica', async () => {
  const t = preparar();
  estado.usuario = treinador('t1');
  const r = await chamar(convidar, 'POST', {}, { nome: 'Novo Aluno', email: 'novo@x.com', gerarLink: false });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.link, null);
  const ficha = t.alunos.find((a) => a.email === 'novo@x.com');
  assert.equal(ficha.status, 'convite_enviado');
  assert.equal(r.corpo.alunoId, ficha.id);
  const de_novo = await chamar(convidar, 'POST', {}, { nome: 'Novo Aluno', email: 'novo@x.com' });
  assert.equal(de_novo.codigo, 200);
  assert.equal(de_novo.corpo.alunoId, ficha.id, 'a mesma ficha');
  assert.equal(t.alunos.filter((a) => a.email === 'novo@x.com').length, 1);
  assert.ok(de_novo.corpo.link.includes('/confirmando?'));
});

test('excluir aluno: apaga a ficha, os arquivos e o login (o e-mail fica livre) e só o personal dono pode', async () => {
  const t = preparar();
  estado.usuario = treinador('t2');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'excluir' }, { alunoId: 'a2', confirmar: 'EXCLUIR' })).codigo, 404, 'outro personal não exclui');
  assert.equal(t.alunos.length, 3);

  estado.usuario = treinador('t1');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'excluir' }, { alunoId: 'a2' })).codigo, 400, 'sem confirmar não exclui');
  assert.equal(t.alunos.length, 3);

  const r = await chamar(alunosApi, 'POST', { acao: 'excluir' }, { alunoId: 'a2', confirmar: 'EXCLUIR' });
  assert.equal(r.codigo, 200);
  assert.deepEqual(t.alunos.map((a) => a.id), ['a1', 'a3']);
  assert.deepEqual(arquivos.usuariosApagados, ['u-a2'], 'o login do aluno foi apagado');
  assert.equal(estado.contas['u-a2'], undefined);
  assert.ok(estado.contas['u-t1'] && estado.contas['u-a1'], 'os outros logins continuam');
  assert.ok(arquivos.apagados.includes('avaliacoes/a2/frente.jpg'), 'fotos de avaliação apagadas');
  assert.ok(['videos/u-a2/', 'avatars/u-a2/', 'fotos/u-a2/'].every((p) => arquivos.prefixosApagados.includes(p)), 'pastas do aluno apagadas');

  assert.equal((await chamar(alunosApi, 'POST', { acao: 'excluir' }, { alunoId: 'a2', confirmar: 'EXCLUIR' })).codigo, 404, 'já excluído');
});

test('excluir aluno que ainda não entrou (pré-cadastro): libera o e-mail e nunca apaga o login de um personal', async () => {
  const t = preparar();
  estado.usuario = treinador('t1');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'excluir' }, { alunoId: 'a1', confirmar: 'EXCLUIR' })).codigo, 200);
  assert.equal(t.alunos.some((a) => a.email === 'pendente@x.com'), false);
  assert.deepEqual(arquivos.usuariosApagados, ['u-a1']);

  // ficha ligada, por engano, ao login de um personal: a ficha sai, o login do personal não
  t.alunos.push({ id: 'a9', treinador_id: 't1', nome: 'Confuso', email: 'confuso@x.com', status: 'convite_enviado', firebase_uid: 'u-t1' });
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'excluir' }, { alunoId: 'a9', confirmar: 'EXCLUIR' })).codigo, 200);
  assert.ok(estado.contas['u-t1'], 'o login do personal continua');
});

test('aluno excluir a própria conta continua igual (LGPD)', async () => {
  const t = preparar();
  estado.usuario = { role: 'aluno', treinadorId: 't1', alunoId: 'a2', uid: 'u-a2' };
  assert.equal((await chamar(conta, 'POST', { acao: 'excluir' }, {})).codigo, 400);
  const r = await chamar(conta, 'POST', { acao: 'excluir' }, { confirmar: 'EXCLUIR' });
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos.some((a) => a.id === 'a2'), false);
  assert.deepEqual(arquivos.usuariosApagados, ['u-a2']);
});
