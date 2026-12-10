// O aviso da aula no sininho é opção do personal: sem pedido ninguém é avisado; com pedido vai o texto dele para quem ele escolheu.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const aulasApi = require('../api/aulas');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'uT' };

function preparar() {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal' }, { id: 't2', nome: 'Outro' }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo', push_token: 'tok-a1' },
      { id: 'a2', treinador_id: 't1', nome: 'João', status: 'ativo', push_token: null },
      { id: 'a3', treinador_id: 't1', nome: 'Marina', status: 'ativo', push_token: 'tok-a3' },
      { id: 'a4', treinador_id: 't1', nome: 'Pausado', status: 'inativo', push_token: 'tok-a4' },
      { id: 'x1', treinador_id: 't2', nome: 'De outro personal', status: 'ativo', push_token: 'tok-x1' },
    ],
    aulas: [],
    foco_hr_sessions: [],
    notificacoes: [],
  });
  estado.usuario = treinador;
  return estado.banco.tabelas;
}

test('abrir a sala sem pedir aviso NÃO notifica ninguém (nada de sininho cheio de aula de teste)', async () => {
  const t = preparar();
  const r = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Teste' });
  assert.equal(r.codigo, 200);
  assert.equal(t.notificacoes.length, 0);
  assert.equal(arquivos.pushes.length, 0);
  assert.equal(r.corpo.avisados, 0);
});

test('aviso para todos: todos os ativos do próprio personal recebem no sininho (com ou sem push), com o texto dele', async () => {
  const t = preparar();
  const r = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Funcional', aviso: { ativo: true, texto: 'Traga uma toalha e chegue 5 min antes.' } });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.deepEqual(t.notificacoes.map((n) => n.aluno_id).sort(), ['a1', 'a2', 'a3']);
  assert.ok(t.notificacoes.every((n) => n.corpo === 'Traga uma toalha e chegue 5 min antes.' && /Funcional/.test(n.titulo) && n.destino === '/aluno/cardio'));
  assert.equal(arquivos.pushes.length, 2, 'só quem tem push recebe no celular');
  assert.equal(r.corpo.avisados, 3);
});

test('aviso para alunos escolhidos: só eles recebem; sem texto vai a mensagem padrão', async () => {
  const t = preparar();
  const r = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'HIIT', aviso: { ativo: true, alunoIds: ['a2', 'a3', 'x1'] } });
  assert.equal(r.codigo, 200);
  assert.deepEqual(t.notificacoes.map((n) => n.aluno_id).sort(), ['a2', 'a3'], 'aluno de outro personal fica de fora');
  assert.match(t.notificacoes[0].corpo, /Entre e conecte o bracelete/);
});

test('aviso ligado mas sem nenhum aluno escolhido é recusado e a sala não abre', async () => {
  const t = preparar();
  const r = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'HIIT', aviso: { ativo: true, alunoIds: [] } });
  assert.equal(r.codigo, 400);
  assert.equal(t.aulas.length, 0);
});

test('o aviso de que a aula começou também é opcional', async () => {
  const t = preparar();
  const a = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Spinning' })).corpo.aula;
  await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a.id });
  assert.equal(t.notificacoes.length, 0, 'sem pedido, nada');

  const b = preparar();
  const a2 = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Spinning' })).corpo.aula;
  await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a2.id, aviso: { ativo: true, texto: 'Já começou!', alunoIds: ['a1'] } });
  assert.deepEqual(b.notificacoes.map((n) => n.aluno_id), ['a1']);
  assert.equal(b.notificacoes[0].corpo, 'Já começou!');
  assert.match(b.notificacoes[0].titulo, /começou/);
});
