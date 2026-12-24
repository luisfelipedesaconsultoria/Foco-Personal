// Excluir a conta apaga também os vídeos que ficam fora das pastas do aluno, e uma falha de arquivo ou login chega ao admin.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, arquivos, chamar } = require('./_ambiente');
const conta = require('../api/conta');

function preparar() {
  arquivos.apagados.length = 0;
  arquivos.falhaAoApagar.clear();
  estado.usuario = { role: 'aluno', uid: 'u-a1', alunoId: 'a1', treinadorId: 't1' };
  estado.contas = { 'u-a1': { uid: 'u-a1', email: 'bia@x.com', customClaims: {}, providerData: [] } };
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Ana', firebase_uid: 'u-t1' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Bia', status: 'ativo', firebase_uid: 'u-a1' }],
    avaliacoes: [{ id: 'v1', aluno_id: 'a1', fotos: [{ path: 'avaliacoes/a1/frente.jpg' }] }],
    recados_video: [{ id: 'r1', treinador_id: 't1', aluno_id: 'a1', video_path: 'recados/u-t1/r1.mp4' }],
    revisoes_video: [{ id: 'rv1', treinador_id: 't1', aluno_id: 'a1', video_path: 'videos/u-a1/ex1.mp4' }],
    avaliados: [{ id: 'av1', treinador_id: 't1', aluno_id: 'a1', nome: 'Bia', telefone: '11999990000', email: 'bia@x.com' }, { id: 'av2', treinador_id: 't1', aluno_id: null, nome: 'Outro' }],
    convites_aluno: [{ id: 'cv1', treinador_id: 't1', aluno_id: 'a1', nome: 'Bia', telefone: '11999990000', email: 'bia@x.com' }, { id: 'cv2', treinador_id: 't1', aluno_id: null, nome: 'Aberto' }],
    admin_auditoria: [], eventos: [],
  });
  return estado.banco.tabelas;
}

test('exclusão da conta apaga os recados em vídeo e os vídeos de correção, não só as pastas do aluno', async () => {
  preparar();
  const r = await chamar(conta, 'POST', { acao: 'excluir' }, { confirmar: 'EXCLUIR' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.pendencias, 0);
  for (const p of ['avaliacoes/a1/frente.jpg', 'recados/u-t1/r1.mp4', 'videos/u-a1/ex1.mp4']) assert.ok(arquivos.apagados.includes(p), `${p} apagado`);
});

test('arquivo que não sai aparece para o admin e o aluno é avisado (sem sucesso mudo)', async () => {
  const t = preparar();
  arquivos.falhaAoApagar.add('recados/u-t1/r1.mp4');
  const r = await chamar(conta, 'POST', { acao: 'excluir' }, { confirmar: 'EXCLUIR' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.pendencias, 1);
  assert.equal(t.alunos.length, 0, 'os dados saíram mesmo assim');
  const reg = t.admin_auditoria.find((l) => l.acao === 'exclusao_pendente');
  assert.ok(reg, 'registro para a administração');
  assert.deepEqual(reg.detalhes.pendencias, ['recados/u-t1/r1.mp4']);
  assert.ok(!JSON.stringify(reg).includes('Bia'), 'sem dado pessoal no registro');
});

test('a ficha de avaliado e o convite ligados ao aluno são APAGADOS (nome, telefone e e-mail), sem anonimizar; os de outras pessoas ficam', async () => {
  const t = preparar();
  const r = await chamar(conta, 'POST', { acao: 'excluir' }, { confirmar: 'EXCLUIR' });
  assert.equal(r.codigo, 200);
  assert.deepEqual(t.avaliados.map((x) => x.id), ['av2']);
  assert.deepEqual(t.convites_aluno.map((x) => x.id), ['cv2']);
  assert.ok(!JSON.stringify(t).includes('bia@x.com') && !JSON.stringify(t).includes('11999990000'), 'nenhum dado pessoal identificável sobrou');
});
