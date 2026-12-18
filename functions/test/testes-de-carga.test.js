// Testes de carga do atendimento: o que o app manda é normalizado e a sessão fica registrada no mesmo banco das cargas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizarTestes, registrarTestes, historicoTestes: historicoDosTestes, videoDoTeste } = require('../lib/sessoes');
const { caminhoValido, conferirVideo, linkParaAssistir } = require('../lib/video-teste');

test('sanitizarTestes descarta séries e exercícios inválidos e junta execução com a observação', () => {
  const r = sanitizarTestes([
    { nome: ' Supino reto ', series: [{ carga: 60, reps: 8 }, { carga: 'x', reps: 8 }, { carga: 1000, reps: 5 }, { carga: 62.5, reps: 0 }, { carga: 62.5, reps: 6 }], execucao: 4, comentario: 'amplitude ok' },
    { nome: '', series: [{ carga: 1, reps: 1 }] },
    { nome: 'Remada', series: [] },
    { nome: 'Barra fixa', series: [{ carga: 0, reps: 7 }], execucao: 9 },
  ]);
  assert.equal(r.length, 2);
  assert.deepEqual(r[0].series, [{ reps: 8, carga: 60 }, { reps: 6, carga: 62.5 }]);
  assert.equal(r[0].nome, 'Supino reto');
  assert.equal(r[0].comentario, 'Execução 4/5 · amplitude ok');
  assert.equal(r[1].comentario, null, 'execução fora de 1 a 5 não entra');
  assert.deepEqual(sanitizarTestes('lixo'), []);
});

function bancoFalso() {
  const tabelas = { treino_sessoes: [], treino_registros: [], treino_feedbacks: [] };
  const from = (nome) => ({
    insert(linhas) {
      const lista = Array.isArray(linhas) ? linhas : [linhas];
      tabelas[nome].push(...lista.map((l, i) => ({ id: `${nome}-${tabelas[nome].length + i + 1}`, ...l })));
      const q = { select: () => q, single: async () => ({ data: tabelas[nome][tabelas[nome].length - 1], error: null }), then: (ok) => ok({ error: null }) };
      return q;
    },
    delete() {
      return { eq: async (_c, v) => { tabelas[nome] = tabelas[nome].filter((l) => l.id !== v); return { error: null }; } };
    },
  });
  return { tabelas, supabase: { from } };
}

test('registrarTestes grava uma sessão já encerrada, as séries e o feedback de cada exercício', async () => {
  const { tabelas, supabase } = bancoFalso();
  const sessao = await registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Agachamento livre', series: [{ carga: 80, reps: 8 }, { carga: 80, reps: 7 }], execucao: 5 }], registradaPor: 'treinador' });
  assert.equal(sessao.status, 'concluida');
  assert.ok(sessao.encerrada_em, 'não deixa sessão aberta (travaria o treino do aluno)');
  assert.equal(sessao.registrada_por, 'treinador');
  assert.equal(sessao.series_feitas, 2);
  assert.equal(sessao.volume_kg, 1200);
  assert.equal(sessao.xp, 0);
  assert.equal(tabelas.treino_registros.length, 2);
  assert.equal(tabelas.treino_registros[0].exercicio_nome, 'Agachamento livre');
  assert.equal(tabelas.treino_feedbacks.length, 1);
  assert.equal(tabelas.treino_feedbacks[0].comentario, 'Execução 5/5');
});

test('registrarTestes sem nenhuma série válida devolve erro 400 e não grava nada', async () => {
  const { tabelas, supabase } = bancoFalso();
  await assert.rejects(() => registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Supino', series: [{ carga: 'a', reps: 1 }] }] }), (e) => e.status === 400);
  assert.equal(tabelas.treino_sessoes.length, 0);
});

// ---------------- testes físicos além da carga: valor com decimais, biblioteca e histórico ----------------

const { foraDaBiblioteca, historicoTestes } = require('../lib/sessoes');

test('sanitizarTestes guarda o valor exato (com decimais) e a unidade de testes de tempo, distância e altura', () => {
  const r = sanitizarTestes([
    { nome: 'Shuttle run 5-10-5', unidade: 's', series: [{ reps: 5, carga: 0, valor: 5.847 }, { reps: 6, carga: 0, valor: 'x' }, { reps: 5, carga: 0, valor: -2 }] },
    { nome: 'Teste de Cooper: corrida de 12 minutos (metros)', unidade: 'm<script>', series: [{ reps: 2650, carga: 0, valor: 2650 }] },
  ]);
  assert.deepEqual(r[0].series, [{ reps: 5, carga: 0, valor: 5.85 }, { reps: 6, carga: 0 }, { reps: 5, carga: 0 }], 'valor inválido não entra');
  assert.equal(r[0].unidade, 's');
  assert.equal(r[1].unidade, 'mscript', 'unidade só leva letras, números e símbolos simples');
  assert.equal(r[1].series[0].reps, 2650, 'distâncias grandes cabem');
});

test('registrarTestes leva o valor exato para extras e usa o título de testes físicos', async () => {
  const { tabelas, supabase } = bancoFalso();
  const sessao = await registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Shuttle run 5-10-5', unidade: 's', series: [{ reps: 6, carga: 0, valor: 5.85 }] }, { nome: 'Agachamento livre', series: [{ reps: 8, carga: 80 }] }], registradaPor: 'treinador' });
  assert.equal(sessao.titulo, 'Testes físicos');
  assert.deepEqual(tabelas.treino_registros[0].extras, { valor: 5.85, unidade: 's' });
  assert.equal(tabelas.treino_registros[1].extras, undefined, 'teste de carga não ganha extras');
});

test('foraDaBiblioteca aponta os exercícios que o personal ainda não tem e não trava se a consulta falhar', async () => {
  const consulta = (data, error = null) => ({ from: () => { const q = { select: () => q, in: () => q, or: async () => ({ data, error }) }; return q; } });
  assert.deepEqual(await foraDaBiblioteca(consulta([{ nome: 'Agachamento livre' }]), 't1', ['Agachamento livre', 'Exercício inventado', 'Exercício inventado']), ['Exercício inventado']);
  assert.deepEqual(await foraDaBiblioteca(consulta(null, new Error('fora do ar')), 't1', ['Qualquer']), [], 'erro na consulta não bloqueia');
  assert.deepEqual(await foraDaBiblioteca(consulta([]), 't1', []), []);
});

test('historicoTestes agrupa por teste, em ordem de data, com execução, observação e valor exato', async () => {
  const feedbacks = [
    { sessao_id: 's2', exercicio_id: 'teste-1', exercicio_nome: 'Shuttle run 5-10-5', comentario: 'Execução 4/5 · saída lenta', created_at: '2026-03-10T10:00:00Z' },
    { sessao_id: 's1', exercicio_id: 'teste-1', exercicio_nome: 'Shuttle run 5-10-5', comentario: null, created_at: '2026-01-10T10:00:00Z' },
    { sessao_id: 's1', exercicio_id: 'teste-2', exercicio_nome: 'Agachamento livre', comentario: 'Execução 5/5', created_at: '2026-01-10T10:00:00Z' },
  ];
  const registros = [
    { sessao_id: 's1', exercicio_nome: 'Shuttle run 5-10-5', serie_index: 0, reps: 6, carga: 0, extras: { valor: 6.2, unidade: 's' } },
    { sessao_id: 's2', exercicio_nome: 'Shuttle run 5-10-5', serie_index: 0, reps: 6, carga: 0, extras: { valor: 5.85, unidade: 's' } },
    { sessao_id: 's1', exercicio_nome: 'Agachamento livre', serie_index: 0, reps: 8, carga: 80, extras: null },
  ];
  const from = (tabela) => {
    const q = { select: () => q, eq: () => q, like: () => q, in: () => q, order: () => q, limit: () => q, then: (ok) => ok({ data: tabela === 'treino_feedbacks' ? feedbacks : registros, error: null }) };
    return q;
  };
  const r = await historicoTestes({ from }, 'aluno-1');
  const shuttle = r.testes.find((t) => t.nome === 'Shuttle run 5-10-5');
  assert.deepEqual(shuttle.pontos.map((p) => p.series[0].valor), [6.2, 5.85], 'do mais antigo ao mais novo');
  assert.equal(shuttle.pontos[1].execucao, 4);
  assert.equal(shuttle.pontos[1].comentario, 'saída lenta');
  assert.equal(r.testes.find((t) => t.nome === 'Agachamento livre').pontos[0].series[0].carga, 80);
  assert.equal(r.sessoes.length, 2);
  assert.equal(r.sessoes[0].id, 's2', 'sessões da mais recente para a mais antiga');
});

test('vídeo da execução: só caminho da pasta do próprio personal, e só ele fica sabendo de quais testes têm vídeo', async () => {
  const lista = sanitizarTestes([
    { nome: 'Salto vertical', series: [{ carga: 0, reps: 40 }], videoPath: 'recados/uid-1/abc.mp4' },
    { nome: 'Agachamento livre', series: [{ carga: 80, reps: 8 }], videoPath: '../videos/outro/x.mp4' },
  ]);
  assert.equal(lista[0].video, 'recados/uid-1/abc.mp4');
  assert.equal(lista[1].video, undefined, 'caminho fora do formato é descartado');
  assert.equal(caminhoValido('recados/uid-1/abc.mp4', 'uid-1'), true);
  assert.equal(caminhoValido('recados/uid-2/abc.mp4', 'uid-1'), false, 'pasta de outro personal');
  assert.equal(caminhoValido('videos/uid-1/abc.mp4', 'uid-1'), false, 'pasta de vídeos de alunos');

  const { tabelas, supabase } = bancoFalso();
  await registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Salto vertical', series: [{ carga: 0, reps: 40, valor: 40.5 }, { carga: 0, reps: 38 }], unidade: 'cm', videoPath: 'recados/uid-1/abc.mp4' }], registradaPor: 'treinador' });
  assert.equal(tabelas.treino_registros[0].extras.video, 'recados/uid-1/abc.mp4');
  assert.equal(tabelas.treino_registros[0].extras.valor, 40.5, 'o valor continua junto do vídeo');
  assert.equal(tabelas.treino_registros[1].extras, undefined, 'só a primeira série leva o caminho');

  const feedbacks = [{ sessao_id: 's1', exercicio_id: 'teste-1', exercicio_nome: 'Salto vertical', comentario: null, created_at: '2026-03-10T10:00:00Z' }];
  const registros = [{ sessao_id: 's1', exercicio_nome: 'Salto vertical', serie_index: 0, reps: 40, carga: 0, extras: { valor: 40.5, video: 'recados/uid-1/abc.mp4' } }];
  const from = (t) => { const q = { select: () => q, eq: () => q, like: () => q, in: () => q, order: () => q, limit: () => q, then: (ok) => ok({ data: t === 'treino_feedbacks' ? feedbacks : registros, error: null }) }; return q; };
  const personal = await historicoDosTestes({ from }, 'aluno-1', { comVideo: true });
  const aluno = await historicoDosTestes({ from }, 'aluno-1');
  assert.equal(personal.testes[0].pontos[0].temVideo, true);
  assert.equal(aluno.testes[0].pontos[0].temVideo, undefined, 'o aluno não recebe essa informação');
  assert.equal(JSON.stringify(personal).includes('recados/'), false, 'o caminho do arquivo nunca sai na lista');
  assert.equal(await videoDoTeste({ from }, 'aluno-1', 's1', 'Salto vertical'), 'recados/uid-1/abc.mp4');
  assert.equal(await videoDoTeste({ from }, 'aluno-1', '../x', 'Salto vertical'), null);
});

test('conferirVideo recusa arquivo ausente, que não é vídeo ou grande demais (e apaga o que não serve)', async () => {
  let apagado = false;
  const bucket = (meta, existe = true) => ({ name: 'b', file: () => ({ exists: async () => [existe], getMetadata: async () => [meta], delete: async () => { apagado = true; }, getSignedUrl: async () => ['https://link'] }) });
  await assert.rejects(conferirVideo(bucket({}, false), 'recados/u/a.mp4', 'u'), /não chegou/);
  await assert.rejects(conferirVideo(bucket({ contentType: 'image/png', size: '10' }), 'recados/u/a.mp4', 'u'), /precisa ser um vídeo/);
  assert.equal(apagado, true);
  await assert.rejects(conferirVideo(bucket({ contentType: 'video/mp4', size: String(200 * 1024 * 1024) }), 'recados/u/a.mp4', 'u'), /100 MB/);
  await assert.rejects(conferirVideo(bucket({ contentType: 'video/mp4', size: '10' }), 'recados/outro/a.mp4', 'u'), /inválido/);
  assert.deepEqual(await conferirVideo(bucket({ contentType: 'video/mp4', size: '1000' }), 'recados/u/a.mp4', 'u'), { bytes: 1000 });
  assert.equal(await linkParaAssistir(bucket({}), 'recados/u/a.mp4'), 'https://link');
});

// ---------------- encerrar antes de todos os testes: o que foi preenchido não se perde ----------------

test('sanitizarTestes guarda como parcial o teste sem resultado completo mas com algo anotado, e descarta o que está vazio', () => {
  const r = sanitizarTestes([
    { nome: 'Supino reto', series: [{ carga: 60, reps: 8 }] },
    { nome: 'Agachamento livre', series: [], execucao: 3, comentario: 'parou por dor no joelho' },
    { nome: 'Remada curvada', series: [], incompletas: [{ carga: 40, reps: '' }, { carga: '', reps: 6 }, { carga: 'x', reps: 'y' }] },
    { nome: 'Barra fixa', series: [], videoPath: 'recados/u/a.mp4' },
    { nome: 'Levantamento terra', series: [] },
  ]);
  assert.deepEqual(r.map((e) => e.nome), ['Supino reto', 'Agachamento livre', 'Remada curvada'], 'sem nada anotado (ou só com vídeo) sai');
  assert.deepEqual(r[1].series, []);
  assert.equal(r[1].comentario, 'Execução 3/5 · parou por dor no joelho');
  assert.equal(r[2].comentario, 'Tentativa sem fechar: 40 kg; 6 rep.', 'a tentativa pela metade fica escrita; a sem número nenhum não entra');
});

test('sanitizarTestes: o vídeo só vale junto de um resultado', () => {
  const r = sanitizarTestes([
    { nome: 'Supino reto', series: [{ carga: 60, reps: 8 }], videoPath: 'recados/u/a.mp4' },
    { nome: 'Agachamento livre', series: [], execucao: 4, videoPath: 'recados/u/b.mp4' },
  ]);
  assert.equal(r[0].video, 'recados/u/a.mp4');
  assert.equal(r[1].video, undefined);
});

test('registrarTestes encerrado antes do fim: sessão parcial (feitos de escolhidos), parcial guardado no feedback e nada do que não foi feito', async () => {
  const { tabelas, supabase } = bancoFalso();
  const sessao = await registrarTestes(supabase, 'aluno-1', {
    registradaPor: 'treinador',
    previstos: 4,
    exercicios: [
      { nome: 'Supino reto', series: [{ carga: 60, reps: 8 }] },
      { nome: 'Agachamento livre', series: [], execucao: 2, comentario: 'dor no joelho' },
    ],
  });
  assert.equal(sessao.status, 'parcial');
  assert.equal(sessao.exercicios_feitos, 1);
  assert.equal(sessao.exercicios_previstos, 4);
  assert.equal(sessao.series_feitas, 1);
  assert.equal(tabelas.treino_registros.length, 1, 'só o teste com resultado vira série');
  assert.equal(tabelas.treino_feedbacks.length, 2);
  const parcial = tabelas.treino_feedbacks.find((f) => f.exercicio_nome === 'Agachamento livre');
  assert.equal(parcial.parcial, true);
  assert.equal(parcial.series_feitas, 0);
  assert.equal(parcial.comentario, 'Execução 2/5 · dor no joelho');
  assert.equal(tabelas.treino_feedbacks.find((f) => f.exercicio_nome === 'Supino reto').parcial, false);
});

test('registrarTestes: só anotações, sem nenhuma série, também grava (sem inserir séries vazias); todos feitos continua "concluída"', async () => {
  const { tabelas, supabase } = bancoFalso();
  const s1 = await registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Agachamento livre', series: [], incompletas: [{ carga: 80 }] }], previstos: 2 });
  assert.equal(s1.status, 'parcial');
  assert.equal(s1.exercicios_feitos, 0);
  assert.equal(tabelas.treino_registros.length, 0);
  assert.equal(tabelas.treino_feedbacks[0].comentario, 'Tentativa sem fechar: 80 kg');
  const s2 = await registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Supino reto', series: [{ carga: 60, reps: 8 }] }], previstos: 1 });
  assert.equal(s2.status, 'concluida');
  const s3 = await registrarTestes(supabase, 'aluno-1', { exercicios: [{ nome: 'Supino reto', series: [{ carga: 60, reps: 8 }] }] });
  assert.equal(s3.status, 'concluida', 'sem informar quantos foram escolhidos, vale o que veio');
  assert.equal(s3.exercicios_previstos, 1);
});
