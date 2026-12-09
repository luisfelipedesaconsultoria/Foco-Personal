// Planos de pagamento do personal (valores com centavos), nome/marca/logo editáveis e a cobrança de vários meses.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const configApi = require('../api/config-treinador');
const fotoApi = require('../api/foto');
const alunosApi = require('../api/alunos');
const me = require('../api/me');
const { rodarAutomacoes } = require('../jobs/automacoes');
const { paraCentavos, limparPlanos } = require('../lib/planosPagamento');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'uT' };
const aluno = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'uA' };
const em = (iso) => rodarAutomacoes({ supabase: estado.banco, agora: Date.parse(`${iso}T12:00:00Z`) });

function preparar(extra = {}) {
  arquivos.pushes.length = 0;
  estado.falharConta = false;
  estado.contas = { uT: { uid: 'uT', customClaims: {}, passwordHash: 'x' }, uA: { uid: 'uA', customClaims: {}, passwordHash: 'x' } };
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Luis', marca: 'GO ON', plano: 'ativo', automacoes: {}, foto_url: null, logo_url: null, planos_pagamento: [] }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca', email: 'r@x.com', status: 'ativo', tipo: 'consultoria', meta_semanal: 3 }],
    pagamentos: [],
    anamneses: [],
    ...extra,
  });
  estado.usuario = treinador;
  return estado.banco.tabelas;
}

test('valores quebrados: 149,90 / 149.90 / 1.234,56 / R$ 99 viram centavos certos', () => {
  assert.equal(paraCentavos('149,90'), 14990);
  assert.equal(paraCentavos('149.90'), 14990, 'ponto como decimal não vira R$ 14.990');
  assert.equal(paraCentavos('1.234,56'), 123456);
  assert.equal(paraCentavos('1,234.56'), 123456);
  assert.equal(paraCentavos('1.234'), 123400, 'ponto de milhar');
  assert.equal(paraCentavos('R$ 99'), 9900);
  assert.equal(paraCentavos(149.9), 14990);
  assert.equal(paraCentavos('abc'), undefined);
  assert.equal(paraCentavos(''), undefined);
});

test('limparPlanos: valida nome, valor e periodicidade; cria ids', () => {
  const ok = limparPlanos([{ nome: ' Mensal ', valor: '149,90', meses: 1 }, { nome: 'Trimestral', valor: 399.9, meses: 3, descricao: 'x' }]);
  assert.deepEqual(ok.planos.map((p) => [p.nome, p.valor, p.meses]), [['Mensal', 14990, 1], ['Trimestral', 39990, 3]]);
  assert.notEqual(ok.planos[0].id, ok.planos[1].id);
  assert.ok(limparPlanos([{ nome: 'A', valor: '10', meses: 1 }]).erro, 'nome curto');
  assert.ok(limparPlanos([{ nome: 'Mensal', valor: '0', meses: 1 }]).erro, 'valor zero');
  assert.ok(limparPlanos([{ nome: 'Mensal', valor: '10', meses: 5 }]).erro, 'periodicidade fora da lista');
  assert.ok(limparPlanos('x').erro);
});

test('config-treinador: o personal cria planos com centavos e muda nome e marca', async () => {
  const t = preparar();
  const r = await chamar(configApi, 'POST', {}, { planosPagamento: [{ nome: 'Mensal', valor: '149,90', meses: 1 }, { nome: 'Trimestral', valor: '399,90', meses: 3 }] });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.deepEqual(t.treinadores[0].planos_pagamento.map((p) => p.valor), [14990, 39990]);
  assert.equal((await chamar(configApi, 'POST', {}, { planosPagamento: [{ nome: 'Mensal', valor: 'grátis', meses: 1 }] })).codigo, 400);
  assert.equal(t.treinadores[0].planos_pagamento.length, 2, 'inválido não apaga o que já existe');

  assert.equal((await chamar(configApi, 'POST', {}, { nome: '  Luis   Felipe  ', marca: ' GO ON Digital Fit ' })).codigo, 200);
  assert.deepEqual([t.treinadores[0].nome, t.treinadores[0].marca], ['Luis Felipe', 'GO ON Digital Fit']);
  assert.equal((await chamar(configApi, 'POST', {}, { nome: 'L' })).codigo, 400);
  assert.equal((await chamar(configApi, 'POST', {}, { marca: '' })).codigo, 200);
  assert.equal(t.treinadores[0].marca, null, 'marca vazia remove');
  estado.usuario = aluno;
  assert.equal((await chamar(configApi, 'POST', {}, { nome: 'Invasor' })).codigo, 403);
});

test('foto: só o personal grava a logo, e só dentro da pasta dele', async () => {
  const t = preparar();
  const url = 'https://firebasestorage.googleapis.com/v0/b/foco-personal-app.firebasestorage.app/o/avatars%2FuT%2Flogo-1.png?alt=media&token=abc';
  const r = await chamar(fotoApi, 'POST', {}, { url, destino: 'logo' });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(t.treinadores[0].logo_url, url);
  assert.equal(t.treinadores[0].foto_url, null, 'a foto de perfil não muda');
  assert.equal((await chamar(fotoApi, 'POST', {}, { url: url.replace('uT', 'outro'), destino: 'logo' })).codigo, 400, 'pasta de outra pessoa');
  assert.equal((await chamar(fotoApi, 'POST', {}, { url: null, destino: 'logo' })).codigo, 200);
  assert.equal(t.treinadores[0].logo_url, null);
  estado.usuario = aluno;
  assert.equal((await chamar(fotoApi, 'POST', {}, { url: url.replace('uT', 'uA'), destino: 'logo' })).codigo, 403, 'aluno não tem logo');
});

test('me: o aluno recebe a logo e o nome do personal; o personal recebe seus planos', async () => {
  const t = preparar();
  Object.assign(t.treinadores[0], { logo_url: 'https://l/logo.png', foto_url: 'https://l/foto.jpg', planos_pagamento: [{ id: 'p1', nome: 'Mensal', valor: 14990, meses: 1 }] });
  estado.usuario = aluno;
  const a = (await chamar(me, 'GET')).corpo.aluno;
  assert.deepEqual([a.treinadorNome, a.marca, a.treinadorFotoUrl, a.treinadorLogoUrl], ['Luis', 'GO ON', 'https://l/foto.jpg', 'https://l/logo.png']);
  estado.usuario = treinador;
  const p = (await chamar(me, 'GET')).corpo.treinador;
  assert.equal(p.logoUrl, 'https://l/logo.png');
  assert.equal(p.planosPagamento[0].valor, 14990);
});

test('alunos: escolhe o plano e a periodicidade; valores inválidos são recusados', async () => {
  const t = preparar();
  const at = (corpo) => chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', ...corpo });
  assert.equal((await at({ planoPagamentoId: 'p1', intervaloMeses: 3, mensalidadeValor: 39990 })).codigo, 200);
  assert.deepEqual([t.alunos[0].plano_pagamento_id, t.alunos[0].intervalo_meses, t.alunos[0].mensalidade_valor], ['p1', 3, 39990]);
  assert.equal((await at({ intervaloMeses: 5 })).codigo, 400);
  assert.equal((await at({ planoPagamentoId: 'com espaço' })).codigo, 400);
  assert.equal((await at({ planoPagamentoId: null })).codigo, 200);
  assert.equal(t.alunos[0].plano_pagamento_id, null);
});

test('job: plano trimestral cria uma cobrança a cada 3 meses, com o nome do plano', async () => {
  const t = preparar();
  Object.assign(t.treinadores[0], { planos_pagamento: [{ id: 'p1', nome: 'Trimestral', valor: 39990, meses: 3 }] });
  Object.assign(t.alunos[0], { cobranca_auto: true, mensalidade_valor: 39990, dia_vencimento: 10, plano_pagamento_id: 'p1', intervalo_meses: 3 });
  assert.equal((await em('2026-12-05')).cobrancasCriadas, 1, 'primeira cobrança 5 dias antes');
  assert.deepEqual([t.pagamentos[0].data, t.pagamentos[0].valor, t.pagamentos[0].referencia], ['2026-12-10', 39990, 'Trimestral · Dezembro/2026']);
  assert.equal((await em('2027-01-05')).cobrancasCriadas, 0, 'um mês depois: ainda cobre o período');
  assert.equal((await em('2027-02-20')).cobrancasCriadas, 0);
  assert.equal((await em('2027-03-04')).cobrancasCriadas, 0, '6 dias antes do novo vencimento');
  assert.equal((await em('2027-03-05')).cobrancasCriadas, 1, '5 dias antes do vencimento de março');
  assert.equal(t.pagamentos[1].data, '2027-03-10');
  assert.equal((await em('2027-03-06')).cobrancasCriadas, 0, 'não duplica');
});

test('job: plano mensal segue igual (uma cobrança por mês)', async () => {
  const t = preparar();
  Object.assign(t.alunos[0], { cobranca_auto: true, mensalidade_valor: 14990, dia_vencimento: 10, intervalo_meses: 1 });
  assert.equal((await em('2026-12-05')).cobrancasCriadas, 1);
  assert.equal(t.pagamentos[0].referencia, 'Dezembro/2026');
  assert.equal(t.pagamentos[0].valor, 14990);
  assert.equal((await em('2027-01-05')).cobrancasCriadas, 1);
});
