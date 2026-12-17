// Periodização: modelos, semana do ciclo, prescrição, cargas pelo feedback, recomendação e as telas do treinador.
// Rodar: cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/periodizacao');
const { criarBanco, estado, chamar } = require('./_ambiente');
const atribuidos = require('../api/treinos-atribuidos');
const periodizacoes = require('../api/periodizacoes');
const ajustes = require('../api/ajustes');

const DIA = 24 * 3600 * 1000;
const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `uid-${id}` });
const aluno = (id = 'a1', t = 't1') => ({ role: 'aluno', alunoId: id, treinadorId: t, uid: `uid-${id}` });
const iso = (ms) => new Date(ms).toISOString();

// ---------- biblioteca de modelos ----------

test('todo modelo gera semanas válidas e editáveis, com explicação e evidência', () => {
  for (const m of P.lista()) {
    assert.ok(m.nome && m.resumo && m.paraQuem && m.evitar && m.evidencia && m.evidencia.texto, `${m.chave} sem explicação`);
    assert.ok(['forte', 'moderada', 'limitada'].includes(m.evidencia.nivel), `${m.chave} evidência`);
    for (const n of m.semanasOpcoes) {
      const semanas = P.gerarSemanas(m.chave, n);
      assert.equal(semanas.length, n, `${m.chave} ${n} semanas`);
      semanas.forEach((s, i) => {
        assert.equal(s.n, i + 1);
        assert.ok(P.ROTULO_TIPO[s.tipo], `${m.chave} tipo`);
        assert.ok(s.reps && s.reps[0] <= s.reps[1], `${m.chave} semana ${i + 1} reps`);
        assert.ok(s.rir >= 0 && s.rir <= 5, `${m.chave} semana ${i + 1} rir`);
      });
      // O que o gerador devolve passa na validação do servidor sem perder nada.
      const limpo = P.sanitizarPeriodizacao({ modelo: m.chave, semanas });
      assert.equal(limpo.semanas.length, n);
      assert.deepEqual(limpo.semanas.map((s) => s.reps), semanas.map((s) => s.reps));
    }
  }
  assert.deepEqual(P.gerarSemanas('nao-existe', 8), []);
});

test('o ciclo termina em semana leve e a ondulatória varia por treino', () => {
  const v = P.gerarSemanas('volume_progressivo', 6);
  assert.equal(v[v.length - 1].tipo, 'leve');
  assert.ok(v[v.length - 1].series < 0);
  assert.ok(v.slice(0, -1).every((s, i, a) => i === 0 || s.series >= a[i - 1].series), 'o volume só sobe até a semana leve');
  const o = P.gerarSemanas('ondulatoria_diaria', 8);
  assert.equal(o[0].dias.length, 3);
  assert.ok(o[0].dias[0].reps[1] < o[0].dias[2].reps[0], 'pesado tem menos repetições que leve');
});

test('validação: aceita só o que é seguro e preserva o que é do servidor', () => {
  const antes = { inicio: '2026-01-01T00:00:00.000Z', aprovados: { Supino: { carga: 50 } }, dispensados: { x: 'y' } };
  const p = P.sanitizarPeriodizacao(
    { modelo: 'inventado', ajuste: 'qualquer', sessoesPorSemana: 99, aprovados: { Hack: { carga: 999 } }, semanas: [{ nome: 'x'.repeat(80), tipo: 'xx', reps: [20, 5], rir: 9, series: 50, dias: [{ reps: [1, 100], rir: 2 }] }] },
    antes
  );
  assert.equal(p.modelo, 'personalizada');
  assert.equal(p.ajuste, 'automatico');
  assert.equal(p.sessoesPorSemana, null);
  assert.equal(p.semanas[0].nome.length, 40);
  assert.equal(p.semanas[0].tipo, 'progressao');
  assert.deepEqual(p.semanas[0].reps, [5, 20], 'faixa invertida é corrigida');
  assert.equal(p.semanas[0].rir, null, 'RIR fora de 0 a 5 é descartado');
  assert.equal(p.semanas[0].series, 4, 'diferença de séries limitada');
  assert.equal(p.semanas[0].dias[0].reps, null, 'faixa fora do limite é descartada, o resto do dia fica');
  assert.equal(p.semanas[0].dias[0].rir, 2);
  assert.deepEqual(p.aprovados, antes.aprovados, 'aprovações vêm do servidor, não do corpo');
  assert.equal(p.inicio, antes.inicio);
  assert.equal(P.sanitizarPeriodizacao({ semanas: [] }), null);
  assert.equal(P.sanitizarPeriodizacao(null), null);
});

// ---------- em que semana o aluno está ----------

const perTeste = (extra = {}) => ({ inicio: iso(Date.UTC(2026, 0, 5)), sessoesPorSemana: 3, semanas: P.gerarSemanas('progressao_simples', 8), ...extra });
const sessoesEm = (...dias) => dias.map((d) => ({ iniciada_em: iso(Date.UTC(2026, 0, 5) + d * DIA + 10 * 3600 * 1000) }));

test('semana: avança por sessões feitas, não pelo calendário', () => {
  const per = perTeste();
  const agora = (d) => Date.UTC(2026, 0, 5) + d * DIA + 20 * 3600 * 1000;
  assert.equal(P.calcularSemana(per, [], { agora: agora(1) }).indice, 0);
  // Meta com 3 treinos por semana = 2 sessões: cumprir adianta a semana.
  assert.equal(P.calcularSemana(per, sessoesEm(0, 2), { agora: agora(3) }).indice, 1);
  // Uma sessão só: a semana fecha depois de 7 dias com atividade.
  assert.equal(P.calcularSemana(per, sessoesEm(0), { agora: agora(3) }).indice, 0);
  assert.equal(P.calcularSemana(per, sessoesEm(0), { agora: agora(8) }).indice, 1);
});

test('semana: quem falta fica onde está; pausa longa ativa o retorno', () => {
  const per = perTeste();
  const agora = (d) => Date.UTC(2026, 0, 5) + d * DIA + 20 * 3600 * 1000;
  // Treinou na primeira semana e sumiu: três semanas depois ainda está na semana 2, não na 4.
  const sumiu = P.calcularSemana(per, sessoesEm(0, 1), { agora: agora(25) });
  assert.equal(sumiu.indice, 1);
  assert.equal(sumiu.retorno, true);
  assert.ok(sumiu.diasParado >= 14);
  // Volta e faz sessões: sai do retorno depois de três treinos.
  const voltou1 = P.calcularSemana(per, sessoesEm(0, 1, 26), { agora: agora(26) });
  assert.equal(voltou1.retorno, true);
  const voltou3 = P.calcularSemana(per, sessoesEm(0, 1, 26, 28, 30), { agora: agora(31) });
  assert.equal(voltou3.retorno, false);
  // Atrasado: mais de uma semana sem treinar, sem chegar ao retorno.
  assert.equal(P.calcularSemana(per, sessoesEm(0, 1), { agora: agora(10) }).atrasado, true);
});

test('semana: fim do ciclo é avisado e o índice fica na última semana', () => {
  const per = perTeste({ semanas: P.gerarSemanas('retorno', 4) });
  const sessoes = sessoesEm(0, 1, 7, 8, 14, 15, 21, 22);
  const e = P.calcularSemana(per, sessoes, { agora: Date.UTC(2026, 0, 5) + 23 * DIA });
  assert.equal(e.fim, true);
  assert.equal(e.indice, 3);
});

// ---------- prescrição ----------

const treinoBase = () => ({
  title: 'A',
  diaIndex: 0,
  exercicios: [
    { id: 'd0-0', nome: 'Supino reto com barra', series: [{ reps: 10, carga: 60, feita: false }, { reps: 10, carga: 60, feita: false }, { reps: 10, carga: 60, feita: false }] },
    { id: 'd0-1', nome: 'Remada curvada com barra', series: [{ reps: 10, carga: 50, feita: false }, { reps: 10, carga: 50, feita: false }, { reps: 10, carga: 50, feita: false }] },
    { id: 'd0-2', nome: 'Rosca martelo', series: [{ reps: 10, carga: 14, feita: false }, { reps: 10, carga: 14, feita: false }] },
    { id: 'd0-3', nome: 'Esteira: caminhada rápida (minutos)', series: [{ reps: 20, carga: null, feita: false }] },
  ],
});

test('prescrição: séries, faixa e esforço da semana; tempo e cardio ficam como estão', () => {
  const per = { semanas: P.gerarSemanas('volume_progressivo', 6) };
  const semana3 = per.semanas[2]; // +1 série
  const t = P.aplicarPrescricao(treinoBase(), per, { indice: 2, retorno: false, total: 6 }, 0);
  assert.equal(t.exercicios[0].series.length, 3 + semana3.series);
  assert.deepEqual(t.exercicios[0].faixa, semana3.reps);
  assert.deepEqual(t.exercicios[2].faixa, semana3.repsAcc, 'acessório usa a faixa dos acessórios');
  assert.equal(t.exercicios[0].series[0].reps, semana3.reps[0]);
  assert.equal(t.exercicios[0].series[0].carga, 60, 'a carga do programa é mantida');
  assert.equal(t.exercicios[0].rir, semana3.rir);
  assert.equal(t.exercicios[3].series.length, 1, 'cardio em minutos não muda');
  assert.equal(t.exercicios[3].faixa, undefined);
  assert.equal(t.semanaPeriodizacao, 3);
  assert.equal(t.exercicios[0].series.every((s) => s.feita === false), true);
});

test('prescrição: semana leve tira série; ondulatória muda por treino; retorno suaviza tudo', () => {
  const v = { semanas: P.gerarSemanas('volume_progressivo', 6) };
  const leve = P.aplicarPrescricao(treinoBase(), v, { indice: 5, retorno: false, total: 6 }, 0);
  assert.equal(leve.exercicios[0].series.length, 2);
  const o = { semanas: P.gerarSemanas('ondulatoria_diaria', 8) };
  const pesado = P.aplicarPrescricao(treinoBase(), o, { indice: 0, retorno: false, total: 8 }, 0);
  const levedia = P.aplicarPrescricao(treinoBase(), o, { indice: 0, retorno: false, total: 8 }, 2);
  assert.ok(pesado.exercicios[0].faixa[1] < levedia.exercicios[0].faixa[0], 'treino 1 pesado, treino 3 leve');
  const retorno = P.aplicarPrescricao(treinoBase(), { semanas: P.gerarSemanas('forca_ondas', 8) }, { indice: 2, retorno: true, total: 8 }, 0);
  assert.ok(retorno.exercicios[0].faixa[0] >= 10, 'no retorno, repetições mais altas');
  assert.ok(retorno.exercicios[0].rir >= 4, 'e longe da falha');
  assert.equal(retorno.exercicios[0].series.length, 2, 'e uma série a menos');
  assert.equal(retorno.retornoPeriodizacao, true);
});

// ---------- cargas pelo feedback ----------

const ex = (extra = {}) => ({ nome: 'Supino reto com barra', faixa: [8, 12], series: [{ reps: 8 }, { reps: 8 }, { reps: 8 }], ...extra });
const feita = (reps, carga = 60) => ({ quando: '2026-02-01T10:00:00Z', series: [{ serie: 0, reps, carga }, { serie: 1, reps, carga }, { serie: 2, reps, carga }], melhor: { carga } });
const sug = (ultimas, feedbacks, extra = {}) => P.sugerirCargas({ exercicios: [ex(extra.ex)], ultimas: { 'Supino reto com barra': ultimas }, feedbacks: feedbacks ? { 'Supino reto com barra': feedbacks } : {}, leve: extra.leve })['Supino reto com barra'];

test('cargas: sobe só quando todas as séries chegam ao topo da faixa e não foi pesado', () => {
  assert.equal(sug(feita(8), []), undefined, 'ainda não chegou ao topo: nada a sugerir');
  const sobe = sug(feita(12), [{ dificuldade: 3, sessao_id: 's1' }]);
  assert.equal(sobe.acao, 'subir');
  assert.equal(sobe.cargaSugerida, 63);
  assert.equal(sug(feita(12), [{ dificuldade: 1 }]).cargaSugerida, 64.5, 'achou fácil: sobe um pouco mais');
  assert.equal(sug(feita(12), [{ dificuldade: 4 }]), undefined, 'pesado: não sobe');
  assert.equal(sug(feita(12), [{ dificuldade: 3 }], { leve: true }).acao, 'manter', 'semana leve não sobe carga');
});

test('cargas: no limite, parou antes ou dor seguram, reduzem ou pedem troca', () => {
  assert.equal(sug(feita(12), [{ dificuldade: 5 }]).acao, 'manter');
  const duas = sug(feita(10), [{ dificuldade: 5 }, { dificuldade: 4 }]);
  assert.equal(duas.acao, 'reduzir');
  assert.ok(duas.cargaSugerida < 60);
  assert.equal(sug(feita(10), [{ parcial: true }]).acao, 'manter');
  assert.equal(sug(feita(10), [{ parcial: true }, { parcial: true }]).acao, 'reduzir');
  const dor = sug(feita(12), [{ dor: true, dor_local: 'Ombro', sessao_id: 's9' }]);
  assert.equal(dor.acao, 'trocar');
  assert.ok(dor.cargaSugerida < 60);
  assert.match(dor.motivo, /ombro/i);
  assert.equal(dor.sessaoId, 's9');
  // Sem carga registrada (peso do corpo) não há o que sugerir.
  assert.equal(sug({ quando: 'x', series: [{ serie: 0, reps: 12, carga: null }] }, []), undefined);
});

// ---------- recomendação ----------

test('recomendação: o perfil escolhe a periodização e explica por quê', () => {
  assert.equal(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3 }).modelo, 'progressao_simples');
  assert.equal(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 5 }).modelo, 'volume_progressivo');
  assert.equal(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3 }).modelo, 'ondulatoria_diaria');
  assert.equal(P.recomendarModelo({ objetivo: 'forca', nivel: 'avancado', dias: 4 }).modelo, 'forca_ondas');
  assert.equal(P.recomendarModelo({ objetivo: 'emagrecimento', nivel: 'intermediario', dias: 3 }).modelo, 'condicionamento_circuito');
  assert.equal(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'avancado', dias: 4, pausa: true }).modelo, 'retorno');
  assert.equal(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'avancado', dias: 4, idade: 66 }).modelo, 'saude_longevidade');
  const r = P.recomendarModelo({ objetivo: 'forca', nivel: 'avancado', dias: 1 });
  assert.ok(r.motivos.some((m) => /Atenção/.test(m)), 'avisa quando os dias por semana não combinam com o modelo');
  assert.ok(r.motivos.length >= 1 && Array.isArray(r.alternativas));
});

test('treinos da biblioteca são ordenados pelo perfil (objetivo, nível, dias, local, restrições)', () => {
  const dias = (n) => Array.from({ length: n }, (_, i) => ({ nome: `Dia ${i}` }));
  const t = [
    { id: 'a', nome: 'ABC clássico', objetivo: 'hipertrofia', nivel: 'intermediario', modalidade: 'musculacao', dias: dias(3) },
    { id: 'b', nome: 'Corpo todo 2x', objetivo: 'hipertrofia', nivel: 'intermediario', modalidade: 'musculacao', dias: dias(2) },
    { id: 'c', nome: 'Em casa com halteres (3x)', objetivo: 'hipertrofia', nivel: 'intermediario', modalidade: 'musculacao', dias: dias(3) },
    { id: 'd', nome: 'Base aeróbica Z2', objetivo: 'corrida', nivel: 'intermediario', modalidade: 'corrida', dias: dias(3) },
    { id: 'e', nome: 'Joelhos e quadril fortes (3x)', objetivo: 'saude', nivel: 'iniciante', modalidade: 'musculacao', dias: dias(3) },
  ];
  const base = P.rankearTreinos(t, { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3 });
  assert.equal(base[0].id === 'a' || base[0].id === 'c', true);
  assert.equal(base[base.length - 1].id, 'd', 'corrida sai do fim da lista para quem quer musculação');
  assert.equal(P.rankearTreinos(t, { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3, local: 'casa' })[0].id, 'c');
  assert.equal(P.rankearTreinos(t, { objetivo: 'saude', nivel: 'iniciante', dias: 3, restricoes: ['joelho'] })[0].id, 'e');
  assert.ok(P.rankearTreinos(t, { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3 })[0].porque.length >= 1);
});

test('versão curta: quatro exercícios, poucas séries, tempo intacto', () => {
  const t = P.versaoCurta({ ...treinoBase(), exercicios: [...treinoBase().exercicios, { id: 'x', nome: 'Elevação lateral', series: [{ reps: 12 }, { reps: 12 }, { reps: 12 }] }] });
  assert.equal(t.exercicios.length, 4);
  assert.equal(t.curto, true);
  assert.equal(t.exercicios[0].series.length, 3);
  assert.equal(t.exercicios[2].series.length, 2);
  assert.equal(t.exercicios[3].series.length, 1, 'cardio de 1 bloco continua');
});

// ---------- API: atribuir, semana e cargas ----------

function preparar() {
  estado.banco = criarBanco({
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', nivel: 'intermediario', idade: 30 },
      { id: 'a2', treinador_id: 't1', nome: 'Bia', status: 'ativo' },
      { id: 'x1', treinador_id: 't2', nome: 'Outro', status: 'ativo' },
    ],
    exercicios: [
      { id: 'e1', nome: 'Supino reto com barra', grupo_muscular: 'Peito', categoria: 'composto', equipamento: 'barra', video_url: null, explicacao: null, compartilhado: true, treinador_id: null },
      { id: 'e2', nome: 'Supino inclinado com halteres', grupo_muscular: 'Peito', categoria: 'composto', equipamento: 'halteres', video_url: 'https://www.youtube.com/watch?v=pCPyqW60Wuk', explicacao: null, compartilhado: true, treinador_id: null },
      { id: 'e3', nome: 'Crucifixo com halteres', grupo_muscular: 'Peito', categoria: 'isolado', equipamento: 'halteres', video_url: null, explicacao: null, compartilhado: true, treinador_id: null },
      { id: 'e4', nome: 'Remada curvada com barra', grupo_muscular: 'Costas', categoria: 'composto', equipamento: 'barra', video_url: null, explicacao: null, compartilhado: true, treinador_id: null },
    ],
    treinos_templates: [{ id: 'tp1', nome: 'ABC clássico', nivel: 'intermediario', objetivo: 'hipertrofia', modalidade: 'musculacao', dias: [{ nome: 'A' }, { nome: 'B' }, { nome: 'C' }], compartilhado: true, treinador_id: null }],
    treinos_atribuidos: [],
    treino_registros: [],
    treino_sessoes: [],
    treino_feedbacks: [],
    notificacoes: [],
    pagamentos: [],
  });
  return estado.banco.tabelas;
}

const corpo = (extra = {}) => ({
  alunoId: 'a1',
  blocoNome: 'Hipertrofia',
  dias: [
    { nome: 'A · Peito', exercicios: [{ nome: 'Supino reto com barra', series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }, { reps: 10, carga: 60 }] }, { nome: 'Remada curvada com barra', series: [{ reps: 10, carga: 50 }, { reps: 10, carga: 50 }, { reps: 10, carga: 50 }] }] },
    { nome: 'B · Costas', exercicios: [{ nome: 'Remada curvada com barra', series: [{ reps: 10, carga: 50 }, { reps: 10, carga: 50 }] }] },
  ],
  periodizacao: { modelo: 'volume_progressivo', sessoesPorSemana: 2, semanas: P.gerarSemanas('volume_progressivo', 6) },
  ...extra,
});

test('atribuir com periodização: o treino de hoje já vem com a prescrição da semana 1', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(atribuidos, 'POST', {}, corpo());
  assert.equal(r.codigo, 200);
  const linha = t.treinos_atribuidos[0];
  assert.equal(linha.programa.periodizacao.modelo, 'volume_progressivo');
  assert.equal(linha.programa.periodizacao.semanas.length, 6);
  assert.equal(linha.treino_hoje.semanaPeriodizacao, 1);
  assert.deepEqual(linha.treino_hoje.exercicios[0].faixa, [8, 12]);
  assert.equal(linha.treino_hoje.exercicios[0].series[0].carga, 60);
  assert.equal(linha.programa.dias[0].exercicios[0].series.length, 3, 'o programa-base não é alterado pela semana');
});

test('aluno vê o resumo da semana; o treinador vê o ciclo inteiro e a evidência', async () => {
  preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'GET');
  const per = r.corpo.treino.programa.periodizacao;
  assert.equal(per.resumo.semana, 1);
  assert.equal(per.resumo.total, 6);
  assert.match(per.resumo.meta, /8 a 12 repetições/);
  assert.match(per.resumo.meta, /na reserva/);
  assert.equal(per.semanas, undefined, 'o aluno não recebe o ciclo inteiro');
  assert.equal(r.corpo.treino.programa.sincronizar, false);
  assert.equal(r.corpo.treino.semanaNumero, 1, 'a semana mostrada é a do ciclo');
  assert.equal(r.corpo.treino.semanasTotais, 6);
  estado.usuario = treinador();
  r = await chamar(atribuidos, 'GET', { alunoId: 'a1' });
  const perT = r.corpo.treino.programa.periodizacao;
  assert.equal(perT.semanas.length, 6);
  assert.equal(perT.evidencia.nivel, 'moderada');
  assert.equal(perT.semanaAtual, 1);
});

test('nova semana renova o treino de hoje: sincronizar refaz com a prescrição e mantém o dia', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  const linha = t.treinos_atribuidos[0];
  // Duas sessões já feitas: a semana 1 está cumprida (meta de 2 sessões).
  const agora = Date.now();
  t.treino_sessoes.push(
    { id: 's1', aluno_id: 'a1', treino_id: linha.id, dia_index: 0, iniciada_em: iso(agora - 3 * 3600 * 1000), encerrada_em: iso(agora - 2 * 3600 * 1000), status: 'concluida' },
    { id: 's2', aluno_id: 'a1', treino_id: linha.id, dia_index: 1, iniciada_em: iso(agora - 2 * 3600 * 1000), encerrada_em: iso(agora - 1 * 3600 * 1000), status: 'concluida' }
  );
  linha.programa.periodizacao.inicio = iso(agora - 2 * DIA);
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.sincronizar, true, 'treino de hoje é da semana 1 e o aluno já está na 2');
  r = await chamar(atribuidos, 'POST', { acao: 'sincronizar' }, {});
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.mudou, true);
  assert.equal(linha.treino_hoje.semanaPeriodizacao, 2);
  assert.equal(linha.treino_hoje.diaIndex, 0, 'o dia continua o mesmo (hoje não foi todo feito)');
  r = await chamar(atribuidos, 'GET');
  assert.equal(r.corpo.treino.programa.sincronizar, false);
  r = await chamar(atribuidos, 'POST', { acao: 'sincronizar' }, {});
  assert.equal(r.corpo.mudou, false, 'sem nada a renovar não mexe');
});

test('sincronizar não mexe em treino começado', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  const linha = t.treinos_atribuidos[0];
  linha.treino_hoje.semanaPeriodizacao = 99;
  linha.treino_hoje.exercicios[0].series[0].feita = true;
  estado.usuario = aluno();
  const r = await chamar(atribuidos, 'POST', { acao: 'sincronizar' }, {});
  assert.equal(r.corpo.mudou, false);
  assert.equal(linha.treino_hoje.semanaPeriodizacao, 99);
});

test('editar os exercícios mantém a periodização; trocar de dia e reiniciar aplicam a semana', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  const { periodizacao, ...semPer } = corpo();
  let r = await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, { ...semPer, blocoNome: 'Novo nome' });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinos_atribuidos[0].programa.periodizacao.modelo, 'volume_progressivo', 'não derrubou a periodização');
  assert.equal(t.treinos_atribuidos[0].treino_hoje.semanaPeriodizacao, 1);
  // Remover de propósito.
  r = await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, { ...semPer, periodizacao: null });
  assert.equal(t.treinos_atribuidos[0].programa.periodizacao, undefined);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios[0].faixa, undefined);
  // De volta, e o aluno troca de dia.
  await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, corpo());
  estado.usuario = aluno();
  await chamar(atribuidos, 'POST', { acao: 'trocar-dia' }, { diaIndex: 1 });
  assert.equal(t.treinos_atribuidos[0].treino_hoje.diaIndex, 1);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.semanaPeriodizacao, 1);
  assert.ok(t.treinos_atribuidos[0].treino_hoje.exercicios[0].faixa);
  await chamar(atribuidos, 'POST', { acao: 'reiniciar' }, {});
  assert.equal(t.treinos_atribuidos[0].treino_hoje.semanaPeriodizacao, 1);
});

test('versão curta: só antes de começar e só para hoje', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo({ dias: [{ nome: 'A', exercicios: ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => ({ nome: `Exercício ${n}`, series: [{ reps: 10, carga: 10 }, { reps: 10, carga: 10 }, { reps: 10, carga: 10 }] })) }], periodizacao: undefined }));
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'POST', { acao: 'versao-curta' }, {});
  assert.equal(r.codigo, 200);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.exercicios.length, 4);
  assert.equal(t.treinos_atribuidos[0].treino_hoje.curto, true);
  assert.equal(t.treinos_atribuidos[0].programa.dias[0].exercicios.length, 6, 'o programa não muda');
  t.treinos_atribuidos[0].treino_hoje.exercicios[0].series[0].feita = true;
  r = await chamar(atribuidos, 'POST', { acao: 'versao-curta' }, {});
  assert.equal(r.codigo, 400);
});

const registrarTreino = (t, { carga = 60, reps = 12, dificuldade = 3, extra = {} } = {}) => {
  const quando = iso(Date.now() - 2 * DIA);
  t.treino_registros.push(...[0, 1, 2].map((i) => ({ aluno_id: 'a1', exercicio_nome: 'Supino reto com barra', serie_index: i, reps, carga, created_at: quando, sessao_id: 's1' })));
  t.treino_feedbacks.push({ id: 'f1', sessao_id: 's1', aluno_id: 'a1', exercicio_nome: 'Supino reto com barra', dificuldade, dor: false, parcial: false, created_at: quando, ...extra });
};

test('histórico: sugestão de carga segue a faixa e o feedback; em modo "aprovar" o aumento espera o personal', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  registrarTreino(t, { reps: 12 });
  estado.usuario = aluno();
  let r = await chamar(atribuidos, 'GET', { acao: 'historico' });
  assert.equal(r.corpo.sugestoes['Supino reto com barra'].acao, 'subir');
  assert.equal(r.corpo.sugestoes['Supino reto com barra'].cargaSugerida, 63);
  // Modo aprovar: some até aprovar.
  t.treinos_atribuidos[0].programa.periodizacao.ajuste = 'aprovar';
  r = await chamar(atribuidos, 'GET', { acao: 'historico' });
  assert.equal(r.corpo.sugestoes['Supino reto com barra'], undefined);
  t.treinos_atribuidos[0].programa.periodizacao.aprovados = { 'Supino reto com barra': { carga: 62.5, quando: t.treino_registros[0].created_at } };
  r = await chamar(atribuidos, 'GET', { acao: 'historico' });
  assert.equal(r.corpo.sugestoes['Supino reto com barra'].cargaSugerida, 62.5, 'vale a carga que o personal aprovou');
  // Reduzir e trocar nunca esperam aprovação.
  t.treino_feedbacks[0].dor = true;
  t.treino_feedbacks[0].dor_local = 'Ombro';
  r = await chamar(atribuidos, 'GET', { acao: 'historico' });
  assert.equal(r.corpo.sugestoes['Supino reto com barra'].acao, 'trocar');
});

// ---------- API: catálogo e recomendação ----------

test('catálogo e recomendação: só o treinador, com explicação e treinos que combinam', async () => {
  preparar();
  estado.usuario = aluno();
  assert.equal((await chamar(periodizacoes, 'GET')).codigo, 403);
  estado.usuario = treinador();
  let r = await chamar(periodizacoes, 'GET');
  assert.equal(r.codigo, 200);
  assert.ok(r.corpo.modelos.length >= 7);
  assert.ok(r.corpo.modelos.every((m) => m.paraQuem && m.evidencia && m.comoFunciona.length));
  r = await chamar(periodizacoes, 'GET', { acao: 'recomendar', objetivo: 'hipertrofia', nivel: 'intermediario', dias: '3', semanas: '8' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.modelo.chave, 'ondulatoria_diaria');
  assert.equal(r.corpo.semanas.length, 8);
  assert.ok(r.corpo.motivos.length >= 1);
  assert.equal(r.corpo.treinos[0].id, 'tp1');
  r = await chamar(periodizacoes, 'GET', { acao: 'semanas', modelo: 'retorno', semanas: '4' });
  assert.equal(r.corpo.semanas.length, 4);
  assert.equal((await chamar(periodizacoes, 'GET', { acao: 'semanas', modelo: 'xx' })).codigo, 400);
});

// ---------- API: painel de ajustes ----------

test('painel de ajustes: aprovar, dispensar, aprovar tudo e trocar por dor', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo({ periodizacao: { ...corpo().periodizacao, ajuste: 'aprovar' } }));
  registrarTreino(t, { reps: 12 });
  let r = await chamar(ajustes, 'GET');
  assert.equal(r.codigo, 200);
  const item = r.corpo.itens.find((i) => i.acao === 'subir');
  assert.ok(item, 'aumento pendente aparece');
  assert.equal(item.status, 'pendente');
  assert.equal(item.alunoNome, 'Ana');
  assert.equal(item.para, 63);
  assert.equal(r.corpo.pendentes, 1);
  assert.equal((await chamar(ajustes, 'GET', { resumo: '1' })).corpo.pendentes, 1);
  assert.equal(typeof (await chamar(ajustes, 'GET', { resumo: '1' })).corpo.avisos, 'number', 'o resumo também conta os avisos (pausa, treino parado, fim de ciclo)');

  // Outro treinador não aprova nada de aluno alheio.
  estado.usuario = treinador('t2');
  assert.equal((await chamar(ajustes, 'POST', { acao: 'aprovar' }, { alunoId: 'a1', exercicio: 'Supino reto com barra', carga: 63 })).codigo, 404);
  estado.usuario = treinador();

  r = await chamar(ajustes, 'POST', { acao: 'aprovar' }, { alunoId: 'a1', exercicio: item.exercicio, carga: 62.5, quando: item.quando });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinos_atribuidos[0].programa.periodizacao.aprovados[item.exercicio].carga, 62.5);
  assert.equal(t.treinos_atribuidos[0].programa.dias.length, 2, 'aprovar não mexe no programa');
  r = await chamar(ajustes, 'GET');
  assert.equal(r.corpo.itens.find((i) => i.acao === 'subir').status, 'aprovado');
  estado.usuario = aluno();
  r = await chamar(atribuidos, 'GET', { acao: 'historico' });
  assert.equal(r.corpo.sugestoes['Supino reto com barra'].cargaSugerida, 62.5);

  // Dispensar tira da lista.
  estado.usuario = treinador();
  r = await chamar(ajustes, 'POST', { acao: 'dispensar' }, { alunoId: 'a1', chave: item.chave });
  assert.equal(r.codigo, 200);
  r = await chamar(ajustes, 'GET');
  assert.equal(r.corpo.itens.find((i) => i.acao === 'subir'), undefined);

  // Aprovar tudo.
  t.treinos_atribuidos[0].programa.periodizacao.dispensados = {};
  t.treinos_atribuidos[0].programa.periodizacao.aprovados = {};
  r = await chamar(ajustes, 'POST', { acao: 'aprovar-tudo' }, {});
  assert.equal(r.corpo.aprovados, 1);
  assert.ok(t.treinos_atribuidos[0].programa.periodizacao.aprovados['Supino reto com barra']);
});

test('dor vira pedido de troca; alternativas vêm do mesmo grupo muscular; trocar vale no programa inteiro', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  registrarTreino(t, { reps: 12, extra: { dor: true, dor_local: 'Ombro' } });
  let r = await chamar(ajustes, 'GET');
  const dor = r.corpo.itens.find((i) => i.tipo === 'dor');
  assert.ok(dor);
  assert.equal(dor.acao, 'trocar');
  assert.equal(dor.status, 'pendente');

  r = await chamar(ajustes, 'GET', { acao: 'alternativas', nome: 'Supino reto com barra' });
  const nomes = r.corpo.alternativas.map((a) => a.nome);
  assert.ok(nomes.includes('Supino inclinado com halteres') && nomes.includes('Crucifixo com halteres'));
  assert.ok(!nomes.includes('Supino reto com barra') && !nomes.includes('Remada curvada com barra'));
  assert.equal(nomes[0], 'Supino inclinado com halteres', 'composto antes do isolado');

  r = await chamar(ajustes, 'POST', { acao: 'trocar' }, { alunoId: 'a1', de: 'Supino reto com barra', por: { nome: 'Supino inclinado com halteres', videoUrl: 'https://www.youtube.com/watch?v=pCPyqW60Wuk' } });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.trocados, 1);
  const linha = t.treinos_atribuidos[0];
  assert.equal(linha.programa.dias[0].exercicios[0].nome, 'Supino inclinado com halteres');
  assert.equal(linha.programa.dias[0].exercicios[0].trocadoDe, 'Supino reto com barra');
  assert.equal(linha.treino_hoje.exercicios[0].nome, 'Supino inclinado com halteres', 'o treino de hoje acompanha se não começou');
  assert.equal((await chamar(ajustes, 'POST', { acao: 'trocar' }, { alunoId: 'a1', de: 'Não existe', por: { nome: 'X' } })).codigo, 404);
  assert.equal(t.notificacoes.length >= 1, true, 'o aluno é avisado');
});

test('painel: treino parado aparece como item do aluno; o fim do ciclo é o sinal da lista Atenção, não um ajuste', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo({ periodizacao: { modelo: 'retorno', sessoesPorSemana: 2, semanas: P.gerarSemanas('retorno', 3) } }));
  const linha = t.treinos_atribuidos[0];
  // Ciclo de 3 semanas, começou há 30 dias e o aluno treinou 2 vezes por semana nas 3 primeiras semanas.
  linha.programa.periodizacao.inicio = iso(Date.now() - 24 * DIA);
  for (const d of [24, 23, 17, 16, 10, 9]) t.treino_sessoes.push({ id: `s${d}`, aluno_id: 'a1', treino_id: linha.id, dia_index: d % 2, iniciada_em: iso(Date.now() - d * DIA), encerrada_em: iso(Date.now() - d * DIA + 3600 * 1000), status: 'concluida' });
  let r = await chamar(ajustes, 'GET');
  assert.equal(r.corpo.itens.find((i) => i.acao === 'fim'), undefined, 'ciclo concluído não duplica o sinal "Ciclo terminou" da Atenção');
  const atrasado = r.corpo.itens.find((i) => i.acao === 'atrasado');
  assert.ok(atrasado, 'mais de uma semana sem treinar');
  // Dispensar o aviso de treino parado.
  await chamar(ajustes, 'POST', { acao: 'dispensar' }, { alunoId: 'a1', chave: atrasado.chave });
  r = await chamar(ajustes, 'GET');
  assert.equal(r.corpo.itens.find((i) => i.acao === 'atrasado'), undefined);
});

test('painel: as travas de aumento de carga do personal valem nos Ajustes e no que o aluno vê', async () => {
  const t = preparar();
  t.treinadores = [{ id: 't1', regras: { carga: { historicoMinimo: 2 } } }];
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo());
  registrarTreino(t, { reps: 12 });
  let r = await chamar(ajustes, 'GET');
  assert.equal(r.corpo.itens.find((i) => i.acao === 'subir'), undefined, 'com 2 treinos exigidos e só 1 feito, não sugere aumento');
  estado.usuario = aluno();
  r = await chamar(atribuidos, 'GET', { acao: 'historico' });
  assert.equal(r.corpo.sugestoes['Supino reto com barra'].acao, 'manter');
  assert.match(r.corpo.sugestoes['Supino reto com barra'].motivo, /Falta 1 treino/);
  t.treinadores[0].regras = { carga: { historicoMinimo: 1 } };
  estado.usuario = treinador();
  r = await chamar(ajustes, 'GET');
  assert.ok(r.corpo.itens.find((i) => i.acao === 'subir'), 'com 1 treino exigido, o aumento aparece');
});

// ---------- remodelagem: leque de tipos, variáveis, recado do personal e ciclo do aluno ----------

test('leque ampliado: 16 tipos em famílias, cada um com explicação para o personal e para o aluno', () => {
  const lista = P.lista();
  assert.ok(lista.length >= 16);
  for (const m of lista) {
    assert.ok(P.FAMILIAS.includes(m.familia), `${m.chave} sem família`);
    assert.ok(m.paraAluno && m.paraAluno.length > 40, `${m.chave} sem explicação para o aluno`);
    assert.ok(m.comoFunciona.length >= 2, `${m.chave} sem "como funciona"`);
  }
  for (const f of P.FAMILIAS) assert.ok(lista.some((m) => m.familia === f), `família ${f} vazia`);
});

test('variáveis: volume, esforço, foco de repetições e semana leve valem para o ciclo todo', () => {
  const base = P.gerarCiclo('linear_classica', 9).semanas;
  const mais = P.gerarCiclo('linear_classica', 9, { volume: 'mais', esforco: 'intenso', reps: 'forca' }).semanas;
  const trabalho = (s) => s.tipo !== 'leve';
  mais.forEach((s, i) => {
    if (!trabalho(s)) return;
    assert.equal(s.series, base[i].series + 1, `semana ${i + 1} ganha uma série`);
    assert.equal(s.rir, Math.max(0, base[i].rir - 1), `semana ${i + 1} chega mais perto do limite`);
    assert.deepEqual(s.reps, [3, 6]);
  });
  const leves = P.gerarCiclo('progressao_simples', 12, { leve: 4 }).semanas.filter((s) => s.tipo === 'leve').map((s) => s.n);
  assert.deepEqual(leves, [4, 8, 12]);
  assert.equal(P.gerarCiclo('volume_progressivo', 8, { leve: 'nenhuma' }).semanas.filter((s) => s.tipo === 'leve').length, 0);
  // Valores inventados voltam ao padrão.
  assert.deepEqual(P.lerVariaveis({ volume: 'muitíssimo', esforco: 7, reps: 'x', leve: 9 }), { volume: 'padrao', esforco: 'padrao', reps: null, leve: null });
  // Tipos que variam a intensidade por treino avisam que o foco de repetições não se aplica.
  const o = P.gerarCiclo('ondulatoria_diaria', 8, { reps: 'forca' });
  assert.equal(o.avisos.length, 1);
  assert.deepEqual(o.semanas[0].dias.map((d) => d.reps), P.gerarSemanas('ondulatoria_diaria', 8)[0].dias.map((d) => d.reps));
  // Séries nunca saem dos limites, mesmo somando várias variáveis.
  assert.ok(P.gerarCiclo('dose_minima', 8, { volume: 'menos' }).semanas.every((s) => s.series >= -3));
});

test('tipos novos: blocos terminam leves, conjugada varia por treino e a ondulatória semanal alterna a intensidade', () => {
  const b = P.gerarSemanas('blocos', 12);
  assert.equal(b[b.length - 1].tipo, 'leve');
  assert.ok(b.some((s) => /Acumulação/.test(s.nome)) && b.some((s) => /Transformação/.test(s.nome)) && b.some((s) => /Realização/.test(s.nome)));
  assert.equal(P.gerarSemanas('conjugada', 8)[0].dias.length, 3);
  const w = P.gerarSemanas('ondulatoria_semanal', 9);
  assert.deepEqual([w[0].reps, w[1].reps, w[2].reps], [[4, 6], [8, 10], [12, 15]]);
  const r = P.gerarSemanas('linear_reversa', 9);
  assert.ok(r[0].reps[1] < r[8].reps[0], 'começa pesado e termina em repetições altas');
});

test('recomendação: o tipo escolhido pelo personal manda, e o app avisa se não combina com o perfil', () => {
  const r = P.recomendarModelo({ objetivo: 'emagrecimento', nivel: 'iniciante', dias: 3, tipo: 'conjugada' });
  assert.equal(r.modelo, 'conjugada');
  assert.ok(r.motivos.some((m) => /Você escolheu/.test(m)));
  assert.ok(r.motivos.some((m) => /Atenção/.test(m)), 'conjugada para emagrecer pede cuidado');
  assert.equal(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'intermediario', dias: 3, tipo: 'inexistente' }).modelo, 'ondulatoria_diaria');
});

test('recado do personal: "por que assim" e a orientação são texto limpo, limitado e preservado ao editar', () => {
  const semanas = P.gerarSemanas('blocos', 8);
  const novo = P.sanitizarPeriodizacao({ modelo: 'blocos', semanas, porque: '  Você  quer\n\n\n\n\nforça. ', orientacao: 'x'.repeat(900), variaveis: { volume: 'mais', leve: 'nenhuma' } });
  assert.equal(novo.porque, 'Você quer\n\nforça.');
  assert.equal(novo.orientacao.length, 600);
  assert.deepEqual(novo.variaveis, { volume: 'mais', esforco: 'padrao', reps: null, leve: 0 });
  // Sem os campos, mantém o que já existia; vazio apaga.
  assert.equal(P.sanitizarPeriodizacao({ modelo: 'blocos', semanas }, novo).porque, novo.porque);
  assert.equal(P.sanitizarPeriodizacao({ modelo: 'blocos', semanas, orientacao: '   ' }, novo).orientacao, null);
  assert.equal(P.sanitizarPeriodizacao({ modelo: 'blocos', semanas, variaveis: null }, novo).variaveis, null);
  assert.equal(P.sanitizarPeriodizacao({ modelo: 'blocos', semanas, orientacao: { x: 1 } }).orientacao, '[object Object]'.slice(0, 600));
});

test('ciclo do aluno: onde está, o que já fez e o que vem; a orientação do personal vai junto', async () => {
  preparar();
  estado.usuario = treinador();
  const per = { modelo: 'blocos', sessoesPorSemana: 2, semanas: P.gerarSemanas('blocos', 8), porque: 'Você vai competir em março.', orientacao: 'Descanse 3 minutos nas séries pesadas.' };
  await chamar(atribuidos, 'POST', {}, corpo({ periodizacao: per }));
  estado.usuario = aluno();
  const r = await chamar(atribuidos, 'GET');
  const p = r.corpo.treino.programa.periodizacao;
  assert.equal(p.porque, 'Você vai competir em março.');
  assert.equal(p.orientacao, 'Descanse 3 minutos nas séries pesadas.');
  assert.equal(p.ciclo.length, 8);
  assert.equal(p.ciclo.filter((s) => s.estado === 'atual').length, 1);
  assert.equal(p.ciclo[0].estado, 'atual');
  assert.ok(p.ciclo.slice(1).every((s) => s.estado === 'proxima'));
  assert.ok(p.ciclo[0].meta && p.ciclo[7].ultima);
  assert.ok(p.fase.titulo && p.fase.texto);
  assert.match(p.explicacao, /fases/, 'sem o texto do personal, o aluno lê a explicação do tipo em linguagem dele');
});

test('API: o tipo e as variáveis chegam à recomendação e às semanas; o catálogo vem em famílias', async () => {
  preparar();
  estado.usuario = treinador();
  let r = await chamar(periodizacoes, 'GET');
  assert.ok(r.corpo.familias.length >= 5 && r.corpo.modelos.every((m) => m.familia && m.paraAluno));
  r = await chamar(periodizacoes, 'GET', { acao: 'recomendar', objetivo: 'forca', nivel: 'avancado', dias: '4', tipo: 'blocos', semanas: '12', volume: 'mais', leve: '4' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.modelo.chave, 'blocos');
  assert.equal(r.corpo.semanas.length, 12);
  assert.deepEqual(r.corpo.semanas.filter((s) => s.tipo === 'leve').map((s) => s.n), [4, 8, 12]);
  assert.ok(r.corpo.porque.length > 40);
  r = await chamar(periodizacoes, 'GET', { acao: 'semanas', modelo: 'ondulatoria_diaria', semanas: '8', reps: 'forca' });
  assert.equal(r.corpo.avisos.length, 1);
});

test('editar mantém o recado; trocar só a orientação não derruba o resto', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(atribuidos, 'POST', {}, corpo({ periodizacao: { modelo: 'volume_progressivo', sessoesPorSemana: 2, semanas: P.gerarSemanas('volume_progressivo', 6), porque: 'Para crescer.', orientacao: 'Durma bem.' } }));
  const { dias } = t.treinos_atribuidos[0].programa;
  await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, { alunoId: 'a1', blocoNome: 'Hipertrofia', dias });
  const per = t.treinos_atribuidos[0].programa.periodizacao;
  assert.equal(per.porque, 'Para crescer.');
  assert.equal(per.orientacao, 'Durma bem.');
  await chamar(atribuidos, 'POST', { acao: 'atualizar-programa' }, { alunoId: 'a1', blocoNome: 'Hipertrofia', dias, periodizacao: { modelo: 'volume_progressivo', semanas: per.semanas, orientacao: 'Beba água.' } });
  const depois = t.treinos_atribuidos[0].programa.periodizacao;
  assert.equal(depois.orientacao, 'Beba água.');
  assert.equal(depois.porque, 'Para crescer.', 'o que não veio fica como estava');
});
