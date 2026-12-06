// O personal escolhe quais push o app manda; "Cheguei" do aluno; lembrete de atendimento e resumo da manhã.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const { regraAtiva, REGRAS } = require('../lib/automacoes');
const { notificarAluno, pushTreinador, avisarTreinador } = require('../lib/notificar');
const automacoesApi = require('../api/automacoes');
const presenca = require('../api/presenca');
const sessoes = require('../api/treino-sessoes');
const atribuidos = require('../api/treinos-atribuidos');
const { rodarAgenda } = require('../jobs/agenda');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = () => ({ role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' });

function preparar(automacoes = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo', push_token: 'tok-t', automacoes }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana Souza', push_token: 'tok-a' }],
    notificacoes: [], presencas: [], agenda: [], pagamentos: [], automacao_envios: [], treinos_atribuidos: [], treino_registros: [], treino_sessoes: [], treino_feedbacks: [], revisoes_video: [],
  });
  arquivos.pushes.length = 0;
  return estado.banco.tabelas;
}

test('padrões: o que mais faz sentido já vem ligado; aviso a cada treino concluído vem desligado', () => {
  for (const id of ['agenda_marcou', 'agenda_lembrete', 'treino_novo', 'pagamento_confirmado', 't_chegou', 't_dor', 't_mensagem', 't_video', 't_resumo_dia']) assert.equal(regraAtiva({}, id), true, id);
  assert.equal(regraAtiva({}, 't_treinou'), false);
  assert.equal(regraAtiva({ t_treinou: { ativo: true } }, 't_treinou'), true);
  assert.equal(regraAtiva({ t_dor: { ativo: false } }, 't_dor'), false);
  assert.equal(regraAtiva(null, 'inventada'), true, 'regra desconhecida não corta aviso');
  assert.ok(REGRAS.every((r) => ['auto', 'evento', 'voce'].includes(r.grupo)));
  assert.equal(new Set(REGRAS.map((r) => r.id)).size, REGRAS.length, 'ids únicos');
});

test('regra desligada corta só o push: o aviso continua no feed do aluno', async () => {
  const t = preparar({ treino_novo: { ativo: false } });
  const r = await notificarAluno(estado.banco, { treinadorId: 't1', alunoId: 'a1', titulo: 'Treino novo', corpo: 'x', tipo: 'treino', caminho: '/aluno/treino', regra: 'treino_novo' });
  assert.equal(r.desligado, true);
  assert.equal(arquivos.pushes.length, 0);
  assert.equal(t.notificacoes.length, 1, 'o sino mostra do mesmo jeito');
  const ligado = await notificarAluno(estado.banco, { treinadorId: 't1', alunoId: 'a1', titulo: 'Aula', corpo: 'x', tipo: 'aula', regra: 'aula_ao_vivo' });
  assert.equal(ligado.enviado, true);
  assert.equal(arquivos.pushes.length, 1);
  const semRegra = await notificarAluno(estado.banco, { treinadorId: 't1', alunoId: 'a1', titulo: 'Aviso manual', corpo: 'x' });
  assert.equal(semRegra.enviado, true, 'aviso manual do personal sempre sai');
});

test('push do próprio personal respeita a escolha dele', async () => {
  preparar({ t_video: { ativo: false } });
  assert.equal((await pushTreinador(estado.banco, 't1', { titulo: 'Vídeo', corpo: 'x', regra: 't_video' })).desligado, true);
  assert.equal((await pushTreinador(estado.banco, 't1', { titulo: 'Dor', corpo: 'x', regra: 't_dor' })).enviado, true);
  assert.equal(arquivos.pushes.length, 1);
  const t = estado.banco.tabelas;
  assert.equal((await avisarTreinador(estado.banco, 't1', { regra: 't_video', titulo: 'a', corpo: 'b', tipo: 'video_correcao' })).desligado, true);
  assert.equal(t.notificacoes.length, 0, 'desligado: nem entra na caixa de entrada');
});

test('tela de escolhas: liga e desliga cada aviso, escolhe a antecedência e recusa o que não existe', async () => {
  const t = preparar();
  estado.usuario = treinador();
  let r = await chamar(automacoesApi, 'GET');
  const ids = r.corpo.regras.map((x) => x.id);
  for (const id of ['agenda_lembrete', 't_chegou', 't_treinou']) assert.ok(ids.includes(id));
  assert.equal(r.corpo.regras.find((x) => x.id === 't_treinou').ativo, false);
  assert.equal(r.corpo.antecedenciaMin, 60);

  r = await chamar(automacoesApi, 'POST', {}, { ativo: { t_treinou: true, t_dor: false }, antecedenciaMin: 30 });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.regras.find((x) => x.id === 't_treinou').ativo, true);
  assert.equal(r.corpo.regras.find((x) => x.id === 't_dor').ativo, false);
  assert.equal(r.corpo.antecedenciaMin, 30);
  assert.equal(t.treinadores[0].automacoes.agenda_lembrete.min, 30);

  assert.equal((await chamar(automacoesApi, 'POST', {}, { antecedenciaMin: 45 })).codigo, 400);
  assert.equal((await chamar(automacoesApi, 'POST', {}, { ativo: { inventada: true } })).codigo, 400);
  estado.usuario = aluno();
  assert.equal((await chamar(automacoesApi, 'GET')).codigo, 403);
});

test('"Cheguei": marca a presença, avisa o personal uma vez e o personal pode desmarcar', async () => {
  const t = preparar();
  estado.usuario = aluno();
  let r = await chamar(presenca, 'POST', { acao: 'cheguei' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.jaTinha, false);
  assert.equal(t.presencas.length, 1);
  assert.equal(t.presencas[0].origem, 'aluno');
  const aviso = t.notificacoes.find((n) => n.tipo === 'aluno_chegou');
  assert.ok(aviso && aviso.treinador_id === 't1' && aviso.aluno_id === 'a1');
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(arquivos.pushes[0].token, 'tok-t');
  assert.equal(arquivos.pushes[0].data.destino, '/treinador/atendimento/a1');

  r = await chamar(presenca, 'POST', { acao: 'cheguei' }); // toque repetido
  assert.equal(r.corpo.jaTinha, true);
  assert.equal(t.presencas.length, 1);
  assert.equal(arquivos.pushes.length, 1, 'não avisa duas vezes');

  estado.usuario = treinador();
  r = await chamar(presenca, 'GET', {});
  assert.deepEqual(r.corpo.presentes.map((p) => [p.alunoId, p.origem, p.manual]), [['a1', 'chegada', true]]);
  await chamar(presenca, 'POST', {}, { alunoId: 'a1', presente: false });
  assert.equal(t.presencas.length, 0, 'se o aluno tocou sem querer, o personal desfaz');
});

test('"Cheguei" com o aviso desligado: marca a presença mas não incomoda o personal', async () => {
  const t = preparar({ t_chegou: { ativo: false } });
  estado.usuario = aluno();
  await chamar(presenca, 'POST', { acao: 'cheguei' });
  assert.equal(t.presencas.length, 1);
  assert.equal(arquivos.pushes.length, 0);
  assert.equal(t.notificacoes.length, 0);
  estado.usuario = treinador();
  assert.equal((await chamar(presenca, 'POST', { acao: 'cheguei' })).codigo, 403, 'só o aluno usa o Cheguei');
});

test('aviso de "aluno treinou" vem desligado e, ligado, sai só quando o próprio aluno treina', async () => {
  const programa = { alunoId: 'a1', dias: [{ nome: 'A', exercicios: [{ nome: 'Supino', series: [{ reps: 10, carga: 50 }] }] }] };
  for (const [ligado, esperado] of [[false, 0], [true, 1]]) {
    const t = preparar(ligado ? { t_treinou: { ativo: true } } : {});
    estado.usuario = treinador();
    await chamar(atribuidos, 'POST', {}, programa);
    arquivos.pushes.length = 0;
    estado.usuario = aluno();
    await chamar(sessoes, 'POST', { acao: 'iniciar' });
    await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd0-0', serieIndex: 0, reps: 10, carga: 50 });
    await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: 'd0-0', feedback: { dificuldade: 3 } });
    await chamar(sessoes, 'POST', { acao: 'finalizar' }, { esforco: 6 });
    assert.equal(arquivos.pushes.filter((p) => p.token === 'tok-t').length, esperado);
    assert.equal(t.notificacoes.filter((n) => n.tipo === 'aluno_treinou').length, esperado);
  }
});

// 10:05 UTC = 07:05 em Brasília.
const agoraBR = (hhmm, dia = '2026-03-02') => Date.parse(`${dia}T${hhmm}:00-03:00`);

test('lembrete do atendimento: sai uma vez, na antecedência escolhida, e respeita o desligar', async () => {
  const t = preparar();
  const inicio = new Date(agoraBR('08:00')).toISOString();
  t.agenda.push({ id: 'ag1', treinador_id: 't1', aluno_id: 'a1', titulo: 'Atendimento', inicio, duracao_min: 60, repete: 'nenhuma', ate: null, status: 'agendado' });

  let r = await rodarAgenda({ agora: agoraBR('06:30') }); // faltam 90 min: ainda cedo (padrão 60)
  assert.equal(r.lembretes, 0);
  r = await rodarAgenda({ agora: agoraBR('07:00') }); // faltam 60 min
  assert.equal(r.lembretes, 1);
  assert.equal(arquivos.pushes.filter((p) => p.token === 'tok-a').length, 1);
  const doAluno = arquivos.pushes.find((p) => p.token === 'tok-a');
  assert.equal(doAluno.data.destino, '/aluno/agenda');
  assert.match(doAluno.notification.title, /08:00/);
  r = await rodarAgenda({ agora: agoraBR('07:15') });
  assert.equal(r.lembretes, 0, 'não repete');
  r = await rodarAgenda({ agora: agoraBR('08:10') });
  assert.equal(r.lembretes, 0, 'depois do horário não avisa');
});

test('lembrete: antecedência de 2 horas, atendimento repetido toda semana e regra desligada', async () => {
  const t = preparar({ agenda_lembrete: { min: 120 } });
  t.agenda.push({ id: 'ag2', treinador_id: 't1', aluno_id: 'a1', titulo: 'Segunda 8h', inicio: new Date(agoraBR('08:00', '2026-02-23')).toISOString(), duracao_min: 60, repete: 'semanal', ate: null, status: 'agendado' });
  let r = await rodarAgenda({ agora: agoraBR('06:10') }); // faltam 110 min
  assert.equal(r.lembretes, 1, 'a série de semanas anteriores avisa na semana de hoje');
  r = await rodarAgenda({ agora: agoraBR('06:20', '2026-03-09') });
  assert.equal(r.lembretes, 1, 'e de novo na semana seguinte');
  assert.equal(t.automacao_envios.length, 2);

  const t2 = preparar({ agenda_lembrete: { ativo: false } });
  t2.agenda.push({ id: 'ag3', treinador_id: 't1', aluno_id: 'a1', titulo: 'x', inicio: new Date(agoraBR('08:00')).toISOString(), duracao_min: 60, repete: 'nenhuma', ate: null, status: 'agendado' });
  assert.equal((await rodarAgenda({ agora: agoraBR('07:30') })).lembretes, 0);
  assert.equal(arquivos.pushes.length, 0);
});

test('resumo da manhã: 7h, uma vez por dia, só se há o que dizer e se o personal quer', async () => {
  const t = preparar();
  t.agenda.push({ id: 'ag4', treinador_id: 't1', aluno_id: 'a1', titulo: 'Atendimento', inicio: new Date(agoraBR('09:30')).toISOString(), duracao_min: 60, repete: 'nenhuma', ate: null, status: 'agendado' });
  t.pagamentos.push({ id: 'p1', aluno_id: 'a1', status: 'pendente', data: '2026-03-02', valor: 15000 });

  assert.equal((await rodarAgenda({ agora: agoraBR('08:05') })).resumos, 0, 'fora das 7h não manda');
  const r = await rodarAgenda({ agora: agoraBR('07:05') });
  assert.equal(r.resumos, 1);
  const p = arquivos.pushes.find((x) => x.token === 'tok-t');
  assert.match(p.notification.body, /1 atendimento/);
  assert.match(p.notification.body, /09:30/);
  assert.match(p.notification.body, /1 cobrança vence/);
  assert.equal(p.data.destino, '/treinador/agenda');
  assert.equal((await rodarAgenda({ agora: agoraBR('07:10') })).resumos, 0, 'só uma vez por dia');

  const t2 = preparar({ t_resumo_dia: { ativo: false } });
  t2.agenda.push({ id: 'ag5', treinador_id: 't1', aluno_id: 'a1', titulo: 'x', inicio: new Date(agoraBR('09:30')).toISOString(), duracao_min: 60, repete: 'nenhuma', ate: null, status: 'agendado' });
  assert.equal((await rodarAgenda({ agora: agoraBR('07:05') })).resumos, 0, 'desligado');
  const t3 = preparar();
  assert.equal((await rodarAgenda({ agora: agoraBR('07:05') })).resumos, 0, 'sem nada no dia, silêncio');
  void t3;
});
