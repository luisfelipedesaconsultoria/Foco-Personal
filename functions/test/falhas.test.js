// Falhas silenciosas viram log estruturado, contador e alerta de acúmulo: nada que importa fica sem rastro.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado } = require('./_ambiente');
const { registrarFalha, contar, contagens, zerarContagens, sinaisDoJob } = require('../lib/falhas');
const { apagarInteressadosAntigos } = require('../jobs/interessados');
const { apagarVideosAntigos } = require('../jobs/guarda');

const DIA = 24 * 3600 * 1000;
const AGORA = Date.parse('2026-12-10T12:00:00Z');

test('registrarFalha escreve uma linha [FALHA] com o evento e conta; sem dado pessoal', () => {
  zerarContagens();
  const linhas = [];
  const original = console.error;
  console.error = (...a) => linhas.push(a);
  try {
    registrarFalha('push-aluno', Object.assign(new Error('falhou o envio'), { code: 'messaging/internal-error' }), { lote: 3 });
    registrarFalha('push-aluno', new Error('de novo'));
  } finally {
    console.error = original;
  }
  assert.equal(linhas[0][0], '[FALHA]');
  const j = JSON.parse(linhas[0][1]);
  assert.deepEqual({ evento: j.evento, codigo: j.codigo, lote: j.lote }, { evento: 'push-aluno', codigo: 'messaging/internal-error', lote: 3 });
  assert.equal(contagens()['push-aluno'], 2);
  contar('push-token-invalido', 4);
  assert.equal(contagens()['push-token-invalido'], 4);
});

test('sinaisDoJob: falhas e erros viram erro; acumulando vira alerta; resultado vazio não alerta', () => {
  assert.deepEqual(sinaisDoJob({ apagados: 3, falhas: 2, erros: ['x'], acumulando: ['interessados'] }), { falhas: 3, acumulando: ['interessados'] });
  assert.deepEqual(sinaisDoJob({ apagados: 3 }), { falhas: 0, acumulando: [] });
  assert.deepEqual(sinaisDoJob(undefined), { falhas: 0, acumulando: [] });
});

test('interessados: lote cheio avisa que está acumulando; lote menor não', async () => {
  const velhos = (n) => Array.from({ length: n }, (_, i) => ({ id: `i${i}`, treinador_id: 't1', nome: 'x', created_at: new Date(AGORA - 120 * DIA).toISOString() }));
  estado.banco = criarBanco({ treinadores: [{ id: 't1', nome: 'P', plano: 'ativo' }], interessados: velhos(500) });
  assert.deepEqual(await apagarInteressadosAntigos({ supabase: estado.banco, agora: AGORA }), { apagados: 500, acumulando: ['interessados'] });
  estado.banco = criarBanco({ treinadores: [{ id: 't1', nome: 'P', plano: 'ativo' }], interessados: velhos(40) });
  assert.deepEqual(await apagarInteressadosAntigos({ supabase: estado.banco, agora: AGORA }), { apagados: 40, acumulando: [] });
});

test('guarda de vídeos: arquivo que não apaga vira falha registrada e o resto segue', async () => {
  zerarContagens();
  const original = console.error;
  console.error = () => {};
  try {
    estado.banco = criarBanco({
      treinadores: [{ id: 't1', nome: 'P', plano: 'ativo', regras: {} }],
      revisoes_video: [
        { id: 'r1', treinador_id: 't1', video_path: 'a.mp4', enviado_em: new Date(AGORA - 200 * DIA).toISOString() },
        { id: 'r2', treinador_id: 't1', video_path: 'b.mp4', enviado_em: new Date(AGORA - 200 * DIA).toISOString() },
      ],
    });
    const r = await apagarVideosAntigos({ supabase: estado.banco, agora: AGORA, apagar: async (caminho) => { if (caminho === 'a.mp4') throw new Error('storage fora'); return true; } });
    assert.equal(r.apagados, 1);
    assert.equal(r.falhas, 1);
    assert.deepEqual(r.acumulando, []);
    assert.equal(contagens()['exclusao-arquivo'], 1);
  } finally {
    console.error = original;
  }
});
