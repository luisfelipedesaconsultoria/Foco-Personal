// Testes dos programas de treino (atribuição, troca de dia, edição) e das cobranças por vínculo,
// com banco de mentira. Rodar: cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const pagamentos = require('../api/pagamentos');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `uid-${id}` });
const aluno = (id = 'a1', t = 't1') => ({ role: 'aluno', alunoId: id, treinadorId: t, uid: `uid-${id}` });

function preparar() {
  estado.banco = criarBanco({
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Ana' },
      { id: 'x1', treinador_id: 't2', nome: 'Outro' },
    ],
    exercicios: [{ id: 'e1', nome: 'Supino reto', video_url: 'https://www.youtube.com/watch?v=pCPyqW60Wuk', explicacao: 'Escápulas juntas.', compartilhado: true, treinador_id: null }],
    treinos_atribuidos: [],
    treino_registros: [],
    treino_sessoes: [],
    pagamentos: [],
    notificacoes: [],
  });
  return estado.banco.tabelas;
}

const programa = {
  alunoId: 'a1',
  blocoNome: 'ABC',
  semanasTotais: 8,
  descricao: 'Treine em dias alternados',
  dias: [
    { nome: 'A · Peito', exercicios: [{ nome: 'Supino reto', videoUrl: 'javascript:alert(1)', obs: 'Descer em 3s', descanso: 75, series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }, { nome: 'Flexão', series: [] }] },
    { nome: '', exercicios: [] },
    { nome: 'B · Costas', exercicios: [{ nome: 'Remada', series: [{ reps: 12, carga: null }] }] },
  ],
};

test('treinador atribui programa: dias limpos, vídeo perigoso descartado, dia 0 em andamento', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(atribuidos, 'POST', {}, programa);
  assert.equal(r.codigo, 200);
  const linha = t.treinos_atribuidos[0];
  assert.equal(linha.programa.dias.length, 2, 'dia vazio descartado');
  assert.deepEqual(linha.programa.dias.map((d) => d.id), ['d0', 'd1']);
  const supino = linha.programa.dias[0].exercicios[0];
  assert.equal(supino.videoUrl, undefined, 'javascript: não é aceito como vídeo');
  assert.equal(supino.descanso, 75);
  assert.equal(supino.obs, 'Descer em 3s');
  assert.equal(linha.treino_hoje.title, 'A · Peito');
  assert.equal(linha.treino_hoje.diaIndex, 0);
  assert.equal(linha.treino_hoje.exercicios[0].id, 'd0-0');
  assert.equal(linha.treino_hoje.exercicios[0].atual, true);
  assert.equal(linha.semanas_totais, 8);
});

test('treinador não atribui a aluno de outro treinador nem sem exercícios', async () => {
  const t = preparar();
  estado.usuario = treinador('t2');
  assert.equal((await chamar(atribuidos, 'POST', {}, programa)).codigo, 404);
  estado.usuario = treinador('t1');
  assert.equal((await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', dias: [{ nome: 'x', exercicios: [] }] })).codigo, 400);
  assert.equal(t.treinos_atribuidos.length, 0);
});

test('formato antigo (treinoHoje) vira programa de um dia', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', treinoHoje: { title: 'Treino único', exercicios: [{ nome: 'Agachamento', series: [{ reps: 10, carga: null }] }] } });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinos_atribuidos[0].programa.dias.length, 1);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.title, 'Treino único');
});

test('aluno vê o programa e o vídeo do banco é completado no nome do exercício', async () => {
  preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
  const r = await chamar(atribuidos, 'GET');
  assert.equal(r.codigo, 200);
  const ex = r.corpo.treino.treinoHoje.exercicios[0];
  assert.equal(ex.videoUrl, 'https://www.youtube.com/watch?v=pCPyqW60Wuk');
  assert.equal(ex.dica, 'Escápulas juntas.');
  assert.deepEqual(r.corpo.treino.programa.dias.map((d) => [d.nome, d.qtd]), [['A · Peito', 2], ['B · Costas', 1]]);
  assert.equal(r.corpo.treino.programa.diaAtual, 0);
  assert.equal(r.corpo.treino.semanaNumero, 1);
});

test('aluno troca de dia, avança (com volta ao início) e recusa dia inexistente', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();

  let r = await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 1 });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.title, 'B · Costas');
  assert.equal(t.treinos_atribuidos[0].treino_hoje.diaIndex, 1);

  r = await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 5 });
  assert.equal(r.codigo, 400);
  r = await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 'abc' });
  assert.equal(r.codigo, 400);

  r = await chamar(atribuidos, 'POST', { acao: 'proximo-dia' }, {});
  assert.equal(t.treinos_atribuidos[0].treino_hoje.title, 'A · Peito', 'volta ao primeiro depois do último');
});

test('série e exercício: marcar, registrar histórico, reiniciar mantém o dia', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
  await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 1 });

  let r = await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd1-0', serieIndex: 0, reps: 12, carga: 30 });
  assert.equal(r.codigo, 200);
  assert.equal(t.treino_registros.length, 1);
  assert.equal(t.treino_registros[0].carga, 30);
  r = await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: 'd1-0' });
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].concluido, true);
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'nao-existe', serieIndex: 0 })).codigo, 404);
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, { exercicioId: 'd1-0', serieIndex: 0, reps: 'abc' })).codigo, 400);

  await chamar(atribuidos, 'POST', { acao: 'reiniciar' }, {});
  assert.equal(t.treinos_atribuidos[0].treino_hoje.diaIndex, 1, 'continua no mesmo dia');
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].concluido, false);
});

test('treinador edita o programa já atribuído: mantém o dia atual e troca o conteúdo', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
  await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 1 });

  estado.usuario = treinador();
  const novo = { alunoId: 'a1', blocoNome: 'ABC v2', semanasTotais: 12, dias: [{ nome: 'A', exercicios: [{ nome: 'Agachamento', series: [{ reps: 8, carga: 80 }] }] }, { nome: 'B', exercicios: [{ nome: 'Terra', series: [{ reps: 5, carga: 100 }] }] }] };
  const r = await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, novo);
  assert.equal(r.codigo, 200);
  assert.equal(t.treinos_atribuidos[0].bloco_nome, 'ABC v2');
  assert.equal(t.treinos_atribuidos[0].treino_hoje.title, 'B');
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].nome, 'Terra');

  estado.usuario = treinador('t2');
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, novo)).codigo, 404, 'outro treinador');
});

test('aluno não atribui nem edita treino', async () => {
  preparar();
  estado.usuario = aluno();
  assert.equal((await chamar(atribuidos, 'POST', {}, programa)).codigo, 403);
  assert.equal((await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, programa)).codigo, 403);
});

test('cobranças: lista e baixa filtradas pelo vínculo com o treinador', async () => {
  const t = preparar();
  t.pagamentos.push(
    { id: 'p1', aluno_id: 'a1', referencia: 'Dez/2026', data: '2026-12-10', status: 'pendente', valor: 19900 },
    { id: 'p2', aluno_id: 'a1', referencia: 'Nov/2026', data: '2026-11-10', status: 'pago', valor: 19900 },
    { id: 'p3', aluno_id: 'x1', referencia: 'Dez/2026', data: '2026-12-10', status: 'pendente', valor: 5000 }
  );
  estado.usuario = treinador('t1');
  let r = await chamar(pagamentos, 'GET');
  assert.equal(r.codigo, 200);
  assert.deepEqual(r.corpo.pendencias.map((p) => [p.id, p.alunoNome]), [['p1', 'Ana']]);
  assert.deepEqual(r.corpo.pagos.map((p) => p.id), ['p2']);

  assert.equal((await chamar(pagamentos, 'POST', { acao: 'marcar' }, { id: 'p3', status: 'pago' })).codigo, 404, 'cobrança de aluno de outro treinador');
  assert.equal(t.pagamentos.find((p) => p.id === 'p3').status, 'pendente');
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'marcar' }, { id: 'p1', status: 'pago' })).codigo, 200);
  assert.equal(t.pagamentos.find((p) => p.id === 'p1').status, 'pago');
});

// ---------- fila do programa (o treino não depende do dia da semana) ----------

const horasAtras = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const sessaoFeita = (treinoId, diaIndex, h) => ({ id: 's' + Math.random(), aluno_id: 'a1', treino_id: treinoId, dia_index: diaIndex, iniciada_em: horasAtras(h + 1), encerrada_em: horasAtras(h), status: 'concluida' });

test('fila: sem histórico o sugerido é o dia atual e nada avança sozinho', async () => {
  preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  estado.usuario = aluno();
  const r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.sugerido, 0);
  assert.equal(r.corpo.treino.programa.avancarPara, null);
  assert.deepEqual(r.corpo.treino.programa.dias.map((d) => d.feitoEm), [null, null]);
});

test('fila: o sugerido é o próximo do último feito e cada dia mostra quando foi feito', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  const id = t.treinos_atribuidos[0].id;
  t.treino_sessoes.push(sessaoFeita(id, 0, 60), sessaoFeita(id, 1, 30));
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.sugerido, 0, 'depois do último dia, volta ao primeiro');
  assert.ok(r.corpo.treino.programa.dias[0].feitoEm && r.corpo.treino.programa.dias[1].feitoEm);
  // Sessões de um programa antigo não entram na fila.
  t.treino_sessoes.push(sessaoFeita('outro-programa', 0, 2));
  r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.sugerido, 0);
});

test('fila: treino de hoje já feito em outro dia manda avançar; feito hoje, não', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, programa);
  const linha = t.treinos_atribuidos[0];
  linha.treino_hoje.exercicios.forEach((e) => { e.concluido = true; });
  t.treino_sessoes.push(sessaoFeita(linha.id, 0, 48));
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.avancarPara, 1);
  assert.equal(r.corpo.treino.programa.sugerido, 1);

  // O aluno aceita: troca para o dia sugerido e passa a ter um treino novo, sem nada marcado.
  r = await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 1 });
  assert.equal(r.codigo, 200);
  r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.avancarPara, null);
  assert.equal(r.corpo.treino.programa.diaAtual, 1);

  // Feito hoje mesmo: fica na tela de parabéns, não avança sozinho.
  linha.treino_hoje = { ...linha.treino_hoje, diaIndex: 0, exercicios: linha.treino_hoje.exercicios.map((e) => ({ ...e, concluido: true })) };
  t.treino_sessoes.length = 0;
  // "Hoje" é o dia de Brasília: logo depois da meia-noite, meia hora atrás já é ontem, então a sessão fica mais perto de agora.
  const msDoDia = (Date.now() - 3 * 3600 * 1000) % (24 * 3600 * 1000);
  const atras = (ms) => new Date(Date.now() - Math.min(ms, msDoDia / 2)).toISOString();
  t.treino_sessoes.push({ ...sessaoFeita(linha.id, 0, 0.2), iniciada_em: atras(30 * 60 * 1000), encerrada_em: atras(12 * 60 * 1000) });
  r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.avancarPara, null);
});
