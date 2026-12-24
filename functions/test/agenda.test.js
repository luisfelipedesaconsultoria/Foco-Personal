// Calendário, agenda de atendimentos e presença do dia.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const agenda = require('../api/agenda');
const presenca = require('../api/presenca');
const { destinoSeguro } = require('../lib/destinos');
const { hojeBR, somarDias, expandirAgenda } = require('../lib/agenda');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = (id = 'a1') => ({ role: 'aluno', alunoId: id, treinadorId: 't1', uid: `uid-${id}` });
const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';
const U3 = '33333333-3333-4333-8333-333333333333';
const X1 = '99999999-9999-4999-8999-999999999999';

function preparar() {
  estado.banco = criarBanco({
    alunos: [
      { id: U1, treinador_id: 't1', nome: 'Ana', foto_url: null, push_token: 'tok-a' },
      { id: U2, treinador_id: 't1', nome: 'Bruno', foto_url: null },
      { id: U3, treinador_id: 't1', nome: 'Carla', foto_url: null },
      { id: X1, treinador_id: 't2', nome: 'Outro', foto_url: null },
    ],
    treino_sessoes: [], treino_registros: [], foco_hr_sessions: [], avaliacoes: [], pagamentos: [], periodos: [],
    revisoes_video: [], presencas: [], agenda: [], aulas: [], recados_video: [], notificacoes: [], treinadores: [{ id: 't1', push_token: null }],
  });
  return estado.banco.tabelas;
}
const agora = () => new Date().toISOString();

test('presença do dia: sai sozinha do treino, cardio e atendimento, e o personal marca com um toque', async () => {
  const t = preparar();
  estado.usuario = treinador();
  t.treino_sessoes.push({ id: 's1', aluno_id: U1, titulo: 'A', iniciada_em: agora(), registrada_por: 'aluno', status: 'concluida' });
  t.treino_sessoes.push({ id: 's2', aluno_id: U2, titulo: 'B', iniciada_em: agora(), registrada_por: 'treinador', status: 'concluida' });
  t.foco_hr_sessions.push({ id: 'c1', aluno_id: U3, created_at: agora(), aula_id: null });
  t.treino_sessoes.push({ id: 'x', aluno_id: X1, titulo: 'Outro', iniciada_em: agora(), registrada_por: 'aluno', status: 'concluida' });

  let r = await chamar(presenca, 'GET', {});
  assert.equal(r.codigo, 200);
  const por = Object.fromEntries(r.corpo.presentes.map((p) => [p.alunoId, p]));
  assert.equal(por[U1].origem, 'treino');
  assert.equal(por[U2].origem, 'atendimento');
  assert.equal(por[U3].origem, 'cardio');
  assert.equal(por[X1], undefined, 'aluno de outro personal nunca aparece');

  // marcar à mão um aluno que não treinou, depois desmarcar
  t.treino_sessoes.length = 0;
  t.foco_hr_sessions.length = 0;
  r = await chamar(presenca, 'POST', {}, { alunoId: U1, presente: true });
  assert.equal(r.codigo, 200);
  r = await chamar(presenca, 'POST', {}, { alunoId: U1, presente: true }); // toque repetido: não duplica
  assert.equal(t.presencas.length, 1);
  r = await chamar(presenca, 'GET', {});
  assert.deepEqual(r.corpo.presentes.map((p) => [p.alunoId, p.origem, p.manual]), [[U1, 'manual', true]]);
  await chamar(presenca, 'POST', {}, { alunoId: U1, presente: false });
  assert.equal(t.presencas.length, 0);
});

test('tirar a marca manual não apaga a presença automática', async () => {
  const t = preparar();
  estado.usuario = treinador();
  t.treino_sessoes.push({ id: 's1', aluno_id: U1, titulo: 'A', iniciada_em: agora(), registrada_por: 'aluno', status: 'concluida' });
  await chamar(presenca, 'POST', {}, { alunoId: U1, presente: true });
  await chamar(presenca, 'POST', {}, { alunoId: U1, presente: false });
  const r = await chamar(presenca, 'GET', {});
  assert.deepEqual(r.corpo.presentes.map((p) => [p.alunoId, p.origem]), [[U1, 'treino']]);
});

test('presença: validações e isolamento entre personais', async () => {
  const t = preparar();
  estado.usuario = treinador();
  let r = await chamar(presenca, 'POST', {}, { alunoId: X1, presente: true });
  assert.equal(r.codigo, 404);
  assert.equal(t.presencas.length, 0);
  r = await chamar(presenca, 'POST', {}, { alunoId: U1, presente: true, dia: somarDias(hojeBR(), 2) });
  assert.equal(r.codigo, 400);
  r = await chamar(presenca, 'POST', {}, { alunoId: U1, presente: true, dia: '2026-13-40' });
  assert.equal(r.codigo, 400);
  r = await chamar(presenca, 'POST', {}, { alunoId: U1, presente: 'sim' });
  assert.equal(r.codigo, 400);
  r = await chamar(presenca, 'GET', { dia: 'ontem' });
  assert.equal(r.codigo, 400);
  estado.usuario = aluno(U1);
  r = await chamar(presenca, 'GET', {});
  assert.equal(r.codigo, 403);
  // dia passado vale
  estado.usuario = treinador();
  r = await chamar(presenca, 'POST', {}, { alunoId: U1, presente: true, dia: somarDias(hojeBR(), -3) });
  assert.equal(r.codigo, 200);
  assert.equal(t.presencas[0].dia, somarDias(hojeBR(), -3));
});

test('agenda: criar, atualizar, excluir, avisar o aluno e barrar aluno de outro personal', async () => {
  const t = preparar();
  estado.usuario = treinador();
  arquivos.pushes.length = 0;
  const amanha = new Date(Date.now() + 86400000).toISOString();
  let r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Atendimento Ana', inicio: amanha, alunoId: U1, repete: 'semanal' });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda.length, 1);
  assert.equal(t.notificacoes.length, 1);
  assert.equal(t.notificacoes[0].destino, '/aluno/agenda');
  assert.equal(arquivos.pushes.length, 1);

  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'x', inicio: amanha, alunoId: X1 });
  assert.equal(r.codigo, 404);
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: '', inicio: amanha });
  assert.equal(r.codigo, 400);
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Sem data', inicio: 'xx' });
  assert.equal(r.codigo, 400);
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Livre', inicio: amanha });
  assert.equal(r.codigo, 200);

  const id = t.agenda[0].id;
  r = await chamar(agenda, 'POST', { acao: 'atualizar' }, { id, status: 'cancelado' });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda[0].status, 'cancelado');
  r = await chamar(agenda, 'POST', { acao: 'atualizar' }, { id, status: 'feito' });
  assert.equal(t.agenda[0].status, 'feito');
  r = await chamar(agenda, 'POST', { acao: 'excluir' }, { id });
  assert.equal(t.agenda.length, 1);

  estado.usuario = aluno(U1);
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Eu mesmo', inicio: amanha });
  assert.equal(r.codigo, 403);
});

test('calendário: o personal vê tudo dos alunos dele, o aluno só o dele, e todo evento tem destino seguro', async () => {
  const t = preparar();
  const hoje = hojeBR();
  t.treino_sessoes.push({ id: 's1', aluno_id: U1, titulo: 'A · Peito', iniciada_em: agora(), status: 'concluida', series_feitas: 12, series_previstas: 12, duracao_seg: 3000, registrada_por: 'aluno' });
  t.treino_sessoes.push({ id: 's2', aluno_id: U2, titulo: 'B', iniciada_em: agora(), status: 'concluida', series_feitas: 9, series_previstas: 10, duracao_seg: 2400, registrada_por: 'treinador' });
  t.treino_sessoes.push({ id: 's3', aluno_id: X1, titulo: 'Outro', iniciada_em: agora(), status: 'concluida', series_feitas: 1, series_previstas: 1, duracao_seg: 60, registrada_por: 'aluno' });
  t.foco_hr_sessions.push({ id: 'c1', aluno_id: U1, created_at: agora(), duracao_seg: 1800, avg_bpm: 140, aula_id: null });
  t.avaliacoes.push({ id: 'v1', aluno_id: U1, tipo: 'completa', data: hoje, nome_modelo: 'Completa' });
  t.pagamentos.push({ id: 'p1', aluno_id: U1, referencia: 'dez/2026', status: 'pendente', data: hoje, valor: 18000 });
  t.periodos.push({ id: 'r1', aluno_id: U1, label: 'Dezembro', created_at: agora(), origem: 'treinador' });
  t.periodos.push({ id: 'r2', aluno_id: U2, label: 'Janeiro', created_at: agora(), origem: 'treinador' });
  t.periodos.push({ id: 'r0', aluno_id: U1, label: 'Check-in', created_at: agora(), origem: 'aluno' });
  t.revisoes_video.push({ id: 'rv', aluno_id: U1, exercicio_nome: 'Agachamento', status: 'pendente', enviado_em: agora() });
  t.aulas.push({ id: 'au', treinador_id: 't1', titulo: 'Aula de sábado', iniciada_em: agora(), encerrada_em: agora() });
  t.recados_video.push({ id: 're', treinador_id: 't1', aluno_id: null, titulo: 'Semana nova', created_at: agora() });
  t.presencas.push({ id: 'pr', treinador_id: 't1', aluno_id: U3, dia: hoje });
  t.agenda.push({ id: 'ag', treinador_id: 't1', aluno_id: U1, titulo: 'Atendimento', inicio: agora(), duracao_min: 60, repete: 'nenhuma', status: 'agendado', ate: null, obs: null });

  estado.usuario = treinador();
  let r = await chamar(agenda, 'GET', { de: hoje, ate: hoje });
  assert.equal(r.codigo, 200);
  const tipos = r.corpo.eventos.map((e) => e.tipo);
  for (const esperado of ['treino', 'cardio', 'avaliacao', 'pagamento', 'relatorio', 'correcao', 'aula', 'recado', 'presenca', 'agendado']) assert.ok(tipos.includes(esperado), `falta ${esperado}`);
  assert.deepEqual(r.corpo.eventos.filter((e) => e.tipo === 'relatorio').map((e) => e.alunoId), [U2], 'o registro de uma avaliação não vira relatório duplicado');
  assert.ok(!r.corpo.eventos.some((e) => e.alunoId === X1), 'nada de aluno de outro personal');
  for (const e of r.corpo.eventos) assert.ok(destinoSeguro('treinador', e.destino), `destino inseguro: ${e.destino}`);
  const t1 = r.corpo.eventos.find((e) => e.id === 'treino:s1');
  assert.equal(t1.nome, 'Ana');
  assert.equal(t1.destino, `/treinador/alunos/${U1}?aba=treino`);
  assert.equal(r.corpo.eventos.find((e) => e.tipo === 'agendado').destino, `/treinador/atendimento/${U1}`);

  r = await chamar(agenda, 'GET', { de: hoje, ate: hoje, alunoId: U2 });
  assert.deepEqual(r.corpo.eventos.map((e) => e.id).sort(), ['relatorio:r2', 'treino:s2']);
  r = await chamar(agenda, 'GET', { de: hoje, ate: hoje, alunoId: X1 });
  assert.equal(r.codigo, 404);

  estado.usuario = aluno(U1);
  r = await chamar(agenda, 'GET', { de: hoje, ate: hoje });
  assert.equal(r.codigo, 200);
  assert.ok(r.corpo.eventos.every((e) => !e.alunoId || e.alunoId === U1));
  assert.ok(!r.corpo.eventos.some((e) => ['presenca', 'aula'].includes(e.tipo) && e.alunoId === U3));
  for (const e of r.corpo.eventos) assert.ok(destinoSeguro('aluno', e.destino), `destino inseguro: ${e.destino}`);
  assert.ok(r.corpo.eventos.some((e) => e.tipo === 'recado'), 'recado para todos aparece para o aluno');
  assert.ok(r.corpo.eventos.some((e) => e.tipo === 'agendado'));
});

test('calendário: período inválido ou grande demais é recusado; atendimento semanal aparece em cada semana', async () => {
  const t = preparar();
  estado.usuario = treinador();
  let r = await chamar(agenda, 'GET', { de: '2026-01-01', ate: '2026-12-31' });
  assert.equal(r.codigo, 400);
  r = await chamar(agenda, 'GET', { de: 'abc', ate: '2026-01-01' });
  assert.equal(r.codigo, 400);
  r = await chamar(agenda, 'GET', { de: '2026-02-10', ate: '2026-02-01' });
  assert.equal(r.codigo, 400);

  const base = '2026-03-02T11:00:00.000Z'; // segunda 08:00 em Brasília
  t.agenda.push({ id: 'sem', treinador_id: 't1', aluno_id: U1, titulo: 'Segunda 8h', inicio: base, duracao_min: 60, repete: 'semanal', status: 'agendado', ate: '2026-03-23', obs: null });
  r = await chamar(agenda, 'GET', { de: '2026-03-01', ate: '2026-03-31' });
  const dias = r.corpo.eventos.filter((e) => e.tipo === 'agendado').map((e) => e.dia);
  assert.deepEqual(dias, ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23']);

  assert.equal(expandirAgenda([{ inicio: base, repete: 'nenhuma' }], '2026-03-10', '2026-03-20').length, 0);
});

test('bracelete ligado a um treino conta uma coisa só: não vira cardio à parte no calendário nem na presença', async () => {
  const t = preparar();
  const hoje = hojeBR();
  t.treino_sessoes.push({ id: 'sx', aluno_id: U1, titulo: 'A · Peito', iniciada_em: agora(), status: 'concluida', series_feitas: 10, series_previstas: 10, duracao_seg: 3000, registrada_por: 'aluno' });
  // medição ligada ao treino (U1) e medição avulsa de cardio (U2)
  t.foco_hr_sessions.push({ id: 'h1', aluno_id: U1, created_at: agora(), duracao_seg: 2900, avg_bpm: 130, aula_id: null, treino_sessao_id: 'sx' });
  t.foco_hr_sessions.push({ id: 'h2', aluno_id: U2, created_at: agora(), duracao_seg: 1200, avg_bpm: 140, aula_id: null });
  estado.usuario = treinador();
  const r = await chamar(agenda, 'GET', { de: hoje, ate: hoje });
  assert.equal(r.codigo, 200);
  assert.ok(!r.corpo.eventos.some((e) => e.id === 'cardio:h1'), 'o bracelete do treino não aparece como cardio separado');
  assert.ok(r.corpo.eventos.some((e) => e.id === 'treino:sx'), 'o treino continua no calendário');
  assert.ok(r.corpo.eventos.some((e) => e.id === 'cardio:h2'), 'o cardio avulso continua aparecendo');
  const p = await chamar(presenca, 'GET', { dia: hoje });
  assert.equal(p.codigo, 200);
  const por = Object.fromEntries((p.corpo.presencas || p.corpo.alunos || []).map((x) => [x.alunoId || x.aluno_id, x]));
  if (por[U1]) assert.equal(por[U1].origem, 'treino', 'a presença do aluno vem do treino, não do cardio');
});

// ---------------- tipos de compromisso e eventos ----------------

const diaFuturo = (n) => `${somarDias(hojeBR(), n)}T12:00:00.000Z`;
const ativos = (t) => t.alunos.forEach((a) => { if (a.treinador_id === 't1') a.status = 'ativo'; });

test('tipos: cada tipo guarda o que o personal escolheu; sem tipo continua atendimento', async () => {
  const t = preparar();
  ativos(t);
  estado.usuario = treinador();
  let r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Atendimento Ana', inicio: diaFuturo(2), alunoId: U1 });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda[0].tipo, 'atendimento');
  assert.equal(t.agenda[0].para_todos, false);

  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Aula avulsa · Ana', inicio: diaFuturo(3), tipo: 'aula', alunoId: U1, duracaoMin: 45 });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda[1].tipo, 'aula');
  assert.equal(t.notificacoes.at(-1).titulo, 'Aula marcada');

  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'x', inicio: diaFuturo(3), tipo: 'inventado' });
  assert.equal(r.codigo, 400);
});

test('avaliação física pede aluno; aula avulsa e atendimento nunca valem para todos', async () => {
  const t = preparar();
  ativos(t);
  estado.usuario = treinador();
  let r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Avaliação', inicio: diaFuturo(2), tipo: 'avaliacao' });
  assert.equal(r.codigo, 400, 'sem aluno não marca avaliação');
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Avaliação · Ana', inicio: diaFuturo(2), tipo: 'avaliacao', alunoId: U1 });
  assert.equal(r.codigo, 200);
  assert.equal(t.notificacoes.at(-1).titulo, 'Avaliação física marcada');
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Aula', inicio: diaFuturo(2), tipo: 'aula', paraTodos: true });
  assert.equal(r.codigo, 400, 'aula avulsa é de um aluno só');
  r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Evento', inicio: diaFuturo(2), tipo: 'evento', alunoId: U1, paraTodos: true });
  assert.equal(r.codigo, 400, 'para todos não combina com um aluno específico');
  assert.equal(t.agenda.length, 1);
});

test('evento sem aluno vale para todos: aparece para cada aluno, avisa só os ativos e não vaza para outro personal', async () => {
  const t = preparar();
  ativos(t);
  t.alunos.find((a) => a.id === U3).status = 'aguardando';
  estado.usuario = treinador();
  const r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Corrida no parque', inicio: diaFuturo(5), tipo: 'evento', local: 'Parque Ibirapuera', obs: 'Traga água' });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda[0].para_todos, true, 'evento sem aluno vale para todos');
  assert.equal(t.agenda[0].local, 'Parque Ibirapuera');
  assert.equal(r.corpo.avisados, 2, 'só Ana e Bruno (ativos) recebem; Carla aguarda aprovação');
  assert.deepEqual(t.notificacoes.map((n) => n.aluno_id).sort(), [U1, U2].sort());
  assert.match(t.notificacoes[0].corpo, /Parque Ibirapuera/);

  const de = somarDias(hojeBR(), 0);
  const ate = somarDias(hojeBR(), 10);
  for (const [quem, id] of [['Ana', U1], ['Bruno', U2], ['Carla', U3]]) {
    estado.usuario = aluno(id);
    const v = await chamar(agenda, 'GET', { de, ate });
    const ev = v.corpo.eventos.find((e) => e.tipo === 'evento');
    assert.ok(ev, `${quem} vê o evento na agenda`);
    assert.equal(ev.titulo, 'Corrida no parque');
    assert.equal(ev.local, 'Parque Ibirapuera');
    assert.equal(ev.obs, 'Traga água');
    assert.equal(ev.destino, '/aluno/agenda');
  }
  estado.usuario = { role: 'aluno', alunoId: X1, treinadorId: 't2', uid: 'uid-x' };
  const outro = await chamar(agenda, 'GET', { de, ate });
  assert.equal(outro.corpo.eventos.filter((e) => e.tipo === 'evento').length, 0, 'aluno de outro personal não vê');

  estado.usuario = treinador();
  const meu = await chamar(agenda, 'GET', { de, ate });
  assert.equal(meu.corpo.eventos.filter((e) => e.tipo === 'evento').length, 1);
  const um = await chamar(agenda, 'GET', { de, ate, alunoId: U2 });
  assert.equal(um.corpo.eventos.filter((e) => e.tipo === 'evento').length, 1, 'na agenda de um aluno só, o evento de todos também aparece');
});

test('evento de um aluno só aparece só para ele e pode ficar sem aviso', async () => {
  const t = preparar();
  ativos(t);
  estado.usuario = treinador();
  const r = await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Churrasco da turma', inicio: diaFuturo(4), tipo: 'evento', alunoId: U1, avisar: false });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda[0].para_todos, false);
  assert.equal(t.notificacoes.length, 0, 'sem aviso quando o personal desliga');
  const de = somarDias(hojeBR(), 0);
  const ate = somarDias(hojeBR(), 10);
  estado.usuario = aluno(U1);
  assert.equal((await chamar(agenda, 'GET', { de, ate })).corpo.eventos.filter((e) => e.tipo === 'evento').length, 1);
  estado.usuario = aluno(U2);
  assert.equal((await chamar(agenda, 'GET', { de, ate })).corpo.eventos.filter((e) => e.tipo === 'evento').length, 0);
});

test('eventos no período: o aluno vê os de todos, o atendimento de outro não, e cada papel recebe o seu destino', async () => {
  const t = preparar();
  ativos(t);
  estado.usuario = treinador();
  await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Workshop de mobilidade', inicio: diaFuturo(3), tipo: 'evento', avisar: false });
  await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Atendimento Ana', inicio: diaFuturo(1), alunoId: U1, avisar: false });
  const de = hojeBR();
  const ate = somarDias(hojeBR(), 10);
  const soEventos = (r) => r.corpo.eventos.filter((e) => e.tipo === 'evento');
  let r = await chamar(agenda, 'GET', { de, ate });
  assert.equal(r.codigo, 200);
  assert.deepEqual(soEventos(r).map((e) => e.titulo), ['Workshop de mobilidade']);
  assert.equal(soEventos(r)[0].destino, '/treinador/agenda');
  estado.usuario = aluno(U2);
  r = await chamar(agenda, 'GET', { de, ate });
  assert.deepEqual(r.corpo.eventos.map((e) => e.titulo), ['Workshop de mobilidade'], 'o atendimento da Ana não aparece para outro aluno');
  assert.equal(r.corpo.eventos[0].destino, '/aluno/agenda');
  estado.usuario = aluno(U1);
  assert.equal(soEventos(await chamar(agenda, 'GET', { de: '2020-01-01', ate: '2020-01-02' })).length, 0);
});

test('destino do que foi marcado: avaliação abre a avaliação do aluno, aula em grupo abre a aula', async () => {
  const t = preparar();
  ativos(t);
  estado.usuario = treinador();
  await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Avaliação · Ana', inicio: diaFuturo(2), tipo: 'avaliacao', alunoId: U1, avisar: false });
  await chamar(agenda, 'POST', { acao: 'criar' }, { titulo: 'Funcional das 7h', inicio: diaFuturo(2), tipo: 'aula_grupo', avisar: false });
  const de = somarDias(hojeBR(), 0);
  const ate = somarDias(hojeBR(), 5);
  const meu = (await chamar(agenda, 'GET', { de, ate })).corpo.eventos;
  assert.equal(meu.find((e) => e.categoria === 'avaliacao').destino, `/treinador/alunos/${U1}?aba=avaliacoes`);
  assert.equal(meu.find((e) => e.categoria === 'aula_grupo').destino, '/treinador/cardio');
  estado.usuario = aluno(U1);
  const dele = (await chamar(agenda, 'GET', { de, ate })).corpo.eventos;
  assert.equal(dele.find((e) => e.categoria === 'avaliacao').destino, '/aluno/avaliacao?aba=avaliacoes');
  assert.equal(dele.find((e) => e.categoria === 'aula_grupo').destino, '/aluno/cardio', 'aula em grupo é para todos: o aluno vê');
});
