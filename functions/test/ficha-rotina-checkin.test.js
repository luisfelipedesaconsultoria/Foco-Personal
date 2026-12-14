// Data de nascimento (idade e FC máxima automáticas), rotina de treino na agenda, check-in com dieta e álcool, e o aviso de
// mensagem que leva ao botão Mensagens do perfil do aluno.
//   cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const alunos = require('../api/alunos');
const convidar = require('../api/invite-student');
const mensagens = require('../api/mensagens');
const checkinMensal = require('../api/checkin');
const { idadeDe, fcMaxPorIdade, idadeAtual, fcMaxDoAluno, dataDeNascimento } = require('../lib/idade');
const { validarRotina, proximaOcorrencia, diaEHora } = require('../lib/rotina');
const { sanitizarCheckin } = require('../lib/sessoes');
const { validarCadastro } = require('../lib/cadastro-aluno');
const { destinoPadrao } = require('../lib/destinos');

const treinador = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };
const hoje = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
const anosAtras = (n, dias = 0) => {
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - n);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

function preparar(extra = {}) {
  estado.contas = { 'u-t1': { uid: 'u-t1', email: 'ana@x.com', customClaims: {}, providerData: [] } };
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Ana Personal', email: 'ana@x.com', plano: 'ativo', firebase_uid: 'u-t1', regras: {} }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana Souza', status: 'ativo', tipo: 'presencial', regras: {}, idade: 40 }],
    agenda: [], mensagens: [], notificacoes: [], periodos: [], eventos: [], anamneses: [], convites_aluno: [], interessados: [], tentativas_codigo: [],
    ...extra,
  });
  estado.usuario = treinador;
  return estado.banco.tabelas;
}
const atualizar = (body) => chamar(alunos, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', ...body });
const lista = async () => (await chamar(alunos, 'GET')).corpo.alunos;

// ---------------- idade e FC máxima ----------------

test('a idade sai da data de nascimento e muda no aniversário', () => {
  assert.equal(idadeDe('1990-06-15', '2026-06-14'), 35);
  assert.equal(idadeDe('1990-06-15', '2026-06-15'), 36);
  assert.equal(idadeDe('2000-02-29', '2026-02-28'), 25);
  assert.equal(idadeDe('2000-02-29', '2026-03-01'), 26);
});

test('data inválida, futura ou antiga demais não vale', () => {
  assert.equal(dataDeNascimento('2999-01-01'), null);
  assert.equal(dataDeNascimento('1900-01-01'), null);
  assert.equal(dataDeNascimento('2020-02-31'), null);
  assert.equal(dataDeNascimento('abc'), null);
  assert.equal(idadeDe(null), null);
});

test('FC máxima estimada: 208 - 0,7 x idade; a medida pelo personal vale mais', () => {
  assert.equal(fcMaxPorIdade(30), 187);
  assert.equal(fcMaxPorIdade(0), null);
  const nasc = anosAtras(40, -30);
  assert.deepEqual(fcMaxDoAluno({ data_nascimento: nasc, idade: 99 }), { fcMax: null, fcMaxAuto: 180, fcMaxEfetiva: 180 });
  assert.deepEqual(fcMaxDoAluno({ data_nascimento: nasc, fc_max: 190 }), { fcMax: 190, fcMaxAuto: 180, fcMaxEfetiva: 190 });
  assert.equal(idadeAtual({ idade: 52 }), 52, 'sem data vale a idade digitada');
  assert.equal(fcMaxDoAluno({}).fcMaxEfetiva, null);
});

test('personal informa a data: o roster devolve a idade calculada e a FC máxima automática', async () => {
  const t = preparar();
  const r = await atualizar({ dataNascimento: anosAtras(35, -10) });
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos[0].idade, 35, 'a coluna idade acompanha a data');
  const a = (await lista())[0];
  assert.equal(a.idade, 35);
  assert.equal(a.fcMax, null);
  assert.equal(a.fcMaxAuto, 184);
  assert.equal(a.fcMaxEfetiva, 184);
  assert.equal(a.dataNascimento, anosAtras(35, -10));
});

test('a idade do roster vem da data mesmo que a coluna idade esteja velha', async () => {
  const t = preparar();
  t.alunos[0].data_nascimento = anosAtras(50, -5);
  t.alunos[0].idade = 20;
  assert.equal((await lista())[0].idade, 50);
});

test('FC máxima medida vale mais que a estimada e pode ser removida', async () => {
  const t = preparar();
  await atualizar({ dataNascimento: anosAtras(30, -10), fcMax: 192 });
  let a = (await lista())[0];
  assert.equal(a.fcMax, 192);
  assert.equal(a.fcMaxEfetiva, 192);
  assert.equal(a.fcMaxAuto, 187);
  await atualizar({ fcMax: null });
  a = (await lista())[0];
  assert.equal(a.fcMaxEfetiva, 187);
  assert.equal(t.alunos[0].fc_max, null);
});

test('com a data, a idade digitada é ignorada; data fora de 10 a 100 anos é recusada', async () => {
  const t = preparar();
  assert.equal((await atualizar({ dataNascimento: anosAtras(30, -10), idade: 77 })).codigo, 200);
  assert.equal(t.alunos[0].idade, 30);
  assert.equal((await atualizar({ dataNascimento: anosAtras(5) })).codigo, 400);
  assert.equal((await atualizar({ dataNascimento: '2999-01-01' })).codigo, 400);
  assert.equal(t.alunos[0].idade, 30, 'recusado: nada mudou');
});

// ---------------- rotina ----------------

test('validar rotina: presencial exige horário, sem dia repetido, ordenada', () => {
  assert.deepEqual(validarRotina([{ dia: 5, hora: '07:00' }, { dia: 1, hora: '18:30' }], { presencial: true }).rotina, [{ dia: 1, hora: '18:30' }, { dia: 5, hora: '07:00' }]);
  assert.match(validarRotina([{ dia: 1 }], { presencial: true }).erro, /horário de segunda/);
  assert.ok(validarRotina([{ dia: 1, hora: '25:00' }]).erro);
  assert.ok(validarRotina([{ dia: 1, hora: '08:00' }, { dia: 1, hora: '09:00' }]).erro);
  assert.ok(validarRotina([{ dia: 9, hora: '08:00' }]).erro);
  assert.deepEqual(validarRotina([{ dia: 2 }, { dia: 4 }]).rotina, [{ dia: 2, hora: null }, { dia: 4, hora: null }], 'online: só os dias');
  assert.deepEqual(validarRotina(null).rotina, []);
});

test('próxima ocorrência cai no dia e na hora certos (Brasília)', () => {
  // 2026-12-14 é segunda-feira. 10:00 em Brasília = 13:00Z.
  const agora = Date.parse('2026-12-14T13:00:00Z');
  assert.equal(proximaOcorrencia({ dia: 1, hora: '18:00' }, agora), '2026-12-14T21:00:00.000Z', 'hoje mais tarde');
  assert.equal(proximaOcorrencia({ dia: 1, hora: '07:00' }, agora), '2026-12-21T10:00:00.000Z', 'hoje já passou: semana que vem');
  assert.equal(proximaOcorrencia({ dia: 3, hora: '18:00' }, agora), '2026-12-16T21:00:00.000Z');
  assert.deepEqual(diaEHora('2026-12-16T21:00:00.000Z'), { dia: 3, hora: '18:00' });
});

test('rotina do aluno presencial vira atendimento semanal na agenda e a meta semanal acompanha', async () => {
  const t = preparar();
  const r = await atualizar({ rotina: [{ dia: 1, hora: '18:00' }, { dia: 3, hora: '18:00' }, { dia: 5, hora: '07:00' }] });
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos[0].rotina.length, 3);
  assert.equal(t.alunos[0].meta_semanal, 3);
  assert.equal(t.agenda.length, 3);
  for (const ag of t.agenda) {
    assert.equal(ag.origem, 'rotina');
    assert.equal(ag.repete, 'semanal');
    assert.equal(ag.aluno_id, 'a1');
    assert.equal(ag.treinador_id, 't1');
    assert.equal(ag.tipo, 'atendimento');
    assert.ok(Date.parse(ag.inicio) > Date.now(), 'a série começa na próxima ocorrência');
  }
  assert.deepEqual(t.agenda.map((a) => diaEHora(a.inicio)).sort((x, y) => x.dia - y.dia), [{ dia: 1, hora: '18:00' }, { dia: 3, hora: '18:00' }, { dia: 5, hora: '07:00' }]);
  const a = (await lista())[0];
  assert.deepEqual(a.rotina, t.alunos[0].rotina);
});

test('salvar a mesma rotina de novo não recria nada; mudar troca a série', async () => {
  const t = preparar();
  const rotina = [{ dia: 2, hora: '09:00' }];
  await atualizar({ rotina });
  const idsAntes = t.agenda.map((a) => a.id);
  await atualizar({ rotina });
  assert.deepEqual(t.agenda.map((a) => a.id), idsAntes);
  await atualizar({ rotina: [{ dia: 4, hora: '10:00' }] });
  assert.equal(t.agenda.length, 1, 'a série que ainda não começou é apagada');
  assert.deepEqual(diaEHora(t.agenda[0].inicio), { dia: 4, hora: '10:00' });
});

test('série que já começou termina ontem em vez de sumir (o passado fica)', async () => {
  const t = preparar();
  t.agenda.push({ id: 'velha', treinador_id: 't1', aluno_id: 'a1', titulo: 'Treino · Ana', inicio: '2026-01-05T21:00:00.000Z', repete: 'semanal', ate: null, status: 'agendado', origem: 'rotina', tipo: 'atendimento' });
  t.alunos[0].rotina = [{ dia: 1, hora: '18:00' }];
  await atualizar({ rotina: [{ dia: 2, hora: '08:00' }] });
  const velha = t.agenda.find((a) => a.id === 'velha');
  assert.ok(velha && velha.ate && velha.ate < hoje, 'terminou antes de hoje');
  assert.equal(t.agenda.filter((a) => a.id !== 'velha').length, 1);
});

test('atendimento marcado à mão nunca é tocado pela rotina', async () => {
  const t = preparar();
  t.agenda.push({ id: 'manual', treinador_id: 't1', aluno_id: 'a1', titulo: 'Avaliação', inicio: '2030-01-05T21:00:00.000Z', repete: 'nenhuma', status: 'agendado', origem: null, tipo: 'avaliacao' });
  await atualizar({ rotina: [{ dia: 1, hora: '18:00' }] });
  await atualizar({ rotina: [] });
  assert.ok(t.agenda.some((a) => a.id === 'manual'));
  assert.equal(t.agenda.filter((a) => a.origem === 'rotina').length, 0);
});

test('presencial sem horário é recusado; no online só os dias bastam e a agenda não recebe nada', async () => {
  const t = preparar();
  assert.equal((await atualizar({ rotina: [{ dia: 1 }] })).codigo, 400);
  assert.equal(t.agenda.length, 0);
  const r = await atualizar({ tipo: 'consultoria', rotina: [{ dia: 1 }, { dia: 3 }] });
  assert.equal(r.codigo, 200);
  assert.equal(t.alunos[0].meta_semanal, 2);
  assert.equal(t.agenda.length, 0, 'consultoria não cria atendimento');
});

test('virar consultoria remove os atendimentos da rotina; voltar a presencial os recoloca', async () => {
  const t = preparar();
  await atualizar({ rotina: [{ dia: 1, hora: '18:00' }] });
  assert.equal(t.agenda.length, 1);
  assert.equal((await atualizar({ tipo: 'consultoria' })).codigo, 200);
  assert.equal(t.agenda.length, 0);
  assert.equal((await atualizar({ tipo: 'presencial' })).codigo, 200, 'a rotina guardada já tem horário');
  assert.equal(t.agenda.length, 1);
});

test('quem era online (rotina sem horário) só vira presencial com os horários', async () => {
  const t = preparar();
  await atualizar({ tipo: 'consultoria', rotina: [{ dia: 1 }] });
  assert.equal((await atualizar({ tipo: 'presencial' })).codigo, 400);
  assert.equal(t.alunos[0].tipo, 'consultoria', 'recusado: nada mudou');
  assert.equal((await atualizar({ tipo: 'presencial', rotina: [{ dia: 1, hora: '09:00' }] })).codigo, 200);
  assert.equal(t.agenda.length, 1);
});

test('a meta semanal escolhida pelo personal tem prioridade sobre a rotina', async () => {
  const t = preparar();
  await atualizar({ rotina: [{ dia: 1, hora: '18:00' }, { dia: 3, hora: '18:00' }], metaSemanal: 5 });
  assert.equal(t.alunos[0].meta_semanal, 5);
});

// ---------------- cadastro pelo personal ----------------

test('cadastrar o aluno já com nascimento, gênero e rotina', async () => {
  const t = preparar();
  const r = await chamar(convidar, 'POST', {}, { nome: 'Carlos Lima', email: 'carlos@x.com', tipo: 'Presencial', acesso: 'senha', genero: 'masculino', dataNascimento: anosAtras(28, -20), rotina: [{ dia: 2, hora: '06:30' }, { dia: 4, hora: '06:30' }] });
  assert.equal(r.codigo, 200);
  const ficha = t.alunos.find((a) => a.email === 'carlos@x.com');
  assert.equal(ficha.genero, 'masculino');
  assert.equal(ficha.idade, 28);
  assert.equal(ficha.data_nascimento, anosAtras(28, -20));
  assert.equal(ficha.meta_semanal, 2);
  assert.equal(t.agenda.filter((a) => a.aluno_id === ficha.id && a.origem === 'rotina').length, 2);
});

test('cadastro com dados inválidos é recusado antes de criar a conta', async () => {
  const t = preparar();
  for (const extra of [{ dataNascimento: '2999-01-01' }, { dataNascimento: anosAtras(3) }, { genero: 'x' }, { fcMax: 50 }, { tipo: 'Presencial', rotina: [{ dia: 1 }] }, { rotina: [{ dia: 8, hora: '10:00' }] }]) {
    const r = await chamar(convidar, 'POST', {}, { nome: 'Teste', email: 'teste@x.com', acesso: 'senha', ...extra });
    assert.equal(r.codigo, 400, JSON.stringify(extra));
  }
  assert.ok(!t.alunos.some((a) => a.email === 'teste@x.com'));
  assert.ok(!Object.values(estado.contas).some((c) => c.email === 'teste@x.com'), 'nenhuma conta criada');
});

test('reenviar o acesso sem rotina não apaga a rotina que já existe', async () => {
  const t = preparar();
  await chamar(convidar, 'POST', {}, { nome: 'Carlos', email: 'carlos@x.com', tipo: 'Presencial', acesso: 'senha', rotina: [{ dia: 2, hora: '06:30' }] });
  const antes = t.agenda.length;
  await chamar(convidar, 'POST', {}, { nome: 'Carlos', email: 'carlos@x.com', tipo: 'Presencial', acesso: 'senha' });
  assert.equal(t.agenda.length, antes);
  assert.equal(t.alunos.find((a) => a.email === 'carlos@x.com').rotina.length, 1);
});

test('cadastro pelo próprio aluno aceita a data de nascimento (opcional) e recusa a inválida', () => {
  const base = { nome: 'Bia Souza', telefone: '11999998888', email: 'bia@x.com', senha: '12345678', aceito: true, codigo: 'ABCDEFG' };
  assert.equal(validarCadastro(base).dados.dataNascimento, null);
  assert.equal(validarCadastro({ ...base, dataNascimento: anosAtras(25, -3) }).dados.dataNascimento, anosAtras(25, -3));
  assert.match(validarCadastro({ ...base, dataNascimento: '2999-01-01' }).erro, /nascimento/);
  assert.match(validarCadastro({ ...base, dataNascimento: anosAtras(4) }).erro, /nascimento/);
});

// ---------------- check-in ----------------

test('check-in de chegada guarda dieta, refeição, álcool, água e humor; descarta o que não for combinado', () => {
  const c = sanitizarCheckin({ energia: 4, sono: 2, humor: 3, dieta: 'parte', refeicao: 'leve', alcool: 'muito', agua: 'pouca', dor: true, dorLocal: 'ombro', obs: 'ok' });
  assert.deepEqual(c, { energia: 4, sono: 2, humor: 3, dor: true, dorLocal: 'ombro', obs: 'ok', dieta: 'parte', refeicao: 'leve', alcool: 'muito', agua: 'pouca' });
  const lixo = sanitizarCheckin({ dieta: 'qualquer', alcool: 'DROP TABLE', agua: 5, humor: 9, energia: 3 });
  assert.deepEqual(lixo, { energia: 3, sono: null, dor: false, dorLocal: null, obs: null }, 'resposta fora do combinado some, sem sujar o check-in');
  assert.equal(sanitizarCheckin({ dieta: 'x' }), null, 'sem nenhuma resposta válida não grava check-in');
  assert.equal(sanitizarCheckin({ alcool: 'nao' }).alcool, 'nao', 'só responder uma pergunta já vale');
});

test('check-in mensal do aluno: dieta (1 a 5) e álcool são opcionais e validados', async () => {
  const t = preparar({ periodos: [{ id: 'p1', aluno_id: 'a1', label: 'Dezembro', created_at: '2026-12-01T10:00:00Z' }] });
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u-a1' };
  const base = { adesao: 4, energia: 3, satisfacao: 5 };
  assert.equal((await chamar(checkinMensal, 'POST', {}, { ...base, dieta: 9 })).codigo, 400);
  assert.equal((await chamar(checkinMensal, 'POST', {}, { ...base, alcool: 'sempre' })).codigo, 400);
  const r = await chamar(checkinMensal, 'POST', {}, { ...base, dieta: 3, alcool: 'pouco', texto: 'ok' });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.deepEqual(t.periodos[0].ratings_json, { adesao: 4, energia: 3, satisfacao: 5, dieta: 3, alcool: 'pouco' });
  const antigo = await chamar(checkinMensal, 'POST', {}, base);
  assert.equal(antigo.codigo, 200, 'o check-in antigo (só 3 notas) continua valendo');
  assert.deepEqual(t.periodos[0].ratings_json, base);
});

// ---------------- mensagens ----------------

test('aviso de mensagem do aluno leva ao botão Mensagens do perfil (tela própria)', async () => {
  const t = preparar();
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'u-a1' };
  const r = await chamar(mensagens, 'POST', {}, { texto: 'Oi, posso trocar o horário?' });
  assert.equal(r.codigo, 200);
  assert.equal(t.notificacoes[0].tipo, 'chat_aluno');
  assert.equal(t.notificacoes[0].destino, '/treinador/alunos/a1/mensagens');
  assert.equal(destinoPadrao('treinador', 'chat_aluno', 'a1'), '/treinador/alunos/a1/mensagens');
});

test('o roster conta as mensagens do aluno ainda não lidas; abrir a conversa zera', async () => {
  const t = preparar();
  t.alunos.push({ id: 'a2', treinador_id: 't1', nome: 'Beto', status: 'ativo', regras: {} });
  t.mensagens.push(
    { id: 'm1', treinador_id: 't1', aluno_id: 'a1', remetente: 'aluno', texto: 'oi', enviado_em: '2026-12-14T10:00:00Z', lida_em: null },
    { id: 'm2', treinador_id: 't1', aluno_id: 'a1', remetente: 'aluno', texto: 'tudo bem?', enviado_em: '2026-12-14T10:01:00Z', lida_em: null },
    { id: 'm3', treinador_id: 't1', aluno_id: 'a1', remetente: 'treinador', texto: 'oi!', enviado_em: '2026-12-14T10:02:00Z', lida_em: null },
    { id: 'm4', treinador_id: 't1', aluno_id: 'a2', remetente: 'aluno', texto: 'já li', enviado_em: '2026-12-14T09:00:00Z', lida_em: '2026-12-14T09:05:00Z' },
  );
  let l = await lista();
  assert.equal(l.find((a) => a.id === 'a1').mensagensNaoLidas, 2, 'só as do aluno, só as não lidas');
  assert.equal(l.find((a) => a.id === 'a2').mensagensNaoLidas, 0);
  await chamar(mensagens, 'POST', { acao: 'marcar-lida' }, { alunoId: 'a1' });
  l = await lista();
  assert.equal(l.find((a) => a.id === 'a1').mensagensNaoLidas, 0);
});
