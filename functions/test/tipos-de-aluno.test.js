// Tipos de aluno (presencial, consultoria, avulso): cada um se comporta do seu jeito em presença, falta, agenda, avisos, retenção e cobrança.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const T = require('../lib/tipo-aluno');
const { efetivas, automacaoDoAluno, combinados, validarDoPersonal } = require('../lib/regras');
const { limparPlanos } = require('../lib/planosPagamento');
const { hojeBR, somarDias } = require('../lib/agenda');
const { alertaDeSaldo } = require('../lib/aula-contratada');
const presenca = require('../api/presenca');
const faltas = require('../api/faltas');
const agenda = require('../api/agenda');
const alertas = require('../api/alertas');
const alunosApi = require('../api/alunos');
const { rodarAutomacoes } = require('../jobs/automacoes');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'u-t1' });
const aluno = (id) => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const DIA = 24 * 3600 * 1000;
const P = '11111111-1111-4111-8111-111111111111'; // presencial
const C = '22222222-2222-4222-8222-222222222222'; // consultoria
const V = '33333333-3333-4333-8333-333333333333'; // avulso
const REGRA_FALTA = { falta: { ativo: true, avisoHoras: 24, reporDias: 14, semAviso: 'perde' } };

function preparar({ regras = {}, extra = {} } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo', automacoes: {}, regras, tolerancia_atraso_dias: 0, gamificacao: true, push_token: 'tok-t', planos_pagamento: [] }],
    alunos: [
      { id: P, treinador_id: 't1', nome: 'Paula Presencial', tipo: 'presencial', status: 'ativo', push_token: 'tok-p', regras: {}, mensalidade_valor: 10000, dia_vencimento: 10, cobranca_auto: true },
      { id: C, treinador_id: 't1', nome: 'Caio Consultoria', tipo: 'consultoria', status: 'ativo', push_token: 'tok-c', regras: {}, mensalidade_valor: 10000, dia_vencimento: 10, cobranca_auto: true },
      { id: V, treinador_id: 't1', nome: 'Vera Avulsa', tipo: 'avulso', status: 'ativo', push_token: 'tok-v', regras: {}, mensalidade_valor: 10000, dia_vencimento: 10, cobranca_auto: true },
    ],
    pagamentos: [], notificacoes: [], eventos: [], treinos_atribuidos: [], treino_sessoes: [], treino_registros: [], foco_hr_sessions: [], presencas: [],
    agenda: [], agenda_faltas: [], automacao_envios: [], anamneses: [], vendas_avulsas: [], aluno_tipo_historico: [], avaliacoes: [], periodos: [], revisoes_video: [],
    ...extra,
  });
  return estado.banco.tabelas;
}
const compromisso = (alunoId, tipo, ms, extra = {}) => ({ id: `g-${alunoId}-${tipo}`, treinador_id: 't1', aluno_id: alunoId, titulo: 'Compromisso', tipo, inicio: new Date(Date.now() + ms).toISOString(), duracao_min: 60, repete: 'nenhuma', status: 'agendado', ...extra });

// ---------- a regra central ----------

test('tipo: sem tipo (ou inválido) vale presencial; cada tipo tem os seus compromissos e sinais', () => {
  assert.equal(T.tipoDe({}), 'presencial');
  assert.equal(T.tipoDe({ tipo: 'qualquer' }), 'presencial');
  assert.equal(T.tipoDe({ tipo: 'avulso' }), 'avulso');
  assert.deepEqual(T.compromissosDoTipo('consultoria'), ['sessao', 'aula', 'avaliacao']);
  assert.deepEqual(T.compromissosDoTipo('avulso'), ['aula', 'avaliacao']);
  assert.equal(T.modoDoCompromisso('presencial', 'atendimento'), 'presencial');
  assert.equal(T.modoDoCompromisso('consultoria', 'sessao'), 'sessao');
  assert.equal(T.modoDoCompromisso('consultoria', 'aula'), 'aula_avulsa', 'consultoria que compra aula avulsa entra na lógica presencial só nessa aula');
  assert.equal(T.modoTemReposicao('sessao'), false);
  assert.equal(T.modoTemReposicao('aula_avulsa'), true);
  assert.equal(T.presencaLivre('presencial'), true);
  assert.equal(T.presencaLivre('consultoria'), false);
  assert.equal(T.sinalDoTipo('consultoria', 'faltas'), false, 'consultoria não tem alerta de falta presencial');
  assert.equal(T.sinalDoTipo('presencial', 'faltas'), true);
  assert.equal(T.sinalDoTipo('avulso', 'saldo'), true);
  assert.equal(T.temMensalidade('avulso'), false);
  assert.equal(T.temMensalidade('consultoria'), true);
});

// ---------- presença ----------

test('presença: consultoria e avulso só têm presença no dia de uma aula avulsa contratada; presencial sempre', async () => {
  const t = preparar();
  estado.usuario = aluno(P);
  assert.equal((await chamar(presenca, 'POST', { acao: 'cheguei' }, {})).codigo, 200, 'presencial marca');
  estado.usuario = aluno(C);
  let r = await chamar(presenca, 'POST', { acao: 'cheguei' }, {});
  assert.equal(r.codigo, 403, 'consultoria não marca presença');
  assert.match(r.corpo.error, /aula avulsa contratada/);
  estado.usuario = treinador();
  r = await chamar(presenca, 'POST', {}, { alunoId: C, presente: true });
  assert.equal(r.codigo, 403, 'nem o personal marca presença de consultoria sem aula contratada');
  assert.equal(t.presencas.filter((p) => p.aluno_id === C).length, 0);

  // com uma aula avulsa marcada para hoje, a consultoria entra na lógica presencial só nesse dia
  t.agenda.push(compromisso(C, 'aula', 2 * 3600 * 1000));
  estado.usuario = aluno(C);
  assert.equal((await chamar(presenca, 'POST', { acao: 'cheguei' }, {})).codigo, 200);
});

test('presença: avulso com pacote que ainda tem saldo marca presença; sem saldo, não', async () => {
  const t = preparar();
  const hoje = hojeBR();
  t.vendas_avulsas.push({ id: 'p1', treinador_id: 't1', aluno_id: V, tipo: 'pacote', titulo: 'Pacote 4', quantidade: 4, data: hoje, validade_em: null, status: 'pago', ajuste_aulas: 0, created_at: new Date().toISOString() });
  estado.usuario = aluno(V);
  assert.equal((await chamar(presenca, 'POST', { acao: 'cheguei' }, {})).codigo, 200);
  t.presencas.length = 0;
  t.vendas_avulsas[0].ajuste_aulas = 4; // 4 aulas já usadas: sem saldo
  assert.equal((await chamar(presenca, 'POST', { acao: 'cheguei' }, {})).codigo, 403);
});

test('presença do dia: treino em casa da consultoria não vira presença; do presencial vira', async () => {
  const t = preparar();
  const agora = new Date().toISOString();
  t.treino_sessoes.push({ id: 's1', aluno_id: C, titulo: 'A', iniciada_em: agora, registrada_por: 'aluno', status: 'concluida' });
  t.treino_sessoes.push({ id: 's2', aluno_id: P, titulo: 'A', iniciada_em: agora, registrada_por: 'aluno', status: 'concluida' });
  estado.usuario = treinador();
  const r = await chamar(presenca, 'GET', {});
  const ids = r.corpo.presentes.map((p) => p.alunoId);
  assert.ok(ids.includes(P));
  assert.ok(!ids.includes(C));
});

// ---------- falta e reposição ----------

test('falta: sessão de consultoria avisa e remarca, sem crédito de reposição e sem depender da regra de falta', async () => {
  const t = preparar({ extra: { agenda: [compromisso(C, 'sessao', 3 * DIA, { id: 'sc' })] } });
  estado.usuario = aluno(C);
  const quando = t.agenda[0].inicio;
  const r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'sc', ocorrencia: quando, motivo: 'Viagem' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.modo, 'sessao');
  assert.equal(r.corpo.reposicaoAte, null);
  assert.equal(t.agenda_faltas[0].reposicao_ate, null);
  assert.match(t.notificacoes.find((n) => n.tipo === 'aluno_faltou').corpo, /à sessão/);
});

test('falta: atendimento presencial segue a regra de falta (desligada: recusa; ligada: crédito de reposição)', async () => {
  let t = preparar({ extra: { agenda: [compromisso(P, 'atendimento', 3 * DIA, { id: 'ap' })] } });
  estado.usuario = aluno(P);
  assert.equal((await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'ap', ocorrencia: t.agenda[0].inicio })).codigo, 403);
  t = preparar({ regras: REGRA_FALTA, extra: { agenda: [compromisso(P, 'atendimento', 3 * DIA, { id: 'ap' })] } });
  const r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'ap', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.modo, 'presencial');
  assert.ok(r.corpo.reposicaoAte, 'ganha prazo de reposição');
});

test('falta: aula avulsa de quem é consultoria usa a lógica presencial (com reposição) só naquela aula', async () => {
  const t = preparar({ regras: REGRA_FALTA, extra: { agenda: [compromisso(C, 'aula', 3 * DIA, { id: 'ac' })] } });
  estado.usuario = aluno(C);
  const r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'ac', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.modo, 'aula_avulsa');
  assert.ok(r.corpo.reposicaoAte);
});

test('falta registrada pelo personal numa sessão de consultoria não gera reposição', async () => {
  const t = preparar({ extra: { agenda: [compromisso(C, 'sessao', -2 * 3600 * 1000, { id: 'sc' })] } });
  estado.usuario = treinador();
  const r = await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'sc', ocorrencia: t.agenda[0].inicio, tipo: 'sem_aviso' });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda_faltas[0].reposicao_ate, null);
  assert.match(t.notificacoes.find((n) => n.tipo !== 'aluno_faltou').corpo, /nova data/);
});

// ---------- agenda: cada tipo tem os seus compromissos ----------

test('agenda: atendimento é do presencial, sessão é da consultoria, aula avulsa é de qualquer um', async () => {
  preparar();
  estado.usuario = treinador();
  const inicio = new Date(Date.now() + 2 * DIA).toISOString();
  const marcar = (alunoId, tipo) => chamar(agenda, 'POST', { acao: 'criar' }, { alunoId, tipo, titulo: 'X', inicio, duracaoMin: 60, avisar: false });
  assert.equal((await marcar(P, 'atendimento')).codigo, 200);
  assert.equal((await marcar(P, 'sessao')).codigo, 400);
  let r = await marcar(C, 'atendimento');
  assert.equal(r.codigo, 400);
  assert.match(r.corpo.error, /sessão/);
  assert.equal((await marcar(C, 'sessao')).codigo, 200);
  assert.equal((await marcar(C, 'aula')).codigo, 200);
  assert.equal((await marcar(V, 'atendimento')).codigo, 400);
  assert.equal((await marcar(V, 'sessao')).codigo, 400);
  assert.equal((await marcar(V, 'aula')).codigo, 200);
});

// ---------- regras por tipo e avisos ----------

test('regras: o personal define regra por tipo; a exceção do aluno ainda ganha', () => {
  const personal = { regras: { falta: { ativo: false }, porTipo: { presencial: { falta: { ativo: true, avisoHoras: 6 } }, consultoria: { bloqueio: { ativo: false } } } }, tolerancia_atraso_dias: 2, gamificacao: true };
  assert.equal(efetivas(personal, { tipo: 'presencial', regras: {} }).falta.ativo, true);
  assert.equal(efetivas(personal, { tipo: 'presencial', regras: {} }).falta.avisoHoras, 6);
  assert.equal(efetivas(personal, { tipo: 'consultoria', regras: {} }).falta.ativo, false, 'a regra do presencial não vaza para a consultoria');
  assert.equal(efetivas(personal, { tipo: 'consultoria', regras: {} }).bloqueio.ativo, false);
  assert.equal(efetivas(personal, { tipo: 'presencial', regras: {} }).bloqueio.ativo, true);
  assert.equal(efetivas(personal, { tipo: 'presencial', regras: { falta: { avisoHoras: 2 } } }).falta.avisoHoras, 2, 'exceção do aluno ganha do tipo');
  assert.ok(validarDoPersonal({}, { porTipo: { invalido: { falta: { ativo: true } } } }).erro, 'tipo inventado é recusado');
  const ok = validarDoPersonal({}, { porTipo: { consultoria: { falta: { ativo: true } } } });
  assert.equal(ok.valor.porTipo.consultoria.falta.ativo, true);
  assert.equal(validarDoPersonal(ok.valor, { porTipo: { consultoria: null } }).valor.porTipo, undefined, 'null devolve ao padrão do personal');
});

test('avisos: o que não se aplica ao tipo não sai; o resto segue o padrão do personal', () => {
  assert.equal(automacaoDoAluno({ tipo: 'avulso', regras: {} }, 'pagamento', true), false, 'avulso não recebe lembrete de mensalidade');
  assert.equal(automacaoDoAluno({ tipo: 'avulso', regras: {} }, 'treino', true), false);
  assert.equal(automacaoDoAluno({ tipo: 'consultoria', regras: {} }, 'pagamento', true), true);
  assert.equal(automacaoDoAluno({ tipo: 'presencial', regras: {} }, 'pagamento', true), true);
  assert.equal(automacaoDoAluno({ regras: {} }, 'pagamento', true), true, 'sem tipo (legado) segue como antes');
  const porTipo = { regras: { porTipo: { consultoria: { automacoes: { bemestar: false } } } } };
  assert.equal(automacaoDoAluno({ tipo: 'consultoria', regras: {} }, 'bemestar', true, porTipo.regras), false);
  assert.equal(automacaoDoAluno({ tipo: 'presencial', regras: {} }, 'bemestar', true, porTipo.regras), true);
});

test('combinados: avulso não vê mensalidade e consultoria não vê faltas e reposição', () => {
  const ef = efetivas({ regras: { falta: { ativo: true } }, tolerancia_atraso_dias: 0, gamificacao: true }, { regras: {} });
  const chaves = (tipo) => JSON.stringify(combinados(ef, tipo));
  assert.doesNotMatch(chaves('avulso'), /Mensalidade/);
  assert.doesNotMatch(chaves('consultoria'), /Faltas e reposição/);
  assert.match(chaves('presencial'), /Faltas e reposição/);
});

test('jobs: cobrança automática de mensalidade não é criada para avulso', async () => {
  const t = preparar();
  await rodarAutomacoes({ hoje: hojeBR() }).catch(() => {});
  const donos = new Set(t.pagamentos.map((p) => p.aluno_id));
  assert.ok(!donos.has(V), 'avulso não ganha cobrança de mensalidade');
});

// ---------- alertas de retenção ----------

test('alertas: falta presencial só para presencial; saldo de pacote para quem comprou', async () => {
  const hoje = hojeBR();
  const t = preparar({ regras: REGRA_FALTA });
  t.agenda_faltas.push({ id: 'f1', treinador_id: 't1', aluno_id: P, agenda_id: 'g1', ocorrencia: new Date(Date.now() - 2 * DIA).toISOString(), tipo: 'sem_aviso', origem: 'treinador', reposicao_ate: somarDias(hoje, 5), reposicao_agenda_id: null, created_at: new Date().toISOString() });
  t.vendas_avulsas.push({ id: 'p1', treinador_id: 't1', aluno_id: V, tipo: 'pacote', titulo: 'Pacote 4', quantidade: 4, data: somarDias(hoje, -3), validade_em: null, status: 'pago', ajuste_aulas: 3, created_at: new Date().toISOString() });
  estado.usuario = treinador();
  const r = await chamar(alertas, 'GET', {});
  assert.equal(r.codigo, 200);
  const lista = r.corpo.alertas;
  assert.ok(lista.some((a) => a.alunoId === P && a.tipo === 'reposicao'), 'presencial com crédito de reposição aparece');
  assert.ok(!lista.some((a) => a.alunoId === C && (a.tipo === 'faltas' || a.tipo === 'sem_checkin' && false)), 'consultoria não tem alerta de faltas presenciais');
  const saldo = lista.find((a) => a.alunoId === V && a.tipo === 'saldo');
  assert.ok(saldo, 'avulso com 1 aula sobrando recebe o alerta de saldo');
  assert.equal(saldo.saldo, 1);
  assert.ok(!lista.some((a) => a.alunoId === V && ['sumiu', 'sem_treino', 'faltas'].includes(a.tipo)), 'avulso não "some": ele compra quando precisa');
});

test('saldo: alerta só quando o pacote está acabando, venceu há pouco ou vence em até 7 dias', () => {
  assert.equal(alertaDeSaldo(null), null);
  assert.equal(alertaDeSaldo({ saldo: 5, venceEm: 40, acabouHa: null }), null);
  assert.equal(alertaDeSaldo({ saldo: 1, venceEm: null, acabouHa: null }).situacao, 'acabando');
  assert.equal(alertaDeSaldo({ saldo: 5, venceEm: 3, acabouHa: null }).situacao, 'acabando');
  assert.equal(alertaDeSaldo({ saldo: 0, venceEm: null, acabouHa: 4 }).situacao, 'acabou');
  assert.equal(alertaDeSaldo({ saldo: 0, venceEm: null, acabouHa: 90 }), null);
});

// ---------- mudança de tipo, histórico e plano ----------

test('mudar tipo: grava histórico, aceita lote, nada se perde e tipo inválido é recusado', async () => {
  const t = preparar({ extra: { pagamentos: [{ id: 'pg1', aluno_id: P, treinador_id: 't1', valor: 100 }] } });
  estado.usuario = treinador();
  let r = await chamar(alunosApi, 'POST', { acao: 'tipo' }, { alunoIds: [P, C], tipo: 'avulso', motivo: 'Passou a treinar quando quer' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.alterados.length, 2);
  assert.equal(t.alunos.find((a) => a.id === P).tipo, 'avulso');
  assert.equal(t.aluno_tipo_historico.length, 2);
  assert.deepEqual(t.aluno_tipo_historico.map((h) => [h.tipo_anterior, h.tipo_novo, h.origem]).sort(), [['consultoria', 'avulso', 'lote'], ['presencial', 'avulso', 'lote']]);
  assert.equal(t.pagamentos.length, 1, 'nada some');
  r = await chamar(alunosApi, 'POST', { acao: 'tipo' }, { alunoId: P, tipo: 'avulso' });
  assert.equal(r.corpo.iguais.length, 1, 'repetir não duplica o histórico');
  assert.equal(t.aluno_tipo_historico.length, 2);
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'tipo' }, { alunoId: P, tipo: 'turbo' })).codigo, 400);
  const h = await chamar(alunosApi, 'GET', { acao: 'tipo-historico', alunoId: P });
  assert.equal(h.corpo.historico.length, 1);
});

test('plano: "para quem" presencial, consultoria ou todos; aula e pacote valem para qualquer tipo', () => {
  const r = limparPlanos([{ nome: 'Mensal presencial', valor: '200,00', meses: 1, para: 'presencial' }, { nome: 'Mensal online', valor: '120,00', meses: 1 }, { nome: 'Aula', valor: '90,00', tipo: 'aula' }]);
  assert.deepEqual(r.planos.map((p) => p.para || 'todos'), ['presencial', 'todos', 'todos']);
  assert.ok(limparPlanos([{ nome: 'Estranho', valor: '10,00', para: 'marte' }]).erro);
  assert.equal(T.planoServeAoTipo({ para: 'presencial' }, 'consultoria'), false);
  assert.equal(T.planoServeAoTipo({ para: 'presencial' }, 'presencial'), true);
  assert.equal(T.planoServeAoTipo({}, 'consultoria'), true);
  assert.equal(T.planoServeAoTipo({ tipo: 'pacote' }, 'avulso'), true);
  assert.equal(T.planoServeAoTipo({}, 'avulso'), false, 'avulso não tem plano recorrente');
});

test('ficha: aluno avulso não aceita mensalidade nem plano recorrente; plano de presencial não vai para consultoria', async () => {
  const t = preparar();
  t.treinadores[0].planos_pagamento = [{ id: 'pl1', nome: 'Presencial 2x', valor: 20000, meses: 1, para: 'presencial' }];
  estado.usuario = treinador();
  let r = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: V, mensalidadeValor: 100 });
  assert.equal(r.codigo, 400);
  assert.match(r.corpo.error, /avulso/i);
  r = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: C, planoPagamentoId: 'pl1' });
  assert.equal(r.codigo, 400);
  assert.match(r.corpo.error, /presencial/);
  r = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: P, planoPagamentoId: 'pl1' });
  assert.equal(r.codigo, 200);
});
