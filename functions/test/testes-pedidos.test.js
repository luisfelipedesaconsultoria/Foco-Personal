// Pedidos de teste ao aluno online: o pedido que nasce da anamnese, a aprovação do personal, o registro do aluno e as permissões.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const api = require('../api/testes-pedidos');
const diagnostico = require('../api/diagnostico');
const { aposAnamnese } = require('../lib/testes-pedidos');
const { rodarLembretesDeTestes } = require('../jobs/testes-pedidos');
const { regraAtiva } = require('../lib/automacoes');
const { destinoPadrao } = require('../lib/destinos');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id });

function preparar({ alunos, regras, tabelas } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', push_token: 'tok-t1', plano: 'ativo', plano_ate: null, regras: regras || {}, automacoes: {} }, { id: 't2', nome: 'Outro', push_token: 'tok-t2' }],
    alunos: alunos || [{ id: 'a1', treinador_id: 't1', nome: 'Ana Lima', status: 'ativo', tipo: 'consultoria', idade: 34, push_token: 'tok-a1', nivel: 'iniciante', objetivo: 'emagrecimento', regras: {} }],
    diagnosticos_aluno: [], anamneses: [], testes_pedidos: [], notificacoes: [], treino_sessoes: [], treino_registros: [], treino_feedbacks: [], treinos_atribuidos: [], pagamentos: [],
    ...tabelas,
  });
  return estado.banco.tabelas;
}
const pedidos = () => estado.banco.tabelas.testes_pedidos;

test('regras novas existem e os avisos têm destino', () => {
  for (const id of ['testes_pedido', 'testes_lembrete', 't_testes_feitos']) assert.equal(regraAtiva({}, id), true, id);
  assert.equal(destinoPadrao('aluno', 'testes_pedido'), '/aluno/testes');
  assert.equal(destinoPadrao('treinador', 'testes_feitos', 'a1'), '/treinador/alunos/a1?aba=evolucao');
});

test('aluno online responde a anamnese: o pedido sai sozinho e o aluno é avisado', async () => {
  preparar();
  estado.usuario = aluno();
  const r = await chamar(diagnostico, 'POST', {}, { respostas: { objetivo: 'emagrecimento', experiencia: 'nunca' } });
  assert.equal(r.codigo, 200);
  assert.equal(pedidos().length, 1);
  assert.equal(pedidos()[0].status, 'pendente');
  assert.equal(pedidos()[0].origem, 'automatico');
  assert.ok(pedidos()[0].testes.length >= 2 && pedidos()[0].testes.every((t) => t.estado === 'pendente' && t.motivo));
  const aviso = estado.banco.tabelas.notificacoes.find((n) => n.tipo === 'testes_pedido');
  assert.ok(aviso && aviso.aluno_id === 'a1' && aviso.destino === '/aluno/testes');
  assert.ok(arquivos.pushes.some((p) => p.token === 'tok-a1' && p.data.destino === '/aluno/testes'));
});

test('só na primeira resposta: editar a anamnese depois não cria outro pedido', async () => {
  preparar();
  estado.usuario = aluno();
  await chamar(diagnostico, 'POST', {}, { respostas: { objetivo: 'saude' } });
  pedidos()[0].status = 'concluido';
  await chamar(diagnostico, 'POST', {}, { respostas: { objetivo: 'forca' } });
  assert.equal(pedidos().length, 1);
});

test('aluno presencial: nada é pedido (o personal vê a sugestão no atendimento)', async () => {
  preparar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', tipo: 'presencial', idade: 34, push_token: 'tok-a1', regras: {} }] });
  assert.deepEqual(await aposAnamnese(estado.banco, 'a1'), { criado: false, motivo: 'presencial' });
  assert.equal(pedidos().length, 0);
});

test('envio automático desligado: o pedido espera o OK do personal, que é avisado', async () => {
  preparar({ regras: { testes: { pedirAuto: false } } });
  const r = await aposAnamnese(estado.banco, 'a1');
  assert.equal(r.criado, true);
  assert.equal(r.enviado, false);
  assert.equal(pedidos()[0].status, 'aguardando_aprovacao');
  assert.ok(!estado.banco.tabelas.notificacoes.some((n) => n.tipo === 'testes_pedido'), 'o aluno ainda não foi avisado');
  assert.ok(estado.banco.tabelas.notificacoes.some((n) => n.tipo === 'testes_feitos' && n.treinador_id === 't1' && !n.aluno_id === false));
  // O aluno ainda não enxerga o pedido.
  estado.usuario = aluno();
  assert.equal((await chamar(api, 'GET')).corpo.pedido, null);
  // O personal envia.
  estado.usuario = treinador();
  assert.equal((await chamar(api, 'POST', {}, { acao: 'enviar', alunoId: 'a1' })).codigo, 200);
  assert.equal(pedidos()[0].status, 'pendente');
  assert.ok(estado.banco.tabelas.notificacoes.some((n) => n.tipo === 'testes_pedido'));
  estado.usuario = aluno();
  assert.equal((await chamar(api, 'GET')).corpo.pedido.testes.length, pedidos()[0].testes.length);
});

test('regra de sugerir desligada, para todos ou só para este aluno: nada é criado', async () => {
  preparar({ regras: { testes: { sugerir: false } } });
  assert.equal((await aposAnamnese(estado.banco, 'a1')).motivo, 'desligado');
  preparar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', tipo: 'consultoria', idade: 30, push_token: 'x', regras: { testes: { sugerir: false } } }] });
  assert.equal((await aposAnamnese(estado.banco, 'a1')).motivo, 'desligado');
  estado.usuario = treinador();
  assert.equal((await chamar(api, 'GET', { alunoId: 'a1' })).corpo.ativo, false);
});

test('menor de idade: o pedido espera o personal, mesmo com o envio automático ligado', async () => {
  preparar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Davi', status: 'ativo', tipo: 'consultoria', idade: 15, modalidade: 'jovens', push_token: 'x', regras: {} }] });
  const r = await aposAnamnese(estado.banco, 'a1');
  assert.equal(r.criado, false, 'criança só tem testes presenciais: não há o que pedir em casa');
});

test('saúde em vermelho: nada é pedido ao aluno', async () => {
  preparar({ tabelas: { diagnosticos_aluno: [{ aluno_id: 'a1', respostas: { condicoes: ['cardiopatia'] }, respondido_em: '2026-12-01' }] } });
  assert.deepEqual(await aposAnamnese(estado.banco, 'a1'), { criado: false, motivo: 'saude' });
});

test('o aluno registra os resultados: entram no histórico de testes e o personal é avisado', async () => {
  preparar();
  await aposAnamnese(estado.banco, 'a1');
  const p = pedidos()[0];
  const [t1, t2] = p.testes.map((t) => t.nome);
  estado.usuario = aluno();
  const ruim = await chamar(api, 'POST', {}, { acao: 'registrar', pedidoId: p.id, resultados: [{ nome: 'Agachamento livre', valor: 100 }] });
  assert.equal(ruim.codigo, 400, 'teste que não está no pedido');
  assert.equal((await chamar(api, 'POST', {}, { acao: 'registrar', pedidoId: p.id, resultados: [{ nome: t1, valor: -3 }] })).codigo, 400);
  const r = await chamar(api, 'POST', {}, { acao: 'registrar', pedidoId: p.id, resultados: [{ nome: t1, valor: 540 }], pulados: [t2] });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(r.corpo.feitos, 1);
  const sessao = estado.banco.tabelas.treino_sessoes[0];
  assert.equal(sessao.registrada_por, 'aluno');
  assert.equal(sessao.titulo, 'Testes físicos');
  assert.ok(estado.banco.tabelas.treino_registros.some((x) => x.exercicio_nome === t1));
  assert.equal(pedidos()[0].testes.find((t) => t.nome === t1).estado, 'feito');
  assert.equal(pedidos()[0].testes.find((t) => t.nome === t2).estado, 'pulado');
  const aviso = estado.banco.tabelas.notificacoes.find((n) => n.tipo === 'testes_feitos' && n.treinador_id === 't1');
  assert.ok(aviso);
});

test('quando o último teste é resolvido o pedido conclui; depois disso não dá para registrar de novo', async () => {
  preparar();
  await aposAnamnese(estado.banco, 'a1');
  const p = pedidos()[0];
  const feitos = p.testes.map((t) => ({ nome: t.nome, valor: 20 }));
  estado.usuario = aluno();
  assert.equal((await chamar(api, 'POST', {}, { acao: 'registrar', pedidoId: p.id, resultados: feitos })).corpo.concluido, true);
  assert.equal(pedidos()[0].status, 'concluido');
  assert.equal((await chamar(api, 'POST', {}, { acao: 'registrar', pedidoId: p.id, resultados: feitos })).codigo, 404);
});

test('o personal pede testes: só os simples e seguros, um pedido aberto por vez, e só para o próprio aluno', async () => {
  preparar();
  estado.usuario = treinador();
  const duro = await chamar(api, 'POST', {}, { acao: 'pedir', alunoId: 'a1', testes: ['Teste de Cooper: corrida de 12 minutos (metros)'] });
  assert.equal(duro.codigo, 400);
  assert.match(duro.corpo.error, /sozinho/);
  const ok = await chamar(api, 'POST', {}, { acao: 'pedir', alunoId: 'a1', testes: ['Prancha abdominal (segundos)', 'Caminhada de 6 minutos (metros)'] });
  assert.equal(ok.codigo, 200, JSON.stringify(ok.corpo));
  assert.equal(pedidos()[0].origem, 'personal');
  assert.equal((await chamar(api, 'POST', {}, { acao: 'pedir', alunoId: 'a1' })).codigo, 409);
  assert.equal((await chamar(api, 'POST', {}, { acao: 'dispensar', alunoId: 'a1' })).codigo, 200);
  assert.equal(pedidos()[0].status, 'dispensado');
  estado.usuario = treinador('t2');
  assert.ok([403, 404].includes((await chamar(api, 'GET', { alunoId: 'a1' })).codigo));
  assert.ok([403, 404].includes((await chamar(api, 'POST', {}, { acao: 'pedir', alunoId: 'a1' })).codigo));
});

test('pedir testes a aluno presencial é recusado', async () => {
  preparar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', tipo: 'presencial', idade: 40, regras: {} }] });
  estado.usuario = treinador();
  const r = await chamar(api, 'POST', {}, { acao: 'pedir', alunoId: 'a1' });
  assert.equal(r.codigo, 400);
  assert.match(r.corpo.error, /atendimento/);
});

test('o personal lê a sugestão do aluno, com o pedido aberto', async () => {
  preparar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', tipo: 'presencial', idade: 70, regras: {} }] });
  estado.usuario = treinador();
  const r = await chamar(api, 'GET', { alunoId: 'a1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.ativo, true);
  assert.equal(r.corpo.sugestao.publico, 'idosos');
  assert.equal(r.corpo.pedido, null);
});

test('lembretes: um aos 3 dias, outro aos 7, nunca mais; respeita a regra do personal', async () => {
  preparar();
  await aposAnamnese(estado.banco, 'a1');
  const dia = 24 * 60 * 60 * 1000;
  const enviado = Date.parse(pedidos()[0].enviado_em);
  assert.equal((await rodarLembretesDeTestes({ supabase: estado.banco, agora: enviado + 2 * dia })).lembretes, 0);
  assert.equal((await rodarLembretesDeTestes({ supabase: estado.banco, agora: enviado + 3 * dia })).lembretes, 1);
  assert.equal((await rodarLembretesDeTestes({ supabase: estado.banco, agora: enviado + 4 * dia })).lembretes, 0);
  assert.equal((await rodarLembretesDeTestes({ supabase: estado.banco, agora: enviado + 7 * dia })).lembretes, 1);
  assert.equal((await rodarLembretesDeTestes({ supabase: estado.banco, agora: enviado + 30 * dia })).lembretes, 0);
  assert.equal(pedidos()[0].lembretes, 2);
  preparar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', tipo: 'consultoria', idade: 34, push_token: 'x', regras: { automacoes: { testes_lembrete: false } } }] });
  await aposAnamnese(estado.banco, 'a1');
  assert.equal((await rodarLembretesDeTestes({ supabase: estado.banco, agora: Date.parse(pedidos()[0].enviado_em) + 3 * dia })).lembretes, 0);
});
