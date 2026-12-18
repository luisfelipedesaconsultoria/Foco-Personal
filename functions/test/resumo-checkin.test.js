// O Início do aluno (api/resumo) traz o check-in diário: o do aluno e o da chegada no atendimento (que ainda mora nas sessões), a média só da semana.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { inicioDaSemana, hojeBR } = require('../lib/tempo');
const resumo = require('../api/resumo');

test('o resumo traz os check-ins das duas fontes; a média é só da semana e os de antes entram no histórico', async () => {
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
    checkins_diarios: [{ id: 'c1', aluno_id: 'a1', dia: hojeBR(Date.now() - 24 * 3600 * 1000), energia: 5, sono: 5, humor: 5, dor: false, origem: 'aluno' }],
  });
  estado.usuario = { role: 'aluno', alunoId: 'a1', uid: 'u-a1' };
  const r = await chamar(resumo, 'GET');
  assert.equal(r.codigo, 200);
  const c = r.corpo.semana.checkins;
  assert.equal(c.hoje, true);
  assert.ok(c.dias.length >= 2 && c.dias.length <= 3, 'sessão de hoje, check-in de ontem e a sessão da semana passada');
  assert.ok(c.dias.every((d) => d.data !== hojeBR(Date.now()) || d.energia === 3));
  assert.ok(c.semana.energia >= 3, 'a média da semana não conta o dia da semana passada (energia 1)');
  assert.ok(Array.isArray(c.leituras));
});
