// Blocos 2 e 3: sinais de atenção (faltas, queda, check-in parado, sem contato), avisos de cuidado,
// último contato, prova de progresso e aceite dos combinados. Tudo com escolha do personal (padrão e por aluno).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const { efetivas, validarDoPersonal, validarDoAluno, situacaoAceite, combinados } = require('../lib/regras');
const { montarProgresso } = require('../lib/progresso');
const { fazAniversarioHoje, sugestoes } = require('../lib/cuidados');
const alertas = require('../api/alertas');
const cuidados = require('../api/cuidados');
const contatos = require('../api/contatos');
const progresso = require('../api/progresso');
const combinadosApi = require('../api/combinados');
const alunosApi = require('../api/alunos');
const configApi = require('../api/config-treinador');
const me = require('../api/me');
const { hojeBR, somarDias } = require('../lib/agenda');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `u-${id}` });
const aluno = (id = 'a1') => ({ role: 'aluno', treinadorId: 't1', alunoId: id, uid: `u-${id}` });
const DIA = 24 * 3600 * 1000;
const agora = () => Date.now();
const ha = (dias) => new Date(agora() - dias * DIA).toISOString();
const diaHa = (dias) => somarDias(hojeBR(), -dias);

function preparar({ trein = {}, alunoExtra = {}, extra = {} } = {}) {
  arquivos.pushes.length = 0;
  estado.banco = criarBanco({
    treinadores: [
      { id: 't1', nome: 'Personal', plano: 'ativo', automacoes: {}, regras: {}, tolerancia_atraso_dias: 0, gamificacao: true, push_token: 'tok-t', ...trein },
      { id: 't2', nome: 'Outro', plano: 'ativo', automacoes: {}, regras: {}, tolerancia_atraso_dias: 0 },
    ],
    alunos: [
      { id: 'a1', treinador_id: 't1', nome: 'Rebeca Vaz', telefone: '11999990001', status: 'ativo', push_token: 'tok-a1', regras: {}, created_at: ha(60), ...alunoExtra },
      { id: 'a2', treinador_id: 't1', nome: 'Bruno Lima', status: 'ativo', regras: {}, created_at: ha(60) },
      { id: 'x1', treinador_id: 't2', nome: 'De outro personal', status: 'ativo', regras: {}, created_at: ha(60) },
    ],
    pagamentos: [], notificacoes: [], eventos: [], treinos_atribuidos: [], treino_sessoes: [], treino_registros: [], agenda: [], agenda_faltas: [], automacao_envios: [],
    anamneses: [], contatos: [], avaliacoes: [], periodos: [], foco_hr_sessions: [], treino_feedbacks: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

const alertasDe = async (alunoId) => (await chamar(alertas, 'GET', {})).corpo.alertas.filter((a) => a.alunoId === alunoId);
const tipos = (lista) => lista.map((a) => a.tipo);

// ---------- regras ----------
test('regras: sinais, avisos de cuidado e aceite têm padrão, escolha do personal e exceção por aluno', () => {
  const padrao = efetivas({ regras: {} }, { regras: {} });
  assert.deepEqual(padrao.atencao, { faltas: true, queda: true, checkin: true, faltasQtd: 2, checkinDias: 14, contato: false, contatoDias: 7, saude: true, ciclo: true, cicloAderencia: 70, checkinDiario: true, espera: 3, interessado: 5 });
  assert.deepEqual(padrao.cuidado, { aniversario: true, retorno: true, parabens: true, mensal: true, reteste: true });
  assert.deepEqual(padrao.aceite, { ativo: false });

  const p = validarDoPersonal({}, { atencao: { faltasQtd: 3, queda: false }, aceite: { ativo: true } });
  assert.deepEqual(p.valor.atencao, { faltasQtd: 3, queda: false });
  const ef = efetivas({ regras: p.valor }, { regras: { atencao: { queda: true }, cuidado: { aniversario: false } } });
  assert.equal(ef.atencao.faltasQtd, 3);
  assert.equal(ef.atencao.queda, true, 'a exceção do aluno vale mais que o padrão do personal');
  assert.equal(ef.cuidado.aniversario, false);
  assert.equal(ef.aceite.ativo, true);
  assert.equal(ef.personalizado.atencao, true);
  assert.equal(ef.personalizado.aceite, false);

  assert.match(validarDoPersonal({}, { atencao: { faltasQtd: 9 } }).erro, /faltas/i);
  assert.match(validarDoPersonal({}, { cuidado: { retorno: 'sim' } }).erro, /inteiro|ligado/i);
  assert.ok(validarDoPersonal({}, { atencao: { checkinDias: 10 } }).erro);

  // null devolve ao padrão do personal e limpa a chave
  const r = validarDoAluno({ atencao: { queda: false, faltasQtd: 4 } }, { atencao: { queda: null } });
  assert.deepEqual(r.valor, { atencao: { faltasQtd: 4 } });
  assert.deepEqual(validarDoAluno({ atencao: { queda: false } }, { atencao: { queda: null } }).valor, {});
  assert.ok(validarDoAluno({}, { aceite: { ativo: 'x' } }).erro);
});

test('regras: o aceite dos combinados acompanha o texto (mudou a regra, pede de novo)', () => {
  const ef = efetivas({ regras: { aceite: { ativo: true } } }, { regras: {} });
  const antes = situacaoAceite(ef, {});
  assert.equal(antes.exigido, true);
  assert.equal(antes.pendente, true);
  const aceito = situacaoAceite(ef, { combinados_aceite: { em: '2026-01-01T00:00:00Z', hash: antes.hash } });
  assert.equal(aceito.aceito, true);
  assert.equal(aceito.pendente, false);
  // o personal mudou a tolerância: o texto muda e o aceite antigo não vale mais
  const ef2 = efetivas({ regras: { aceite: { ativo: true } }, tolerancia_atraso_dias: 7 }, { regras: {} });
  const depois = situacaoAceite(ef2, { combinados_aceite: { em: '2026-01-01T00:00:00Z', hash: antes.hash } });
  assert.equal(depois.pendente, true);
  assert.equal(depois.desatualizado, true);
  // sem nenhuma regra valendo não há o que aceitar
  const vazio = efetivas({ regras: { aceite: { ativo: true }, bloqueio: { ativo: false } } }, { regras: {} });
  assert.equal(combinados(vazio).length, 0);
  assert.equal(situacaoAceite(vazio, {}).exigido, false);
});

test('config-treinador e alunos aceitam as regras novas', async () => {
  preparar();
  estado.usuario = treinador();
  const r = await chamar(configApi, 'POST', {}, { regras: { atencao: { checkinDias: 21 }, cuidado: { parabens: false } } });
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(estado.banco.tabelas.treinadores[0].regras.atencao.checkinDias, 21);
  assert.equal((await chamar(configApi, 'POST', {}, { regras: { atencao: { checkinDias: 3 } } })).codigo, 400);

  const x = await chamar(alunosApi, 'POST', { acao: 'regras' }, { alunoId: 'a1', atencao: { faltas: false }, aceite: { ativo: true } });
  assert.equal(x.codigo, 200);
  assert.equal(x.corpo.efetivas.atencao.faltas, false);
  assert.equal(x.corpo.efetivas.cuidado.parabens, false, 'segue o padrão do personal');
  assert.equal(x.corpo.aceite.exigido, true);
  assert.equal(x.corpo.aceite.pendente, true);
});

test('alunos: data de nascimento válida entra na ficha; inválida é recusada', async () => {
  const t = preparar();
  estado.usuario = treinador();
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', dataNascimento: '1990-03-14' })).codigo, 200);
  assert.equal(t.alunos[0].data_nascimento, '1990-03-14');
  for (const ruim of ['14/03/1990', '1990-02-31', '2999-01-01', '1800-01-01', 'abc']) {
    assert.equal((await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', dataNascimento: ruim })).codigo, 400, ruim);
  }
  assert.equal((await chamar(alunosApi, 'POST', { acao: 'atualizar' }, { alunoId: 'a1', dataNascimento: '' })).codigo, 200);
  assert.equal(t.alunos[0].data_nascimento, null);
  const lista = await chamar(alunosApi, 'GET', {});
  assert.equal(lista.corpo.alunos[0].dataNascimento, null);
  assert.equal(lista.corpo.alunos[0].regras.aceite.exigido, false);
});

// ---------- radar ----------
function faltaEm(alunoId, dias, n) {
  return { id: `f${n}`, treinador_id: 't1', aluno_id: alunoId, agenda_id: `ag${n}`, ocorrencia: ha(dias), tipo: 'sem_aviso', origem: 'treinador', dispensada: false };
}
function sessoes(alunoId, diasAtras) {
  return diasAtras.map((d, i) => ({ id: `s-${alunoId}-${i}`, aluno_id: alunoId, iniciada_em: ha(d), series_feitas: 10, status: 'encerrada' }));
}

test('radar: duas faltas em três semanas colocam o aluno em Atenção; o personal pode mudar ou desligar', async () => {
  const t = preparar({ extra: { agenda_faltas: [faltaEm('a1', 3, 1), faltaEm('a1', 10, 2), faltaEm('a2', 4, 3)] } });
  estado.usuario = treinador();
  const a1 = (await alertasDe('a1')).find((a) => a.tipo === 'faltas');
  assert.ok(a1);
  assert.equal(a1.qtd, 2);
  assert.equal((await alertasDe('a2')).some((a) => a.tipo === 'faltas'), false, 'uma falta só não chega');

  // falta futura (aula desmarcada para daqui a pouco) não conta
  t.agenda_faltas.push({ ...faltaEm('a2', -2, 4) });
  assert.equal((await alertasDe('a2')).some((a) => a.tipo === 'faltas'), false);

  // o personal exige 3
  t.treinadores[0].regras = { atencao: { faltasQtd: 3 } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'faltas'), false);
  t.treinadores[0].regras = {};
  // desligar só para este aluno
  t.alunos[0].regras = { atencao: { faltas: false } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'faltas'), false);
  // desligar para todos
  t.alunos[0].regras = {};
  t.treinadores[0].regras = { atencao: { faltas: false } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'faltas'), false);
});

test('radar: frequência que cai pela metade vira alerta; quem parou de vez continua só como "sumiu"', async () => {
  // a1: 6 treinos nas duas semanas antes, 2 nas duas últimas · a2: 6 antes e nenhum depois
  const t = preparar({ extra: { treino_sessoes: [...sessoes('a1', [27, 25, 23, 21, 17, 15, 8, 3]), ...sessoes('a2', [27, 25, 23, 21, 17, 15])] } });
  estado.usuario = treinador();
  const q = (await alertasDe('a1')).find((a) => a.tipo === 'queda');
  assert.ok(q);
  assert.equal(q.antes, 6);
  assert.equal(q.agora, 2);
  assert.equal((await alertasDe('a2')).some((a) => a.tipo === 'queda'), false);
  t.alunos[0].regras = { atencao: { queda: false } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'queda'), false);
});

test('radar: check-in da semana parado há mais de 14 dias; some quando o aluno responde ou o aviso está desligado', async () => {
  const t = preparar({ extra: { treino_sessoes: sessoes('a1', [1]) } });
  estado.usuario = treinador();
  // aluno antigo, nenhum check-in nunca: aparece
  const s = (await alertasDe('a1')).find((a) => a.tipo === 'sem_checkin');
  assert.ok(s);
  assert.ok(s.dias >= 14);
  // aluno novo ainda não foi cobrado
  t.alunos[0].created_at = ha(5);
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_checkin'), false);
  t.alunos[0].created_at = ha(60);
  // respondeu há 3 dias
  t.notificacoes.push({ id: 'n1', treinador_id: 't1', aluno_id: 'a1', tipo: 'checkin_recebido', enviado_em: ha(3) });
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_checkin'), false);
  // respondeu há 20 dias: volta
  t.notificacoes[0].enviado_em = ha(20);
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_checkin'), true);
  // o personal espera 30 dias
  t.treinadores[0].regras = { atencao: { checkinDias: 30 } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_checkin'), false);
  t.treinadores[0].regras = {};
  // o aluno não recebe o aviso do check-in: não faz sentido cobrar
  t.alunos[0].regras = { automacoes: { bemestar: false } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_checkin'), false);
  t.alunos[0].regras = {};
  // o personal desligou o aviso do check-in para todos
  t.treinadores[0].automacoes = { bemestar: { ativo: false } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_checkin'), false);
  // ...mas ligado só para este aluno, volta a cobrar
  t.alunos[0].regras = { automacoes: { bemestar: true } };
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_checkin'), true);
});

test('radar: sem contato é opcional e conta avisos do app, conversas registradas e check-ins', async () => {
  const t = preparar({ extra: { treino_sessoes: sessoes('a1', [1]), notificacoes: [{ id: 'c', treinador_id: 't1', aluno_id: 'a1', tipo: 'checkin_recebido', enviado_em: ha(2) }] } });
  estado.usuario = treinador();
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_contato'), false, 'vem desligado');
  t.treinadores[0].regras = { atencao: { contato: true, contatoDias: 7 } };
  const s = (await alertasDe('a1')).find((a) => a.tipo === 'sem_contato');
  assert.ok(s, 'o check-in do aluno não é contato do personal');
  assert.ok(s.dias >= 7);
  // um aviso do app para o aluno é contato
  t.notificacoes.push({ id: 'n2', treinador_id: 't1', aluno_id: 'a1', audience: 'Rebeca Vaz', tipo: 'aviso', enviado_em: ha(2) });
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_contato'), false);
  // conversa registrada há 20 dias não basta
  t.notificacoes.length = 1;
  t.contatos.push({ id: 'k', treinador_id: 't1', aluno_id: 'a1', canal: 'whatsapp', created_at: ha(20) });
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_contato'), true);
  t.contatos[0].created_at = ha(1);
  assert.equal((await alertasDe('a1')).some((a) => a.tipo === 'sem_contato'), false);
});

test('radar: cada alerta traz há quantos dias foi o último contato', async () => {
  const t = preparar({ extra: { notificacoes: [{ id: 'n', treinador_id: 't1', aluno_id: 'a1', audience: 'Rebeca Vaz', tipo: 'aviso', enviado_em: ha(4) }] } });
  estado.usuario = treinador();
  t.alunos[0].created_at = ha(60);
  const lista = await alertasDe('a1'); // sem treino atribuído
  assert.ok(lista.length);
  assert.equal(lista[0].contatoDias, 4);
  const b = await alertasDe('a2');
  assert.equal(b[0].contatoDias, null);
});

test('contatos: o treinador registra a conversa; só de aluno dele e canal válido', async () => {
  const t = preparar();
  estado.usuario = treinador();
  assert.equal((await chamar(contatos, 'POST', {}, { alunoId: 'a1' })).codigo, 200);
  assert.equal(t.contatos.length, 1);
  assert.equal(t.contatos[0].canal, 'whatsapp');
  assert.equal((await chamar(contatos, 'POST', {}, { alunoId: 'a1', canal: 'ligacao', motivo: 'sumiu' })).codigo, 200);
  assert.equal((await chamar(contatos, 'POST', {}, { alunoId: 'a1', canal: 'sms' })).codigo, 400);
  assert.equal((await chamar(contatos, 'POST', {}, {})).codigo, 400);
  assert.notEqual((await chamar(contatos, 'POST', {}, { alunoId: 'x1' })).codigo, 200, 'aluno de outro personal');
  assert.equal(t.contatos.length, 2);
  estado.usuario = aluno();
  assert.equal((await chamar(contatos, 'POST', {}, { alunoId: 'a1' })).codigo, 403);
  assert.equal((await chamar(contatos, 'GET', {})).codigo, 405);
});

// ---------- avisos de cuidado ----------
test('cuidado: aniversário de hoje (e 29 de fevereiro em ano comum)', () => {
  assert.equal(fazAniversarioHoje('1990-03-14', '2026-03-14'), true);
  assert.equal(fazAniversarioHoje('1990-03-14', '2026-03-15'), false);
  assert.equal(fazAniversarioHoje('2000-02-29', '2026-02-28'), true);
  assert.equal(fazAniversarioHoje('2000-02-29', '2028-02-29'), true);
  assert.equal(fazAniversarioHoje('2000-02-29', '2028-02-28'), false);
  assert.equal(fazAniversarioHoje(null, '2026-03-14'), false);
  assert.equal(fazAniversarioHoje('lixo', '2026-03-14'), false);
});

test('cuidado: sugestão de aniversário aparece só no dia, envia em um toque e não repete', async () => {
  const hoje = hojeBR();
  const t = preparar({ alunoExtra: { data_nascimento: `1990-${hoje.slice(5)}` } });
  estado.usuario = treinador();
  const lista = await chamar(cuidados, 'GET', {});
  assert.equal(lista.codigo, 200);
  const ani = lista.corpo.itens.filter((i) => i.tipo === 'aniversario');
  assert.equal(ani.length, 1);
  assert.equal(ani[0].alunoId, 'a1');
  assert.match(ani[0].mensagem, /Rebeca/);
  assert.equal(ani[0].pushAtivo, true);

  const env = await chamar(cuidados, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'aniversario', chave: ani[0].chave });
  assert.equal(env.codigo, 200, JSON.stringify(env.corpo));
  assert.equal(env.corpo.enviado, true);
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(arquivos.pushes[0].token, 'tok-a1');
  assert.match(arquivos.pushes[0].notification.body, /Rebeca/);
  assert.equal(t.automacao_envios.at(-1).regra, 'cuidado_aniversario');
  assert.equal(t.contatos.at(-1).canal, 'app');
  assert.equal(t.notificacoes.at(-1).tipo, 'cuidado');

  // não repete e não dá para reenviar
  assert.equal((await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'aniversario').length, 0);
  assert.equal((await chamar(cuidados, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'aniversario', chave: ani[0].chave })).codigo, 404);
  assert.equal(arquivos.pushes.length, 1);
});

test('cuidado: o personal desliga o tipo para todos ou para um aluno; o servidor não aceita mensagem de fora', async () => {
  const hoje = hojeBR();
  const t = preparar({ alunoExtra: { data_nascimento: `1990-${hoje.slice(5)}` } });
  estado.usuario = treinador();
  const tem = async () => (await chamar(cuidados, 'GET', {})).corpo.itens.some((i) => i.tipo === 'aniversario');
  assert.equal(await tem(), true);
  t.treinadores[0].regras = { cuidado: { aniversario: false } };
  assert.equal(await tem(), false);
  t.alunos[0].regras = { cuidado: { aniversario: true } };
  assert.equal(await tem(), true, 'ligado só para ele');
  t.treinadores[0].regras = {};
  t.alunos[0].regras = {};
  // sugestão que não existe não envia nada
  assert.equal((await chamar(cuidados, 'POST', { acao: 'enviar' }, { alunoId: 'a2', tipo: 'aniversario', chave: hoje.slice(0, 4), mensagem: 'golpe' })).codigo, 404);
  assert.equal((await chamar(cuidados, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'inventado', chave: 'x' })).codigo, 400);
  assert.equal((await chamar(cuidados, 'POST', { acao: 'apagar' }, { alunoId: 'a1', tipo: 'aniversario', chave: hoje.slice(0, 4) })).codigo, 400);
  assert.equal(arquivos.pushes.length, 0);
  // outro personal não vê nem trata
  estado.usuario = treinador('t2');
  assert.equal((await chamar(cuidados, 'GET', {})).corpo.itens.length, 0);
  assert.equal((await chamar(cuidados, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'aniversario', chave: hoje.slice(0, 4) })).codigo, 404);
});

test('cuidado: WhatsApp só registra o contato e dispensar tira da lista sem falar com o aluno', async () => {
  const hoje = hojeBR();
  const t = preparar({ alunoExtra: { data_nascimento: `1990-${hoje.slice(5)}` } });
  estado.usuario = treinador();
  const ano = hoje.slice(0, 4);
  const w = await chamar(cuidados, 'POST', { acao: 'whatsapp' }, { alunoId: 'a1', tipo: 'aniversario', chave: ano });
  assert.equal(w.codigo, 200);
  assert.equal(w.corpo.enviado, false);
  assert.equal(arquivos.pushes.length, 0);
  assert.equal(t.contatos.at(-1).canal, 'whatsapp');
  assert.equal(w.corpo.itens.some((i) => i.alunoId === 'a1' && i.tipo === 'aniversario'), false);

  // outro aluno: dispensar
  t.alunos.find((a) => a.id === 'a2').data_nascimento = `1991-${hoje.slice(5)}`;
  const antes = t.contatos.length;
  const d = await chamar(cuidados, 'POST', { acao: 'dispensar' }, { alunoId: 'a2', tipo: 'aniversario', chave: ano });
  assert.equal(d.codigo, 200);
  assert.equal(t.contatos.length, antes, 'dispensar não conta como contato');
  assert.equal(t.automacao_envios.at(-1).regra, 'cuidado_aniversario');
});

test('cuidado: aluno que volta depois de 10 dias ou mais parado', async () => {
  const t = preparar({ extra: { treino_sessoes: [...sessoes('a1', [30, 28, 1]), ...sessoes('a2', [30, 20, 12, 5, 1])] } });
  estado.usuario = treinador();
  const lista = (await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'retorno');
  assert.equal(lista.length, 1, 'quem treina com regularidade não entra');
  assert.equal(lista[0].alunoId, 'a1');
  assert.match(lista[0].detalhe, /27 dias|dias parado/);
  assert.equal(lista[0].chave, diaHa(1));
  // voltou há mais de 2 dias: já passou o momento
  t.treino_sessoes.find((s) => s.aluno_id === 'a1' && s.id.endsWith('-2')).iniciada_em = ha(6);
  assert.equal((await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'retorno').length, 0);
  t.treino_sessoes.find((s) => s.aluno_id === 'a1' && s.id.endsWith('-2')).iniciada_em = ha(1);
  t.alunos[0].regras = { cuidado: { retorno: false } };
  assert.equal((await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'retorno').length, 0);
});

test('cuidado: parabéns quando a avaliação nova mostra evolução', async () => {
  const t = preparar({
    extra: {
      avaliacoes: [
        { id: 'v1', aluno_id: 'a1', tipo: 'basica', data: diaHa(60), medidas: { peso: 80, cintura: 95 }, resultado: {}, fotos: [], origem: 'treinador' },
        { id: 'v2', aluno_id: 'a1', tipo: 'basica', data: diaHa(2), medidas: { peso: 76, cintura: 90 }, resultado: {}, fotos: [], origem: 'treinador' },
        { id: 'v3', aluno_id: 'a2', tipo: 'basica', data: diaHa(2), medidas: { peso: 70, cintura: 80 }, resultado: {}, fotos: [], origem: 'treinador' },
      ],
    },
  });
  estado.usuario = treinador();
  const par = (await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'parabens');
  assert.equal(par.length, 1, 'quem só tem uma avaliação não tem o que comparar');
  assert.equal(par[0].alunoId, 'a1');
  assert.equal(par[0].chave, 'v2');
  assert.match(par[0].detalhe, /cintura diminuiu 5 cm/);
  assert.match(par[0].mensagem, /Parabéns, Rebeca/);
  // avaliação antiga (mais de 14 dias) não gera parabéns
  t.avaliacoes[1].data = diaHa(30);
  assert.equal((await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'parabens').length, 0);
});

// ---------- prova de progresso ----------
test('progresso: medidas, cargas e frase de destaque a partir do que já existe', () => {
  const hoje = '2026-06-01';
  const p = montarProgresso({
    hoje,
    avaliacoes: [
      { id: 'v1', data: '2026-03-01', medidas: { peso: 82, cintura: 96, braco_d: 33, braco_e: 33 }, resultado: { gordura: 24 }, fotos: [] },
      { id: 'v2', data: '2026-04-15', medidas: { peso: 80, cintura: 93 }, resultado: { gordura: 22.5 }, fotos: [] },
      { id: 'v3', data: '2026-06-01', medidas: { peso: 78, cintura: 90, braco_d: 35, braco_e: 35 }, resultado: { gordura: 21, massaMagraKg: 62.8 }, fotos: [] },
    ],
    registros: [
      { exercicio_nome: 'Supino reto', reps: 10, carga: 40, dia: '2026-03-02' },
      { exercicio_nome: 'Supino reto', reps: 10, carga: 40, dia: '2026-03-02' },
      { exercicio_nome: 'Supino reto', reps: 8, carga: 50, dia: '2026-05-30' },
      { exercicio_nome: 'Agachamento', reps: 10, carga: 60, dia: '2026-03-02' },
      { exercicio_nome: 'Agachamento', reps: 10, carga: 60, dia: '2026-05-30' },
      { exercicio_nome: 'Rosca', reps: 12, carga: 10, dia: '2026-05-30' },
    ],
  });
  assert.equal(p.possui, true);
  assert.equal(p.registros, 3);
  const i = p.inicio;
  assert.equal(i.de, '2026-03-01');
  assert.equal(i.ate, '2026-06-01');
  assert.equal(i.dias, 92);
  const cintura = i.medidas.find((m) => m.chave === 'cintura');
  assert.deepEqual([cintura.antes, cintura.depois, cintura.delta, cintura.situacao], [96, 90, -6, 'melhorou']);
  assert.equal(i.medidas.find((m) => m.chave === 'gordura').situacao, 'melhorou');
  assert.equal(i.medidas.find((m) => m.chave === 'peso').situacao, 'mudou', 'peso é neutro: depende do objetivo');
  assert.equal(i.medidas.find((m) => m.chave === 'braco').delta, 2);
  assert.equal(i.medidas.some((m) => m.chave === 'massaMagra'), false, 'só compara o que as duas avaliações têm');
  assert.equal(i.cargas[0].nome, 'Supino reto');
  assert.ok(i.cargas[0].variacaoPct >= 18);
  assert.equal(i.cargas.some((c) => c.nome === 'Rosca'), false, 'precisa de dois dias para comparar');
  assert.equal(i.treinos, 2);
  // o destaque é a melhora que mais pesa: 6 cm de cintura contra 3 pontos de gordura (x1,5) e +19% na carga
  assert.match(i.destaque, /cintura diminuiu 6 cm em 3 meses/);
  // a última comparação usa as duas avaliações mais recentes
  assert.equal(p.ultima.de, '2026-04-15');
  assert.equal(p.ultima.medidas.find((m) => m.chave === 'cintura').delta, -3);
});

test('progresso: com um registro só (ou nenhum) não inventa comparação', () => {
  assert.equal(montarProgresso({ hoje: '2026-06-01' }).possui, false);
  const um = montarProgresso({ hoje: '2026-06-01', avaliacoes: [{ id: 'v1', data: '2026-03-01', medidas: { peso: 80 }, fotos: [] }] });
  assert.equal(um.possui, true);
  assert.equal(um.inicio, null);
  // evolução do corpo lançada sem avaliação também conta, sem duplicar a que veio de uma avaliação
  const misto = montarProgresso({
    hoje: '2026-06-01',
    avaliacoes: [{ id: 'v1', data: '2026-03-01', medidas: { peso: 80 }, fotos: [], periodo_id: 'p1' }],
    periodos: [{ id: 'p1', peso: 80, created_at: '2026-03-01T10:00:00Z' }, { id: 'p2', peso: 77, cintura: 88, created_at: '2026-05-20T10:00:00Z' }, { id: 'p3', ratings_json: {}, created_at: '2026-05-25T10:00:00Z' }],
  });
  assert.equal(misto.registros, 2);
  assert.equal(misto.inicio.medidas.find((m) => m.chave === 'peso').delta, -3);
});

test('progresso: sem melhora a frase fala de constância; sem treino, do ponto de partida', () => {
  const base = { hoje: '2026-06-01', avaliacoes: [{ id: 'v1', data: '2026-05-01', medidas: { cintura: 90 }, fotos: [] }, { id: 'v2', data: '2026-05-31', medidas: { cintura: 91 }, fotos: [] }] };
  const sem = montarProgresso(base).inicio;
  assert.equal(sem.melhorou, false);
  assert.match(sem.destaque, /ponto de partida/);
  const treinou = montarProgresso({ ...base, registros: [20, 21, 22, 25].map((d) => ({ exercicio_nome: 'X', reps: 10, carga: 0, dia: `2026-05-${d}` })) }).inicio;
  assert.match(treinou.destaque, /4 treinos feitos/);
});

test('progresso: a foto antes e depois usa a mesma posição, de preferência a de frente', () => {
  const esquema = [{ key: 'foto_lado', label: 'Lado', tipo: 'foto' }, { key: 'foto_frente', label: 'Frente', tipo: 'foto' }];
  const p = montarProgresso({
    hoje: '2026-06-01',
    avaliacoes: [
      { id: 'v1', data: '2026-03-01', medidas: { peso: 80 }, esquema, fotos: [{ campo: 'foto_lado', path: 'fotos/u/1.jpg' }, { campo: 'foto_frente', path: 'fotos/u/2.jpg' }] },
      { id: 'v2', data: '2026-06-01', medidas: { peso: 78 }, esquema, fotos: [{ campo: 'foto_frente', path: 'fotos/u/3.jpg' }, { campo: 'foto_lado', path: 'fotos/u/4.jpg' }] },
    ],
  });
  assert.equal(p.inicio.fotos.rotulo, 'Frente');
  assert.equal(p.inicio.fotos.antes.path, 'fotos/u/2.jpg');
  assert.equal(p.inicio.fotos.depois.path, 'fotos/u/3.jpg');
  // sem posição em comum não compara
  const sem = montarProgresso({ hoje: '2026-06-01', avaliacoes: [{ id: 'a', data: '2026-03-01', medidas: { peso: 80 }, fotos: [{ campo: 'x', path: 'p1' }] }, { id: 'b', data: '2026-06-01', medidas: { peso: 79 }, fotos: [{ campo: 'y', path: 'p2' }] }] });
  assert.equal(sem.inicio.fotos, null);
});

test('progresso (API): o aluno vê o dele, o treinador o de um aluno dele, com links de foto', async () => {
  const esquema = [{ key: 'foto_frente', label: 'Frente', tipo: 'foto' }];
  const t = preparar({
    extra: {
      avaliacoes: [
        { id: 'v1', aluno_id: 'a1', tipo: 'p', data: diaHa(80), medidas: { peso: 80, cintura: 95 }, resultado: {}, esquema, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/a.jpg' }], origem: 'treinador' },
        { id: 'v2', aluno_id: 'a1', tipo: 'p', data: diaHa(1), medidas: { peso: 77, cintura: 90 }, resultado: {}, esquema, fotos: [{ campo: 'foto_frente', path: 'fotos/u-a1/b.jpg' }], origem: 'treinador' },
        { id: 'v9', aluno_id: 'x1', tipo: 'p', data: diaHa(1), medidas: { peso: 99 }, resultado: {}, fotos: [], origem: 'treinador' },
      ],
    },
  });
  estado.usuario = aluno();
  const r = await chamar(progresso, 'GET', {});
  assert.equal(r.codigo, 200, JSON.stringify(r.corpo));
  assert.equal(r.corpo.possui, true);
  assert.match(r.corpo.inicio.destaque, /cintura diminuiu 5 cm/);
  assert.match(r.corpo.inicio.fotos.antes.url, /^https:\/\/assinado\.exemplo\//);
  assert.equal(r.corpo.inicio.fotos.antes.path, undefined, 'o caminho interno não vaza');
  assert.equal(r.corpo.ultima, null, 'duas avaliações: só uma comparação');

  estado.usuario = treinador();
  assert.equal((await chamar(progresso, 'GET', { alunoId: 'a1' })).codigo, 200);
  assert.equal((await chamar(progresso, 'GET', {})).codigo, 400);
  assert.notEqual((await chamar(progresso, 'GET', { alunoId: 'x1' })).codigo, 200, 'aluno de outro personal');
  assert.equal(t.avaliacoes.length, 3);
});

test('progresso (API): o treinador aprova o relatório de resultados e isso conta como contato', async () => {
  const t = preparar({ extra: { avaliacoes: [
    { id: 'v1', aluno_id: 'a1', tipo: 'p', data: diaHa(80), medidas: { peso: 80, cintura: 95 }, resultado: {}, fotos: [], origem: 'treinador' },
    { id: 'v2', aluno_id: 'a1', tipo: 'p', data: diaHa(1), medidas: { peso: 77, cintura: 90 }, resultado: {}, fotos: [], origem: 'treinador' },
  ] } });
  estado.usuario = treinador();
  const r = await chamar(progresso, 'POST', { acao: 'aprovar' }, { alunoId: 'a1' });
  assert.equal(r.codigo, 200);
  assert.equal(arquivos.pushes.length, 1);
  assert.match(arquivos.pushes[0].data.destino, /aluno\/resultados/);
  assert.equal(t.contatos.at(-1).motivo, 'resultados');
  assert.notEqual((await chamar(progresso, 'POST', { acao: 'aprovar' }, { alunoId: 'x1' })).codigo, 200);
  assert.equal((await chamar(progresso, 'POST', { acao: 'outra' }, { alunoId: 'a1' })).codigo, 400);
  estado.usuario = aluno();
  assert.equal((await chamar(progresso, 'POST', { acao: 'aprovar' }, { alunoId: 'a1' })).codigo, 403);
});

// ---------- aceite dos combinados ----------
test('combinados: o personal pede, o aluno lê e confirma; mudou a regra, lê de novo', async () => {
  const t = preparar({ trein: { regras: { aceite: { ativo: true }, falta: { ativo: true } } } });

  // o aluno vê o que vale e que falta confirmar
  estado.usuario = aluno();
  const g = await chamar(combinadosApi, 'GET', {});
  assert.equal(g.codigo, 200);
  assert.equal(g.corpo.exigido, true);
  assert.equal(g.corpo.pendente, true);
  assert.ok(g.corpo.itens.length >= 2);
  const m = await chamar(me, 'GET', {});
  assert.equal(m.corpo.aluno.aceiteCombinados.pendente, true);
  assert.equal(m.corpo.aluno.aceiteCombinados.hash, undefined);

  // hash errado: não aceita
  assert.equal((await chamar(combinadosApi, 'POST', {}, { hash: 'velho' })).codigo, 409);
  const ok = await chamar(combinadosApi, 'POST', {}, { hash: g.corpo.hash });
  assert.equal(ok.codigo, 200, JSON.stringify(ok.corpo));
  assert.ok(t.alunos[0].combinados_aceite.em);
  assert.equal(t.alunos[0].combinados_aceite.itens.length, g.corpo.itens.length);
  assert.equal(t.notificacoes.at(-1).tipo, 'combinados_aceitos');
  assert.equal((await chamar(combinadosApi, 'GET', {})).corpo.aceito, true);
  assert.equal((await chamar(me, 'GET', {})).corpo.aluno.aceiteCombinados.pendente, false);

  // o personal vê o aceite na ficha
  estado.usuario = treinador();
  const v = await chamar(combinadosApi, 'GET', { alunoId: 'a1' });
  assert.equal(v.corpo.aceito, true);
  assert.ok(v.corpo.em);

  // mudou uma regra: o aceite antigo não vale
  t.treinadores[0].regras = { aceite: { ativo: true }, falta: { ativo: true, reporDias: 30 } };
  const v2 = await chamar(combinadosApi, 'GET', { alunoId: 'a1' });
  assert.equal(v2.corpo.aceito, false);
  assert.equal(v2.corpo.desatualizado, true);
  assert.equal(v2.corpo.pendente, true);
});

test('combinados: sem pedido do personal o aluno não precisa aceitar; aluno e treinador de fora não mexem', async () => {
  preparar({ trein: { regras: { falta: { ativo: true } } } });
  estado.usuario = aluno();
  const g = await chamar(combinadosApi, 'GET', {});
  assert.equal(g.corpo.exigido, false);
  assert.equal(g.corpo.pendente, false);
  assert.equal((await chamar(combinadosApi, 'POST', {}, { hash: g.corpo.hash })).codigo, 400);
  assert.equal((await chamar(me, 'GET', {})).corpo.aluno.aceiteCombinados.exigido, false);

  estado.usuario = treinador('t2');
  assert.notEqual((await chamar(combinadosApi, 'GET', { alunoId: 'a1' })).codigo, 200);
  assert.notEqual((await chamar(combinadosApi, 'POST', { acao: 'pedir' }, { alunoId: 'a1' })).codigo, 200);
  estado.usuario = aluno();
  assert.equal((await chamar(combinadosApi, 'POST', { acao: 'pedir' }, { alunoId: 'a1' })).codigo, 403);
});

test('combinados: o treinador pede ao aluno que confirme (aviso e contato registrado)', async () => {
  const t = preparar();
  estado.usuario = treinador();
  const r = await chamar(combinadosApi, 'POST', { acao: 'pedir' }, { alunoId: 'a1' });
  assert.equal(r.codigo, 200);
  assert.equal(arquivos.pushes.length, 1);
  assert.equal(t.contatos.at(-1).motivo, 'combinados');
  assert.equal(t.notificacoes.at(-1).tipo, 'combinados');
  // sem nenhuma regra valendo para o aluno, não há o que confirmar
  t.alunos[0].regras = { bloqueio: { ativo: false } };
  const vazio = await chamar(combinadosApi, 'POST', { acao: 'pedir' }, { alunoId: 'a1' });
  assert.equal(vazio.codigo, 400);
});


test('cuidado: reaplicar os testes só quando o último teste tem 8 semanas ou mais', async () => {
  const t = preparar({
    extra: {
      treino_feedbacks: [
        { id: 'f1', aluno_id: 'a1', exercicio_id: 'teste-1', exercicio_nome: 'Agachamento livre', created_at: ha(60) },
        { id: 'f2', aluno_id: 'a1', exercicio_id: 'teste-2', exercicio_nome: 'Supino reto', created_at: ha(60) },
        { id: 'f3', aluno_id: 'a2', exercicio_id: 'teste-1', exercicio_nome: 'Agachamento livre', created_at: ha(20) },
        { id: 'f4', aluno_id: 'a2', exercicio_id: 'ex-9', exercicio_nome: 'Remada', created_at: ha(90) },
      ],
    },
  });
  estado.usuario = treinador();
  const lista = (await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'reteste');
  assert.equal(lista.length, 1, 'só a1 (a2 testou há 20 dias; feedback comum não conta)');
  assert.equal(lista[0].alunoId, 'a1');
  assert.match(lista[0].detalhe, /8 semanas/);
  assert.match(lista[0].mensagem, /Rebeca/);
  assert.equal(lista[0].titulo, 'Hora de reaplicar os testes');

  // desligar para todos esconde; enviar uma vez some e não repete
  t.treinadores[0].regras = { cuidado: { reteste: false } };
  assert.equal((await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'reteste').length, 0);
  t.treinadores[0].regras = {};
  const env = await chamar(cuidados, 'POST', { acao: 'enviar' }, { alunoId: 'a1', tipo: 'reteste', chave: lista[0].chave });
  assert.equal(env.codigo, 200, JSON.stringify(env.corpo));
  assert.equal(arquivos.pushes.at(-1).data?.caminho ?? '/aluno/avaliacao?aba=testes', '/aluno/avaliacao?aba=testes');
  assert.equal((await chamar(cuidados, 'GET', {})).corpo.itens.filter((i) => i.tipo === 'reteste').length, 0);
});

test('cuidado: resumo do mês só nos primeiros dias e só para quem treinou no mês que passou', async () => {
  const t = preparar({
    extra: {
      treino_sessoes: [
        { id: 's1', aluno_id: 'a1', iniciada_em: '2026-11-03T12:00:00Z', series_feitas: 8 },
        { id: 's2', aluno_id: 'a1', iniciada_em: '2026-11-10T12:00:00Z', series_feitas: 9 },
        { id: 's3', aluno_id: 'a1', iniciada_em: '2026-11-10T20:00:00Z', series_feitas: 3 }, // mesmo dia: conta uma vez
        { id: 's4', aluno_id: 'a1', iniciada_em: '2026-12-01T12:00:00Z', series_feitas: 7 }, // do mês novo: não entra
        { id: 's5', aluno_id: 'a2', iniciada_em: '2026-11-05T12:00:00Z', series_feitas: 0 }, // sem série feita: não conta
      ],
    },
  });
  const alunos = t.alunos.filter((a) => a.treinador_id === 't1' && a.status === 'ativo');
  const rodar = async (quando) => sugestoes(estado.banco.cliente ?? require('../lib/supabase-admin').getSupabaseAdmin(), { treinador: t.treinadores[0], alunos, agora: Date.parse(quando) });
  const inicio = (await rodar('2026-12-03T15:00:00Z')).filter((i) => i.tipo === 'mensal');
  assert.equal(inicio.length, 1);
  assert.equal(inicio[0].alunoId, 'a1');
  assert.equal(inicio[0].chave, '2026-11');
  assert.match(inicio[0].detalhe, /2 treinos em novembro/);
  assert.match(inicio[0].mensagem, /resumo de novembro: 2 treinos feitos/);
  const meio = (await rodar('2026-12-16T15:00:00Z')).filter((i) => i.tipo === 'mensal');
  assert.equal(meio.length, 0, 'depois do dia 7 o resumo do mês passado não aparece mais');
});
