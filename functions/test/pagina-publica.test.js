// Página pública do personal (/t/nome) e o formulário "Quero treinar".
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const api = require('../api/pagina-publica');
const { slugDe, limparPagina, limparInteresse } = require('../lib/pagina');
const { apagarInteressadosAntigos } = require('../jobs/interessados');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = () => ({ role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'u-a1' });

function preparar() {
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Ana Personal', marca: 'Ana Fit', email: 'ana@segredo.com', pix_chave: 'segredo' },
      { id: 't2', nome: 'Bia Personal' },
    ],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca' }],
    interessados: [], notificacoes: [],
  });
  return estado.banco.tabelas;
}
const pagina = (extra = {}) => ({ ativa: true, slug: 'ana-fit', titulo: 'Treino com a Ana', apresentacao: 'Musculação e corrida.', whatsapp: '(11) 91234-5678', formulario: true, servicos: [{ id: 'm1', nome: 'Consultoria online', preco: '199,90' }, { id: 'm2', nome: 'Presencial', preco: 350 }], ...extra });
const pedido = (extra = {}) => ({ nome: 'João Silva', telefone: '(11) 98888-7777', consentimento: true, ...extra });

test('slug e validação da página', () => {
  assert.equal(slugDe('Ana Paula Fit!'), 'ana-paula-fit');
  assert.equal(slugDe('Édu Ñandú'), 'edu-nandu');
  assert.ok(limparPagina(pagina({ slug: 'admin' })).erro, 'endereço reservado');
  assert.ok(limparPagina(pagina({ slug: 'a' })).erro, 'curto demais');
  assert.ok(limparPagina(pagina({ slug: '' })).erro, 'ligar exige endereço');
  assert.ok(limparPagina(pagina({ whatsapp: '123' })).erro);
  assert.ok(limparPagina(pagina({ servicos: [{ nome: 'X', preco: -5 }] })).erro);
  assert.ok(limparPagina(pagina({ servicos: [{ nome: '' }] })).erro);
  assert.ok(limparPagina(pagina({ formulario: false, botaoWhatsapp: false })).erro, 'sem nenhum contato');
  const ok = limparPagina(pagina());
  assert.equal(ok.pagina.whatsapp, '11912345678');
  assert.equal(ok.pagina.mostrarPrecos, false, 'preço público vem desligado');
  assert.equal(ok.pagina.servicos[0].preco, 199.9);
  assert.ok(limparPagina({ ativa: false, slug: '', servicos: [] }).pagina, 'rascunho sem endereço pode ser salvo');
  assert.ok(limparInteresse(pedido({ consentimento: false })).erro);
  assert.ok(limparInteresse(pedido({ telefone: '123' })).erro);
  assert.ok(limparInteresse(pedido({ servico: 'zzz' }), [{ id: 'm1', nome: 'X' }]).erro);
});

test('personal salva, liga e a página aparece só enquanto ligada; preço só se ele mostrar', async () => {
  const t = preparar();
  estado.usuario = null;
  assert.equal((await chamar(api, 'GET', { slug: 'ana-fit' })).codigo, 404, 'nada publicado ainda');

  estado.usuario = treinador();
  const salvo = await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina({ ativa: false }) });
  assert.equal(salvo.codigo, 200);
  assert.equal(t.treinadores[0].pagina_slug, 'ana-fit');
  estado.usuario = null;
  assert.equal((await chamar(api, 'GET', { slug: 'ana-fit' })).codigo, 404, 'desligada = não existe');

  estado.usuario = treinador();
  await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina() });
  estado.usuario = null;
  const v = await chamar(api, 'GET', { slug: 'ana-fit' });
  assert.equal(v.codigo, 200);
  assert.equal(v.corpo.pagina.titulo, 'Treino com a Ana');
  assert.equal(v.corpo.pagina.whatsapp, '11912345678');
  assert.deepEqual(v.corpo.pagina.servicos.map((s) => s.preco), [null, null], 'preço escondido por padrão');
  const texto = JSON.stringify(v.corpo);
  assert.ok(!texto.includes('segredo'), 'nada de e-mail, pix ou id do personal');

  estado.usuario = treinador();
  await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina({ mostrarPrecos: true }) });
  estado.usuario = null;
  assert.deepEqual((await chamar(api, 'GET', { slug: 'ana-fit' })).corpo.pagina.servicos.map((s) => s.preco), [199.9, 350]);
});

test('endereço é único e só o personal logado edita', async () => {
  preparar();
  estado.usuario = treinador('t1');
  await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina() });
  estado.usuario = treinador('t2');
  const r = await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina() });
  assert.equal(r.codigo, 409);
  estado.usuario = aluno();
  assert.equal((await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina() })).codigo, 403, 'aluno não edita');
  assert.equal((await chamar(api, 'GET', { acao: 'interessados' })).codigo, 403);
});

test('"Quero treinar": guarda o contato, avisa o personal e só ele enxerga', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina() });
  estado.usuario = null;
  assert.equal((await chamar(api, 'POST', { slug: 'ana-fit' }, pedido({ consentimento: false }))).codigo, 400);
  const r = await chamar(api, 'POST', { slug: 'ana-fit' }, pedido({ servico: 'm2', mensagem: 'Quero começar em janeiro', email: 'JOAO@x.com' }));
  assert.equal(r.codigo, 200);
  assert.equal(t.interessados.length, 1);
  assert.equal(t.interessados[0].treinador_id, 't1');
  assert.equal(t.interessados[0].servico, 'Presencial');
  assert.equal(t.interessados[0].telefone, '11988887777');
  assert.equal(t.interessados[0].email, 'joao@x.com');
  assert.equal(t.notificacoes.length, 1, 'o personal recebe o aviso');
  assert.equal(t.notificacoes[0].tipo, 'interessado');

  estado.usuario = treinador('t2');
  assert.equal((await chamar(api, 'GET', { acao: 'interessados' })).corpo.interessados.length, 0, 'outro personal não vê');
  estado.usuario = treinador();
  const lista = await chamar(api, 'GET', { acao: 'interessados' });
  assert.equal(lista.corpo.novos, 1);
  const id = lista.corpo.interessados[0].id;
  estado.usuario = treinador('t2');
  await chamar(api, 'POST', { acao: 'interessado' }, { id, status: 'descartado' });
  assert.equal(t.interessados[0].status, 'novo', 'outro personal não altera');
  estado.usuario = treinador();
  assert.equal((await chamar(api, 'POST', { acao: 'interessado' }, { id, status: 'zzz' })).codigo, 400);
  await chamar(api, 'POST', { acao: 'interessado' }, { id, status: 'contatado' });
  assert.equal(t.interessados[0].status, 'contatado');
  assert.ok(t.interessados[0].contatado_em);
});

test('formulário desligado, campo-isca e limite por pessoa', async () => {
  const t = preparar();
  estado.usuario = treinador();
  await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina() });
  estado.usuario = null;
  const isca = await chamar(api, 'POST', { slug: 'ana-fit' }, pedido({ site: 'http://spam' }));
  assert.equal(isca.codigo, 200);
  assert.equal(t.interessados.length, 0, 'bot não grava nada');
  for (let i = 0; i < 3; i++) assert.equal((await chamar(api, 'POST', { slug: 'ana-fit' }, pedido())).codigo, 200);
  assert.equal((await chamar(api, 'POST', { slug: 'ana-fit' }, pedido())).codigo, 429, 'quarto pedido seguido é barrado');

  estado.usuario = treinador();
  await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina({ formulario: false }) });
  estado.usuario = null;
  assert.equal((await chamar(api, 'POST', { slug: 'ana-fit' }, pedido())).codigo, 404, 'formulário desligado pelo personal');
  assert.equal((await chamar(api, 'GET', { slug: 'ana-fit' })).corpo.pagina.formulario, false);
});

test('contatos com mais de 90 dias são apagados', async () => {
  const t = preparar();
  const agora = Date.now();
  t.interessados.push({ id: 'i1', treinador_id: 't1', nome: 'Velho', telefone: '1', status: 'novo', created_at: new Date(agora - 100 * 86400000).toISOString() });
  t.interessados.push({ id: 'i2', treinador_id: 't1', nome: 'Novo', telefone: '2', status: 'novo', created_at: new Date(agora - 5 * 86400000).toISOString() });
  const r = await apagarInteressadosAntigos({ supabase: estado.banco, agora });
  assert.equal(r.apagados, 1);
  assert.deepEqual(t.interessados.map((i) => i.id), ['i2']);
});
