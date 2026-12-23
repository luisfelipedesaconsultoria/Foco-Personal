// O mapa de atalhos (botão + do personal e do aluno, tela Mais) segue as regras de navegação: sem repetir destino,
// sem repetir o que o menu inferior já oferece, só rotas que existem e grupos de 3 botões.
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
const DO_MENU_INFERIOR = ['/treinador', '/treinador/agenda', '/treinador/alunos', '/treinador/mais', '/treinador/atencao', '/aluno', '/aluno/treino', '/aluno/avaliacao?aba=avaliacoes', '/aluno/perfil'];

test('o botão + do personal tem 1 principal e 3 grupos de 3 ações (treino, falar e receber, crescer) mais o grupo Vender, sem destino repetido nem coisa do menu inferior', async () => {
  const { ACOES_TREINADOR } = await mapa();
  assert.deepEqual(ACOES_TREINADOR.grupos.map((g) => g.titulo), ['Treino e avaliação', 'Falar e receber', 'Crescer', 'Vender']);
  const destinos = [];
  for (const g of ACOES_TREINADOR.grupos) {
    // O grupo Vender (o personal liga e desliga em Financeiro > Planos) cresce com as vendas; os outros são sempre uma linha de 3.
    if (g.vendas) assert.ok(g.acoes.length >= 1 && g.acoes.length <= 3, g.titulo);
    else assert.equal(g.acoes.length, 3, g.titulo);
    for (const a of g.acoes) destinos.push(a.aluno ? a.destino('x') : a.destino());
  }
  destinos.push(ACOES_TREINADOR.principal.destino('x'));
  const base = destinos.map((d) => d.split('?')[0]);
  // "Atribuir treino" e "Avaliar" abrem a ficha do aluno: o mesmo caminho com ação diferente é aceito; o resto não se repete.
  const unicos = new Set(destinos.map((d) => d.replace(/\/x(\?|$)/, '/:id$1')));
  assert.equal(unicos.size, destinos.length, 'destino repetido no +');
  for (const d of destinos) assert.ok(!DO_MENU_INFERIOR.includes(d.split('?')[0]) || d.includes('?'), `${d} já está no menu inferior`);
  assert.ok(base.every(existe), 'rota inexistente: ' + base.filter((d) => !existe(d)).join(', '));
});

test('o botão + do aluno tem o treino como principal e até 6 ações, todas com destino que existe', async () => {
  const { ACOES_ALUNO } = await mapa();
  assert.equal(ACOES_ALUNO.principal.destino, '/sessao');
  assert.ok(ACOES_ALUNO.acoes.length <= 6);
  const destinos = ACOES_ALUNO.acoes.filter((a) => a.destino).map((a) => a.destino);
  assert.equal(new Set(destinos).size, destinos.length);
  for (const d of [ACOES_ALUNO.principal.destino, ...destinos]) assert.ok(existe(d), d);
  assert.ok(ACOES_ALUNO.acoes.every((a) => a.destino || a.fazer));
});

test('o mapa inteiro (+ do personal, + do aluno e Mais) só leva a telas que existem no App.jsx', async () => {
  const { destinosDoMapa } = await mapa();
  const destinos = destinosDoMapa();
  assert.ok(destinos.length >= 20, `o mapa tem poucos destinos (${destinos.length})`);
  for (const d of destinos) {
    assert.match(d, /^\/(treinador|aluno|sessao)(\/|$)/, `${d} não é uma tela do personal nem do aluno`);
    assert.ok(!d.includes('?'), `${d} devia vir sem parâmetro`);
    assert.ok(existe(d), `rota inexistente: ${d}`);
  }
});

test('a tela Mais segue a ordem do negócio (atrair, entregar e reter, receber, conta) sem repetir o que o menu inferior já tem', async () => {
  const { BLOCOS_MAIS } = await mapa();
  assert.deepEqual(BLOCOS_MAIS.map((b) => b.chave), ['atrair', 'reter', 'receber', 'conta']);
  const todos = BLOCOS_MAIS.flatMap((b) => b.itens);
  assert.equal(new Set(todos.map((i) => i.to)).size, todos.length, 'item repetido em Mais');
  for (const i of todos) {
    assert.ok(i.detalhe && i.detalhe.length > 10, i.nome);
    assert.ok(!['/treinador', '/treinador/agenda', '/treinador/alunos', '/treinador/atencao'].includes(i.to), `${i.nome} já está no menu inferior`);
    assert.ok(existe(i.to), i.to);
  }
});

test('Mais e o + não levam ao mesmo lugar: o que o + faz não vira linha de Mais', async () => {
  const { ACOES_TREINADOR, BLOCOS_MAIS } = await mapa();
  const noMais = BLOCOS_MAIS.flatMap((b) => b.itens.map((i) => i.to.split('?')[0]));
  const doMais = ACOES_TREINADOR.grupos.flatMap((g) => g.acoes).filter((a) => !a.aluno).map((a) => a.destino().split('?')[0]);
  assert.deepEqual(doMais.filter((d) => noMais.includes(d)), []);
});
