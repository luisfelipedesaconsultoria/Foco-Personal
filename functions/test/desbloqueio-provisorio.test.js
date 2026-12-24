// Nunca bloquear quem pagou: o aviso "já paguei" libera o treino por 48h até o personal conferir; recusar bloqueia de novo na hora.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const { efetivas, validarDoPersonal, validarDoAluno } = require('../lib/regras');
const { situacaoBloqueio, emProvisorio } = require('../lib/bloqueio');
const pagamentos = require('../api/pagamentos');
const treinosAtribuidos = require('../api/treinos-atribuidos');
const { hojeBR, somarDias } = require('../lib/agenda');

const treinador = () => ({ role: 'treinador', treinadorId: 't1', uid: 'u-t1' });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const HORA = 3600 * 1000;

const atrasada = { id: 'p1', aluno_id: 'a1', referencia: 'Dezembro/2026', status: 'pendente', data: somarDias(hojeBR(), -10), valor: 15000 };

function preparar({ trein = {}, alunoExtra = {}, pagamento = {} } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo', automacoes: {}, regras: {}, tolerancia_atraso_dias: 0, gamificacao: true, push_token: 'tok-t', ...trein }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', push_token: 'tok-a1', regras: {}, ...alunoExtra }],
    pagamentos: [{ ...atrasada, ...pagamento }],
    notificacoes: [], eventos: [], treinos_atribuidos: [], treino_sessoes: [], treino_registros: [], agenda: [], agenda_faltas: [], automacao_envios: [], anamneses: [],
  });
  return estado.banco.tabelas;
}

const agora = () => new Date().toISOString();
const haHoras = (h) => new Date(Date.now() - h * HORA).toISOString();

test('provisório: o aviso libera por 48h, vence depois, e recusar ou aviso antigo não libera', () => {
  const agoraMs = Date.now();
  assert.equal(emProvisorio({ aviso_pagamento_em: haHoras(1) }, agoraMs), true);
  assert.equal(emProvisorio({ aviso_pagamento_em: haHoras(47) }, agoraMs), true);
  assert.equal(emProvisorio({ aviso_pagamento_em: haHoras(49) }, agoraMs), false, 'passou das 48h');
  assert.equal(emProvisorio({ aviso_pagamento_em: null }, agoraMs), false, 'sem aviso não libera');
  assert.equal(emProvisorio({ aviso_pagamento_em: haHoras(1), aviso_recusado_em: haHoras(0) }, agoraMs), false, 'recusado bloqueia na hora');
  assert.equal(emProvisorio({ aviso_pagamento_em: 'lixo' }, agoraMs), false);
});

test('provisório: aluno vencido que avisa treina na hora; o servidor e o app dizem o mesmo', async () => {
  const t = preparar();
  estado.usuario = aluno();
  let r = await chamar(treinosAtribuidos, 'GET', {});
  assert.equal(r.corpo.bloqueado, true, 'antes do aviso está pausado');
  r = await chamar(pagamentos, 'POST', { acao: 'avisar' }, { id: 'p1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.liberado, true);
  assert.ok(Date.parse(r.corpo.liberadoAte) > Date.now() + 47 * HORA && Date.parse(r.corpo.liberadoAte) <= Date.now() + 48 * HORA + 5000);
  assert.ok(t.pagamentos[0].aviso_pagamento_em);
  r = await chamar(treinosAtribuidos, 'GET', {});
  assert.equal(r.corpo.bloqueado, undefined, 'o treino abre');
  r = await chamar(pagamentos, 'GET', {});
  assert.equal(r.corpo.bloqueio.bloqueado, false);
  assert.equal(r.corpo.bloqueio.aguardando, 1);
  assert.equal(r.corpo.bloqueio.provisorio, true);
});

test('provisório: avisar de novo não renova o prazo (vale o primeiro aviso)', async () => {
  const t = preparar({ pagamento: { aviso_pagamento_em: haHoras(60) } });
  estado.usuario = aluno();
  const antes = t.pagamentos[0].aviso_pagamento_em;
  const r = await chamar(pagamentos, 'POST', { acao: 'avisar' }, { id: 'p1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.liberado, false, 'o aviso de 60h atrás já venceu');
  assert.equal(t.pagamentos[0].aviso_pagamento_em, antes, 'o carimbo do primeiro aviso fica');
  const g = await chamar(treinosAtribuidos, 'GET', {});
  assert.equal(g.corpo.bloqueado, true, 'voltou a pausar depois das 48h');
});

test('provisório: o personal recusa e o aluno volta a ser pausado na hora, sem poder liberar de novo', async () => {
  const t = preparar({ pagamento: { aviso_pagamento_em: haHoras(2) } });
  estado.usuario = treinador();
  let r = await chamar(pagamentos, 'POST', { acao: 'recusar' }, { id: 'p1' });
  assert.equal(r.codigo, 200);
  assert.ok(t.pagamentos[0].aviso_recusado_em);
  assert.equal(t.notificacoes.length, 1, 'o aluno é avisado');
  assert.match(t.notificacoes[0].titulo, /não localizado/i);
  estado.usuario = aluno();
  r = await chamar(treinosAtribuidos, 'GET', {});
  assert.equal(r.corpo.bloqueado, true, 'pausa na hora');
  r = await chamar(pagamentos, 'POST', { acao: 'avisar' }, { id: 'p1' });
  assert.equal(r.codigo, 409, 'o aviso recusado não libera de novo');
});

test('provisório: recusar só vale para aviso do aluno de quem recusa, e dar baixa continua o caminho normal', async () => {
  const t = preparar();
  estado.usuario = treinador();
  let r = await chamar(pagamentos, 'POST', { acao: 'recusar' }, { id: 'p1' });
  assert.equal(r.codigo, 404, 'sem aviso do aluno não há o que recusar');
  r = await chamar(pagamentos, 'POST', { acao: 'recusar' }, {});
  assert.equal(r.codigo, 400);
  t.pagamentos[0].aviso_pagamento_em = haHoras(1);
  estado.usuario = { role: 'treinador', treinadorId: 'outro', uid: 'u-o' };
  r = await chamar(pagamentos, 'POST', { acao: 'recusar' }, { id: 'p1' });
  assert.equal(r.codigo, 404, 'cobrança de aluno de outro personal');
  estado.usuario = treinador();
  r = await chamar(pagamentos, 'POST', { acao: 'marcar' }, { id: 'p1', status: 'pago' });
  assert.equal(r.codigo, 200);
  estado.usuario = aluno();
  assert.equal((await chamar(treinosAtribuidos, 'GET', {})).corpo.bloqueado, undefined, 'pago libera de vez');
});

test('provisório: o personal pode desligar (para todos ou só para um aluno)', async () => {
  const comAviso = { aviso_pagamento_em: haHoras(1) };
  preparar({ trein: { regras: { bloqueio: { provisorio: false } } }, pagamento: comAviso });
  let s = await situacaoBloqueio(estado.banco, 'a1');
  assert.equal(s.bloqueado, true, 'desligado para todos: o aviso não libera');
  assert.equal(s.provisorio, false);
  preparar({ trein: { regras: { bloqueio: { provisorio: false } } }, alunoExtra: { regras: { bloqueio: { provisorio: true } } }, pagamento: comAviso });
  s = await situacaoBloqueio(estado.banco, 'a1');
  assert.equal(s.bloqueado, false, 'ligado só para este aluno');
  preparar({ alunoExtra: { regras: { bloqueio: { provisorio: false } } }, pagamento: comAviso });
  assert.equal((await situacaoBloqueio(estado.banco, 'a1')).bloqueado, true, 'desligado só para este aluno');
});

test('provisório: tolerância e bloqueio desligado continuam valendo; a regra é validada', async () => {
  preparar({ trein: { tolerancia_atraso_dias: 30 } });
  assert.equal((await situacaoBloqueio(estado.banco, 'a1')).bloqueado, false, 'dentro da tolerância não bloqueia nem precisa de aviso');
  preparar({ trein: { regras: { bloqueio: { ativo: false } } } });
  const s = await situacaoBloqueio(estado.banco, 'a1');
  assert.deepEqual([s.bloqueado, s.aguardando], [false, 0]);

  assert.equal(efetivas({ regras: {} }, { regras: {} }).bloqueio.provisorio, true, 'vem ligado');
  assert.ok(validarDoPersonal({}, { bloqueio: { provisorio: 'sim' } }).erro);
  assert.ok(validarDoAluno({}, { bloqueio: { provisorio: 'x' } }).erro);
  assert.deepEqual(validarDoPersonal({}, { bloqueio: { provisorio: false } }).valor, { bloqueio: { provisorio: false } });
  assert.deepEqual(validarDoAluno({ bloqueio: { provisorio: false } }, { bloqueio: { provisorio: null } }).valor, {}, 'voltar ao padrão limpa a exceção');
});
