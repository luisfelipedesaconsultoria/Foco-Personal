// Segurança do cardio: o aluno não consegue inflar o XP com zonas maiores que a duração nem encher o placar com sessões.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const hr = require('../api/hr-sessions');
const { zonasCabemNaDuracao } = require('../lib/cardio');

const aluno = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'u-a1' };
const sessao = (extra = {}) => ({ modo: 'individual', avgBpm: 140, maxBpm: 170, minBpm: 100, calorias: 280, duracaoSeg: 1200, fcMax: 188, zonasSeg: [0, 600, 600, 0, 0], ...extra });

function preparar(sessoes = []) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', gamificacao: true }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca' }],
    foco_hr_sessions: sessoes, treino_sessoes: [], treino_registros: [], treino_feedbacks: [], periodos: [], notificacoes: [], aulas: [],
  });
  return estado.banco.tabelas;
}

test('zonas que somam mais que a duração não passam (folga de 1 minuto)', () => {
  assert.equal(zonasCabemNaDuracao([0, 600, 600, 0, 0], 1200), true);
  assert.equal(zonasCabemNaDuracao([0, 600, 660, 0, 0], 1200), true, 'arredondamento');
  assert.equal(zonasCabemNaDuracao([86400, 86400, 86400, 86400, 86400], 600), false);
  assert.equal(zonasCabemNaDuracao(null, 600), true, 'sem zonas não há o que conferir');
});

test('aluno mandando zonas absurdas para ganhar XP é barrado e nada é gravado', async () => {
  const t = preparar();
  estado.usuario = aluno;
  const r = await chamar(hr, 'POST', {}, sessao({ duracaoSeg: 600, zonasSeg: [0, 0, 0, 0, 86400] }));
  assert.equal(r.codigo, 400);
  assert.equal(t.foco_hr_sessions.length, 0);
});

test('aluno não grava mais que 24 sessões de cardio em um dia', async () => {
  const agora = new Date().toISOString();
  const t = preparar(Array.from({ length: 24 }, (_, i) => ({ id: `s${i}`, aluno_id: 'a1', treinador_id: 't1', created_at: agora })));
  estado.usuario = aluno;
  const r = await chamar(hr, 'POST', {}, sessao());
  assert.equal(r.codigo, 429);
  assert.equal(t.foco_hr_sessions.length, 24);
});

test('sessão normal continua sendo gravada', async () => {
  const t = preparar();
  estado.usuario = aluno;
  const r = await chamar(hr, 'POST', {}, sessao());
  assert.equal(r.codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1);
});
