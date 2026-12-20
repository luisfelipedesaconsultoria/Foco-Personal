// Testes sugeridos pela anamnese: quais testes valem para cada perfil, o que é bloqueado por segurança e quando o pedido sai sozinho.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { sugerirTestes, decidirPedido, INFO, BATERIAS_PUBLICAS, LIMITE } = require('../lib/testes-sugeridos');
const { validar } = require('../lib/diagnostico');

const HOJE = '2026-12-20';
const entrada = (perfil = {}, extra = {}) => ({
  perfil: { idade: 34, modalidade: 'musculacao', nivel: 'iniciante', objetivo: 'emagrecimento', restricoes: [], condicoes: [], ...perfil },
  respostas: {},
  aluno: { tipo: 'consultoria' },
  triagem: { nivel: 'verde' },
  ...extra,
});
const nomes = (s) => s.sugestoes.map((x) => x.nome);

test('todo teste citado existe na biblioteca de testes do app', () => {
  const fonte = fs.readFileSync(path.join(__dirname, '../../src/lib/testes.js'), 'utf8');
  const existentes = new Set([...fonte.matchAll(/nome: "([^"]+)"/g)].map((m) => m[1]));
  const usados = new Set([...Object.keys(INFO), ...Object.values(BATERIAS_PUBLICAS).flat(), ...Object.values(INFO).map((i) => i.adaptado).filter(Boolean)]);
  for (const n of ['Agachamento livre', 'Supino reto com barra']) usados.add(n);
  const faltando = [...usados].filter((n) => !existentes.has(n));
  assert.deepEqual(faltando, [], `testes que o app não conhece: ${faltando.join(', ')}`);
});

test('aluno online iniciante: pacote de entrada curto, simples e que ele faz sozinho', () => {
  const s = sugerirTestes(entrada(), { hoje: HOJE });
  assert.ok(s.pacote.length >= 2 && s.pacote.length <= 3);
  assert.ok(s.minutosDoPacote <= 15);
  for (const n of s.pacote) assert.equal(INFO[n].auto, true, `${n} não é de fazer sozinho`);
  assert.ok(s.sugestoes.length <= LIMITE);
  assert.ok(s.sugestoes.every((x) => x.motivo && ['essencial', 'recomendado', 'opcional'].includes(x.prioridade)));
  // Iniciante começa pela versão leve da flexão e da prancha, e diz de qual teste padrão ela vem.
  const flexao = s.sugestoes.find((x) => x.nome === 'Flexão de joelhos');
  assert.equal(flexao && flexao.adaptado, 'Flexão de braço');
});

test('avançado que quer força: carga estimada (1RM) só presencial e nada de pacote com carga', () => {
  const s = sugerirTestes(entrada({ nivel: 'avancado', objetivo: 'forca' }), { hoje: HOJE });
  const agach = s.sugestoes.find((x) => x.nome === 'Agachamento livre');
  assert.ok(agach && agach.modo === 'presencial');
  assert.ok(!s.pacote.includes('Agachamento livre'));
});

test('idoso com queda: triagem de risco primeiro, tudo com o personal e nenhum esforço máximo', () => {
  const s = sugerirTestes(entrada({ idade: 71 }, { respostas: { quedas: ['caiu', 'medo'] } }), { hoje: HOJE });
  assert.equal(s.publico, 'idosos');
  assert.equal(s.bateria, 'queda');
  assert.equal(s.sugestoes[0].nome, 'Timed Up and Go (segundos)');
  assert.ok(s.sugestoes.every((x) => x.modo === 'presencial'), 'quem caiu não faz teste sozinho');
  assert.deepEqual(s.pacote, []);
  assert.ok(!nomes(s).some((n) => INFO[n] && INFO[n].max));
  assert.ok(nomes(s).includes('Força de preensão manual (dinamômetro)'), '65+ entra a triagem de sarcopenia');
});

test('idoso sem queda: Senior Fitness Test e os simples podem ser feitos em casa', () => {
  const s = sugerirTestes(entrada({ idade: 66, modalidade: 'idosos' }), { hoje: HOJE });
  assert.equal(s.bateria, 'rikli');
  assert.ok(s.pacote.includes('Sentar e levantar da cadeira (30 s)'));
  assert.ok(!s.pacote.includes('Timed Up and Go (segundos)'));
});

test('sem a cadeira em casa, o teste da cadeira fica para o personal', () => {
  const s = sugerirTestes(entrada({}, { respostas: { recursos: ['rua'] } }), { hoje: HOJE });
  assert.equal(s.sugestoes.find((x) => x.nome === 'Sentar e levantar da cadeira (30 s)').modo, 'presencial');
  assert.ok(!s.pacote.includes('Sentar e levantar da cadeira (30 s)'));
});

test('saúde em vermelho: nada sai para o aluno e o motivo aparece', () => {
  const s = sugerirTestes(entrada({ condicoes: ['cardiopatia'] }, { triagem: { nivel: 'vermelho' } }), { hoje: HOJE });
  assert.deepEqual(s.pacote, []);
  assert.ok(s.sugestoes.every((x) => x.bloqueado));
  assert.match(s.avisos[0], /liberação médica/);
  assert.equal(decidirPedido(s, { tipo: 'consultoria', automatico: true }).motivo, 'saude');
});

test('gestante: sem esforço máximo, abdominal nem prancha', () => {
  const s = sugerirTestes(entrada({ condicoes: ['gestante'], nivel: 'avancado', objetivo: 'forca' }), { hoje: HOJE });
  assert.ok(!nomes(s).some((n) => /Prancha|Abdominal|Agachamento|Supino/.test(n)));
  assert.ok(s.avisos.some((a) => /gestação/.test(a)));
});

test('dor no ombro: a flexão sai (nem a versão de joelhos serve) e o personal é avisado', () => {
  const s = sugerirTestes(entrada({ restricoes: ['ombro'] }), { hoje: HOJE });
  assert.ok(!nomes(s).some((n) => /Flexão/.test(n)));
  assert.ok(s.avisos.some((a) => /Flexão de braço/.test(a)));
  assert.ok(nomes(s).includes('Alcance das mãos atrás das costas (centímetros)'));
});

test('menor de idade: bateria PROESP, nada de carga e nunca pacote sozinho', () => {
  const s = sugerirTestes(entrada({ idade: 14, modalidade: 'jovens' }), { hoje: HOJE });
  assert.equal(s.publico, 'jovens');
  assert.equal(s.bateria, 'proesp');
  assert.equal(nomes(s).length, 7);
  assert.deepEqual(s.pacote, []);
  assert.ok(s.sugestoes.every((x) => x.modo === 'presencial'));
  assert.ok(s.avisos.some((a) => /responsável/.test(a)));
});

test('concurso: bateria do edital escolhido, tudo essencial', () => {
  const s = sugerirTestes(entrada({}, { respostas: { concurso: 'pf' } }), { hoje: HOJE });
  assert.equal(s.publico, 'taf');
  assert.equal(s.bateria, 'pf2021');
  assert.ok(s.sugestoes.every((x) => x.prioridade === 'essencial'));
  assert.ok(nomes(s).includes('Nado de 50 m: tempo (segundos)'));
  assert.equal(sugerirTestes(entrada({ modalidade: 'taf' }), { hoje: HOJE }).bateria, 'espcex', 'sem edital usa as provas mais comuns');
});

test('atleta: teste do esporte; com joelho machucado vira bateria de retorno', () => {
  const futebol = sugerirTestes(entrada({ nivel: 'avancado' }, { respostas: { esporte: 'futebol' } }), { hoje: HOJE });
  assert.equal(futebol.publico, 'performance');
  assert.equal(futebol.bateria, 'campo');
  assert.ok(nomes(futebol).includes('Yo-Yo IR1: distância total (metros)'));
  const volta = sugerirTestes(entrada({ nivel: 'avancado', restricoes: ['joelho'] }, { respostas: { esporte: 'futebol' } }), { hoje: HOJE });
  assert.equal(volta.bateria, 'retorno');
  assert.ok(nomes(volta).includes('Salto unilateral em distância (single hop)'));
  assert.ok(volta.avisos.some((a) => /dois lados/.test(a)));
});

test('teste feito há menos de 90 dias não volta; mais antigo vira reteste', () => {
  const recente = sugerirTestes(entrada(), { hoje: HOJE, feitos: [{ nome: 'Caminhada de 6 minutos (metros)', data: '2026-11-25T10:00:00Z' }] });
  assert.ok(!nomes(recente).includes('Caminhada de 6 minutos (metros)'));
  const antigo = sugerirTestes(entrada(), { hoje: HOJE, feitos: [{ nome: 'Caminhada de 6 minutos (metros)', data: '2026-08-01T10:00:00Z' }] });
  assert.equal(antigo.sugestoes.find((x) => x.nome === 'Caminhada de 6 minutos (metros)').reteste, true);
});

test('decidir o pedido: online sai sozinho, aprovar antes, menor sempre espera, presencial nunca', () => {
  const s = sugerirTestes(entrada(), { hoje: HOJE });
  assert.deepEqual(decidirPedido(s, { tipo: 'consultoria', automatico: true }), { criar: true, enviar: true, testes: s.pacote });
  assert.equal(decidirPedido(s, { tipo: 'consultoria', automatico: false }).enviar, false);
  assert.equal(decidirPedido(s, { tipo: 'consultoria', automatico: true, menor: true }).enviar, false);
  assert.equal(decidirPedido(s, { tipo: 'presencial', automatico: true }).criar, false);
});

test('as perguntas novas da anamnese são validadas', () => {
  assert.deepEqual(validar({ esporte: 'futebol', concurso: 'pf', quedas: ['caiu', 'medo'], funcao: 'custa', recursos: ['cadeira', 'rua'] }).valor, { esporte: 'futebol', concurso: 'pf', funcao: 'custa', quedas: ['caiu', 'medo'], recursos: ['cadeira', 'rua'] });
  assert.match(validar({ esporte: 'xadrez' }).erro, /Esporte/);
  assert.match(validar({ quedas: ['voou'] }).erro, /quedas/);
  assert.deepEqual(validar({ quedas: ['nenhum'] }).valor, { quedas: ['nenhum'] });
});

test('as perguntas novas do formulário do aluno têm as mesmas opções que o servidor aceita', async () => {
  const { pathToFileURL } = require('node:url');
  const C = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'lib', 'diagnostico.js')).href);
  const T = require('../lib/testes-sugeridos');
  const valores = (lista) => lista.map(([v]) => v).sort();
  assert.deepEqual(valores(C.ESPORTES), [...T.ESPORTES, 'nenhum'].sort());
  assert.deepEqual(valores(C.CONCURSOS), [...T.CONCURSOS, 'nenhum'].sort());
  assert.deepEqual(valores(C.QUEDAS), [...T.QUEDAS, 'nenhum'].sort());
  assert.deepEqual(valores(C.FUNCOES), [...T.FUNCOES].sort());
  assert.deepEqual(valores(C.RECURSOS), [...T.RECURSOS, 'nenhum'].sort());
  // Quedas e a função da cadeira só aparecem para 60+; o material de teste, só para quem é online.
  const p = (id) => C.PERGUNTAS.find((x) => x.id === id);
  assert.equal(p('quedas').quando({}, { idade: 59, online: false }), false);
  assert.equal(p('quedas').quando({}, { idade: 60, online: false }), true);
  assert.equal(p('funcao').quando({}, null), false);
  assert.equal(p('recursos').quando({}, { idade: 30, online: true }), true);
  assert.equal(p('recursos').quando({}, { idade: 30, online: false }), false);
  const sem = C.progresso({}, { idade: 30, online: false }).total;
  assert.equal(C.progresso({}, { idade: 70, online: true }).total, sem + 3, 'quedas, função da cadeira e material entram no total');
});
