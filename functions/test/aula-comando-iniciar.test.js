// Aula ao vivo com sala de preparação: abrir a sala não começa o relógio; só o comando de iniciar começa.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const aulasApi = require('../api/aulas');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'uT' };
const outro = { role: 'treinador', treinadorId: 't2', uid: 'uT2' };
const aluno = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'uA' };

function preparar() {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal' }, { id: 't2', nome: 'Outro' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo', push_token: 'tok-a1' }],
    aulas: [],
    foco_hr_sessions: [],
    treino_registros: [],
    periodos: [],
  });
  return estado.banco.tabelas;
}

test('abrir a sala NÃO começa a aula: sem comecouEm e com duração zero', async () => {
  const t = preparar();
  estado.usuario = treinador;
  const a = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'Funcional', aviso: { ativo: true } })).corpo.aula;
  assert.equal(a.comecouEm, null);
  assert.equal(a.comecou, false);
  assert.equal(a.duracaoSeg, 0);
  assert.equal(t.aulas[0].comecou_em ?? null, null);
  // o aluno consulta a sala e vê que ainda não começou
  estado.usuario = aluno;
  const lite = (await chamar(aulasApi, 'GET', { ativa: '1' })).corpo.ativa;
  assert.equal(lite.id, a.id);
  assert.equal(lite.comecouEm, null);
  const aviso = arquivos.pushes.find((p) => /sala aberta/i.test(p.titulo || p.title || JSON.stringify(p)));
  assert.ok(aviso, 'o aviso diz que a sala abriu, não que a aula começou');
});

test('o comando de iniciar grava a hora, é só do personal dono e não muda se repetido', async () => {
  const t = preparar();
  estado.usuario = treinador;
  const a = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, { titulo: 'HIIT' })).corpo.aula;

  estado.usuario = aluno;
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a.id })).codigo, 403, 'aluno não dá o comando');
  estado.usuario = outro;
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a.id })).codigo, 404, 'personal de outra conta');

  estado.usuario = treinador;
  const r = await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a.id });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(r.corpo.aula.comecou, true);
  const hora = t.aulas[0].comecou_em;
  assert.ok(hora, 'gravou a hora do comando');
  assert.equal(r.corpo.jaComecou, false);

  const de_novo = await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a.id });
  assert.equal(de_novo.corpo.jaComecou, true);
  assert.equal(t.aulas[0].comecou_em, hora, 'repetir não muda a hora');

  estado.usuario = aluno;
  assert.equal((await chamar(aulasApi, 'GET', { ativa: '1' })).corpo.ativa.comecouEm, hora, 'o aluno passa a ver a hora do comando');
});

test('a duração conta do comando, não da abertura da sala', async () => {
  const t = preparar();
  const agora = Date.now();
  t.aulas.push({ id: 'x1', treinador_id: 't1', titulo: 'Longa espera', room_code: null, iniciada_em: new Date(agora - 30 * 60 * 1000).toISOString(), comecou_em: new Date(agora - 10 * 60 * 1000).toISOString(), encerrada_em: null });
  estado.usuario = treinador;
  const d = (await chamar(aulasApi, 'GET', {})).corpo.ativa.duracaoSeg;
  assert.ok(d >= 595 && d <= 610, `10 min de aula (e não 30 de sala): ${d}`);
});

test('não dá para iniciar uma aula já encerrada; sala que nunca começou fecha com duração zero', async () => {
  const t = preparar();
  estado.usuario = treinador;
  const a = (await chamar(aulasApi, 'POST', { acao: 'iniciar' }, {})).corpo.aula;
  const fim = await chamar(aulasApi, 'POST', { acao: 'finalizar' }, { id: a.id });
  assert.equal(fim.codigo, 200);
  assert.equal(fim.corpo.aula.duracaoSeg, 0);
  assert.equal((await chamar(aulasApi, 'POST', { acao: 'comecar' }, { id: a.id })).codigo, 400);
  assert.equal(t.aulas[0].comecou_em ?? null, null);
});
