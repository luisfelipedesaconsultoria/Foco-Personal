// Administração (pacote dinheiro e segurança): histórico e estorno de pagamento, vencimentos e atrasos,
// regras do plano editáveis, registro de ações e aviso de pedido de assinatura.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const { situacaoAssinatura, definirRegrasDoPlano, CARENCIA_DIAS } = require('../lib/planos');
const { validarConfigPlano, configPlano } = require('../lib/config-plataforma');
const { resumoFinanceiro, planejarEstorno, limparMotivo, mesDe } = require('../lib/financeiro-admin');
const { resumoDiarioAdmin } = require('../lib/admin-painel');
const { avisarAssinaturas } = require('../jobs/assinaturas');
const financeiro = require('../api/admin/financeiro');
const auditoria = require('../api/admin/auditoria');
const config = require('../api/admin/config');
const treinadoresAdmin = require('../api/admin/treinadores');
const assinatura = require('../api/assinatura');
const cadastroTreinador = require('../api/cadastro-treinador');

const DIA = 86400000;
const em = (dias, base = Date.now()) => new Date(base + dias * DIA).toISOString();

function preparar(treinadores = [], extras = {}) {
  definirRegrasDoPlano(null);
  estado.usuario = { role: 'admin', uid: 'adm', email: 'adm@exemplo.com' };
  estado.banco = criarBanco({ treinadores, alunos: [], assinatura_pagamentos: [], assinatura_estornos: [], admin_auditoria: [], plataforma_config: [], eventos: [], admin_aparelhos: [], ...extras });
  return estado.banco.tabelas;
}

// ---------- contas puras ----------

test('resumo: recebido no mês, mês anterior, vencimentos de 30 dias e atrasos', () => {
  const agora = new Date('2026-12-15T15:00:00Z').getTime();
  const r = resumoFinanceiro({
    agora,
    precoPadrao: 2990,
    treinadores: [
      { id: 'a', nome: 'Em dia', estado: 'ativo', planoAte: em(10, agora), mensalidade: 5000 },
      { id: 'b', nome: 'Longe', estado: 'ativo', planoAte: em(60, agora), mensalidade: 2990 },
      { id: 'c', nome: 'Atrasado', estado: 'em_atraso', planoAte: em(-2, agora), mensalidade: null },
      { id: 'd', nome: 'Vencido', estado: 'vencido', planoAte: em(-20, agora), mensalidade: 2990 },
      { id: 'e', nome: 'Cortesia', estado: 'ativo', planoAte: null, mensalidade: 0 },
      { id: 'f', nome: 'Teste', estado: 'trial', planoAte: null, mensalidade: 2990 },
    ],
    pagamentos: [
      { valor: 2990, pagoEm: '2026-12-02T12:00:00Z', estornado: false },
      { valor: 5000, pagoEm: '2026-12-10T12:00:00Z', estornado: false },
      { valor: 9999, pagoEm: '2026-12-11T12:00:00Z', estornado: true },
      { valor: 2990, pagoEm: '2026-11-20T12:00:00Z', estornado: false },
      { valor: 100, pagoEm: '2026-07-01T12:00:00Z', estornado: false },
    ],
  });
  assert.equal(r.recebidoMes, 7990, 'estornado não conta');
  assert.equal(r.recebidoMesAnterior, 2990);
  assert.equal(r.mrr, 5000 + 2990 + 2990 + 0, 'ativos e em atraso; sem valor combinado vale o padrão');
  assert.deepEqual(r.vencem30.map((t) => t.id), ['a'], 'só quem vence em até 30 dias');
  assert.equal(r.vencem30[0].dias, 10);
  assert.equal(r.vencem30Total, 5000);
  assert.deepEqual(r.atrasados.map((t) => t.id), ['d', 'c'], 'o mais atrasado primeiro');
  assert.equal(r.atrasados[1].valor, 2990);
  assert.equal(r.emAbertoTotal, 5980);
  assert.equal(r.semVencimento, 1);
  assert.equal(r.serie.length, 6);
  assert.deepEqual(r.serie.map((m) => m.rotulo), ['jul/26', 'ago/26', 'set/26', 'out/26', 'nov/26', 'dez/26']);
  assert.equal(r.serie[0].total, 100);
  assert.equal(r.serie[5].total, 7990);
});

test('o mês vira no horário de Brasília', () => {
  assert.equal(mesDe(new Date('2026-12-01T02:00:00Z').getTime()), '2026-11', '23h do dia 30 em Brasília ainda é novembro');
  assert.equal(mesDe(new Date('2026-12-01T03:00:00Z').getTime()), '2026-12');
});

test('estorno: só o pagamento mais recente, e o vencimento volta ao do anterior', () => {
  const pags = [
    { id: 'p1', periodo_ate: '2026-11-15T00:00:00Z', pago_em: '2026-10-15T00:00:00Z', estornado: false },
    { id: 'p2', periodo_ate: '2026-12-15T00:00:00Z', pago_em: '2026-11-14T00:00:00Z', estornado: false },
  ];
  assert.deepEqual(planejarEstorno(pags, 'p2'), { planoAte: '2026-11-15T00:00:00Z' });
  assert.throws(() => planejarEstorno(pags, 'p1'), /mais recente/);
  assert.throws(() => planejarEstorno(pags, 'nao-existe'), /não encontrado/);
  assert.throws(() => planejarEstorno([{ ...pags[0], estornado: true }, pags[1]], 'p1'), /já foi estornado/);
  // sem anterior: o vencimento volta para o dia em que o pagamento foi registrado
  assert.deepEqual(planejarEstorno([pags[0]], 'p1'), { planoAte: '2026-10-15T00:00:00Z' });
  // com o mais novo já estornado, o anterior passa a ser o mais recente
  assert.deepEqual(planejarEstorno([pags[0], { ...pags[1], estornado: true }], 'p1'), { planoAte: '2026-10-15T00:00:00Z' });
  assert.throws(() => limparMotivo('  '), /motivo/);
  assert.equal(limparMotivo('  digitei  +12   por engano '), 'digitei +12 por engano');
});

test('regras do plano: valida limites e aceita null para voltar ao padrão', () => {
  assert.deepEqual(validarConfigPlano({ preco: 3990, trialDias: 14, carenciaDias: null }), { preco: 3990, trialDias: 14, carenciaDias: null });
  assert.deepEqual(validarConfigPlano({}), {});
  assert.throws(() => validarConfigPlano({ preco: 50 }), /preço/);
  assert.throws(() => validarConfigPlano({ trialDias: 0 }), /teste/);
  assert.throws(() => validarConfigPlano({ carenciaDias: 31 }), /carência/);
  assert.throws(() => validarConfigPlano({ preco: 'abc' }), /preço/);
  assert.throws(() => validarConfigPlano({ preco: 29.9 }), /preço/, 'o preço vem em centavos inteiros');
});

test('carência e preço editados mudam a situação da assinatura', () => {
  const t = { plano: 'ativo', plano_ate: em(-(CARENCIA_DIAS + 2)), mensalidade: null };
  assert.equal(situacaoAssinatura(t).estado, 'vencido');
  assert.equal(situacaoAssinatura(t, Date.now(), { preco: 4990, carenciaDias: CARENCIA_DIAS + 5 }).estado, 'em_atraso');
  assert.equal(situacaoAssinatura(t, Date.now(), { preco: 4990, carenciaDias: 0 }).valor, 4990);
  definirRegrasDoPlano({ preco: 3500, carenciaDias: 10 });
  assert.equal(situacaoAssinatura(t).estado, 'em_atraso', 'sem passar a configuração, vale a lida pela instância');
  assert.equal(situacaoAssinatura(t).valor, 3500);
  definirRegrasDoPlano(null);
});

test('resumo do dia da administração só aparece quando há o que fazer', () => {
  assert.equal(resumoDiarioAdmin([{ estado: 'ativo', diasRestantes: 20 }, { estado: 'trial', diasRestantes: 6 }]), null);
  const r = resumoDiarioAdmin([
    { estado: 'ativo', diasRestantes: 2 },
    { estado: 'em_atraso', diasRestantes: -1 },
    { estado: 'vencido', diasRestantes: -9 },
    { estado: 'trial', diasRestantes: 1, pedido: true },
  ]);
  assert.equal(r.titulo, 'Resumo da plataforma');
  assert.equal(r.corpo, '1 pedido de assinatura · 2 em atraso · 1 vencendo em até 3 dias · 1 teste acabando.');
});

// ---------- API ----------

test('só o admin lê o financeiro e o registro de ações', async () => {
  preparar();
  for (const h of [financeiro, auditoria, config]) {
    estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u1' };
    assert.equal((await chamar(h, 'GET')).codigo, 403);
    estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u2' };
    assert.equal((await chamar(h, 'GET')).codigo, 403);
  }
});

test('financeiro: resumo, últimos pagamentos com o nome do treinador e os pagamentos de um só treinador', async () => {
  const t = preparar([
    { id: 't1', nome: 'Ana', marca: 'Studio Ana', plano: 'ativo', plano_ate: em(8), mensalidade: 2990 },
    { id: 't2', nome: 'Beto', plano: 'ativo', plano_ate: em(-2), mensalidade: 4000 },
  ]);
  t.assinatura_pagamentos.push(
    { id: 'p1', treinador_id: 't1', valor: 2990, referencia: 'dez/2026', periodo_ate: em(8), origem: 'manual', pago_em: new Date().toISOString() },
    { id: 'p2', treinador_id: 't2', valor: 4000, referencia: 'nov/2026', periodo_ate: em(-2), origem: 'manual', pago_em: em(-33) }
  );
  const r = await chamar(financeiro, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.resumo.mrr, 2990 + 4000);
  assert.equal(r.corpo.resumo.recebidoMes, 2990);
  assert.deepEqual(r.corpo.resumo.vencem30.map((x) => x.nome), ['Studio Ana']);
  assert.equal(r.corpo.resumo.atrasados[0].nome, 'Beto');
  assert.equal(r.corpo.pagamentos[0].treinador, 'Studio Ana', 'o mais novo primeiro');
  const um = await chamar(financeiro, 'GET', { treinadorId: 't2' });
  assert.deepEqual(um.corpo.pagamentos.map((p) => p.id), ['p2']);
});

test('estornar: marca o pagamento, devolve o vencimento e deixa registro; segunda vez e motivo vazio são recusados', async () => {
  const anterior = em(-3);
  const t = preparar([{ id: 't1', nome: 'Ana', marca: 'Studio Ana', plano: 'ativo', plano_ate: em(27), mensalidade: 2990 }]);
  t.assinatura_pagamentos.push(
    { id: 'p1', treinador_id: 't1', valor: 2990, referencia: 'nov/2026', periodo_ate: anterior, origem: 'manual', pago_em: em(-33) },
    { id: 'p2', treinador_id: 't1', valor: 35880, referencia: 'dez/2026 +12 meses', periodo_ate: em(27), origem: 'manual', pago_em: em(-3) }
  );
  assert.equal((await chamar(financeiro, 'POST', { acao: 'estornar' }, { pagamentoId: 'p2', motivo: ' ' })).codigo, 400, 'precisa de motivo');
  assert.equal((await chamar(financeiro, 'POST', { acao: 'estornar' }, { pagamentoId: 'p1', motivo: 'engano' })).codigo, 409, 'só o mais recente');
  assert.equal(t.assinatura_estornos.length, 0, 'recusados não gravam nada');

  const r = await chamar(financeiro, 'POST', { acao: 'estornar' }, { pagamentoId: 'p2', motivo: 'Digitei +12 por engano' });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinadores[0].plano_ate, anterior, 'volta ao fim do pagamento anterior');
  assert.equal(t.assinatura_estornos.length, 1);
  assert.equal(t.assinatura_estornos[0].motivo, 'Digitei +12 por engano');
  assert.equal(t.assinatura_pagamentos.length, 2, 'o pagamento fica no histórico');
  assert.equal(t.admin_auditoria.length, 1);
  assert.equal(t.admin_auditoria[0].acao, 'estorno');
  assert.match(t.admin_auditoria[0].resumo, /R\$ 358,80/);
  assert.equal(t.admin_auditoria[0].por, 'adm@exemplo.com');

  assert.equal((await chamar(financeiro, 'POST', { acao: 'estornar' }, { pagamentoId: 'p2', motivo: 'de novo' })).codigo, 409, 'já estornado');
  const lista = await chamar(financeiro, 'GET', { treinadorId: 't1' });
  const p2 = lista.corpo.pagamentos.find((p) => p.id === 'p2');
  assert.equal(p2.estornado, true);
  assert.equal(p2.estornoMotivo, 'Digitei +12 por engano');
  // o estornado não entra no recebido
  const geral = await chamar(financeiro, 'GET');
  assert.equal(geral.corpo.resumo.recebidoMes, 0, 'o de 33 dias atrás é do mês passado e o de 3 dias atrás foi estornado');
});

test('estornar não mexe no vencimento de quem voltou para o teste', async () => {
  const t = preparar([{ id: 't1', nome: 'Ana', plano: 'trial', trial_termina_em: em(5), plano_ate: null, mensalidade: 2990 }]);
  t.assinatura_pagamentos.push({ id: 'p1', treinador_id: 't1', valor: 2990, referencia: 'dez/2026', periodo_ate: em(25), origem: 'manual', pago_em: em(-5) });
  const r = await chamar(financeiro, 'POST', { acao: 'estornar' }, { pagamentoId: 'p1', motivo: 'devolvido' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.planoAte, null);
  assert.equal(t.treinadores[0].plano_ate, null);
  assert.equal(t.treinadores[0].plano, 'trial');
});

test('registro de ações: pagamento, mensalidade, teste e link entram na ordem, e o filtro funciona', async () => {
  const t = preparar([{ id: 't1', nome: 'Ana', marca: 'Studio Ana', email: 'ana@x.com', plano: 'trial', trial_termina_em: em(2), mensalidade: 2990 }]);
  await chamar(treinadoresAdmin, 'POST', { acao: 'atualizar' }, { id: 't1', estenderTrialDias: 7 });
  await chamar(treinadoresAdmin, 'POST', { acao: 'atualizar' }, { id: 't1', registrarPagamento: true, mensalidade: 3990 });
  await chamar(treinadoresAdmin, 'POST', { acao: 'atualizar' }, { id: 't1', mensalidade: 4500 });
  await chamar(treinadoresAdmin, 'POST', { acao: 'reenviar-convite' }, { id: 't1' });
  assert.deepEqual(t.admin_auditoria.map((l) => l.acao), ['trial', 'pagamento', 'mensalidade', 'link']);
  assert.match(t.admin_auditoria[1].resumo, /R\$ 39,90/);
  assert.match(t.admin_auditoria[1].resumo, /mensalidade R\$ 29,90 → R\$ 39,90/);
  assert.match(t.admin_auditoria[2].resumo, /R\$ 39,90 → R\$ 45,00/);
  const r = await chamar(auditoria, 'GET', {});
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.registros.length, 4);
  assert.equal(r.corpo.registros[0].rotulo.length > 0, true);
  const so = await chamar(auditoria, 'GET', { acao: 'pagamento' });
  assert.deepEqual(so.corpo.registros.map((l) => l.acao), ['pagamento']);
  const deOutro = await chamar(auditoria, 'GET', { treinadorId: 'outro' });
  assert.equal(deOutro.corpo.registros.length, 0);
});

test('configurações: salva preço, teste e carência, registra a mudança e volta ao padrão com null', async () => {
  const t = preparar();
  let r = await chamar(config, 'GET');
  assert.deepEqual(r.corpo.plano, { preco: 2990, trialDias: 7, carenciaDias: 5 });
  assert.deepEqual(r.corpo.padrao, { preco: 2990, trialDias: 7, carenciaDias: 5 });

  r = await chamar(config, 'POST', {}, { plano: { preco: 3990, trialDias: 14, carenciaDias: 10 } });
  assert.equal(r.codigo, 200);
  assert.deepEqual(r.corpo.plano, { preco: 3990, trialDias: 14, carenciaDias: 10 });
  assert.equal(t.admin_auditoria.at(-1).acao, 'config_plano');
  assert.match(t.admin_auditoria.at(-1).resumo, /preço R\$ 29,90 → R\$ 39,90/);

  assert.equal((await chamar(config, 'POST', {}, { plano: { preco: 5 } })).codigo, 400, 'valor fora do limite não grava');
  assert.equal((await chamar(config, 'GET')).corpo.plano.preco, 3990);

  r = await chamar(config, 'POST', {}, { plano: { preco: null, trialDias: null, carenciaDias: null } });
  assert.deepEqual(r.corpo.plano, { preco: 2990, trialDias: 7, carenciaDias: 5 });
  assert.equal(t.plataforma_config.filter((c) => c.chave.startsWith('plano_')).length, 0);

  assert.equal((await chamar(config, 'POST', {}, {})).codigo, 400, 'sem nada para salvar');
});

test('configurações: a chave Pix continua funcionando e a troca é registrada sem mostrar a chave inteira', async () => {
  const t = preparar();
  const r = await chamar(config, 'POST', {}, { pixChave: 'pagamentos@foco.exemplo' });
  assert.equal(r.codigo, 200);
  assert.equal(t.plataforma_config.find((c) => c.chave === 'pix_chave').valor, 'pagamentos@foco.exemplo');
  assert.equal(t.admin_auditoria[0].acao, 'config_pix');
  assert.doesNotMatch(t.admin_auditoria[0].resumo, /pagamentos@foco\.exemplo/);
  await chamar(config, 'POST', {}, { pixChave: '' });
  assert.equal(t.plataforma_config.find((c) => c.chave === 'pix_chave'), undefined);
});

test('o preço e a carência cadastrados valem nos cadastros e na situação do treinador', async () => {
  const t = preparar([{ id: 't1', nome: 'Ana', plano: 'ativo', plano_ate: em(-7), mensalidade: null, firebase_uid: 'u1' }]);
  await chamar(config, 'POST', {}, { plano: { preco: 4990, trialDias: 10, carenciaDias: 10 } });
  const lista = await chamar(treinadoresAdmin, 'GET');
  assert.equal(lista.corpo.treinadores[0].estado, 'em_atraso', '7 dias vencido com 10 de carência');
  assert.equal(lista.corpo.stats.mrr, 4990, 'sem valor combinado vale o novo preço');
  const publico = await chamar(cadastroTreinador, 'GET');
  assert.equal(publico.corpo.trialDias, 10);
  assert.equal(publico.corpo.preco, 4990);
  assert.equal(t.treinadores.length, 1);
  definirRegrasDoPlano(null);
});

test('pedir para assinar avisa a administração uma única vez', async () => {
  const t = preparar([{ id: 't1', nome: 'Ana', marca: 'Studio Ana', plano: 'trial', trial_termina_em: em(-1), mensalidade: 2990 }], {});
  t.admin_aparelhos.push({ token: 'tok-admin', atualizado_em: '2026-01-01' });
  arquivos.pushes.length = 0;
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u1', somenteLeitura: true };
  assert.equal((await chamar(assinatura, 'POST')).codigo, 200);
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(arquivos.pushes[0].data.para, 'admin');
  assert.equal(arquivos.pushes[0].data.destino, '/admin/treinadores');
  assert.match(arquivos.pushes[0].notification.body, /Studio Ana/);
  assert.ok(t.treinadores[0].assinatura_solicitada_em);
  await chamar(assinatura, 'POST');
  assert.equal(arquivos.pushes.length, 1, 'repetir o pedido não repete o aviso');
});

test('o job das 9h manda um resumo para a administração', async () => {
  const t = preparar([
    { id: 't1', nome: 'Ana', plano: 'ativo', plano_ate: em(-2), mensalidade: 2990 },
    { id: 't2', nome: 'Beto', plano: 'ativo', plano_ate: em(2), mensalidade: 2990 },
    { id: 't3', nome: 'Caio', plano: 'ativo', plano_ate: em(20), mensalidade: 2990 },
  ]);
  t.admin_aparelhos.push({ token: 'tok-admin', atualizado_em: '2026-01-01' });
  arquivos.pushes.length = 0;
  const r = await avisarAssinaturas({ supabase: estado.banco });
  assert.equal(r.resumoAdmin, true);
  const doAdmin = arquivos.pushes.filter((p) => p.data && p.data.para === 'admin');
  assert.equal(doAdmin.length, 1);
  assert.equal(doAdmin[0].notification.body, '1 em atraso · 1 vencendo em até 3 dias.');
  // ninguém precisando de atenção: nenhum aviso para a administração
  arquivos.pushes.length = 0;
  const calmo = preparar([{ id: 't3', nome: 'Caio', plano: 'ativo', plano_ate: em(20), mensalidade: 2990 }]);
  calmo.admin_aparelhos.push({ token: 'tok-admin', atualizado_em: '2026-01-01' });
  const r2 = await avisarAssinaturas({ supabase: estado.banco });
  assert.equal(r2.resumoAdmin, undefined);
  assert.equal(arquivos.pushes.length, 0);
});

test('configPlano guarda a leitura por um minuto e ignora valor fora dos limites', async () => {
  const t = preparar();
  t.plataforma_config.push({ chave: 'plano_preco', valor: '3500' }, { chave: 'plano_trial_dias', valor: '999' });
  const c = await configPlano(estado.banco);
  assert.equal(c.preco, 3500);
  assert.equal(c.trialDias, 7, 'valor inválido no banco cai no padrão');
  t.plataforma_config.length = 0;
  assert.equal((await configPlano(estado.banco)).preco, 3500, 'dentro de um minuto não lê de novo');
  definirRegrasDoPlano(null);
});
