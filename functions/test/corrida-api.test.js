// Motor de corrida de ponta a ponta: montar e atribuir o plano, zonas nos blocos, liberação das semanas, corridas do aluno,
// importação de arquivo, plano vivo (reajuste por dor, esforço e aderência) e as permissões.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar: chamarBase } = require('./_ambiente');
const api = require('../api/corrida');
const C = require('../lib/corrida');
const { lerAluno } = C;
const { somar } = require('../lib/corrida-plano');
const { historicoTestes } = require('../lib/sessoes');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id });
// Chama a rota como o usuário dado; devolve { status, body }.
async function chamar(handler, metodo, query, body, usuario) {
  estado.usuario = usuario;
  const r = await chamarBase(handler, metodo, query, body);
  return { status: r.codigo, body: r.corpo };
}
const HOJE = '2026-12-21'; // segunda-feira
const CORPO = { prova: '10k', nivel: 'intermediario', dias: [2, 4, 6, 7], kmAtuais: 25, semanas: 12 };

function preparar({ regrasT, regrasA } = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', regras: regrasT || {} }, { id: 't2', nome: 'Outro' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', idade: 30, regras: regrasA || {} }, { id: 'a2', treinador_id: 't2', nome: 'Fora', idade: 30, regras: {} }],
    planos_corrida: [], corridas_registradas: [], revisoes_sessao: [], corrida_referencia: [{ aluno_id: 'a1', treinador_id: 't1', vam_kmh: 15, vo2_max: null, fc_repouso: null }],
    treino_sessoes: [], treino_registros: [], treino_feedbacks: [], treinos_atribuidos: [], notificacoes: [],
  });
  return estado.banco.tabelas;
}
const ctx = () => lerAluno(estado.banco, 'a1');
async function atribuir(extra = {}, hoje = HOJE) {
  const c = await ctx();
  return C.atribuirPlano(estado.banco, c, { ...CORPO, ...extra }, { treinadorId: 't1', hoje });
}
const visao = async (linha, papel, hoje) => C.visaoDoPlano(estado.banco, linha, await ctx(), { papel, hoje });
const corrida = async (dados, hoje, opcoes = {}) => C.registrarCorrida(estado.banco, await ctx(), dados, { hoje, ...opcoes });

test('personal monta a prévia sem gravar e depois atribui; o plano anterior é encerrado', async () => {
  const t = preparar();
  let r = await chamar(api, 'POST', {}, { acao: 'gerar', alunoId: 'a1', ...CORPO }, treinador());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.plano.semanasTotal, 12);
  assert.equal(t.planos_corrida.length, 0, 'prévia não grava');
  r = await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO }, treinador());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(t.planos_corrida.length, 1);
  assert.equal(r.body.modo, 'travas', 'o modo vem da regra do personal');
  assert.equal(r.body.ajuste, 'aprovar');
  r = await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO, semanas: 16, prova: '21k' }, treinador());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(t.planos_corrida.filter((p) => p.status === 'ativo').length, 1);
  assert.equal(t.planos_corrida.filter((p) => p.status === 'encerrado').length, 1);
});

test('duração do plano: de 8 a 30 semanas, para qualquer prova', async () => {
  preparar();
  for (const prova of ['5k', '10k', '21k', '42k', 'ultra']) {
    for (const semanas of [8, 30]) {
      const r = await chamar(api, 'POST', {}, { acao: 'gerar', alunoId: 'a1', ...CORPO, prova, semanas }, treinador());
      assert.equal(r.status, 200, `${prova}/${semanas}: ${JSON.stringify(r.body)}`);
      assert.equal(r.body.plano.semanasTotal, semanas);
    }
  }
  for (const semanas of [7, 31]) {
    const r = await chamar(api, 'POST', {}, { acao: 'gerar', alunoId: 'a1', ...CORPO, semanas }, treinador());
    assert.equal(r.status, 400);
    assert.match(r.body.error, /8 a 30 semanas/);
  }
});

test('poucos toques: só a prova e os dias já montam o plano (o resto vem das regras e do aluno)', async () => {
  preparar();
  const r = await chamar(api, 'POST', {}, { acao: 'gerar', alunoId: 'a1', prova: '21k', dias: [2, 4, 7] }, treinador());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(r.body.plano.semanasTotal >= 8);
  assert.equal(r.body.plano.parametros.progressao, 8);
  assert.equal(r.body.plano.parametros.distribuicao, 'polarizado');
});

test('permissões: aluno não monta plano, personal de fora não vê, aluno sem plano recebe ativo:false', async () => {
  preparar();
  let r = await chamar(api, 'POST', {}, { acao: 'atribuir', ...CORPO }, aluno());
  assert.equal(r.status, 403);
  r = await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO }, treinador('t2'));
  assert.ok([403, 404].includes(r.status), String(r.status));
  r = await chamar(api, 'GET', {}, undefined, aluno());
  assert.equal(r.body.ativo, false);
  r = await chamar(api, 'POST', {}, { acao: 'liberar', alunoId: 'a1', semana: 2 }, treinador());
  assert.equal(r.status, 404);
});

test('zonas puxadas para o card: cada bloco traz o ritmo e a FC da zona; some se o personal desligar para o aluno', async () => {
  preparar();
  const linha = await atribuir();
  let v = await visao(linha, 'aluno', HOJE);
  const blocos = v.semanaAtual.sessoes.flatMap((s) => s.blocos);
  assert.ok(blocos.length > 0);
  const comAlvo = blocos.filter((b) => b.alvo && b.alvo.ritmoRapido > 0);
  assert.equal(comAlvo.length, blocos.length, 'todo bloco tem alvo de ritmo');
  assert.ok(blocos.every((b) => b.alvo.fcMin > 0 && b.alvo.fcMax > b.alvo.fcMin));
  preparar({ regrasT: { cardio: { zonasAluno: false } } });
  const l2 = await atribuir();
  v = await visao(l2, 'aluno', HOJE);
  assert.equal(v.zonas, null);
  assert.ok(v.semanaAtual.sessoes.flatMap((s) => s.blocos).every((b) => !b.alvo));
  const vp = await visao(l2, 'treinador', HOJE);
  assert.ok(vp.zonas, 'o personal sempre vê as zonas');
});

test('liberação "sistema": a semana avança com o calendário', async () => {
  preparar();
  const linha = await atribuir({ modo: 'sistema' });
  const v = await visao(linha, 'aluno', somar(HOJE, 7 * 5));
  assert.equal(v.semanaAtual.n, 6);
  assert.equal(v.liberacao.aguardando, false);
});

test('liberação "personal": a próxima semana só abre quando o personal libera', async () => {
  const t = preparar();
  const linha = await atribuir({ modo: 'personal' });
  const tarde = somar(HOJE, 14);
  let v = await visao(linha, 'aluno', tarde);
  assert.equal(v.semanaAtual.n, 1);
  assert.equal(v.liberacao.aguardando, true);
  assert.equal(v.liberacao.proxima, 2);
  assert.equal(v.semanas[1].estado, 'aguardando');
  assert.equal(v.semanas[3].estado, 'bloqueada');
  assert.ok(v.proxima && v.proxima.repetida, 'semana segurada e sem treino futuro: o aluno repete um treino da semana atual');
  let r = await chamar(api, 'POST', {}, { acao: 'liberar', alunoId: 'a1', semana: 2 }, treinador());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  v = await visao(t.planos_corrida[0], 'aluno', tarde);
  assert.equal(v.semanaAtual.n, 2);
  r = await chamar(api, 'POST', {}, { acao: 'liberar', alunoId: 'a1', semana: 3 }, treinador());
  v = await visao(t.planos_corrida[0], 'aluno', tarde);
  assert.equal(v.semanaAtual.n, 3);
  assert.equal(v.liberacao.aguardando, false);
  r = await chamar(api, 'POST', {}, { acao: 'liberar', alunoId: 'a1', semana: 99 }, treinador());
  assert.equal(r.status, 400);
});

test('liberação "travas": pico e prova esperam o OK do personal; o resto avança sozinho', async () => {
  const t = preparar();
  const linha = await atribuir({ modo: 'travas' });
  const semanas = linha.plano.semanas;
  const iPico = semanas.findIndex((s, i) => s.tipo === 'pico' && semanas[i - 1].tipo !== 'pico');
  assert.ok(iPico > 1);
  let v = await visao(linha, 'aluno', somar(HOJE, 7 * (iPico - 1)));
  assert.equal(v.liberacao.aguardando, false, 'a semana antes do pico ainda é livre');
  v = await visao(linha, 'aluno', somar(HOJE, 7 * iPico));
  assert.equal(v.liberacao.aguardando, true);
  assert.equal(v.liberacao.motivo, 'pico');
  assert.equal(v.semanaAtual.n, iPico);
  await chamar(api, 'POST', {}, { acao: 'liberar', alunoId: 'a1', semana: iPico + 1 }, treinador());
  v = await visao(t.planos_corrida[0], 'aluno', somar(HOJE, 7 * iPico));
  assert.equal(v.semanaAtual.n, iPico + 1);
  const iProva = semanas.length - 1;
  v = await visao(t.planos_corrida[0], 'aluno', somar(HOJE, 7 * iProva));
  assert.equal(v.liberacao.aguardando, true);
  assert.ok(['pico', 'prova'].includes(v.liberacao.motivo));
});

test('travas: dor na última corrida segura a semana e avisa o personal; liberar destrava', async () => {
  const t = preparar();
  const linha = await atribuir({ modo: 'travas' });
  const dia = somar(HOJE, 8); // terça da semana 2
  await corrida({ data: dia, distanciaKm: 6, duracaoMin: 40, esforco: 5, dor: true }, dia);
  const l = t.planos_corrida[0];
  const v = await visao(l, 'aluno', somar(HOJE, 14));
  assert.equal(v.liberacao.aguardando, true);
  assert.equal(v.liberacao.motivo, 'dor');
  assert.equal(v.semanaAtual.n, 2);
  assert.ok(t.notificacoes.some((n) => n.tipo === 'dor_relatada'), 'avisou a dor');
  await chamar(api, 'POST', {}, { acao: 'liberar', alunoId: 'a1', semana: 3 }, treinador());
  assert.equal((await visao(t.planos_corrida[0], 'aluno', somar(HOJE, 14))).semanaAtual.n, 3);
  void linha;
});

test('registrar corrida: valida os campos, liga ao plano e à semana, e recusa o que não faz sentido', async () => {
  const t = preparar();
  await atribuir();
  const dia = somar(HOJE, 1);
  const c = await corrida({ data: dia, distanciaKm: 5, duracaoMin: 30, esforco: 6, fcMedia: 150 }, dia);
  assert.equal(c.semana, 1);
  assert.ok(c.plano_id);
  assert.equal(t.corridas_registradas.length, 1);
  const ruins = [{ distanciaKm: 0.1, duracaoMin: 30 }, { distanciaKm: 5, duracaoMin: 0.2 }, { distanciaKm: 30, duracaoMin: 20 }, { distanciaKm: 5, duracaoMin: 30, esforco: 11 }, { distanciaKm: 5, duracaoMin: 30, fcMedia: 20 }, { data: somar(dia, 3), distanciaKm: 5, duracaoMin: 30 }, { data: '2020-01-01', distanciaKm: 5, duracaoMin: 30 }];
  for (const ruim of ruins) await assert.rejects(corrida({ data: dia, ...ruim }, dia), (e) => e.status === 400, JSON.stringify(ruim));
  assert.equal(t.corridas_registradas.length, 1);
});

test('importar arquivo: GPX vira corrida, o mesmo arquivo não entra duas vezes e arquivo ruim é recusado', async () => {
  const t = preparar();
  const pontos = [];
  const ini = Date.parse(`${somar(new Date().toISOString().slice(0, 10), -1)}T09:00:00Z`);
  for (let i = 0; i < 340; i += 1) pontos.push(`<trkpt lat="${-23.5 + (i * 15) / 111320}" lon="-46.6"><time>${new Date(ini + i * 5000).toISOString()}</time></trkpt>`);
  const gpx = `<gpx version="1.1"><trk><type>running</type><trkseg>${pontos.join('')}</trkseg></trk></gpx>`;
  const arquivo = Buffer.from(gpx).toString('base64');
  let r = await chamar(api, 'POST', {}, { acao: 'importar', arquivo, nome: 'a.gpx', esforco: 7 }, aluno());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.corrida.origem, 'gpx');
  assert.ok(r.body.corrida.distanciaKm > 5);
  assert.equal(t.corridas_registradas[0].esforco, 7);
  r = await chamar(api, 'POST', {}, { acao: 'importar', arquivo, nome: 'a.gpx' }, aluno());
  assert.equal(r.status, 409);
  r = await chamar(api, 'POST', {}, { acao: 'importar', arquivo: Buffer.from('lixo').toString('base64'), nome: 'a.fit' }, aluno());
  assert.equal(r.status, 400);
  r = await chamar(api, 'POST', {}, { acao: 'importar' }, aluno());
  assert.equal(r.status, 400);
  assert.equal(t.corridas_registradas.length, 1);
});

test('plano vivo (aprovar): dor repetida gera proposta; aprovar reduz só semanas à frente', async () => {
  const t = preparar();
  const linha = await atribuir({ ajuste: 'aprovar', modo: 'sistema' });
  const antes = linha.plano.semanas.map((s) => s.alvoKm);
  await corrida({ data: somar(HOJE, 8), distanciaKm: 6, duracaoMin: 40, esforco: 6, dor: true }, somar(HOJE, 8));
  await corrida({ data: somar(HOJE, 10), distanciaKm: 6, duracaoMin: 40, esforco: 6, dor: true }, somar(HOJE, 10));
  let l = t.planos_corrida[0];
  assert.ok(l.plano.proposta, 'ficou uma proposta esperando o OK');
  assert.equal(l.plano.proposta.tipo, 'reduzir');
  assert.deepEqual(l.plano.semanas.map((s) => s.alvoKm), antes, 'nada mudou sem aprovação');
  assert.ok(t.notificacoes.some((n) => n.tipo === 'semana_aguardando'));
  const semana = l.plano.proposta.semanaDe;
  let r = await chamar(api, 'POST', {}, { acao: 'proposta', alunoId: 'a1', decisao: 'aprovar' }, treinador());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  l = t.planos_corrida[0];
  assert.equal(l.plano.proposta, null);
  assert.ok(l.plano.semanas[semana - 1].alvoKm < antes[semana - 1]);
  assert.deepEqual(l.plano.semanas.slice(0, semana - 1).map((s) => s.alvoKm), antes.slice(0, semana - 1), 'o que já passou não muda');
  assert.equal(l.plano.ajustes.length, 1);
  assert.equal(l.plano.semanas.length, antes.length);
  r = await chamar(api, 'POST', {}, { acao: 'proposta', alunoId: 'a1', decisao: 'aprovar' }, treinador());
  assert.equal(r.status, 404);
});

test('plano vivo: dispensar não pergunta de novo; ajuste automático aplica sozinho', async () => {
  const t = preparar();
  await atribuir({ ajuste: 'aprovar', modo: 'sistema' });
  await corrida({ data: somar(HOJE, 8), distanciaKm: 6, duracaoMin: 40, esforco: 6, dor: true }, somar(HOJE, 8));
  await corrida({ data: somar(HOJE, 10), distanciaKm: 6, duracaoMin: 40, esforco: 6, dor: true }, somar(HOJE, 10));
  await chamar(api, 'POST', {}, { acao: 'proposta', alunoId: 'a1', decisao: 'dispensar' }, treinador());
  assert.equal(t.planos_corrida[0].plano.proposta, null);
  await corrida({ data: somar(HOJE, 11), distanciaKm: 4, duracaoMin: 28, esforco: 5 }, somar(HOJE, 11));
  assert.equal(t.planos_corrida[0].plano.proposta, null, 'a mesma proposta não volta');

  preparar();
  await atribuir({ ajuste: 'automatico', modo: 'sistema' });
  await corrida({ data: somar(HOJE, 8), distanciaKm: 6, duracaoMin: 40, esforco: 6, dor: true }, somar(HOJE, 8));
  await corrida({ data: somar(HOJE, 10), distanciaKm: 6, duracaoMin: 40, esforco: 6, dor: true }, somar(HOJE, 10));
  const l = estado.banco.tabelas.planos_corrida[0];
  assert.equal(l.plano.proposta, null);
  assert.ok(l.plano.ajustes.length >= 1);
  assert.ok(l.plano.ajustes.every((a) => a.origem === 'automatico'));
  assert.ok(l.plano.ajustes.some((a) => a.tipo === 'reduzir'));
});

test('plano vivo: aderência baixa recomeça do que o aluno realmente correu', async () => {
  const t = preparar();
  const linha = await atribuir({ ajuste: 'aprovar', modo: 'sistema' });
  const hoje = somar(HOJE, 8); // semana 2
  await corrida({ data: somar(HOJE, 1), distanciaKm: 4, duracaoMin: 28, esforco: 5 }, hoje); // semana 1: quase nada
  const l = t.planos_corrida[0];
  assert.ok(linha.plano.semanas[0].volumeKm > 15);
  assert.ok(l.plano.proposta, 'sugeriu recomeçar');
  assert.equal(l.plano.proposta.tipo, 'recomecar');
  assert.ok(l.plano.proposta.paraKm < l.plano.proposta.deKm);
});

test('visão do personal: carga, alertas, plano inteiro e "visto" nas corridas', async () => {
  const t = preparar();
  await atribuir({ modo: 'sistema' });
  const dia = somar(HOJE, 1);
  const c = await corrida({ data: dia, distanciaKm: 5, duracaoMin: 30, esforco: 6 }, dia);
  t.revisoes_sessao.push({ id: 'r1', treinador_id: 't1', aluno_id: 'a1', tipo: 'corrida', sessao_id: c.id, como: 'revisado', revisado_em: new Date().toISOString() });
  const v = await visao(t.planos_corrida[0], 'treinador', dia);
  assert.equal(v.plano.semanas.length, 12);
  assert.ok(v.carga && Array.isArray(v.alertas));
  assert.ok(v.historico[0].revisadaEm);
  assert.ok(v.viabilidade.nivel);
});

test('Cooper no plano: os 12 minutos do dia do teste viram resultado e alimentam as zonas', async () => {
  const t = preparar();
  t.corrida_referencia.length = 0;
  const linha = await atribuir({ vamKmh: null }, HOJE);
  const teste = linha.plano.semanas.flatMap((s) => s.sessoes).find((s) => s.tipo === 'teste');
  assert.ok(teste, 'sem VAM o plano começa com o teste de Cooper');
  await corrida({ data: teste.data, distanciaM: 2800, duracaoMin: 12, esforco: 9 }, teste.data);
  const { testes } = await historicoTestes(estado.banco, 'a1');
  assert.ok(testes.some((x) => /Cooper/.test(x.nome)));
});

test('exportar o treino do dia em TCX (treino estruturado para o relógio)', async () => {
  preparar();
  const linha = await atribuir();
  const dia = linha.plano.semanas[0].sessoes[0].data;
  const r = await chamar(api, 'GET', { acao: 'exportar', data: dia }, undefined, aluno());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.match(r.body.tcx, /<Workout Sport="Running">/);
  const sem = await chamar(api, 'GET', { acao: 'exportar', data: '2020-01-01' }, undefined, aluno());
  assert.equal(sem.status, 404);
});

test('configurar: troca o modo de liberação e o ajuste; recusa valor inválido', async () => {
  const t = preparar();
  await atribuir();
  let r = await chamar(api, 'POST', {}, { acao: 'configurar', alunoId: 'a1', modo: 'personal', ajuste: 'automatico' }, treinador());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(t.planos_corrida[0].modo_liberacao, 'personal');
  assert.equal(t.planos_corrida[0].ajuste, 'automatico');
  r = await chamar(api, 'POST', {}, { acao: 'configurar', alunoId: 'a1', modo: 'qualquer' }, treinador());
  assert.equal(r.status, 400);
  r = await chamar(api, 'POST', {}, { acao: 'configurar', alunoId: 'a1' }, treinador());
  assert.equal(r.status, 400);
  r = await chamar(api, 'POST', {}, { acao: 'encerrar', alunoId: 'a1' }, treinador());
  assert.equal(r.body.ativo, false);
  assert.equal(t.planos_corrida[0].status, 'encerrado');
});

test('regras novas: o personal escolhe o padrão de liberação e de ajuste (e abre exceção por aluno)', async () => {
  preparar({ regrasT: { liberacao: { corrida: 'personal' }, corrida: { ajuste: 'automatico', progressao: 5 } }, regrasA: { liberacao: { corrida: 'sistema' } } });
  const linha = await atribuir();
  assert.equal(linha.modo_liberacao, 'sistema', 'a exceção do aluno vale mais que o padrão do personal');
  assert.equal(linha.ajuste, 'automatico');
  assert.equal(linha.plano.parametros.progressao, 5);
});

test('desempenho: km por semana, ritmo e FC, plano cumprido e melhores marcas; aluno vê o dele e personal de fora não vê', async () => {
  preparar();
  let r = await chamar(api, 'GET', { acao: 'desempenho' }, {}, aluno());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.tem, false, 'sem corrida e sem plano: vazio, sem número quebrado');
  assert.equal(r.body.marcas, null);
  assert.equal(r.body.semanas.length, 8);
  await atribuir();
  await corrida({ data: '2026-12-21', distanciaKm: 5, duracaoMin: 30, fcMedia: 150, esforco: 6 }, HOJE);
  await corrida({ data: '2026-12-14', distanciaKm: 10, duracaoMin: 62, fcMedia: 158, esforco: 7 }, HOJE);
  await corrida({ data: '2026-12-16', distanciaKm: 1, duracaoMin: 5 }, HOJE);
  r = await chamar(api, 'GET', { acao: 'desempenho' }, {}, aluno());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const d = r.body;
  assert.equal(d.tem, true);
  assert.equal(d.corridas.length, 3);
  assert.deepEqual(d.corridas.map((c) => c.data), ['2026-12-14', '2026-12-16', '2026-12-21'], 'da mais antiga à mais nova');
  assert.equal(d.semanas[7].inicio, '2026-12-21');
  assert.equal(d.semanas[7].km, 5);
  assert.equal(d.semanas[6].km, 11);
  assert.equal(d.marcas.maiorKm, 10);
  assert.equal(d.marcas.melhorRitmo.segKm, 360, 'a melhor marca ignora corridas de menos de 3 km (5 km em 30 min = 6:00)');
  assert.equal(d.marcas.estimativas.k10, Math.round(1800 * 2 ** 1.06));
  assert.ok(d.plano && d.plano.total === 12 && d.plano.semanaAtual === 1);
  assert.equal(d.plano.semanas[0].feitoKm, 5);
  r = await chamar(api, 'GET', { acao: 'desempenho', alunoId: 'a1' }, {}, treinador());
  assert.equal(r.status, 200);
  r = await chamar(api, 'GET', { acao: 'desempenho', alunoId: 'a1' }, {}, treinador('t2'));
  assert.notEqual(r.status, 200, 'personal de fora não vê');
});
