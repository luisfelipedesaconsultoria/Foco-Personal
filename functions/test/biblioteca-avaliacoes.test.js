// Biblioteca (meus exercícios, versão minha, admin x treinador), avaliações físicas, progressão,
// caixa de entrada e push por conta.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const exercicios = require('../api/exercicios');
const templates = require('../api/treinos-templates');
const avaliacoes = require('../api/avaliacoes');
const progressao = require('../api/progressao');
const caixa = require('../api/caixa');
const salvarToken = require('../api/save-push-token');
const { calcular, validarMedidas } = require('../lib/avaliacoes');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id });
const aluno = () => ({ role: 'aluno', treinadorId: 't1', alunoId: 'a1' });
const admin = () => ({ role: 'admin', email: 'admin@exemplo.com' });

function preparar(extra = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', push_token: 'tok-treinador' }, { id: 't2' }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca', genero: 'feminino', idade: 30, push_token: 'tok-aluno', peso_kg: 70 },
      { id: 'a2', treinador_id: 't2', nome: 'Outro', genero: 'masculino', idade: 30 },
    ],
    exercicios: [
      { id: 'e1', treinador_id: null, compartilhado: true, nome: 'Supino reto', grupo_muscular: 'Peito', equipamento: 'Barra', created_at: '2026-01-01' },
      { id: 'e2', treinador_id: null, compartilhado: true, nome: 'Agachamento', grupo_muscular: 'Quadríceps', equipamento: 'Barra', created_at: '2026-01-01' },
      { id: 'e3', treinador_id: 't1', compartilhado: false, nome: 'Meu remo', created_at: '2026-02-01' },
      { id: 'e4', treinador_id: 't2', compartilhado: false, nome: 'Do outro treinador', created_at: '2026-02-01' },
    ],
    treinos_templates: [
      { id: 'm1', treinador_id: null, compartilhado: true, nome: 'ABC', dias: [], exercicios: [] },
      { id: 'm2', treinador_id: 't1', compartilhado: false, nome: 'Meu modelo', dias: [], exercicios: [] },
    ],
    periodos: [],
    avaliacoes: [],
    notificacoes: [],
    eventos: [],
    treino_registros: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

// ---------- biblioteca ----------
test('treinador vê os dele e os da plataforma, nunca os de outro treinador', async () => {
  preparar();
  estado.usuario = treinador();
  const r = await chamar(exercicios, 'GET');
  const nomes = r.corpo.exercicios.map((e) => e.nome).sort();
  assert.deepEqual(nomes, ['Agachamento', 'Meu remo', 'Supino reto']);
  assert.equal(r.corpo.exercicios.find((e) => e.nome === 'Meu remo').meu, true);
  assert.equal(r.corpo.exercicios.find((e) => e.nome === 'Supino reto').editavel, false);
});

test('treinador edita exercício da plataforma: nasce a versão dele e o original não muda', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(exercicios, 'POST', { acao: 'atualizar', id: 'e1' }, { videoUrl: 'https://youtu.be/abc12345678', explicacao: 'Minha dica' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.versao, true);
  const original = t.exercicios.find((e) => e.id === 'e1');
  assert.equal(original.video_url, undefined, 'original intacto');
  const versao = t.exercicios.find((e) => e.id === r.corpo.id);
  assert.equal(versao.treinador_id, 't1');
  assert.equal(versao.compartilhado, false);
  assert.equal(versao.origem_id, 'e1');
  assert.equal(versao.nome, 'Supino reto');
  assert.equal(versao.equipamento, 'Barra');
  assert.equal(versao.explicacao, 'Minha dica');

  // A biblioteca dele mostra a versão no lugar do original; a de outro treinador ainda vê o original.
  const lista = (await chamar(exercicios, 'GET')).corpo.exercicios;
  assert.equal(lista.filter((e) => e.nome === 'Supino reto').length, 1);
  assert.equal(lista.find((e) => e.nome === 'Supino reto').minhaVersao, true);
  estado.usuario = treinador('t2');
  const outro = (await chamar(exercicios, 'GET')).corpo.exercicios.find((e) => e.nome === 'Supino reto');
  assert.equal(outro.minhaVersao, false);
  assert.equal(outro.id, 'e1');

  // Editar de novo atualiza a mesma versão (não cria outra).
  estado.usuario = treinador();
  const de_novo = await chamar(exercicios, 'POST', { acao: 'atualizar', id: 'e1' }, { explicacao: 'Outra dica' });
  assert.equal(de_novo.corpo.id, r.corpo.id);
  assert.equal(t.exercicios.filter((e) => e.origem_id === 'e1').length, 1);
});

test('treinador não apaga exercício da plataforma, mas apaga o próprio e a própria versão', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const negado = await chamar(exercicios, 'POST', { acao: 'excluir', id: 'e2' });
  assert.equal(negado.codigo, 403);
  assert.ok(t.exercicios.find((e) => e.id === 'e2'));
  assert.equal((await chamar(exercicios, 'POST', { acao: 'excluir', id: 'e3' })).codigo, 200);
  assert.equal((await chamar(exercicios, 'POST', { acao: 'excluir', id: 'e4' })).codigo, 404, 'exercício de outro treinador');
  // Apagar a versão devolve o original.
  const v = await chamar(exercicios, 'POST', { acao: 'atualizar', id: 'e2' }, { explicacao: 'x' });
  assert.equal((await chamar(exercicios, 'POST', { acao: 'excluir', id: v.corpo.id })).codigo, 200);
  const lista = (await chamar(exercicios, 'GET')).corpo.exercicios;
  assert.equal(lista.find((e) => e.nome === 'Agachamento').id, 'e2');
});

test('treinador cria exercício como "meu"; admin cria e edita os da plataforma', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const novo = await chamar(exercicios, 'POST', {}, { nome: 'Remada x', equipamento: 'Halteres', grupoMuscular: 'Costas' });
  assert.equal(novo.codigo, 200);
  const criado = t.exercicios.find((e) => e.id === novo.corpo.id);
  assert.equal(criado.treinador_id, 't1');
  assert.equal(criado.compartilhado, false);
  assert.equal((await chamar(exercicios, 'POST', {}, { nome: 'Y', equipamento: 'Foguete' })).codigo, 400);

  estado.usuario = admin();
  const doAdmin = await chamar(exercicios, 'POST', {}, { nome: 'Da plataforma' });
  assert.equal(t.exercicios.find((e) => e.id === doAdmin.corpo.id).compartilhado, true);
  assert.equal((await chamar(exercicios, 'POST', { acao: 'atualizar', id: 'e1' }, { explicacao: 'Oficial' })).codigo, 200);
  assert.equal(t.exercicios.find((e) => e.id === 'e1').explicacao, 'Oficial');
  assert.equal((await chamar(exercicios, 'POST', { acao: 'atualizar', id: 'e3' }, { explicacao: 'x' })).codigo, 404, 'admin não mexe no exercício de um treinador');
  const lista = (await chamar(exercicios, 'GET')).corpo.exercicios;
  assert.ok(lista.every((e) => e.compartilhado), 'admin só vê os da plataforma');
});

test('modelos de treino: admin mantém os da plataforma; treinador só os dele', async () => {
  const t = preparar();
  const corpo = { nome: 'Novo', dias: [{ nome: 'A', exercicios: [{ nome: 'Supino', series: [{ reps: 10 }] }] }] };
  estado.usuario = admin();
  const criado = await chamar(templates, 'POST', {}, corpo);
  assert.equal(criado.codigo, 200);
  assert.equal(t.treinos_templates.find((x) => x.id === criado.corpo.id).compartilhado, true);
  assert.equal((await chamar(templates, 'POST', { acao: 'atualizar', id: 'm1' }, { ...corpo, nome: 'ABC v2' })).codigo, 200);
  assert.equal((await chamar(templates, 'POST', { acao: 'atualizar', id: 'm2' }, corpo)).codigo, 404, 'modelo de treinador não é do admin');
  assert.equal((await chamar(templates, 'GET')).corpo.templates.every((x) => x.compartilhado), true);
  estado.usuario = treinador();
  assert.equal((await chamar(templates, 'POST', { acao: 'atualizar', id: 'm1' }, corpo)).codigo, 404, 'treinador não edita o da plataforma');
  assert.equal((await chamar(templates, 'POST', { acao: 'excluir', id: 'm1' })).codigo, 404, 'nem apaga');
  assert.equal((await chamar(templates, 'POST', { acao: 'excluir', id: 'm2' })).codigo, 200);
});

// ---------- avaliações ----------
test('cálculos: IMC, cintura/altura, gordura por dobras (Jackson e Pollock) e Cooper', () => {
  const b = calcular('basica', { peso: 80, altura: 180, cintura: 90, quadril: 100 });
  assert.equal(b.imc, 24.7);
  assert.equal(b.classificacaoImc, 'Peso adequado');
  assert.equal(b.relacaoCinturaAltura, 0.5);
  assert.equal(b.relacaoCinturaQuadril, 0.9);
  assert.equal(calcular('dobras', { peitoral: 10, abdominal: 20, coxa: 15, peso: 80 }, { genero: 'masculino', idade: 30 }).gordura, 13.6);
  assert.equal(calcular('dobras', { triceps: 15, suprailiaca: 15, coxa: 25 }, { genero: 'feminino', idade: 30 }).gordura, 22.5);
  assert.ok(calcular('dobras', { coxa: 15 }, {}).aviso, 'sem sexo não calcula');
  assert.equal(calcular('desempenho', { corrida_12min: 2400 }).vo2max, 42.4);
  assert.ok(validarMedidas('basica', { peso: 900, altura: 170 }).erro);
  assert.ok(validarMedidas('basica', { peso: 70 }).erro, 'altura é obrigatória');
  assert.ok(validarMedidas('inexistente', {}).erro);
  assert.deepEqual(validarMedidas('basica', { peso: '70,5', altura: '170', lixo: 1 }).medidas, { peso: 70.5, altura: 170 });
});

test('aluno registra avaliação: resultado calculado, evolução, peso do cadastro, aviso e push ao treinador', async () => {
  const t = preparar();
  estado.usuario = aluno();
  const r = await chamar(avaliacoes, 'POST', {}, { tipo: 'basica', medidas: { peso: 66.8, altura: 165, cintura: 71 }, observacoes: 'Em jejum' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.avaliacao.resultado.imc, 24.5);
  assert.equal(r.corpo.avaliacao.origem, 'aluno');
  const p = t.periodos[0];
  assert.deepEqual([p.peso, p.cintura, p.gordura], [66.8, 71, null]);
  assert.equal(p.origem, 'aluno');
  assert.equal(t.avaliacoes[0].periodo_id, p.id);
  assert.equal(t.alunos[0].peso_kg, 66.8);
  const aviso = t.notificacoes.find((n) => n.tipo === 'avaliacao_recebida');
  assert.equal(aviso.treinador_id, 't1');
  const push = arquivos.pushes.find((m) => m.token === 'tok-treinador');
  assert.ok(push, 'treinador recebe push no próprio aparelho');
  assert.equal(push.data.para, 'treinador');
  assert.ok(push.webpush.fcmOptions.link.includes('para=treinador'));
  assert.deepEqual(t.eventos.map((e) => e.tipo), ['avaliacao_registrada']);
});

test('recusa medida fora da faixa, data futura e tipo inventado', async () => {
  const t = preparar();
  estado.usuario = aluno();
  const post = (corpo) => chamar(avaliacoes, 'POST', {}, corpo);
  assert.equal((await post({ tipo: 'basica', medidas: { peso: 900, altura: 170 } })).codigo, 400);
  assert.equal((await post({ tipo: 'basica', medidas: { peso: 70, altura: 170 }, data: '2999-01-01' })).codigo, 400);
  assert.equal((await post({ tipo: 'basica', medidas: { peso: 70, altura: 170 }, data: 'ontem' })).codigo, 400);
  assert.equal((await post({ tipo: 'vodu', medidas: { peso: 70 } })).codigo, 400);
  assert.equal(t.avaliacoes.length, 0);
});

test('dobras usam sexo e idade do cadastro; sem eles pedem a informação no corpo', async () => {
  preparar();
  estado.usuario = aluno();
  const r = await chamar(avaliacoes, 'POST', {}, { tipo: 'dobras', medidas: { triceps: 15, suprailiaca: 15, coxa: 25, peso: 60 } });
  assert.equal(r.corpo.avaliacao.resultado.gordura, 22.5);
  assert.equal(r.corpo.avaliacao.resultado.massaMagraKg, 46.5);
});

test('treinador registra para o aluno dele (aluno é avisado), mas não para o de outro treinador', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const ok = await chamar(avaliacoes, 'POST', {}, { alunoId: 'a1', tipo: 'basica', medidas: { peso: 70, altura: 170 } });
  assert.equal(ok.corpo.avaliacao.origem, 'treinador');
  assert.ok(arquivos.pushes.find((m) => m.token === 'tok-aluno' && m.data.para === 'aluno'));
  assert.ok(t.notificacoes.find((n) => n.aluno_id === 'a1' && n.titulo === 'Nova avaliação registrada'));
  assert.equal((await chamar(avaliacoes, 'POST', {}, { alunoId: 'a2', tipo: 'basica', medidas: { peso: 70, altura: 170 } })).codigo, 404);
  assert.equal((await chamar(avaliacoes, 'GET', { alunoId: 'a2' })).codigo, 404);
  assert.equal((await chamar(avaliacoes, 'GET', { alunoId: 'a1' })).corpo.avaliacoes.length, 1);
});

test('comentário do treinador avisa o aluno; aluno não comenta; pedido só uma vez por 12 horas', async () => {
  const t = preparar();
  estado.usuario = aluno();
  const av = await chamar(avaliacoes, 'POST', {}, { tipo: 'basica', medidas: { peso: 70, altura: 170 } });
  const id = av.corpo.avaliacao.id;
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'comentar' }, { id, comentario: 'oi' })).codigo, 403);

  estado.usuario = treinador();
  arquivos.pushes.length = 0;
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'comentar' }, { id, comentario: '' })).codigo, 400);
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'comentar' }, { id, comentario: 'Ótima evolução' })).codigo, 200);
  assert.equal(t.avaliacoes[0].comentario_treinador, 'Ótima evolução');
  assert.ok(arquivos.pushes.find((m) => m.token === 'tok-aluno'));
  estado.usuario = treinador('t2');
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'comentar' }, { id, comentario: 'invasão' })).codigo, 404);

  estado.usuario = treinador();
  t.notificacoes.forEach((n) => (n.enviado_em = new Date(Date.now() - 20 * 3600 * 1000).toISOString()));
  const pedido = await chamar(avaliacoes, 'POST', { acao: 'pedir' }, { alunoId: 'a1', tipo: 'dobras' });
  assert.equal(pedido.codigo, 200);
  assert.ok(t.notificacoes.find((n) => n.tipo === 'avaliacao_pedida'));
  assert.ok(arquivos.pushes.at(-1).webpush.fcmOptions.link.includes('nova=dobras'));
  t.notificacoes.find((n) => n.tipo === 'avaliacao_pedida').enviado_em = new Date().toISOString();
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'pedir' }, { alunoId: 'a1' })).codigo, 429);
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'pedir' }, { alunoId: 'a1', tipo: 'xx' })).codigo, 400);
});

test('apagar: o aluno apaga o que registrou (e o ponto da evolução); o treinador não apaga o do aluno', async () => {
  const t = preparar();
  estado.usuario = aluno();
  const av = await chamar(avaliacoes, 'POST', {}, { tipo: 'basica', medidas: { peso: 70, altura: 170 } });
  estado.usuario = treinador();
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'excluir' }, { id: av.corpo.avaliacao.id })).codigo, 403);
  estado.usuario = aluno();
  assert.equal((await chamar(avaliacoes, 'POST', { acao: 'excluir' }, { id: av.corpo.avaliacao.id })).codigo, 200);
  assert.equal(t.avaliacoes.length, 0);
  assert.equal(t.periodos.length, 0);
});

// ---------- progressão ----------
const diasAtras = (n, h = 12) => new Date(Date.now() - n * 86400000 - (12 - h) * 3600000).toISOString();

test('progressão: recorde, variação, tendência, recordes recentes e semanas', async () => {
  const supinos = [[21, 50], [14, 52.5], [7, 55], [1, 60]];
  const remadas = [[20, 40], [13, 40], [6, 40]];
  const regs = [
    ...supinos.map(([d, c]) => ({ aluno_id: 'a1', exercicio_nome: 'Supino', reps: 8, carga: c, created_at: diasAtras(d) })),
    ...remadas.map(([d, c]) => ({ aluno_id: 'a1', exercicio_nome: 'Remada', reps: 10, carga: c, created_at: diasAtras(d) })),
    { aluno_id: 'a1', exercicio_nome: 'Supino', reps: 8, carga: 40, created_at: diasAtras(1, 11.99) },
    { aluno_id: 'a2', exercicio_nome: 'Do outro aluno', reps: 8, carga: 100, created_at: diasAtras(1) },
  ];
  preparar({ treino_registros: regs });
  estado.usuario = aluno();
  const r = await chamar(progressao, 'GET');
  assert.equal(r.codigo, 200);
  const sup = r.corpo.exercicios.find((e) => e.nome === 'Supino');
  assert.equal(sup.vezes, 4);
  assert.equal(sup.recorde.carga, 60);
  assert.equal(sup.tendencia, 'subindo');
  assert.equal(sup.variacaoPct, 20);
  assert.equal(r.corpo.exercicios.find((e) => e.nome === 'Remada').tendencia, 'estavel');
  assert.deepEqual(r.corpo.recordesRecentes.map((x) => x.nome), ['Supino']);
  assert.equal(r.corpo.semanas.length, 12);
  assert.ok(r.corpo.semanas.at(-1).volumeKg >= 0);
  assert.equal(r.corpo.exercicios.some((e) => e.nome === 'Do outro aluno'), false, 'só os dados do aluno logado');
  assert.equal(r.corpo.totais.melhorando, 1);

  estado.usuario = treinador();
  assert.equal((await chamar(progressao, 'GET')).codigo, 400);
  assert.equal((await chamar(progressao, 'GET', { alunoId: 'a2' })).codigo, 404, 'aluno de outro treinador');
  assert.equal((await chamar(progressao, 'GET', { alunoId: 'a1' })).corpo.exercicios.length, 2);
});

// ---------- caixa de entrada ----------
test('caixa do treinador: lista só o que os alunos fizeram, marca como lido', async () => {
  const agora = new Date().toISOString();
  const t = preparar({
    notificacoes: [
      { id: 'n1', treinador_id: 't1', aluno_id: 'a1', tipo: 'checkin_recebido', titulo: 'Check-in', corpo: 'x', enviado_em: agora, lido: false },
      { id: 'n2', treinador_id: 't1', aluno_id: 'a1', tipo: 'aviso', titulo: 'Aviso em massa', corpo: 'x', enviado_em: agora, lido: false },
      { id: 'n3', treinador_id: 't2', aluno_id: 'a2', tipo: 'checkin_recebido', titulo: 'Do outro', corpo: 'x', enviado_em: agora, lido: false },
    ],
  });
  estado.usuario = treinador();
  const r = await chamar(caixa, 'GET');
  assert.deepEqual(r.corpo.itens.map((i) => i.id), ['n1']);
  assert.equal(r.corpo.naoLidos, 1);
  assert.equal((await chamar(caixa, 'POST', { acao: 'lidas' }, { ids: ['n1'] })).codigo, 200);
  assert.equal(t.notificacoes.find((n) => n.id === 'n1').lido, true);
  assert.equal(t.notificacoes.find((n) => n.id === 'n3').lido, false, 'não mexe nos avisos de outro treinador');
  estado.usuario = aluno();
  assert.equal((await chamar(caixa, 'GET')).codigo, 403);
});

// ---------- push por conta ----------
test('push: o aparelho serve a uma conta só (aluno, treinador ou administração)', async () => {
  const t = preparar();
  t.alunos[0].push_token = null;
  t.treinadores[0].push_token = null;

  estado.usuario = aluno();
  assert.equal((await chamar(salvarToken, 'POST', {}, { token: 'celular-1' })).codigo, 200);
  assert.equal(t.alunos[0].push_token, 'celular-1');

  // O mesmo celular passa a ser do treinador: o aluno deixa de receber ali.
  estado.usuario = treinador();
  assert.equal((await chamar(salvarToken, 'POST', {}, { token: 'celular-1' })).codigo, 200);
  assert.equal(t.treinadores[0].push_token, 'celular-1');
  assert.equal(t.alunos[0].push_token, null);

  // A administração também usa o aparelho (só para os avisos do suporte) e ele sai da conta do aluno.
  estado.usuario = admin();
  const r = await chamar(salvarToken, 'POST', {}, { token: 'celular-1' });
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos[0].push_token, null, 'o aparelho deixou de ser do aluno');
  assert.deepEqual(t.admin_aparelhos.map((a) => a.token), ['celular-1']);

  assert.equal(t.treinadores[0].push_token, null);

  // E volta para o aluno: sai da lista da administração.
  estado.usuario = aluno();
  await chamar(salvarToken, 'POST', {}, { token: 'celular-1' });
  assert.equal(t.alunos[0].push_token, 'celular-1');
  assert.equal(t.admin_aparelhos.length, 0);

  await chamar(salvarToken, 'POST', { acao: 'remover' }, {});
  assert.equal(t.alunos[0].push_token, null);
});
