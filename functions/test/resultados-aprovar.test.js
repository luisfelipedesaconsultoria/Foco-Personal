// Relatório de resultados: o personal revisa e aprova em 1 toque; o aluno recebe o aviso com a frase do próprio relatório.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const progresso = require('../api/progresso');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'u-t1' });
const aluno = (id) => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const dia = (n) => new Date(Date.now() - n * 86400000).toISOString();

function preparar({ periodos = [] } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo', automacoes: {}, regras: {}, push_token: 'tok-t' }],
    alunos: [
      { id: A, treinador_id: 't1', nome: 'Ana', tipo: 'consultoria', status: 'ativo', push_token: 'tok-a', regras: {} },
      { id: B, treinador_id: 't1', nome: 'Beto', tipo: 'avulso', status: 'ativo', push_token: null, regras: {} },
    ],
    periodos, avaliacoes: [], treino_registros: [], notificacoes: [], contatos: [], eventos: [],
  });
  return estado.banco.tabelas;
}

test('aprovar: o aluno recebe o aviso do relatório, que abre /aluno/resultados e repete a frase de destaque', async () => {
  const t = preparar({ periodos: [
    { id: 'p1', aluno_id: A, peso: 70, cintura: 80, gordura: 25, created_at: dia(60) },
    { id: 'p2', aluno_id: A, peso: 67.6, cintura: 77, gordura: 23, created_at: dia(2) },
  ] });
  estado.usuario = treinador();
  const r = await chamar(progresso, 'POST', { acao: 'aprovar' }, { alunoId: A });
  assert.equal(r.codigo, 200);
  const aviso = t.notificacoes.find((n) => n.aluno_id === A);
  assert.ok(aviso, 'o aviso entra no sino do aluno');
  assert.equal(aviso.tipo, 'relatorio');
  assert.equal(aviso.destino, '/aluno/resultados');
  assert.match(aviso.titulo, /relatório de resultados/i);
  assert.ok(aviso.corpo.length > 20 && aviso.corpo.length <= 500);
  assert.equal(t.contatos.find((c) => c.aluno_id === A).motivo, 'resultados');
});

test('aprovar: sem nenhum registro não há o que aprovar (409) e nada é enviado', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(progresso, 'POST', { acao: 'aprovar' }, { alunoId: B });
  assert.equal(r.codigo, 409);
  assert.equal(t.notificacoes.length, 0);
});

test('aprovar: só o personal do aluno aprova; o aluno não, e a ação antiga (avisar) não existe mais', async () => {
  preparar({ periodos: [{ id: 'p1', aluno_id: A, peso: 70, created_at: dia(5) }] });
  estado.usuario = aluno(A);
  assert.equal((await chamar(progresso, 'POST', { acao: 'aprovar' }, { alunoId: A })).codigo, 403);
  estado.usuario = treinador();
  assert.equal((await chamar(progresso, 'POST', { acao: 'avisar' }, { alunoId: A })).codigo, 400);
  assert.equal((await chamar(progresso, 'POST', { acao: 'aprovar' }, { alunoId: '99999999-9999-4999-8999-999999999999' })).codigo >= 400, true);
});
