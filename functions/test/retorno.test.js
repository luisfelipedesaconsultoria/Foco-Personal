// Atenção em ciclo fechado: quem o personal chamou espera a resposta por alguns dias e quem voltou depois do contato aparece como retorno.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { banco } = require('./_banco');
const { ultimosChamados, marcarEspera, retornosDe } = require('../lib/retorno');
const { efetivas, validarDoPersonal } = require('../lib/regras');
const alertas = require('../api/alertas');
const contatos = require('../api/contatos');

const DIA = 24 * 3600 * 1000;
const AGORA = Date.parse('2026-12-17T12:00:00Z');
const ha = (dias) => new Date(AGORA - dias * DIA).toISOString();
const treinador = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };

test('regra atencao.espera: padrão 3 dias, escolha do personal (0 = não separar) e valores inválidos', () => {
  assert.equal(efetivas({}, {}).atencao.espera, 3);
  const r = validarDoPersonal({}, { atencao: { espera: 0 } });
  assert.equal(efetivas({ regras: r.valor }, {}).atencao.espera, 0);
  assert.equal(efetivas({ regras: r.valor }, { regras: { atencao: { espera: 7 } } }).atencao.espera, 7, 'exceção do aluno');
  assert.match(validarDoPersonal({}, { atencao: { espera: 4 } }).erro, /inválidos/);
});

test('ultimosChamados: só contatos por sinal de engajamento, dos últimos 14 dias, o mais recente de cada aluno', async () => {
  const contatosDb = [
    { treinador_id: 't1', aluno_id: 'a1', motivo: 'sumiu', created_at: ha(6) },
    { treinador_id: 't1', aluno_id: 'a1', motivo: 'faltas', created_at: ha(2) },
    { treinador_id: 't1', aluno_id: 'a2', motivo: 'pagamento', created_at: ha(1) },
    { treinador_id: 't1', aluno_id: 'a3', motivo: null, created_at: ha(1) },
    { treinador_id: 't1', aluno_id: 'a4', motivo: 'sumiu', created_at: ha(20) },
  ];
  const mapa = await ultimosChamados(banco({ contatos: contatosDb }), 't1', AGORA);
  assert.deepEqual([...mapa.keys()], ['a1']);
  assert.equal(mapa.get('a1').motivo, 'faltas');
  assert.equal(mapa.get('a1').em, AGORA - 2 * DIA);
});

test('marcarEspera: aguarda dentro do prazo, volta para a frente depois e não mexe em cobrança', () => {
  const alunos = [{ id: 'a1', regras: {} }, { id: 'a2', regras: { atencao: { espera: 0 } } }, { id: 'a3', regras: { atencao: { espera: 7 } } }];
  const chamados = new Map([['a1', { em: AGORA - 1 * DIA, motivo: 'sumiu' }], ['a2', { em: AGORA - 1 * DIA, motivo: 'sumiu' }], ['a3', { em: AGORA - 5 * DIA, motivo: 'sumiu' }]]);
  const lista = [
    { alunoId: 'a1', tipo: 'sumiu' }, { alunoId: 'a1', tipo: 'pagamento' }, { alunoId: 'a2', tipo: 'sumiu' }, { alunoId: 'a3', tipo: 'sumiu' }, { alunoId: 'a4', tipo: 'sumiu' },
  ];
  marcarEspera(lista, { chamados, treinador: { regras: {} }, alunos, agora: AGORA });
  assert.deepEqual([lista[0].aguardando, lista[0].chamadoDias], [true, 1], 'chamado ontem: espera (padrão 3 dias)');
  assert.equal(lista[1].aguardando, undefined, 'cobrança nunca espera');
  assert.equal(lista[1].chamadoDias, undefined);
  assert.deepEqual([lista[2].aguardando, lista[2].chamadoDias], [undefined, 1], 'espera 0: não separa, mas informa o contato');
  assert.deepEqual([lista[3].aguardando, lista[3].chamadoDias], [true, 5], 'exceção de 7 dias ainda espera aos 5');
  assert.equal(lista[4].chamadoDias, undefined, 'quem ninguém chamou fica como está');
  const depois = [{ alunoId: 'a1', tipo: 'sumiu' }];
  marcarEspera(depois, { chamados: new Map([['a1', { em: AGORA - 4 * DIA, motivo: 'sumiu' }]]), treinador: { regras: {} }, alunos, agora: AGORA });
  assert.deepEqual([depois[0].aguardando, depois[0].chamadoDias], [undefined, 4], 'passou o prazo: volta para a frente, com os dias do contato');
});

test('retornosDe: voltou depois do contato, há até 7 dias, e sem nenhum sinal de engajamento ativo', () => {
  const alunos = ['a1', 'a2', 'a3', 'a4', 'a5'].map((id) => ({ id, nome: `Aluno ${id}` }));
  const chamados = new Map(alunos.map((a) => [a.id, { em: AGORA - 5 * DIA, motivo: 'sumiu' }]));
  const ultima = { a1: AGORA - 1 * DIA, a2: AGORA - 6 * DIA, a3: AGORA - 2 * DIA, a4: AGORA - 10 * DIA, a5: AGORA - 3 * DIA };
  const lista = [{ alunoId: 'a3', tipo: 'sumiu' }, { alunoId: 'a5', tipo: 'pagamento' }, { alunoId: 'a1', tipo: 'queda' }];
  const r = retornosDe({ chamados, ultima, alertas: lista, alunos, agora: AGORA });
  assert.deepEqual(r.map((x) => x.alunoId), ['a1', 'a5'], 'a2 treinou antes do contato, a3 ainda está sumido, a4 voltou há mais de 7 dias; a1 tem outro sinal (queda), mas o sumiço passou');
  assert.deepEqual([r[0].chamadoDias, r[0].voltouDias], [5, 1]);
});

test('/api/alertas: chamar pelo Atenção separa o aluno por alguns dias e, se ele treina, vira retorno', async () => {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo', automacoes: {}, regras: {}, tolerancia_atraso_dias: 0, gamificacao: true }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', telefone: '11999990001', status: 'ativo', regras: {}, created_at: new Date(Date.now() - 90 * DIA).toISOString() }],
    treinos_atribuidos: [{ aluno_id: 'a1', updated_at: new Date(Date.now() - 40 * DIA).toISOString() }],
    treino_registros: [{ aluno_id: 'a1', created_at: new Date(Date.now() - 10 * DIA).toISOString() }],
    pagamentos: [], notificacoes: [], eventos: [], treino_sessoes: [], agenda: [], agenda_faltas: [], automacao_envios: [], anamneses: [], contatos: [], avaliacoes: [], periodos: [], foco_hr_sessions: [], treino_feedbacks: [],
  });
  estado.usuario = treinador;
  let r = (await chamar(alertas, 'GET', {})).corpo;
  assert.equal(r.alertas.find((a) => a.tipo === 'sumiu').aguardando, undefined, 'ninguém chamou ainda: pede contato');
  assert.deepEqual(r.retornos, []);
  assert.equal((await chamar(contatos, 'POST', {}, { alunoId: 'a1', canal: 'whatsapp', motivo: 'sumiu' })).codigo, 200);
  r = (await chamar(alertas, 'GET', {})).corpo;
  const sumiu = r.alertas.find((a) => a.tipo === 'sumiu');
  assert.deepEqual([sumiu.aguardando, sumiu.chamadoDias], [true, 0], 'chamado hoje: aguardando retorno');
  // O aluno treina depois do contato: some o sinal de sumiço e aparece o retorno (o check-in parado é outro assunto).
  estado.banco.tabelas.treino_registros.push({ aluno_id: 'a1', created_at: new Date(Date.now() + 1000).toISOString() });
  r = (await chamar(alertas, 'GET', {})).corpo;
  assert.equal(r.alertas.some((a) => a.tipo === 'sumiu'), false);
  assert.deepEqual(r.retornos.map((x) => [x.alunoId, x.nome]), [['a1', 'Rebeca Vaz']]);
});
