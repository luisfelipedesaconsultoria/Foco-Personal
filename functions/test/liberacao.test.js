// Liberação das semanas (musculação e corrida): quem abre a próxima semana (sistema, personal ou travas).
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/periodizacao');
const L = require('../lib/liberacao');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');

const DIA = 24 * 3600 * 1000;
const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'uid-t1' });
const aluno = () => ({ role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' });
const iso = (ms) => new Date(ms).toISOString();
const INICIO = Date.UTC(2026, 0, 5);

// Duas sessões por semana, nos dias 0 e 2 de cada uma das `semanas` semanas: o aluno cumpre tudo.
const cumpriu = (semanas, extra = {}) => {
  const s = [];
  for (let w = 0; w < semanas; w += 1) for (const d of [0, 2]) s.push({ iniciada_em: iso(INICIO + (w * 7 + d) * DIA + 10 * 3600 * 1000), ...extra });
  return s;
};
const agora = (semana) => INICIO + (semana * 7 + 5) * DIA;
const base = (extra = {}) => ({ inicio: iso(INICIO), sessoesPorSemana: 2, semanas: P.gerarSemanas('volume_progressivo', 8), ...extra });
const tipos = (per) => per.semanas.map((s) => s.tipo);

test('lerLiberacao: só aceita modo conhecido e semanas válidas; sem corpo mantém o que havia', () => {
  assert.deepEqual(L.lerLiberacao({ modo: 'personal', liberadas: [3, '2', 2, 99, 1, 'x'] }), { modo: 'personal', liberadas: [2, 3] });
  assert.deepEqual(L.lerLiberacao({ modo: 'qualquer' }, { modo: 'travas', liberadas: [4] }), { modo: 'travas', liberadas: [4] });
  assert.equal(L.lerLiberacao(undefined, null), null);
  assert.equal(L.semanaLiberavel(2, 8), true);
  assert.equal(L.semanaLiberavel(1, 8), false);
  assert.equal(L.semanaLiberavel(9, 8), false);
});

test('modo "sistema" (ou sem liberação): a semana avança como sempre', () => {
  const sem = P.calcularSemana(base(), cumpriu(4), { agora: agora(4) });
  const sis = P.calcularSemana(base({ liberacao: { modo: 'sistema', liberadas: [] } }), cumpriu(4), { agora: agora(4) });
  assert.ok(sem.indice >= 3);
  assert.equal(sis.indice, sem.indice);
  assert.equal(sis.aguardando, false);
});

test('modo "personal": cumprir a semana não basta; abre quando o personal libera', () => {
  const natural = P.calcularSemana(base(), cumpriu(3), { agora: agora(3) }).indice;
  assert.ok(natural >= 2);
  const per = base({ liberacao: { modo: 'personal', liberadas: [] } });
  let e = P.calcularSemana(per, cumpriu(3), { agora: agora(3) });
  assert.equal(e.indice, 0);
  assert.equal(e.aguardando, true);
  assert.equal(e.motivoAguardo, 'personal');
  assert.equal(e.proximaSemana, 2);
  per.liberacao.liberadas = [2];
  e = P.calcularSemana(per, cumpriu(3), { agora: agora(3) });
  assert.equal(e.indice, 1);
  assert.equal(e.proximaSemana, 3);
  per.liberacao.liberadas = Array.from({ length: natural + 1 }, (_, k) => k + 2);
  e = P.calcularSemana(per, cumpriu(3), { agora: agora(3) });
  assert.equal(e.indice, natural, 'liberar adiante não passa do que o aluno já cumpriu');
  assert.equal(e.aguardando, false);
});

test('modo "personal": o ciclo não termina enquanto a última semana não for liberada', () => {
  const per = base({ liberacao: { modo: 'personal', liberadas: [] } });
  assert.equal(P.calcularSemana(per, cumpriu(8), { agora: agora(8) }).fim, false);
  per.liberacao.liberadas = [2, 3, 4, 5, 6, 7, 8];
  const e = P.calcularSemana(per, cumpriu(8), { agora: agora(8) });
  assert.equal(e.aguardando, false);
  assert.equal(e.fim, true);
});

test('modo "travas": semana de pico ou de prova espera o OK; as outras avançam sozinhas', () => {
  const per = base({ liberacao: { modo: 'travas', liberadas: [] } });
  const t = tipos(per);
  const i = t.findIndex((x, k) => k > 0 && x === 'pico' && t[k - 1] !== 'pico');
  if (i < 0) {
    // Este modelo não tem semana de pico: as travas nunca seguram por fase.
    assert.equal(P.calcularSemana(per, cumpriu(5), { agora: agora(5) }).aguardando, false);
    return;
  }
  const natural = P.calcularSemana(base(), cumpriu(i + 1), { agora: agora(i + 1) }).indice;
  const e = P.calcularSemana(per, cumpriu(i + 1), { agora: agora(i + 1) });
  assert.ok(natural >= i);
  assert.equal(e.indice, i - 1);
  assert.equal(e.aguardando, true);
  assert.equal(e.motivoAguardo, 'pico');
  per.liberacao.liberadas = [i + 1];
  assert.equal(P.calcularSemana(per, cumpriu(i + 1), { agora: agora(i + 1) }).aguardando, false);
});

test('modo "travas": dor no último treino, ou dois treinos muito pesados, seguram a semana', () => {
  const per = base({ liberacao: { modo: 'travas', liberadas: [] } });
  const feitas = cumpriu(3);
  const comDor = feitas.map((s, k) => (k === feitas.length - 1 ? { ...s, dor: true } : s));
  const semUltima = P.calcularSemana(base(), feitas.slice(0, -1), { agora: Date.parse(feitas[feitas.length - 1].iniciada_em) }).indice;
  let e = P.calcularSemana(per, comDor, { agora: agora(3) });
  assert.equal(e.aguardando, true);
  assert.equal(e.motivoAguardo, 'dor');
  assert.equal(e.indice, semUltima, 'fica na semana do treino com dor');
  const pesados = feitas.map((s, k) => (k >= feitas.length - 2 ? { ...s, pesado: true } : s));
  e = P.calcularSemana(per, pesados, { agora: agora(3) });
  assert.equal(e.motivoAguardo, 'pesado');
  const umPesado = feitas.map((s, k) => (k === feitas.length - 1 ? { ...s, pesado: true } : s));
  assert.equal(P.calcularSemana(per, umPesado, { agora: agora(3) }).aguardando, false, 'um treino pesado só não segura');
  per.liberacao.liberadas = [semUltima + 2];
  assert.equal(P.calcularSemana(per, comDor, { agora: agora(3) }).aguardando, false, 'o OK do personal vale mais que a trava');
});

test('modo "sistema" ignora dor e esforço (o aviso existe, a trava não)', () => {
  const per = base({ liberacao: { modo: 'sistema', liberadas: [] } });
  const comDor = cumpriu(3).map((s) => ({ ...s, dor: true }));
  assert.equal(P.calcularSemana(per, comDor, { agora: agora(3) }).aguardando, false);
});

test('aplicarLiberacao em plano calendário (corrida): o teto é a semana liberada', () => {
  const t = ['progressao', 'progressao', 'pico', 'pico', 'polimento', 'prova'];
  assert.deepEqual(L.aplicarLiberacao({ modo: 'sistema', natural: 5, tipos: t }), { indice: 5, aguardando: false, motivo: null, proxima: null });
  const r = L.aplicarLiberacao({ modo: 'personal', natural: 4, tipos: t, liberadas: [2] });
  assert.equal(r.indice, 1);
  assert.equal(r.proxima, 3);
  assert.equal(L.aplicarLiberacao({ modo: 'travas', natural: 5, tipos: t, liberadas: [3, 4, 5] }).motivo, 'prova');
});

// ---------- API ----------

function preparar(regrasT) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', regras: regrasT || {} }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', nivel: 'intermediario', idade: 30, regras: {} }],
    exercicios: [{ id: 'e1', nome: 'Supino reto com barra', grupo_muscular: 'Peito', categoria: 'composto', equipamento: 'barra', video_url: null, explicacao: null, compartilhado: true, treinador_id: null }],
    treinos_atribuidos: [], treino_registros: [], treino_sessoes: [], treino_feedbacks: [], notificacoes: [], pagamentos: [],
  });
  return estado.banco.tabelas;
}
const corpo = (extra = {}) => ({
  alunoId: 'a1',
  blocoNome: 'Hipertrofia',
  dias: [{ nome: 'A', exercicios: [{ nome: 'Supino reto com barra', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }] }],
  periodizacao: { modelo: 'volume_progressivo', sessoesPorSemana: 2, semanas: P.gerarSemanas('volume_progressivo', 6) },
  ...extra,
});

test('atribuir: o modo de liberação vem da regra do personal e o corpo pode trocar', async () => {
  let t = preparar({ liberacao: { musculacao: 'travas' } });
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  assert.equal(t.treinos_atribuidos[0].programa.periodizacao.liberacao.modo, 'travas');
  t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  assert.equal(t.treinos_atribuidos[0].programa.periodizacao.liberacao.modo, 'sistema', 'padrão: o sistema libera');
  t = preparar();
  estado.usuario = treinador();
  const pedido = corpo();
  pedido.periodizacao.liberacao = { modo: 'personal' };
  await chamar(atribuidos, 'POST', {}, pedido);
  assert.equal(t.treinos_atribuidos[0].programa.periodizacao.liberacao.modo, 'personal');
});

test('API: o personal troca o modo e libera semanas; o aluno não pode', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  let r = await chamar(atribuidos, 'POST', { acao: 'modo-liberacao' }, { alunoId: 'a1', modo: 'personal' });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(t.treinos_atribuidos[0].programa.periodizacao.liberacao.modo, 'personal');
  r = await chamar(atribuidos, 'POST', { acao: 'liberar-semana' }, { alunoId: 'a1', semana: 2 });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.deepEqual(t.treinos_atribuidos[0].programa.periodizacao.liberacao.liberadas, [2]);
  assert.ok(t.notificacoes.some((n) => /liberada/i.test(n.titulo)), 'o aluno foi avisado');
  r = await chamar(atribuidos, 'POST', { acao: 'liberar-semana' }, { alunoId: 'a1', semana: 1 });
  assert.equal(r.codigo, 400);
  r = await chamar(atribuidos, 'POST', { acao: 'modo-liberacao' }, { alunoId: 'a1', modo: 'xis' });
  assert.equal(r.codigo, 400);
  estado.usuario = aluno();
  r = await chamar(atribuidos, 'POST', { acao: 'liberar-semana' }, { alunoId: 'a1', semana: 3 });
  assert.notEqual(r.codigo, 200);
  assert.deepEqual(t.treinos_atribuidos[0].programa.periodizacao.liberacao.liberadas, [2]);
});

test('API: o aluno vê que a semana espera o personal (e o personal vê o modo e as semanas abertas)', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const pedido = corpo();
  pedido.periodizacao.liberacao = { modo: 'personal' };
  await chamar(atribuidos, 'POST', {}, pedido);
  const idTreino = t.treinos_atribuidos[0].id;
  // Cumpre as duas sessões da primeira semana: o ciclo deveria avançar, mas o personal não liberou.
  const agora0 = Date.now();
  for (let i = 0; i < 2; i += 1) t.treino_sessoes.push({ id: `s${i}`, aluno_id: 'a1', treino_id: idTreino, dia_index: 0, iniciada_em: iso(agora0 - 60000 * (i + 2)), encerrada_em: iso(agora0 - 60000 * (i + 1)), status: 'concluida', esforco: 5 });
  t.treinos_atribuidos[0].programa.periodizacao.inicio = iso(agora0 - 8 * DIA);
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'GET');
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.treino.programa.periodizacao.resumo.semana, 1);
  assert.equal(r.corpo.treino.programa.periodizacao.resumo.aguardando, true);
  assert.match(r.corpo.treino.programa.periodizacao.resumo.aguardandoTexto, /personal/);
  estado.usuario = treinador();
  r = await chamar(atribuidos, 'GET', { alunoId: 'a1' });
  assert.equal(r.corpo.treino.programa.periodizacao.liberacao.modo, 'personal');
  await chamar(atribuidos, 'POST', { acao: 'liberar-semana' }, { alunoId: 'a1', semana: 2 });
  estado.usuario = aluno();
  r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.periodizacao.resumo.semana, 2);
  assert.equal(r.corpo.treino.programa.periodizacao.resumo.aguardando, false);
});

test('API (travas): dor relatada no último treino segura a semana do aluno', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const pedido = corpo();
  pedido.periodizacao.liberacao = { modo: 'travas' };
  await chamar(atribuidos, 'POST', {}, pedido);
  const idTreino = t.treinos_atribuidos[0].id;
  const agora0 = Date.now();
  t.treinos_atribuidos[0].programa.periodizacao.inicio = iso(agora0 - 8 * DIA);
  for (let i = 0; i < 2; i += 1) t.treino_sessoes.push({ id: `s${i}`, aluno_id: 'a1', treino_id: idTreino, dia_index: 0, iniciada_em: iso(agora0 - 60000 * (i + 2)), encerrada_em: iso(agora0 - 60000 * (i + 1)), status: 'concluida', esforco: 5 });
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.periodizacao.resumo.aguardando, false, 'sem dor, a semana avança');
  t.treino_feedbacks.push({ id: 'f1', sessao_id: 's0', aluno_id: 'a1', exercicio_nome: 'Supino reto com barra', dor: true, dor_local: 'ombro' });
  r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.periodizacao.resumo.aguardando, true);
  assert.match(r.corpo.treino.programa.periodizacao.resumo.aguardandoTexto, /dor/);
});

test('API: o personal é avisado uma vez quando a semana do aluno fica esperando a liberação', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const pedido = corpo();
  pedido.periodizacao.liberacao = { modo: 'personal' };
  await chamar(atribuidos, 'POST', {}, pedido);
  const idTreino = t.treinos_atribuidos[0].id;
  const agora0 = Date.now();
  t.treinos_atribuidos[0].programa.periodizacao.inicio = iso(agora0 - 8 * DIA);
  for (let i = 0; i < 2; i += 1) t.treino_sessoes.push({ id: `s${i}`, aluno_id: 'a1', treino_id: idTreino, dia_index: 0, iniciada_em: iso(agora0 - 60000 * (i + 2)), encerrada_em: iso(agora0 - 60000 * (i + 1)), status: 'concluida', esforco: 5 });
  estado.usuario = aluno();
  await chamar(atribuidos, 'GET');
  await chamar(atribuidos, 'GET');
  const avisos = t.notificacoes.filter((n) => n.tipo === 'semana_aguardando');
  assert.equal(avisos.length, 1, 'avisa uma vez só');
  assert.match(avisos[0].titulo, /Liberar a semana 2/);
});
