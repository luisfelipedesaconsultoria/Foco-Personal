// Dicas do personal: escrever, escolher quem recebe (nível e objetivo), os dias de envio, o aviso diário e o que o aluno lê.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const dicasApi = require('../api/dicas');
const automacoesApi = require('../api/automacoes');
const alunosApi = require('../api/alunos');
const { rodarDicas } = require('../jobs/dicas');
const { configuracao, validar } = require('../lib/automacoes');
const { validarDica, chegaAoAluno, proximaDica, dicasDoAluno, resumoCurto, MODELOS } = require('../lib/dicas');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });

// Segunda 14/12/2026, quarta 16, sexta 18, sábado 19; 9h em Brasília.
const em = (iso) => rodarDicas({ supabase: estado.banco, agora: Date.parse(`${iso}T12:00:00Z`) });

function preparar({ automacoes = { dicas: { ativo: true } }, dicas = [], alunos } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Personal', plano: 'ativo', automacoes },
      { id: 't2', nome: 'Outro', plano: 'ativo', automacoes: {} },
    ],
    alunos: alunos || [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', push_token: 'tok-a1', nivel: 'iniciante', objetivo: 'emagrecimento' },
      { id: 'a2', treinador_id: 't1', nome: 'João Pedro', status: 'ativo', push_token: null, nivel: 'avancado', objetivo: 'hipertrofia' },
      { id: 'a3', treinador_id: 't1', nome: 'Sem Perfil', status: 'ativo', push_token: 'tok-a3', nivel: null, objetivo: null },
      { id: 'a4', treinador_id: 't1', nome: 'Inativo', status: 'inativo', push_token: 'tok-a4', nivel: 'iniciante', objetivo: 'saude' },
      { id: 'a9', treinador_id: 't2', nome: 'De Outro', status: 'ativo', push_token: 'tok-a9', nivel: 'iniciante', objetivo: 'saude' },
    ],
    dicas_personal: dicas,
    notificacoes: [],
    automacao_envios: [],
  });
  return estado.banco.tabelas;
}
const dica = (id, extra = {}) => ({ id, treinador_id: 't1', titulo: `Dica ${id}`, corpo: `Corpo da dica ${id}.`, categoria: 'treino', niveis: [], objetivos: [], ativa: true, created_at: `2026-12-0${id.replace(/\D/g, '') || 1}T10:00:00Z`, ...extra });

test('dica: título, texto, assunto, nível e objetivo são conferidos', () => {
  assert.equal(validarDica({ titulo: '', corpo: 'x' }).erro, 'Dê um título de até 80 caracteres.');
  assert.ok(validarDica({ titulo: 'a'.repeat(81), corpo: 'x' }).erro);
  assert.ok(validarDica({ titulo: 'ok', corpo: 'x'.repeat(601) }).erro);
  assert.equal(validarDica({ titulo: 'ok', corpo: 'x', categoria: 'inventada' }).erro, 'Assunto inválido.');
  assert.equal(validarDica({ titulo: 'ok', corpo: 'x', niveis: ['mestre'] }).erro, 'Nível inválido.');
  assert.equal(validarDica({ titulo: 'ok', corpo: 'x', objetivos: 'forca' }).erro, 'Objetivo inválido.');
  const ok = validarDica({ titulo: ' Água  ', corpo: ' Beba água. ', niveis: ['avancado', 'iniciante', 'iniciante'], objetivos: ['forca'] });
  assert.deepEqual(ok.valor, { titulo: 'Água', corpo: 'Beba água.', categoria: 'treino', niveis: ['iniciante', 'avancado'], objetivos: ['forca'] });
  for (const m of MODELOS) assert.ok(!validarDica(m).erro, `sugestão ${m.chave} é válida`);
});

test('quem recebe: sem filtro, todos; com filtro, só quem combina; sem o dado na ficha, só dica sem filtro', () => {
  const a = { nivel: 'iniciante', objetivo: 'saude' };
  assert.equal(chegaAoAluno({ niveis: [], objetivos: [] }, a), true);
  assert.equal(chegaAoAluno({ niveis: ['iniciante'], objetivos: [] }, a), true);
  assert.equal(chegaAoAluno({ niveis: ['avancado'], objetivos: [] }, a), false);
  assert.equal(chegaAoAluno({ niveis: ['iniciante'], objetivos: ['forca'] }, a), false);
  assert.equal(chegaAoAluno({ niveis: ['iniciante'], objetivos: [] }, { nivel: null, objetivo: null }), false);
  assert.equal(chegaAoAluno({ niveis: [], objetivos: [] }, { nivel: null, objetivo: null }), true);
});

test('dica do dia: a avisada há mais tempo, uma por dia, e o ciclo recomeça', () => {
  const dicas = [dica('1'), dica('2'), dica('3', { niveis: ['avancado'] }), dica('4', { ativa: false })];
  const a = { nivel: 'iniciante', objetivo: null };
  assert.equal(proximaDica(dicas, a, [], '2026-12-14').id, '1', 'nunca recebeu: a mais antiga');
  assert.equal(proximaDica(dicas, a, [{ chave: '2026-12-14|1' }], '2026-12-16').id, '2');
  assert.equal(proximaDica(dicas, a, [{ chave: '2026-12-14|1' }, { chave: '2026-12-16|2' }], '2026-12-18').id, '1', 'acabou o ciclo: recomeça pela que está há mais tempo');
  assert.equal(proximaDica(dicas, a, [{ chave: '2026-12-14|1' }], '2026-12-14'), null, 'já recebeu hoje');
  assert.equal(proximaDica([dica('3', { niveis: ['avancado'] })], a, [], '2026-12-14'), null, 'nada combina');
});

test('o aluno lê só o que combina com ele; as avisadas aparecem primeiro', () => {
  const lista = dicasDoAluno([dica('1'), dica('2'), dica('3', { niveis: ['avancado'] }), dica('4', { ativa: false })], { nivel: 'iniciante' }, [{ chave: '2026-12-14|1' }]);
  assert.deepEqual(lista.map((d) => [d.id, d.enviadaEm]), [['1', '2026-12-14'], ['2', null]]);
});

test('resumo do push: corta sem quebrar palavra e deixa curto como está', () => {
  assert.equal(resumoCurto('Curto.'), 'Curto.');
  const r = resumoCurto('palavra '.repeat(40));
  assert.ok(r.length <= 140 && r.endsWith('…') && !/palavr…$/.test(r));
});

test('dias e interruptor: vem desligado, padrão segunda/quarta/sexta, o personal escolhe os dias', async () => {
  assert.equal(configuracao({}).ativo.dicas, false);
  assert.deepEqual(configuracao({}).dicasDias, [1, 3, 5]);
  assert.deepEqual(validar({}, { dicasDias: [5, 2, 2] }).valor.dicas.dias, [2, 5]);
  assert.ok(validar({}, { dicasDias: [] }).erro);
  assert.ok(validar({}, { dicasDias: [7] }).erro);
  assert.ok(validar({}, { dicasDias: ['1'] }).erro);

  const t = preparar({ automacoes: {} });
  estado.usuario = treinador();
  assert.equal((await chamar(automacoesApi, 'POST', {}, { ativo: { dicas: true }, dicasDias: [2, 4] })).codigo, 200);
  assert.deepEqual(t.treinadores[0].automacoes, { dicas: { ativo: true, dias: [2, 4] } });
  const r = (await chamar(automacoesApi, 'GET')).corpo;
  assert.deepEqual(r.dicasDias, [2, 4]);
  assert.equal(r.regras.find((x) => x.id === 'dicas').ativo, true);
});

test('personal: cria, edita, pausa e apaga; vê para quantos alunos cada dica chega', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const nova = await chamar(dicasApi, 'POST', {}, { acao: 'criar', titulo: 'Técnica primeiro', corpo: 'Carga leve e controle.', categoria: 'treino', niveis: ['iniciante'] });
  assert.equal(nova.codigo, 200);
  assert.equal(t.dicas_personal.length, 1);
  assert.equal(t.dicas_personal[0].treinador_id, 't1');
  const item = nova.corpo.dicas[0];
  assert.equal(item.alcance, 1, 'só a Rebeca é iniciante e ativa');
  assert.equal(nova.corpo.alunosAtivos, 3);
  assert.equal(nova.corpo.semNivel, 1);
  assert.equal(nova.corpo.semObjetivo, 1);
  assert.equal(nova.corpo.ligado, true);
  assert.deepEqual(nova.corpo.dias, [1, 3, 5]);

  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'criar', titulo: '', corpo: 'x' })).codigo, 400);
  assert.equal((await chamar(dicasApi, 'POST', {}, { titulo: 'sem ação', corpo: 'x' })).codigo, 400, 'a ação é obrigatória');
  const ed = await chamar(dicasApi, 'POST', {}, { acao: 'editar', id: item.id, objetivos: ['emagrecimento'] });
  assert.equal(ed.codigo, 200);
  assert.deepEqual(t.dicas_personal[0].objetivos, ['emagrecimento']);
  assert.equal(t.dicas_personal[0].titulo, 'Técnica primeiro', 'o que não veio continua');
  const pausa = await chamar(dicasApi, 'POST', {}, { acao: 'editar', id: item.id, ativa: false });
  assert.equal(pausa.corpo.dicas[0].ativa, false);
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'editar', id: 'nao-existe', titulo: 'x' })).codigo, 404);
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'apagar', id: item.id })).codigo, 200);
  assert.equal(t.dicas_personal.length, 0);
});

test('sugestões prontas: entram como dicas do personal, sem repetir', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(dicasApi, 'POST', {}, { acao: 'modelos', modelos: ['agua', 'sono', 'inexistente'] });
  assert.equal(r.codigo, 200);
  assert.equal(t.dicas_personal.length, 2);
  assert.equal(r.corpo.modelos.find((m) => m.chave === 'agua').adicionada, true);
  assert.equal(r.corpo.modelos.find((m) => m.chave === 'checkin').adicionada, false);
  await chamar(dicasApi, 'POST', {}, { acao: 'modelos', modelos: ['agua'] });
  assert.equal(t.dicas_personal.length, 2, 'não duplica');
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'modelos', modelos: ['inexistente'] })).codigo, 400);
});

test('dica de um personal não aparece nem se mexe por outro; aluno só lê', async () => {
  const t = preparar({ dicas: [dica('1'), { ...dica('2'), treinador_id: 't2' }] });
  estado.usuario = treinador('t2');
  assert.equal((await chamar(dicasApi, 'GET')).corpo.dicas.length, 1);
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'editar', id: '1', titulo: 'roubada' })).codigo, 404);
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'apagar', id: '1' })).codigo, 404);
  assert.equal(t.dicas_personal.length, 2);

  estado.usuario = aluno('a1');
  assert.deepEqual((await chamar(dicasApi, 'GET')).corpo.dicas.map((d) => d.id), ['1']);
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'criar', titulo: 'x', corpo: 'y' })).codigo, 403);
});

test('objetivo na ficha do aluno: só os cinco objetivos, vazio apaga', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const at = (corpo) => chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', ...corpo });
  assert.equal((await at({ objetivo: 'forca' })).codigo, 200);
  assert.equal(t.alunos[0].objetivo, 'forca');
  assert.equal((await at({ objetivo: 'virar-super-heroi' })).codigo, 400);
  assert.equal((await at({ objetivo: '' })).codigo, 200);
  assert.equal(t.alunos[0].objetivo, null);
});

test('disparo: só nos dias escolhidos, uma dica por aluno, pelo nível e objetivo, com o aviso levando às Dicas', async () => {
  const t = preparar({
    automacoes: { dicas: { ativo: true, dias: [1, 3] } },
    dicas: [dica('1'), dica('2', { niveis: ['iniciante'], objetivos: ['emagrecimento'] }), dica('3', { niveis: ['avancado'] })],
  });
  const seg = await em('2026-12-14');
  assert.equal(seg.dicas, 3, 'três alunos ativos com dica que combina');
  const por = (id) => t.notificacoes.filter((n) => n.aluno_id === id);
  assert.equal(por('a1').length, 1);
  assert.equal(por('a1')[0].tipo, 'dica');
  const enviada = t.automacao_envios.find((e) => e.aluno_id === 'a1').chave.split('|')[1];
  assert.equal(enviada, '2', 'iniciante que quer emagrecer recebe a dica feita para ele');
  assert.equal(por('a1')[0].destino, `/aluno/dicas?dica=${enviada}`);
  assert.equal(t.automacao_envios.filter((e) => e.aluno_id === 'a9' || e.aluno_id === 'a4').length, 0, 'inativo e aluno de outro personal ficam de fora');
  assert.equal(arquivos.pushes.filter((p) => p.token === 'tok-a1').length, 1, 'quem tem push recebe');
  assert.equal(por('a2').length, 1, 'sem push, o aviso fica no sino');
  assert.equal(arquivos.pushes.filter((p) => p.token === 'tok-a2').length, 0);
  assert.equal((await em('2026-12-14')).dicas, 0, 'não repete no mesmo dia');
  assert.equal((await em('2026-12-15')).dicas, 0, 'terça não é dia marcado');
  const qua = await em('2026-12-16');
  assert.equal(qua.dicas, 3);
  assert.equal(t.automacao_envios.filter((e) => e.aluno_id === 'a1').length, 2, 'a segunda dica da Rebeca: o ciclo anda');
});

test('disparo: desligado não envia; exceção por aluno liga ou desliga só ele', async () => {
  let t = preparar({ automacoes: {}, dicas: [dica('1')] });
  assert.equal((await em('2026-12-14')).dicas, 0, 'vem desligado');

  t = preparar({ automacoes: {}, dicas: [dica('1')] });
  t.alunos.find((a) => a.id === 'a1').regras = { automacoes: { dicas: true } };
  assert.equal((await em('2026-12-14')).dicas, 1, 'exceção liga só o aluno');
  assert.equal(t.notificacoes[0].aluno_id, 'a1');

  t = preparar({ dicas: [dica('1')] });
  t.alunos.find((a) => a.id === 'a1').regras = { automacoes: { dicas: false } };
  assert.equal((await em('2026-12-14')).dicas, 2, 'exceção desliga só o aluno');
  assert.ok(!t.notificacoes.some((n) => n.aluno_id === 'a1'));
});

test('disparo: dica pausada ou sem nenhuma que combine não envia', async () => {
  let t = preparar({ dicas: [dica('1', { ativa: false })] });
  assert.equal((await em('2026-12-14')).dicas, 0);
  t = preparar({ dicas: [dica('1', { niveis: ['avancado'], objetivos: ['forca'] })] });
  assert.equal((await em('2026-12-14')).dicas, 0);
  assert.equal(t.notificacoes.length, 0);
});

test('biblioteca de sugestões: grande, sem chave repetida, todas válidas e em todos os assuntos', () => {
  const chaves = new Set(MODELOS.map((m) => m.chave));
  assert.equal(chaves.size, MODELOS.length, 'chaves únicas');
  assert.ok(MODELOS.length >= 100, `tem ${MODELOS.length} sugestões`);
  for (const m of MODELOS) assert.ok(!validarDica(m).erro, `${m.chave}: ${validarDica(m).erro}`);
  const assuntos = new Set(MODELOS.map((m) => m.categoria));
  for (const a of ['treino', 'alimentacao', 'rotina', 'comportamento', 'recuperacao', 'motivacao', 'saude', 'cardio']) assert.ok(assuntos.has(a), `falta o assunto ${a}`);
});

test('não há limite de dicas: dá para adicionar toda a biblioteca e criar mais, e a lista passa de mil', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const todas = await chamar(dicasApi, 'POST', {}, { acao: 'modelos', modelos: MODELOS.map((m) => m.chave) });
  assert.equal(todas.codigo, 200);
  assert.equal(t.dicas_personal.length, MODELOS.length);
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'criar', titulo: 'Mais uma', corpo: 'Texto.', categoria: 'rotina' })).codigo, 200);
  assert.equal((await chamar(dicasApi, 'POST', {}, { acao: 'criar', titulo: 'Assunto novo', corpo: 'Texto.', categoria: 'comportamento' })).codigo, 200);
  for (let i = 0; i < 1100; i += 1) t.dicas_personal.push({ ...dica(`m${i}`), titulo: `Massa ${i}`, created_at: '2026-11-01T00:00:00Z' });
  const lista = await chamar(dicasApi, 'GET', {});
  assert.equal(lista.corpo.dicas.length, MODELOS.length + 2 + 1100, 'a lista não para nas mil primeiras');
  estado.usuario = aluno();
  const lido = await chamar(dicasApi, 'GET', {});
  assert.ok(lido.corpo.dicas.length > 1000, 'o aluno também lê todas as que combinam com ele');
});

test('com muitas dicas o ciclo só recomeça depois de passar por todas', () => {
  const todas = Array.from({ length: 150 }, (_, i) => dica(String(i + 1).padStart(3, '0'), { created_at: `2026-01-01T00:00:${String(i % 60).padStart(2, '0')}Z` }));
  const al = { nivel: 'iniciante', objetivo: 'saude' };
  const envios = [];
  const vistas = new Set();
  for (let d = 0; d < 150; d += 1) {
    const dia = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10);
    const p = proximaDica(todas, al, envios, dia);
    assert.ok(p && !vistas.has(p.id), `dia ${d + 1}: ${p && p.id} já tinha sido enviada`);
    vistas.add(p.id);
    envios.push({ chave: `${dia}|${p.id}` });
  }
  assert.equal(vistas.size, 150);
  const volta = proximaDica(todas, al, envios, '2026-12-31');
  assert.ok(volta, 'depois da última, recomeça');
});
