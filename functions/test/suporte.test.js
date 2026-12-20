// Suporte personal <-> administração: regras do chamado, quem enxerga o quê e para onde vai cada aviso.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const suporte = require('../api/suporte');
const salvarToken = require('../api/save-push-token');
const S = require('../lib/suporte');
const { ROTAS_LIVRES_EM_LEITURA } = require('../lib/auth-server');
const { regraAtiva } = require('../lib/automacoes');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const admin = () => ({ role: 'admin', email: 'admin@exemplo.com' });
const aluno = () => ({ role: 'aluno', treinadorId: 't1', alunoId: 'a1' });

function preparar(extra = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Rafa Lima', push_token: 'tok-t1', alunos_ativos: 12, plano: 'ativo', plano_ate: null },
      { id: 't2', nome: 'Outro Personal', push_token: 'tok-t2', alunos_ativos: 3 },
    ],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', push_token: 'tok-a1' }],
    suporte_chamados: [],
    suporte_mensagens: [],
    admin_aparelhos: [{ token: 'tok-admin', atualizado_em: '2026-01-01' }],
    notificacoes: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

const abrir = async (corpo = {}, quem = treinador()) => {
  estado.usuario = quem;
  return chamar(suporte, 'POST', {}, { acao: 'abrir', categoria: 'erro', texto: 'A tela de cobrança não abre.\nEm toda tentativa.', rota: '/treinador/financeiro', ...corpo });
};

// ---------- regras puras ----------
test('abertura: assunto da lista, título pela primeira linha e texto obrigatório', () => {
  const ok = S.validarAbertura({ categoria: 'erro', texto: '  Não abre o financeiro\nEm nenhuma tela  ' });
  assert.deepEqual(ok, { categoria: 'erro', titulo: 'Não abre o financeiro', texto: 'Não abre o financeiro\nEm nenhuma tela' });
  assert.equal(S.validarAbertura({ categoria: 'erro', titulo: 'Meu título', texto: 'x' }).titulo, 'Meu título');
  assert.throws(() => S.validarAbertura({ categoria: 'inventada', texto: 'x' }), /assunto/);
  assert.throws(() => S.validarAbertura({ categoria: 'erro', texto: '   ' }), /Escreva/);
  assert.equal(S.validarAbertura({ categoria: 'erro', texto: 'a'.repeat(5000) }).texto.length, S.TEXTO_MAX);
});

test('quem deve a próxima resposta e o que muda quando alguém responde', () => {
  assert.equal(S.situacaoDe({ status: 'aberto', ultima_msg_por: 'treinador' }), 'espera_admin');
  assert.equal(S.situacaoDe({ status: 'aberto', ultima_msg_por: 'admin' }), 'espera_treinador');
  assert.equal(S.situacaoDe({ status: 'resolvido', ultima_msg_por: 'admin' }), 'resolvido');
  const pelaAdm = S.aoResponder('admin', 'Já corrigimos.');
  assert.equal(pelaAdm.status, 'aberto');
  assert.equal(pelaAdm.nao_lido_treinador, true);
  assert.equal(pelaAdm.nao_lido_admin, false);
  const peloPersonal = S.aoResponder('treinador', 'Obrigado');
  assert.equal(peloPersonal.nao_lido_admin, true);
  assert.equal(peloPersonal.resolvido_em, null, 'responder reabre o chamado resolvido');
  assert.throws(() => S.aoResponder('aluno', 'x'));
});

test('contexto do chamado: só rota interna e curta, plano e alunos vêm do servidor', () => {
  const c = S.montarContexto({ alunos_ativos: 7 }, { estado: 'ativo', diasRestantes: 12 }, '/treinador/financeiro?x=1');
  assert.deepEqual(c, { plano: 'ativo', diasRestantes: 12, alunosAtivos: 7, rota: '/treinador/financeiro?x=1' });
  assert.equal(S.montarContexto({}, null, 'https://site.ruim/x').rota, null);
  assert.equal(S.montarContexto({}, null, '/a/../b').rota, null);
  assert.equal(S.montarContexto({}, null, '/<script>').rota, null);
});

test('os assuntos da tela são exatamente os que o servidor aceita', async () => {
  const front = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'lib', 'suporte.js')).href);
  assert.deepEqual(front.CATEGORIAS.map((c) => c.id).sort(), [...S.CATEGORIAS].sort());
  for (const c of front.CATEGORIAS) assert.ok(c.rotulo && c.titulo.length <= S.TITULO_MAX, c.id);
  assert.ok(front.RESPOSTAS_PRONTAS.admin.length >= 4 && front.RESPOSTAS_PRONTAS.treinador.length >= 2);
  assert.equal(front.situacaoRotulo('admin', 'espera_admin').rotulo, 'Esperando você');
  assert.equal(front.situacaoRotulo('treinador', 'espera_treinador').rotulo, 'Respondido');
});

test('quem está com a assinatura vencida ainda consegue falar com o suporte', () => {
  assert.ok(ROTAS_LIVRES_EM_LEITURA.includes('/api/suporte'));
  assert.ok(ROTAS_LIVRES_EM_LEITURA.includes('/api/assinatura'));
});

// ---------- personal abre e responde ----------
test('o personal abre um chamado: nasce com a conversa, o contexto e o aviso para a administração', async () => {
  const t = preparar();
  const r = await abrir();
  assert.equal(r.codigo, 200);
  assert.equal(t.suporte_chamados.length, 1);
  const c = t.suporte_chamados[0];
  assert.equal(c.treinador_id, 't1');
  assert.equal(c.status, 'aberto');
  assert.equal(c.nao_lido_admin, true);
  assert.equal(c.nao_lido_treinador, false);
  assert.deepEqual(c.contexto, { plano: 'ativo', diasRestantes: null, alunosAtivos: 12, rota: '/treinador/financeiro' });
  assert.equal(t.suporte_mensagens.length, 1);
  assert.equal(t.suporte_mensagens[0].autor, 'treinador');
  // O aviso vai para o aparelho da administração, abrindo o chamado, e não para o do personal.
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(arquivos.pushes[0].token, 'tok-admin');
  assert.equal(arquivos.pushes[0].data.para, 'admin');
  assert.equal(arquivos.pushes[0].data.destino, `/admin/suporte/${c.id}`);
  assert.match(arquivos.pushes[0].notification.title, /Rafa Lima/);
  assert.match(arquivos.pushes[0].webpush.fcmOptions.link, /\/admin\/suporte\/.*para=admin$/);
});

test('o aluno não usa o suporte; só o personal abre chamado e o admin não abre', async () => {
  preparar();
  assert.equal((await abrir({}, aluno())).codigo, 403);
  assert.equal((await abrir({}, admin())).codigo, 403);
  assert.equal((await abrir({ categoria: 'xyz' })).codigo, 400);
});

test('no máximo 5 chamados abertos por personal; resolver libera', async () => {
  const t = preparar();
  for (let i = 0; i < S.ABERTOS_MAX; i++) assert.equal((await abrir()).codigo, 200);
  assert.equal((await abrir()).codigo, 429);
  estado.usuario = treinador();
  await chamar(suporte, 'POST', {}, { acao: 'status', id: t.suporte_chamados[0].id, status: 'resolvido' });
  assert.equal((await abrir()).codigo, 200);
});

test('o personal vê só os chamados dele; chamado de outro personal responde 404', async () => {
  const t = preparar();
  await abrir({}, treinador('t1'));
  await abrir({ texto: 'Outro assunto' }, treinador('t2'));
  estado.usuario = treinador('t1');
  const lista = await chamar(suporte, 'GET');
  assert.equal(lista.corpo.chamados.length, 1);
  assert.equal(lista.corpo.chamados[0].treinador, undefined, 'o personal não precisa do bloco de contexto da administração');
  const idDoOutro = t.suporte_chamados.find((c) => c.treinador_id === 't2').id;
  assert.equal((await chamar(suporte, 'GET', { id: idDoOutro })).codigo, 404);
  assert.equal((await chamar(suporte, 'POST', {}, { acao: 'responder', id: idDoOutro, texto: 'oi' })).codigo, 404);
  assert.equal((await chamar(suporte, 'POST', {}, { acao: 'status', id: idDoOutro, status: 'resolvido' })).codigo, 404);
});

test('a administração vê todos, com o nome do personal, o contexto e quem espera resposta primeiro', async () => {
  const t = preparar();
  await abrir({}, treinador('t1'));
  await abrir({ texto: 'Dúvida do Pix' }, treinador('t2'));
  const respondido = t.suporte_chamados[0];
  estado.usuario = admin();
  await chamar(suporte, 'POST', {}, { acao: 'responder', id: respondido.id, texto: 'Já olhei.' });
  const r = await chamar(suporte, 'GET');
  assert.equal(r.corpo.chamados.length, 2);
  assert.equal(r.corpo.chamados[0].treinador.nome, 'Outro Personal', 'o que ainda espera a administração vem primeiro');
  assert.equal(r.corpo.chamados[0].situacao, 'espera_admin');
  assert.equal(r.corpo.chamados[1].situacao, 'espera_treinador');
  assert.equal(r.corpo.chamados[1].contexto.alunosAtivos, 12);
  assert.equal(r.corpo.naoLidos, 1);
});

// ---------- a administração responde: o aviso chega no destino certo ----------
test('a administração responde: aviso no sino do personal abrindo o chamado e push só para o aparelho dele', async () => {
  const t = preparar();
  await abrir();
  arquivos.pushes.length = 0;
  const id = t.suporte_chamados[0].id;
  estado.usuario = admin();
  const r = await chamar(suporte, 'POST', {}, { acao: 'responder', id, texto: 'Já corrigimos, confere pra mim?' });
  assert.equal(r.codigo, 200);
  assert.equal(t.suporte_mensagens.length, 2);
  assert.equal(t.suporte_chamados[0].nao_lido_treinador, true);
  assert.equal(t.suporte_chamados[0].ultima_msg_por, 'admin');
  assert.equal(t.notificacoes.length, 1);
  assert.equal(t.notificacoes[0].tipo, 'suporte_resposta');
  assert.equal(t.notificacoes[0].treinador_id, 't1');
  assert.equal(t.notificacoes[0].aluno_id, null);
  assert.equal(t.notificacoes[0].destino, `/treinador/suporte/${id}`);
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(arquivos.pushes[0].token, 'tok-t1');
  assert.equal(arquivos.pushes[0].data.para, 'treinador');
  assert.equal(arquivos.pushes[0].data.destino, `/treinador/suporte/${id}`);
});

test('o personal pode desligar o push do suporte e o aviso continua no sino', async () => {
  const t = preparar();
  t.treinadores[0].automacoes = { t_suporte: { ativo: false } };
  assert.equal(regraAtiva(t.treinadores[0].automacoes, 't_suporte'), false);
  await abrir();
  arquivos.pushes.length = 0;
  estado.usuario = admin();
  await chamar(suporte, 'POST', {}, { acao: 'responder', id: t.suporte_chamados[0].id, texto: 'Oi' });
  assert.equal(arquivos.pushes.length, 0, 'sem push');
  assert.equal(t.notificacoes.length, 1, 'mas o aviso está no sino');
  assert.equal(regraAtiva({}, 't_suporte'), true, 'ligado por padrão');
});

test('resolver pela administração avisa o personal; resolver pelo personal não faz barulho', async () => {
  const t = preparar();
  await abrir();
  const id = t.suporte_chamados[0].id;
  arquivos.pushes.length = 0;
  estado.usuario = admin();
  await chamar(suporte, 'POST', {}, { acao: 'status', id, status: 'resolvido' });
  assert.equal(t.suporte_chamados[0].status, 'resolvido');
  assert.ok(t.suporte_chamados[0].resolvido_em);
  assert.equal(t.notificacoes.at(-1).titulo, 'Seu chamado foi resolvido');
  assert.equal(arquivos.pushes.at(-1).token, 'tok-t1');

  // Repetir não duplica o aviso.
  const antes = t.notificacoes.length;
  await chamar(suporte, 'POST', {}, { acao: 'status', id, status: 'resolvido' });
  assert.equal(t.notificacoes.length, antes);

  // O personal reabre ("ainda não resolveu"): a administração é avisada e o chamado volta a esperar por ela.
  arquivos.pushes.length = 0;
  estado.usuario = treinador();
  await chamar(suporte, 'POST', {}, { acao: 'status', id, status: 'aberto' });
  assert.equal(t.suporte_chamados[0].status, 'aberto');
  assert.equal(t.suporte_chamados[0].nao_lido_admin, true);
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(arquivos.pushes[0].token, 'tok-admin');
  assert.match(arquivos.pushes[0].notification.title, /reabriu/);

  arquivos.pushes.length = 0;
  await chamar(suporte, 'POST', {}, { acao: 'status', id, status: 'resolvido' });
  assert.equal(arquivos.pushes.length, 0, 'o personal resolvendo não manda push');
});

test('o personal responde de novo: reabre, marca como novo para a administração e avisa só ela', async () => {
  const t = preparar();
  await abrir();
  const id = t.suporte_chamados[0].id;
  estado.usuario = admin();
  await chamar(suporte, 'POST', {}, { acao: 'status', id, status: 'resolvido' });
  arquivos.pushes.length = 0;
  estado.usuario = treinador();
  const r = await chamar(suporte, 'POST', {}, { acao: 'responder', id, texto: 'Voltou a dar erro.' });
  assert.equal(r.codigo, 200);
  assert.equal(t.suporte_chamados[0].status, 'aberto');
  assert.equal(t.suporte_chamados[0].nao_lido_admin, true);
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(arquivos.pushes[0].token, 'tok-admin');
  assert.equal(t.notificacoes.length, 1, 'só o aviso da resolução; nada novo para o próprio personal');
});

// ---------- selo e leitura ----------
test('selo de novidade: cada lado conta só o que é para ele e abrir o chamado zera', async () => {
  const t = preparar();
  await abrir();
  const id = t.suporte_chamados[0].id;
  estado.usuario = admin();
  assert.equal((await chamar(suporte, 'GET', { resumo: '1' })).corpo.naoLidos, 1);
  estado.usuario = treinador();
  assert.equal((await chamar(suporte, 'GET', { resumo: '1' })).corpo.naoLidos, 0);

  estado.usuario = admin();
  await chamar(suporte, 'POST', {}, { acao: 'ler', id });
  assert.equal((await chamar(suporte, 'GET', { resumo: '1' })).corpo.naoLidos, 0);
  await chamar(suporte, 'POST', {}, { acao: 'responder', id, texto: 'Oi' });
  estado.usuario = treinador('t2');
  assert.equal((await chamar(suporte, 'GET', { resumo: '1' })).corpo.naoLidos, 0, 'outro personal não vê o selo');
  estado.usuario = treinador('t1');
  assert.equal((await chamar(suporte, 'GET', { resumo: '1' })).corpo.naoLidos, 1);
  await chamar(suporte, 'POST', {}, { acao: 'ler', id });
  assert.equal((await chamar(suporte, 'GET', { resumo: '1' })).corpo.naoLidos, 0);
});

test('a conversa vem na ordem e identifica quem falou pelo token, nunca pelo corpo', async () => {
  const t = preparar();
  await abrir();
  const id = t.suporte_chamados[0].id;
  estado.usuario = treinador();
  await chamar(suporte, 'POST', {}, { acao: 'responder', id, texto: 'Mais um detalhe', autor: 'admin', remetente: 'admin' });
  assert.equal(t.suporte_mensagens.at(-1).autor, 'treinador');
  estado.usuario = admin();
  await chamar(suporte, 'POST', {}, { acao: 'responder', id, texto: 'Entendi' });
  const r = await chamar(suporte, 'GET', { id });
  assert.deepEqual(r.corpo.mensagens.map((m) => m.remetente), ['treinador', 'treinador', 'admin']);
  assert.equal(r.corpo.chamado.treinador.nome, 'Rafa Lima');
  assert.equal((await chamar(suporte, 'POST', {}, { acao: 'responder', id, texto: '  ' })).codigo, 400);
  assert.equal((await chamar(suporte, 'POST', {}, { acao: 'dancar', id })).codigo, 400);
});

test('freio: o personal não manda mais de 20 mensagens em 10 minutos', async () => {
  const t = preparar();
  await abrir();
  const id = t.suporte_chamados[0].id;
  estado.usuario = treinador();
  let ultimo;
  for (let i = 0; i < S.MENSAGENS_JANELA.max; i++) ultimo = await chamar(suporte, 'POST', {}, { acao: 'responder', id, texto: `msg ${i}` });
  assert.equal(ultimo.codigo, 429);
});

// ---------- aparelho da administração ----------
test('push da administração: o aparelho entra, sai da conta anterior e sai da lista ao sair do app', async () => {
  const t = preparar({ admin_aparelhos: [] });
  // O celular era do personal e passa a ser da administração.
  estado.usuario = admin();
  assert.equal((await chamar(salvarToken, 'POST', {}, { token: 'tok-t1' })).codigo, 200);
  assert.deepEqual(t.admin_aparelhos.map((a) => a.token), ['tok-t1']);
  assert.equal(t.treinadores[0].push_token, null);
  // Salvar de novo não duplica.
  await chamar(salvarToken, 'POST', {}, { token: 'tok-t1' });
  assert.equal(t.admin_aparelhos.length, 1);
  // E volta a ser do personal: sai da lista da administração.
  estado.usuario = treinador('t1');
  await chamar(salvarToken, 'POST', {}, { token: 'tok-t1' });
  assert.equal(t.admin_aparelhos.length, 0);
  assert.equal(t.treinadores[0].push_token, 'tok-t1');
  // Admin sai do app.
  estado.usuario = admin();
  await chamar(salvarToken, 'POST', {}, { token: 'tok-adm' });
  await chamar(salvarToken, 'POST', { acao: 'remover' }, { token: 'tok-adm' });
  assert.equal(t.admin_aparelhos.length, 0);
  assert.equal((await chamar(salvarToken, 'POST', {}, {})).codigo, 400);
  estado.usuario = aluno();
  assert.equal((await chamar(suporte, 'GET')).codigo, 403);
});
