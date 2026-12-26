// O mapa de atalhos (Ação do personal, botão + do aluno, tela Negócio) segue as regras de navegação: sem repetir destino,
// sem repetir o que o menu inferior já oferece e só com rotas que existem.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const mapa = () => import(pathToFileURL(path.join(__dirname, '../../src/lib/navegacao.js')).href);
const APP = fs.readFileSync(path.join(__dirname, '../../src/App.jsx'), 'utf8');
const ROTAS = [...APP.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
const existe = (destino) => {
  const caminho = String(destino).split('?')[0];
  const partes = caminho.split('/').filter(Boolean);
  const cauda = partes.slice(1).join('/'); // sem /treinador ou /aluno
  return ROTAS.some((r) => {
    const re = new RegExp(`^${r.replace(/^\//, '').replace(/:[^/]+/g, '[^/]+')}$`);
    return re.test(partes.join('/')) || (partes.length > 1 && re.test(cauda)) || (partes.length === 1 && r === `/${partes[0]}`);
  });
};
const DO_MENU_INFERIOR = ['/treinador', '/treinador/agenda', '/treinador/alunos', '/treinador/negocio', '/aluno', '/aluno/treino', '/aluno/avaliacao?aba=avaliacoes', '/aluno/perfil'];

test('o menu do personal tem 4 lugares e a Ação no meio (Hoje, Alunos, Ação, Agenda, Negócio): teto de 5, todos com rota que existe', async () => {
  const { MENU_TREINADOR } = await mapa();
  assert.deepEqual(MENU_TREINADOR.map((m) => m.chave), ['hoje', 'alunos', 'agenda', 'negocio']);
  assert.equal(new Set(MENU_TREINADOR.map((m) => m.to)).size, 4);
  for (const m of MENU_TREINADOR) assert.ok(existe(m.to), m.to);
});

test('a Ação do personal tem 9 verbos (1 principal e 8), sem destino repetido e todos com rota que existe', async () => {
  const { ACOES_TREINADOR } = await mapa();
  assert.equal(ACOES_TREINADOR.principal.id, 'atender');
  const todas = [ACOES_TREINADOR.principal, ...ACOES_TREINADOR.acoes];
  assert.deepEqual(todas.map((a) => a.rotulo), ['Atender agora', 'Montar ou atribuir treino', 'Avaliar aluno', 'Vídeo para o aluno', 'Avisar', 'Cobrar', 'Vender aula ou pacote', 'Marcar horário', 'Abrir a ficha']);
  const destinos = todas.map((a) => (a.aluno ? a.destino('x') : a.destino()));
  const unicos = new Set(destinos.map((d) => d.replace(/\/x(\?|$)/, '/:id$1')));
  assert.equal(unicos.size, destinos.length, 'destino repetido na Ação');
  for (const d of destinos) assert.ok(!DO_MENU_INFERIOR.includes(d.split('?')[0]) || d.includes('?'), `${d} já está no menu inferior`);
  const semAluno = ACOES_TREINADOR.acoes.map((a) => a.geral).filter(Boolean);
  const base = [...destinos, ...semAluno].map((d) => d.split('?')[0]);
  assert.ok(base.every(existe), 'rota inexistente: ' + base.filter((d) => !existe(d)).join(', '));
});

test('o botão + do aluno tem 5 verbos: Começar treino em destaque, vídeo de técnica, Cheguei, Como você está hoje e Falar com meu personal', async () => {
  const { ACOES_ALUNO } = await mapa();
  assert.deepEqual(ACOES_ALUNO.acoes.map((a) => a.rotulo), ['Começar treino', 'Gravar vídeo de técnica', 'Cheguei', 'Como você está hoje', 'Falar com meu personal']);
  assert.deepEqual(ACOES_ALUNO.acoes.map((a) => a.id), ['comecar', 'tecnica', 'cheguei', 'checkin', 'falar']);
  const destinos = ACOES_ALUNO.acoes.filter((a) => a.destino).map((a) => a.destino);
  assert.equal(new Set(destinos).size, destinos.length);
  for (const d of destinos) assert.ok(existe(d), d);
  assert.ok(ACOES_ALUNO.acoes.every((a) => a.destino || a.fazer));
});

test('o mapa inteiro (menu, + do personal, + do aluno e Mais) só leva a telas que existem no App.jsx', async () => {
  const { destinosDoMapa } = await mapa();
  const destinos = destinosDoMapa();
  assert.ok(destinos.length >= 12, `o mapa tem poucos destinos (${destinos.length})`);
  for (const d of destinos) {
    assert.match(d, /^\/(treinador|aluno|sessao)(\/|$)/, `${d} não é uma tela do personal nem do aluno`);
    assert.ok(!d.includes('?'), `${d} devia vir sem parâmetro`);
    assert.ok(existe(d), `rota inexistente: ${d}`);
  }
});

test('a tela Negócio segue a ordem (receber, crescer, o que anda sozinho, conta), uma linha por assunto, sem repetir o menu', async () => {
  const { BLOCOS_NEGOCIO } = await mapa();
  assert.deepEqual(BLOCOS_NEGOCIO.map((b) => b.chave), ['receber', 'crescer', 'automatico', 'conta']);
  const todos = BLOCOS_NEGOCIO.flatMap((b) => b.itens);
  assert.equal(new Set(todos.map((i) => i.to)).size, todos.length, 'item repetido em Negócio');
  for (const i of todos) {
    assert.ok(i.nome, i.to);
    assert.ok(!['/treinador', '/treinador/agenda', '/treinador/alunos'].includes(i.to), `${i.nome} já está no menu inferior`);
    assert.ok(existe(i.to), i.to);
  }
});

// "Vender" é a exceção aprovada no protótipo: vende-se para um aluno pela Ação e para quem ainda não é aluno pelo Negócio.
test('Negócio e Ação não levam ao mesmo lugar (fora o Vender, que serve aos dois)', async () => {
  const { ACOES_TREINADOR, BLOCOS_NEGOCIO } = await mapa();
  const noNegocio = BLOCOS_NEGOCIO.flatMap((b) => b.itens.map((i) => i.to.split('?')[0]));
  const daAcao = ACOES_TREINADOR.acoes.filter((a) => a.geral && a.id !== 'vender').map((a) => a.geral.split('?')[0]);
  assert.deepEqual(daAcao.filter((d) => noNegocio.includes(d) && d !== '/treinador/mensagens'), []);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Catálogo "Buscar função": nasce da mesma fonte do mapa e não pode se desencontrar dele.
test('catálogo: ids e nomes únicos, todo item com grupo, frase e palavras de busca, e só rotas que existem', async () => {
  const { FUNCOES_TREINADOR, FUNCOES_ALUNO, GRUPOS_FUNCOES, destinosDoCatalogo } = await mapa();
  for (const [papel, lista] of [['treinador', FUNCOES_TREINADOR], ['aluno', FUNCOES_ALUNO]]) {
    assert.equal(new Set(lista.map((f) => f.id)).size, lista.length, `${papel}: id repetido`);
    assert.equal(new Set(lista.map((f) => f.nome)).size, lista.length, `${papel}: nome repetido`);
    for (const f of lista) {
      assert.ok(GRUPOS_FUNCOES.includes(f.grupo), `${f.id}: grupo desconhecido`);
      assert.ok(f.detalhe && f.detalhe.length > 15, `${f.id}: falta a frase do que faz`);
      assert.ok(f.busca && f.busca.split(' ').length >= 3, `${f.id}: faltam palavras de busca`);
      assert.ok(f.icone, `${f.id}: falta o ícone`);
      if (f.aluno) assert.equal(typeof f.destino, 'function', `${f.id}: função de aluno precisa do destino com o aluno`);
    }
    for (const d of destinosDoCatalogo(lista)) assert.ok(existe(d), `${papel}: rota inexistente ${d}`);
  }
});

test('catálogo: tudo que o menu, a Ação e o Negócio oferecem também aparece na busca (nunca se desencontram)', async () => {
  const { FUNCOES_TREINADOR, FUNCOES_ALUNO, destinosDoCatalogo, destinosDoMapa, MENU_TREINADOR, ACOES_TREINADOR, ACOES_ALUNO } = await mapa();
  const noCatalogoT = new Set(destinosDoCatalogo(FUNCOES_TREINADOR).map((d) => d.replace(/\/x$/, '')));
  const noCatalogoA = new Set(destinosDoCatalogo(FUNCOES_ALUNO));
  const ehDoAluno = (d) => d === '/aluno' || d.startsWith('/aluno/');
  const faltam = [];
  for (const d of destinosDoMapa()) {
    if (d === '/sessao') continue;
    const conj = ehDoAluno(d) ? noCatalogoA : noCatalogoT;
    const semId = d.replace(/\/x$/, '');
    if (![...conj].some((c) => c === d || c === semId || c.replace(/\/x(\/|$)/, '/$1') === d || c.startsWith(d + '/') || d.startsWith(c + '/'))) faltam.push(d);
  }
  // Menu de baixo, atalhos do dia e telas que moram só no menu inferior: a busca também os acha, mesmo os que já estão a um toque.
  const esperados = ['/treinador', '/treinador/agenda', '/treinador/alunos', '/treinador/mensagens', '/treinador/financeiro', '/treinador/contabilidade', '/treinador/pagina', '/treinador/regras', '/treinador/perfil'];
  for (const d of esperados) assert.ok(noCatalogoT.has(d), `${d} não está na busca`);
  assert.deepEqual(faltam.filter((d) => !MENU_TREINADOR.some((m) => m.to === d)), [], 'destinos do mapa fora do catálogo');
  for (const a of ACOES_TREINADOR.acoes) assert.ok(FUNCOES_TREINADOR.some((f) => f.id === a.id), `Ação: ${a.id} não está no catálogo`);
  assert.ok(FUNCOES_TREINADOR.some((f) => f.id === ACOES_TREINADOR.principal.id));
  for (const a of ACOES_ALUNO.acoes) assert.ok(FUNCOES_ALUNO.some((f) => f.id === a.id), `+ do aluno: ${a.id} não está no catálogo`);
});

test('catálogo: o nome que ensina é o mesmo em toda parte (menu, Ação e busca)', async () => {
  const { FUNCOES_TREINADOR, FUNCOES_ALUNO, BLOCOS_NEGOCIO, ACOES_TREINADOR, ACOES_ALUNO } = await mapa();
  const nomeT = Object.fromEntries(FUNCOES_TREINADOR.map((f) => [f.id, f.nome]));
  const nomeA = Object.fromEntries(FUNCOES_ALUNO.map((f) => [f.id, f.nome]));
  // Na Ação o verbo é curto (o aluno já está escolhido em cima); na busca o nome diz o assunto inteiro.
  for (const a of ACOES_TREINADOR.acoes) { const curto = { cobrar: 'Cobrar' }; assert.equal(a.rotulo, curto[a.id] || nomeT[a.id], a.id); }
  for (const a of ACOES_ALUNO.acoes) assert.equal(a.rotulo, nomeA[a.id], a.id);
  const negocio = Object.fromEntries(BLOCOS_NEGOCIO.flatMap((b) => b.itens).map((i) => [i.to, i.nome]));
  assert.equal(negocio['/treinador/contabilidade'], nomeT.contabilidade);
});

test('busca: a palavra que o usuário usaria acha a função certa na primeira tentativa', async () => {
  const { FUNCOES_TREINADOR, FUNCOES_ALUNO, buscarFuncoes } = await mapa();
  const top = (lista, texto, n = 3) => buscarFuncoes(lista, texto).slice(0, n).map((f) => f.id);
  const casos = [
    ['gravar vídeo para o aluno', 'video-aluno'], ['vídeo', 'video-aluno'], ['video do aluno', 'videos-corrigir'], ['gravar', 'video-aluno'],
    ['avaliar aluno', 'avaliar'], ['avaliação', 'avaliar'], ['modelos de avaliação', 'modelos-avaliacao'], ['biblioteca de exercícios', 'biblioteca-exercicios'],
    ['exercício', 'biblioteca-exercicios'], ['biblioteca', 'biblioteca-treinos'], ['montar periodização', 'periodizacao'], ['periodização', 'periodizacao'],
    ['vender pacote', 'vender'], ['pacote', 'vender'], ['vender', 'vender'], ['avaliação avulsa', 'avaliacao-avulsa'], ['contabilidade', 'contabilidade'],
    ['leads', 'pagina'], ['vídeos para corrigir', 'videos-corrigir'], ['mensagens', 'mensagens'], ['automações', 'automacoes'], ['aula ao vivo', 'aula-ao-vivo'],
    ['bracelete', 'aula-ao-vivo'], ['relatório pdf', 'relatorio'], ['relatório', 'relatorio'], ['pix', 'cobrar'], ['agenda', 'agenda'],
    ['imposto', 'contabilidade'], ['atender', 'atender'], ['retenção', 'sumindo'], ['fila', 'fila'], ['pedidos', 'pedidos'],
  ];
  for (const [texto, id] of casos) assert.ok(top(FUNCOES_TREINADOR, texto).includes(id), `"${texto}" devia achar ${id}: ${top(FUNCOES_TREINADOR, texto, 5).join(', ')}`);
  const alunos = [['pagar mensalidade', 'pagamentos'], ['pix', 'pagamentos'], ['agenda', 'agenda'], ['gravar vídeo de técnica', 'tecnica'], ['vídeo', 'tecnica'], ['bracelete', 'bracelete'], ['cheguei', 'cheguei'], ['meus vídeos', 'meus-videos'], ['falar', 'falar']];
  for (const [texto, id] of alunos) assert.ok(top(FUNCOES_ALUNO, texto).includes(id), `aluno: "${texto}" devia achar ${id}: ${top(FUNCOES_ALUNO, texto, 5).join(', ')}`);
  assert.deepEqual(buscarFuncoes(FUNCOES_TREINADOR, 'xyzzy'), [], 'texto sem relação não acha nada');
  assert.equal(buscarFuncoes(FUNCOES_TREINADOR, '').length, FUNCOES_TREINADOR.length, 'sem texto, a lista inteira');
  assert.equal(buscarFuncoes(FUNCOES_TREINADOR, '  VÍDEO  ')[0].id, buscarFuncoes(FUNCOES_TREINADOR, 'video')[0].id, 'ignora acento, maiúscula e espaço');
});

test('vender ligado ou desligado: vendasLigadas segue a regra do personal (padrão: ligado)', async () => {
  const { vendasLigadas } = await import(pathToFileURL(path.join(__dirname, '../../src/lib/regras.js')).href);
  assert.equal(vendasLigadas(null), true);
  assert.equal(vendasLigadas({}), true);
  assert.equal(vendasLigadas({ vendas: {} }), true);
  assert.equal(vendasLigadas({ vendas: { ativo: true } }), true);
  assert.equal(vendasLigadas({ vendas: { ativo: false } }), false);
});

test('a Ação mostra Vender mesmo desligado: a ação traz a regra, a explicação e o caminho para ligar', async () => {
  const { ACOES_TREINADOR } = await mapa();
  const vender = ACOES_TREINADOR.acoes.find((a) => a.id === 'vender');
  assert.equal(vender.recurso.chave, 'vendas');
  assert.ok(vender.recurso.desligado.length > 20);
  assert.ok(existe(vender.recurso.ligar));
});
