// Primeiros passos do personal: cada um dos cinco trabalhos se marca sozinho quando a função é usada.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const checklist = require('../api/checklist');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'uidT1' };

function preparar(extra = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Luis', pix_chave: null, marca_cor: null }],
    alunos: [],
    treinos_atribuidos: [],
    pagamentos: [],
    avaliacoes: [],
    avaliacoes_avulsas: [],
    recados_video: [],
    ...extra,
  });
  estado.usuario = treinador;
}

test('conta nova: nenhum trabalho está feito', async () => {
  preparar();
  const r = await chamar(checklist, 'GET', {});
  assert.equal(r.codigo, 200);
  assert.deepEqual(
    { a: r.corpo.alunos, t: r.corpo.treinoAtribuido, c: r.corpo.cobranca, av: r.corpo.avaliacao, v: r.corpo.video, p: r.corpo.pix, i: r.corpo.identidade },
    { a: 0, t: false, c: false, av: false, v: false, p: false, i: false },
  );
});

test('cada função usada marca o seu trabalho', async () => {
  preparar({
    treinadores: [{ id: 't1', nome: 'Luis', pix_chave: 'a@b.com', marca_cor: '#123456' }],
    alunos: [{ id: 'a1', treinador_id: 't1', status: 'ativo' }],
    treinos_atribuidos: [{ id: 'ta1', aluno_id: 'a1' }],
    pagamentos: [{ id: 'p1', aluno_id: 'a1' }],
    avaliacoes: [{ id: 'v1', aluno_id: 'a1' }],
    recados_video: [{ id: 'r1', treinador_id: 't1' }],
  });
  const r = await chamar(checklist, 'GET', {});
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.treinoAtribuido, true);
  assert.equal(r.corpo.cobranca, true);
  assert.equal(r.corpo.avaliacao, true);
  assert.equal(r.corpo.video, true);
  assert.equal(r.corpo.pix, true);
  assert.equal(r.corpo.identidade, true);
});

test('avaliação avulsa e vídeo contam mesmo sem aluno cadastrado, e os dados de outro personal não entram', async () => {
  preparar({
    avaliacoes_avulsas: [{ id: 'av1', treinador_id: 't1' }],
    recados_video: [{ id: 'r9', treinador_id: 't2' }],
  });
  const r = await chamar(checklist, 'GET', {});
  assert.equal(r.corpo.avaliacao, true);
  assert.equal(r.corpo.video, false);
});
