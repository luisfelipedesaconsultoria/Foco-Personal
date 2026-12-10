// Mobilidade, alongamento e cardio: o que o sistema sugere ao personal e como entram no treino.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const C = require('../lib/complementos');
const atribuidos = require('../api/treinos-atribuidos');
const periodizacoes = require('../api/periodizacoes');
const P = require('../lib/periodizacao');
const { MODALIDADES } = require('../lib/modalidades');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `uid-${id}` });
const ex = (id, nome, categoria, grupo, equipamento = 'Peso do corpo', video = `https://www.youtube.com/watch?v=${id.padEnd(11, 'x').slice(0, 11)}`) => ({ id, treinador_id: null, compartilhado: true, nome, categoria, grupo_muscular: grupo, equipamento, video_url: video });
const BIBLIOTECA = [
  ex('e1', 'Supino reto com barra', 'Força', 'Peito', 'Barra'),
  ex('e2', 'Agachamento livre', 'Força', 'Pernas', 'Barra'),
  ex('m1', 'Círculos de braço (arm circles)', 'Mobilidade', 'Ombros'),
  ex('m2', 'Deslizamento na parede (wall slide)', 'Mobilidade', 'Ombros'),
  ex('m3', 'Rotação torácica (livro aberto)', 'Mobilidade', 'Coluna'),
  ex('m4', 'Mobilidade de quadril (90/90)', 'Mobilidade', 'Quadril'),
  ex('m5', 'Mobilidade de tornozelo', 'Mobilidade', 'Tornozelos'),
  ex('m6', 'Gato-camelo', 'Mobilidade', 'Coluna'),
  ex('m7', 'Alongamento de peitoral na parede', 'Mobilidade', 'Peito'),
  ex('a1', 'Alongamento de peitoral no batente da porta (segundos)', 'Alongamento', 'Peito'),
  ex('a2', 'Alongamento de bíceps na parede (segundos)', 'Alongamento', 'Bíceps'),
  ex('a3', 'Alongamento de posterior de coxa em pé (segundos)', 'Alongamento', 'Posterior de coxa'),
  ex('a4', 'Alongamento do pombo (segundos)', 'Alongamento', 'Glúteos'),
  ex('c1', 'Bicicleta ergométrica (minutos)', 'Cardio', 'Cardio', 'Ergômetro'),
  ex('c2', 'Esteira: caminhada inclinada (minutos)', 'Cardio', 'Cardio', 'Ergômetro'),
  ex('c3', 'Marcha no lugar (minutos)', 'Cardio', 'Corpo todo'),
  ex('c4', 'Caminhada ao ar livre (minutos)', 'Cardio', 'Cardio'),
];
const dias = () => [
  { id: 'd0', nome: 'A · Peito', exercicios: [{ nome: 'Supino reto com barra', series: [{ reps: 10, carga: 40 }] }] },
  { id: 'd1', nome: 'B · Pernas', exercicios: [{ nome: 'Agachamento livre', series: [{ reps: 10, carga: 60 }] }] },
];
const tipos = (d, t) => d.exercicios.filter((l) => l.tipoComplemento === t).map((l) => l.nome);

// ---------- o que sugerir ----------

test('sugestão: emagrecimento pede cardio depois; cardio vem com o porquê', () => {
  const s = C.sugerirComplementos({ objetivo: 'emagrecimento', nivel: 'iniciante' });
  assert.equal(s.cardio, 'depois');
  assert.equal(s.cardioMin, 15);
  assert.match(s.motivos.cardio, /Emagrecimento/);
  assert.equal(s.mobilidade, true);
});

test('sugestão: hipertrofia sem cuidados não força cardio nem alongamento', () => {
  const s = C.sugerirComplementos({ objetivo: 'hipertrofia', nivel: 'intermediario', idade: 30 });
  assert.equal(s.cardio, null);
  assert.equal(s.alongamento, null);
  assert.equal(s.mobilidade, true);
});

test('sugestão: cuidado marcado e dor relatada viram região e alongamento ao final', () => {
  const s = C.sugerirComplementos({ objetivo: 'hipertrofia', nivel: 'intermediario', restricoes: ['joelho'], dores: ['dor no ombro direito'] });
  assert.deepEqual(s.regioes.sort(), ['joelho', 'ombro']);
  assert.equal(s.alongamento, 'depois');
  assert.match(s.motivos.mobilidade, /joelho e ombro|ombro e joelho/);
  assert.match(s.motivos.mobilidade, /relatou dor/);
});

test('sugestão: 50+, pausa e esporte também pedem alongamento; futebol aquece com cardio antes', () => {
  assert.equal(C.sugerirComplementos({ objetivo: 'hipertrofia', idade: 55 }).alongamento, 'depois');
  assert.equal(C.sugerirComplementos({ objetivo: 'forca', pausa: true }).alongamento, 'depois');
  const f = C.sugerirComplementos({ objetivo: 'condicionamento', modalidade: 'futebol' });
  assert.equal(f.alongamento, 'depois');
});

test('o texto da dor vira a região certa', () => {
  assert.deepEqual(C.regioesDoTexto('Dor no joelho esquerdo e na lombar').sort(), ['joelho', 'lombar']);
  assert.deepEqual(C.regioesDoTexto('cervical'), ['pescoco']);
  assert.deepEqual(C.regioesDoTexto('nada a ver'), []);
});

// ---------- montar ----------

test('mobilidade vai antes, escolhida pelo que o dia trabalha; vem com vídeo e marcada', () => {
  const r = C.aplicarComplementos(dias(), { mobilidade: true }, BIBLIOTECA);
  const peito = r[0];
  const mob = tipos(peito, 'mobilidade');
  assert.equal(mob.length, 3);
  assert.ok(mob.some((n) => /braço|parede|torácica/i.test(n)), 'dia de peito prepara ombro e coluna');
  assert.ok(!mob.some((n) => /^Alongamento/.test(n)), 'alongamento não entra como mobilidade');
  assert.equal(peito.exercicios[0].tipoComplemento, 'mobilidade');
  assert.equal(peito.exercicios[mob.length].nome, 'Supino reto com barra', 'o treino vem depois da mobilidade');
  for (const l of peito.exercicios.filter((x) => x.tipoComplemento)) assert.ok(l.videoUrl, `${l.nome} com vídeo`);
  const pernas = tipos(r[1], 'mobilidade');
  assert.ok(pernas.some((n) => /quadril|tornozelo/i.test(n)), 'dia de pernas prepara quadril e tornozelo');
});

test('cuidado com o ombro leva mobilidade de ombro mesmo no dia de pernas', () => {
  const r = C.aplicarComplementos(dias(), { mobilidade: true, regioes: ['ombro'] }, BIBLIOTECA);
  assert.ok(tipos(r[1], 'mobilidade').some((n) => /braço|parede/i.test(n)));
});

test('alongamento e cardio depois: cardio primeiro, alongamento por último, tempo em minutos e segundos', () => {
  const r = C.aplicarComplementos(dias(), { alongamento: 'depois', cardio: 'depois', cardioMin: 15, local: 'academia' }, BIBLIOTECA);
  const d = r[0].exercicios;
  assert.equal(d[0].nome, 'Supino reto com barra');
  assert.equal(d[1].tipoComplemento, 'cardio');
  assert.equal(d[1].nome, 'Esteira: caminhada inclinada (minutos)');
  assert.equal(d[1].series[0].reps, 15);
  assert.equal(d[d.length - 1].tipoComplemento, 'alongamento');
  assert.equal(d[d.length - 1].series[0].reps, 30);
  assert.ok(d.slice(2).every((l) => l.fase === 'pos'));
});

test('em casa o cardio é sem aparelho; cardio antes é curto', () => {
  const casa = C.aplicarComplementos(dias(), { cardio: 'antes', cardioMin: 20, local: 'casa' }, BIBLIOTECA);
  assert.equal(casa[0].exercicios[0].nome, 'Marcha no lugar (minutos)');
  assert.equal(casa[0].exercicios[0].series[0].reps, 10, 'o cardio de aquecimento não passa de 10 minutos');
  assert.equal(casa[0].exercicios[0].fase, 'pre');
});

test('refazer não duplica; sem nada marcado os complementos saem; o treino-base não muda', () => {
  const um = C.aplicarComplementos(dias(), { mobilidade: true, alongamento: 'depois', cardio: 'depois' }, BIBLIOTECA);
  const dois = C.aplicarComplementos(um, { mobilidade: true, alongamento: 'depois', cardio: 'depois' }, BIBLIOTECA);
  assert.equal(dois[0].exercicios.length, um[0].exercicios.length);
  const nenhum = C.aplicarComplementos(um, null, BIBLIOTECA);
  assert.deepEqual(nenhum[0].exercicios.map((l) => l.nome), ['Supino reto com barra']);
  assert.equal(dias()[0].exercicios.length, 1);
});

test('entrada inválida é ignorada (minutos e posição)', () => {
  assert.equal(C.lerComplementos({ cardio: 'qualquer' }), null);
  assert.equal(C.lerComplementos({ cardio: 'depois', cardioMin: 9999 }).cardioMin, 60);
  assert.equal(C.lerComplementos({ cardio: 'depois', cardioMin: 1 }).cardioMin, 5);
  assert.deepEqual(C.lerComplementos({ mobilidade: true, regioes: ['ombro', 'xxx'] }).regioes, ['ombro']);
});

// ---------- pelas telas (API) ----------

function preparar(extra = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo', regras: {} }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo', regras: {} }, { id: 'x1', treinador_id: 't2', nome: 'De outro', status: 'ativo', regras: {} }],
    exercicios: BIBLIOTECA,
    treinos_atribuidos: [],
    treino_feedbacks: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

test('atribuir com complementos: entram nos dias e o treino de hoje já vem completo', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', blocoNome: 'Meu programa', dias: dias(), complementos: { mobilidade: true, cardio: 'depois', cardioMin: 12, local: 'academia' } });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  const prog = t.treinos_atribuidos[0].programa;
  assert.ok(prog.dias[0].exercicios.some((l) => l.tipoComplemento === 'mobilidade'));
  assert.ok(prog.dias[0].exercicios.some((l) => l.tipoComplemento === 'cardio' && l.series[0].reps === 12));
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].tipoComplemento, 'mobilidade');
  assert.equal(t.treinos_atribuidos[0].bloco_nome, 'Meu programa');
});

test('atualizar o programa sem mandar complementos não mexe nos que já existem; desmarcar tira', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', blocoNome: 'P', dias: dias(), complementos: { mobilidade: true } });
  const comMob = t.treinos_atribuidos[0].programa.dias;
  await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, { alunoId: 'a1', blocoNome: 'P renomeado', dias: comMob });
  assert.equal(t.treinos_atribuidos[0].programa.dias[0].exercicios.filter((l) => l.tipoComplemento).length, 3);
  assert.equal(t.treinos_atribuidos[0].bloco_nome, 'P renomeado');
  await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, { alunoId: 'a1', blocoNome: 'P', dias: comMob, complementos: null });
  assert.equal(t.treinos_atribuidos[0].programa.dias[0].exercicios.filter((l) => l.tipoComplemento).length, 0);
});

test('renomear o programa e cada treino na atribuição', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const d = dias();
  d[0].nome = 'Peito pesado da Rebeca';
  await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', blocoNome: 'Projeto verão', dias: d });
  assert.equal(t.treinos_atribuidos[0].bloco_nome, 'Projeto verão');
  assert.equal(t.treinos_atribuidos[0].programa.dias[0].nome, 'Peito pesado da Rebeca');
});

test('rota: sugestão usa a dor relatada pelo aluno e só vê aluno do próprio personal', async () => {
  preparar({ treino_feedbacks: [{ id: 'f1', sessao_id: 's1', aluno_id: 'a1', exercicio_nome: 'Supino', dor: true, dor_local: 'ombro direito', created_at: new Date().toISOString() }] });
  estado.usuario = treinador();
  const r = await chamar(periodizacoes, 'GET', { acao: 'complementos', alunoId: 'a1', objetivo: 'hipertrofia', nivel: 'intermediario' });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.deepEqual(r.corpo.dores, ['ombro direito']);
  assert.deepEqual(r.corpo.regioes, ['ombro']);
  const alheio = await chamar(periodizacoes, 'GET', { acao: 'complementos', alunoId: 'x1' });
  assert.notEqual(alheio.codigo, 200);
});

test('catálogo traz as modalidades; a modalidade esportiva sugere preparação por fases', async () => {
  preparar();
  estado.usuario = treinador();
  const cat = await chamar(periodizacoes, 'GET', {});
  assert.equal(cat.corpo.modalidades.length, MODALIDADES.length);
  assert.ok(cat.corpo.modalidades.some((m) => m.chave === 'calistenia'));
  assert.equal(P.recomendarModelo({ objetivo: 'forca', nivel: 'intermediario', dias: 3, modalidade: 'corrida' }).modelo, 'preparacao_esportiva');
  assert.notEqual(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3, modalidade: 'musculacao' }).modelo, 'preparacao_esportiva');
  assert.notEqual(P.recomendarModelo({ objetivo: 'forca', nivel: 'iniciante', dias: 3, modalidade: 'corrida' }).modelo, 'preparacao_esportiva', 'iniciante começa mais simples');
});

test('a prescrição da semana e o treino curto ignoram mobilidade, alongamento e cardio', () => {
  const comComp = C.aplicarComplementos(dias(), { mobilidade: true, cardio: 'depois', cardioMin: 10 }, BIBLIOTECA);
  const semanas = P.gerarSemanas('volume_progressivo', 6);
  const treino = { exercicios: comComp[0].exercicios.map((l) => ({ ...l, series: l.series.map((s) => ({ ...s })) })) };
  const r = P.aplicarPrescricao(treino, { modelo: 'volume_progressivo', semanas }, { indice: 0, retorno: false }, 0);
  const mob = r.exercicios.filter((l) => l.tipoComplemento === 'mobilidade');
  assert.ok(mob.every((l, i) => l.series[0].reps === treino.exercicios[i].series[0].reps), 'mobilidade fica como está');
  const supino = r.exercicios.find((l) => l.nome === 'Supino reto com barra');
  assert.ok(supino.faixa, 'o supino continua sendo o exercício principal da semana');
  const curto = P.versaoCurta(treino);
  assert.ok(curto.exercicios.every((l) => !l.tipoComplemento));
  assert.equal(curto.exercicios[0].nome, 'Supino reto com barra');
});
