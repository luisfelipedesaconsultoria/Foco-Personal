// Assistente do personal: acolhimento, risco de abandono, marcos da meta, encaixe na agenda, dicas pelo diagnóstico e renovação de ciclo.
// O sistema prepara; o personal decide (perguntar, sozinho ou desligado). Troca de exercício, carga e saúde nunca saem daqui.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const api = require('../api/assistente');
const { rodarAssistente } = require('../jobs/assistente');
const A = require('../lib/assistente');
const { efetivas, validarDoPersonal, validarDoAluno } = require('../lib/regras');
const { hojeBR, somarDias } = require('../lib/agenda');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const HOJE = '2026-12-14'; // segunda
const noDia = (dia, hora = '12:00') => `${dia}T${hora}:00-03:00`;

// ---------- itens: o que cada ação diz ----------

test('acolhimento: só nos primeiros 14 dias; o tom vem do que o aluno contou', () => {
  const aluno = { id: 'a1', nome: 'Rebeca Vaz', created_at: noDia('2026-12-12') };
  const novo = A.itemAcolhimento({ aluno, respostas: { experiencia: 'nunca', dias: 3, cuidados: ['joelho'] }, hoje: HOJE });
  assert.equal(novo.tipo, 'acolhimento');
  assert.match(novo.detalhe, /há 2 dias.*3× por semana/);
  assert.match(novo.plano[0], /mais leve/);
  assert.ok(novo.plano.some((l) => /cuidado/.test(l)), 'cuidado informado vira linha do plano');
  assert.match(novo.mensagem, /Boas-vindas/);
  assert.ok(!/Rebeca Vaz/.test(novo.mensagem) && /Rebeca/.test(novo.mensagem), 'usa o primeiro nome');
  const experiente = A.itemAcolhimento({ aluno, respostas: { experiencia: 'mais2a' }, hoje: HOJE });
  assert.match(experiente.plano[0], /reconhecer o ritmo/);
  assert.equal(A.itemAcolhimento({ aluno: { ...aluno, created_at: noDia('2026-11-20') }, respostas: {}, hoje: HOJE }), null, 'passou de 14 dias');
});

test('abandono: não começou, ritmo abaixo do combinado; quem já sumiu é da Atenção', () => {
  const base = (extra = {}) => ({ aluno: { id: 'a1', nome: 'Caio Lima', created_at: noDia('2026-11-30'), meta_semanal: 3 }, respostas: { dias: 3 }, dias: new Set(), temTreino: true, hoje: HOJE, ...extra });
  const nc = A.itemAbandono(base());
  assert.equal(nc.chave, 'nao-comecou');
  assert.match(nc.detalhe, /ainda não fez o primeiro treino/);
  assert.equal(A.itemAbandono(base({ temTreino: false })), null, 'sem treino atribuído é outro assunto (Atenção)');
  assert.equal(A.itemAbandono(base({ aluno: { id: 'a1', nome: 'Caio', created_at: noDia('2026-12-12') } })), null, 'só 2 dias: ainda cedo');
  assert.equal(A.itemAbandono(base({ aluno: { id: 'a1', nome: 'Caio', created_at: noDia('2026-09-01') } })), null, 'não é mais recente');

  // 3 por semana = 6 em 2 semanas; fez 2 (≤ metade) e o último foi há 3 dias.
  const ritmo = A.itemAbandono(base({ dias: new Set(['2026-12-05', '2026-12-11']) }));
  assert.equal(ritmo.chave, 'ritmo|2026-12-11');
  assert.match(ritmo.detalhe, /2 treinos nas últimas 2 semanas, de 6 combinados/);
  assert.match(ritmo.mensagem, /2 de 6 treinos/);
  assert.equal(A.itemAbandono(base({ dias: new Set(['2026-12-02', '2026-12-04', '2026-12-08', '2026-12-10', '2026-12-12']) })), null, 'no ritmo');
  assert.equal(A.itemAbandono(base({ dias: new Set(['2026-12-05']) })), null, 'parado há 9 dias: já é "Sumiu"');
});

test('marcos da meta: metade, reta final e última semana, um por vez', () => {
  const aluno = { id: 'a1', nome: 'Rebeca Vaz' };
  const resp = { metaData: '2027-01-25', metaTexto: 'fechar o vestido' };
  const marco = (hoje, inicio = '2026-11-02') => A.itemMarco({ aluno, respostas: resp, inicio, hoje });
  assert.equal(marco('2026-11-20'), null, 'ainda não chegou na metade');
  const meio = marco('2026-12-14');
  assert.equal(meio.chave, 'meio|2027-01-25');
  assert.match(meio.mensagem, /metade do caminho.*fechar o vestido/);
  assert.equal(meio.link, null);
  const reta = marco('2027-01-05');
  assert.match(reta.chave, /^reta\|/);
  assert.match(reta.mensagem, /reta final/);
  assert.equal(reta.link.rotulo, 'Reavaliar');
  const ultima = marco('2027-01-22');
  assert.match(ultima.chave, /^ultima\|/);
  assert.equal(marco('2027-01-26'), null, 'meta já passou');
  assert.equal(A.itemMarco({ aluno, respostas: { metaData: '2026-12-30' }, inicio: '2026-12-10', hoje: HOJE }), null, 'prazo curto demais para marcos');
  assert.equal(A.itemMarco({ aluno, respostas: {}, inicio: '2026-11-02', hoje: HOJE }), null, 'sem meta com data');
});

test('dicas pelo diagnóstico: a mais relevante primeiro e sem repetir', () => {
  const aluno = { id: 'a1', nome: 'Rebeca Vaz' };
  const resp = { sono: 'menos6', estresse: 'alto', experiencia: 'nunca' };
  const primeira = A.itemDica({ aluno, respostas: resp, enviadas: new Set() });
  assert.equal(primeira.chave, 'sono');
  assert.equal(primeira.notificacao, 'dica');
  assert.match(primeira.detalhe, /dorme menos de 6 h/);
  assert.equal(A.itemDica({ aluno, respostas: resp, enviadas: new Set(['sono']) }).chave, 'dia-ruim');
  assert.equal(A.itemDica({ aluno, respostas: resp, enviadas: new Set(['sono', 'dia-ruim', 'ini-tecnica']) }), null);
  assert.equal(A.itemDica({ aluno, respostas: { sono: '7a8' }, enviadas: new Set() }), null, 'nada no que contou pede dica');
});

// ---------- encaixe na agenda ----------

const semanal = (dia, hora, extra = {}) => {
  // 2026-12-14 é segunda (dia 1): o dia 1+k cai em 14+k.
  const d = `2026-12-${String(13 + dia).padStart(2, '0')}`;
  return { id: `ag-${dia}-${hora}`, inicio: noDia(d, hora), duracao_min: 60, repete: 'semanal', ate: null, status: 'agendado', ...extra };
};

test('encaixe: usa os horários que o personal já atende, só os livres, em dias diferentes', () => {
  const agora = Date.parse(noDia(HOJE, '08:00'));
  const linhas = [semanal(1, '07:00'), semanal(1, '18:00'), semanal(2, '18:00'), semanal(3, '18:00'), semanal(3, '07:00')];
  const p = A.propostaDeAgenda({ n: 3, linhas, hoje: HOJE, agora });
  assert.equal(p.length, 3);
  assert.equal(new Set(p.map((x) => x.dia)).size, 3, 'dias diferentes');
  for (const x of p) assert.ok(['07:00', '18:00'].includes(x.hora), 'só horários que o personal já usa');
  for (const x of p) assert.ok(!linhas.some((l) => l.id === `ag-${x.dia}-${x.hora}`), 'nunca em cima de um atendimento');
  assert.deepEqual(A.propostaDeAgenda({ n: 2, linhas: [], hoje: HOJE, agora }), [], 'sem agenda para servir de modelo, não propõe');
  assert.deepEqual(A.propostaDeAgenda({ n: 2, linhas: [semanal(1, '07:00', { status: 'cancelado' })], hoje: HOJE, agora }), []);
  // Pede mais dias do que cabem: não inventa.
  const cheia = [];
  for (let dia = 1; dia <= 6; dia += 1) cheia.push(semanal(dia, '18:00'));
  assert.deepEqual(A.propostaDeAgenda({ n: 2, linhas: cheia, hoje: HOJE, agora }), []);
});

// ---------- regras do personal ----------

test('regras: padrões, "sozinho" só em mensagem e dica, exceção por aluno', () => {
  const ef = efetivas({ id: 't1' }, { id: 'a1' }).assistente;
  assert.deepEqual(ef, { acolhimento: 'perguntar', abandono: 'perguntar', marco: 'perguntar', dicas: 'desligado', agenda: 'perguntar', renovar: 'perguntar' });
  assert.equal(validarDoPersonal({}, { assistente: { abandono: 'sozinho' } }).valor.assistente.abandono, 'sozinho');
  assert.ok(validarDoPersonal({}, { assistente: { agenda: 'sozinho' } }).erro, 'agenda nunca roda sozinha');
  assert.ok(validarDoPersonal({}, { assistente: { renovar: 'sozinho' } }).erro, 'ciclo nunca roda sozinho');
  assert.ok(validarDoPersonal({}, { assistente: { marco: 'sempre' } }).erro);
  const personal = { id: 't1', regras: { assistente: { marco: 'sozinho' } } };
  assert.equal(efetivas(personal, { id: 'a1' }).assistente.marco, 'sozinho');
  const aluno = { id: 'a1', regras: validarDoAluno({}, { assistente: { marco: 'desligado' } }).valor };
  assert.equal(efetivas(personal, aluno).assistente.marco, 'desligado', 'a exceção do aluno vale');
  assert.equal(validarDoAluno(aluno.regras, { assistente: { marco: null } }).valor.assistente, undefined, 'null devolve ao padrão do personal');
});

// ---------- API e job ----------

const dia = (n) => somarDias(hojeBR(), n);
const iso = (n, hora = '12:00') => noDia(dia(n), hora);
const sessao = (alunoId, n, id) => ({ id: `s-${alunoId}-${id}`, aluno_id: alunoId, iniciada_em: iso(n), series_feitas: 5 });

function montar({ regras = {}, alunos, diagnosticos, sessoes = [], agenda = [] } = {}) {
  arquivos.pushes.length = 0;
  estado.usuario = treinador();
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Personal', plano: 'ativo', regras, automacoes: {}, push_token: 'tok-t1' },
      { id: 't2', nome: 'Outro', plano: 'ativo', regras: {}, automacoes: {} },
    ],
    alunos: alunos || [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', tipo: 'presencial', push_token: 'tok-a1', created_at: iso(-3), rotina: null, meta_semanal: null },
      { id: 'a9', treinador_id: 't2', nome: 'De Outro', status: 'ativo', tipo: 'presencial', push_token: 'tok-a9', created_at: iso(-3), rotina: null },
    ],
    diagnosticos_aluno: diagnosticos || [{ aluno_id: 'a1', respostas: { dias: 2, experiencia: 'nunca', sono: 'menos6' }, respondido_em: iso(-3), atualizado_em: iso(-3) }],
    treinos_atribuidos: [], treino_sessoes: sessoes, agenda, notificacoes: [], automacao_envios: [], contatos: [],
  });
  return estado.banco.tabelas;
}
const lista = async () => (await chamar(api, 'GET')).corpo;

test('API: lista o que está pronto, envia em um toque e não repete', async () => {
  const t = montar();
  const r = await lista();
  assert.deepEqual(r.itens.map((i) => i.tipo), ['acolhimento'], 'dicas vem desligada por padrão');
  assert.equal(r.itens[0].alunoId, 'a1');
  assert.ok(r.itens[0].mensagem && r.itens[0].plano.length >= 3);

  const enviar = await chamar(api, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'acolhimento', chave: 'boas-vindas' });
  assert.equal(enviar.codigo, 200);
  const aviso = t.notificacoes.find((n) => n.aluno_id === 'a1');
  assert.equal(aviso.titulo, 'Boas-vindas!');
  assert.match(aviso.corpo, /Boas-vindas/);
  assert.equal(arquivos.pushes.length, 1, 'o push saiu para o aluno');
  assert.ok(t.automacao_envios.some((e) => e.regra === 'assistente_acolhimento' && e.aluno_id === 'a1'));
  assert.ok(t.contatos.some((c) => c.motivo === 'assistente_acolhimento'), 'conta como contato com o aluno');
  assert.deepEqual((await lista()).itens, [], 'depois de enviado, some');
  assert.equal((await lista()).feitos7d, 1);
  assert.equal((await chamar(api, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'acolhimento', chave: 'boas-vindas' })).codigo, 404, 'não envia duas vezes');
});

test('API: dispensar não fala com o aluno; whatsapp só registra o contato; texto nunca vem do cliente', async () => {
  const t = montar();
  const dispensar = await chamar(api, 'POST', { acao: 'dispensar' }, { alunoId: 'a1', tipo: 'acolhimento', chave: 'boas-vindas', mensagem: 'texto inventado' });
  assert.equal(dispensar.codigo, 200);
  assert.equal(t.notificacoes.length, 0);
  assert.equal(arquivos.pushes.length, 0);
  assert.deepEqual((await lista()).itens, []);

  montar();
  const zap = await chamar(api, 'POST', { acao: 'whatsapp' }, { alunoId: 'a1', tipo: 'acolhimento', chave: 'boas-vindas' });
  assert.equal(zap.codigo, 200);
  assert.equal(estado.banco.tabelas.notificacoes.length, 0);
  assert.equal(estado.banco.tabelas.contatos[0].canal, 'whatsapp');

  assert.equal((await chamar(api, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'inventado', chave: 'x' })).codigo, 400);
  assert.equal((await chamar(api, 'POST', { acao: 'apagar' }, { alunoId: 'a1', tipo: 'acolhimento', chave: 'boas-vindas' })).codigo, 400);
  assert.equal((await chamar(api, 'POST', { acao: 'enviar' }, { alunoId: 'a9', tipo: 'acolhimento', chave: 'boas-vindas' })).codigo, 404, 'aluno de outro personal');
  estado.usuario = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'u-a1' };
  assert.equal((await chamar(api, 'GET')).codigo, 403, 'só o personal');
});

test('API: desligado some; "sozinho" não aparece na lista; exceção do aluno vale', async () => {
  montar({ regras: { assistente: { acolhimento: 'desligado' } } });
  assert.deepEqual((await lista()).itens, []);
  montar({ regras: { assistente: { acolhimento: 'sozinho' } } });
  assert.deepEqual((await lista()).itens, [], 'quem sai sozinho não pede toque');
  montar({ alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', status: 'ativo', tipo: 'presencial', push_token: 'x', created_at: iso(-3), regras: { assistente: { acolhimento: 'desligado' } } }] });
  assert.deepEqual((await lista()).itens, [], 'exceção por aluno');
});

test('API: encaixe grava a rotina, a agenda acompanha e o aluno é avisado', async () => {
  const t = montar({
    agenda: [
      { id: 'g1', treinador_id: 't1', aluno_id: null, titulo: 'Treino · Fixo', inicio: iso(0, '07:00'), duracao_min: 60, repete: 'semanal', ate: null, status: 'agendado' },
      { id: 'g2', treinador_id: 't1', aluno_id: null, titulo: 'Treino · Fixo 2', inicio: iso(0, '18:00'), duracao_min: 60, repete: 'semanal', ate: null, status: 'agendado' },
    ],
  });
  const item = (await lista()).itens.find((i) => i.tipo === 'agenda');
  assert.ok(item, 'aluno presencial com diagnóstico e sem rotina recebe proposta');
  assert.equal(item.proposta.length, 2);
  const r = await chamar(api, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'agenda', chave: item.chave });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  const a1 = t.alunos.find((a) => a.id === 'a1');
  assert.deepEqual(a1.rotina, item.proposta);
  assert.equal(a1.meta_semanal, 2);
  const marcados = t.agenda.filter((x) => x.aluno_id === 'a1' && x.origem === 'rotina');
  assert.equal(marcados.length, 2, 'a agenda do personal acompanha a rotina');
  assert.ok(t.notificacoes.some((n) => n.aluno_id === 'a1' && /horários/.test(n.titulo.toLowerCase())));
  assert.ok(!(await lista()).itens.some((i) => i.tipo === 'agenda'));
  // O mesmo pedido de novo, ou por whatsapp, não vale para o encaixe.
  assert.equal((await chamar(api, 'POST', { acao: 'whatsapp' }, { alunoId: 'a1', tipo: 'agenda', chave: item.chave })).codigo, 404);
});

test('API: renovar abre o plano pronto e só dispensa por aqui (nunca atribui sozinho)', async () => {
  const comeco = Date.parse(iso(-30));
  const programa = { dias: [{}, {}, {}], periodizacao: { inicio: new Date(comeco).toISOString(), semanas: [{}, {}, {}, {}], sessoesPorSemana: 3 } };
  const t = montar({ sessoes: [] });
  t.treinos_atribuidos.push({ id: 'tr1', aluno_id: 'a1', created_at: new Date(comeco).toISOString(), semanas_totais: 4, programa, bloco_nome: 'Bloco 1' });
  const item = (await lista()).itens.find((i) => i.tipo === 'renovar');
  assert.ok(item, 'ciclo terminou');
  assert.equal(item.link.caminho, '/treinador/alunos/a1/gerar-plano?renovar=1');
  assert.match(item.detalhe, /aderência de 0%.*recomeçar mais leve/);
  assert.equal((await chamar(api, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'renovar', chave: item.chave })).codigo, 400);
  assert.equal(t.notificacoes.length, 0);
  assert.equal((await chamar(api, 'POST', { acao: 'dispensar' }, { alunoId: 'a1', tipo: 'renovar', chave: item.chave })).codigo, 200);
  assert.ok(!(await lista()).itens.some((i) => i.tipo === 'renovar'));
});

test('API: risco de abandono só para quem tem treino e é recente', async () => {
  const t = montar({ regras: { assistente: { acolhimento: 'desligado' } }, alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Caio Lima', status: 'ativo', tipo: 'consultoria', push_token: 'tok', created_at: iso(-10) }], diagnosticos: [] });
  assert.deepEqual((await lista()).itens, [], 'sem treino atribuído');
  t.treinos_atribuidos.push({ id: 'tr1', aluno_id: 'a1', created_at: iso(-9), semanas_totais: 8, programa: { dias: [{}, {}, {}] } });
  const item = (await lista()).itens[0];
  assert.equal(item.tipo, 'abandono');
  assert.equal(item.chave, 'nao-comecou');
  assert.match(item.mensagem, /primeiro treino/);
});

test('job: só envia o que ficou em "sozinho", uma mensagem por aluno por dia, e avisa o personal', async () => {
  const t = montar({ regras: { assistente: { acolhimento: 'sozinho', dicas: 'sozinho', marco: 'perguntar', agenda: 'perguntar' } } });
  const agora = Date.now();
  const r = await rodarAssistente({ supabase: estado.banco, agora });
  assert.equal(r.enviados, 1, 'acolhimento e dica são do mesmo aluno: só a mais importante sai hoje');
  const doAluno = t.notificacoes.filter((n) => n.aluno_id === 'a1');
  assert.equal(doAluno.length, 1);
  assert.equal(doAluno[0].titulo, 'Boas-vindas!');
  const resumo = t.notificacoes.find((n) => n.tipo === 'assistente_feito');
  assert.ok(resumo && resumo.aluno_id === null && /Rebeca \(boas-vindas\)/.test(resumo.corpo), 'o personal vê o que foi enviado');
  assert.ok(!t.alunos.find((a) => a.id === 'a1').rotina, 'agenda não é tocada pelo job');
  // No dia seguinte sai a dica; o acolhimento não se repete, e dicas são uma por semana.
  const r2 = await rodarAssistente({ supabase: estado.banco, agora });
  assert.equal(r2.enviados, 1);
  assert.equal(t.notificacoes.filter((n) => n.aluno_id === 'a1' && n.tipo === 'dica').length, 1);
  assert.equal((await rodarAssistente({ supabase: estado.banco, agora })).enviados, 0, 'a segunda dica espera a semana seguinte');
  const semana = await rodarAssistente({ supabase: estado.banco, agora: agora + 8 * 24 * 60 * 60 * 1000 });
  assert.equal(semana.enviados, 1, 'uma semana depois sai a próxima dica');
});

test('job: respeita o aviso ao personal desligado e o período de teste vencido', async () => {
  const t = montar({ regras: { assistente: { acolhimento: 'sozinho' } } });
  t.treinadores[0].automacoes = { t_assistente: { ativo: false } };
  await rodarAssistente({ supabase: estado.banco, agora: Date.now() });
  assert.equal(t.notificacoes.filter((n) => n.aluno_id === 'a1').length, 1, 'o aluno recebeu');
  assert.ok(!t.notificacoes.some((n) => n.tipo === 'assistente_feito'), 'sem resumo para o personal');
  const v = montar({ regras: { assistente: { acolhimento: 'sozinho' } } });
  Object.assign(v.treinadores[0], { plano: 'trial', trial_termina_em: iso(-5), plano_ate: null });
  assert.equal((await rodarAssistente({ supabase: estado.banco, agora: Date.now() })).enviados, 0);
});
