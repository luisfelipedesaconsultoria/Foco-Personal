// Incluir alunos escolhidos na aula (antes ou depois de começar): cada um recebe o aviso; só aluno ativo do próprio personal.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const aulasApi = require('../api/aulas');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'uT' };
const outro = { role: 'treinador', treinadorId: 't2', uid: 'uT2' };
const aluno = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'uA' };

function preparar() {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal' }, { id: 't2', nome: 'Outro' }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo', push_token: 'tok-a1' },
      { id: 'a2', treinador_id: 't1', nome: 'Caio', status: 'ativo', push_token: null },
      { id: 'a3', treinador_id: 't1', nome: 'Inativo', status: 'inativo', push_token: 'tok-a3' },
      { id: 'x1', treinador_id: 't2', nome: 'De outro', status: 'ativo', push_token: 'tok-x1' },
    ],
    aulas: [],
    foco_hr_sessions: [],
    treino_registros: [],
    periodos: [],
    notificacoes: [],
  });
  return estado.banco.tabelas;
}

test('convidar: antes do play avisa "você foi incluído"; só alunos ativos do próprio personal', async () => {
  const t = preparar();
  estado.usuario = treinador;
  const a = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Funcional' })).corpo.aula;
  t.notificacoes.length = 0;
  arquivos.pushes.length = 0;
  const r = await chamar(aulasApi, 'POST', { acao: 'convidar' }, { id: a.id, alunoIds: ['a1', 'a2', 'a3', 'x1', 'nao-existe'] });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.deepEqual(r.corpo.convidados.map((c) => c.id).sort(), ['a1', 'a2'], 'inativo e aluno de outro personal ficam de fora');
  assert.equal(t.notificacoes.length, 2);
  assert.ok(t.notificacoes.every((n) => /incluído/.test(n.titulo) && n.destino === '/aluno/cardio'));
  assert.equal(arquivos.pushes.length, 1, 'push só para quem tem aparelho cadastrado');
});

test('convidar: depois do play o aviso é "entre agora"; aula encerrada e pedido vazio são recusados', async () => {
  const t = preparar();
  estado.usuario = treinador;
  const a = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'HIIT' })).corpo.aula;
  await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a.id });
  t.notificacoes.length = 0;
  const r = await chamar(aulasApi, 'POST', { acao: 'convidar' }, { id: a.id, alunoIds: ['a1'] });
  assert.equal(r.codigo, 200);
  assert.match(t.notificacoes[0].titulo, /entre agora/);
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'convidar' }, { id: a.id, alunoIds: [] })).codigo, 400);
  await chamar(aulasApi, 'POST', { acao: 'finalizar' }, { id: a.id });
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'convidar' }, { id: a.id, alunoIds: ['a1'] })).codigo, 400, 'aula encerrada');
});

test('convidar: aluno não chama, e personal de outra conta não mexe na aula alheia', async () => {
  preparar();
  estado.usuario = treinador;
  const a = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'X' })).corpo.aula;
  estado.usuario = aluno;
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'convidar' }, { id: a.id, alunoIds: ['a1'] })).codigo, 403);
  estado.usuario = outro;
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'convidar' }, { id: a.id, alunoIds: ['x1'] })).codigo, 404);
});
