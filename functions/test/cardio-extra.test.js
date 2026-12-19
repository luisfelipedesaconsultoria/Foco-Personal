// Cardio extra: o aluno treina cardio por conta (menu Cardio). O personal liga/desliga, recebe o retorno e o dia conta na sequência.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const hr = require('../api/hr-sessions');
const resumoApi = require('../api/resumo');
const sessoesApi = require('../api/treino-sessoes');
const { efetivas } = require('../lib/regras');
const { diasComCardio, ehCardioExtra, CARDIO_MIN_SEG } = require('../lib/cardio');

const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const sessao = (extra = {}) => ({ modo: 'individual', avgBpm: 140, maxBpm: 170, minBpm: 100, calorias: 280, duracaoSeg: 1200, fcMax: 188, zonasSeg: [0, 600, 600, 0, 0], ...extra });

function preparar({ treinador = {}, alunos } = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', gamificacao: true, ...treinador }],
    alunos: alunos || [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca Lima' }, { id: 'a2', treinador_id: 't1', nome: 'Bruno', regras: { cardio: { extra: true } } }],
    foco_hr_sessions: [], treino_sessoes: [{ id: 's1', aluno_id: 'a1' }], treino_registros: [], treino_feedbacks: [], periodos: [], notificacoes: [], aulas: [],
  });
  return estado.banco.tabelas;
}

test('regra: cardio extra vem ligado, o personal desliga e abre exceção por aluno', () => {
  assert.equal(efetivas({}, {}).cardio.extra, true);
  assert.equal(efetivas({ regras: { cardio: { extra: false } } }, {}).cardio.extra, false);
  assert.equal(efetivas({ regras: { cardio: { extra: false } } }, { regras: { cardio: { extra: true } } }).cardio.extra, true, 'a exceção do aluno vale mais que o padrão do personal');
  assert.equal(efetivas({}, { regras: { cardio: { extra: false } } }).personalizado.cardio, true);
});

test('cardio por conta: salva, e o personal recebe o retorno na caixa de entrada', async () => {
  const t = preparar();
  estado.usuario = aluno();
  const r = await chamar(hr, 'POST', {}, sessao({ meta: { tipo: 'calorias', alvo: 250 } }));
  assert.equal(r.codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1);
  assert.equal(ehCardioExtra(t.foco_hr_sessions[0]), true);
  assert.equal(t.notificacoes.length, 1);
  const n = t.notificacoes[0];
  assert.equal(n.tipo, 'cardio_extra');
  assert.equal(n.treinador_id, 't1');
  assert.match(n.corpo, /Rebeca Lima treinou por conta: 20 min · 280 kcal · média 140 bpm · meta batida/);
});

test('cardio curto (menos de 10 minutos) é guardado, mas não avisa o personal', async () => {
  const t = preparar();
  estado.usuario = aluno();
  assert.equal((await chamar(hr, 'POST', {}, sessao({ duracaoSeg: CARDIO_MIN_SEG - 60, zonasSeg: [0, 270, 270, 0, 0] }))).codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1);
  assert.equal(t.notificacoes.length, 0);
});

test('aviso desligado em Avisos e automações: o cardio salva e nada chega ao personal', async () => {
  const t = preparar({ treinador: { automacoes: { t_cardio_extra: { ativo: false } } } });
  estado.usuario = aluno();
  assert.equal((await chamar(hr, 'POST', {}, sessao())).codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1);
  assert.equal(t.notificacoes.length, 0);
});

test('cardio extra desligado pelo personal: o servidor não grava o cardio avulso, mas treino e aula seguem', async () => {
  const t = preparar({ treinador: { regras: { cardio: { extra: false } } } });
  estado.usuario = aluno('a1');
  const barrado = await chamar(hr, 'POST', {}, sessao());
  assert.equal(barrado.codigo, 403);
  assert.match(barrado.corpo.error, /não liberou o cardio por conta/);
  assert.equal(t.foco_hr_sessions.length, 0);
  // Bracelete dentro de um treino de musculação não é cardio extra.
  assert.equal((await chamar(hr, 'POST', {}, sessao({ treinoSessaoId: 's1' }))).codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1);
  assert.equal(t.notificacoes.length, 0, 'cardio dentro do treino não gera o aviso de cardio extra');
  // A exceção do Bruno (liberado) vale mesmo com o padrão desligado.
  estado.usuario = aluno('a2');
  assert.equal((await chamar(hr, 'POST', {}, sessao())).codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 2);
});

test('dias seguidos: cardio de 10 minutos conta junto com o treino', async () => {
  const hoje = new Date();
  const ontem = new Date(Date.now() - 86400000);
  const antes = new Date(Date.now() - 2 * 86400000);
  const t = preparar();
  t.treino_sessoes.push({ id: 's2', aluno_id: 'a1', iniciada_em: antes.toISOString(), encerrada_em: antes.toISOString(), series_feitas: 5, volume_kg: 100, duracao_seg: 3000, status: 'concluida' });
  t.foco_hr_sessions.push(
    { id: 'h1', aluno_id: 'a1', created_at: ontem.toISOString(), duracao_seg: 900 },
    { id: 'h2', aluno_id: 'a1', created_at: hoje.toISOString(), duracao_seg: 120 }, // curto: não conta
  );
  estado.usuario = aluno();
  const e = await chamar(sessoesApi, 'GET', {});
  assert.equal(e.codigo, 200);
  assert.equal(e.corpo.resumo.sequenciaDias, 2, 'treino anteontem + cardio ontem; o cardio curto de hoje não conta');
});

test('semanas seguidas no resumo contam a semana em que só houve cardio', async () => {
  const t = preparar();
  const semPassada = new Date(Date.now() - 7 * 86400000).toISOString();
  t.foco_hr_sessions.push({ id: 'h1', aluno_id: 'a1', created_at: semPassada, duracao_seg: 1200, calorias: 200 });
  estado.usuario = aluno();
  const r = await chamar(resumoApi, 'GET', {});
  assert.equal(r.codigo, 200);
  assert.ok(r.corpo.semanasSeguidas >= 1, 'a semana só com cardio mantém a sequência');
});

test('diasComCardio ignora o que for menor que 10 minutos', () => {
  const d = diasComCardio([{ created_at: '2026-12-10T12:00:00Z', duracao_seg: 900 }, { created_at: '2026-12-11T12:00:00Z', duracao_seg: 100 }], (v) => String(v).slice(0, 10));
  assert.deepEqual([...d], ['2026-12-10']);
});
