// Regras e combinados (o personal decide o que vale para cada aluno), bloqueio no servidor e falta com reposição.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const { efetivas, validarDoPersonal, validarDoAluno, combinados, automacaoDoAluno } = require('../lib/regras');
const config = require('../api/config-treinador');
const alunosApi = require('../api/alunos');
const me = require('../api/me');
const treinosAtribuidos = require('../api/treinos-atribuidos');
const treinoSessoes = require('../api/treino-sessoes');
const checkin = require('../api/checkin');
const faltas = require('../api/faltas');
const agendaApi = require('../api/agenda');
const alertas = require('../api/alertas');
const { rodarAutomacoes } = require('../jobs/automacoes');
const { hojeBR, somarDias, diaDe } = require('../lib/agenda');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const HORA = 3600 * 1000;
const DIA = 24 * HORA;

function preparar({ trein = {}, alunoExtra = {}, extra = {} } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Personal', plano: 'ativo', automacoes: {}, regras: {}, tolerancia_atraso_dias: 0, gamificacao: true, push_token: 'tok-t', ...trein },
      { id: 't2', nome: 'Outro', plano: 'ativo', automacoes: {}, regras: {}, tolerancia_atraso_dias: 0 },
    ],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', push_token: 'tok-a1', regras: {}, ...alunoExtra },
      { id: 'a2', treinador_id: 't1', nome: 'Bruno Lima', status: 'ativo', regras: {} },
      { id: 'x1', treinador_id: 't2', nome: 'De outro personal', status: 'ativo', regras: {} },
    ],
    pagamentos: [], notificacoes: [], eventos: [], treinos_atribuidos: [], treino_sessoes: [], treino_registros: [], agenda: [], agenda_faltas: [], automacao_envios: [], anamneses: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

// ---------- o que vale para cada aluno ----------

test('regras: sem escolha vale o padrão do app; o aluno pode ter exceção; sem exceção segue o personal', () => {
  const ef = efetivas({ regras: {}, tolerancia_atraso_dias: 3, gamificacao: true }, { regras: {} });
  assert.deepEqual(ef.bloqueio, { ativo: true, toleranciaDias: 3, provisorio: true }, 'bloqueio já valia: continua ligado, com a tolerância do personal e a liberação provisória ligada');
  assert.equal(ef.falta.ativo, false, 'falta e reposição é função nova: vem desligada');
  assert.deepEqual([ef.falta.avisoHoras, ef.falta.reporDias, ef.falta.semAviso], [12, 14, 'perde']);

  const personal = { regras: { bloqueio: { ativo: false }, falta: { ativo: true, avisoHoras: 24, reporDias: 30, semAviso: 'repoe' } }, tolerancia_atraso_dias: 0, gamificacao: false };
  const seguindo = efetivas(personal, { regras: {} });
  assert.equal(seguindo.bloqueio.ativo, false);
  assert.deepEqual(seguindo.falta, { ativo: true, avisoHoras: 24, reporDias: 30, semAviso: 'repoe' });
  assert.equal(seguindo.gamificacao, false);

  const excecao = efetivas(personal, { regras: { bloqueio: { ativo: true, toleranciaDias: 7 }, falta: { avisoHoras: 2 }, gamificacao: true } });
  assert.deepEqual(excecao.bloqueio, { ativo: true, toleranciaDias: 7, provisorio: true });
  assert.deepEqual(excecao.falta, { ativo: true, avisoHoras: 2, reporDias: 30, semAviso: 'repoe' }, 'o que não tem exceção continua o do personal');
  assert.equal(excecao.gamificacao, true);
  assert.deepEqual(excecao.personalizado, { bloqueio: true, falta: true, gamificacao: true, automacoes: [], atencao: false, cuidado: false, aceite: false, guarda: false, treino: false, aula: false, cadastro: false, agenda: false, saude: false, carga: false, testes: false, cardio: false, cobranca: false, assistente: false, movimento: false, revisao: false, liberacao: false, corrida: false });
  assert.equal(efetivas(personal, { regras: {} }).personalizado.falta, false);

  // valores inválidos guardados no banco são ignorados, nunca quebram
  const sujo = efetivas({ regras: { falta: { ativo: 'sim', avisoHoras: 5 } }, tolerancia_atraso_dias: 0 }, { regras: { bloqueio: { toleranciaDias: 99 } } });
  assert.equal(sujo.falta.ativo, false);
  assert.equal(sujo.falta.avisoHoras, 12);
  assert.equal(sujo.bloqueio.toleranciaDias, 0);
  assert.equal(efetivas(null, null).bloqueio.ativo, true);
});

test('regras: validação do personal e do aluno', () => {
  assert.ok(validarDoPersonal({}, { bloqueio: { ativo: 'sim' } }).erro);
  assert.ok(validarDoPersonal({}, { falta: { avisoHoras: 5 } }).erro);
  assert.ok(validarDoPersonal({}, { falta: { reporDias: 10 } }).erro);
  assert.ok(validarDoPersonal({}, { falta: { semAviso: 'talvez' } }).erro);
  assert.ok(validarDoPersonal({}, { falta: { ativo: null } }).erro, 'o personal não "limpa" o padrão');
  const p = validarDoPersonal({ bloqueio: { ativo: true } }, { falta: { ativo: true, avisoHoras: 24 } }).valor;
  assert.deepEqual(p, { bloqueio: { ativo: true }, falta: { ativo: true, avisoHoras: 24 } });

  assert.ok(validarDoAluno({}, { bloqueio: { toleranciaDias: 40 } }).erro);
  assert.ok(validarDoAluno({}, { bloqueio: { ativo: 'x' } }).erro);
  assert.ok(validarDoAluno({}, { automacoes: { inventada: true } }).erro);
  assert.ok(validarDoAluno({}, { automacoes: { t_dor: false } }).erro, 'avisos do próprio personal não são por aluno');
  assert.ok(validarDoAluno({}, { gamificacao: 'sim' }).erro);
  let v = validarDoAluno({}, { bloqueio: { ativo: false }, falta: { ativo: true, reporDias: 7 }, automacoes: { treino: true, resumo: false }, gamificacao: false }).valor;
  assert.deepEqual(v, { bloqueio: { ativo: false }, falta: { ativo: true, reporDias: 7 }, automacoes: { treino: true, resumo: false }, gamificacao: false });
  // null devolve a regra ao padrão do personal e não deixa rastro
  v = validarDoAluno(v, { bloqueio: { ativo: null }, falta: { ativo: null, reporDias: null }, automacoes: { treino: null }, gamificacao: null }).valor;
  assert.deepEqual(v, { automacoes: { resumo: false } });
  assert.deepEqual(validarDoAluno(v, { restaurar: true }).valor, {});
  assert.equal(automacaoDoAluno({ regras: { automacoes: { treino: true } } }, 'treino', false), true);
  assert.equal(automacaoDoAluno({ regras: {} }, 'treino', false), false, 'sem exceção vale o que o personal escolheu');
});

test('combinados: o aluno só lê o que está valendo para ele', () => {
  const lista = (t, a) => combinados(efetivas(t, a));
  assert.deepEqual(lista({ regras: {}, tolerancia_atraso_dias: 0 }, { regras: {} }).map((c) => c.id), ['bloqueio']);
  assert.deepEqual(lista({ regras: { bloqueio: { ativo: false } } }, { regras: {} }), []);
  const todos = lista({ regras: { falta: { ativo: true, avisoHoras: 24, reporDias: 14 } }, tolerancia_atraso_dias: 3 }, { regras: {} });
  assert.deepEqual(todos.map((c) => c.id), ['bloqueio', 'falta']);
  assert.match(todos[0].texto, /3 dias de tolerância/);
  assert.match(todos[1].texto, /1 dia antes/);
  assert.match(todos[1].texto, /14 dias/);
  assert.match(lista({ regras: { falta: { ativo: true, avisoHoras: 0, semAviso: 'repoe' } } }, { regras: {} })[1].texto, /antes do horário marcado.*combina uma reposição/s);
});

// ---------- o personal escolhe (padrão dele e exceção por aluno) ----------

test('config do personal: salva o padrão de regras, valida e só o personal mexe', async () => {
  const t = preparar();
  estado.usuario = treinador();
  let r = await chamar(config, 'POST', {}, { regras: { falta: { ativo: true, avisoHoras: 24 }, bloqueio: { ativo: false } } });
  assert.equal(r.codigo, 200);
  assert.deepEqual(t.treinadores[0].regras, { falta: { ativo: true, avisoHoras: 24 }, bloqueio: { ativo: false } });
  r = await chamar(config, 'POST', {}, { regras: { falta: { reporDias: 5 } } });
  assert.equal(r.codigo, 400);
  assert.equal(t.treinadores[0].regras.falta.avisoHoras, 24, 'regra inválida não altera nada');
  r = await chamar(config, 'POST', {}, { regras: { falta: { reporDias: 30 } } });
  assert.deepEqual(t.treinadores[0].regras.falta, { ativo: true, avisoHoras: 24, reporDias: 30 }, 'junta com o que já estava');
  estado.usuario = aluno();
  assert.equal((await chamar(config, 'POST', {}, { regras: { falta: { ativo: true } } })).codigo, 403);
});

test('regras por aluno: exceção, volta ao padrão, e só para aluno do próprio personal', async () => {
  const t = preparar({ trein: { regras: { falta: { ativo: true } } } });
  estado.usuario = treinador();
  let r = await chamar(alunosApi, 'POST', { acao: 'regras' }, { alunoId: 'a1', bloqueio: { ativo: false }, falta: { ativo: false }, automacoes: { treino: true } });
  assert.equal(r.codigo, 200);
  assert.deepEqual(t.alunos[0].regras, { bloqueio: { ativo: false }, falta: { ativo: false }, automacoes: { treino: true } });
  assert.equal(r.corpo.efetivas.falta.ativo, false, 'a exceção vence o padrão do personal');
  assert.equal(r.corpo.efetivas.bloqueio.ativo, false);
  assert.deepEqual(r.corpo.combinados, [], 'sem bloqueio e sem falta: nada a combinar');

  r = await chamar(alunosApi, 'GET', {});
  const a1 = r.corpo.alunos.find((a) => a.id === 'a1');
  const a2 = r.corpo.alunos.find((a) => a.id === 'a2');
  assert.equal(a1.regras.efetivas.falta.ativo, false);
  assert.equal(a2.regras.efetivas.falta.ativo, true, 'quem não tem exceção segue o padrão');
  assert.deepEqual(a2.regras.proprias, {});

  r = await chamar(alunosApi, 'POST', { acao: 'regras' }, { alunoId: 'a1', falta: { ativo: null }, bloqueio: { ativo: null } });
  assert.equal(r.corpo.efetivas.falta.ativo, true);
  assert.deepEqual(t.alunos[0].regras, { automacoes: { treino: true } });
  r = await chamar(alunosApi, 'POST', { acao: 'regras' }, { alunoId: 'a1', restaurar: true });
  assert.deepEqual(t.alunos[0].regras, {});

  assert.equal((await chamar(alunosApi, 'POST', { acao: 'regras' }, { alunoId: 'x1', falta: { ativo: true } })).codigo, 404, 'aluno de outro personal');
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'regras' }, { alunoId: 'a1', falta: { reporDias: 3 } })).codigo, 400);
  estado.usuario = aluno();
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'regras' }, { alunoId: 'a1', falta: { ativo: true } })).codigo, 403);
});

test('perfil do aluno traz as regras que valem para ele e o texto do combinado', async () => {
  preparar({ trein: { regras: { falta: { ativo: true, reporDias: 7 } }, tolerancia_atraso_dias: 3 }, alunoExtra: { regras: { bloqueio: { toleranciaDias: 10 } } } });
  estado.usuario = aluno();
  const r = await chamar(me, 'GET', {});
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.aluno.toleranciaAtrasoDias, 10, 'a tolerância do aluno vence a do personal');
  assert.equal(r.corpo.aluno.regras.falta.ativo, true);
  assert.equal(r.corpo.aluno.regras.falta.reporDias, 7);
  assert.deepEqual(r.corpo.aluno.combinados.map((c) => c.id), ['bloqueio', 'falta']);
  estado.usuario = treinador();
  const rt = await chamar(me, 'GET', {});
  assert.equal(rt.corpo.treinador.regras.bloqueio.toleranciaDias, 3);
});

// ---------- bloqueio no servidor ----------

const atraso = { id: 'p1', aluno_id: 'a1', referencia: 'Dezembro/2026', status: 'pendente', data: '2026-01-10', valor: 15000 };

test('bloqueio: mensalidade vencida pausa o treino no servidor (leitura vazia, gravação 402)', async () => {
  preparar({ extra: { pagamentos: [atraso] } });
  estado.usuario = aluno();
  let r = await chamar(treinosAtribuidos, 'GET', {});
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.bloqueado, true);
  assert.equal(r.corpo.treino, null);
  r = await chamar(treinosAtribuidos, 'GET', { acao: 'historico' });
  assert.equal(r.corpo.bloqueado, true);
  r = await chamar(treinosAtribuidos, 'POST', { acao: 'reiniciar' }, {});
  assert.equal(r.codigo, 402);
  r = await chamar(treinoSessoes, 'POST', { acao: 'iniciar' }, {});
  assert.equal(r.codigo, 402);
  r = await chamar(checkin, 'POST', {}, { adesao: 3, energia: 3, satisfacao: 3 });
  assert.equal(r.codigo, 402);
  assert.match(r.corpo.error, /mensalidade em atraso/);
});

test('bloqueio: tolerância, cobrança em dia e o desligar do personal (geral ou só para um aluno)', async () => {
  const futuro = { ...atraso, data: somarDias(hojeBR(), 3) };
  const casos = [
    ['cobrança ainda não venceu', { extra: { pagamentos: [futuro] } }, false],
    ['paga não bloqueia', { extra: { pagamentos: [{ ...atraso, status: 'pago' }] } }, false],
    ['dentro da tolerância do personal', { trein: { tolerancia_atraso_dias: 7 }, extra: { pagamentos: [{ ...atraso, data: somarDias(hojeBR(), -3) }] } }, false],
    ['passou da tolerância', { trein: { tolerancia_atraso_dias: 2 }, extra: { pagamentos: [{ ...atraso, data: somarDias(hojeBR(), -3) }] } }, true],
    ['tolerância própria do aluno vence', { trein: { tolerancia_atraso_dias: 0 }, alunoExtra: { regras: { bloqueio: { toleranciaDias: 10 } } }, extra: { pagamentos: [{ ...atraso, data: somarDias(hojeBR(), -3) }] } }, false],
    ['personal desligou o bloqueio para todos', { trein: { regras: { bloqueio: { ativo: false } } }, extra: { pagamentos: [atraso] } }, false],
    ['personal desligou só para este aluno', { alunoExtra: { regras: { bloqueio: { ativo: false } } }, extra: { pagamentos: [atraso] } }, false],
    ['desligado para todos, mas ligado só para este aluno', { trein: { regras: { bloqueio: { ativo: false } } }, alunoExtra: { regras: { bloqueio: { ativo: true } } }, extra: { pagamentos: [atraso] } }, true],
  ];
  for (const [nome, cfg, bloqueado] of casos) {
    preparar(cfg);
    estado.usuario = aluno();
    const r = await chamar(treinosAtribuidos, 'GET', {});
    assert.equal(r.corpo.bloqueado === true, bloqueado, nome);
  }
});

test('bloqueio: o personal em atendimento presencial nunca é barrado, e a cobrança de outro aluno não pesa', async () => {
  preparar({ extra: { pagamentos: [atraso] } });
  estado.usuario = treinador();
  const r = await chamar(treinosAtribuidos, 'GET', {}, {}, { 'x-aluno-id': 'a1' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.bloqueado, undefined);
  estado.usuario = aluno('a2');
  const r2 = await chamar(treinosAtribuidos, 'GET', {});
  assert.equal(r2.corpo.bloqueado, undefined, 'a2 não deve nada');
});

// ---------- avisos automáticos por aluno ----------

test('avisos automáticos: o personal liga ou desliga cada um só para um aluno', async () => {
  const dia = '2026-12-10';
  const pend = (aluno_id) => ({ id: `p-${aluno_id}`, aluno_id, referencia: 'Dez', status: 'pendente', data: dia, valor: 10000 });
  const rodar = () => rodarAutomacoes({ supabase: estado.banco, agora: Date.parse(`${dia}T12:00:00Z`) });

  preparar({ alunoExtra: { push_token: 'tok-a1' }, extra: { pagamentos: [pend('a1'), pend('a2')] } });
  estado.banco.tabelas.alunos[1].push_token = 'tok-a2';
  let total = await rodar();
  assert.equal(total.lembretesPagamento, 2, 'padrão do personal: lembra os dois');

  preparar({ alunoExtra: { push_token: 'tok-a1', regras: { automacoes: { pagamento: false } } }, extra: { pagamentos: [pend('a1'), pend('a2')] } });
  estado.banco.tabelas.alunos[1].push_token = 'tok-a2';
  total = await rodar();
  assert.equal(total.lembretesPagamento, 1, 'desligado só para a1');
  assert.equal(estado.banco.tabelas.automacao_envios[0].aluno_id, 'a2');

  preparar({ trein: { automacoes: { pagamento: { ativo: false } } }, alunoExtra: { push_token: 'tok-a1', regras: { automacoes: { pagamento: true } } }, extra: { pagamentos: [pend('a1'), pend('a2')] } });
  estado.banco.tabelas.alunos[1].push_token = 'tok-a2';
  total = await rodar();
  assert.equal(total.lembretesPagamento, 1, 'desligado para todos, ligado só para a1');
  assert.equal(estado.banco.tabelas.automacao_envios[0].aluno_id, 'a1');
});

// ---------- falta e reposição ----------

const REGRA_FALTA = { falta: { ativo: true, avisoHoras: 24, reporDias: 14, semAviso: 'perde' } };
const aulaEm = (ms, extra = {}) => ({ id: 'g1', treinador_id: 't1', aluno_id: 'a1', titulo: 'Treino de pernas', inicio: new Date(Date.now() + ms).toISOString(), duracao_min: 60, repete: 'nenhuma', status: 'agendado', ...extra });

test('falta: o aluno avisa a tempo e ganha reposição com prazo; o personal é avisado', async () => {
  const t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(3 * DIA)] } });
  estado.usuario = aluno();
  const quando = t.agenda[0].inicio;
  const r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: quando, motivo: 'Viagem a trabalho' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.tipo, 'avisada');
  assert.equal(r.corpo.reposicaoAte, somarDias(diaDe(quando), 14));
  assert.equal(t.agenda_faltas.length, 1);
  assert.equal(t.agenda_faltas[0].origem, 'aluno');
  const aviso = t.notificacoes.find((n) => n.tipo === 'aluno_faltou');
  assert.ok(aviso, 'o personal recebe o aviso no sino');
  assert.match(aviso.corpo, /Viagem a trabalho/);
  assert.ok(arquivos.pushes.some((p) => p.token === 'tok-t'), 'e no celular');

  // mesma aula duas vezes: recusa
  assert.equal((await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: quando })).codigo, 409);
});

test('falta: aviso em cima da hora perde a aula (ou o personal ainda deixa repor, se escolheu assim)', async () => {
  let t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(2 * HORA)] } });
  estado.usuario = aluno();
  let r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.corpo.tipo, 'sem_aviso');
  assert.equal(r.corpo.reposicaoAte, null);
  assert.equal(t.agenda_faltas[0].reposicao_ate, null);

  t = preparar({ trein: { regras: { falta: { ...REGRA_FALTA.falta, semAviso: 'repoe' } } }, extra: { agenda: [aulaEm(2 * HORA)] } });
  estado.usuario = aluno();
  r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.corpo.tipo, 'sem_aviso');
  assert.ok(r.corpo.reposicaoAte, 'aviso tarde, mas o personal escolheu deixar repor');
});

test('falta: só vale se o personal ligou para o aluno; a exceção do aluno manda mais que o padrão', async () => {
  let t = preparar({ extra: { agenda: [aulaEm(3 * DIA)] } });
  estado.usuario = aluno();
  let r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.codigo, 403, 'padrão do app: desligado');
  assert.equal(t.agenda_faltas.length, 0);

  t = preparar({ trein: { regras: REGRA_FALTA }, alunoExtra: { regras: { falta: { ativo: false } } }, extra: { agenda: [aulaEm(3 * DIA)] } });
  estado.usuario = aluno();
  r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.codigo, 403, 'ligado para todos, desligado só para ele');

  t = preparar({ alunoExtra: { regras: { falta: { ativo: true, avisoHoras: 2, reporDias: 7 } } }, extra: { agenda: [aulaEm(5 * HORA)] } });
  estado.usuario = aluno();
  r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.codigo, 200, 'desligado para todos, ligado só para ele, com regra própria');
  assert.equal(r.corpo.tipo, 'avisada');
  assert.equal(r.corpo.reposicaoAte, somarDias(diaDe(t.agenda[0].inicio), 7));
});

test('falta: validações (horário inventado, já passou, aula de outro aluno, série semanal)', async () => {
  const t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(3 * DIA), aulaEm(-2 * HORA, { id: 'g2' }), aulaEm(DIA, { id: 'g3', aluno_id: 'a2' }), aulaEm(3 * DIA, { id: 'g4', repete: 'semanal' })] } });
  estado.usuario = aluno();
  const post = (corpo) => chamar(faltas, 'POST', { acao: 'faltar' }, corpo);
  assert.equal((await post({ agendaId: 'g1', ocorrencia: new Date(Date.now() + 4 * DIA).toISOString() })).codigo, 400, 'horário que não existe');
  assert.equal((await post({ agendaId: 'g1', ocorrencia: 'amanhã' })).codigo, 400);
  assert.equal((await post({ agendaId: 'g2', ocorrencia: t.agenda[1].inicio })).codigo, 400, 'já passou');
  assert.equal((await post({ agendaId: 'g3', ocorrencia: t.agenda[2].inicio })).codigo, 404, 'aula de outro aluno');
  assert.equal((await post({ agendaId: '../x', ocorrencia: t.agenda[0].inicio })).codigo, 400);
  assert.equal(t.agenda_faltas.length, 0);
  // série: a terceira semana existe, o meio da semana não
  const base = Date.parse(t.agenda[3].inicio);
  assert.equal((await post({ agendaId: 'g4', ocorrencia: new Date(base + 2 * DIA).toISOString() })).codigo, 400);
  const ok = await post({ agendaId: 'g4', ocorrencia: new Date(base + 14 * DIA).toISOString() });
  assert.equal(ok.codigo, 200);
  assert.equal(ok.corpo.tipo, 'avisada');
  // só a ocorrência avisada fica de fora; as outras semanas continuam
  assert.equal(t.agenda_faltas.length, 1);
});

test('falta: o personal registra, dá ou tira a reposição, marca e desfaz', async () => {
  const t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(-3 * HORA)] } });
  estado.usuario = treinador();
  const quando = t.agenda[0].inicio;
  let r = await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'g1', ocorrencia: quando });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.tipo, 'sem_aviso', 'quem não apareceu conta como falta sem aviso');
  assert.equal(r.corpo.reposicaoAte, null);
  assert.equal(t.agenda_faltas[0].origem, 'treinador');
  assert.equal((await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'g1', ocorrencia: quando })).codigo, 409);
  const id = t.agenda_faltas[0].id;

  // o personal perdoa: vira reposição
  r = await chamar(faltas, 'POST', { acao: 'ajustar' }, { id, reposicao: true });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.reposicaoAte, somarDias(diaDe(quando), 14));
  // repor dentro do prazo
  const inicioRep = new Date(Date.now() + 2 * DIA).toISOString();
  r = await chamar(faltas, 'POST', { acao: 'repor' }, { id, inicio: inicioRep, duracaoMin: 45 });
  assert.equal(r.codigo, 200);
  const rep = t.agenda.find((a) => a.id === r.corpo.agendaId);
  assert.equal(rep.titulo, 'Reposição · Treino de pernas');
  assert.equal(rep.aluno_id, 'a1');
  assert.equal(rep.duracao_min, 45);
  assert.equal(t.agenda_faltas[0].reposicao_agenda_id, rep.id);
  assert.ok(t.notificacoes.some((n) => n.titulo === 'Reposição marcada' && n.aluno_id === 'a1'), 'o aluno é avisado');
  assert.equal((await chamar(faltas, 'POST', { acao: 'repor' }, { id, inicio: inicioRep })).codigo, 409, 'já reposta');
  assert.equal((await chamar(faltas, 'POST', { acao: 'ajustar' }, { id, reposicao: false })).codigo, 409);

  r = await chamar(faltas, 'POST', { acao: 'desfazer' }, { id });
  assert.equal(r.codigo, 200);
  assert.equal(t.agenda_faltas.length, 0);
});

test('falta: reposição fora do prazo pede confirmação; sem direito não marca; outro personal não mexe', async () => {
  const t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(-3 * HORA)] } });
  estado.usuario = treinador();
  await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio, tipo: 'avisada' });
  const id = t.agenda_faltas[0].id;
  const longe = new Date(Date.now() + 40 * DIA).toISOString();
  let r = await chamar(faltas, 'POST', { acao: 'repor' }, { id, inicio: longe });
  assert.equal(r.codigo, 400);
  assert.match(r.corpo.error, /prazo da reposição/);
  r = await chamar(faltas, 'POST', { acao: 'repor' }, { id, inicio: longe, forcar: true });
  assert.equal(r.codigo, 200, 'o personal decide: confirmando, marca mesmo fora do prazo');
  assert.equal((await chamar(faltas, 'POST', { acao: 'repor' }, { id, inicio: new Date(Date.now() - HORA).toISOString() })).codigo, 409);

  // sem direito à reposição
  const t2 = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(-3 * HORA)] } });
  estado.usuario = treinador();
  await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'g1', ocorrencia: t2.agenda[0].inicio });
  const id2 = t2.agenda_faltas[0].id;
  r = await chamar(faltas, 'POST', { acao: 'repor' }, { id: id2, inicio: new Date(Date.now() + DIA).toISOString() });
  assert.equal(r.codigo, 400);
  estado.usuario = treinador('t2');
  assert.equal((await chamar(faltas, 'POST', { acao: 'ajustar' }, { id: id2, reposicao: true })).codigo, 404, 'outro personal');
  assert.equal((await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'g1', ocorrencia: t2.agenda[0].inicio })).codigo, 404);
  estado.usuario = aluno();
  assert.equal((await chamar(faltas, 'POST', { acao: 'ajustar' }, { id: id2, reposicao: true })).codigo, 403);
  assert.equal((await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'g1', ocorrencia: t2.agenda[0].inicio })).codigo, 403);
});

test('falta: o personal só registra falta de quem usa a regra', async () => {
  const t = preparar({ extra: { agenda: [aulaEm(-3 * HORA)] } });
  estado.usuario = treinador();
  const r = await chamar(faltas, 'POST', { acao: 'registrar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio });
  assert.equal(r.codigo, 403);
  assert.match(r.corpo.error, /Combinados/);
});

test('falta: lista do aluno e do personal, estados e destaque no calendário e em Atenção', async () => {
  const t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(3 * DIA), aulaEm(4 * DIA, { id: 'g5', aluno_id: 'a2', titulo: 'Aula do Bruno' })] } });
  estado.usuario = aluno();
  await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: t.agenda[0].inicio });
  let r = await chamar(faltas, 'GET', {});
  assert.equal(r.corpo.faltas.length, 1);
  assert.equal(r.corpo.faltas[0].estado, 'aberta');
  assert.equal(r.corpo.faltas[0].titulo, 'Treino de pernas');
  assert.equal(r.corpo.abertas, 1);

  // o personal vê as dos alunos dele; o outro aluno não vê as de a1
  estado.usuario = aluno('a2');
  assert.equal((await chamar(faltas, 'GET', {})).corpo.faltas.length, 0);
  estado.usuario = treinador();
  r = await chamar(faltas, 'GET', {});
  assert.equal(r.corpo.faltas[0].alunoNome, 'Rebeca Vaz');
  estado.usuario = treinador('t2');
  assert.equal((await chamar(faltas, 'GET', {})).corpo.faltas.length, 0);

  // calendário: a aula aparece marcada como desmarcada, com o prazo
  estado.usuario = treinador();
  const dia = diaDe(t.agenda[0].inicio);
  const cal = await chamar(agendaApi, 'GET', { de: dia, ate: dia });
  const ev = cal.corpo.eventos.find((e) => e.agendaId === 'g1');
  assert.equal(ev.falta.marca, 'desmarcou');
  assert.equal(ev.falta.estado, 'aberta');
  assert.match(ev.detalhe, /aluno desmarcou/);
  assert.match(ev.detalhe, /repor até/);
  estado.usuario = aluno();
  const calAluno = await chamar(agendaApi, 'GET', { de: dia, ate: dia });
  assert.equal(calAluno.corpo.eventos.find((e) => e.agendaId === 'g1').falta.estado, 'aberta');

  // Atenção: reposição em aberto vira alerta com o prazo
  estado.usuario = treinador();
  const al = await chamar(alertas, 'GET', {});
  const rep = al.corpo.alertas.find((a) => a.tipo === 'reposicao');
  assert.ok(rep);
  assert.equal(rep.alunoId, 'a1');
  assert.equal(rep.creditos, 1);
  assert.ok(rep.dias > 10 && rep.dias <= 17);

  // depois de marcar a reposição, deixa de ser alerta
  t.agenda_faltas[0].reposicao_agenda_id = 'rep-1';
  assert.equal((await chamar(alertas, 'GET', {})).corpo.alertas.some((a) => a.tipo === 'reposicao'), false);
  // dispensada também não
  t.agenda_faltas[0].reposicao_agenda_id = null;
  t.agenda_faltas[0].dispensada = true;
  assert.equal((await chamar(alertas, 'GET', {})).corpo.alertas.some((a) => a.tipo === 'reposicao'), false);
});

// ---------- remarcação: o aluno sugere horários, o personal aceita um ----------

test('remarcação: o aluno sugere até 2 horários ao avisar; o personal aceita um e a reposição fica marcada', async () => {
  const t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(3 * DIA)] } });
  estado.usuario = aluno();
  const quando = t.agenda[0].inicio;
  const s1 = new Date(Date.now() + 4 * DIA).toISOString();
  const s2 = new Date(Date.now() + 5 * DIA).toISOString();
  const r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: quando, sugestoes: [s2, s1] });
  assert.equal(r.codigo, 200);
  assert.deepEqual(t.agenda_faltas[0].sugestoes, [s1, s2].map((s) => new Date(s).toISOString()), 'em ordem');
  assert.match(t.notificacoes.find((n) => n.tipo === 'aluno_faltou').corpo, /Sugere /, 'o aviso ao personal já traz os horários');

  estado.usuario = treinador();
  const lista = await chamar(faltas, 'GET', {});
  assert.deepEqual(lista.corpo.faltas[0].sugestoes, [s1, s2].map((s) => new Date(s).toISOString()));

  const aceite = await chamar(faltas, 'POST', { acao: 'repor' }, { id: t.agenda_faltas[0].id, inicio: s1 });
  assert.equal(aceite.codigo, 200);
  assert.equal(t.agenda.length, 2, 'a reposição entra na agenda');
  assert.equal(t.agenda_faltas[0].reposicao_agenda_id, aceite.corpo.agendaId);
});

test('remarcação: horários sugeridos inválidos são recusados e o aluno sem sugestão continua funcionando', async () => {
  const t = preparar({ trein: { regras: REGRA_FALTA }, extra: { agenda: [aulaEm(3 * DIA)] } });
  estado.usuario = aluno();
  const quando = t.agenda[0].inicio;
  const futuro = (d) => new Date(Date.now() + d * DIA).toISOString();
  for (const ruim of [[futuro(4), futuro(5), futuro(6)], [new Date(Date.now() - HORA).toISOString()], [futuro(90)], ['amanhã'], 'qui 18h']) {
    const r = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: quando, sugestoes: ruim });
    assert.equal(r.codigo, 400, JSON.stringify(ruim));
  }
  assert.equal(t.agenda_faltas.length, 0, 'nada foi gravado');
  const ok = await chamar(faltas, 'POST', { acao: 'faltar' }, { agendaId: 'g1', ocorrencia: quando });
  assert.equal(ok.codigo, 200);
  assert.equal(t.agenda_faltas[0].sugestoes, undefined, 'sem sugestão, a coluna nem é tocada');
});

test('meta de peso: o personal define, o aluno recebe e valores absurdos são recusados', async () => {
  preparar();
  estado.usuario = treinador();
  for (const ruim of [10, 500, 'abc']) {
    const r = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', metaPesoKg: ruim });
    assert.equal(r.codigo, 400, String(ruim));
  }
  const ok = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', metaPesoKg: '62,5' });
  assert.equal(ok.codigo, 200);
  assert.equal(estado.banco.tabelas.alunos[0].meta_peso_kg, 62.5);
  const limpa = await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', metaPesoKg: '' });
  assert.equal(limpa.codigo, 200);
  assert.equal(estado.banco.tabelas.alunos[0].meta_peso_kg, null);
});

test('vender (aula avulsa e pacote): padrão ligado, o personal desliga e o aluno não tem exceção própria', () => {
  assert.equal(efetivas({ regras: {} }, null).vendas.ativo, true, 'padrão ligado');
  const desligado = validarDoPersonal({}, { vendas: { ativo: false } });
  assert.deepEqual(desligado.valor.vendas, { ativo: false });
  assert.equal(efetivas({ regras: desligado.valor }, null).vendas.ativo, false);
  assert.ok(validarDoPersonal({}, { vendas: { ativo: 'talvez' } }).erro, 'só aceita ligado ou desligado');
  // Venda é do negócio do personal: uma exceção gravada no aluno não vale.
  assert.equal(validarDoAluno({}, { vendas: { ativo: false } }).valor.vendas, undefined);
  assert.equal(efetivas({ regras: {} }, { regras: { vendas: { ativo: false } } }).vendas.ativo, true);
});
