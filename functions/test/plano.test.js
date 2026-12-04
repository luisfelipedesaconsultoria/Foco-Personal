// Plano fixo do treinador (R$ 29,90/mês): situação da assinatura, pagamento registrado pelo admin,
// tela "Meu plano" e avisos do job diário.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const { situacaoAssinatura, somarMeses, referenciaDoMes, PRECO_MENSAL, CARENCIA_DIAS } = require('../lib/planos');
const adminTreinadores = require('../api/admin/treinadores');
const assinatura = require('../api/assinatura');
const configAdmin = require('../api/admin/config');
const { avisarAssinaturas } = require('../jobs/assinaturas');

const DIA = 86400000;
const em = (dias, base = Date.now()) => new Date(base + dias * DIA).toISOString();

test('o plano é fixo em R$ 29,90', () => {
  assert.equal(PRECO_MENSAL, 2990);
  assert.equal(situacaoAssinatura({ plano: 'trial', trial_termina_em: em(3) }).valor, 2990);
});

test('teste grátis: conta os dias e vira só leitura quando vence', () => {
  const s = situacaoAssinatura({ plano: 'trial', trial_termina_em: em(3) });
  assert.equal(s.estado, 'trial');
  assert.equal(s.diasRestantes, 3);
  assert.equal(s.somenteLeitura, false);
  const v = situacaoAssinatura({ plano: 'trial', trial_termina_em: em(-1) });
  assert.equal(v.estado, 'trial_vencido');
  assert.equal(v.somenteLeitura, true);
});

test('plano ativo: em dia, em atraso (carência) e vencido', () => {
  assert.equal(situacaoAssinatura({ plano: 'ativo', plano_ate: em(10) }).estado, 'ativo');
  const atraso = situacaoAssinatura({ plano: 'ativo', plano_ate: em(-2) });
  assert.equal(atraso.estado, 'em_atraso');
  assert.equal(atraso.somenteLeitura, false, 'na carência tudo continua liberado');
  const vencido = situacaoAssinatura({ plano: 'ativo', plano_ate: em(-(CARENCIA_DIAS + 1)) });
  assert.equal(vencido.estado, 'vencido');
  assert.equal(vencido.somenteLeitura, true);
  const cortesia = situacaoAssinatura({ plano: 'ativo', plano_ate: null });
  assert.equal(cortesia.estado, 'ativo');
  assert.equal(cortesia.somenteLeitura, false, 'sem vencimento nunca bloqueia');
});

test('somar meses respeita o fim do mês e vira o ano', () => {
  assert.equal(somarMeses('2026-01-31T12:00:00Z').toISOString(), '2026-02-28T12:00:00.000Z');
  assert.equal(somarMeses('2028-01-31T12:00:00Z').toISOString(), '2028-02-29T12:00:00.000Z');
  assert.equal(somarMeses('2026-12-15T09:00:00Z').toISOString(), '2027-01-15T09:00:00.000Z');
  assert.equal(somarMeses('2026-05-10T00:00:00Z', 3).toISOString(), '2026-08-10T00:00:00.000Z');
  assert.equal(referenciaDoMes('2026-12-04T00:00:00Z'), 'dez/2026');
});

function prepararAdmin(treinadores) {
  estado.usuario = { role: 'admin', uid: 'adm', email: 'adm@exemplo.com' };
  estado.banco = criarBanco({ treinadores, alunos: [], assinatura_pagamentos: [], eventos: [], plataforma_config: [] });
  return estado.banco.tabelas;
}

test('admin registra o pagamento: ativa o plano, soma 1 mês e guarda o histórico', async () => {
  const t = prepararAdmin([{ id: 't1', nome: 'LF', plano: 'trial', trial_termina_em: em(2), mensalidade: 2990, assinatura_solicitada_em: em(-1) }]);
  const antes = Date.now();
  const r = await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinadores[0].plano, 'ativo');
  assert.equal(t.treinadores[0].trial_termina_em, null);
  assert.equal(t.treinadores[0].assinatura_solicitada_em, null, 'pedido atendido');
  const dias = (new Date(t.treinadores[0].plano_ate).getTime() - antes) / DIA;
  assert.ok(dias > 27 && dias < 32, `vale por 1 mês (${dias.toFixed(1)} dias)`);
  assert.equal(t.assinatura_pagamentos.length, 1);
  assert.equal(t.assinatura_pagamentos[0].valor, 2990);
  assert.equal(t.assinatura_pagamentos[0].origem, 'manual');
});

test('renovar antes de vencer soma a partir do fim do período, não de hoje', async () => {
  const fim = em(10);
  const t = prepararAdmin([{ id: 't1', nome: 'LF', plano: 'ativo', plano_ate: fim, mensalidade: 2990 }]);
  await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true });
  assert.equal(t.treinadores[0].plano_ate, somarMeses(fim).toISOString());
});

test('renovar depois de vencido conta a partir de hoje', async () => {
  const t = prepararAdmin([{ id: 't1', nome: 'LF', plano: 'ativo', plano_ate: em(-20), mensalidade: 2990 }]);
  const antes = Date.now();
  await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true });
  const dias = (new Date(t.treinadores[0].plano_ate).getTime() - antes) / DIA;
  assert.ok(dias > 27 && dias < 32);
});

test('pagamento de vários meses e valor combinado; entradas inválidas são recusadas', async () => {
  const t = prepararAdmin([{ id: 't1', nome: 'LF', plano: 'trial', trial_termina_em: em(1), mensalidade: null }]);
  const r = await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true, meses: 3 });
  assert.equal(r.codigo, 200);
  assert.equal(t.assinatura_pagamentos[0].valor, 2990 * 3, 'sem valor combinado vale o preço do plano');
  assert.equal(t.treinadores[0].mensalidade, 2990, 'fixa o valor do plano');
  assert.match(t.assinatura_pagamentos[0].referencia, /\+3 meses/);
  assert.equal((await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true, meses: 13 })).codigo, 400);
  assert.equal((await chamar(adminTreinadores, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true, valor: -5 })).codigo, 400);
  assert.equal(t.assinatura_pagamentos.length, 1, 'recusados não gravam nada');
});

test('lista do admin traz estado e receita só de quem está em dia ou na carência', async () => {
  prepararAdmin([
    { id: 't1', nome: 'Em dia', plano: 'ativo', plano_ate: em(15), mensalidade: 2990, created_at: em(-5) },
    { id: 't2', nome: 'Na carência', plano: 'ativo', plano_ate: em(-1), mensalidade: 2990, created_at: em(-6) },
    { id: 't3', nome: 'Vencido', plano: 'ativo', plano_ate: em(-30), mensalidade: 2990, created_at: em(-7) },
    { id: 't4', nome: 'Teste', plano: 'trial', trial_termina_em: em(4), mensalidade: 2990, created_at: em(-8) },
  ]);
  const r = await chamar(adminTreinadores, 'GET');
  assert.equal(r.codigo, 200);
  assert.deepEqual(r.corpo.treinadores.map((x) => x.estado), ['ativo', 'em_atraso', 'vencido', 'trial']);
  assert.equal(r.corpo.stats.mrr, 2990 * 2);
  assert.equal(r.corpo.stats.emAtraso, 2);
});

test('"Meu plano": situação, histórico e Pix da plataforma só quando configurado', async () => {
  const t = prepararAdmin([{ id: 't1', nome: 'LF', plano: 'ativo', plano_ate: em(12), mensalidade: 2990 }]);
  t.assinatura_pagamentos.push({ id: 'p1', treinador_id: 't1', valor: 2990, referencia: 'dez/2026', periodo_ate: em(12), pago_em: em(-18) });
  t.assinatura_pagamentos.push({ id: 'p2', treinador_id: 'outro', valor: 2990, referencia: 'dez/2026', periodo_ate: em(12), pago_em: em(-1) });
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u1' };
  delete process.env.PLATAFORMA_PIX_CHAVE;
  let r = await chamar(assinatura, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.estado, 'ativo');
  assert.equal(r.corpo.valor, 2990);
  assert.equal(r.corpo.pix, null);
  assert.equal(r.corpo.pagamentos.length, 1, 'só os pagamentos dele');
  process.env.PLATAFORMA_PIX_CHAVE = 'pix@foco.exemplo';
  r = await chamar(assinatura, 'GET');
  assert.deepEqual(r.corpo.pix, { chave: 'pix@foco.exemplo' }, 'sem cadastro no app usa a variável de ambiente');
  t.plataforma_config.push({ chave: 'pix_chave', valor: 'cadastrada@no.app' });
  r = await chamar(assinatura, 'GET');
  assert.deepEqual(r.corpo.pix, { chave: 'cadastrada@no.app' }, 'a chave cadastrada pelo admin vale mais');
  delete process.env.PLATAFORMA_PIX_CHAVE;
  t.plataforma_config.length = 0;
  // aluno e admin não veem a assinatura do treinador
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u2' };
  assert.equal((await chamar(assinatura, 'GET')).codigo, 403);
});

test('pedir para assinar registra o pedido', async () => {
  const t = prepararAdmin([{ id: 't1', nome: 'LF', plano: 'trial', trial_termina_em: em(-1), mensalidade: 2990 }]);
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u1', somenteLeitura: true };
  const r = await chamar(assinatura, 'POST');
  assert.equal(r.codigo, 200);
  assert.ok(t.treinadores[0].assinatura_solicitada_em);
});

test('job diário avisa o treinador uma vez por período e nunca avisa aluno', async () => {
  const t = prepararAdmin([
    { id: 't1', nome: 'Teste acabando', plano: 'trial', trial_termina_em: em(1), mensalidade: 2990 },
    { id: 't2', nome: 'Plano vencendo', plano: 'ativo', plano_ate: em(2), mensalidade: 2990 },
    { id: 't3', nome: 'Em dia', plano: 'ativo', plano_ate: em(20), mensalidade: 2990 },
    { id: 't4', nome: 'Em atraso', plano: 'ativo', plano_ate: em(-2), mensalidade: 2990 },
    { id: 't5', nome: 'Vencido', plano: 'ativo', plano_ate: em(-40), mensalidade: 2990 },
    { id: 't6', nome: 'Teste vencido', plano: 'trial', trial_termina_em: em(-3), mensalidade: 2990 },
    { id: 't7', nome: 'Teste longe', plano: 'trial', trial_termina_em: em(6), mensalidade: 2990 },
  ]);
  t.notificacoes = [];
  t.automacao_envios = [];
  arquivos.pushes.length = 0;
  const r1 = await avisarAssinaturas({ supabase: estado.banco });
  assert.equal(r1.avisos, 5, 'em dia e teste longe não recebem aviso');
  assert.deepEqual(t.notificacoes.map((n) => n.treinador_id).sort(), ['t1', 't2', 't4', 't5', 't6']);
  assert.ok(t.notificacoes.every((n) => n.tipo === 'assinatura' && n.aluno_id === null));
  const r2 = await avisarAssinaturas({ supabase: estado.banco });
  assert.equal(r2.avisos, 0, 'segunda rodada no mesmo dia não repete');
  assert.equal(t.notificacoes.length, 5);
});

test('admin cadastra a chave Pix da plataforma e o treinador passa a vê-la', async () => {
  const t = prepararAdmin([{ id: 't1', nome: 'LF', plano: 'ativo', plano_ate: em(2), mensalidade: 2990 }]);
  delete process.env.PLATAFORMA_PIX_CHAVE;
  assert.equal((await chamar(configAdmin, 'GET')).corpo.pixChave, '');
  assert.equal((await chamar(configAdmin, 'POST', {}, { pixChave: '  11999998888  ' })).codigo, 200);
  assert.equal(t.plataforma_config.length, 1);
  assert.equal((await chamar(configAdmin, 'GET')).corpo.pixChave, '11999998888', 'guarda sem espaços');
  await chamar(configAdmin, 'POST', {}, { pixChave: 'nova@chave.com' });
  assert.equal(t.plataforma_config.length, 1, 'regravar não duplica');
  assert.equal(t.plataforma_config[0].valor, 'nova@chave.com');
  assert.equal((await chamar(configAdmin, 'POST', {}, { pixChave: 'a'.repeat(141) })).codigo, 400);
  assert.equal((await chamar(configAdmin, 'POST', {}, { pixChave: 'linha1\nlinha2' })).codigo, 400);
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u1' };
  assert.equal((await chamar(assinatura, 'GET')).corpo.pix.chave, 'nova@chave.com');
  assert.equal((await chamar(configAdmin, 'GET')).codigo, 403, 'treinador não acessa as configurações da plataforma');
  estado.usuario = { role: 'admin', uid: 'adm', email: 'adm@exemplo.com' };
  await chamar(configAdmin, 'POST', {}, { pixChave: '' });
  assert.equal(t.plataforma_config.length, 0, 'vazio apaga');
});
