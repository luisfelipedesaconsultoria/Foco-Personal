// Teste da API de mensagens (chat treinador<->aluno) com banco e Firebase de mentira.
//   cd functions && node --test test/
// Cobre: quem fala com quem, isolamento entre treinadores, marcar como lida (só do outro lado),
// os dois sentidos de notificação (chat_aluno só na caixa do treinador; chat_treinador no feed do aluno).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, arquivos, estado, chamar: chamarHandler } = require('./_ambiente');
const mensagens = require('../api/mensagens');

const chamar = (metodo, query, body) => chamarHandler(mensagens, metodo, query, body);
let banco;

function preparar() {
  estado.banco = banco = criarBanco({
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', push_token: 'tok-ana' },
      { id: 'a2', treinador_id: 't1', nome: 'Beto', status: 'ativo', push_token: null },
      { id: 'x1', treinador_id: 't2', nome: 'Outro', status: 'ativo', push_token: null },
    ],
    treinadores: [
      { id: 't1', nome: 'Luis Felipe', push_token: 'tok-t1' },
      { id: 't2', nome: 'Outra' },
    ],
    mensagens: [],
    notificacoes: [],
  });
  arquivos.pushes.length = 0;
}
const treinador = (id = 't1', uid = 'uidT1') => ({ role: 'treinador', treinadorId: id, uid });
const aluno = (id, t = 't1') => ({ role: 'aluno', alunoId: id, treinadorId: t, uid: `uid-${id}` });

test('treinador sem alunoId toma 400', async () => {
  preparar();
  estado.usuario = treinador();
  assert.equal((await chamar('GET')).codigo, 400);
});

test('treinador não acessa conversa de aluno de outro treinador', async () => {
  preparar();
  estado.usuario = treinador('t1', 'uidT1');
  assert.equal((await chamar('GET', { alunoId: 'x1' })).codigo, 404);
  assert.equal((await chamar('POST', { alunoId: 'x1' }, { texto: 'oi' })).codigo, 404);
});

test('aluno envia mensagem: fica registrada, avisa o treinador (caixa) e não aparece no feed do próprio aluno', async () => {
  preparar();
  estado.usuario = aluno('a1');
  const r = await chamar('POST', {}, { texto: '  Posso treinar amanhã de manhã?  ' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.mensagem.remetente, 'aluno');
  assert.equal(r.corpo.mensagem.texto, 'Posso treinar amanhã de manhã?');
  assert.equal(banco.tabelas.mensagens.length, 1);
  assert.equal(banco.tabelas.mensagens[0].aluno_id, 'a1');
  assert.equal(banco.tabelas.mensagens[0].treinador_id, 't1');

  const notif = banco.tabelas.notificacoes[0];
  assert.equal(notif.tipo, 'chat_aluno');
  assert.equal(notif.aluno_id, 'a1');
  assert.equal(arquivos.pushes.length, 1, 'push pro treinador (tem token)');
  assert.match(arquivos.pushes[0].notification.title, /^Ana mandou uma mensagem$/);
});

test('treinador envia mensagem: fica registrada e avisa o aluno (feed + push)', async () => {
  preparar();
  estado.usuario = treinador('t1', 'uidT1');
  const r = await chamar('POST', { alunoId: 'a1' }, { texto: 'Combinado, te espero às 7h.' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.mensagem.remetente, 'treinador');
  assert.equal(banco.tabelas.mensagens.length, 1);

  const notif = banco.tabelas.notificacoes[0];
  assert.equal(notif.tipo, 'chat_treinador');
  assert.equal(notif.aluno_id, 'a1');
  assert.equal(arquivos.pushes.length, 1, 'push pro aluno (Ana tem token)');
});

test('aluno sem token de push: mensagem do treinador fica só no feed, sem push', async () => {
  preparar();
  estado.usuario = treinador('t1', 'uidT1');
  await chamar('POST', { alunoId: 'a2' }, { texto: 'Oi Beto' });
  assert.equal(banco.tabelas.notificacoes.length, 1, 'registrou no feed');
  assert.equal(arquivos.pushes.length, 0, 'Beto não tem push_token');
});

test('texto vazio ou só espaços é recusado', async () => {
  preparar();
  estado.usuario = aluno('a1');
  assert.equal((await chamar('POST', {}, { texto: '   ' })).codigo, 400);
  assert.equal((await chamar('POST', {}, {})).codigo, 400);
  assert.equal(banco.tabelas.mensagens.length, 0);
});

test('texto muito longo é cortado em 2000 caracteres', async () => {
  preparar();
  estado.usuario = aluno('a1');
  const r = await chamar('POST', {}, { texto: 'x'.repeat(3000) });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.mensagem.texto.length, 2000);
});

test('histórico: ordem cronológica, só a conversa pedida', async () => {
  preparar();
  estado.usuario = aluno('a1');
  await chamar('POST', {}, { texto: 'Primeira' });
  estado.usuario = treinador('t1', 'uidT1');
  await chamar('POST', { alunoId: 'a1' }, { texto: 'Segunda' });
  await chamar('POST', { alunoId: 'a2' }, { texto: 'Conversa com o Beto' });

  estado.usuario = aluno('a1');
  const r = await chamar('GET');
  assert.equal(r.codigo, 200);
  assert.deepEqual(r.corpo.mensagens.map((m) => m.texto), ['Primeira', 'Segunda']);
  assert.equal(r.corpo.mensagens[0].lida, false);
});

test('marcar como lida: só as mensagens do outro lado, idempotente', async () => {
  preparar();
  estado.usuario = aluno('a1');
  await chamar('POST', {}, { texto: 'Pergunta do aluno' });
  estado.usuario = treinador('t1', 'uidT1');
  await chamar('POST', { alunoId: 'a1' }, { texto: 'Resposta do treinador' });

  // Treinador abre a conversa: marca como lida a mensagem do ALUNO (a dele mesmo continua não lida).
  assert.equal((await chamar('POST', { acao: 'marcar-lida' }, { alunoId: 'a1' })).codigo, 200);
  let lista = (await chamar('GET', { alunoId: 'a1' })).corpo.mensagens;
  assert.deepEqual(lista.map((m) => [m.remetente, m.lida]), [['aluno', true], ['treinador', false]]);

  // Idempotente: marcar de novo não quebra nada.
  await chamar('POST', { acao: 'marcar-lida' }, { alunoId: 'a1' });
  lista = (await chamar('GET', { alunoId: 'a1' })).corpo.mensagens;
  assert.equal(lista[0].lida, true);

  // Aluno abre a conversa: marca como lida a mensagem do TREINADOR.
  estado.usuario = aluno('a1');
  assert.equal((await chamar('POST', { acao: 'marcar-lida' })).codigo, 200);
  lista = (await chamar('GET')).corpo.mensagens;
  assert.deepEqual(lista.map((m) => m.lida), [true, true]);
});
