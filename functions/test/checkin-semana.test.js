// Check-in da semana para o gráfico "Rotina" do Início do aluno: um por dia, médias só do que foi respondido, vindo do resumo.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { checkinsDaSemana } = require('../lib/checkin-semana');
const { inicioDaSemana } = require('../lib/tempo');
const resumo = require('../api/resumo');

const dia = (iso) => iso.slice(0, 10);

test('um check-in por dia (o mais recente), médias só do que foi respondido', () => {
  const r = checkinsDaSemana([
    { iniciada_em: '2026-12-08T12:00:00Z', checkin: { energia: 2, sono: 4, humor: null, dor: false } },
    { iniciada_em: '2026-12-08T20:00:00Z', checkin: { energia: 4, sono: 4, dor: true, agua: 'ok' } },
    { iniciada_em: '2026-12-09T12:00:00Z', checkin: { energia: 5, humor: 3 } },
    { iniciada_em: '2026-12-10T12:00:00Z', checkin: null },
  ], dia);
  assert.deepEqual(r.dias.map((d) => d.data), ['2026-12-08', '2026-12-09']);
  assert.equal(r.dias[0].energia, 4, 'vale o último do dia');
  assert.equal(r.dias[0].dor, true);
  assert.equal(r.dias[1].sono, null);
  assert.deepEqual(r.medias, { energia: 4.5, sono: 4, humor: 3 });
});

test('sem check-in: nenhum dia e médias vazias, nunca NaN', () => {
  assert.deepEqual(checkinsDaSemana([], dia), { dias: [], medias: { energia: null, sono: null, humor: null } });
  assert.deepEqual(checkinsDaSemana(null, dia).dias, []);
});

test('o resumo do aluno traz os check-ins desta semana e deixa de fora os de semanas anteriores', async () => {
  const agora = new Date().toISOString();
  const antiga = new Date(inicioDaSemana() - 3 * 24 * 3600 * 1000).toISOString();
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', nome: 'Aluna', treinador_id: 't1' }],
    treino_registros: [], foco_hr_sessions: [], periodos: [],
    treino_sessoes: [
      { id: 's1', aluno_id: 'a1', iniciada_em: agora, checkin: { energia: 3, sono: 2, humor: 4, dor: false } },
      { id: 's2', aluno_id: 'a1', iniciada_em: antiga, checkin: { energia: 1 } },
      { id: 's3', aluno_id: 'a2', iniciada_em: agora, checkin: { energia: 5 } },
    ],
  });
  estado.usuario = { role: 'aluno', alunoId: 'a1', uid: 'u-a1' };
  const r = await chamar(resumo, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.semana.checkins.dias.length, 1);
  assert.deepEqual(r.corpo.semana.checkins.medias, { energia: 3, sono: 2, humor: 4 });
});
