// Testes de carga do atendimento: o que o app manda é normalizado e a sessão fica registrada no mesmo banco das cargas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizarTestes, registrarTestes } = require('../lib/sessoes');

test('sanitizarTestes descarta séries e exercícios inválidos e junta execução com a observação', () => {
  const r = sanitizarTestes([
    { nome: ' Supino reto ', series: [{ carga: 60, reps: 8 }, { carga: 'x', reps: 8 }, { carga: 1000, reps: 5 }, { carga: 62.5, reps: 0 }, { carga: 62.5, reps: 6 }], execucao: 4, comentario: 'amplitude ok' },
    { nome: '', series: [{ carga: 1, reps: 1 }] },
    { nome: 'Remada', series: [] },
    { nome: 'Barra fixa', series: [{ carga: 0, reps: 7 }], execucao: 9 },
  ]);
  assert.equal(r.length, 2);
  assert.deepEqual(r[0].series, [{ reps: 8, carga: 60 }, { reps: 6, carga: 62.5 }]);
  assert.equal(r[0].nome, 'Supino reto');
  assert.equal(r[0].comentario, 'Execução 4/5 · amplitude ok');
  assert.equal(r[1].comentario, null, 'execução fora de 1 a 5 não entra');
  assert.deepEqual(sanitizarTestes('lixo'), []);
});

function bancoFalso() {
  const tabelas = { treino_sessoes: [], treino_registros: [], treino_feedbacks: [] };
  const from = (nome) => ({
    insert(linhas) {
      const lista = Array.isArray(linhas) ? linhas : [linhas];
      tabelas[nome].push(...lista.map((l, i) => ({ id: `${nome}-${tabelas[nome].length + i + 1}`, ...l })));
      const q = { select: () => q, single: async () => ({ data: tabelas[nome][tabelas[nome].length - 1], error: null }), then: (ok) => ok({ error: null }) };
      return q;
    },
    delete() {
      return { eq: async (_c, v) => { tabelas[nome] = tabelas[nome].filter((l) => l.id !== v); return { error: null }; } };
    },
  });
  return { tabelas, supabase: { from } };
}

test('registrarTestes grava uma sessão já encerrada, as séries e o feedback de cada exercício', async () => {
  const { tabelas, supabase } = bancoFalso();
  const sessao = await registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Agachamento livre', series: [{ carga: 80, reps: 8 }, { carga: 80, reps: 7 }], execucao: 5 }], registradaPor: 'treinador' });
  assert.equal(sessao.status, 'concluida');
  assert.ok(sessao.encerrada_em, 'não deixa sessão aberta (travaria o treino do aluno)');
  assert.equal(sessao.registrada_por, 'treinador');
  assert.equal(sessao.series_feitas, 2);
  assert.equal(sessao.volume_kg, 1200);
  assert.equal(sessao.xp, 0);
  assert.equal(tabelas.treino_registros.length, 2);
  assert.equal(tabelas.treino_registros[0].exercicio_nome, 'Agachamento livre');
  assert.equal(tabelas.treino_feedbacks.length, 1);
  assert.equal(tabelas.treino_feedbacks[0].comentario, 'Execução 5/5');
});

test('registrarTestes sem nenhuma série válida devolve erro 400 e não grava nada', async () => {
  const { tabelas, supabase } = bancoFalso();
  await assert.rejects(() => registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Supino', series: [{ carga: 'a', reps: 1 }] }] }), (e) => e.status === 400);
  assert.equal(tabelas.treino_sessoes.length, 0);
});
