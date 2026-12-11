// Aula ao vivo: iniciar, registrar sessões dos alunos, ranking, finalizar e histórico.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const aulasApi = require('../api/aulas');
const hr = require('../api/hr-sessions');
const resumoApi = require('../api/resumo');
const { xpDaSessao, ranking } = require('../lib/aulas');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1', treinadorId = 't1') => ({ role: 'aluno', treinadorId, alunoId: id, uid: `u-${id}` });

function preparar() {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal' }, { id: 't2', nome: 'Outro' }],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca' },
      { id: 'a2', treinador_id: 't1', nome: 'Bruno' },
      { id: 'a3', treinador_id: 't1', nome: 'Carla' },
      { id: 'a4', treinador_id: 't2', nome: 'Alheio' },
    ],
    aulas: [],
    foco_hr_sessions: [],
    treino_registros: [],
    periodos: [],
  });
  return estado.banco.tabelas;
}

const sessao = (zonasSeg, extra = {}) => ({ modo: 'turma', avgBpm: 140, maxBpm: 170, minBpm: 100, calorias: 300, duracaoSeg: 1800, fcMax: 188, zonasSeg, ...extra });

test('XP: esforço + presença na aula + bônus de zona intensa', () => {
  assert.equal(xpDaSessao({ zonasSeg: [0, 600, 0, 0, 0], duracaoSeg: 600, naAula: false }), 20);
  assert.equal(xpDaSessao({ zonasSeg: [0, 600, 0, 0, 0], duracaoSeg: 600, naAula: true }), 40, 'presença +20');
  assert.equal(xpDaSessao({ zonasSeg: [0, 0, 0, 300, 0], duracaoSeg: 300, naAula: true }), 20 + 20 + 15, 'esforço 20 + presença + intensa');
  assert.equal(xpDaSessao({ zonasSeg: [0, 0, 0, 0, 0], duracaoSeg: 120, naAula: true }), 0, 'aula curta não rende presença');
  assert.equal(xpDaSessao({ zonasSeg: null, duracaoSeg: 1800, naAula: false }), 30, 'sem zonas: 1 XP por minuto');
});

test('ranking: soma as sessões do aluno e empate divide a posição', () => {
  const r = ranking([
    { aluno_id: 'x', xp: 50, calorias: 100, duracao_seg: 600 },
    { aluno_id: 'x', xp: 30, calorias: 50, duracao_seg: 300 },
    { aluno_id: 'y', xp: 80, calorias: 150, duracao_seg: 900 },
    { aluno_id: 'z', xp: 10, calorias: 10, duracao_seg: 100 },
  ]);
  assert.deepEqual(r.map((a) => [a.alunoId, a.xp, a.posicao]), [['x', 80, 1], ['y', 80, 1], ['z', 10, 3]].map((l) => (l[0] === 'x' || l[0] === 'y' ? l : l)));
});

test('aula: só o treinador abre; abrir de novo devolve a mesma; aluno vê a aula aberta com o código', async () => {
  const t = preparar();
  estado.usuario = aluno();
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'X' })).codigo, 403);
  estado.usuario = treinador();
  const a = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: '  Funcional 18h  ', roomCode: 'abc234' });
  assert.equal(a.codigo, 200);
  assert.equal(a.corpo.aula.titulo, 'Funcional 18h');
  assert.equal(a.corpo.aula.roomCode, 'ABC234');
  const b = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Outra' });
  assert.equal(b.corpo.jaAtiva, true);
  assert.equal(b.corpo.aula.id, a.corpo.aula.id);
  assert.equal(t.aulas.length, 1);
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: '', roomCode: 'a b!' })).corpo.aula.roomCode, 'ABC234');
  estado.usuario = aluno();
  const v = await chamar(aulasApi, 'GET');
  assert.equal(v.corpo.ativa.titulo, 'Funcional 18h');
  assert.equal(v.corpo.ativa.roomCode, 'ABC234');
  estado.usuario = aluno('a4', 't2');
  assert.equal((await chamar(aulasApi, 'GET')).corpo.ativa, null, 'aluno de outro personal não vê a aula');
});

test('aula: sessões entram com XP e posição; finalizar devolve o ranking; histórico do aluno e do personal', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const aulaId = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'HIIT', roomCode: 'ZZZ999' })).corpo.aula.id;

  // O personal registra o aluno 1 (bracelete no aparelho dele); o aluno 2 envia pelo próprio celular.
  const r1 = await chamar(hr, 'POST', {}, { ...sessao([0, 300, 600, 600, 300]), alunoId: 'a1', aulaId });
  assert.equal(r1.codigo, 200);
  assert.equal(r1.corpo.aulaId, aulaId);
  estado.usuario = aluno('a2');
  const r2 = await chamar(hr, 'POST', {}, sessao([0, 600, 300, 0, 0], { aulaId }));
  assert.equal(r2.codigo, 200);
  assert.ok(r2.corpo.xp > 0);
  estado.usuario = aluno('a3');
  await chamar(hr, 'POST', {}, sessao([300, 300, 0, 0, 0], { aulaId }));
  assert.equal(t.foco_hr_sessions.length, 3);
  assert.equal(t.foco_hr_sessions[0].aula_id, aulaId);

  // Aula de outro personal: a sessão é salva sem aula, sem perder o treino.
  estado.usuario = aluno('a4', 't2');
  const alheia = await chamar(hr, 'POST', {}, sessao([0, 600, 0, 0, 0], { aulaId }));
  assert.equal(alheia.codigo, 200);
  assert.equal(alheia.corpo.aulaIgnorada, true);
  assert.equal(t.foco_hr_sessions[3].aula_id, null);

  estado.usuario = treinador();
  const fim = await chamar(aulasApi, 'POST', { acao: 'finalizar' }, { id: aulaId });
  assert.equal(fim.codigo, 200);
  assert.equal(fim.corpo.aula.ativa, false);
  assert.equal(fim.corpo.aula.participantes, 3);
  assert.deepEqual(fim.corpo.ranking.map((x) => x.nome), ['Rebeca', 'Bruno', 'Carla']);
  assert.deepEqual(fim.corpo.ranking.map((x) => x.posicao), [1, 2, 3]);
  assert.equal(t.aulas[0].encerrada_em !== null, true);

  // Sessão que chega depois do fim (aluno estava offline) ainda entra na aula.
  estado.usuario = aluno('a2');
  assert.equal((await chamar(hr, 'POST', {}, sessao([0, 60, 0, 0, 0], { aulaId }))).corpo.aulaId, aulaId);

  // Histórico do personal.
  estado.usuario = treinador();
  const lista = (await chamar(aulasApi, 'GET')).corpo;
  assert.equal(lista.ativa, null);
  assert.equal(lista.aulas[0].titulo, 'HIIT');
  assert.equal(lista.aulas[0].participantes, 3);
  assert.equal(lista.aulas[0].top[0].nome, 'Rebeca');
  assert.equal(lista.semana.aulas, 1);
  assert.equal((await chamar(aulasApi, 'GET', { id: aulaId })).corpo.ranking.length, 3);
  estado.usuario = treinador('t2');
  assert.equal((await chamar(aulasApi, 'GET', { id: aulaId })).codigo, 404, 'outro personal não vê');

  // Histórico do aluno: só a posição dele, sem os nomes dos colegas.
  estado.usuario = aluno('a1');
  const minhas = (await chamar(aulasApi, 'GET')).corpo;
  assert.equal(minhas.aulas.length, 1);
  assert.equal(minhas.aulas[0].posicao, 1);
  assert.equal(minhas.aulas[0].participantes, 3);
  assert.equal(minhas.perfil.vitorias, 1);
  assert.equal(minhas.perfil.podios, 1);
  assert.equal(JSON.stringify(minhas).includes('Bruno'), false);
  const det = (await chamar(aulasApi, 'GET', { id: aulaId })).corpo;
  assert.equal(det.eu.posicao, 1);
  assert.equal(det.ranking, undefined);
  estado.usuario = aluno('a4', 't2');
  assert.equal((await chamar(aulasApi, 'GET', { id: aulaId })).codigo, 404);

  // O histórico de sessões traz XP, título da aula e posição; o resumo soma o XP do cardio.
  estado.usuario = aluno('a1');
  const hist = (await chamar(hr, 'GET')).corpo;
  assert.equal(hist.sessoes[0].aulaTitulo, 'HIIT');
  assert.equal(hist.sessoes[0].posicao, 1);
  assert.ok(hist.sessoes[0].xp > 0);
  assert.equal(hist.perfil.aulas, 1);
  assert.equal((await chamar(resumoApi, 'GET')).corpo.cardioXp, hist.sessoes[0].xp);
});

test('aula esquecida aberta fecha sozinha depois de 8 horas', async () => {
  const t = preparar();
  t.aulas.push({ id: 'velha', treinador_id: 't1', titulo: 'Ontem', room_code: null, iniciada_em: new Date(Date.now() - 9 * 3600 * 1000).toISOString(), encerrada_em: null });
  estado.usuario = treinador();
  const r = (await chamar(aulasApi, 'GET')).corpo;
  assert.equal(r.ativa, null);
  assert.ok(t.aulas[0].encerrada_em);
  assert.equal(new Date(t.aulas[0].encerrada_em).getTime() - new Date(t.aulas[0].iniciada_em).getTime(), 8 * 3600 * 1000);
});

test('fim da aula com aluno no celular: o painel grava uma sessão provisória e a do aluno a substitui', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const a = await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Funcional', roomCode: 'ZZZ234' });
  const id = a.corpo.aula.id;
  const provisoria = { alunoId: 'a1', aulaId: id, modo: 'turma', deviceName: 'Painel da aula', avgBpm: null, maxBpm: null, minBpm: null, calorias: 210, duracaoSeg: 1500, fcMax: 188, zonasSeg: [0, 300, 600, 300, 0] };
  assert.equal((await chamar(hr, 'POST', {}, provisoria)).codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1, 'grava com o que o painel acompanhou');
  assert.equal((await chamar(hr, 'POST', {}, provisoria)).corpo.jaExiste, true, 'duas vezes não duplica');
  assert.equal(t.foco_hr_sessions.length, 1);

  // o resultado já não sai zerado
  const fim = await chamar(aulasApi, 'POST', { acao: 'finalizar' }, { id });
  assert.equal(fim.corpo.ranking.length, 1);
  assert.equal(fim.corpo.ranking[0].calorias, 210);

  // o celular do aluno chega depois: a sessão real entra e a provisória sai
  estado.usuario = aluno('a1');
  assert.equal((await chamar(hr, 'POST', {}, sessao([0, 200, 700, 400, 0], { aulaId: id, deviceName: 'Polar H10', calorias: 320 }))).codigo, 200);
  assert.equal(t.foco_hr_sessions.length, 1, 'não conta duas vezes');
  assert.equal(t.foco_hr_sessions[0].device_name, 'Polar H10');
  estado.usuario = treinador();
  assert.equal((await chamar(aulasApi, 'GET', { id })).corpo.ranking[0].calorias, 320);

  // se o aluno já tinha gravado, o painel não grava por cima
  estado.usuario = treinador();
  assert.equal((await chamar(hr, 'POST', {}, { ...provisoria, alunoId: 'a1' })).corpo.jaExiste, true);
  assert.equal(t.foco_hr_sessions.length, 1);
});
