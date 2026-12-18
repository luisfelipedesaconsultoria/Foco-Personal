// Modelos de avaliação personalizados, fotos de progresso e cardio com zonas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const modelosApi = require('../api/modelos-avaliacao');
const avaliacoes = require('../api/avaliacoes');
const hr = require('../api/hr-sessions');
const { esforco, minutosAtivos, limparZonas } = require('../lib/cardio');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1', treinadorId = 't1') => ({ role: 'aluno', treinadorId, alunoId: id, uid: `u-${id}` });

const campos = [
  { key: 'foto_frente', label: 'Frente', tipo: 'foto' },
  { key: 'peso', label: 'Peso', tipo: 'numero', unit: 'kg', min: 20, max: 400 },
  { key: 'sono', label: 'Sono', tipo: 'escala' },
  { key: 'dor', label: 'Sentiu dor?', tipo: 'sim_nao' },
];

function preparar(extra = {}) {
  arquivos.pushes.length = 0;
  arquivos.bucket.clear();
  arquivos.apagados.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', push_token: 'tok-t' }, { id: 't2', nome: 'Outro' }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca', genero: 'feminino', idade: 30, push_token: 'tok-a1' },
      { id: 'a2', treinador_id: 't2', nome: 'Outro', genero: 'masculino', idade: 30 },
    ],
    avaliacao_modelos: [],
    avaliacoes: [],
    periodos: [],
    notificacoes: [],
    eventos: [],
    foco_hr_sessions: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

test('cardio: esforço (minutos x zona), minutos ativos e zonas válidas', () => {
  assert.equal(esforco([600, 600, 600, 600, 600]), 150);
  assert.equal(minutosAtivos([600, 600, 600, 600, 600]), 70, 'Z1 a Z3 valem 1 minuto e Z4 e Z5 valem 2');
  assert.equal(minutosAtivos(null, 1500), 25, 'sem zonas, conta o tempo todo');
  assert.equal(minutosAtivos(null, null), 0);
  assert.deepEqual(limparZonas([1, 2, 3, 4, 5]), [1, 2, 3, 4, 5]);
  assert.equal(limparZonas([1, 2, 3]), null);
  assert.equal(limparZonas([1, 2, 3, 4, -5]), null);
});

test('modelos de avaliação: o treinador cria, edita e apaga; o aluno vê os do treinador dele', async () => {
  const t = preparar();
  estado.usuario = treinador();
  assert.equal((await chamar(modelosApi, 'POST', {}, { nome: '', campos })).codigo, 400);
  assert.equal((await chamar(modelosApi, 'POST', {}, { nome: 'X', campos: [] })).codigo, 400);
  assert.equal((await chamar(modelosApi, 'POST', {}, { nome: 'X', campos: [{ key: 'A B', label: 'ruim', tipo: 'numero' }] })).codigo, 400);
  assert.equal((await chamar(modelosApi, 'POST', {}, { nome: 'X', campos: [campos[0], campos[0]] })).codigo, 400, 'itens repetidos');
  const criado = await chamar(modelosApi, 'POST', {}, { nome: 'Check-in do mês', campos });
  assert.equal(criado.codigo, 200);
  const id = criado.corpo.id;
  assert.equal((await chamar(modelosApi, 'POST', { acao: 'atualizar', id }, { nome: 'Check-in v2', campos: campos.slice(0, 2) })).codigo, 200);
  assert.equal(t.avaliacao_modelos[0].nome, 'Check-in v2');
  estado.usuario = aluno();
  assert.deepEqual((await chamar(modelosApi, 'GET')).corpo.modelos.map((m) => m.nome), ['Check-in v2']);
  assert.equal((await chamar(modelosApi, 'POST', {}, { nome: 'X', campos })).codigo, 403, 'aluno não cria modelo');
  estado.usuario = treinador('t2');
  assert.equal((await chamar(modelosApi, 'POST', { acao: 'atualizar', id }, { nome: 'invasão', campos })).codigo, 404);
  assert.equal((await chamar(modelosApi, 'POST', { acao: 'excluir', id })).codigo, 404);
  estado.usuario = treinador();
  t.alunos[0].avaliacao_modelo_id = id;
  assert.equal((await chamar(modelosApi, 'POST', { acao: 'excluir', id })).codigo, 200);
  assert.equal(t.avaliacao_modelos.length, 0);
  assert.equal(t.alunos[0].avaliacao_modelo_id, null, 'alunos deixam de ter o modelo apagado como padrão');
});

test('avaliação com modelo personalizado e fotos: consentimento, pasta própria, tipo de arquivo, link temporário', async () => {
  const modeloId = '33333333-3333-3333-3333-333333333333';
  const t = preparar({ avaliacao_modelos: [{ id: modeloId, treinador_id: 't1', nome: 'Check-in do mês', campos }] });
  arquivos.bucket.set('fotos/u-a1/ok.jpg', { contentType: 'image/jpeg', size: 200000 });
  arquivos.bucket.set('fotos/u-a1/texto.txt', { contentType: 'text/plain', size: 10 });
  arquivos.bucket.set('fotos/u-OUTRO/roubada.jpg', { contentType: 'image/jpeg', size: 1000 });
  estado.usuario = aluno();
  const base = { tipo: modeloId, medidas: { peso: '70,5', sono: 4, dor: true } };
  const post = (corpo) => chamar(avaliacoes, 'POST', {}, corpo);

  assert.equal((await post({ ...base, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/ok.jpg' }] })).codigo, 400, 'sem consentimento');
  assert.equal(t.alunos[0].consentimento_fotos_em, undefined);
  assert.equal((await post({ ...base, consentimentoFotos: true, fotos: [{ campo: 'foto_frente', path: 'fotos/u-OUTRO/roubada.jpg' }] })).codigo, 400, 'pasta de outra pessoa');
  assert.equal((await post({ ...base, consentimentoFotos: true, fotos: [{ campo: 'foto_lado', path: 'fotos/u-a1/ok.jpg' }] })).codigo, 400, 'campo que não é do modelo');
  assert.equal((await post({ ...base, consentimentoFotos: true, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/texto.txt' }] })).codigo, 400);
  assert.ok(arquivos.apagados.includes('fotos/u-a1/texto.txt'), 'arquivo que não é imagem é apagado');
  assert.equal((await post({ ...base, consentimentoFotos: true, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/nao-existe.jpg' }] })).codigo, 400);

  const ok = await post({ ...base, consentimentoFotos: true, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/ok.jpg' }] });
  assert.equal(ok.codigo, 200);
  assert.ok(t.alunos[0].consentimento_fotos_em);
  assert.equal(t.alunos[0].consentimento_fotos_origem, 'aluno');
  const av = ok.corpo.avaliacao;
  assert.deepEqual(av.medidas, { peso: 70.5, sono: 4, dor: true });
  assert.equal(av.nomeModelo, 'Check-in do mês');
  assert.equal(av.fotos[0].rotulo, 'Frente');
  assert.ok(av.fotos[0].url.startsWith('https://assinado.exemplo/fotos/u-a1/'), 'link temporário, nunca o caminho cru');
  assert.equal(t.periodos[0].peso, 70.5, 'o peso alimenta a evolução do corpo');

  arquivos.bucket.set('fotos/u-a1/2.jpg', { contentType: 'image/png', size: 5000 });
  assert.equal((await post({ ...base, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/2.jpg' }] })).codigo, 200, 'o consentimento já existe');
  assert.equal((await post({ tipo: modeloId, medidas: { sono: 9 } })).codigo, 400, 'nota fora de 1 a 5');
  assert.equal((await post({ tipo: modeloId, medidas: {} })).codigo, 400, 'sem nada preenchido');

  // Modelo de outro treinador não vale para este aluno.
  estado.usuario = aluno('a2', 't2');
  assert.equal((await post({ tipo: modeloId, medidas: { peso: 70 } })).codigo, 400);

  // O treinador vê as fotos por link temporário; aluno de outro treinador não.
  estado.usuario = treinador();
  const lista = (await chamar(avaliacoes, 'GET', { alunoId: 'a1' })).corpo.avaliacoes;
  assert.equal(lista.length, 2);
  assert.ok(lista.every((a) => a.fotos.every((f) => f.url.startsWith('https://assinado'))));
  assert.equal((await chamar(avaliacoes, 'GET', { alunoId: 'a2' })).codigo, 404);

  // Apagar remove os arquivos junto.
  estado.usuario = aluno();
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'excluir' }, { id: av.id })).codigo, 200);
  assert.ok(arquivos.apagados.includes('fotos/u-a1/ok.jpg'));
});

test('treinador registra avaliação só de foto: exige o consentimento do aluno, que ele confirma', async () => {
  const modeloId = '44444444-4444-4444-4444-444444444444';
  const t = preparar({ avaliacao_modelos: [{ id: modeloId, treinador_id: 't1', nome: 'Só foto', campos: [campos[0]] }] });
  arquivos.bucket.set('fotos/u-t1/a.jpg', { contentType: 'image/jpeg', size: 1000 });
  estado.usuario = treinador();
  const corpo = { alunoId: 'a1', tipo: modeloId, medidas: {}, fotos: [{ campo: 'foto_frente', path: 'fotos/u-t1/a.jpg' }] };
  assert.equal((await chamar(avaliacoes, 'POST', {}, corpo)).codigo, 400);
  assert.equal((await chamar(avaliacoes, 'POST', {}, { ...corpo, consentimentoFotos: true })).codigo, 200, 'avaliação só de foto é válida');
  assert.equal(t.alunos[0].consentimento_fotos_origem, 'treinador');
  assert.equal(t.periodos.length, 0, 'sem peso, cintura ou gordura não cria ponto na evolução');
});

test('cardio: guarda zonas, curva e esforço; a semana soma minutos ativos; dados inválidos são recusados', async () => {
  const t = preparar();
  estado.usuario = aluno();
  const sessao = { modo: 'individual', avgBpm: 140, maxBpm: 175, minBpm: 90, calorias: 300, duracaoSeg: 2400, fcMax: 188, zonasSeg: [300, 600, 900, 480, 120], serie: [100, 120, 140, 160, 150] };
  assert.equal((await chamar(hr, 'POST', {}, sessao)).codigo, 200);
  const s = t.foco_hr_sessions[0];
  assert.deepEqual(s.zonas_seg, [300, 600, 900, 480, 120]);
  assert.equal(s.esforco, 5 * 1 + 10 * 2 + 15 * 3 + 8 * 4 + 2 * 5);
  assert.equal(s.fc_max, 188);
  assert.equal((await chamar(hr, 'POST', {}, { ...sessao, zonasSeg: [1, 2, 3] })).codigo, 400);
  assert.equal((await chamar(hr, 'POST', {}, { ...sessao, serie: Array(400).fill(100) })).codigo, 400);
  assert.equal((await chamar(hr, 'POST', {}, { ...sessao, serie: [10, 20] })).codigo, 400);
  assert.equal((await chamar(hr, 'POST', {}, { ...sessao, fcMax: 50 })).codigo, 400);
  assert.equal((await chamar(hr, 'POST', {}, { modo: 'individual', avgBpm: 120, duracaoSeg: 600 })).codigo, 200, 'sessão sem zonas continua válida');
  const agora = new Date().toISOString();
  t.foco_hr_sessions.forEach((x) => (x.created_at = agora));
  const r = await chamar(hr, 'GET');
  assert.equal(r.corpo.semana.meta, 150);
  assert.equal(r.corpo.semana.minutosAtivos, (5 + 10 + 15 + 2 * (8 + 2)) + 10, 'a sessão com zonas e a de 10 minutos sem zonas somam');
  const comZonas = r.corpo.sessoes.find((x) => x.zonasSeg);
  assert.equal(comZonas.minutosAtivos, 50);
  assert.equal(r.corpo.sessoes.find((x) => !x.zonasSeg).minutosAtivos, 10);
  assert.equal(comZonas.serie.length, 5);
  estado.usuario = treinador();
  assert.equal((await chamar(hr, 'GET', { alunoId: 'a1' })).corpo.sessoes.length, 2);
  assert.equal((await chamar(hr, 'GET', { alunoId: 'a2' })).codigo, 404);
});

test('foto salva continua aparecendo quando a conta de serviço não consegue assinar o link', async () => {
  const modeloId = '44444444-4444-4444-4444-444444444444';
  const t = preparar({ avaliacao_modelos: [{ id: modeloId, treinador_id: 't1', nome: 'Fotos de acompanhamento', campos: [{ key: 'foto_frente', label: 'Frente', tipo: 'foto' }, { key: 'foto_lado', label: 'Lado', tipo: 'foto' }] }] });
  arquivos.bucket.set('fotos/u-a1/f1.jpg', { contentType: 'image/jpeg', size: 200000 });
  estado.usuario = aluno();
  arquivos.semAssinatura = true;
  try {
    const r = await chamar(avaliacoes, 'POST', {}, { tipo: modeloId, medidas: {}, consentimentoFotos: true, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/f1.jpg' }] });
    assert.equal(r.codigo, 200);
    const url = r.corpo.avaliacao.fotos[0].url;
    assert.ok(url && url.startsWith('https://firebasestorage.googleapis.com/v0/b/bucket-teste/o/'), 'sem assinatura, usa o link com token');
    assert.ok(url.includes('alt=media&token='));

    // O mesmo link serve ao aluno e ao treinador em consultas seguintes (o token não muda a cada pedido).
    const doAluno = (await chamar(avaliacoes, 'GET', {})).corpo.avaliacoes[0].fotos[0].url;
    estado.usuario = treinador();
    const doTreinador = (await chamar(avaliacoes, 'GET', { alunoId: 'a1' })).corpo.avaliacoes[0].fotos[0].url;
    assert.equal(doAluno, url);
    assert.equal(doTreinador, url);
  } finally {
    arquivos.semAssinatura = false;
  }
  assert.equal(t.avaliacoes.length, 1);
});
