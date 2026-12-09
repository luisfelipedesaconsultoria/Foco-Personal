// Metas do cardio (gamificação) e cardio ligado ao treino de musculação.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const aulasApi = require('../api/aulas');
const hr = require('../api/hr-sessions');
const atribuidos = require('../api/treinos-atribuidos');
const sessoesApi = require('../api/treino-sessoes');
const { lerMeta, avaliarMeta, META_XP } = require('../lib/metas');
const { xpDaSessao, MEDIDO_XP } = require('../lib/aulas');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'u-t1' });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const programa = { alunoId: 'a1', dias: [{ nome: 'A · Peito', exercicios: [{ nome: 'Supino reto', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }] }] };

function preparar(extra = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', gamificacao: true }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca' },
      { id: 'a2', treinador_id: 't1', nome: 'Bruno' },
      { id: 'a3', treinador_id: 't1', nome: 'Carla', regras: { gamificacao: false } },
    ],
    aulas: [], foco_hr_sessions: [], treino_registros: [], treino_sessoes: [], treino_feedbacks: [], treinos_atribuidos: [], exercicios: [], revisoes_video: [], notificacoes: [], periodos: [],
    ...extra,
  });
  return estado.banco.tabelas;
}
const sessao = (extra = {}) => ({ modo: 'turma', avgBpm: 140, maxBpm: 170, minBpm: 100, calorias: 300, duracaoSeg: 1800, fcMax: 188, zonasSeg: [0, 600, 600, 300, 0], ...extra });

test('metas: formato, limites e a conta de cada tipo', () => {
  assert.deepEqual(lerMeta(null), { meta: null });
  assert.deepEqual(lerMeta({ tipo: 'calorias', alvo: 250 }), { meta: { tipo: 'calorias', alvo: 250 } });
  assert.ok(lerMeta({ tipo: 'foo', alvo: 10 }).erro);
  assert.ok(lerMeta({ tipo: 'calorias', alvo: 0 }).erro);
  assert.ok(lerMeta({ tipo: 'intensa', alvo: 500 }).erro, 'acima do limite do tipo');
  const medido = { calorias: 300, zonasSeg: [0, 600, 600, 300, 300] };
  assert.equal(avaliarMeta({ tipo: 'calorias', alvo: 400 }, medido).pct, 75);
  assert.equal(avaliarMeta({ tipo: 'calorias', alvo: 250 }, medido).atingida, true);
  assert.equal(avaliarMeta({ tipo: 'pontos', alvo: 40 }, medido).valor, 10 * 2 + 10 * 3 + 5 * 4 + 5 * 5, 'minutos x zona');
  assert.equal(avaliarMeta({ tipo: 'intensa', alvo: 10 }, medido).valor, 10, 'minutos nas zonas 4 e 5');
  assert.equal(avaliarMeta({ tipo: 'intensa', alvo: 10 }, { calorias: 50 }).valor, 0, 'sem zonas não há minutos intensos');
  assert.equal(avaliarMeta(null, medido), null);
});

test('XP: bater a meta rende o bônus e treino medido, o dele', () => {
  const base = xpDaSessao({ zonasSeg: [0, 600, 0, 0, 0], duracaoSeg: 600, naAula: false });
  assert.equal(xpDaSessao({ zonasSeg: [0, 600, 0, 0, 0], duracaoSeg: 600, naAula: false, metaAtingida: true }), base + META_XP);
  assert.equal(xpDaSessao({ zonasSeg: [0, 600, 0, 0, 0], duracaoSeg: 600, naAula: false, treinoMedido: true }), base + MEDIDO_XP);
  assert.equal(xpDaSessao({ zonasSeg: [0, 60, 0, 0, 0], duracaoSeg: 300, naAula: false, treinoMedido: true }), 2, 'menos de 10 min ligados ao treino não valem o bônus');
});

test('aula com meta: valida, mostra para o aluno e dá o bônus só a quem bateu', async () => {
  const t = preparar();
  estado.usuario = treinador();
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'X', meta: { tipo: 'calorias', alvo: 99999 } })).codigo, 400);
  const a = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Funcional', meta: { tipo: 'calorias', alvo: 250 } });
  assert.equal(a.codigo, 200);
  assert.deepEqual(a.corpo.aula.meta, { tipo: 'calorias', alvo: 250 });
  assert.deepEqual(t.aulas[0].meta, { tipo: 'calorias', alvo: 250 });
  const aulaId = a.corpo.aula.id;

  estado.usuario = aluno('a1');
  assert.deepEqual((await chamar(aulasApi, 'GET', { ativa: '1' })).corpo.ativa.meta, { tipo: 'calorias', alvo: 250 }, 'o aluno vê a meta da aula');
  const r1 = await chamar(hr, 'POST', {}, sessao({ aulaId, calorias: 300 }));
  assert.equal(r1.codigo, 200);
  assert.equal(r1.corpo.meta.atingida, true);
  assert.equal(r1.corpo.meta.xpBonus, META_XP);
  estado.usuario = aluno('a2');
  const r2 = await chamar(hr, 'POST', {}, sessao({ aulaId, calorias: 120 }));
  assert.equal(r2.corpo.meta.atingida, false);
  assert.equal(r2.corpo.meta.pct, 48);
  assert.equal(r1.corpo.xp - r2.corpo.xp, META_XP, 'mesmo esforço: a diferença é só o bônus da meta');
  assert.equal(t.foco_hr_sessions[0].meta_atingida, true);

  estado.usuario = treinador();
  const fim = await chamar(aulasApi, 'POST', { acao: 'finalizar' }, { id: aulaId });
  const porNome = Object.fromEntries(fim.corpo.ranking.map((x) => [x.nome, x.meta]));
  assert.equal(porNome.Rebeca.atingida, true);
  assert.equal(porNome.Rebeca.pct, 100);
  assert.equal(porNome.Bruno.atingida, false);
  assert.ok(porNome.Bruno.pct < 100);
  estado.usuario = aluno('a2');
  const eu = await chamar(aulasApi, 'GET', { id: aulaId });
  assert.equal(eu.corpo.eu.meta.atingida, false, 'o aluno vê só a própria meta');
});

test('gamificação desligada para o aluno: a meta não conta nem rende XP', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const a = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'X', meta: { tipo: 'calorias', alvo: 100 } });
  estado.usuario = aluno('a3');
  const r = await chamar(hr, 'POST', {}, sessao({ aulaId: a.corpo.aula.id, calorias: 500 }));
  assert.equal(r.corpo.meta, null);
  assert.equal(t.foco_hr_sessions[0].meta_atingida, undefined);
});

test('cardio individual: a meta escolhida antes do play é gravada; meta inválida recusada', async () => {
  const t = preparar();
  estado.usuario = aluno('a1');
  assert.equal((await chamar(hr, 'POST', {}, sessao({ modo: 'individual', meta: { tipo: 'pontos', alvo: 0 } }))).codigo, 400);
  const r = await chamar(hr, 'POST', {}, sessao({ modo: 'individual', meta: { tipo: 'intensa', alvo: 5 } }));
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.meta.atingida, true, '5 min em Z4 bate a meta de 5 min intensos');
  assert.deepEqual(t.foco_hr_sessions[0].meta, { tipo: 'intensa', alvo: 5 });
  const lista = await chamar(hr, 'GET', {});
  assert.deepEqual(lista.corpo.sessoes[0].meta, { tipo: 'intensa', alvo: 5, atingida: true });
});

test('bracelete no treino: os dados ficam ligados ao treino, valem XP e saem junto se o treino for descartado', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno('a1');
  await chamar(sessoesApi, 'POST', { acao: 'iniciar' });
  for (let i = 0; i < 2; i++) await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: i, reps: 10, carga: 60 });
  await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: 'd0-0', feedback: { dificuldade: 3 } });
  const fim = await chamar(sessoesApi, 'POST', { acao: 'finalizar' }, { esforco: 7 });
  const treinoId = fim.corpo.sessao.id;

  const ok = await chamar(hr, 'POST', {}, sessao({ modo: 'individual', treinoSessaoId: treinoId, calorias: 210, duracaoSeg: 2400 }));
  assert.equal(ok.codigo, 200);
  assert.equal(ok.corpo.treinoVinculado, true);
  assert.equal(ok.corpo.treinoMedido, true);
  assert.equal(t.foco_hr_sessions[0].treino_sessao_id, treinoId);
  const semBonus = xpDaSessao({ zonasSeg: [0, 600, 600, 300, 0], duracaoSeg: 2400, naAula: false });
  assert.equal(ok.corpo.xp, semBonus + MEDIDO_XP);

  // O treino mostra o que o bracelete mediu, na lista e no detalhe (para o aluno e para o personal).
  const det = await chamar(sessoesApi, 'GET', { id: treinoId });
  assert.equal(det.corpo.sessao.cardio.calorias, 210);
  assert.equal(det.corpo.sessao.cardio.avgBpm, 140);
  const lista = await chamar(sessoesApi, 'GET', {});
  assert.equal(lista.corpo.sessoes[0].cardio.calorias, 210);
  estado.usuario = treinador();
  assert.equal((await chamar(sessoesApi, 'GET', { alunoId: 'a1' })).corpo.sessoes[0].cardio.calorias, 210);

  // Treino de outro aluno, id inventado ou treino curto: o cardio é salvo, só não fica ligado (ou não rende o bônus).
  estado.usuario = aluno('a2');
  const alheio = await chamar(hr, 'POST', {}, sessao({ modo: 'individual', treinoSessaoId: treinoId }));
  assert.equal(alheio.codigo, 200);
  assert.equal(alheio.corpo.treinoVinculado, false);
  assert.equal(t.foco_hr_sessions[1].treino_sessao_id, undefined);
  estado.usuario = aluno('a1');
  const curto = await chamar(hr, 'POST', {}, sessao({ modo: 'individual', treinoSessaoId: treinoId, duracaoSeg: 300, zonasSeg: [0, 60, 0, 0, 0] }));
  assert.equal(curto.corpo.treinoVinculado, true);
  assert.equal(curto.corpo.treinoMedido, false);

  // Desfazer o treino leva junto o que o bracelete mediu nele.
  const antes = t.foco_hr_sessions.length;
  const d = await chamar(sessoesApi, 'POST', { acao: 'descartar' }, { id: treinoId });
  assert.equal(d.codigo, 200);
  assert.equal(t.foco_hr_sessions.filter((c) => c.treino_sessao_id === treinoId).length, 0);
  assert.equal(t.foco_hr_sessions.length, antes - 2, 'saem as duas sessões ligadas a esse treino; a do outro aluno fica');
});
