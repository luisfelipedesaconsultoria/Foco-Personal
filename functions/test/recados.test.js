// Teste da API de recados com banco e Firebase de mentira (sem rede, sem chaves).
//   cd functions && node --test test/
// Cobre: quem vê o quê, "visto" sem duplicar, regras do arquivo no Storage, bloqueio entre
// treinadores e links só para quem pode assistir.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, arquivos, estado, chamar: chamarHandler } = require('./_ambiente');
const recados = require('../api/recados');

const chamar = (metodo, query, body) => chamarHandler(recados, metodo, query, body);
let banco; // atalho para as tabelas do teste atual



function preparar() {
  estado.banco = banco = criarBanco({
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', push_token: 'tok-ana' },
      { id: 'a2', treinador_id: 't1', nome: 'Beto', status: 'ativo', push_token: null },
      { id: 'a3', treinador_id: 't1', nome: 'Inativo', status: 'inativo', push_token: 'tok-i' },
      { id: 'x1', treinador_id: 't2', nome: 'Outro', status: 'ativo', push_token: null },
    ],
    recados_video: [],
    recados_vistos: [],
    notificacoes: [],
    treinadores: [{ id: 't1', nome: 'Luis Felipe' }, { id: 't2', nome: 'Outra' }],
  });
  arquivos.bucket.clear();
  arquivos.apagados.length = 0;
  arquivos.pushes.length = 0;
}
const treinador = (id = 't1', uid = 'uidT1') => ({ role: 'treinador', treinadorId: id, uid });
const aluno = (id, t = 't1') => ({ role: 'aluno', alunoId: id, treinadorId: t, uid: `uid-${id}` });

test('publicar por link do YouTube guarda só o código e avisa os alunos ativos', async () => {
  preparar();
  estado.usuario = treinador();
  const r = await chamar('POST', {}, { titulo: ' Boas-vindas ', mensagem: 'Oi', youtubeUrl: 'https://youtu.be/pCPyqW60Wuk?t=3' });
  assert.equal(r.codigo, 200);
  const salvo = banco.tabelas.recados_video[0];
  assert.equal(salvo.titulo, 'Boas-vindas');
  assert.equal(salvo.youtube_url, 'https://www.youtube.com/watch?v=pCPyqW60Wuk');
  assert.equal(salvo.aluno_id, null);
  assert.equal(banco.tabelas.notificacoes.length, 2, 'feed só para ativos/convidados (não o inativo)');
  assert.equal(arquivos.pushes.length, 1, 'push só de quem tem token (Ana)');
  // O remetente que o celular mostra é o app: o nome do treinador precisa estar no texto do aviso.
  assert.equal(arquivos.pushes[0].notification.title, 'Luis Felipe deixou um recado em vídeo 🎬');
  assert.equal(banco.tabelas.notificacoes[0].titulo, 'Luis Felipe deixou um recado em vídeo 🎬');
  assert.equal(arquivos.pushes[0].webpush.notification.icon.endsWith('/icon-192.png'), true);
});

test('link que não é do YouTube é recusado', async () => {
  preparar();
  estado.usuario = treinador();
  for (const url of ['https://exemplo.com/video.mp4', 'javascript:alert(1)', 'https://youtube.com.evil.com/watch?v=pCPyqW60Wuk']) {
    const r = await chamar('POST', {}, { titulo: 'x', youtubeUrl: url });
    assert.equal(r.codigo, 400, url);
  }
  assert.equal(banco.tabelas.recados_video.length, 0);
});

test('sem título ou sem vídeo é recusado', async () => {
  preparar();
  estado.usuario = treinador();
  assert.equal((await chamar('POST', {}, { youtubeUrl: 'https://youtu.be/pCPyqW60Wuk' })).codigo, 400);
  assert.equal((await chamar('POST', {}, { titulo: 'x' })).codigo, 400);
});

test('arquivo: só da própria pasta, existente, vídeo e até 100 MB', async () => {
  preparar();
  estado.usuario = treinador('t1', 'uidT1');
  // pasta de outra pessoa
  assert.equal((await chamar('POST', {}, { titulo: 'x', videoPath: 'recados/outro/a.mp4' })).codigo, 400);
  // truque de caminho
  assert.equal((await chamar('POST', {}, { titulo: 'x', videoPath: 'recados/uidT1/../outro/a.mp4' })).codigo, 400);
  // não existe
  assert.equal((await chamar('POST', {}, { titulo: 'x', videoPath: 'recados/uidT1/nao.mp4' })).codigo, 400);
  // não é vídeo: recusa e apaga
  arquivos.bucket.set('recados/uidT1/img.png', { contentType: 'image/png', size: 1000 });
  assert.equal((await chamar('POST', {}, { titulo: 'x', videoPath: 'recados/uidT1/img.png' })).codigo, 400);
  assert.deepEqual(arquivos.apagados, ['recados/uidT1/img.png']);
  // grande demais
  arquivos.bucket.set('recados/uidT1/gigante.mp4', { contentType: 'video/mp4', size: 101 * 1024 * 1024 });
  assert.equal((await chamar('POST', {}, { titulo: 'x', videoPath: 'recados/uidT1/gigante.mp4' })).codigo, 400);
  // ok
  arquivos.bucket.set('recados/uidT1/ok.mp4', { contentType: 'video/mp4', size: 5 * 1024 * 1024 });
  const ok = await chamar('POST', {}, { titulo: 'Explicação', videoPath: 'recados/uidT1/ok.mp4' });
  assert.equal(ok.codigo, 200);
  assert.equal(banco.tabelas.recados_video[0].video_path, 'recados/uidT1/ok.mp4');
});

test('recado para um aluno só: exige aluno do próprio treinador e some para os outros', async () => {
  preparar();
  estado.usuario = treinador();
  assert.equal((await chamar('POST', {}, { titulo: 'x', youtubeUrl: 'https://youtu.be/pCPyqW60Wuk', alunoId: 'x1' })).codigo, 404, 'aluno de outro treinador');
  const ok = await chamar('POST', {}, { titulo: 'Só para Ana', youtubeUrl: 'https://youtu.be/pCPyqW60Wuk', alunoId: 'a1' });
  assert.equal(ok.codigo, 200);
  await chamar('POST', {}, { titulo: 'Para todos', youtubeUrl: 'https://youtu.be/GgJ_ylhf_ao' });

  estado.usuario = aluno('a1');
  const ana = (await chamar('GET')).corpo.recados.map((x) => x.titulo).sort();
  assert.deepEqual(ana, ['Para todos', 'Só para Ana']);
  estado.usuario = aluno('a2');
  const beto = (await chamar('GET')).corpo.recados.map((x) => x.titulo);
  assert.deepEqual(beto, ['Para todos']);
  estado.usuario = aluno('x1', 't2');
  assert.deepEqual((await chamar('GET')).corpo.recados, [], 'aluno de outro treinador não vê nada');
});

test('marcar como visto: idempotente, só para recado que o aluno pode ver', async () => {
  preparar();
  estado.usuario = treinador();
  await chamar('POST', {}, { titulo: 'Só para Ana', youtubeUrl: 'https://youtu.be/pCPyqW60Wuk', alunoId: 'a1' });
  const id = banco.tabelas.recados_video[0].id;

  estado.usuario = aluno('a2');
  assert.equal((await chamar('POST', { acao: 'visto', id })).codigo, 404, 'Beto não pode marcar o recado da Ana');

  estado.usuario = aluno('a1');
  assert.equal((await chamar('POST', { acao: 'visto', id })).codigo, 200);
  assert.equal((await chamar('POST', { acao: 'visto', id })).codigo, 200);
  assert.equal(banco.tabelas.recados_vistos.length, 1);
  assert.equal((await chamar('GET')).corpo.recados[0].visto, true);

  estado.usuario = treinador();
  const lista = (await chamar('GET')).corpo;
  assert.equal(lista.recados[0].vistos, 1);
});

test('link do arquivo: só treinador dono ou aluno destinatário', async () => {
  preparar();
  arquivos.bucket.set('recados/uidT1/v.mp4', { contentType: 'video/mp4', size: 1000 });
  estado.usuario = treinador('t1', 'uidT1');
  await chamar('POST', {}, { titulo: 'Para Ana', videoPath: 'recados/uidT1/v.mp4', alunoId: 'a1' });
  const id = banco.tabelas.recados_video[0].id;

  assert.equal((await chamar('GET', { acao: 'url', id })).corpo.url, 'https://assinado.exemplo/recados/uidT1/v.mp4');
  estado.usuario = aluno('a1');
  assert.equal((await chamar('GET', { acao: 'url', id })).codigo, 200);
  estado.usuario = aluno('a2');
  assert.equal((await chamar('GET', { acao: 'url', id })).codigo, 404, 'outro aluno do mesmo treinador');
  estado.usuario = treinador('t2', 'uidT2');
  assert.equal((await chamar('GET', { acao: 'url', id })).codigo, 404, 'outro treinador');
});

test('aluno não publica nem apaga; treinador só apaga o próprio e remove o arquivo', async () => {
  preparar();
  arquivos.bucket.set('recados/uidT1/v.mp4', { contentType: 'video/mp4', size: 1000 });
  estado.usuario = treinador('t1', 'uidT1');
  await chamar('POST', {}, { titulo: 'Meu', videoPath: 'recados/uidT1/v.mp4' });
  const id = banco.tabelas.recados_video[0].id;

  estado.usuario = aluno('a1');
  assert.equal((await chamar('POST', {}, { titulo: 'x', youtubeUrl: 'https://youtu.be/pCPyqW60Wuk' })).codigo, 403);
  assert.equal((await chamar('POST', { acao: 'excluir', id })).codigo, 403);

  estado.usuario = treinador('t2', 'uidT2');
  assert.equal((await chamar('POST', { acao: 'excluir', id })).codigo, 404);
  assert.equal(banco.tabelas.recados_video.length, 1);

  estado.usuario = treinador('t1', 'uidT1');
  assert.equal((await chamar('POST', { acao: 'excluir', id })).codigo, 200);
  assert.equal(banco.tabelas.recados_video.length, 0);
  assert.deepEqual(arquivos.apagados, ['recados/uidT1/v.mp4']);
});

test('lista do treinador carrega (relação explícita com alunos) e mostra para quem foi', async () => {
  preparar();
  estado.usuario = treinador();
  await chamar('POST', {}, { titulo: 'Para Ana', youtubeUrl: 'https://youtu.be/pCPyqW60Wuk', alunoId: 'a1' });
  await chamar('POST', {}, { titulo: 'Para todos', youtubeUrl: 'https://youtu.be/GgJ_ylhf_ao' });
  const r = await chamar('GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.recados.length, 2);
  assert.equal(r.corpo.recados.find((x) => x.titulo === 'Para Ana').alunoNome, 'Ana');
  // Regressão: recados_vistos cria um segundo caminho recados -> alunos; sem indicar a chave o
  // PostgREST responde "more than one relationship was found" e a lista inteira falha (erro 500).
  const pedido = banco.selects.find((s) => s.tabela === 'recados_video' && s.colunas.includes('alunos'));
  assert.match(pedido.colunas, /alunos!recados_video_aluno_id_fkey\(nome\)/);
});
