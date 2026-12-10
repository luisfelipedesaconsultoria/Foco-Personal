// O Supabase corta qualquer consulta em 1000 linhas sem avisar: quem lê por lotes precisa paginar.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, cortarEm } = require('./_ambiente');
const { emLotes } = require('../lib/atividade');

test('emLotes lê todas as páginas (2.500 linhas de um aluno) e não repete nem perde linha', async () => {
  const registros = Array.from({ length: 2500 }, (_, i) => ({ id: `r${String(i).padStart(5, '0')}`, aluno_id: 'a1', created_at: `2026-12-01T00:00:${String(i % 60).padStart(2, '0')}Z` }));
  const supabase = cortarEm(criarBanco({ treino_registros: registros }));
  const linhas = await emLotes(['a1'], (lote) => supabase.from('treino_registros').select('aluno_id, created_at').in('aluno_id', lote).order('created_at', { ascending: false }));
  assert.equal(linhas.length, 2500);
});

test('emLotes: vários lotes de alunos juntos', async () => {
  const ids = Array.from({ length: 250 }, (_, i) => `a${i}`);
  const supabase = criarBanco({ treinos_atribuidos: ids.map((a, i) => ({ id: `t${i}`, aluno_id: a, updated_at: '2026-12-01T00:00:00Z' })) });
  const linhas = await emLotes(ids, (lote) => supabase.from('treinos_atribuidos').select('aluno_id, updated_at').in('aluno_id', lote));
  assert.equal(linhas.length, 250);
});

test('progressão do aluno usa todo o histórico (a primeira sessão não some depois de 1000 séries)', async () => {
  const progressao = require('../api/progressao');
  const { estado, chamar } = require('./_ambiente');
  const agora = Date.now();
  // 2.500 séries em ~300 dias; a carga sobe com o tempo (a mais antiga tem 10 kg).
  const registros = Array.from({ length: 2500 }, (_, i) => ({
    id: `r${String(i).padStart(5, '0')}`,
    aluno_id: 'a1',
    exercicio_nome: 'Supino reto',
    reps: 8,
    carga: 10 + (2499 - i) / 50,
    created_at: new Date(agora - i * (300 * 86400000 / 2500)).toISOString(),
  }));
  estado.banco = cortarEm(criarBanco({ treinadores: [{ id: 't1', nome: 'P', plano: 'ativo' }], alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo' }], treino_registros: registros }));
  estado.usuario = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'u-a1' };
  const r = await chamar(progressao, 'GET');
  assert.equal(r.codigo, 200);
  const supino = r.corpo.exercicios.find((e) => e.nome === 'Supino reto');
  assert.ok(supino.primeira.carga < 12, `a primeira sessão deve ser a de 300 dias atrás (10 kg), veio ${supino.primeira.carga} kg`);
});
