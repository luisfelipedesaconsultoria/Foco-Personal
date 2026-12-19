// Spam no chat: o aluno não consegue disparar avisos sem fim no celular do personal.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const mensagens = require('../api/mensagens');

function preparar(qtd) {
  const agora = new Date().toISOString();
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo' }],
    treinadores: [{ id: 't1', nome: 'Personal', push_token: null }],
    mensagens: Array.from({ length: qtd }, (_, i) => ({ id: `m${i}`, treinador_id: 't1', aluno_id: 'a1', remetente: 'aluno', texto: 'oi', enviado_em: agora, lida_em: null })),
    notificacoes: [],
  });
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' };
  return estado.banco.tabelas;
}

test('aluno que manda mensagem demais em 10 minutos é barrado', async () => {
  const t = preparar(20);
  const r = await chamar(mensagens, 'POST', {}, { texto: 'mais uma' });
  assert.equal(r.codigo, 429);
  assert.equal(t.mensagens.length, 20);
  assert.equal(t.notificacoes.length, 0);
});

test('conversa normal passa', async () => {
  const t = preparar(3);
  const r = await chamar(mensagens, 'POST', {}, { texto: 'bom dia' });
  assert.equal(r.codigo, 200);
  assert.equal(t.mensagens.length, 4);
});

test('o personal não é limitado pelo freio do aluno', async () => {
  const t = preparar(20);
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'uidT1' };
  const r = await chamar(mensagens, 'POST', {}, { alunoId: 'a1', texto: 'resposta' });
  assert.equal(r.codigo, 200);
  assert.equal(t.mensagens.length, 21);
});
