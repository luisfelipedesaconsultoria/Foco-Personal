// Check-in diário do aluno: cálculo, check-in rápido do aluno, leitura do personal e que o antigo (dentro da sessão) continua valendo.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { resumoCheckins, leiturasDosCheckins, agruparCheckins, salvarCheckinDiario, lerCheckins } = require('../lib/checkin-diario');
const checkinDiario = require('../api/checkin-diario');
const sessoesApi = require('../api/treino-sessoes');
const { sinaisDoRadar } = require('../lib/radar');
const { banco: bancoRadar } = require('./_banco');

const HOJE = '2026-12-16'; // quarta
const agora = Date.parse(`${HOJE}T15:00:00Z`);
const dia = (n) => new Date(Date.parse(`${HOJE}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const d = (n, extra) => ({ data: dia(n), energia: null, sono: null, humor: null, dor: false, dorLocal: null, ...extra });

test('médias da semana, dos 7 dias e dos 7 anteriores, só do que foi respondido', () => {
  const dias = [d(-9, { sono: 2 }), d(-8, { sono: 3 }), d(-7, { sono: 3 }), d(-2, { energia: 4, sono: 4 }), d(-1, { energia: 5, sono: 5 }), d(0, { energia: 3 })];
  const r = resumoCheckins(dias, { agora, inicioSemana: dia(-2) });
  assert.deepEqual(r.semana, { energia: 4, sono: 4.5, humor: null });
  assert.deepEqual(r.medias, { energia: 4, sono: 4.5, humor: null });
  assert.deepEqual(r.anteriores, { energia: null, sono: 2.7, humor: null });
  assert.equal(r.hoje, true);
});

test('sem nenhum check-in: tudo vazio, nunca NaN', () => {
  const r = resumoCheckins([], { agora, inicioSemana: dia(-2) });
  assert.equal(r.hoje, false);
  assert.deepEqual(r.semana, { energia: null, sono: null, humor: null });
  assert.deepEqual(r.leituras, []);
  assert.deepEqual(resumoCheckins(null, { agora }).dias, []);
});

test('leituras: sono baixo, queda, melhora e dor repetida; pouca resposta não gera leitura', () => {
  const baixo = leiturasDosCheckins([d(0, { sono: 2 }), d(-1, { sono: 2 }), d(-2, { sono: 3 })], HOJE);
  assert.deepEqual(baixo.map((l) => l.id), ['sono_baixo']);
  assert.equal(baixo[0].valor, 2.3);

  const poucas = leiturasDosCheckins([d(0, { sono: 1 }), d(-1, { sono: 1 })], HOJE);
  assert.deepEqual(poucas, [], 'duas respostas não bastam');

  const queda = leiturasDosCheckins([d(0, { energia: 3 }), d(-1, { energia: 3 }), d(-2, { energia: 3 }), d(-8, { energia: 5 }), d(-9, { energia: 5 }), d(-10, { energia: 5 })], HOJE);
  assert.deepEqual(queda.map((l) => [l.id, l.nivel]), [['energia_queda', 'atencao']]);

  const melhora = leiturasDosCheckins([d(0, { humor: 5 }), d(-1, { humor: 4 }), d(-2, { humor: 4 }), d(-8, { humor: 3 }), d(-9, { humor: 3 }), d(-10, { humor: 3 })], HOJE);
  assert.deepEqual(melhora.map((l) => [l.id, l.nivel]), [['humor_melhora', 'bom']]);

  const dor = leiturasDosCheckins([d(0, { dor: true, dorLocal: 'joelho' }), d(-3, { dor: true, dorLocal: 'joelho' }), d(-20, { dor: true })], HOJE);
  assert.deepEqual(dor.map((l) => l.id), ['dor_repetida']);
  assert.deepEqual(dor[0].locais, ['joelho']);
  assert.equal(dor[0].dias, 2, 'só conta os últimos 7 dias');
});

test('atenção vem antes de melhora', () => {
  const l = leiturasDosCheckins([d(0, { sono: 1, humor: 5 }), d(-1, { sono: 1, humor: 5 }), d(-2, { sono: 1, humor: 5 }), d(-8, { humor: 3 }), d(-9, { humor: 3 }), d(-10, { humor: 3 })], HOJE);
  assert.deepEqual(l.map((x) => x.nivel), ['atencao', 'bom']);
});

test('um dia vem da tabela e/ou da sessão antiga: a tabela vale no que tiver, a sessão completa o resto', () => {
  const mapa = agruparCheckins(
    [{ aluno_id: 'a1', iniciada_em: `${dia(-1)}T14:00:00Z`, checkin: { energia: 2, sono: 4, dor: true, dorLocal: 'ombro', agua: 'ok' } }, { aluno_id: 'a1', iniciada_em: `${dia(-3)}T14:00:00Z`, checkin: { energia: 3 } }],
    [{ aluno_id: 'a1', dia: dia(-1), energia: 5, sono: null, humor: 4, dor: false, origem: 'aluno' }],
  );
  const dias = mapa.get('a1');
  assert.deepEqual(dias.map((x) => x.data), [dia(-3), dia(-1)]);
  assert.equal(dias[0].origem, 'treinador');
  assert.equal(dias[1].energia, 5, 'a tabela vale');
  assert.equal(dias[1].sono, 4, 'a sessão completa o que a tabela não tem');
  assert.equal(dias[1].dor, false, 'a dor vale a do registro da tabela');
  assert.equal(dias[1].habitos.agua, 'ok');
});

function banco(extra = {}) {
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', nome: 'Aluna Um', treinador_id: 't1' }, { id: 'a2', nome: 'Outro', treinador_id: 't2' }],
    treino_sessoes: [], checkins_diarios: [], notificacoes: [], treinadores: [{ id: 't1', regras: {} }], ...extra,
  });
}

test('POST: o aluno faz o check-in rápido; refazer no mesmo dia atualiza e não apaga o que já tinha', async () => {
  banco();
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u-a1' };
  let r = await chamar(checkinDiario, 'POST', {}, { energia: 4, sono: 2, humor: 5 });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.hoje, true);
  assert.equal(estado.banco.tabelas.checkins_diarios.length, 1);
  r = await chamar(checkinDiario, 'POST', {}, { humor: 3 });
  assert.equal(r.codigo, 200);
  const linhas = estado.banco.tabelas.checkins_diarios;
  assert.equal(linhas.length, 1, 'um por dia');
  assert.deepEqual([linhas[0].energia, linhas[0].sono, linhas[0].humor], [4, 2, 3]);
  assert.equal(r.corpo.dias.length, 1);
});

test('POST: sem nada marcado é recusado, e valores fora da escala são descartados', async () => {
  banco();
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u-a1' };
  let r = await chamar(checkinDiario, 'POST', {}, {});
  assert.equal(r.codigo, 400);
  r = await chamar(checkinDiario, 'POST', {}, { energia: 9, sono: 'abc' });
  assert.equal(r.codigo, 400);
  r = await chamar(checkinDiario, 'POST', {}, { energia: 3, dieta: 'sim', agua: 'boa' });
  assert.equal(r.codigo, 200);
  assert.equal(estado.banco.tabelas.checkins_diarios[0].habitos, null, 'hábitos só no atendimento presencial');
});

test('POST: dor nova no dia avisa o personal uma vez só', async () => {
  banco();
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u-a1' };
  await chamar(checkinDiario, 'POST', {}, { energia: 3, dor: true, dorLocal: 'joelho direito' });
  await chamar(checkinDiario, 'POST', {}, { energia: 2, dor: true, dorLocal: 'joelho direito' });
  const avisos = estado.banco.tabelas.notificacoes.filter((n) => n.tipo === 'dor_relatada');
  assert.equal(avisos.length, 1);
  assert.match(avisos[0].corpo, /joelho direito/);
});

test('GET: o aluno vê o próprio check-in diário; o personal vê o de um aluno dele e não a de outro', async () => {
  banco({ checkins_diarios: [{ id: 'c1', aluno_id: 'a1', dia: HOJE_REAL(), energia: 4, sono: 3, humor: 5, dor: false, origem: 'aluno' }] });
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u-a1' };
  let r = await chamar(checkinDiario, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.dias.length, 1);
  assert.deepEqual(r.corpo.semana, { energia: 4, sono: 3, humor: 5 }, 'a semana vai da segunda-feira até hoje');
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };
  r = await chamar(checkinDiario, 'GET', { alunoId: 'a1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.dias[0].energia, 4);
  r = await chamar(checkinDiario, 'GET', { alunoId: 'a2' });
  assert.ok(r.codigo >= 400, 'aluno de outro personal');
  r = await chamar(checkinDiario, 'GET');
  assert.equal(r.codigo, 400, 'o personal precisa dizer de quem');
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };
  r = await chamar(checkinDiario, 'POST', {}, { energia: 3 });
  assert.equal(r.codigo, 403, 'o personal registra pela chegada no atendimento');
});

test('salvarCheckinDiario com o check-in de chegada guarda os hábitos e marca a origem', async () => {
  banco();
  const r = await salvarCheckinDiario(estado.banco, 'a1', { energia: 3, dieta: 'sim', refeicao: 'leve' }, { origem: 'treinador', agora });
  assert.equal(r.dia, HOJE);
  const linha = estado.banco.tabelas.checkins_diarios[0];
  assert.equal(linha.origem, 'treinador');
  assert.deepEqual(linha.habitos, { dieta: 'sim', refeicao: 'leve' });
});

test('antes de a tabela existir no banco: lê só o check-in das sessões e o resto do app segue funcionando', async () => {
  banco({ treino_sessoes: [{ id: 's1', aluno_id: 'a1', iniciada_em: new Date().toISOString(), checkin: { energia: 4, sono: 3 } }] });
  const original = estado.banco.from;
  estado.banco.from = (nome) => {
    if (nome !== 'checkins_diarios') return original(nome);
    const b = original(nome);
    b.then = (ok, err) => Promise.resolve({ data: null, error: { message: 'relation "checkins_diarios" does not exist' } }).then(ok, err);
    return b;
  };
  const dias = await lerCheckins(estado.banco, 'a1');
  assert.equal(dias.length, 1);
  assert.equal(dias[0].energia, 4);
});

const ONTEM = (n) => new Date(Date.now() - 3 * 3600 * 1000 - n * 86400000).toISOString().slice(0, 10);

test('radar: sono baixo nos últimos 7 dias entra na Atenção; desligado, não; dado antigo ou pouco, não', async () => {
  const aluno = { id: 'a1', treinador_id: 't1', nome: 'Ana Souza', status: 'ativo', regras: {}, created_at: '2026-01-01T00:00:00Z' };
  const outro = { ...aluno, id: 'a2', nome: 'Bia Lima' };
  const tabelas = {
    alunos: [aluno, outro],
    checkins_diarios: [
      { id: 'c1', aluno_id: 'a1', dia: ONTEM(0), sono: 2, energia: 4, dor: false }, { id: 'c2', aluno_id: 'a1', dia: ONTEM(1), sono: 2, energia: 4, dor: false }, { id: 'c3', aluno_id: 'a1', dia: ONTEM(2), sono: 3, energia: 4, dor: false },
      { id: 'c4', aluno_id: 'a2', dia: ONTEM(0), sono: 1, dor: false }, { id: 'c5', aluno_id: 'a2', dia: ONTEM(1), sono: 1, dor: false }, // só 2 respostas
    ],
    contatos: [], notificacoes: [], automacao_envios: [], agenda_faltas: [], treino_sessoes: [],
  };
  const treinador = { id: 't1', regras: {}, automacoes: {} };
  const ligado = await sinaisDoRadar(bancoRadar(tabelas), { treinador, alunos: tabelas.alunos });
  const alerta = ligado.alertas.filter((a) => a.tipo === 'checkin_diario');
  assert.deepEqual(alerta.map((a) => a.alunoId), ['a1'], 'ligado por padrão; a2 tem poucas respostas');
  assert.deepEqual(alerta[0].leituras.map((l) => l.id), ['sono_baixo']);
  const desligado = await sinaisDoRadar(bancoRadar(tabelas), { treinador: { ...treinador, regras: { atencao: { checkinDiario: false } } }, alunos: tabelas.alunos });
  assert.equal(desligado.alertas.filter((a) => a.tipo === 'checkin_diario').length, 0, 'o personal desliga');
  const excecao = await sinaisDoRadar(bancoRadar(tabelas), { treinador, alunos: [{ ...aluno, regras: { atencao: { checkinDiario: false } } }, outro] });
  assert.equal(excecao.alertas.filter((a) => a.tipo === 'checkin_diario').length, 0, 'exceção por aluno');
});

test('a chegada no atendimento também vira check-in diário do aluno', async () => {
  banco({ treinadores: [{ id: 't1', regras: {}, plano: 'ativo' }], treinos_atribuidos: [{ id: 'tr1', aluno_id: 'a1', treino_hoje: { title: 'Treino A', exercicios: [] }, created_at: new Date().toISOString() }] });
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };
  const r = await chamar(sessoesApi, 'POST', { acao: 'iniciar' }, { checkin: { energia: 2, sono: 3, dor: true, dorLocal: 'lombar', agua: 'pouca' } }, { 'x-aluno-id': 'a1' });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  const linha = estado.banco.tabelas.checkins_diarios[0];
  assert.ok(linha, 'gravou no check-in diário');
  assert.equal(linha.origem, 'treinador');
  assert.equal(linha.dor_local, 'lombar');
  assert.deepEqual(linha.habitos, { agua: 'pouca' });
  const lido = await chamar(checkinDiario, 'GET', { alunoId: 'a1' });
  assert.equal(lido.corpo.dias.length, 1, 'sessão e tabela do mesmo dia viram um só');
});

function HOJE_REAL() {
  return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
}
