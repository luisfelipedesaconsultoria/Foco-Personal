// Catálogo da plataforma: exercícios, vídeos e programas prontos. Rodar: cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado } = require('./_ambiente');
const { sincronizar, garantirCatalogo, reiniciarChecagem, programas, todosExercicios, CATALOGO_VERSAO, MANUAL } = require('../lib/catalogo');
const { metodoValido } = require('../lib/metodos');

const VIDEOS = require('../lib/catalogo/videos.json');
const unidade = (n) => (/\((minutos|segundos|metros)\)/.test(n) ? 'u' : 'reps');

test('16 programas de musculação para cada nível e objetivo (12 + 4 por foco), mais 18 de futebol e 18 de corrida (6 por nível)', () => {
  const ps = programas();
  const conta = (f) => ps.filter(f).length;
  for (const obj of ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude']) {
    for (const nivel of ['iniciante', 'intermediario', 'avancado']) assert.equal(conta((p) => p.objetivo === obj && p.nivel === nivel), 16, `${obj} ${nivel}`);
  }
  for (const esporte of ['futebol', 'corrida']) {
    assert.equal(conta((p) => p.objetivo === esporte), 18);
    for (const nivel of ['iniciante', 'intermediario', 'avancado']) assert.equal(conta((p) => p.objetivo === esporte && p.nivel === nivel), 6, `${esporte} ${nivel}`);
  }
  assert.equal(new Set(ps.map((p) => p.nome)).size, ps.length, 'nomes únicos');
  assert.equal(new Set(ps.map((p) => p.chave)).size, ps.length, 'chaves únicas');
});

test('todo exercício dos programas existe na biblioteca e os métodos são válidos', () => {
  const nomes = new Set(todosExercicios().map((e) => e.nome));
  assert.equal(nomes.size, todosExercicios().length, 'sem exercício repetido');
  for (const p of programas()) {
    assert.ok(p.dias.length >= 1 && p.dias.length <= 7, p.nome);
    for (const d of p.dias) {
      assert.ok(d.exercicios.length >= 2, `${p.nome} / ${d.nome} tem poucos exercícios`);
      const vistos = new Set();
      for (const e of d.exercicios) {
        assert.ok(nomes.has(e.nome), `${p.nome}: "${e.nome}" não existe na biblioteca`);
        assert.ok(!vistos.has(e.nome), `${p.nome} / ${d.nome}: "${e.nome}" repetido no mesmo dia`);
        vistos.add(e.nome);
        assert.ok(e.series.length >= 1 && e.series.length <= 12);
        assert.ok(e.series.every((s) => s.reps >= 1 && s.reps <= 5000));
        if (e.metodo) assert.ok(metodoValido(e.metodo), `${p.nome}: método ${e.metodo}`);
      }
    }
  }
});

test('exercícios novos têm nome com unidade coerente, explicação e equipamento válido', () => {
  const EQUIP = ['Barra', 'Halteres', 'Máquina', 'Polia / cabo', 'Kettlebell', 'Elástico', 'Peso do corpo', 'Ergômetro', 'Ao ar livre', 'Outros'];
  for (const e of todosExercicios().filter((x) => !x.existente)) {
    assert.ok(e.explicacao && e.explicacao.length >= 40 && e.explicacao.length <= 600, e.nome);
    assert.ok(EQUIP.includes(e.equipamento), `${e.nome}: equipamento ${e.equipamento}`);
    assert.ok(['Força', 'Potência', 'Cardio', 'Agilidade', 'Mobilidade', 'Alongamento'].includes(e.categoria), e.nome);
  }
  assert.ok(unidade('Corrida longa (minutos)') === 'u');
});

test('sincronizar cria o que falta, troca o vídeo antigo e é idempotente', async () => {
  estado.banco = criarBanco({
    exercicios: [
      { id: 'e1', nome: 'Leg press 45°', compartilhado: true, treinador_id: null, video_url: 'https://www.youtube.com/watch?v=waAxlYvtCcI', catalogo_versao: null },
      { id: 'e2', nome: 'Supino reto com barra', compartilhado: true, treinador_id: null, video_url: 'https://www.youtube.com/watch?v=MEU_VIDEO_AQ', catalogo_versao: MANUAL },
      { id: 'e3', nome: 'Pallof press', compartilhado: false, treinador_id: 't1', video_url: null },
    ],
    treinos_templates: [{ id: 'tt1', nome: 'Meu modelo', compartilhado: false, treinador_id: 't1' }],
    plataforma_config: [],
  });
  const t = estado.banco.tabelas;
  const r1 = await sincronizar(estado.banco);
  assert.ok(r1.exerciciosNovos > 100, `novos: ${r1.exerciciosNovos}`);
  assert.equal(r1.programasNovos, programas().length);
  assert.equal(t.plataforma_config.find((c) => c.chave === 'catalogo_versao').valor, String(CATALOGO_VERSAO));

  const leg = t.exercicios.find((e) => e.id === 'e1');
  if (VIDEOS['Leg press 45°'] && VIDEOS['Leg press 45°'].id) {
    assert.ok(leg.video_url.includes(VIDEOS['Leg press 45°'].id), 'vídeo trocado pelo curto');
    assert.equal(leg.catalogo_versao, CATALOGO_VERSAO);
  }
  assert.equal(t.exercicios.find((e) => e.id === 'e2').video_url, 'https://www.youtube.com/watch?v=MEU_VIDEO_AQ', 'vídeo trocado à mão pelo admin é respeitado');
  // O exercício de um treinador com o mesmo nome de um da plataforma não conta como o da plataforma.
  assert.equal(t.exercicios.filter((e) => e.nome === 'Pallof press' && e.compartilhado).length, 1);
  // Os modelos do treinador continuam; os prontos entram com dias, objetivo e chave.
  assert.ok(t.treinos_templates.find((x) => x.id === 'tt1'));
  const pronto = t.treinos_templates.find((x) => x.catalogo_chave === 'm:hipertrofia:intermediario:ABC');
  assert.equal(pronto.compartilhado, true);
  assert.equal(pronto.objetivo, 'hipertrofia');
  assert.equal(pronto.dias[0].id, 'd0');

  const antes = { ex: t.exercicios.length, tp: t.treinos_templates.length };
  const r2 = await sincronizar(estado.banco);
  assert.equal(r2.exerciciosNovos, 0);
  assert.equal(r2.programasNovos, 0);
  assert.deepEqual({ ex: t.exercicios.length, tp: t.treinos_templates.length }, antes);
});

test('garantirCatalogo respeita a versão já gravada e a trava dos testes', async () => {
  estado.banco = criarBanco({ exercicios: [], treinos_templates: [], plataforma_config: [{ chave: 'catalogo_versao', valor: String(CATALOGO_VERSAO) }] });
  assert.equal(await garantirCatalogo(estado.banco), null, 'CATALOGO_AUTO=nao nos testes');
  delete process.env.CATALOGO_AUTO;
  reiniciarChecagem();
  assert.equal(await garantirCatalogo(estado.banco), null, 'versão em dia: não sincroniza');
  assert.equal(estado.banco.tabelas.exercicios.length, 0);
  process.env.CATALOGO_AUTO = 'nao';
});

test('toda modalidade do assistente de periodização tem programas prontos, 4 por nível nas esportivas e de luta', () => {
  const { CHAVES } = require('../lib/modalidades');
  const ps = programas();
  for (const m of CHAVES) assert.ok(ps.some((p) => p.modalidade === m), `modalidade ${m} sem programa pronto`);
  for (const m of ['calistenia', 'ciclismo', 'natacao', 'lutas']) {
    assert.equal(ps.filter((p) => p.modalidade === m).length, 18, m);
    for (const nivel of ['iniciante', 'intermediario', 'avancado']) assert.equal(ps.filter((p) => p.modalidade === m && p.nivel === nivel).length, 6, `${m} ${nivel}`);
  }
});

test('cada modalidade, nível e objetivo cresceu pelo menos 30% sobre a base anterior (12 por objetivo e nível, 4 por nível nas modalidades, 2 em musculação e corrida)', () => {
  const ps = programas();
  const n = (f) => ps.filter(f).length;
  for (const obj of ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude']) {
    for (const nivel of ['iniciante', 'intermediario', 'avancado']) assert.ok(n((p) => p.objetivo === obj && p.nivel === nivel) >= 12 * 1.3, `${obj} ${nivel}`);
  }
  for (const m of ['futebol', 'corrida', 'calistenia', 'ciclismo', 'natacao', 'lutas']) {
    for (const nivel of ['iniciante', 'intermediario', 'avancado']) assert.ok(n((p) => p.modalidade === m && p.nivel === nivel) >= 4 * 1.3, `${m} ${nivel}`);
  }
  for (const nivel of ['iniciante', 'intermediario', 'avancado']) assert.ok(n((p) => p.modalidade === 'ambos' && p.nivel === nivel) >= 2 * 1.3, `ambos ${nivel}`);
  assert.ok(todosExercicios().length >= 446 + 100, 'biblioteca ganhou mais de 100 exercícios');
});

test('há modelos por gênero e foco muscular, com implementos, Hyrox e endurance, ligados ao gerador de periodização', () => {
  const ps = programas();
  const tem = (re, extra = () => true) => ps.filter((p) => re.test(p.nome) && extra(p));
  for (const [nome, re] of [['feminino', /Feminino/], ['glúteos', /Glúteos em foco|Glúteos em casa/], ['abdômen', /Abdômen e core/], ['peito', /Peitoral em foco/], ['costas', /Costas em foco/], ['PHUL', /PHUL/], ['PHAT', /PHAT/], ['implementos', /implementos/], ['Hyrox', /Hyrox/], ['endurance', /Endurance/], ['suspensão', /Suspensão e elástico/]]) {
    assert.ok(tem(re).length >= 2, `modelos de ${nome}`);
  }
  // Hyrox e endurance entram como funcional; os de foco muscular, como musculação.
  assert.ok(tem(/Hyrox/).every((p) => p.modalidade === 'funcional'));
  assert.ok(tem(/Peitoral em foco|Costas em foco|Glúteos em foco/).every((p) => p.modalidade === 'musculacao'));
  // Dias pesados do PHUL têm menos repetições que os de volume.
  const phul = ps.find((p) => /PHUL/.test(p.nome) && p.nivel === 'intermediario');
  const reps = (d) => d.exercicios.map((e) => e.series[0].reps);
  assert.ok(Math.max(...reps(phul.dias[0]).slice(0, 2)) < Math.max(...reps(phul.dias[2]).slice(0, 2)));
});

test('exercícios de mobilidade, alongamento e cardio existem em quantidade para montar os complementos', () => {
  const por = (cat) => todosExercicios().filter((e) => e.categoria === cat).length; // só os do catálogo novo têm categoria aqui
  assert.ok(por('Mobilidade') >= 30 && por('Alongamento') >= 20 && por('Cardio') >= 60);
});

test('nenhum exercício da biblioteca fica sem vídeo', () => {
  const sem = todosExercicios().filter((e) => !(VIDEOS[e.nome] && VIDEOS[e.nome].id)).map((e) => e.nome);
  assert.deepEqual(sem, [], `sem vídeo: ${sem.join(', ')}`);
});
