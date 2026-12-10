const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/periodizacao');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const sessoes = require('../api/treino-sessoes');
const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'u-t1' });
const aluno = () => ({ role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u-a1' });
const ex = (n) => ({ nome: n, series: [{ reps: 10, carga: 20 }, { reps: 10, carga: 20 }] });
test('escolher o dia depois de iniciar e descartar', async () => {
  estado.banco = criarBanco({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo' }], exercicios: [], treinos_atribuidos: [], treino_registros: [], treino_sessoes: [], treino_feedbacks: [], notificacoes: [], pagamentos: [] });
  estado.usuario = treinador();
  const dias = ['A · Peito', 'B · Costas', 'C · Pernas', 'D · Ombros', 'E · Braços'].map((nome, i) => ({ nome, exercicios: [ex(`Ex ${i}a`), ex(`Ex ${i}b`)] }));
  let r = await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', blocoNome: 'X', dias, periodizacao: { modelo: 'volume_progressivo', sessoesPorSemana: 5, semanas: P.gerarSemanas('volume_progressivo', 6) } });
  assert.equal(r.codigo, 200);
  estado.usuario = aluno();
  const dia = async () => (await chamar(atribuidos, 'GET', {})).corpo.treino.treinoHoje.diaIndex;
  for (const alvo of [3, 1, 4, 0, 2]) {
    r = await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: alvo });
    assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
    assert.equal(await dia(), alvo, 'após trocar');
    // abre a sessão e abandona (nada registrado), como ao entrar e sair da tela
    const ini = await chamar(sessoes, 'POST', { acao: 'iniciar' }, {});
    assert.equal(ini.codigo, 200, JSON.stringify(ini.corpo));
    assert.equal(await dia(), alvo, 'após iniciar');
    const g = (await chamar(atribuidos, 'GET', {})).corpo.treino;
    assert.equal(g.programa.sincronizar, false, 'não deve mandar sincronizar');
  }
  // descartar e escolher outro
  await chamar(sessoes, 'POST', { acao: 'descartar' }, {});
  assert.equal(await dia(), 2);
  r = await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 0 });
  assert.equal(await dia(), 0);
});
