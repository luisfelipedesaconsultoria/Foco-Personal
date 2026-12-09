// Prazo de guarda dos vídeos de correção: o personal escolhe (30, 60, 90 ou 180 dias, padrão 90).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { apagarVideosAntigos } = require('../jobs/guarda');
const { efetivas, validarDoPersonal } = require('../lib/regras');
const configApi = require('../api/config-treinador');
const revisoes = require('../api/revisoes-video');

const DIA = 24 * 3600 * 1000;
const AGORA = Date.parse('2026-12-09T12:00:00Z');
const ha = (dias) => new Date(AGORA - dias * DIA).toISOString();
const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = () => ({ role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'u-a1' });

function preparar(regras = {}) {
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Personal', plano: 'ativo', regras },
      { id: 't2', nome: 'Outro', plano: 'ativo', regras: {} },
    ],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo', regras: {} },
      { id: 'x1', treinador_id: 't2', nome: 'De outro', status: 'ativo', regras: {} },
    ],
    revisoes_video: [
      { id: 'v-velho', aluno_id: 'a1', treinador_id: 't1', exercicio_nome: 'Agachamento', status: 'aprovado', enviado_em: ha(100), video_path: 'videos/u-a1/velho.mp4', video_bytes: 5000, comentario: 'Boa!' },
      { id: 'v-medio', aluno_id: 'a1', treinador_id: 't1', exercicio_nome: 'Supino', status: 'pendente', enviado_em: ha(45), video_path: 'videos/u-a1/medio.mp4', video_bytes: 7000 },
      { id: 'v-novo', aluno_id: 'a1', treinador_id: 't1', exercicio_nome: 'Remada', status: 'pendente', enviado_em: ha(5), video_path: 'videos/u-a1/novo.mp4', video_bytes: 9000 },
      { id: 'v-outro', aluno_id: 'x1', treinador_id: 't2', exercicio_nome: 'Terra', status: 'pendente', enviado_em: ha(100), video_path: 'videos/u-x1/terra.mp4', video_bytes: 4000 },
    ],
  });
  return estado.banco.tabelas;
}

const roda = (apagados) => apagarVideosAntigos({ supabase: estado.banco, agora: AGORA, apagar: async (c) => { apagados.push(c); return true; } });

test('regra: padrão 90 dias; só 30, 60, 90 e 180 são aceitos', () => {
  assert.equal(efetivas({ regras: {} }, { regras: {} }).guarda.videosDias, 90);
  assert.equal(efetivas({ regras: { guarda: { videosDias: 30 } } }, { regras: {} }).guarda.videosDias, 30);
  assert.equal(efetivas({ regras: { guarda: { videosDias: 7 } } }, { regras: {} }).guarda.videosDias, 90, 'valor inválido no banco é ignorado');
  assert.equal(validarDoPersonal({}, { guarda: { videosDias: 60 } }).valor.guarda.videosDias, 60);
  assert.ok(validarDoPersonal({}, { guarda: { videosDias: 7 } }).erro, 'prazo fora da lista é recusado');
});

test('job: apaga só o que passou do prazo do personal, mantém a correção e não mexe no de outro personal', async () => {
  const t = preparar();
  const apagados = [];
  const r = await roda(apagados);
  assert.equal(r.apagados, 2, 'o de 100 dias de cada personal (prazo padrão 90)');
  assert.deepEqual(apagados.sort(), ['videos/u-a1/velho.mp4', 'videos/u-x1/terra.mp4']);
  const velho = t.revisoes_video.find((v) => v.id === 'v-velho');
  assert.equal(velho.video_path, null);
  assert.equal(velho.video_bytes, 5000, 'o tamanho fica para indicar que existiu');
  assert.equal(velho.comentario, 'Boa!', 'a correção continua');
  assert.equal(t.revisoes_video.find((v) => v.id === 'v-medio').video_path, 'videos/u-a1/medio.mp4');
  assert.equal(t.revisoes_video.find((v) => v.id === 'v-novo').video_path, 'videos/u-a1/novo.mp4');
  // rodar de novo não apaga nada
  assert.equal((await roda([])).apagados, 0);
});

test('job: respeita o prazo escolhido pelo personal (30 dias apaga o de 45)', async () => {
  const t = preparar({ guarda: { videosDias: 30 } });
  const apagados = [];
  const r = await roda(apagados);
  assert.equal(r.apagados, 3, 'v-velho e v-medio do personal 1 e o do personal 2 (que usa 90)');
  assert.ok(apagados.includes('videos/u-a1/medio.mp4'));
  assert.equal(t.revisoes_video.find((v) => v.id === 'v-novo').video_path, 'videos/u-a1/novo.mp4');
});

test('job: arquivo que não apaga não derruba os outros e fica para amanhã', async () => {
  const t = preparar();
  const r = await apagarVideosAntigos({
    supabase: estado.banco,
    agora: AGORA,
    apagar: async (c) => {
      if (c.includes('velho')) throw new Error('storage fora do ar');
      return true;
    },
  });
  assert.equal(r.apagados, 1);
  assert.equal(r.falhas, 1);
  assert.equal(t.revisoes_video.find((v) => v.id === 'v-velho').video_path, 'videos/u-a1/velho.mp4', 'continua registrado para tentar de novo');
});

test('API: o personal salva o prazo e as revisões avisam quando o vídeo foi apagado', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const salvo = await chamar(configApi, 'POST', {}, { regras: { guarda: { videosDias: 60 } } });
  assert.equal(salvo.codigo, 200);
  assert.equal(t.treinadores.find((x) => x.id === "t1").regras.guarda.videosDias, 60);
  const ruim = await chamar(configApi, 'POST', {}, { regras: { guarda: { videosDias: 5 } } });
  assert.equal(ruim.codigo, 400);

  await roda([]);
  estado.usuario = aluno();
  const lista = await chamar(revisoes, 'GET', {});
  const velho = lista.corpo.revisoes.find((v) => v.id === 'v-velho');
  assert.equal(velho.temVideo, false);
  assert.equal(velho.videoApagado, true);
  assert.equal(lista.corpo.revisoes.find((v) => v.id === 'v-novo').videoApagado, false);
});
