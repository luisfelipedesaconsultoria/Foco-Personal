// O motor de corrida respeita a prova escolhida pelo personal: o longão e o volume saem da meta da prova e do perfil, não só do que o aluno corre hoje.
// Cobre o caso reportado (10 km para iniciante saía com longão de 3,5 km), a entrada do zero e da volta de lesão, e as escolhas do personal que valem sempre.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/corrida-plano');
const { completarComSugestao } = require('../lib/corrida-sugestao');
const D = require('../lib/diagnostico');

const HOJE = '2026-12-21';
const plano = (corpo, extra = {}) => {
  const r = P.lerParametros({ prova: '10k', dias: [2, 4, 6, 7], semanas: 12, ...corpo }, { hoje: HOJE, vamKmh: null, ...extra });
  assert.ok(!r.erro, r.erro);
  return P.gerarPlano(r.valor);
};
const longoes = (p) => p.semanas.map((s) => s.longaoKm || 0);

test('10 km: o longão chega perto da distância da prova, para iniciante e para intermediário', () => {
  const ini = plano({ nivel: 'iniciante' });
  const inter = plano({ nivel: 'intermediario', kmAtuais: 20 });
  assert.ok(ini.resumo.longaoMaxKm >= 10, `iniciante: longão máximo ${ini.resumo.longaoMaxKm} km (era 3,5 km)`);
  assert.ok(inter.resumo.longaoMaxKm >= 14, `intermediário: longão máximo ${inter.resumo.longaoMaxKm} km`);
  assert.ok(ini.resumo.picoKm >= 25, `pico do iniciante ${ini.resumo.picoKm} km por semana`);
  assert.equal(ini.viabilidade.nivel, 'viavel');
});

test('o longão cresce em passos seguros e nenhuma semana pula mais que o passo do nível', () => {
  const p = plano({ nivel: 'iniciante' });
  const l = longoes(p);
  for (let i = 1; i < l.length; i += 1) {
    if (p.semanas[i].tipo === 'leve' || p.semanas[i].fase === 'polimento' || p.semanas[i].fase === 'prova') continue;
    const anterior = Math.max(...l.slice(0, i).filter((_, j) => p.semanas[j].tipo !== 'leve'));
    assert.ok(l[i] - anterior <= 2.2, `semana ${i + 1}: longão ${l[i]} depois de ${anterior}`);
  }
});

test('o personal manda: o maior longão e o volume de pico escolhidos são cumpridos', () => {
  const p = plano({ nivel: 'intermediario', kmAtuais: 20, longaoKm: 14, picoKm: 40 });
  assert.ok(Math.abs(p.resumo.longaoMaxKm - 14) <= 1, `longão ${p.resumo.longaoMaxKm}`);
  assert.ok(Math.abs(p.resumo.picoKm - 40) <= 3, `pico ${p.resumo.picoKm}`);
  assert.equal(p.parametros.longaoAlvoKm, 14);
});

test('progressão fixa escolhida pelo personal é teto de verdade, e o aviso de viabilidade fala disso', () => {
  const p = plano({ nivel: 'iniciante', kmAtuais: 10, progressao: 8 });
  let ultima = p.semanas[0].alvoKm; // a última semana normal (a de alívio não conta como base)
  for (let i = 1; i < p.semanas.length; i += 1) {
    const s = p.semanas[i];
    if (s.tipo === 'leve' || s.fase === 'polimento' || s.fase === 'prova') continue;
    assert.ok(s.alvoKm <= ultima * 1.08 + 0.11, `semana ${i + 1}: ${s.alvoKm} depois de ${ultima}`);
    ultima = s.alvoKm;
  }
  assert.notEqual(p.viabilidade.nivel, 'viavel', 'com teto de 8% a meta da prova não é alcançada, e o plano diz');
});

test('quem nunca correu entra na corrida e caminhada e termina correndo contínuo', () => {
  const p = plano({ nivel: 'iniciante', kmAtuais: 0 });
  assert.equal(p.parametros.entrada, 'zero');
  assert.equal(p.semanas[0].sessoes.filter((s) => s.tipo === 'caminhada_corrida').length >= 2, true);
  assert.equal(p.semanas.slice(-4).some((s) => s.sessoes.some((x) => x.tipo === 'caminhada_corrida')), false, 'as últimas semanas já são de corrida contínua');
  assert.ok(p.resumo.longaoMaxKm >= 8);
});

test('o personal escolhe a etapa de início da corrida e caminhada', () => {
  const p = plano({ nivel: 'iniciante', entrada: 'zero', estagio: 3 });
  assert.equal(p.parametros.estagioInicial, 3);
  const zero = plano({ nivel: 'iniciante', entrada: 'zero', estagio: 0 });
  assert.ok(zero.semanas.some((s) => s.sessoes.some((x) => x.tipo === 'caminhada_corrida')));
});

test('volta de lesão: conservador, sem treino forte nas primeiras semanas e com aviso de liberação', () => {
  const p = plano({ nivel: 'iniciante', entrada: 'retorno' });
  assert.equal(p.parametros.entrada, 'retorno');
  const fortes = ['limiar', 'intervalado', 'repeticao', 'ritmo', 'subidas'];
  const primeiras = p.semanas.slice(0, 6).flatMap((s) => s.sessoes);
  assert.equal(primeiras.some((s) => fortes.includes(s.tipo)), false);
  assert.match(p.avisos.join(' '), /m[eé]dico|fisio/i);
  const regular = plano({ nivel: 'iniciante', entrada: 'regular' });
  assert.ok(p.resumo.picoKm < regular.resumo.picoKm, 'o retorno sobe o volume mais devagar');
});

test('iniciante tem estímulo intervalado progressivo (fartlek) e não só corrida contínua', () => {
  const p = plano({ nivel: 'iniciante', kmAtuais: 12 });
  const fartleks = p.semanas.flatMap((s) => s.sessoes).filter((s) => s.tipo === 'fartlek');
  assert.ok(fartleks.length >= 3, `fartleks no plano: ${fartleks.length}`);
});

test('a anamnese de corrida aceita as três perguntas novas e recusa valores fora da lista', () => {
  assert.deepEqual([...D.CORRIDA_RETORNO].sort(), ['aguardando', 'liberado', 'nao']);
  assert.ok(D.CORRIDA_MAIOR.length >= 5 && D.CORRIDA_SEGUIDO.length >= 5);
});

test('completarComSugestao: o sistema completa o que faltou e nunca sobrescreve a escolha do personal', () => {
  const sugestao = { respondeu: true, corpo: { nivel: 'iniciante', distribuicao: 'polarizado', modelo: 'classica', aliviar: 3, ambicao: 'conservador', estimulos: { tiros: false } } };
  const completo = completarComSugestao({ prova: '10k', origem: 'automatico' }, sugestao);
  assert.equal(completo.nivel, 'iniciante');
  assert.equal(completo.ambicao, 'conservador');
  assert.equal(completo.estimulos.tiros, false);
  const escolhido = completarComSugestao({ prova: '10k', origem: 'automatico', nivel: 'avancado', ambicao: 'ousado', estimulos: { tiros: true } }, sugestao);
  assert.equal(escolhido.nivel, 'avancado');
  assert.equal(escolhido.ambicao, 'ousado');
  assert.equal(escolhido.estimulos.tiros, true);
  assert.deepEqual(completarComSugestao({ prova: '10k', origem: 'manual' }, sugestao), { prova: '10k', origem: 'manual' });
});
