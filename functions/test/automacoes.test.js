// Automações e cobrança recorrente, recibos e exportação, mensagens do aluno e plano do aluno.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, cortarEm, estado, chamar, arquivos } = require('./_ambiente');
const automacoesApi = require('../api/automacoes');
const pagamentos = require('../api/pagamentos');
const mensagem = require('../api/mensagem-aluno');
const alunosApi = require('../api/alunos');
const caixa = require('../api/caixa');
const { rodarAutomacoes, proximoVencimento, referenciaDe } = require('../jobs/automacoes');
const { configuracao, validar, montar } = require('../lib/automacoes');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });

// Segunda-feira, 7/12/2026, 9h em Brasília.
const SEGUNDA = Date.parse('2026-12-07T12:00:00Z');
const em = (iso) => rodarAutomacoes({ supabase: estado.banco, agora: Date.parse(`${iso}T12:00:00Z`) });

function preparar(extra = {}) {
  arquivos.pushes.length = 0;
  arquivos.bucket.clear();
  arquivos.apagados.length = 0;
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Personal', plano: 'ativo', automacoes: {}, push_token: 'tok-t' },
      { id: 't2', nome: 'Outro', plano: 'ativo', automacoes: {} },
    ],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', push_token: 'tok-a1', genero: 'feminino', idade: 30, meta_semanal: 3 },
      { id: 'a2', treinador_id: 't2', nome: 'Outro Aluno', status: 'ativo', push_token: 'tok-a2' },
    ],
    pagamentos: [],
    notificacoes: [],
    eventos: [],
    automacao_envios: [],
    treino_registros: [],
    treinos_atribuidos: [],
    avaliacoes: [],
    periodos: [],
    avaliacao_modelos: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

test('automações: padrão, validação e textos com marcadores', () => {
  const c = configuracao({});
  assert.equal(c.ativo.pagamento, true);
  assert.equal(c.ativo.treino, false);
  assert.equal(c.ativo.bemestar, true, 'o check-in semanal já vem ligado');
  assert.ok(c.textos.pagamento_atraso.corpo.includes('{valor}'));
  assert.equal(configuracao({ treino: { ativo: true } }).ativo.treino, true);
  assert.ok(validar({}, { ativo: { inexistente: true } }).erro);
  assert.ok(validar({}, { ativo: { treino: 'sim' } }).erro);
  assert.ok(validar({}, { textos: { treino: { titulo: '', corpo: 'x' } } }).erro);
  assert.ok(validar({}, { textos: { inventado: { titulo: 'a', corpo: 'b' } } }).erro);
  const v = validar({ treino: { ativo: true } }, { ativo: { resumo: true }, textos: { treino: { titulo: 'Bora', corpo: 'Hoje tem {treino}' } } }).valor;
  assert.equal(v.treino.ativo, true);
  assert.equal(v.resumo.ativo, true);
  assert.equal(configuracao(v).textos.treino.titulo, 'Bora');
  assert.equal(configuracao(validar(v, { textos: { treino: null } }).valor).textos.treino.titulo, 'Hora do treino');
  const m = montar({ titulo: 'Oi {nome}', corpo: '{valor} em {data}, {x}' }, { nome: 'Rebeca Vaz', valor: 15000, data: '2026-12-10' });
  assert.equal(m.titulo, 'Oi Rebeca');
  assert.ok(m.corpo.includes('150,00') && m.corpo.includes('10/12/2026') && m.corpo.includes('{x}'));
});

test('próximo vencimento e referência do mês', () => {
  assert.equal(proximoVencimento('2026-12-07', 10), '2026-12-10');
  assert.equal(proximoVencimento('2026-12-11', 10), '2027-01-10');
  assert.equal(proximoVencimento('2026-12-10', 10), '2026-12-10');
  assert.equal(referenciaDe('2027-01-10'), 'Janeiro/2027');
});

test('API de automações: lê, liga, edita texto e volta ao padrão; aluno não acessa', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r0 = await chamar(automacoesApi, 'GET');
  assert.equal(r0.corpo.regras.find((r) => r.id === 'pagamento').ativo, true);
  assert.equal(r0.corpo.regras.find((r) => r.id === 'treino').ativo, false);
  const r1 = await chamar(automacoesApi, 'POST', {}, { ativo: { treino: true }, textos: { treino: { titulo: 'Bora treinar', corpo: '{nome}, hoje tem {treino}' } } });
  assert.equal(r1.codigo, 200);
  assert.equal(r1.corpo.regras.find((r) => r.id === 'treino').ativo, true);
  assert.equal(r1.corpo.textos.treino.titulo, 'Bora treinar');
  assert.equal(t.treinadores[0].automacoes.treino.ativo, true);
  assert.equal((await chamar(automacoesApi, 'POST', {}, { ativo: { treino: 'talvez' } })).codigo, 400);
  assert.equal((await chamar(automacoesApi, 'POST', {}, { textos: { treino: null } })).corpo.textos.treino.titulo, 'Hora do treino');
  estado.usuario = aluno();
  assert.equal((await chamar(automacoesApi, 'GET')).codigo, 403);
});

test('job: cria a cobrança do mês 5 dias antes e não duplica', async () => {
  const t = preparar();
  Object.assign(t.alunos[0], { cobranca_auto: true, mensalidade_valor: 15000, dia_vencimento: 10 });
  assert.equal((await em('2026-12-04')).cobrancasCriadas, 0, '6 dias antes: ainda não');
  assert.equal((await em('2026-12-05')).cobrancasCriadas, 1, '5 dias antes');
  const p = t.pagamentos[0];
  assert.deepEqual([p.aluno_id, p.referencia, p.data, p.valor, p.status, p.origem], ['a1', 'Dezembro/2026', '2026-12-10', 15000, 'pendente', 'auto']);
  assert.equal((await em('2026-12-06')).cobrancasCriadas, 0, 'não duplica');
  assert.equal(t.pagamentos.length, 1);
  assert.equal(t.eventos.filter((e) => e.tipo === 'cobranca_criada').length, 1);
});

test('job: lembretes de pagamento nos dias certos, uma vez só, só com plano válido', async () => {
  const t = preparar({ pagamentos: [{ id: 'p1', aluno_id: 'a1', data: '2026-12-10', valor: 15000, referencia: 'Dezembro/2026', status: 'pendente' }] });
  assert.equal((await em('2026-12-06')).lembretesPagamento, 0, '4 dias antes: nada');
  assert.equal((await em('2026-12-07')).lembretesPagamento, 1, '3 dias antes');
  assert.equal((await em('2026-12-07')).lembretesPagamento, 0, 'repetir o mesmo dia não manda de novo');
  assert.equal((await em('2026-12-10')).lembretesPagamento, 1, 'no dia');
  assert.equal((await em('2026-12-11')).lembretesPagamento, 1, '1 dia depois');
  assert.equal((await em('2026-12-14')).lembretesPagamento, 0, '4 dias depois: nada');
  assert.equal((await em('2026-12-17')).lembretesPagamento, 1, '7 dias depois');
  const push = arquivos.pushes.find((m) => m.token === 'tok-a1');
  assert.ok(push.notification.body.includes('150,00'));
  assert.ok(push.webpush.fcmOptions.link.includes('/aluno/pagamentos'));
  assert.equal(t.notificacoes.filter((n) => n.tipo === 'cobranca').length, 4);
  t.pagamentos[0].status = 'pago';
  assert.equal((await em('2026-12-24')).lembretesPagamento, 0, 'pago: para de lembrar');
  t.pagamentos[0].status = 'pendente';
  t.treinadores[0].automacoes = { pagamento: { ativo: false } };
  assert.equal((await em('2026-12-31')).lembretesPagamento, 0, 'desligado');
  t.treinadores[0].automacoes = {};
  t.treinadores[0].plano = 'trial';
  t.treinadores[0].trial_termina_em = '2026-11-01T00:00:00Z';
  t.automacao_envios.length = 0;
  assert.equal((await em('2026-12-10')).lembretesPagamento, 0, 'teste vencido não dispara avisos');
});

test('job: lembrete do treino respeita meta, limite semanal, domingo e ligar/desligar', async () => {
  const t = preparar({ treinos_atribuidos: [{ aluno_id: 'a1', treino_hoje: { title: 'B · Costas' } }] });
  t.treinadores[0].automacoes = { treino: { ativo: true } };
  assert.equal((await em('2026-12-08')).lembretesTreino, 1);
  assert.ok(arquivos.pushes.find((m) => m.token === 'tok-a1').notification.body.includes('B · Costas'));
  assert.equal((await em('2026-12-08')).lembretesTreino, 0, 'no mesmo dia, uma vez só');
  // Meta da semana batida (3 dias): não manda.
  for (const d of ['2026-12-07', '2026-12-08', '2026-12-09']) t.treino_registros.push({ aluno_id: 'a1', created_at: `${d}T15:00:00Z` });
  assert.equal((await em('2026-12-10')).lembretesTreino, 0);
  // Domingo: não manda.
  t.treino_registros.length = 0;
  t.automacao_envios.length = 0;
  assert.equal((await em('2026-12-13')).lembretesTreino, 0);
  // Limite de 3 por semana.
  for (const d of ['2026-12-14', '2026-12-15', '2026-12-16']) await em(d);
  assert.equal((await em('2026-12-17')).lembretesTreino, 0, 'já recebeu 3 nesta semana');
  // Desligado.
  t.automacao_envios.length = 0;
  t.treinadores[0].automacoes = { treino: { ativo: false } };
  assert.equal((await em('2026-12-22')).lembretesTreino, 0);
});

test('job: segunda-feira manda bem-estar e resumo (aluno e treinador); outros dias não', async () => {
  const t = preparar();
  t.treinadores[0].automacoes = { bemestar: { ativo: true }, resumo: { ativo: true } };
  t.treinadores[1].automacoes = { bemestar: { ativo: false } };
  for (const d of ['2026-11-30', '2026-12-02']) t.treino_registros.push({ aluno_id: 'a1', created_at: `${d}T15:00:00Z` });
  const r = await rodarAutomacoes({ supabase: estado.banco, agora: SEGUNDA });
  assert.equal(r.bemestar, 1);
  assert.equal(r.resumos, 1);
  assert.ok(arquivos.pushes.find((m) => m.notification.title === 'Sua semana').notification.body.includes('2 de 3'));
  assert.ok(arquivos.pushes.find((m) => m.token === 'tok-t' && m.data.para === 'treinador'), 'o treinador recebe o balanço');
  assert.ok(t.notificacoes.find((n) => n.tipo === 'resumo_semana' && n.treinador_id === 't1'));
  assert.equal((await rodarAutomacoes({ supabase: estado.banco, agora: SEGUNDA })).bemestar, 0, 'não repete');
  const terca = await em('2026-12-08');
  assert.equal(terca.bemestar + terca.resumos, 0);
});

test('job: sem escolha do personal, o check-in da semana sai na segunda para todos os alunos com aviso', async () => {
  preparar();
  const r = await rodarAutomacoes({ supabase: estado.banco, agora: SEGUNDA });
  assert.equal(r.bemestar, 2);
  assert.equal((await em('2026-12-08')).bemestar, 0, 'só na segunda-feira');
});

test('job: avaliação periódica pede quando passa o intervalo e some quando o aluno avalia', async () => {
  const t = preparar();
  Object.assign(t.alunos[0], { avaliacao_intervalo_dias: 30, avaliacao_modelo_id: 'mod-1' });
  t.avaliacoes.push({ id: 'v1', aluno_id: 'a1', data: '2026-11-20' });
  assert.equal((await em('2026-12-10')).avaliacoes, 0, '20 dias: ainda não');
  assert.equal((await em('2026-12-21')).avaliacoes, 1, '31 dias: pede');
  assert.ok(arquivos.pushes.some((m) => m.webpush?.fcmOptions?.link?.includes('nova=mod-1')));
  assert.equal((await em('2026-12-22')).avaliacoes, 0, 'não pede de novo no mesmo ciclo');
  t.avaliacoes.push({ id: 'v2', aluno_id: 'a1', data: '2026-12-22' });
  assert.equal((await em('2027-01-10')).avaliacoes, 0, 'avaliou há 19 dias');
});

test('baixa grava a data do pagamento; recibo e exportação respeitam quem pode ver', async () => {
  const t = preparar({
    pagamentos: [
      { id: 'p1', aluno_id: 'a1', data: '2026-12-10', valor: 15000, referencia: 'Dezembro/2026', status: 'pendente' },
      { id: 'p9', aluno_id: 'a2', data: '2026-12-10', valor: 100, referencia: 'x', status: 'pago' },
    ],
  });
  estado.usuario = treinador();
  assert.equal((await chamar(pagamentos, 'GET', { acao: 'recibo', id: 'p1' })).codigo, 404, 'pendente não tem recibo');
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'marcar' }, { id: 'p1', status: 'pago' })).codigo, 200);
  assert.ok(t.pagamentos[0].pago_em, 'pago_em gravado');
  const rec = await chamar(pagamentos, 'GET', { acao: 'recibo', id: 'p1' });
  assert.equal(rec.corpo.recibo.valor, 15000);
  assert.equal(rec.corpo.recibo.alunoNome, 'Rebeca Vaz');
  assert.equal((await chamar(pagamentos, 'GET', { acao: 'recibo', id: 'p9' })).codigo, 404, 'aluno de outro treinador');
  estado.usuario = aluno();
  assert.equal((await chamar(pagamentos, 'GET', { acao: 'recibo', id: 'p1' })).codigo, 200, 'o aluno vê o próprio recibo');
  assert.equal((await chamar(pagamentos, 'GET', { acao: 'recibo', id: 'p9' })).codigo, 404);
  assert.equal((await chamar(pagamentos, 'GET', { acao: 'exportar', de: '2026-12-01', ate: '2026-12-31' })).codigo, 403, 'aluno não exporta');
  estado.usuario = treinador();
  const ex = await chamar(pagamentos, 'GET', { acao: 'exportar', de: '2026-12-01', ate: '2026-12-31' });
  assert.equal(ex.corpo.linhas.length, 1, 'só as cobranças dos alunos dele');
  assert.equal(ex.corpo.linhas[0].status, 'pago');
  assert.equal((await chamar(pagamentos, 'GET', { acao: 'exportar', de: '2026-12-31', ate: '2026-12-01' })).codigo, 400);
  assert.equal((await chamar(pagamentos, 'GET', { acao: 'exportar', de: 'ontem', ate: 'hoje' })).codigo, 400);
});

test('mensagem do aluno: cai na caixa do treinador com push, com limite por hora', async () => {
  const t = preparar();
  estado.usuario = aluno();
  assert.equal((await chamar(mensagem, 'POST', {}, { tipo: 'faltar' })).codigo, 200);
  const n = t.notificacoes[0];
  assert.deepEqual([n.treinador_id, n.aluno_id, n.tipo], ['t1', 'a1', 'mensagem_aluno']);
  assert.ok(n.titulo.includes('Rebeca') && n.titulo.includes('faltar'));
  assert.ok(arquivos.pushes.find((m) => m.token === 'tok-t'));
  assert.equal((await chamar(mensagem, 'POST', {}, { tipo: 'outro' })).codigo, 400, 'recado vazio');
  assert.equal((await chamar(mensagem, 'POST', {}, { tipo: 'outro', texto: 'Cheguei atrasado' })).codigo, 200);
  assert.equal((await chamar(mensagem, 'POST', {}, { tipo: 'hack' })).codigo, 400);
  t.notificacoes.forEach((x) => (x.enviado_em = new Date().toISOString()));
  for (let i = 0; i < 9; i++) t.notificacoes.push({ treinador_id: 't1', aluno_id: 'a1', tipo: 'mensagem_aluno', enviado_em: new Date().toISOString() });
  assert.equal((await chamar(mensagem, 'POST', {}, { tipo: 'duvida' })).codigo, 429);
  estado.usuario = treinador();
  assert.equal((await chamar(mensagem, 'POST', {}, { tipo: 'duvida' })).codigo, 403);
  assert.ok((await chamar(caixa, 'GET')).corpo.itens.some((i) => i.tipo === 'mensagem_aluno'));
});

test('plano do aluno: mensalidade, vencimento, cobrança automática, FC máxima e avaliação combinada', async () => {
  const t = preparar({ avaliacao_modelos: [{ id: '11111111-1111-1111-1111-111111111111', treinador_id: 't1', nome: 'Meu', campos: [] }] });
  estado.usuario = treinador();
  const at = (corpo) => chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', ...corpo });
  assert.equal((await at({ mensalidadeValor: 15000, diaVencimento: 10, cobrancaAuto: true, fcMax: 185, avaliacaoIntervaloDias: 30, avaliacaoModeloId: 'basica' })).codigo, 200);
  const a = t.alunos[0];
  assert.deepEqual([a.mensalidade_valor, a.dia_vencimento, a.cobranca_auto, a.fc_max, a.avaliacao_intervalo_dias, a.avaliacao_modelo_id], [15000, 10, true, 185, 30, 'basica']);
  assert.equal((await at({ avaliacaoModeloId: '11111111-1111-1111-1111-111111111111' })).codigo, 200, 'modelo do próprio treinador');
  assert.equal((await at({ avaliacaoModeloId: '22222222-2222-2222-2222-222222222222' })).codigo, 400, 'modelo que não existe');
  assert.equal((await at({ diaVencimento: 31 })).codigo, 400);
  assert.equal((await at({ mensalidadeValor: -5 })).codigo, 400);
  assert.equal((await at({ fcMax: 300 })).codigo, 400);
  assert.equal((await at({ avaliacaoIntervaloDias: 10 })).codigo, 400);
  assert.equal((await at({ cobrancaAuto: 'sim' })).codigo, 400);
  assert.equal((await at({ mensalidadeValor: null, diaVencimento: null, fcMax: null })).codigo, 200);
  assert.equal(a.mensalidade_valor, null);
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a2', mensalidadeValor: 1 })).codigo, 404, 'aluno de outro treinador');
});

test('GET /api/automacoes diz quantos alunos ativos têm push ativado (inclusive acima de 1000)', async () => {
  const alunos = Array.from({ length: 1100 }, (_, i) => ({ id: `a${i}`, treinador_id: 't1', status: 'ativo', push_token: i % 2 ? 'tok' : null }));
  alunos.push({ id: 'x1', treinador_id: 't1', status: 'inativo', push_token: 'tok' }, { id: 'x2', treinador_id: 't2', status: 'ativo', push_token: 'tok' });
  estado.usuario = { role: 'treinador', uid: 'u-t1', treinadorId: 't1' };
  estado.banco = cortarEm(criarBanco({ treinadores: [{ id: 't1', nome: 'Ana', automacoes: null, lembretes_auto: false }], alunos }));
  const r = await chamar(automacoesApi, 'GET');
  assert.equal(r.codigo, 200);
  assert.deepEqual(r.corpo.alunosComPush, { comAviso: 550, total: 1100 });
});
