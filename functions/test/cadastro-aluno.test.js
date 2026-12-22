// Cadastro do aluno pela tela de login: código geral do personal, convite individual, aprovação e o aluno que espera.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, arquivos, chamar } = require('./_ambiente');
const cadastro = require('../api/cadastro-aluno');
const convites = require('../api/convites-aluno');
const alunosApi = require('../api/alunos');
const me = require('../api/me');
const { acessoDoAluno } = require('../lib/auth-server');
const { gerarCodigo, normalizarCodigo, formatoDoCodigo, validarCadastro, ALFABETO } = require('../lib/cadastro-aluno');
const { validarDoPersonal, efetivas } = require('../lib/regras');

const GERAL = 'K7M4QX2'; // 7 caracteres
const INDIVIDUAL = 'ZX4N7K2P'; // 8 caracteres
const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });

function preparar({ regras } = {}) {
  estado.contas = {};
  arquivos.usuariosApagados.length = 0;
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Ana Personal', marca: 'Ana Fit', email: 'ana@segredo.com', plano: 'ativo', codigo_aluno: GERAL, regras: regras || {}, foto_url: 'https://foto/ana.jpg' },
      { id: 't2', nome: 'Bia Personal', email: 'bia@segredo.com', plano: 'ativo' },
    ],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Convidada', email: 'convidada@x.com', status: 'convite_enviado', firebase_uid: 'u-conv' },
      { id: 'a2', treinador_id: 't2', nome: 'Da Bia', email: 'dabia@x.com', status: 'ativo' },
    ],
    convites_aluno: [], interessados: [], notificacoes: [], tentativas_codigo: [], eventos: [],
  });
  return estado.banco.tabelas;
}
const dados = (extra = {}) => ({ codigo: GERAL, nome: 'João Silva', telefone: '(11) 98888-7777', email: 'joao@x.com', senha: 'senha-forte-1', aceito: true, ...extra });

// Como `chamar`, mas com o endereço de quem chama (o limite de tentativas é por endereço).
async function chamarDe(ip, handler, metodo, query, body) {
  const res = { codigo: 200, corpo: null, status(c) { this.codigo = c; return this; }, json(x) { this.corpo = x; return this; } };
  await handler({ method: metodo, query: query || {}, body: body || {}, headers: {}, ip, path: '/api/teste' }, res);
  return res;
}

test('códigos: alfabeto sem 0/O/1/I, tamanhos certos e digitação tolerante', () => {
  assert.ok(![...'01OI'].some((c) => ALFABETO.includes(c)));
  for (let i = 0; i < 200; i += 1) {
    assert.ok(formatoDoCodigo(gerarCodigo(7)));
    assert.ok(formatoDoCodigo(gerarCodigo(8)));
  }
  assert.equal(normalizarCodigo(' k7m-4qx 2 '), GERAL);
  assert.equal(formatoDoCodigo('K7M4QX'), false, '6 caracteres não é código');
  assert.equal(formatoDoCodigo('K7M4QX0'), false, 'o zero não existe no alfabeto');
});

test('validar o que o aluno digitou', () => {
  assert.ok(validarCadastro(dados()).dados);
  assert.equal(validarCadastro(dados()).dados.telefone, '11988887777');
  assert.ok(validarCadastro(dados({ nome: 'J' })).erro);
  assert.ok(validarCadastro(dados({ telefone: '123' })).erro);
  assert.ok(validarCadastro(dados({ email: 'sem-arroba' })).erro);
  assert.ok(validarCadastro(dados({ senha: 'curta' })).erro);
  assert.ok(validarCadastro(dados({ aceito: false })).erro);
  assert.match(validarCadastro(dados({ codigo: 'xx' })).erro, /Código inválido/);
});

test('a tela confirma de quem é o código sem expor dados do personal', async () => {
  preparar();
  const r = await chamar(cadastro, 'GET', { codigo: 'k7m-4qx2' });
  assert.equal(r.codigo, 200);
  assert.deepEqual(r.corpo.personal, { nome: 'Ana Personal', marca: 'Ana Fit', fotoUrl: 'https://foto/ana.jpg', logoUrl: null });
  assert.equal(r.corpo.individual, false);
  assert.ok(!JSON.stringify(r.corpo).includes('segredo'), 'nada do e-mail do personal');
  assert.ok(!JSON.stringify(r.corpo).includes('t1'), 'nem o id');
  assert.equal((await chamar(cadastro, 'GET', { codigo: 'ZZZZZZZ' })).codigo, 404);
  assert.equal((await chamar(cadastro, 'GET', { codigo: 'abc' })).codigo, 404);
});

test('código geral com a aprovação ligada (padrão): o aluno fica aguardando e não ganha papel de aluno', async () => {
  const t = preparar();
  const r = await chamar(cadastro, 'POST', {}, dados());
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.aguardando, true);
  assert.equal(r.corpo.personal.nome, 'Ana Personal');
  const novo = t.alunos.find((a) => a.email === 'joao@x.com');
  assert.equal(novo.status, 'aguardando');
  assert.equal(novo.treinador_id, 't1');
  assert.equal(novo.telefone, '11988887777');
  assert.equal(novo.tipo, 'consultoria');
  assert.equal(novo.cadastro_origem, 'codigo');
  assert.ok(novo.cadastro_consentimento_em, 'a data do aceite fica gravada');
  const conta = estado.contas[novo.firebase_uid];
  assert.equal(conta.senha, 'senha-forte-1', 'a senha escolhida vale');
  assert.equal(conta.customClaims.papel, 'aguardando', 'sem papel de aluno: não entra na sala de aula');
  assert.equal(conta.customClaims.treinadorId, null);
  assert.equal(conta.customClaims.senhaDefinida, true);
  const aviso = t.notificacoes.find((n) => n.tipo === 'aluno_cadastrou');
  assert.ok(aviso && aviso.treinador_id === 't1' && /esperando sua aprovação/.test(aviso.titulo), 'o personal é avisado');
  assert.equal(t.eventos.length, 1);
});

test('com a aprovação desligada o aluno já entra ativo, como aluno do personal', async () => {
  const t = preparar({ regras: { cadastro: { aprovacao: false } } });
  const r = await chamar(cadastro, 'POST', {}, dados());
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.aguardando, false);
  const novo = t.alunos.find((a) => a.email === 'joao@x.com');
  assert.equal(novo.status, 'ativo');
  const claims = estado.contas[novo.firebase_uid].customClaims;
  assert.deepEqual([claims.papel, claims.treinadorId, claims.alunoId], ['aluno', 't1', novo.id]);
});

test('código pausado pelo personal vale como código inválido, igual aos outros', async () => {
  const t = preparar({ regras: { cadastro: { codigoAtivo: false } } });
  const g = await chamar(cadastro, 'GET', { codigo: GERAL });
  const p = await chamar(cadastro, 'POST', {}, dados());
  assert.equal(g.codigo, 404);
  assert.equal(p.codigo, 404);
  assert.equal(p.corpo.error, (await chamar(cadastro, 'GET', { codigo: 'ZZZZZZZ' })).corpo.error, 'a resposta não diz o motivo');
  assert.equal(t.alunos.length, 2, 'nada criado');
  assert.equal(Object.keys(estado.contas).length, 0);
});

test('e-mail que já tem conta não é vinculado nem tomado: nem a ficha criada pelo personal', async () => {
  const t = preparar();
  for (const email of ['convidada@x.com', 'dabia@x.com', 'ANA@segredo.com']) {
    const r = await chamar(cadastro, 'POST', {}, dados({ email }));
    assert.equal(r.codigo, 409, email);
    assert.match(r.corpo.error, /Já existe uma conta/);
  }
  assert.equal(t.alunos.length, 2);
  assert.equal(t.alunos[0].firebase_uid, 'u-conv', 'a ficha convidada continua do convite');
  assert.equal(Object.keys(estado.contas).length, 0, 'nenhuma senha foi definida em conta existente');
});

// A ficha 'a1' (Convidada) é o pré-cadastro feito pelo personal t1; a conta de login dela nunca teve senha.
function pre({ telefone = '11988887777', conta = {} } = {}) {
  const t = preparar();
  t.alunos[0].telefone = telefone;
  t.alunos[0].tipo = 'presencial';
  estado.contas['u-conv'] = { uid: 'u-conv', email: 'convidada@x.com', displayName: 'Convidada', customClaims: {}, emailVerified: false, providerData: [], ...conta };
  return t;
}
const doPre = (extra = {}) => dados({ nome: 'Convidada Souza', email: 'convidada@x.com', ...extra });

test('pré-cadastro: o aluno conclui com o código do personal, define a senha e a ficha dele fica ativa (sem criar outra)', async () => {
  const t = pre();
  const r = await chamar(cadastro, 'POST', {}, doPre());
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.aguardando, false, 'o próprio personal cadastrou: sem aprovação');
  assert.equal(r.corpo.preCadastro, true);
  assert.equal(t.alunos.length, 2, 'nenhuma ficha nova');
  const ficha = t.alunos[0];
  assert.deepEqual([ficha.id, ficha.status, ficha.nome, ficha.tipo, ficha.cadastro_origem], ['a1', 'ativo', 'Convidada', 'presencial', 'personal'], 'dados do personal mantidos');
  assert.ok(ficha.cadastro_consentimento_em, 'o aceite da política fica gravado');
  const conta = estado.contas['u-conv'];
  assert.equal(conta.senha, 'senha-forte-1', 'a mesma conta de login ganhou a senha');
  assert.deepEqual([conta.customClaims.papel, conta.customClaims.treinadorId, conta.customClaims.alunoId, conta.customClaims.senhaDefinida], ['aluno', 't1', 'a1', true]);
  assert.equal(arquivos.usuariosApagados.length, 0, 'não apaga nem recria o login');
  assert.ok(t.notificacoes.some((n) => n.tipo === 'aluno_cadastrou' && /concluiu o cadastro/.test(n.titulo)), 'o personal é avisado');
});

test('pré-cadastro: o WhatsApp digitado tem de bater com o que o personal anotou (outras pessoas não tomam a ficha)', async () => {
  const t = pre();
  const errado = await chamar(cadastro, 'POST', {}, doPre({ telefone: '(21) 97777-0000' }));
  assert.equal(errado.codigo, 400);
  assert.match(errado.corpo.error, /WhatsApp não confere/);
  assert.equal(t.alunos[0].status, 'convite_enviado');
  assert.equal(estado.contas['u-conv'].senha, undefined, 'nenhuma senha definida');
  // com ou sem DDD/nono dígito/máscara, o número é o mesmo
  assert.equal((await chamar(cadastro, 'POST', {}, doPre({ telefone: '11 9 8888-7777' }))).codigo, 200);
});

test('pré-cadastro sem telefone anotado: conclui só com o código e o e-mail', async () => {
  const t = pre({ telefone: null });
  assert.equal((await chamar(cadastro, 'POST', {}, doPre())).codigo, 200);
  assert.equal(t.alunos[0].telefone, '11988887777', 'o número digitado fica na ficha');
});

test('pré-cadastro: só vale uma vez, só para conta sem senha e só do personal do código', async () => {
  // conta que já criou a senha: é caso de entrar/recuperar, não de concluir
  pre({ conta: { customClaims: { senhaDefinida: true } } });
  assert.equal((await chamar(cadastro, 'POST', {}, doPre())).codigo, 409);
  pre({ conta: { providerData: [{ providerId: 'password' }] } });
  assert.equal((await chamar(cadastro, 'POST', {}, doPre())).codigo, 409);
  // aluno de outro personal, mesmo sem senha
  const t = pre();
  estado.contas['u-bia'] = { uid: 'u-bia', email: 'dabia@x.com', customClaims: {}, providerData: [] };
  t.alunos[1].status = 'convite_enviado';
  t.alunos[1].firebase_uid = 'u-bia';
  const r = await chamar(cadastro, 'POST', {}, dados({ email: 'dabia@x.com' }));
  assert.equal(r.codigo, 409);
  assert.equal(estado.contas['u-bia'].senha, undefined);
  // ficha que não é pré-cadastro (já ativa) nunca é concluída por aqui
  const t2 = pre();
  t2.alunos[0].status = 'ativo';
  assert.equal((await chamar(cadastro, 'POST', {}, doPre())).codigo, 409);
  // e concluir de novo, depois de concluído, também cai aqui
  pre();
  assert.equal((await chamar(cadastro, 'POST', {}, doPre())).codigo, 200);
  assert.equal((await chamar(cadastro, 'POST', {}, doPre({ senha: 'outra-senha-9' }))).codigo, 409);
  assert.equal(estado.contas['u-conv'].senha, 'senha-forte-1', 'a segunda tentativa não troca a senha');
});

test('pré-cadastro com convite individual: o convite é gasto e fica ligado à ficha', async () => {
  const t = pre();
  t.convites_aluno.push({ id: 'c1', treinador_id: 't1', codigo: INDIVIDUAL, email: 'convidada@x.com', expira_em: new Date(Date.now() + 86400000).toISOString(), usado_em: null, revogado_em: null });
  const r = await chamar(cadastro, 'POST', {}, doPre({ codigo: INDIVIDUAL }));
  assert.equal(r.codigo, 200);
  assert.ok(t.convites_aluno[0].usado_em);
  assert.equal(t.convites_aluno[0].aluno_id, 'a1');
  assert.equal(t.alunos.length, 2);
});

test('pré-cadastro: se a senha não pôde ser gravada, a ficha volta a "convite enviado" e o convite fica livre', async () => {
  const t = pre();
  t.convites_aluno.push({ id: 'c1', treinador_id: 't1', codigo: INDIVIDUAL, email: 'convidada@x.com', expira_em: new Date(Date.now() + 86400000).toISOString(), usado_em: null, revogado_em: null });
  Object.defineProperty(estado.contas['u-conv'], 'senha', { set() { const e = new Error('recusada'); e.code = 'auth/internal-error'; throw e; }, get() { return undefined; }, configurable: true });
  const r = await chamar(cadastro, 'POST', {}, doPre({ codigo: INDIVIDUAL }));
  assert.equal(r.codigo, 500);
  assert.equal(t.alunos[0].status, 'convite_enviado', 'não fica ativa sem senha');
  assert.equal(t.convites_aluno[0].usado_em, null);
});

// ---- aluno que entra direto pelo site: digita o e-mail e o sistema acha o pré-cadastro (sem código) ----
const semCodigo = (extra = {}) => ({ porEmail: true, email: 'convidada@x.com', telefone: '(11) 98888-7777', senha: 'senha-forte-1', aceito: true, ...extra });

test('pelo e-mail: acha o pré-cadastro e devolve só o personal, sem dados de ninguém', async () => {
  pre();
  const r = await chamar(cadastro, 'POST', { acao: 'pre' }, { email: ' Convidada@X.com ' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.encontrado, true);
  assert.equal(r.corpo.personal.nome, 'Ana Personal');
  assert.equal(r.corpo.pedeTelefone, true, 'o personal anotou o WhatsApp: o aluno confirma o número');
  assert.deepEqual(Object.keys(r.corpo).sort(), ['encontrado', 'pedeTelefone', 'personal']);
  assert.ok(!JSON.stringify(r.corpo).includes('Convidada') && !JSON.stringify(r.corpo).includes('segredo'), 'nem o nome do aluno nem o e-mail do personal');
  pre({ telefone: null });
  assert.equal((await chamar(cadastro, 'POST', { acao: 'pre' }, { email: 'convidada@x.com' })).corpo.pedeTelefone, false);
});

test('pelo e-mail: sem pré-cadastro, com senha já criada, de conta ativa ou e-mail ruim: mesma resposta, nada é revelado', async () => {
  pre();
  const msg = (await chamar(cadastro, 'POST', { acao: 'pre' }, { email: 'ninguem@x.com' }));
  assert.equal(msg.codigo, 404);
  for (const email of ['dabia@x.com', 'ana@segredo.com']) {
    const r = await chamar(cadastro, 'POST', { acao: 'pre' }, { email });
    assert.equal(r.codigo, 404, email);
    assert.equal(r.corpo.error, msg.corpo.error, 'a resposta não diz o motivo');
  }
  pre({ conta: { customClaims: { senhaDefinida: true } } });
  assert.equal((await chamar(cadastro, 'POST', { acao: 'pre' }, { email: 'convidada@x.com' })).codigo, 404, 'quem já criou a senha só entra');
  assert.equal((await chamar(cadastro, 'POST', { acao: 'pre' }, { email: 'sem-arroba' })).codigo, 400);
});

test('pelo e-mail: conclui sem código e sem digitar o nome; a ficha do personal vira ativa e nada novo é criado', async () => {
  const t = pre();
  const r = await chamar(cadastro, 'POST', {}, semCodigo());
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.preCadastro, true);
  assert.equal(r.corpo.aguardando, false);
  assert.equal(t.alunos.length, 2);
  assert.deepEqual([t.alunos[0].status, t.alunos[0].nome, t.alunos[0].tipo], ['ativo', 'Convidada', 'presencial']);
  const conta = estado.contas['u-conv'];
  assert.equal(conta.senha, 'senha-forte-1');
  assert.deepEqual([conta.customClaims.papel, conta.customClaims.alunoId], ['aluno', 'a1']);
  assert.ok(t.notificacoes.some((n) => /concluiu o cadastro/.test(n.titulo)), 'o personal é avisado');
  // depois de concluído não há mais pré-cadastro
  assert.equal((await chamar(cadastro, 'POST', {}, semCodigo({ senha: 'outra-senha-9' }))).codigo, 404);
  assert.equal(estado.contas['u-conv'].senha, 'senha-forte-1');
});

test('pelo e-mail: nunca cria conta nova (só conclui pré-cadastro que existe) e o WhatsApp tem de bater', async () => {
  const t = pre();
  const novo = await chamar(cadastro, 'POST', {}, semCodigo({ email: 'ninguem@x.com' }));
  assert.equal(novo.codigo, 404);
  assert.equal(t.alunos.length, 2);
  assert.equal(Object.keys(estado.contas).length, 1, 'nenhuma conta criada');
  const errado = await chamar(cadastro, 'POST', {}, semCodigo({ telefone: '(21) 97777-0000' }));
  assert.equal(errado.codigo, 400);
  assert.match(errado.corpo.error, /WhatsApp não confere/);
  assert.equal(estado.contas['u-conv'].senha, undefined);
  assert.equal(t.alunos[0].status, 'convite_enviado');
  // sem aceite ou com senha curta, não conclui
  assert.equal((await chamar(cadastro, 'POST', {}, semCodigo({ aceito: false }))).codigo, 400);
  assert.equal((await chamar(cadastro, 'POST', {}, semCodigo({ senha: 'curta' }))).codigo, 400);
  assert.equal(t.alunos[0].status, 'convite_enviado');
});

test('pelo e-mail: tentar adivinhar e-mails ou o WhatsApp esbarra no limite de erros do endereço', async () => {
  pre();
  for (let i = 0; i < 10; i += 1) assert.equal((await chamarDe('5.5.5.5', cadastro, 'POST', { acao: 'pre' }, { email: `x${i}@x.com` })).codigo, 404);
  assert.equal((await chamarDe('5.5.5.5', cadastro, 'POST', { acao: 'pre' }, { email: 'convidada@x.com' })).codigo, 429, 'até o e-mail certo é barrado');
  assert.equal((await chamarDe('5.5.5.5', cadastro, 'POST', {}, semCodigo())).codigo, 429);
  assert.equal((await chamarDe('6.6.6.6', cadastro, 'POST', { acao: 'pre' }, { email: 'convidada@x.com' })).codigo, 200, 'outro endereço não é afetado');
});

test('convite individual: uso único, já entra ativo, marca o contato da página como aluno', async () => {
  const t = preparar();
  t.interessados.push({ id: 'i1', treinador_id: 't1', nome: 'João', telefone: '11988887777', status: 'novo' });
  t.convites_aluno.push({ id: 'c1', treinador_id: 't1', codigo: INDIVIDUAL, nome: 'João Silva', telefone: '11988887777', email: 'joao@x.com', interessado_id: 'i1', expira_em: new Date(Date.now() + 86400000).toISOString(), usado_em: null, revogado_em: null });
  const ver = await chamar(cadastro, 'GET', { codigo: INDIVIDUAL });
  assert.equal(ver.corpo.individual, true);
  assert.deepEqual(ver.corpo.previa, { nome: 'João Silva', telefone: '11988887777', email: 'joao@x.com' });

  const r = await chamar(cadastro, 'POST', {}, dados({ codigo: INDIVIDUAL }));
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.aguardando, false, 'o personal escolheu a pessoa: sem aprovação');
  const novo = t.alunos.find((a) => a.email === 'joao@x.com');
  assert.equal(novo.status, 'ativo');
  assert.equal(novo.cadastro_origem, 'convite');
  assert.equal(t.convites_aluno[0].aluno_id, novo.id);
  assert.ok(t.convites_aluno[0].usado_em);
  assert.equal(t.interessados[0].status, 'aluno');

  // segunda pessoa com o mesmo convite
  const de_novo = await chamar(cadastro, 'POST', {}, dados({ codigo: INDIVIDUAL, email: 'outra@x.com' }));
  assert.equal(de_novo.codigo, 404);
});

test('convite individual: e-mail diferente do convidado não gasta o convite; revogado e vencido não valem', async () => {
  const t = preparar();
  const futuro = new Date(Date.now() + 86400000).toISOString();
  t.convites_aluno.push({ id: 'c1', treinador_id: 't1', codigo: INDIVIDUAL, email: 'joao@x.com', expira_em: futuro, usado_em: null, revogado_em: null });
  const errado = await chamar(cadastro, 'POST', {}, dados({ codigo: INDIVIDUAL, email: 'outra@x.com' }));
  assert.equal(errado.codigo, 400);
  assert.equal(t.convites_aluno[0].usado_em, null, 'o convite continua livre');

  t.convites_aluno.push({ id: 'c2', treinador_id: 't1', codigo: 'AAAAAAAA', expira_em: futuro, usado_em: null, revogado_em: new Date().toISOString() });
  t.convites_aluno.push({ id: 'c3', treinador_id: 't1', codigo: 'BBBBBBBB', expira_em: new Date(Date.now() - 1000).toISOString(), usado_em: null, revogado_em: null });
  assert.equal((await chamar(cadastro, 'GET', { codigo: 'AAAAAAAA' })).codigo, 404, 'revogado');
  assert.equal((await chamar(cadastro, 'GET', { codigo: 'BBBBBBBB' })).codigo, 404, 'vencido');
});

test('banco falhou no meio: o login criado é desfeito e o convite volta a valer', async () => {
  const t = preparar();
  t.convites_aluno.push({ id: 'c1', treinador_id: 't1', codigo: INDIVIDUAL, expira_em: new Date(Date.now() + 86400000).toISOString(), usado_em: null, revogado_em: null });
  const original = estado.banco.from;
  estado.banco.from = (nome) => {
    const b = original(nome);
    if (nome === 'alunos') {
      b.insert = () => ({ select() { return this; }, single() { return this; }, then(ok, err) { return Promise.resolve({ data: null, error: new Error('banco indisponível') }).then(ok, err); } });
    }
    return b;
  };
  const r = await chamar(cadastro, 'POST', {}, dados({ codigo: INDIVIDUAL }));
  estado.banco.from = original;
  assert.equal(r.codigo, 500);
  assert.equal(Object.keys(estado.contas).length, 0, 'login órfão removido');
  assert.equal(arquivos.usuariosApagados.length, 1);
  assert.equal(t.convites_aluno[0].usado_em, null, 'o convite pode ser usado de novo');
});

test('adivinhar código: depois de 10 erros do mesmo endereço, até o código certo é barrado', async () => {
  preparar();
  for (let i = 0; i < 10; i += 1) assert.equal((await chamarDe('1.2.3.4', cadastro, 'GET', { codigo: 'ZZZZZZ' + (i % 2 ? '2' : '3') })).codigo, 404);
  const bloqueado = await chamarDe('1.2.3.4', cadastro, 'GET', { codigo: GERAL });
  assert.equal(bloqueado.codigo, 429);
  assert.equal((await chamarDe('1.2.3.4', cadastro, 'POST', {}, dados())).codigo, 429);
  assert.equal((await chamarDe('9.9.9.9', cadastro, 'GET', { codigo: GERAL })).codigo, 200, 'outro endereço não é afetado');
});

test('campo-isca preenchido finge sucesso e não cria nada; método errado é recusado', async () => {
  const t = preparar();
  const r = await chamar(cadastro, 'POST', {}, dados({ site: 'http://spam' }));
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos.length, 2);
  assert.equal((await chamar(cadastro, 'DELETE', {})).codigo, 405);
});

test('personal assinatura vencida não recebe aluno novo', async () => {
  const t = preparar();
  t.treinadores[0].plano = 'ativo';
  t.treinadores[0].plano_ate = new Date(Date.now() - 60 * 86400000).toISOString();
  const r = await chamar(cadastro, 'POST', {}, dados());
  assert.equal(r.codigo, 403);
  assert.equal(Object.keys(estado.contas).length, 0);
});

test('aprovar e recusar: só o personal dono, só quem está aguardando', async () => {
  const t = preparar();
  t.alunos.push({ id: 'a3', treinador_id: 't1', nome: 'Espera', email: 'espera@x.com', status: 'aguardando', tipo: 'consultoria' });
  t.alunos.push({ id: 'a4', treinador_id: 't1', nome: 'Espera 2', email: 'espera2@x.com', status: 'aguardando', tipo: 'consultoria' });
  estado.usuario = treinador('t2');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'aprovar' }, { alunoId: 'a3' })).codigo, 404, 'outro personal não aprova');
  estado.usuario = treinador('t1');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'aprovar' }, { alunoId: 'a1' })).codigo, 409, 'ficha convidada não está aguardando');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'aprovar' }, { alunoId: 'a3', tipo: 'xyz' })).codigo, 400);
  const ok = await chamar(alunosApi, 'POST', { acao: 'aprovar' }, { alunoId: 'a3', tipo: 'presencial' });
  assert.equal(ok.codigo, 200);
  assert.deepEqual([t.alunos[2].status, t.alunos[2].tipo], ['ativo', 'presencial']);
  assert.ok(t.notificacoes.some((n) => n.aluno_id === 'a3' && n.titulo === 'Cadastro aprovado'), 'o aluno é avisado');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'aprovar' }, { alunoId: 'a3' })).codigo, 409, 'não aprova duas vezes');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'recusar' }, { alunoId: 'a4' })).codigo, 200);
  assert.equal(t.alunos[3].status, 'inativo');
});

test('aluno aguardando: barrado em tudo, passa só onde a rota pede', () => {
  const ficha = { id: 'a9', treinador_id: 't1', status: 'aguardando' };
  assert.throws(() => acessoDoAluno(ficha, 'u9'), (e) => e.status === 403 && /aguardando a aprovação/.test(e.message));
  assert.deepEqual(acessoDoAluno(ficha, 'u9', { permitirAguardando: true }), { role: 'aluno', aguardando: true, treinadorId: 't1', alunoId: 'a9', uid: 'u9' });
  assert.throws(() => acessoDoAluno({ ...ficha, status: 'inativo' }, 'u9', { permitirAguardando: true }), (e) => e.status === 403, 'inativo continua barrado');
  assert.deepEqual(acessoDoAluno({ ...ficha, status: 'ativo' }, 'u9'), { role: 'aluno', treinadorId: 't1', alunoId: 'a9', uid: 'u9' });
  assert.equal(acessoDoAluno({ ...ficha, status: 'convite_enviado' }, 'u9').aguardando, undefined);
});

test('/api/me do aluno aguardando: só o que a tela de espera precisa, e sem papel de aluno no token', async () => {
  const t = preparar();
  t.treinadores[0].pagina = { whatsapp: '11 91234-5678' };
  t.alunos.push({ id: 'a3', treinador_id: 't1', nome: 'Espera', email: 'espera@x.com', status: 'aguardando', tipo: 'consultoria', peso_kg: 80 });
  estado.contas['u-a3'] = { uid: 'u-a3', customClaims: { papel: 'aluno', treinadorId: 't1', alunoId: 'a3' } };
  estado.usuario = { role: 'aluno', aguardando: true, treinadorId: 't1', alunoId: 'a3', uid: 'u-a3' };
  const r = await chamar(me, 'GET', {});
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.aguardando, true);
  assert.equal(r.corpo.aluno.status, 'aguardando');
  assert.equal(r.corpo.aluno.treinadorNome, 'Ana Personal');
  assert.equal(r.corpo.aluno.treinadorWhatsapp, '11912345678');
  assert.ok(!('pesoKg' in r.corpo.aluno) && !('regras' in r.corpo.aluno) && !('combinados' in r.corpo.aluno), 'nada dos dados do app');
  assert.equal(estado.contas['u-a3'].customClaims.papel, 'aguardando', 'o papel de aluno é retirado do token');
  assert.equal(estado.contas['u-a3'].customClaims.alunoId, null);
  assert.equal(t.alunos[2].status, 'aguardando', 'o /api/me não ativa quem espera');
});

test('personal: código geral, convites individuais e revogação', async () => {
  const t = preparar();
  t.treinadores[1].codigo_aluno = null;
  estado.usuario = treinador('t2');
  const g = await chamar(convites, 'GET', {});
  assert.equal(g.codigo, 200);
  assert.ok(formatoDoCodigo(g.corpo.geral.codigo) && g.corpo.geral.codigo.length === 7);
  assert.equal(g.corpo.geral.ativo, true);
  assert.equal(g.corpo.aprovacao, true);
  assert.match(g.corpo.geral.link, /\/cadastro-aluno\?codigo=/);
  assert.equal(t.treinadores[1].codigo_aluno, g.corpo.geral.codigo, 'ficou guardado');
  assert.equal((await chamar(convites, 'GET', {})).corpo.geral.codigo, g.corpo.geral.codigo, 'o mesmo código nas próximas vezes');

  const novo = await chamar(convites, 'POST', { acao: 'novo-codigo' }, {});
  assert.notEqual(novo.corpo.geral.codigo, g.corpo.geral.codigo);
  estado.usuario = null;
  assert.equal((await chamar(cadastro, 'GET', { codigo: g.corpo.geral.codigo })).codigo, 404, 'o código antigo morreu');
  assert.equal((await chamar(cadastro, 'GET', { codigo: novo.corpo.geral.codigo })).codigo, 200);

  estado.usuario = treinador('t2');
  const c = await chamar(convites, 'POST', { acao: 'criar' }, { nome: 'Maria Souza', telefone: '(11) 97777-6666', dias: 3 });
  assert.equal(c.codigo, 200);
  assert.equal(c.corpo.convite.codigo.length, 8);
  assert.equal(c.corpo.convite.estado, 'aberto');
  assert.equal(c.corpo.convite.telefone, '11977776666');
  assert.ok(c.corpo.convite.link.endsWith(c.corpo.convite.codigo));
  assert.equal((await chamar(convites, 'POST', { acao: 'criar' }, { dias: 99 })).codigo, 400);
  assert.equal((await chamar(convites, 'POST', { acao: 'criar' }, { email: 'xx' })).codigo, 400);
  assert.equal((await chamar(convites, 'POST', { acao: 'criar' }, { interessadoId: 'nao-existe' })).codigo, 404);

  estado.usuario = treinador('t1');
  assert.equal((await chamar(convites, 'POST', { acao: 'revogar' }, { id: c.corpo.convite.id })).codigo, 404, 'outro personal não revoga');
  estado.usuario = treinador('t2');
  assert.equal((await chamar(convites, 'POST', { acao: 'revogar' }, { id: c.corpo.convite.id })).codigo, 200);
  const lista = await chamar(convites, 'GET', {});
  assert.equal(lista.corpo.convites[0].estado, 'revogado');
  estado.usuario = null;
  assert.equal((await chamar(cadastro, 'GET', { codigo: c.corpo.convite.codigo })).codigo, 404);
});

test('aluno e visitante não mexem nos códigos do personal', async () => {
  preparar();
  estado.usuario = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'u' };
  assert.equal((await chamar(convites, 'GET', {})).codigo, 403);
  assert.equal((await chamar(convites, 'POST', { acao: 'criar' }, {})).codigo, 403);
});

test('regras do cadastro: padrão ligado, o personal pode mudar, valor inválido é recusado', () => {
  assert.deepEqual(efetivas({}, null).cadastro, { aprovacao: true, codigoAtivo: true, diagnostico: true });
  const r = validarDoPersonal({}, { cadastro: { aprovacao: false } });
  assert.equal(r.valor.cadastro.aprovacao, false);
  assert.deepEqual(efetivas({ regras: r.valor }, null).cadastro, { aprovacao: false, codigoAtivo: true, diagnostico: true });
  assert.ok(validarDoPersonal({}, { cadastro: { aprovacao: 'talvez' } }).erro);
});

test('sexo no cadastro do aluno: opcional, só masculino ou feminino, e vai para a ficha', async () => {
  assert.equal(validarCadastro(dados()).dados.genero, null);
  assert.equal(validarCadastro(dados({ genero: 'feminino' })).dados.genero, 'feminino');
  assert.equal(validarCadastro(dados({ genero: '' })).dados.genero, null);
  assert.match(validarCadastro(dados({ genero: 'outro' })).erro, /Sexo inválido/);
  const t = preparar();
  const r = await chamar(cadastro, 'POST', {}, dados({ genero: 'feminino' }));
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos.find((a) => a.email === 'joao@x.com').genero, 'feminino');
  const semSexo = await chamar(cadastro, 'POST', {}, dados({ email: 'maria@x.com' }));
  assert.equal(semSexo.codigo, 200);
  assert.equal(t.alunos.find((a) => a.email === 'maria@x.com').genero, undefined, 'sem escolher, nada é gravado');
  const ruim = await chamar(cadastro, 'POST', {}, dados({ email: 'z@x.com', genero: 'DROP' }));
  assert.equal(ruim.codigo, 400);
});

test('pré-cadastro: o sexo do aluno entra só se o personal não tiver anotado o dele', async () => {
  const t = pre();
  const r = await chamar(cadastro, 'POST', {}, doPre({ genero: 'feminino' }));
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos[0].genero, 'feminino', 'ficha sem sexo: entra o do aluno');
  const t2 = pre();
  t2.alunos[0].genero = 'masculino';
  const r2 = await chamar(cadastro, 'POST', {}, doPre({ genero: 'feminino' }));
  assert.equal(r2.codigo, 200);
  assert.equal(t2.alunos[0].genero, 'masculino', 'o que o personal anotou vale mais');
});

test('formato de atendimento: presencial, consultoria de musculação ou de corrida vira tipo e modalidade da ficha', async () => {
  assert.equal(validarCadastro(dados({ formato: 'consultoria_corrida' })).dados.formato, 'consultoria_corrida');
  assert.equal(validarCadastro(dados()).dados.formato, null, 'sem escolha: o servidor aceita (a tela é que exige)');
  assert.ok(validarCadastro(dados({ formato: 'lutas' })).erro, 'formato desconhecido é recusado');
  const casos = [['presencial', 'presencial', undefined], ['consultoria_musculacao', 'consultoria', 'musculacao'], ['consultoria_corrida', 'consultoria', 'corrida']];
  for (const [formato, tipo, modalidade] of casos) {
    const t = preparar();
    const r = await chamar(cadastro, 'POST', {}, dados({ formato, email: `${formato}@x.com` }));
    assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
    const novo = t.alunos.find((a) => a.email === `${formato}@x.com`);
    assert.equal(novo.tipo, tipo);
    assert.equal(novo.modalidade, modalidade);
  }
  const t = preparar();
  const antes = t.alunos.length;
  const r = await chamar(cadastro, 'POST', {}, dados({ formato: 'natacao_livre' }));
  assert.equal(r.codigo, 400);
  assert.equal(t.alunos.length, antes, 'nada é criado com formato inválido');
});
