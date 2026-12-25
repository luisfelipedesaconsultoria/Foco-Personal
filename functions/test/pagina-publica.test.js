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

// ---- Página de vendas + pré-cadastro por plano ----
const URL_OK = 'https://firebasestorage.googleapis.com/v0/b/foco.appspot.com/o/avatars%2Fu-t1%2Fpagina-1.jpg?alt=media&token=x';
const vendas = (extra = {}) => ({ ativo: true, modelo: 'elite', cores: { principal: '#C9A45C', destaque: 'vermelho' }, capa: URL_OK, galeria: [URL_OK, 'https://evil.com/x.jpg'], headline: 'Seu corpo, seu plano', dores: ['a', '', 'b'], resultados: [{ numero: '120', rotulo: 'alunos' }, { numero: '', rotulo: 'x' }], depoimentos: [{ nome: 'Carla', texto: 'Mudou minha vida', resultado: '-9 kg' }, { nome: '', texto: 'sem nome' }], mostrarPix: true, ...extra });

test('página de vendas: valida modelo, cores, imagens só da pasta do personal e exige plano', () => {
  const r = limparPagina(pagina({ vendas: vendas() }), 'u-t1');
  assert.ok(r.pagina, r.erro);
  const v = r.pagina.vendas;
  assert.equal(v.modelo, 'elite');
  assert.equal(v.cores.principal, '#c9a45c');
  assert.equal(v.cores.destaque, null, 'cor inválida é descartada');
  assert.equal(v.capa, URL_OK);
  assert.deepEqual(v.galeria, [URL_OK], 'link de fora é descartado');
  assert.deepEqual(v.dores, ['a', 'b']);
  assert.equal(v.resultados.length, 1);
  assert.equal(v.depoimentos.length, 1, 'o texto fica guardado');
  assert.equal(v.autorizacaoDepoimentos, null, 'sem autorização registrada');
  assert.equal(r.pagina.mostrarPrecos, true, 'página de vendas mostra os preços');
  // imagem de outra pasta não passa
  assert.equal(limparPagina(pagina({ vendas: vendas({ capa: URL_OK }) }), 'u-outro').pagina.vendas.capa, null);
  assert.equal(limparPagina(pagina({ vendas: vendas({ modelo: 'zzz' }) }), 'u-t1').pagina.vendas.modelo, 'energia');
  assert.ok(limparPagina(pagina({ servicos: [], vendas: vendas() }), 'u-t1').erro, 'sem plano não liga a página de vendas');
  // só um plano em destaque
  const d = limparPagina(pagina({ servicos: [{ nome: 'A', preco: 10, destaque: true }, { nome: 'B', preco: 20, destaque: true }] }), 'u-t1');
  assert.deepEqual(d.pagina.servicos.map((s) => s.destaque), [true, false]);
  assert.ok(limparPagina(pagina({ servicos: [{ nome: 'A', precoDe: -1 }] }), 'u-t1').erro);
});

test('pré-cadastro pelo plano: marca o pedido, avisa o personal e só mostra o Pix se ele ligou', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const salvo = await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina({ vendas: vendas({ capa: null, galeria: [] }) }) });
  assert.equal(salvo.codigo, 200);
  estado.usuario = null;
  const pub = await chamar(api, 'GET', { slug: 'ana-fit' });
  assert.equal(pub.corpo.pagina.vendas.modelo, 'elite');
  assert.ok(!JSON.stringify(pub.corpo).includes('segredo'), 'a chave Pix não vai na página');

  assert.equal((await chamar(api, 'POST', { slug: 'ana-fit' }, pedido({ preCadastro: true }))).codigo, 400, 'pré-cadastro exige plano');
  const r = await chamar(api, 'POST', { slug: 'ana-fit' }, pedido({ preCadastro: true, servico: 'm2', mensagem: 'Emagrecer 8 kg' }));
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.preCadastro, true);
  assert.equal(r.corpo.pix.chave, 'segredo', 'Pix só depois do pré-cadastro e com o personal autorizando');
  assert.ok(t.interessados[0].mensagem.startsWith('[Pré-cadastro] Plano Presencial'));
  assert.match(t.notificacoes[0].titulo, /Pré-cadastro/);
  assert.match(t.notificacoes[0].corpo, /Aguardando a sua aprovação/);

  estado.usuario = treinador();
  const lista = await chamar(api, 'GET', { acao: 'interessados' });
  assert.equal(lista.corpo.interessados[0].preCadastro, true);

  // Pix desligado: o visitante não recebe a chave
  await chamar(api, 'POST', { acao: 'salvar' }, { pagina: pagina({ vendas: vendas({ capa: null, galeria: [], mostrarPix: false }) }) });
  estado.usuario = null;
  const r2 = await chamar(api, 'POST', { slug: 'ana-fit' }, pedido({ preCadastro: true, servico: 'm1', telefone: '(11) 97777-6666' }));
  assert.equal(r2.corpo.pix, null);
});

test('o preço mora no Financeiro: o serviço aponta para um plano e herda o nome e o preço, e a página acompanha quando o plano muda', async () => {
  const planos = [{ id: 'p1', nome: 'Mensal', valor: 15000, meses: 1 }, { id: 'p2', nome: 'Aula avulsa', valor: 9000, meses: 1, tipo: 'aula' }];
  const l = limparPagina(pagina({ mostrarPrecos: true, servicos: [{ nome: 'escrito à mão', preco: 1, planoId: 'p1' }, { nome: 'Outro', preco: 5, planoId: 'p2' }, { nome: 'Antigo', preco: 20 }] }), 'u1', planos);
  assert.equal(l.pagina.servicos[0].nome, 'Mensal');
  assert.equal(l.pagina.servicos[0].preco, 150);
  assert.equal(l.pagina.servicos[0].planoId, 'p1');
  assert.equal(l.pagina.servicos[1].planoId, undefined, 'produto avulso não vira serviço da página');
  assert.equal(l.pagina.servicos[1].preco, 5);
  assert.equal(l.pagina.servicos[2].preco, 20, 'página antiga segue com o que foi escrito');
  const t = { nome: 'Ana', pagina: l.pagina, planos_pagamento: [{ id: 'p1', nome: 'Mensal Plus', valor: 18000, meses: 1 }] };
  const publica = require('../lib/pagina').paginaPublica(t, t.pagina);
  assert.equal(publica.servicos[0].nome, 'Mensal Plus');
  assert.equal(publica.servicos[0].preco, 180);
});

test('WhatsApp e CREF moram no Perfil (vitrine): a página pública lê de lá, e a página antiga segue com o contato que guardou', () => {
  const { paginaPublica, contatoDe } = require('../lib/pagina');
  const base = { ativa: true, slug: 'ana-fit', botaoWhatsapp: true, formulario: true, servicos: [], whatsapp: '11911112222', cref: 'antigo' };
  const novo = { nome: 'Ana', vitrine: { whatsapp: '(11) 95555-4444', cref: '012345-G/SP' }, pagina: base };
  assert.deepEqual(contatoDe(novo, base), { whatsapp: '11955554444', cref: '012345-G/SP' }, 'o Perfil manda');
  const publica = paginaPublica(novo, base);
  assert.equal(publica.whatsapp, '11955554444');
  assert.equal(publica.cref, '012345-G/SP');
  const antigo = { nome: 'Bia', vitrine: {}, pagina: base };
  assert.equal(paginaPublica(antigo, base).whatsapp, '11911112222', 'sem Perfil preenchido, vale o contato antigo da página');
  const semNada = paginaPublica({ nome: 'Cai', pagina: { ...base, whatsapp: '', cref: '' } }, { ...base, whatsapp: '', cref: '' });
  assert.equal(semNada.whatsapp, '', 'sem contato nenhum, o botão do WhatsApp some');
  const salvo = limparPagina(pagina({ whatsapp: '', cref: '' }), 'u1', [], contatoDe(novo, {}));
  assert.equal(salvo.pagina.whatsapp, '11955554444', 'ao salvar a página, o contato vem do Perfil');
});

test('depoimentos só aparecem na página pública com a autorização registrada (com data)', () => {
  const { paginaPublica } = require('../lib/pagina');
  const sem = limparPagina(pagina({ vendas: vendas() }), 'u-t1').pagina;
  const t = { nome: 'Marcos', planos_pagamento: [], vitrine: {} };
  assert.deepEqual(paginaPublica(t, sem).vendas.depoimentos, [], 'sem autorização, nada é publicado');
  const com = limparPagina(pagina({ vendas: vendas({ autorizacaoDepoimentos: { ok: true, em: '2026-12-01T10:00:00.000Z' } }) }), 'u-t1').pagina;
  assert.deepEqual(com.vendas.autorizacaoDepoimentos, { ok: true, em: '2026-12-01T10:00:00.000Z' });
  assert.equal(paginaPublica(t, com).vendas.depoimentos.length, 1, 'com autorização, aparece');
  assert.equal(paginaPublica(t, com).vendas.autorizacaoDepoimentos, undefined, 'o carimbo não vai para o visitante');
  const futuro = limparPagina(pagina({ vendas: vendas({ autorizacaoDepoimentos: { ok: true, em: '2099-01-01T00:00:00.000Z' } }) }), 'u-t1').pagina;
  assert.ok(Date.parse(futuro.vendas.autorizacaoDepoimentos.em) <= Date.now() + 61000, 'data do futuro vira agora');
  const nao = limparPagina(pagina({ vendas: vendas({ autorizacaoDepoimentos: { ok: false } }) }), 'u-t1').pagina;
  assert.equal(nao.vendas.autorizacaoDepoimentos, null);
});
