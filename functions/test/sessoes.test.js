// Sessão de treino da musculação: iniciar, séries, exercício encerrado pela metade com feedback, finalizar,
// estatísticas para aluno e treinador, aviso de dor. Rodar: cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const sessoes = require('../api/treino-sessoes');
const { CHAVES_METODO } = require('../lib/metodos');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = () => ({ role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' });

function preparar() {
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana' }, { id: 'x1', treinador_id: 't2', nome: 'Outro' }],
    exercicios: [],
    treinos_atribuidos: [],
    treino_registros: [],
    treino_sessoes: [],
    treino_feedbacks: [],
    revisoes_video: [],
    notificacoes: [],
    treinadores: [{ id: 't1' }],
  });
  return estado.banco.tabelas;
}

const programa = {
  alunoId: 'a1',
  dias: [
    { nome: 'A · Peito', exercicios: [
      { nome: 'Supino reto', metodo: 'dropset', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }, { reps: 8, carga: 65 }] },
      { nome: 'Tríceps corda', metodo: 'inventado', series: [{ reps: 12, carga: 20 }, { reps: 12, carga: 20 }] },
    ] },
    { nome: 'B · Costas', exercicios: [{ nome: 'Remada', series: [{ reps: 12, carga: 30 }] }] },
  ],
};

async function atribuir() {
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
}
const marcar = (ex, i, reps, carga) => chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: ex, serieIndex: i, reps, carga });

test('método vem do programa só se for um dos conhecidos', async () => {
  const t = preparar();
  await atribuir();
  const exs = t.treinos_atribuidos[0].programa.dias[0].exercicios;
  assert.equal(exs[0].metodo, 'dropset');
  assert.equal(exs[1].metodo, undefined, 'método inventado é descartado');
});

test('as chaves de método do servidor são as mesmas do app', () => {
  const app = fs.readFileSync(path.join(__dirname, '../../src/lib/metodos.js'), 'utf8');
  const doApp = [...app.matchAll(/^  (\w+): \{$/gm)].map((m) => m[1]);
  assert.deepEqual([...doApp].sort(), [...CHAVES_METODO].sort());
});

test('iniciar é idempotente e a série fica ligada à sessão', async () => {
  const t = preparar();
  await atribuir();
  const a = await chamar(sessoes, 'POST', { acao: 'iniciar' });
  const b = await chamar(sessoes, 'POST', { acao: 'iniciar' });
  assert.equal(a.codigo, 200);
  assert.equal(a.corpo.nova, true);
  assert.equal(b.corpo.nova, false);
  assert.equal(t.treino_sessoes.length, 1);
  assert.equal(a.corpo.sessao.titulo, 'A · Peito');
  assert.equal(a.corpo.sessao.seriesPrevistas, 5);
  await marcar('d0-0', 0, 10, 60);
  assert.equal(t.treino_registros[0].sessao_id, t.treino_sessoes[0].id);
});

test('exercício encerrado pela metade grava o feedback e a sessão fecha como parcial', async () => {
  const t = preparar();
  await atribuir();
  await chamar(sessoes, 'POST', { acao: 'iniciar' });
  await marcar('d0-0', 0, 10, 60);
  await marcar('d0-0', 1, 9, 60);
  const r = await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, {
    exercicioId: 'd0-0',
    parcial: true,
    feedback: { dificuldade: 4, dor: true, dorLocal: 'ombro direito', comentario: 'Ombro incomodou', motivo: 'dor' },
  });
  assert.equal(r.codigo, 200);
  const ex = t.treinos_atribuidos[0].treino_hoje.exercicios[0];
  assert.equal(ex.concluido, true);
  assert.equal(ex.parcial, true);
  const fb = t.treino_feedbacks[0];
  assert.equal(fb.series_feitas, 2);
  assert.equal(fb.series_previstas, 3);
  assert.equal(fb.parcial, true);
  assert.equal(fb.motivo, 'dor');
  assert.equal(fb.dor_local, 'ombro direito');
  assert.equal(fb.metodo, 'dropset');
  assert.equal(fb.volume_kg, 1140);

  const f = await chamar(sessoes, 'POST', { acao: 'finalizar' }, { esforco: 8, comentario: 'Treino pesado' });
  assert.equal(f.codigo, 200);
  assert.equal(f.corpo.sessao.status, 'parcial');
  assert.equal(f.corpo.sessao.seriesFeitas, 2);
  assert.equal(f.corpo.sessao.esforco, 8);
  assert.equal(f.corpo.sessao.volumeKg, 1140);
  assert.ok(f.corpo.sessao.xp > 20);
  assert.equal(f.corpo.exercicios[0].dorLocal, 'ombro direito');
  // O treinador é avisado da dor.
  assert.equal(t.notificacoes.filter((n) => n.tipo === 'dor_relatada').length, 1);
});

test('treino inteiro vira "concluída" e conta no resumo do aluno e do treinador', async () => {
  const t = preparar();
  await atribuir();
  for (const [ex, n] of [['d0-0', 3], ['d0-1', 2]]) {
    for (let i = 0; i < n; i++) await marcar(ex, i, 10, 50);
    await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: ex, feedback: { dificuldade: 3 } });
  }
  const f = await chamar(sessoes, 'POST', { acao: 'finalizar' }, { esforco: 99 });
  assert.equal(f.corpo.sessao.status, 'concluida');
  assert.equal(f.corpo.sessao.esforco, null, 'esforço fora de 1 a 10 é descartado');
  assert.equal(f.corpo.sessao.exerciciosFeitos, 2);

  const meu = await chamar(sessoes, 'GET', {});
  assert.equal(meu.corpo.resumo.sessoes, 1);
  assert.equal(meu.corpo.resumo.series30, 5);
  assert.equal(meu.corpo.resumo.concluidasPct, 100);
  assert.equal(meu.corpo.sessoes[0].titulo, 'A · Peito');

  estado.usuario = treinador();
  const dele = await chamar(sessoes, 'GET', { alunoId: 'a1' });
  assert.equal(dele.codigo, 200);
  assert.equal(dele.corpo.resumo.sessoes, 1);
  const outro = await chamar(sessoes, 'GET', { alunoId: 'x1' });
  assert.equal(outro.codigo, 404, 'aluno de outro treinador não aparece');

  estado.usuario = aluno();
  const det = await chamar(sessoes, 'GET', { id: t.treino_sessoes[0].id });
  assert.equal(det.corpo.exercicios.length, 2);
  assert.equal(det.corpo.exercicios.find((e) => e.id === 'd0-0').series.length, 3, 'a ordem não depende do milissegundo da gravação');
});

test('sessão sem nenhuma série feita não fica gravada; trocar de dia fecha a sessão aberta', async () => {
  const t = preparar();
  await atribuir();
  await chamar(sessoes, 'POST', { acao: 'iniciar' });
  const vazia = await chamar(sessoes, 'POST', { acao: 'finalizar' });
  assert.equal(vazia.corpo.sessao, null);
  assert.equal(t.treino_sessoes.length, 0);

  await marcar('d0-0', 0, 10, 60);
  await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 1 });
  assert.equal(t.treino_sessoes.length, 1);
  assert.equal(t.treino_sessoes[0].status, 'parcial');
  assert.ok(t.treino_sessoes[0].encerrada_em);
});

test('aluno só vê as próprias sessões e treinador não inicia treino', async () => {
  const t = preparar();
  await atribuir();
  await chamar(sessoes, 'POST', { acao: 'iniciar' });
  await marcar('d0-0', 0, 10, 60);
  await chamar(sessoes, 'POST', { acao: 'finalizar' });
  estado.usuario = treinador();
  assert.equal((await chamar(sessoes, 'POST', { acao: 'iniciar' })).codigo, 403);
  assert.equal((await chamar(sessoes, 'GET', {})).codigo, 400, 'treinador precisa informar o aluno');
  t.treino_sessoes.push({ id: 'z', aluno_id: 'x1', titulo: 'alheia', iniciada_em: new Date().toISOString(), encerrada_em: new Date().toISOString(), status: 'concluida', series_feitas: 1, xp: 1 });
  estado.usuario = aluno();
  assert.equal((await chamar(sessoes, 'GET', { id: 'z' })).codigo, 404);
});

test('vídeo de técnica só liga à sessão do próprio aluno', async () => {
  const t = preparar();
  await atribuir();
  const { corpo } = await chamar(sessoes, 'POST', { acao: 'iniciar' });
  t.treino_sessoes.push({ id: 'alheia', aluno_id: 'x1', iniciada_em: new Date().toISOString(), encerrada_em: null });
  const revisoes = require('../api/revisoes-video');
  const { arquivos } = require('./_ambiente');
  arquivos.bucket.set('videos/uid-a1/v1.mp4', { size: '1000', contentType: 'video/mp4' });
  arquivos.bucket.set('videos/uid-a1/v2.mp4', { size: '1000', contentType: 'video/mp4' });
  await chamar(revisoes, 'POST', {}, { exercicioNome: 'Supino reto', videoPath: 'videos/uid-a1/v1.mp4', sessaoId: corpo.sessao.id });
  await chamar(revisoes, 'POST', {}, { exercicioNome: 'Supino reto', videoPath: 'videos/uid-a1/v2.mp4', sessaoId: 'alheia' });
  assert.equal(t.revisoes_video[0].sessao_id, corpo.sessao.id);
  assert.equal(t.revisoes_video[1].sessao_id, null);
});

test('"última vez" mostra o treino anterior, não as séries que o aluno acabou de marcar', async () => {
  const t = preparar();
  await atribuir();
  await chamar(sessoes, 'POST', { acao: 'iniciar' });
  await marcar('d0-0', 0, 10, 60);
  await marcar('d0-0', 1, 10, 60);
  await marcar('d0-0', 2, 8, 65);
  await chamar(sessoes, 'POST', { acao: 'finalizar' });
  // Novo treino: uma série de hoje, com outra carga.
  await chamar(sessoes, 'POST', { acao: 'iniciar' });
  await marcar('d0-0', 0, 10, 70);
  const h = await chamar(atribuidos, 'GET', { acao: 'historico' });
  const u = h.corpo.ultimas['Supino reto'];
  assert.deepEqual(u.series.map((s) => s.carga), [60, 60, 65], 'só o treino anterior');
  assert.deepEqual(u.melhor, { carga: 65, reps: 8 });
  assert.ok(u.quando);
  assert.equal(t.treino_sessoes.length, 2);
});
