// Todo aviso importante chega ao aluno com destino: treino novo, aula ao vivo e pagamento confirmado.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const aulasApi = require('../api/aulas');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'uid-t1' };
const programa = { alunoId: 'a1', dias: [{ nome: 'A · Peito', exercicios: [{ nome: 'Supino reto', series: [{ reps: 10, carga: 60 }] }] }] };

function preparar() {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Luís', push_token: null }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', push_token: 'tok-ana' },
      { id: 'a2', treinador_id: 't1', nome: 'Bia', status: 'ativo', push_token: null },
    ],
    exercicios: [],
    treinos_atribuidos: [],
    notificacoes: [],
    aulas: [],
  });
  arquivos.pushes.length = 0;
  estado.usuario = treinador;
  return estado.banco.tabelas;
}

test('treino novo e treino ajustado avisam o aluno e o toque abre o treino', async () => {
  const t = preparar();
  assert.equal((await chamar(atribuidos, 'POST', {}, programa)).codigo, 200);
  const novo = t.notificacoes.find((n) => n.tipo === 'treino');
  assert.equal(novo.aluno_id, 'a1');
  assert.equal(novo.destino, '/aluno/treino');
  assert.equal(arquivos.pushes[0].data.destino, '/aluno/treino');

  await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, { ...programa, dias: [{ nome: 'A · Peito', exercicios: [{ nome: 'Supino reto', series: [{ reps: 8, carga: 65 }] }] }] });
  assert.equal(t.notificacoes.filter((n) => n.tipo === 'treino').length, 2);
  assert.match(t.notificacoes[1].titulo, /ajustado/);
});

test('aula ao vivo aberta COM o aviso pedido pelo personal avisa quem tem o app com avisos ligados e abre o cardio', async () => {
  const t = preparar();
  const r = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Funcional das 18h', aviso: { ativo: true } });
  assert.equal(r.codigo, 200);
  const avisos = t.notificacoes.filter((n) => n.tipo === 'aula');
  assert.ok(avisos.length >= 1 && avisos.every((n) => n.destino === '/aluno/cardio'));
  assert.ok(avisos.some((n) => n.aluno_id === 'a1'));
  assert.equal(arquivos.pushes.length, 1, 'só quem tem push recebe no celular');
  assert.equal(arquivos.pushes[0].data.destino, '/aluno/cardio');
  assert.match(arquivos.pushes[0].notification.title, /Funcional das 18h/);
});
