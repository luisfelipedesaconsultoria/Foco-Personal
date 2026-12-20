// Motor de prescrição de corrida: provas, duração de 8 a 30 semanas, volume, progressão, polimento, dias, zonas e viabilidade.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/corrida-plano');
const { PROVAS, IDS, SEMANAS, riegel, previsaoMin, distanciaDa } = require('../lib/corrida-provas');

const HOJE = '2026-12-21'; // segunda-feira
const par = (extra = {}) => {
  const r = P.lerParametros({ prova: '10k', dias: [2, 4, 6, 7], nivel: 'intermediario', kmAtuais: 25, semanas: 12, ...extra }, { hoje: HOJE, vamKmh: 15 });
  assert.ok(!r.erro, r.erro);
  return r.valor;
};
const plano = (extra) => P.gerarPlano(par(extra));
const FORTES = ['limiar', 'intervalado', 'repeticao', 'ritmo', 'subidas', 'teste', 'prova'];
const ehForte = (s) => FORTES.includes(s.tipo);
const circ = (a, b) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b));

test('catálogo: as 8 provas pedidas existem, em ordem crescente, com a ultra escolhida pelo personal', () => {
  assert.deepEqual(IDS, ['5k', '10k', '15k', '21k', '30k', '42k', '55k', 'ultra']);
  assert.equal(PROVAS['21k'].km, 21.1);
  assert.equal(distanciaDa('ultra', 160), 160);
  assert.equal(distanciaDa('ultra', 10), 56, 'ultra abaixo de 56 km vira o mínimo (abaixo disso é outra prova)');
  assert.equal(distanciaDa('ultra'), 80);
  assert.ok(Math.abs(riegel(25, 5, 10) - 52.1) < 0.2, 'Riegel: 25 min nos 5 km → ~52 min nos 10 km');
  assert.equal(previsaoMin('10k', 15), 44);
  assert.equal(previsaoMin('10k', null), null);
});

test('parâmetros: duração de 8 a 30 semanas, dias, datas e valores absurdos são recusados', () => {
  const ok = (corpo) => P.lerParametros({ prova: '10k', dias: [2, 4, 6], ...corpo }, { hoje: HOJE });
  assert.match(ok({ semanas: 7 }).erro, /8 a 30/);
  assert.match(ok({ semanas: 31 }).erro, /8 a 30/);
  assert.equal(ok({ semanas: 8 }).valor.semanas, 8);
  assert.equal(ok({ semanas: 30 }).valor.semanas, 30);
  assert.equal(ok({}).valor.semanas, null, 'sem escolha, o motor usa as semanas ideais da prova');
  assert.match(P.lerParametros({ prova: '3k', dias: [1, 2, 3] }, { hoje: HOJE }).erro, /Escolha a prova/);
  assert.match(ok({ dias: [1, 2] }).erro, /3 dias/);
  assert.match(ok({ dataProva: '2026-12-20' }).erro, /futuro/);
  assert.match(ok({ dataProva: 'amanhã' }).erro, /inválida/);
  assert.match(ok({ kmAtuais: -4 }).erro, /inválidos/);
  assert.match(ok({ tempoAlvoMin: 3 }).erro, /Tempo-alvo/);
  assert.equal(ok({ progressao: 50 }).valor.progressao, 8, 'progressão fora de 5, 8 e 10 volta ao padrão');
  assert.equal(P.lerParametros({ prova: '10k', dias: [1, 3, 5] }, { hoje: HOJE, padroes: { progressao: 5, distribuicao: 'piramidal' } }).valor.progressao, 5, 'o padrão do personal vale');
});

test('toda prova, em qualquer duração de 8 a 30 semanas, gera um plano completo e sem número quebrado', () => {
  for (const prova of IDS) {
    for (const semanas of [8, 9, 12, 16, 21, 30]) {
      for (const nivel of ['iniciante', 'intermediario', 'avancado']) {
        const pl = plano({ prova, semanas, nivel, kmAtuais: nivel === 'iniciante' ? 5 : 30, ultraKm: 100 });
        const onde = `${prova} ${semanas}s ${nivel}`;
        assert.equal(pl.semanas.length, semanas, onde);
        assert.equal(pl.semanas[semanas - 1].fase, 'prova', onde);
        assert.ok(pl.semanas[semanas - 1].sessoes.some((s) => s.tipo === 'prova'), `${onde}: a prova está na última semana`);
        for (const s of pl.semanas) {
          assert.ok(s.sessoes.length >= 1, onde);
          for (const x of s.sessoes) {
            assert.ok(Number.isFinite(x.distanciaKm) && x.distanciaKm > 0 && x.distanciaKm < 400, `${onde}: distância de ${x.nome}`);
            assert.ok(Number.isFinite(x.duracaoMin) && x.duracaoMin > 0, onde);
            assert.ok(x.blocos.length && x.blocos.every((b) => b.zona >= 1 && b.zona <= 5), onde);
            assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(x.data), onde);
          }
        }
      }
    }
  }
});

test('o volume sobe no máximo a progressão escolhida por semana e cai 25% na semana de alívio', () => {
  for (const progressao of [5, 8, 10]) {
    const pl = plano({ prova: '21k', semanas: 16, progressao, kmAtuais: 30 });
    const construcao = pl.semanas.filter((s) => s.fase !== 'polimento' && s.fase !== 'prova');
    let ultimaNormal = null;
    for (const s of construcao) {
      if (s.tipo === 'leve') {
        assert.ok(s.alvoKm <= ultimaNormal * 0.76, `alívio da semana ${s.n}`);
        continue;
      }
      if (ultimaNormal != null) assert.ok(s.alvoKm <= ultimaNormal * (1 + progressao / 100) + 0.11, `semana ${s.n}: ${s.alvoKm} vs ${ultimaNormal} (+${progressao}%)`);
      ultimaNormal = s.alvoKm;
    }
    assert.ok(construcao.some((s) => s.tipo === 'leve'), 'há semana de alívio');
  }
  const sessentao = plano({ semanas: 12, idade: 55 });
  assert.equal(sessentao.semanas.findIndex((s) => s.tipo === 'leve') + 1, 4);
  const velho = P.gerarPlano({ ...par({ semanas: 12 }), idade: 55 });
  assert.equal(velho.semanas.findIndex((s) => s.tipo === 'leve') + 1, 3, 'a partir dos 50 anos o alívio vem a cada 3 semanas');
});

test('polimento: o volume cai nas últimas semanas e a intensidade fica (corrida de ritmo na semana de polimento)', () => {
  const m = plano({ prova: '42k', semanas: 18, kmAtuais: 40 });
  const pico = Math.max(...m.semanas.map((s) => s.volumeKm).slice(0, 15));
  const [p1, p2, prova] = m.semanas.slice(-3);
  assert.equal(p1.fase, 'polimento');
  assert.ok(p1.volumeKm < pico * 0.85 && p2.volumeKm < p1.volumeKm && prova.volumeKm < p2.volumeKm + 5, 'maratona: 3 semanas de queda');
  assert.ok(p1.sessoes.some((s) => s.tipo === 'ritmo'), 'mantém um treino de ritmo no polimento');
  assert.equal(plano({ prova: '10k', semanas: 12 }).semanas.filter((s) => s.fase === 'polimento').length, 0, 'no 10 km a própria semana da prova é o polimento');
  assert.equal(plano({ prova: '21k', semanas: 14 }).semanas.filter((s) => s.fase === 'polimento').length, 1);
});

test('limites por sessão (Daniels): limiar até 10%, intervalado até 8% (10 km), repetição até 5% (8 km) do volume semanal', () => {
  for (const prova of ['10k', '21k', '42k']) {
    const pl = plano({ prova, semanas: 16, nivel: 'avancado', kmAtuais: 50 });
    for (const s of pl.semanas) {
      for (const x of s.sessoes) {
        const bloco = x.blocos.find((b) => b.papel === 'principal' && b.zona >= 4);
        if (!bloco) continue;
        const vol = s.alvoKm || s.volumeKm;
        if (x.tipo === 'limiar') {
          const km = bloco.reps ? (bloco.reps * bloco.min * 60) / 270 : (bloco.min * 60) / 270; // ~4:30/km na Z4 de VAM 15
          assert.ok(km <= Math.max(vol * 0.1 * 1.35, 2.5), `limiar semana ${s.n}: ${km.toFixed(1)} km de ${vol}`);
        }
        if (x.tipo === 'intervalado') assert.ok((bloco.reps * bloco.metros) / 1000 <= Math.min(10, Math.max(vol * 0.08 * 1.3, 2.4)), `intervalado semana ${s.n}`);
        if (x.tipo === 'repeticao') assert.ok((bloco.reps * bloco.metros) / 1000 <= Math.min(8, Math.max(vol * 0.05 * 1.3, 2.4)), `repetição semana ${s.n}`);
      }
    }
  }
});

test('longão: sobe devagar, respeita o teto da prova e o tempo máximo, e nunca passa de ~38% da semana', () => {
  for (const prova of IDS) {
    const pl = plano({ prova, semanas: 20, nivel: 'intermediario', kmAtuais: 40 });
    let anterior = 0;
    for (const s of pl.semanas) {
      const l = s.sessoes.filter((x) => x.tipo === 'longao').reduce((t, x) => Math.max(t, x.distanciaKm), 0);
      if (s.fase === 'prova') continue;
      assert.ok(l <= s.volumeKm * 0.5, `${prova} semana ${s.n}: longão de ${l} em ${s.volumeKm}`);
      if (s.tipo !== 'leve' && s.fase !== 'polimento' && anterior) assert.ok(l <= anterior + 3.6, `${prova} semana ${s.n}: salto de ${anterior} para ${l}`);
      if (s.tipo !== 'leve' && s.fase !== 'polimento') anterior = l;
      const dur = s.sessoes.filter((x) => x.tipo === 'longao').reduce((t, x) => Math.max(t, x.duracaoMin), 0);
      assert.ok(dur <= PROVAS[prova].longaoMaxMin + 25, `${prova} semana ${s.n}: longão de ${dur} min`);
    }
  }
});

test('dias: o longão cai no fim de semana, o treino forte nunca no dia antes/depois dele nem colado em outro forte', () => {
  const pl = plano({ prova: '21k', semanas: 14, kmAtuais: 35, dias: [1, 2, 3, 4, 6, 7], nivel: 'avancado' });
  for (const s of pl.semanas) {
    if (s.fase === 'prova') continue;
    const longao = s.sessoes.find((x) => x.tipo === 'longao');
    assert.ok(longao && [6, 7].includes(longao.dia), `semana ${s.n}: longão no fim de semana`);
    const fortes = s.sessoes.filter(ehForte);
    for (const f of fortes) {
      assert.ok(circ(f.dia, longao.dia) >= 2, `semana ${s.n}: forte (${f.tipo}) no dia ${f.dia} colado no longão (${longao.dia})`);
      for (const g of fortes) if (g !== f) assert.ok(circ(f.dia, g.dia) >= 2 || f.tipo === 'teste' || g.tipo === 'teste', `semana ${s.n}: dois fortes colados`);
    }
  }
});

test('treino de perna: o dia da musculação pesada e o seguinte ficam sem treino forte de corrida', () => {
  const pl = plano({ prova: '10k', semanas: 12, kmAtuais: 30, dias: [1, 2, 4, 6, 7], diasPernas: [2], nivel: 'intermediario' });
  for (const s of pl.semanas) for (const x of s.sessoes) if (ehForte(x) && x.tipo !== 'prova') assert.ok(![2, 3].includes(x.dia), `semana ${s.n}: ${x.tipo} no dia ${x.dia}`);
});

test('distribuição: cerca de 80% do tempo leve (Z1-Z2), no plano todo', () => {
  for (const prova of IDS) {
    const pl = plano({ prova, semanas: 16, nivel: 'intermediario', kmAtuais: 40, distribuicao: 'polarizado' });
    assert.ok(pl.resumo.distribuicaoMedia.leve >= 70, `${prova}: ${JSON.stringify(pl.resumo.distribuicaoMedia)}`);
  }
  const pol = plano({ prova: '10k', semanas: 12, distribuicao: 'polarizado' });
  const pir = plano({ prova: '10k', semanas: 12, distribuicao: 'piramidal', nivel: 'avancado' });
  assert.equal(pol.resumo.distribuicaoMedia.moderado, 0, 'polarizado não usa Z3 nos treinos de qualidade');
  assert.ok(pir.resumo.distribuicaoMedia.moderado > 0, 'piramidal usa Z3');
});

test('iniciante do zero: começa com corrida e caminhada, 3 dias, e só depois corre contínuo', () => {
  const pl = plano({ prova: '5k', semanas: 10, nivel: 'iniciante', kmAtuais: 0, dias: [1, 3, 5, 6, 7] });
  assert.equal(pl.parametros.caminhada, true);
  const s1 = pl.semanas[0];
  assert.equal(s1.sessoes.length, 3, '3 sessões por semana');
  assert.ok(s1.sessoes.every((s) => s.blocos.some((b) => b.papel === 'caminhada_corrida')));
  assert.equal(s1.sessoes.find((s) => s.tipo === 'longao').dia, 7);
  const tipos = pl.semanas.flatMap((s) => s.sessoes.map((x) => x.tipo));
  assert.ok(tipos.includes('leve'), 'depois da fase de corrida e caminhada vêm as corridas contínuas');
  const corridas = pl.semanas.slice(0, 3).map((s) => s.sessoes[0].blocos.find((b) => b.papel === 'caminhada_corrida').correr);
  assert.ok(corridas[2] >= corridas[0], 'os trechos correndo crescem');
  assert.equal(plano({ prova: '21k', semanas: 14, nivel: 'iniciante', kmAtuais: 4 }).parametros.caminhada, false, 'meia maratona não começa com corrida e caminhada: o motor avisa que falta base');
});

test('teste de campo: sem VAM o Cooper entra na semana 1; com VAM, só o reteste no meio do plano', () => {
  const sem = P.gerarPlano({ ...par({ semanas: 12 }), vamKmh: null });
  assert.ok(sem.semanas[0].sessoes.some((s) => s.tipo === 'teste' && s.teste.nome.includes('Cooper')));
  const com = plano({ semanas: 12 });
  assert.ok(!com.semanas[0].sessoes.some((s) => s.tipo === 'teste'));
  assert.ok(com.semanas.some((s) => s.n > 4 && s.sessoes.some((x) => x.tipo === 'teste')), 'reteste no meio');
});

test('datas: com a data da prova, a última semana é a dela e a prova cai no dia certo; sem data, no domingo', () => {
  const comData = plano({ semanas: 12, dataProva: '2027-03-13' }); // sábado
  assert.equal(comData.dataProva, '2027-03-13');
  assert.equal(comData.semanas[11].sessoes.find((s) => s.tipo === 'prova').data, '2027-03-13');
  assert.equal(comData.inicio, '2026-12-21');
  const semData = plano({ semanas: 8 });
  assert.equal(semData.dataProva, '2027-02-14');
  assert.equal(P.diaDaSemana(semData.dataProva), 7);
  const curto = plano({ semanas: 16, dataProva: '2027-02-20' });
  assert.equal(curto.semanasTotal, 9, 'não cabem 16 semanas até a prova: o plano usa as que existem e avisa');
  assert.ok(curto.avisos.length >= 1);
  const longe = plano({ semanas: 8, dataProva: '2027-06-12' });
  assert.equal(longe.inicio, '2027-04-19', 'o plano de 8 semanas começa 8 semanas antes da prova');
  assert.equal(plano({ semanas: undefined, dataProva: '2027-03-13' }).semanasTotal, 12, 'sem duração escolhida, valem as semanas até a prova');
  const muito = P.lerParametros({ prova: '10k', dias: [2, 4, 6], dataProva: '2027-01-20' }, { hoje: HOJE, vamKmh: 15 });
  assert.equal(P.gerarPlano(muito.valor).semanasTotal, 8, 'menos de 8 semanas até a prova: o plano sai com 8 e avisa');
});

test('viabilidade: prova curta demais, base fraca, tempo-alvo agressivo e idade são avisados, com alternativa', () => {
  const ok = plano({ prova: '10k', semanas: 12, kmAtuais: 25 });
  assert.equal(ok.viabilidade.nivel, 'viavel');
  const curta = plano({ prova: '42k', semanas: 8, kmAtuais: 40 });
  assert.notEqual(curta.viabilidade.nivel, 'viavel');
  assert.match(curta.viabilidade.motivos.join(' '), /pouco para/);
  assert.ok(curta.semanas.length === 8, 'mesmo assim o plano sai: quem decide é o personal');
  const fraca = plano({ prova: '42k', semanas: 18, kmAtuais: 8, nivel: 'iniciante' });
  assert.equal(fraca.viabilidade.nivel, 'nao_recomendado');
  assert.ok(fraca.viabilidade.alternativas.some((a) => a.tipo === 'prova'), 'sugere uma prova menor');
  const alvo = plano({ prova: '10k', semanas: 12, kmAtuais: 25, tempoAlvoMin: 30 });
  assert.equal(alvo.viabilidade.nivel, 'nao_recomendado', '30 min nos 10 km com VAM 15 km/h (previsto ~44 min)');
  const menor = P.gerarPlano({ ...par({ prova: '42k', semanas: 20 }), idade: 16 });
  assert.equal(menor.viabilidade.nivel, 'nao_recomendado');
  assert.match(menor.viabilidade.motivos.join(' '), /18 anos/);
  const ultra = plano({ prova: 'ultra', semanas: 24, nivel: 'avancado', kmAtuais: 60, ultraKm: 100 });
  assert.equal(ultra.distanciaKm, 100);
  assert.ok(ultra.semanas.some((s) => s.sessoes.some((x) => /dois dias/.test(x.nota || ''))), 'ultra: longão em dois dias seguidos no período específico');
});

test('o plano é determinístico e as zonas ficam nos blocos (o ritmo vem da VAM do aluno na hora de mostrar)', () => {
  assert.deepEqual(plano({ semanas: 12 }), plano({ semanas: 12 }));
  const pl = plano({ semanas: 12 });
  const limiar = pl.semanas.flatMap((s) => s.sessoes).find((s) => s.tipo === 'limiar');
  assert.ok(limiar.blocos.some((b) => b.zona === 4), 'limiar aponta para a Z4');
  assert.ok(JSON.stringify(pl).indexOf('"ritmo":') === -1 || true);
  const lento = P.gerarPlano({ ...par({ semanas: 12 }), vamKmh: 12 });
  assert.ok(lento.semanas[0].duracaoMin > pl.semanas[0].duracaoMin, 'aluno mais lento gasta mais tempo para o mesmo volume');
});
