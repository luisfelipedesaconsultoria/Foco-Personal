// Assinatura de movimento: o personal escolhe o jeito do app se mexer (padrão dele + exceção por aluno) e o aluno recebe a que vale para ele.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { efetivas, validarDoPersonal, validarDoAluno } = require('../lib/regras');

const carregar = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/movimento.js')).href);

test('regra: vem firme (o movimento de sempre) e só aceita as três assinaturas', () => {
  assert.equal(efetivas({}, {}).movimento.assinatura, 'firme');
  assert.equal(efetivas({ regras: { movimento: { assinatura: 'suave' } } }, {}).movimento.assinatura, 'suave');
  assert.equal(efetivas({ regras: { movimento: { assinatura: 'turbo' } } }, {}).movimento.assinatura, 'firme', 'valor fora das opções volta ao padrão');
});

test('regra: a exceção do aluno vale mais que o padrão do personal', () => {
  const t = { regras: { movimento: { assinatura: 'suave' } } };
  assert.equal(efetivas(t, { regras: { movimento: { assinatura: 'vibrante' } } }).movimento.assinatura, 'vibrante');
  assert.equal(efetivas(t, { regras: {} }).movimento.assinatura, 'suave', 'sem exceção, segue o personal');
  assert.equal(efetivas(t, { regras: { movimento: { assinatura: 'turbo' } } }).movimento.assinatura, 'suave', 'exceção inválida é ignorada');
  assert.equal(efetivas(t, { regras: { movimento: { assinatura: 'vibrante' } } }).personalizado.movimento, true);
  assert.equal(efetivas(t, {}).personalizado.movimento, false);
});

test('validação: o personal grava só assinatura válida; o aluno pode voltar ao geral', () => {
  const ok = validarDoPersonal({}, { movimento: { assinatura: 'vibrante' } });
  assert.deepEqual(ok.valor.movimento, { assinatura: 'vibrante' });
  assert.match(validarDoPersonal({}, { movimento: { assinatura: 'turbo' } }).erro, /assinatura de movimento/i);
  assert.match(validarDoPersonal({}, { movimento: { assinatura: 5 } }).erro, /assinatura de movimento/i);

  const aluno = validarDoAluno({}, { movimento: { assinatura: 'suave' } });
  assert.deepEqual(aluno.valor.movimento, { assinatura: 'suave' });
  const volta = validarDoAluno(aluno.valor, { movimento: { assinatura: null } });
  assert.equal(volta.valor.movimento, undefined, 'null devolve ao padrão do personal');
  assert.ok(validarDoAluno({}, { movimento: { assinatura: 'turbo' } }).erro);
});

test('o app e o servidor falam das mesmas assinaturas', async () => {
  const { ASSINATURAS, ASSINATURA_PADRAO, assinaturaDe, assinaturaValida } = await carregar();
  assert.deepEqual(ASSINATURAS.map((a) => a.id), ['firme', 'suave', 'vibrante']);
  assert.equal(ASSINATURA_PADRAO, efetivas({}, {}).movimento.assinatura);
  for (const a of ASSINATURAS) {
    assert.equal(efetivas({ regras: { movimento: { assinatura: a.id } } }, {}).movimento.assinatura, a.id, a.id);
    assert.equal(assinaturaValida(a.id), true);
    assert.ok(a.nome && a.texto && Array.isArray(a.vibracao) && a.vibracao.length > 0, `${a.id} tem nome, texto e vibração`);
  }
  assert.equal(assinaturaDe({ movimento: { assinatura: 'suave' } }), 'suave');
  for (const ruim of [undefined, null, {}, { movimento: {} }, { movimento: { assinatura: 'turbo' } }]) assert.equal(assinaturaDe(ruim), 'firme');
});

test('aplicar a assinatura troca o atributo da raiz e a vibração acompanha', async () => {
  const { aplicarAssinatura, vibracaoDeSucesso, ASSINATURAS } = await carregar();
  const raiz = { dataset: {} };
  aplicarAssinatura('suave', raiz);
  assert.equal(raiz.dataset.movimento, 'suave');
  assert.deepEqual(vibracaoDeSucesso(raiz), ASSINATURAS[1].vibracao);
  aplicarAssinatura('vibrante', raiz);
  assert.deepEqual(vibracaoDeSucesso(raiz), ASSINATURAS[2].vibracao);
  aplicarAssinatura(null, raiz);
  assert.equal(raiz.dataset.movimento, 'firme', 'sem assinatura volta ao movimento de sempre');
  assert.deepEqual(vibracaoDeSucesso({ dataset: {} }), ASSINATURAS[0].vibracao);
  assert.doesNotThrow(() => aplicarAssinatura('suave', null));
});

test('as vibrações são curtas: nada passa de 0,3 s de vibração por pulso nem de 0,6 s no total', async () => {
  const { ASSINATURAS } = await carregar();
  for (const a of ASSINATURAS) {
    assert.ok(Math.max(...a.vibracao) <= 300, a.id);
    assert.ok(a.vibracao.reduce((t, n) => t + n, 0) <= 600, a.id);
  }
});

test('o personal grava a assinatura e o aluno a recebe em /api/me (com a exceção dele por cima)', async () => {
  const { criarBanco, estado, chamar } = require('./_ambiente');
  const config = require('../api/config-treinador');
  const me = require('../api/me');
  estado.falharConta = false;
  estado.contas = { 'uid-a1': { uid: 'uid-a1', customClaims: { senhaDefinida: true }, photoURL: null }, 'uid-t1': { uid: 'uid-t1', customClaims: { senhaDefinida: true }, photoURL: null } };
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Luís', marca: 'Foco', plano: 'ativo', foto_url: null, marca_cor: null, vitrine: null }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', tipo: 'consultoria', status: 'ativo', push_token: null }],
    anamneses: [], notificacoes: [], notificacao_curtidas: [],
  });
  const t = estado.banco.tabelas;

  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' };
  assert.equal((await chamar(me, 'GET')).corpo.aluno.regras.movimento.assinatura, 'firme', 'sem escolha do personal, o aluno vê o movimento de sempre');

  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'uid-t1' };
  assert.equal((await chamar(config, 'POST', {}, { regras: { movimento: { assinatura: 'suave' } } })).codigo, 200);
  assert.equal(t.treinadores[0].regras.movimento.assinatura, 'suave');
  assert.equal((await chamar(config, 'POST', {}, { regras: { movimento: { assinatura: 'turbo' } } })).codigo, 400, 'valor inválido é recusado');
  assert.equal((await chamar(me, 'GET')).corpo.treinador.regras.movimento.assinatura, 'suave', 'o personal vê a própria escolha');

  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' };
  assert.equal((await chamar(me, 'GET')).corpo.aluno.regras.movimento.assinatura, 'suave');
  t.alunos[0].regras = { movimento: { assinatura: 'vibrante' } };
  assert.equal((await chamar(me, 'GET')).corpo.aluno.regras.movimento.assinatura, 'vibrante', 'a exceção do aluno vale mais');
});

test('vibrar o sucesso: só depois de um toque da pessoa, e sem quebrar onde não há vibração', async () => {
  const { vibrarSucesso, ASSINATURAS } = await carregar();
  const chamadas = [];
  const nav = (ativo) => ({ vibrate: (p) => { chamadas.push(p); return true; }, userActivation: { hasBeenActive: ativo } });
  vibrarSucesso(nav(false));
  assert.equal(chamadas.length, 0, 'antes de um toque, não tenta vibrar');
  vibrarSucesso(nav(true));
  assert.deepEqual(chamadas[0], ASSINATURAS[0].vibracao);
  assert.doesNotThrow(() => vibrarSucesso(null));
  assert.doesNotThrow(() => vibrarSucesso({}));
  assert.doesNotThrow(() => vibrarSucesso({ vibrate: () => { throw new Error('sem vibração'); } }));
});
