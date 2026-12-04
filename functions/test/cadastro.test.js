// Cadastro de treinador sem convite: validação, teste de 7 dias, plano escolhido, e-mails já usados e desfazer.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const cadastro = require('../api/cadastro-treinador');

const valido = { nome: 'Rafa Souza', marca: 'Rafa Fit', email: 'Rafa@Exemplo.com', senha: 'senha-segura', plano: 'foco', aceito: true };

function preparar() {
  estado.contas = {};
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Já existe', email: 'treinador@exemplo.com' }],
    alunos: [{ id: 'a1', nome: 'Aluna', email: 'aluna@exemplo.com', treinador_id: 't1' }],
    eventos: [],
  });
  cadastro.reiniciarLimite();
  arquivos.usuariosApagados.length = 0;
  return estado.banco.tabelas;
}

test('lista os planos e os 7 dias de teste, sem login', async () => {
  preparar();
  const r = await chamar(cadastro, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.trialDias, 7);
  assert.deepEqual(r.corpo.planos.map((p) => p.id), ['foco']);
  assert.equal(r.corpo.preco, 2990);
  assert.equal(r.corpo.planos[0].preco, 2990);
});

test('cadastro válido: trial de 7 dias, plano escolhido, senha marcada, evento gravado', async () => {
  const t = preparar();
  const antes = Date.now();
  const r = await chamar(cadastro, 'POST', {}, valido);
  assert.equal(r.codigo, 200);
  const novo = t.treinadores.find((x) => x.email === 'rafa@exemplo.com');
  assert.ok(novo, 'e-mail guardado em minúsculas');
  assert.equal(novo.plano, 'trial');
  assert.equal(novo.plano_escolhido, 'foco');
  assert.equal(novo.mensalidade, 2990);
  assert.equal(novo.origem, 'cadastro');
  assert.equal(novo.marca, 'Rafa Fit');
  const dias = (new Date(novo.trial_termina_em).getTime() - antes) / 86400000;
  assert.ok(dias > 6.99 && dias < 7.01, `trial de ${dias} dias`);
  assert.ok(novo.termos_aceitos_em);
  const conta = estado.contas[novo.firebase_uid];
  assert.equal(conta.senha, 'senha-segura');
  assert.deepEqual(conta.customClaims, { papel: 'treinador', treinadorId: novo.id, alunoId: null, senhaDefinida: true });
  assert.deepEqual(t.eventos.map((e) => e.tipo), ['treinador_cadastrado']);
});

test('recusa dados inválidos: plano, senha curta, e-mail, sem aceite, nome vazio', async () => {
  const t = preparar();
  const tenta = (mudanca) => chamar(cadastro, 'POST', {}, { ...valido, ...mudanca });
  assert.equal((await tenta({ plano: 'gratis-pra-sempre' })).codigo, 400);
  assert.equal((await tenta({ senha: '1234567' })).codigo, 400);
  assert.equal((await tenta({ email: 'sem-arroba' })).codigo, 400);
  assert.equal((await tenta({ aceito: false })).codigo, 400);
  assert.equal((await tenta({ aceito: 'true' })).codigo, 400, 'só o verdadeiro booleano vale');
  assert.equal((await tenta({ nome: '   ' })).codigo, 400);
  assert.equal(t.treinadores.length, 1);
  assert.equal(Object.keys(estado.contas).length, 0, 'nenhum login criado');
});

test('e-mail de treinador, aluno ou conta já existente: 409 e nada novo é criado', async () => {
  const t = preparar();
  assert.equal((await chamar(cadastro, 'POST', {}, { ...valido, email: 'treinador@exemplo.com' })).codigo, 409);
  assert.equal((await chamar(cadastro, 'POST', {}, { ...valido, email: 'aluna@exemplo.com' })).codigo, 409);
  assert.equal((await chamar(cadastro, 'POST', {}, valido)).codigo, 200);
  assert.equal((await chamar(cadastro, 'POST', {}, valido)).codigo, 409, 'segundo cadastro igual');
  assert.equal(t.treinadores.length, 2);
});

test('falha no banco desfaz o login criado', async () => {
  preparar();
  const real = estado.banco.from;
  estado.banco.from = (nome) => {
    const b = real(nome);
    if (nome === 'treinadores') {
      const select = b.select.bind(b);
      b.insert = () => ({ select: () => ({ single: async () => ({ data: null, error: new Error('falhou') }) }) });
      b.select = select;
    }
    return b;
  };
  const r = await chamar(cadastro, 'POST', {}, valido);
  assert.equal(r.codigo, 500);
  assert.equal(arquivos.usuariosApagados.length, 1, 'login removido');
  assert.equal(Object.keys(estado.contas).length, 0);
});

test('campo escondido preenchido (robô): finge sucesso sem criar nada', async () => {
  const t = preparar();
  const r = await chamar(cadastro, 'POST', {}, { ...valido, site: 'http://spam' });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinadores.length, 1);
  assert.equal(Object.keys(estado.contas).length, 0);
});

test('muitas tentativas do mesmo endereço: 429', async () => {
  preparar();
  let ultimo;
  for (let i = 0; i < 9; i++) ultimo = await chamar(cadastro, 'POST', {}, { ...valido, nome: '' });
  assert.equal(ultimo.codigo, 429);
});
