// Públicos específicos: crianças e jovens, idosos, atletas (performance) e concursos (TAF).
// Modalidades novas, 3 programas por nível em cada uma, modelos de periodização próprios e as regras de segurança deles.
// Rodar: cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const { programas } = require('../lib/catalogo');
const { CHAVES, nomeDa } = require('../lib/modalidades');
const P = require('../lib/periodizacao');

const PUBLICOS = ['jovens', 'idosos', 'performance', 'taf'];
const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const PS = programas();
const semAcento = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

test('as quatro modalidades novas existem, com nome', () => {
  for (const m of PUBLICOS) {
    assert.ok(CHAVES.includes(m), m);
    assert.ok(nomeDa(m), `${m} sem nome`);
  }
});

test('cada público tem 3 programas prontos por nível, com objetivo igual à modalidade', () => {
  for (const m of PUBLICOS) {
    for (const nivel of NIVEIS) {
      const ps = PS.filter((p) => p.modalidade === m && p.nivel === nivel);
      assert.ok(ps.length >= 3, `${m} ${nivel}: ${ps.length}`);
      for (const p of ps) assert.equal(p.objetivo, m);
    }
    assert.ok(new Set(PS.filter((p) => p.modalidade === m).map((p) => p.dias.length)).size >= 2, `${m}: variedade de dias por semana`);
  }
});

test('idosos: nenhum programa tem salto, impacto, corrida, burpee, sprint ou rotação forçada', () => {
  const PROIBIDO = /salto|pliometr|burpee|hiit|sprint|tiro|russian|corrida|pogo|terra|dragon|drop/;
  for (const p of PS.filter((x) => x.modalidade === 'idosos')) {
    assert.match(p.nome, /^Idosos:/);
    for (const d of p.dias) for (const e of d.exercicios) assert.doesNotMatch(semAcento(e.nome), PROIBIDO, `${p.nome}: ${e.nome}`);
  }
});

test('jovens: sem métodos de falha ou de intensidade extrema', () => {
  const OK = new Set([undefined, null, 'unilateral', 'isometria', 'explosivo', 'tiro', 'continuo', 'intervalado', 'circuito']);
  for (const p of PS.filter((x) => x.modalidade === 'jovens')) {
    assert.match(p.nome, /^Jovens/);
    for (const d of p.dias) for (const e of d.exercicios) assert.ok(OK.has(e.metodo), `${p.nome}: ${e.nome} método ${e.metodo}`);
  }
});

test('os cinco modelos novos geram exatamente o número de semanas pedido, de 3 a 16', () => {
  const novos = ['jovens_desenvolvimento', 'idosos_forca_potencia', 'performance_macrociclo', 'performance_potencia', 'taf_preparacao'];
  for (const chave of novos) {
    assert.ok(P.MODELOS[chave], chave);
    assert.equal(P.MODELOS[chave].familia, 'Públicos e provas');
    for (let n = 3; n <= 16; n++) {
      const s = P.gerarSemanas(chave, n);
      assert.equal(s.length, n, `${chave} com ${n} semanas`);
      for (const w of s) assert.ok(w.reps && w.reps[0] <= w.reps[1] && w.rir >= 0 && w.rir <= 5, `${chave} semana ${w.n}`);
    }
  }
});

test('o macrociclo do atleta passa pelas cinco fases e o TAF termina em afinação e semana da prova', () => {
  const nomes = P.gerarSemanas('performance_macrociclo', 16).map((s) => s.nome).join('|');
  for (const f of ['Geral', 'Específica', 'Pré-competitiva', 'Competitiva', 'Transição']) assert.match(nomes, new RegExp(f));
  const taf = P.gerarSemanas('taf_preparacao', 12);
  assert.equal(taf[taf.length - 1].nome, 'Semana da prova');
  assert.equal(taf[taf.length - 2].nome, 'Afinação');
  assert.ok(taf.some((s) => s.nome === 'Semana de simulado' && s.tipo === 'pico'));
  assert.ok(taf[taf.length - 1].series < 0, 'polimento: menos volume');
});

test('crianças e idosos: o esforço, as repetições e o volume têm limite que as variáveis do personal não passam', () => {
  const pedido = { esforco: 'intenso', reps: 'forca', volume: 'mais', leve: 0 };
  const j = P.gerarCiclo('jovens_desenvolvimento', 12, pedido);
  assert.ok(j.semanas.every((s) => s.rir >= 2 && s.series <= 1 && s.reps[0] >= 8 - 0), 'jovens');
  assert.ok(j.avisos.some((a) => /limite de segurança/.test(a)), 'avisa que o pedido foi limitado');
  const i = P.gerarCiclo('idosos_forca_potencia', 12, pedido);
  assert.ok(i.semanas.every((s) => s.rir >= 3 && s.series <= 1 && s.reps[0] >= 6), 'idosos');
  // Sem pedido fora do limite, não há aviso.
  assert.deepEqual(P.gerarCiclo('jovens_desenvolvimento', 8).avisos, []);
  // Os outros modelos continuam obedecendo ao personal.
  const l = P.gerarCiclo('linear_classica', 9, pedido);
  assert.ok(l.semanas.some((s) => s.rir === 0 || s.reps[0] <= 3));
});

test('recomendação: cada público recebe o modelo dele, e adulto comum não vê modelo de público como alternativa', () => {
  assert.equal(P.recomendarModelo({ modalidade: 'taf', nivel: 'iniciante', dias: 4 }).modelo, 'taf_preparacao');
  assert.equal(P.recomendarModelo({ modalidade: 'jovens', nivel: 'avancado', dias: 3 }).modelo, 'jovens_desenvolvimento');
  assert.equal(P.recomendarModelo({ nivel: 'avancado', dias: 4, objetivo: 'forca', idade: 15 }).modelo, 'jovens_desenvolvimento', 'menor de 18 anos');
  assert.equal(P.recomendarModelo({ modalidade: 'idosos', nivel: 'iniciante', dias: 2 }).modelo, 'saude_longevidade');
  assert.equal(P.recomendarModelo({ modalidade: 'idosos', nivel: 'intermediario', dias: 3 }).modelo, 'idosos_forca_potencia');
  assert.equal(P.recomendarModelo({ modalidade: 'performance', nivel: 'avancado', dias: 4, objetivo: 'forca' }).modelo, 'performance_potencia');
  assert.equal(P.recomendarModelo({ modalidade: 'performance', nivel: 'intermediario', dias: 4, objetivo: 'condicionamento' }).modelo, 'performance_macrociclo');
  assert.equal(P.recomendarModelo({ modalidade: 'taf', nivel: 'intermediario', dias: 4, pausa: true }).modelo, 'retorno', 'pausa vem antes');
  const adulto = P.recomendarModelo({ modalidade: 'musculacao', nivel: 'avancado', dias: 4, objetivo: 'forca' });
  for (const a of adulto.alternativas) assert.notEqual(P.MODELOS[a].familia, 'Públicos e provas', a);
  const atleta = P.recomendarModelo({ modalidade: 'performance', nivel: 'avancado', dias: 4, objetivo: 'forca' });
  assert.ok(atleta.alternativas.includes('performance_macrociclo'));
});

test('o ranqueador mostra o programa do público certo e esconde dos demais', () => {
  const MODELOS = PS.map((p, i) => ({ id: `t${i}`, nome: p.nome, nivel: p.nivel, objetivo: p.objetivo, modalidade: p.modalidade, dias: p.dias }));
  const topo = (perfil) => P.rankearTreinos(MODELOS, perfil).map((t) => t.nome);
  assert.match(topo({ modalidade: 'idosos', nivel: 'iniciante', dias: 2, objetivo: 'idosos' })[0], /^Idosos:/);
  assert.match(topo({ modalidade: 'musculacao', nivel: 'iniciante', dias: 3, objetivo: 'saude', idade: 70 })[0], /maturidade|osteoporose|^Idosos:/i);
  assert.match(topo({ modalidade: 'jovens', nivel: 'intermediario', dias: 3, objetivo: 'jovens' })[0], /^Jovens/);
  assert.match(topo({ modalidade: 'taf', nivel: 'intermediario', dias: 4, objetivo: 'taf' })[0], /TAF/);
  assert.match(topo({ modalidade: 'performance', nivel: 'avancado', dias: 4, objetivo: 'performance' })[0], /^Atleta:/);
  for (const t of topo({ modalidade: 'musculacao', nivel: 'iniciante', dias: 3, objetivo: 'hipertrofia', idade: 30 })) assert.doesNotMatch(t, /^(Idosos|Jovens)/, t);
});
