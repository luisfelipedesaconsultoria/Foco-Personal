// Lembrete de 24 h ao personal para o aluno que se cadastrou sozinho e ainda espera a aprovação.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, arquivos } = require('./_ambiente');
const { rodarAguardando } = require('../jobs/aguardando');

const AGORA = Date.parse('2026-12-23T12:00:00Z');
const antes = (horas) => new Date(AGORA - horas * 3600000).toISOString();

function preparar(alunos) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', push_token: 'tok-t1', plano: 'ativo', plano_ate: null, regras: {}, automacoes: {} }],
    alunos,
  });
}

test('quem espera há mais de 24 h faz o personal receber um aviso só, apontando para a Atenção', async () => {
  preparar([
    { id: 'a1', treinador_id: 't1', nome: 'Ana Lima', status: 'aguardando', created_at: antes(30) },
    { id: 'a2', treinador_id: 't1', nome: 'Bia Souza', status: 'aguardando', created_at: antes(40) },
  ]);
  const r = await rodarAguardando({ supabase: estado.banco.cliente, agora: AGORA });
  assert.equal(r.avisos, 1);
  assert.equal(arquivos.pushes.length, 1);
  assert.match(arquivos.pushes[0].notification.body, /2 alunos esperam/);
  assert.equal(arquivos.pushes[0].data.destino, '/treinador/atencao');
});

test('quem acabou de se cadastrar, quem já passou da janela e quem já foi aprovado não recebem lembrete', async () => {
  preparar([
    { id: 'a1', treinador_id: 't1', nome: 'Nova', status: 'aguardando', created_at: antes(5) },
    { id: 'a2', treinador_id: 't1', nome: 'Antiga', status: 'aguardando', created_at: antes(60) },
    { id: 'a3', treinador_id: 't1', nome: 'Aprovada', status: 'ativo', created_at: antes(30) },
  ]);
  const r = await rodarAguardando({ supabase: estado.banco.cliente, agora: AGORA });
  assert.equal(r.avisos, 0);
  assert.equal(arquivos.pushes.length, 0);
});
