// Cadastro pelo personal com senha provisória: o sistema cria o login, o personal repassa, o aluno troca no 1º acesso.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, arquivos, chamar } = require('./_ambiente');
const convidar = require('../api/invite-student');
const me = require('../api/me');
const cadastro = require('../api/cadastro-aluno');
const { gerarSenhaProvisoria, ALFABETO } = require('../lib/senha-provisoria');
const { contaParaConvite } = require('../lib/contas');

const GERAL = 'ANA-FIT-1234';
const treinador = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };

function preparar() {
  arquivos.usuariosApagados.length = 0;
  estado.falharConta = false;
  cadastro.reiniciarLimite && cadastro.reiniciarLimite();
  estado.contas = { 'u-t1': { uid: 'u-t1', email: 'ana@x.com', customClaims: {}, providerData: [] } };
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Ana Personal', marca: 'Ana Fit', email: 'ana@x.com', plano: 'ativo', firebase_uid: 'u-t1', codigo_aluno: GERAL, regras: {} }],
    alunos: [],
    anamneses: [], convites_aluno: [], interessados: [], notificacoes: [], tentativas_codigo: [], eventos: [],
  });
  estado.usuario = treinador;
  return estado.banco.tabelas;
}
const cadastrar = (extra = {}) => chamar(convidar, 'POST', {}, { nome: 'Novo Aluno', email: 'novo@x.com', telefone: '11988887777', acesso: 'senha', ...extra });
const contaDe = (email) => Object.values(estado.contas).find((c) => c.email === email);

test('a senha provisória é fácil de digitar: 8 caracteres, sem letras e números que se confundem', () => {
  for (let i = 0; i < 200; i++) {
    const s = gerarSenhaProvisoria();
    assert.match(s, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    assert.ok(!/[01OIL]/.test(s), s);
  }
  assert.ok(![...ALFABETO].some((c) => '01OIL'.includes(c)));
  assert.notEqual(gerarSenhaProvisoria(), gerarSenhaProvisoria());
});

test('cadastrar com acesso por senha: cria o login já com a senha provisória e devolve ela uma única vez', async () => {
  const t = preparar();
  const r = await cadastrar();
  assert.equal(r.codigo, 200);
  assert.match(r.corpo.senhaProvisoria, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(r.corpo.jaTemSenha, false);
  assert.equal(r.corpo.appUrl, 'https://sistemafocopersonal.web.app');
  assert.equal(r.corpo.link, null);
  const ficha = t.alunos.find((a) => a.email === 'novo@x.com');
  assert.equal(ficha.status, 'convite_enviado');
  const conta = contaDe('novo@x.com');
  assert.equal(conta.senha, r.corpo.senhaProvisoria, 'o login existe com essa senha');
  assert.equal(conta.customClaims.senhaProvisoria, true);
  assert.equal(conta.customClaims.senhaDefinida, false);
  assert.ok(!JSON.stringify(t).includes(r.corpo.senhaProvisoria), 'a senha não é guardada em nenhuma tabela');
});

test('reenviar gera uma senha provisória nova, na mesma conta e na mesma ficha (nada é recriado)', async () => {
  const t = preparar();
  const a = await cadastrar();
  const uid = contaDe('novo@x.com').uid;
  const b = await cadastrar();
  assert.equal(b.codigo, 200);
  assert.notEqual(a.corpo.senhaProvisoria, b.corpo.senhaProvisoria);
  assert.equal(contaDe('novo@x.com').uid, uid, 'a conta de login é a mesma');
  assert.equal(contaDe('novo@x.com').senha, b.corpo.senhaProvisoria);
  assert.equal(t.alunos.filter((x) => x.email === 'novo@x.com').length, 1);
  assert.deepEqual(arquivos.usuariosApagados, [], 'a conta com senha provisória não é tomada por "criada por fora"');
});

test('aluno que já escolheu a própria senha: o personal não consegue trocar nem ver a senha dele', async () => {
  const t = preparar();
  await cadastrar();
  const conta = contaDe('novo@x.com');
  conta.customClaims = { senhaDefinida: true, senhaProvisoria: false, papel: 'aluno' };
  const senhaDele = conta.senha;
  const r = await cadastrar();
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.jaTemSenha, true);
  assert.equal(r.corpo.senhaProvisoria, null);
  assert.equal(conta.senha, senhaDele, 'a senha dele continua a mesma');
  assert.equal(t.alunos.filter((x) => x.email === 'novo@x.com').length, 1);
});

test('só o personal dono cadastra, e e-mail de outra conta continua barrado', async () => {
  preparar();
  estado.usuario = { role: 'aluno', alunoId: 'a9', treinadorId: 't1', uid: 'u-a9' };
  assert.equal((await cadastrar()).codigo, 403);
  estado.usuario = treinador;
  assert.equal((await cadastrar({ email: 'ana@x.com' })).codigo, 409, 'e-mail de um treinador');
});

test('primeiro login com a senha provisória: o servidor manda criar a senha própria e o aluno já aparece como ativo', async () => {
  const t = preparar();
  await cadastrar();
  const ficha = t.alunos.find((a) => a.email === 'novo@x.com');
  const conta = contaDe('novo@x.com');
  estado.usuario = { role: 'aluno', alunoId: ficha.id, treinadorId: 't1', uid: conta.uid };
  // o app avisa ?senha=1 em todo login por senha: com a provisória isso NÃO libera
  const r = await chamar(me, 'GET', { senha: '1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.temSenha, false);
  assert.equal(r.corpo.senhaProvisoria, true);
  assert.equal(conta.customClaims.senhaProvisoria, true, 'a marca continua até a troca');
  assert.equal(conta.customClaims.senhaDefinida, false);
  assert.equal(ficha.status, 'ativo', 'o primeiro acesso ativa a ficha');
  assert.equal(conta.customClaims.papel, 'aluno');
  const de_novo = await chamar(me, 'GET');
  assert.equal(de_novo.corpo.temSenha, false, 'recarregar a página não escapa da troca');
});

test('depois que o aluno troca a senha, a marca de provisória cai e ele segue direto', async () => {
  const t = preparar();
  await cadastrar();
  const ficha = t.alunos.find((a) => a.email === 'novo@x.com');
  const conta = contaDe('novo@x.com');
  estado.usuario = { role: 'aluno', alunoId: ficha.id, treinadorId: 't1', uid: conta.uid };
  await chamar(me, 'GET', { senha: '1' });
  // o aluno troca a senha: o Firebase revoga os tokens antigos, e o instante da revogação passa o da provisória
  conta.tokensValidAfterTime = new Date(Date.now() + 5000).toUTCString();
  const r = await chamar(me, 'GET', { senha: '1' });
  assert.equal(r.corpo.temSenha, true);
  assert.equal(r.corpo.senhaProvisoria, false);
  assert.equal(conta.customClaims.senhaDefinida, true);
  assert.equal(conta.customClaims.senhaProvisoria, false);
  assert.equal((await chamar(me, 'GET')).corpo.temSenha, true);
});

test('quem cadastrou com senha provisória ainda pode concluir sozinho pelo e-mail, e a provisória deixa de valer', async () => {
  const t = preparar();
  await cadastrar();
  const conta = contaDe('novo@x.com');
  const provisoria = conta.senha;
  const achou = await chamar(cadastro, 'POST', { acao: 'pre' }, { email: 'novo@x.com' });
  assert.equal(achou.codigo, 200, 'a senha provisória não impede o "primeiro acesso"');
  const r = await chamar(cadastro, 'POST', {}, { porEmail: true, email: 'novo@x.com', telefone: '(11) 98888-7777', senha: 'minha-senha-1', aceito: true, site: '' });
  assert.equal(r.codigo, 200);
  assert.equal(conta.senha, 'minha-senha-1');
  assert.notEqual(conta.senha, provisoria);
  assert.equal(conta.customClaims.senhaDefinida, true);
  assert.equal(conta.customClaims.senhaProvisoria, false);
  assert.equal(t.alunos.find((a) => a.email === 'novo@x.com').status, 'ativo');
  // e depois disso o pré-cadastro some: a conta agora tem senha própria
  const depois = await chamar(cadastro, 'POST', { acao: 'pre' }, { email: 'novo@x.com' });
  assert.equal(depois.codigo, 404);
});

test('conta criada por fora com senha (sem a marca do sistema) continua sendo recriada, como antes', async () => {
  preparar();
  estado.contas['u-x'] = { uid: 'u-x', email: 'invasor@x.com', emailVerified: false, customClaims: {}, providerData: [{ providerId: 'password' }] };
  const { recriada } = await contaParaConvite(require('./_ambiente').adminFake || require('../lib/firebase-admin'), { email: 'invasor@x.com', nome: 'Fulano' });
  assert.equal(recriada, true);
  estado.contas['u-y'] = { uid: 'u-y', email: 'prov@x.com', emailVerified: false, customClaims: { senhaProvisoria: true }, providerData: [{ providerId: 'password' }] };
  const outra = await contaParaConvite(require('../lib/firebase-admin'), { email: 'prov@x.com', nome: 'Fulano' });
  assert.equal(outra.recriada, false, 'a provisória do sistema é reaproveitada');
});
