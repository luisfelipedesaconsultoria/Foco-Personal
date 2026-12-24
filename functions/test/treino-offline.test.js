// Treino sem sinal: a fila do que o aluno marcou e o servidor ainda não recebeu (lib/treinoOffline.js do front).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');

const carregar = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/treinoOffline.js')).href);

// Armazenamento falso, igual ao localStorage.
function armazem() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
const erro = (status) => Object.assign(new Error('x'), { status });
const serie = (ex, i, reps = 10, carga = 20) => ['serie', '/api/treinos-atribuidos?acao=marcar-serie', { exercicioId: ex, serieIndex: i, reps, carga }];

test('falha de rede: só o que vale tentar de novo (sem resposta, servidor acordando, limite)', async () => {
  const { ehFalhaDeRede } = await carregar();
  for (const s of [0, 429, 502, 503, 504]) assert.equal(ehFalhaDeRede(erro(s)), true, String(s));
  for (const s of [400, 401, 403, 404, 409, 500]) assert.equal(ehFalhaDeRede(erro(s)), false, String(s));
  assert.equal(ehFalhaDeRede(null), false);
});

test('fila: guarda no aparelho, mantém a ordem e a marcação repetida substitui a anterior', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  f.adicionar('a1', ...serie('e1', 0));
  f.adicionar('a1', ...serie('e1', 1));
  f.adicionar('a1', ...serie('e1', 0, 12, 25)); // marcou de novo: vale a última, vai para o fim
  assert.equal(f.quantos('a1'), 2);
  assert.deepEqual(f.itens('a1').map((i) => [i.corpo.serieIndex, i.corpo.reps]), [[1, 10], [0, 12]]);
  assert.equal(f.quantos('a2'), 0, 'cada aluno tem a sua fila');
  assert.equal(f.quantos(null), 0);
});

test('envio: manda na ordem e esvazia a fila', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  f.adicionar('a1', ...serie('e1', 0));
  f.adicionar('a1', ...serie('e1', 1));
  f.adicionar('a1', 'concluir', '/api/treinos-atribuidos?acao=concluir-exercicio', { exercicioId: 'e1', parcial: false });
  const mandados = [];
  const r = await f.enviar('a1', async (i) => mandados.push(i.tipo + ':' + (i.corpo.serieIndex ?? '-')));
  assert.deepEqual(mandados, ['serie:0', 'serie:1', 'concluir:-']);
  assert.deepEqual(r, { enviados: 3, descartados: 0, restantes: 0 });
  assert.equal(f.quantos('a1'), 0);
});

test('envio: a rede caiu de novo, para no item que falhou e guarda ele e os seguintes', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  for (let i = 0; i < 4; i += 1) f.adicionar('a1', ...serie('e1', i));
  let n = 0;
  const r = await f.enviar('a1', async () => {
    n += 1;
    if (n === 3) throw erro(0);
  });
  assert.deepEqual(r, { enviados: 2, descartados: 0, restantes: 2 });
  assert.deepEqual(f.itens('a1').map((i) => i.corpo.serieIndex), [2, 3], 'o que falhou e o que veio depois continuam na fila');
  const r2 = await f.enviar('a1', async () => {});
  assert.equal(r2.restantes, 0);
});

test('envio: o servidor recusou o pedido (erro 4xx), o item sai da fila e o resto segue', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  for (let i = 0; i < 3; i += 1) f.adicionar('a1', ...serie('e1', i));
  const r = await f.enviar('a1', async (item) => {
    if (item.corpo.serieIndex === 1) throw erro(404);
  });
  assert.deepEqual(r, { enviados: 2, descartados: 1, restantes: 0 });
});

test('envio: dois disparos ao mesmo tempo (sinal voltou + relógio) mandam cada item uma vez só', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  for (let i = 0; i < 3; i += 1) f.adicionar('a1', ...serie('e1', i));
  let chamadas = 0;
  const um = async () => {
    chamadas += 1;
    await new Promise((r) => setTimeout(r, 5));
  };
  await Promise.all([f.enviar('a1', um), f.enviar('a1', um)]);
  assert.equal(chamadas, 3);
});

test('envio: o que entra na fila durante o envio não se perde', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  f.adicionar('a1', ...serie('e1', 0));
  let marcou = false;
  const r = await f.enviar('a1', async () => {
    if (marcou) return;
    marcou = true;
    f.adicionar('a1', ...serie('e1', 1)); // o aluno marcou outra série enquanto a primeira ia (uma vez só)
  });
  assert.equal(r.enviados, 2, 'a série que chegou no meio do envio também foi enviada');
  assert.equal(f.quantos('a1'), 0);
});

test('validade: marcação de mais de 12 h não vai para o servidor (poderia cair em outro treino)', async () => {
  const { criarTreinoOffline, VALIDADE_MS } = await carregar();
  let agora = 1_000_000;
  const st = armazem();
  const f = criarTreinoOffline({ storage: st, agora: () => agora });
  f.adicionar('a1', ...serie('e1', 0));
  agora += VALIDADE_MS - 1;
  assert.equal(f.quantos('a1'), 1);
  agora += 2;
  assert.equal(f.quantos('a1'), 0);
  let chamou = false;
  await f.enviar('a1', async () => { chamou = true; });
  assert.equal(chamou, false);
});

test('reabrir o app: as séries e os exercícios que só estão na fila voltam marcados na tela', async () => {
  const { criarTreinoOffline } = await carregar();
  const st = armazem();
  criarTreinoOffline({ storage: st }).adicionar('a1', 'serie', '/x', { exercicioId: 'e1', serieIndex: 1, reps: 8, carga: 30, extras: { drop: 1 } });
  const f = criarTreinoOffline({ storage: st }); // outra instância = app reaberto
  f.adicionar('a1', 'concluir', '/y', { exercicioId: 'e2', parcial: true });
  const m = f.marcado('a1');
  assert.deepEqual(m.locais['e1:1'], { reps: 8, carga: 30, extras: { drop: 1 } });
  assert.deepEqual(m.fechados.e2, { parcial: true });
});

test('foto do treino: guarda para reabrir sem rede e expira em 12 h', async () => {
  const { criarTreinoOffline, VALIDADE_MS } = await carregar();
  let agora = 5_000;
  const f = criarTreinoOffline({ storage: armazem(), agora: () => agora });
  assert.equal(f.lerTreino('a1'), null);
  f.guardarTreino('a1', { treinoHoje: { exercicios: [{ id: 'e1' }] } });
  assert.equal(f.lerTreino('a1').treinoHoje.exercicios[0].id, 'e1');
  assert.equal(f.lerTreino('a2'), null, 'foto de um aluno não aparece para outro');
  f.guardarTreino('a1', null);
  assert.ok(f.lerTreino('a1'), 'treino vazio não apaga a foto boa');
  agora += VALIDADE_MS + 1;
  assert.equal(f.lerTreino('a1'), null);
  f.guardarTreino('a1', { x: 1 });
  assert.deepEqual(f.lerTreino('a1'), { x: 1 }, 'sem dia informado, vale só a validade');
  f.esquecerTreino('a1');
  assert.equal(f.lerTreino('a1'), null);
});

test('foto do treino: a de ontem não vale como o treino de hoje', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  f.guardarTreino('a1', { treinoHoje: { title: 'A' } }, '2026-12-18');
  assert.equal(f.lerTreino('a1', '2026-12-18').treinoHoje.title, 'A');
  assert.equal(f.lerTreino('a1', '2026-12-19'), null, 'virou o dia: sem rede, o app mostra o aviso de conexão em vez do treino velho');
});

test('sem armazenamento (modo privado/cheio): nada quebra, só não guarda', async () => {
  const { criarTreinoOffline } = await carregar();
  const quebrado = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('cheio'); }, removeItem() { throw new Error('x'); } };
  const f = criarTreinoOffline({ storage: quebrado });
  f.adicionar('a1', ...serie('e1', 0));
  assert.equal(f.quantos('a1'), 0);
  f.guardarTreino('a1', { a: 1 });
  assert.equal(f.lerTreino('a1'), null);
  assert.deepEqual(await f.enviar('a1', async () => {}), { enviados: 0, descartados: 0, restantes: 0 });
});

test('observar: quem acompanha a fila é avisado a cada mudança (o aviso "Sem sinal" some sozinho)', async () => {
  const { criarTreinoOffline } = await carregar();
  const f = criarTreinoOffline({ storage: armazem() });
  let avisos = 0;
  const parar = f.observar(() => { avisos += 1; });
  f.adicionar('a1', ...serie('e1', 0));
  await f.enviar('a1', async () => {});
  assert.ok(avisos >= 2);
  const antes = avisos;
  parar();
  f.adicionar('a1', ...serie('e1', 1));
  assert.equal(avisos, antes);
});

// O servidor tem de aguentar a repetição: a mesma marcação enviada duas vezes (resposta perdida, fila reenviou) não duplica nada.
test('servidor: repetir marcar-serie e concluir-exercicio não duplica histórico nem feedback', async () => {
  estado.banco = criarBanco({
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana' }],
    exercicios: [],
    treinos_atribuidos: [],
    treino_registros: [],
    treino_sessoes: [],
    treino_feedbacks: [],
    notificacoes: [],
  });
  const t = estado.banco.tabelas;
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'uid-t1' };
  await chamar(atribuidos, 'POST', {}, { alunoId: 'a1', blocoNome: 'A', semanasTotais: 4, dias: [{ nome: 'A', exercicios: [{ nome: 'Supino reto', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }] }] });
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' };

  const corpo = { exercicioId: 'd0-0', serieIndex: 0, reps: 12, carga: 30 };
  for (let k = 0; k < 3; k += 1) assert.equal((await chamar(atribuidos, 'POST', { acao: 'marcar-serie' }, corpo)).codigo, 200);
  assert.equal(t.treino_registros.length, 1, 'a mesma série repetida não vira três registros no histórico');

  for (let k = 0; k < 3; k += 1) assert.equal((await chamar(atribuidos, 'POST', { acao: 'concluir-exercicio' }, { exercicioId: 'd0-0', parcial: true, feedback: { dificuldade: 'ok' } })).codigo, 200);
  assert.equal(t.treino_feedbacks.length, 1, 'repetir o encerramento atualiza o feedback, não cria outro');
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].series[0].feita, true);
});
