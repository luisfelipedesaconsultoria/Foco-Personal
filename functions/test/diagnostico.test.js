// Diagnóstico do aluno: o aluno responde (tudo opcional), o personal lê pronto para prescrever e o que ficou em branco vira aviso com alternativa.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const diagApi = require('../api/diagnostico');
const alertasApi = require('../api/alertas');
const periodizacoesApi = require('../api/periodizacoes');
const D = require('../lib/diagnostico');
const P = require('../lib/periodizacao');
const { efetivas, validarDoPersonal } = require('../lib/regras');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const HOJE = '2026-12-18';

function preparar({ alunos, diagnosticos = [], treinos = [], anamneses = [] } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo' }, { id: 't2', nome: 'Outro', plano: 'ativo' }],
    alunos: alunos || [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', push_token: 'tok-a1', nivel: null, objetivo: null, saude: null, rotina: [] },
      { id: 'a2', treinador_id: 't1', nome: 'João Pedro', status: 'ativo', push_token: null, nivel: 'avancado', objetivo: 'hipertrofia', saude: { regioes: ['ombro'] }, rotina: [] },
      { id: 'a9', treinador_id: 't2', nome: 'De Outro', status: 'ativo', push_token: null, nivel: null, objetivo: null, saude: null, rotina: [] },
    ],
    diagnosticos_aluno: diagnosticos,
    treinos_atribuidos: treinos,
    anamneses,
    notificacoes: [],
  });
  return estado.banco.tabelas;
}

test('validar: tudo é opcional, o que vem é conferido e o texto tem limite', () => {
  assert.deepEqual(D.validar({}).valor, {});
  assert.deepEqual(D.validar(undefined).valor, {});
  assert.equal(D.validar({ objetivo: 'ficar_famoso' }).erro, 'Objetivo inválido.');
  assert.equal(D.validar({ dias: 7 }).erro, 'Dias por semana: escolha de 1 a 6.');
  assert.equal(D.validar({ minutos: 20 }).erro, 'Tempo por treino inválido.');
  assert.equal(D.validar({ cuidados: ['cabeca'] }).erro, 'Cuidado inválido.');
  assert.equal(D.validar({ condicoes: 'diabetes' }).erro, 'Condição de saúde inválida.');
  assert.ok(D.validar({ evitar: 'x'.repeat(201) }).erro);
  assert.equal(D.validar({ metaData: '31/12/2026' }).erro, 'Data da meta inválida.');
  const v = D.validar({ objetivo: 'forca', dias: 4, cuidados: ['nenhum', 'joelho'], condicoes: ['nenhum'], evitar: '  burpee   chato ', foco: '', desconhecido: 1 });
  assert.deepEqual(v.valor, { objetivo: 'forca', dias: 4, cuidados: ['joelho'], condicoes: ['nenhum'], evitar: 'burpee chato' });
});

test('em branco: o sistema assume a alternativa mais segura e diz o que assumiu', () => {
  const l = D.perfilDePrescricao({ diagnostico: null, aluno: {}, hoje: HOJE });
  assert.equal(l.respondido, false);
  assert.deepEqual([l.perfil.objetivo, l.perfil.nivel, l.perfil.dias, l.perfil.local, l.perfil.minutos, l.perfil.modalidade, l.perfil.pausa, l.perfil.conservador], ['saude', 'iniciante', 3, 'academia', 60, 'musculacao', false, false]);
  const lacunas = l.itens.filter((i) => i.lacuna);
  for (const id of ['objetivo', 'nivel', 'dias', 'minutos', 'local', 'modalidade', 'cuidados', 'condicoes', 'recuperacao', 'situacao']) {
    const i = lacunas.find((x) => x.id === id);
    assert.ok(i && i.origem === 'assumido' && i.lacuna.aviso && i.lacuna.alternativa, `lacuna de ${id} com aviso e alternativa`);
  }
  assert.ok(l.avisos.some((a) => /ainda não respondeu o diagnóstico/.test(a.texto)));
  assert.ok(l.avisos.some((a) => /PAR-Q/.test(a.texto)));
});

test('respondido: cada resposta vira entrada da prescrição', () => {
  const r = { objetivo: 'emagrecimento', modalidade: 'funcional', experiencia: '6m_2a', situacao: 'parou_1_3m', dias: 4, minutos: 45, local: 'casa', equipamentos: ['halteres'], cuidados: ['joelho'], condicoes: ['nenhum'], sono: '7a8', estresse: 'baixo', foco: 'gluteo', metaTexto: 'Casamento', metaData: '2027-03-12' };
  const l = D.perfilDePrescricao({ diagnostico: { respostas: r, respondidoEm: '2026-12-18T10:00:00Z' }, aluno: { idade: 29, genero: 'feminino' }, anamnese: { termo_aceito: true, alerta: false }, hoje: HOJE });
  assert.equal(l.respondido, true);
  assert.deepEqual(l.perfil, { objetivo: 'emagrecimento', nivel: 'intermediario', pausa: true, dias: 4, minutos: 45, local: 'casa', modalidade: 'funcional', restricoes: ['joelho'], conservador: false, esforco: 'padrao', leve: '', foco: 'gluteo', semanas: 12, idade: 29, genero: 'feminino' });
  assert.equal(l.itens.filter((i) => i.lacuna).length, 0);
  assert.ok(l.avisos.some((a) => /12 semanas/.test(a.texto)));
  assert.ok(!l.avisos.some((a) => /PAR-Q/.test(a.texto)));
});

test('a ficha do personal manda no objetivo, no nível e na modalidade; divergência vira aviso', () => {
  const l = D.perfilDePrescricao({ diagnostico: { respostas: { objetivo: 'emagrecimento', experiencia: 'nunca', dias: 5 } }, aluno: { objetivo: 'forca', nivel: 'avancado', modalidade: 'corrida', rotina: [{ dia: 1 }, { dia: 3 }] }, hoje: HOJE });
  assert.deepEqual([l.perfil.objetivo, l.perfil.nivel, l.perfil.modalidade, l.perfil.dias], ['forca', 'avancado', 'corrida', 5]);
  assert.ok(l.avisos.some((a) => /quer emagrecer, mas a ficha dele diz ficar mais forte/.test(a.texto)));
  assert.ok(l.avisos.some((a) => /nível seria iniciante; a ficha diz avancado/.test(a.texto)));
  assert.ok(l.avisos.some((a) => /pode treinar 5 dias, mas a rotina da ficha tem 2/.test(a.texto)));
  // sem resposta de dias, vale a rotina da ficha
  const so = D.perfilDePrescricao({ diagnostico: null, aluno: { rotina: [{ dia: 1 }, { dia: 3 }, { dia: 5 }, { dia: 5 }] }, hoje: HOJE });
  assert.equal(so.perfil.dias, 3);
  assert.equal(so.itens.find((i) => i.id === 'dias').origem, 'ficha');
});

test('condições, sono, dor escrita, local sem equipamento e exercício a evitar viram cuidado ou aviso', () => {
  const l = D.perfilDePrescricao({ diagnostico: { respostas: { condicoes: ['hipertensao', 'cardiopatia'], sono: 'menos6', dorTexto: 'dói o ombro direito', local: 'casa', evitar: 'agachamento búlgaro', minutos: 30 } }, aluno: {}, hoje: HOJE });
  assert.equal(l.perfil.conservador, true);
  assert.deepEqual([l.perfil.esforco, l.perfil.leve], ['conservador', '4']);
  assert.deepEqual(l.perfil.restricoes, ['ombro']);
  const textos = l.avisos.map((a) => a.texto).join('|');
  assert.match(textos, /pressão alta, problema de coração.*liberação médica/);
  assert.match(textos, /marquei cuidado com ombro/);
  assert.match(textos, /Treino em casa sem equipamento/);
  assert.match(textos, /evitar: "agachamento búlgaro"/);
  assert.match(textos, /só 30 minutos/);
});

test('meta com data: semanas entre 4 e 16; data próxima ou passada usa o padrão', () => {
  assert.equal(D.semanasAte('2027-01-01', HOJE), 4);
  assert.equal(D.semanasAte('2027-12-31', HOJE), 16);
  assert.equal(D.semanasAte('2026-12-25', HOJE), null);
  assert.equal(D.semanasAte('2026-11-01', HOJE), null);
});

test('API: o aluno responde, a ficha completa só o que estava em branco e os cuidados se somam', async () => {
  const t = preparar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', push_token: null, nivel: null, objetivo: 'saude', saude: { regioes: ['lombar'] }, rotina: [] }] });
  estado.usuario = aluno('a1');
  const r = await chamar(diagApi, 'POST', {}, { respostas: { objetivo: 'forca', experiencia: 'mais2a', cuidados: ['joelho'], dorTexto: 'dor no ombro', dias: 3 } });
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos[0].objetivo, 'saude', 'o objetivo que o personal já definiu não muda');
  assert.equal(t.alunos[0].nivel, 'avancado', 'o nível em branco é preenchido pela experiência');
  assert.deepEqual([...t.alunos[0].saude.regioes].sort(), ['joelho', 'lombar', 'ombro'], 'cuidados somam aos da ficha, sem apagar');
  assert.equal(t.diagnosticos_aluno.length, 1);
  assert.equal(t.diagnosticos_aluno[0].respostas.objetivo, 'forca');
  // editar não cria outra linha nem avisa de novo
  const antes = t.notificacoes.length;
  assert.equal((await chamar(diagApi, 'POST', {}, { respostas: { objetivo: 'forca', dias: 4 } })).codigo, 200);
  assert.equal(t.diagnosticos_aluno.length, 1);
  assert.equal(t.diagnosticos_aluno[0].respostas.dias, 4);
  assert.equal(t.notificacoes.length, antes);
  const lido = await chamar(diagApi, 'GET', {});
  assert.deepEqual([lido.codigo, lido.corpo.respondido, lido.corpo.respostas.dias, lido.corpo.pedir], [200, true, 4, true]);
});

test('API: o personal é avisado uma vez e o destino leva direto à periodização sugerida (aluno sem treino)', async () => {
  const t = preparar();
  estado.usuario = aluno('a1');
  await chamar(diagApi, 'POST', {}, { respostas: { objetivo: 'hipertrofia' } });
  const n = t.notificacoes.filter((x) => x.tipo === 'diagnostico_respondido');
  assert.equal(n.length, 1);
  assert.equal(n[0].treinador_id, 't1');
  assert.match(n[0].corpo, /periodização já está pronta/);
  assert.equal(require('../lib/destinos').destinoPadrao('treinador', 'diagnostico_respondido', 'a1'), '/treinador/alunos/a1/gerar-plano?auto=1');
  // aluno que já tem treino: o aviso leva à ficha
  const t2 = preparar({ treinos: [{ id: 'tr1', aluno_id: 'a1' }] });
  estado.usuario = aluno('a1');
  await chamar(diagApi, 'POST', {}, { respostas: { objetivo: 'hipertrofia' } });
  assert.match(t2.notificacoes.find((x) => x.tipo === 'diagnostico_respondido').corpo, /atualizou o diagnóstico/);
});

test('API: respostas inválidas são recusadas e nada é gravado', async () => {
  const t = preparar();
  estado.usuario = aluno('a1');
  const r = await chamar(diagApi, 'POST', {}, { respostas: { objetivo: 'inventado' } });
  assert.equal(r.codigo, 400);
  assert.equal(t.diagnosticos_aluno.length, 0);
});

test('API: o personal lê o diagnóstico só de aluno dele e recebe o perfil pronto', async () => {
  preparar({ diagnosticos: [{ aluno_id: 'a1', respostas: { objetivo: 'forca', dias: 4, local: 'maquinas' }, respondido_em: '2026-12-17T10:00:00Z' }], anamneses: [{ aluno_id: 'a1', termo_aceito: true, alerta: false }] });
  estado.usuario = treinador('t1');
  const r = await chamar(diagApi, 'GET', { alunoId: 'a1' });
  assert.equal(r.codigo, 200);
  assert.deepEqual([r.corpo.respondido, r.corpo.perfil.objetivo, r.corpo.perfil.dias, r.corpo.perfil.local], [true, 'forca', 4, 'maquinas']);
  assert.ok(r.corpo.itens.some((i) => i.id === 'nivel' && i.origem === 'assumido' && i.lacuna));
  assert.equal((await chamar(diagApi, 'GET', { alunoId: 'a9' })).codigo, 404);
  estado.usuario = treinador('t2');
  assert.equal((await chamar(diagApi, 'GET', { alunoId: 'a1' })).codigo, 404);
  assert.equal((await chamar(diagApi, 'GET', {})).codigo, 400);
});

test('API: o personal pede o diagnóstico ao aluno (aviso com destino) e não mexe em aluno de outro', async () => {
  const t = preparar();
  estado.usuario = treinador('t1');
  assert.equal((await chamar(diagApi, 'POST', {}, { acao: 'pedir', alunoId: 'a1' })).codigo, 200);
  const n = t.notificacoes.find((x) => x.tipo === 'diagnostico');
  assert.ok(n && n.aluno_id === 'a1' && n.destino === '/aluno/diagnostico');
  assert.equal((await chamar(diagApi, 'POST', {}, { acao: 'pedir', alunoId: 'a9' })).codigo, 404);
  assert.equal((await chamar(diagApi, 'POST', {}, { acao: 'outra', alunoId: 'a1' })).codigo, 400);
});

test('regra do personal: pedir o diagnóstico ao aluno novo vem ligado e pode ser desligado', () => {
  assert.equal(efetivas({}, null).cadastro.diagnostico, true);
  const r = validarDoPersonal({}, { cadastro: { diagnostico: false } });
  assert.equal(efetivas({ regras: r.valor }, null).cadastro.diagnostico, false);
  assert.ok(validarDoPersonal({}, { cadastro: { diagnostico: 'talvez' } }).erro);
});

test('Atenção: aluno sem treino diz se já respondeu o diagnóstico', async () => {
  preparar({ alunos: [
    { id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', telefone: '11999990000', created_at: '2026-12-01T00:00:00Z', regras: null },
    { id: 'a2', treinador_id: 't1', nome: 'João Pedro', status: 'ativo', telefone: '11999990001', created_at: '2026-12-01T00:00:00Z', regras: null },
  ], diagnosticos: [{ aluno_id: 'a1', respostas: {}, respondido_em: '2026-12-17T10:00:00Z' }] });
  estado.usuario = treinador('t1');
  const r = await chamar(alertasApi, 'GET', {});
  assert.equal(r.codigo, 200);
  const sem = (id) => r.corpo.alertas.find((a) => a.alunoId === id && a.tipo === 'sem_treino');
  assert.equal(sem('a1').diagnostico, true);
  assert.equal(sem('a2').diagnostico, false);
});

test('sugestão: conservador deixa o iniciante no modelo de saúde e o tempo por treino reordena a biblioteca', () => {
  assert.equal(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3, restricoes: [], conservador: true }).modelo, 'saude_longevidade');
  assert.notEqual(P.recomendarModelo({ objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3, restricoes: [] }).modelo, 'saude_longevidade');
  const ex = (n) => Array.from({ length: n }, (_, i) => ({ nome: `E${i}` }));
  const curto = { id: 'c', nome: 'Curto', nivel: 'iniciante', objetivo: 'hipertrofia', modalidade: 'musculacao', dias: [{ exercicios: ex(4) }, { exercicios: ex(4) }, { exercicios: ex(4) }] };
  const longo = { id: 'l', nome: 'Longo', nivel: 'iniciante', objetivo: 'hipertrofia', modalidade: 'musculacao', dias: [{ exercicios: ex(9) }, { exercicios: ex(9) }, { exercicios: ex(9) }] };
  const sem = P.rankearTreinos([longo, curto], { objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3 });
  assert.equal(sem[0].pontos, sem[1].pontos, 'sem o tempo, empatam');
  const com = P.rankearTreinos([longo, curto], { objetivo: 'hipertrofia', nivel: 'iniciante', dias: 3, minutos: 45 });
  assert.equal(com[0].id, 'c');
  assert.ok(com[0].porque.includes('cabe em 45 min'));
  assert.ok(com[1].porque.includes('pode passar de 45 min'));
});

test('a API de recomendação aceita minutos e conservador', async () => {
  preparar();
  estado.usuario = treinador('t1');
  const r = await chamar(periodizacoesApi, 'GET', { acao: 'recomendar', objetivo: 'hipertrofia', nivel: 'iniciante', dias: '3', minutos: '45', conservador: '1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.modelo.chave, 'saude_longevidade');
});

test('as opções do formulário do aluno são as mesmas que o servidor aceita', async () => {
  const C = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'lib', 'diagnostico.js')).href);
  const valores = (lista) => lista.map(([v]) => v);
  const mesmo = (a, b) => assert.deepEqual([...valores(a)].sort(), [...b].sort());
  mesmo(C.MODALIDADES, require('../lib/modalidades').CHAVES);
  mesmo(C.EXPERIENCIAS, D.EXPERIENCIAS);
  mesmo(C.SITUACOES, D.SITUACOES);
  assert.deepEqual(valores(C.MINUTOS), D.MINUTOS);
  mesmo(C.LOCAIS, D.LOCAIS);
  mesmo(C.EQUIPAMENTOS, D.EQUIPAMENTOS);
  mesmo(C.CONDICOES, [...D.CONDICOES, 'nenhum']);
  mesmo(C.SONOS, D.SONOS);
  mesmo(C.ESTRESSES, D.ESTRESSES);
  mesmo(C.FOCOS, D.FOCOS);
  mesmo(C.CUIDADOS, [...Object.keys(require('../lib/complementos').REGIOES), 'nenhum']);
  mesmo(C.PERGUNTAS.find((p) => p.id === 'objetivo').opcoes, D.OBJETIVOS);
  // toda resposta possível do formulário passa na validação do servidor
  const tudo = { objetivo: 'forca', modalidade: 'ambos', foco: 'peito', experiencia: '6m_2a', situacao: 'treinando', dias: 6, minutos: 90, local: 'casa', equipamentos: ['halteres', 'banco'], cuidados: ['ombro'], condicoes: ['asma'], sono: '6a7', estresse: 'medio', dorTexto: 'x', evitar: 'y', observacoes: 'z', metaTexto: 'w', metaData: '2027-06-01' };
  assert.ok(!D.validar(tudo).erro);
  const ids = C.PERGUNTAS.map((p) => p.id);
  for (const k of Object.keys(tudo)) assert.ok(ids.includes(k), `o formulário pergunta ${k}`);
});
