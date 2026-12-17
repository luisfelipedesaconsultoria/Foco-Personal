// Cobrança como decisão: cada pendência chega com o grupo, o dia em que o app pausa o aluno e há quantos dias foi cobrado;
// o personal prorroga o vencimento e escolhe a janela do "vencendo".
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar, arquivos } = require('./_ambiente');
const pagamentos = require('../api/pagamentos');
const { efetivas } = require('../lib/regras');
const { somarDias, hojeBR } = require('../lib/agenda');

const treinador = (id = 't1') => ({ role: 'treinador', treinadorId: id, uid: `uid-${id}` });
const hoje = () => hojeBR();

function preparar({ trein = {}, alunos } = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', ...trein }],
    alunos: alunos || [
      { id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo', push_token: 'tok-a' },
      { id: 'a2', treinador_id: 't1', nome: 'Beto', status: 'ativo', regras: { bloqueio: { ativo: false } } },
      { id: 'a3', treinador_id: 't1', nome: 'Caio', status: 'ativo' },
      { id: 'x1', treinador_id: 't2', nome: 'Outro', status: 'ativo' },
    ],
    pagamentos: [], contatos: [], notificacoes: [], eventos: [], treino_registros: [], treinos_atribuidos: [],
  });
  arquivos.pushes.length = 0;
  return estado.banco.tabelas;
}
const pend = (id, aluno, data, extra = {}) => ({ id, aluno_id: aluno, referencia: `Ref ${id}`, data, status: 'pendente', valor: 10000, ...extra });
const obter = async () => (await chamar(pagamentos, 'GET')).corpo;

test('regra: a janela do vencendo vem em 7 dias e só aceita as opções', () => {
  assert.equal(efetivas({}, {}).cobranca.vencendoDias, 7);
  assert.equal(efetivas({ regras: { cobranca: { vencendoDias: 3 } } }, {}).cobranca.vencendoDias, 3);
  assert.equal(efetivas({ regras: { cobranca: { vencendoDias: 4 } } }, {}).cobranca.vencendoDias, 7, 'valor fora das opções volta ao padrão');
});

test('grupos: atrasada, vencendo (dentro da janela) e adiante', async () => {
  const t = preparar();
  t.pagamentos.push(pend('p1', 'a1', somarDias(hoje(), -5)), pend('p2', 'a1', somarDias(hoje(), 6)), pend('p3', 'a3', somarDias(hoje(), 20)), pend('p4', 'x1', somarDias(hoje(), -9)));
  estado.usuario = treinador();
  const r = await obter();
  const por = Object.fromEntries(r.pendencias.map((p) => [p.id, p]));
  assert.equal(r.pendencias.length, 3, 'cobrança de aluno de outro personal não aparece');
  assert.deepEqual([por.p1.grupo, por.p2.grupo, por.p3.grupo], ['atrasada', 'vencendo', 'adiante']);
  assert.equal(por.p1.atrasoDias, 5);
  assert.equal(por.p2.venceEmDias, 6);
  assert.equal(r.resumo.vencendoDias, 7);
  // com a janela em 3 dias, a que vence em 6 passa para "adiante"
  t.treinadores[0].regras = { cobranca: { vencendoDias: 3 } };
  const r2 = await obter();
  assert.equal(r2.pendencias.find((p) => p.id === 'p2').grupo, 'adiante');
});

test('acesso: diz quando o app pausa o treino (tolerância do personal e exceção do aluno)', async () => {
  const t = preparar({ trein: { tolerancia_atraso_dias: 3 } });
  const venceu = somarDias(hoje(), -2);
  t.pagamentos.push(pend('p1', 'a1', venceu), pend('p2', 'a2', venceu), pend('p3', 'a3', somarDias(hoje(), -10)));
  estado.usuario = treinador();
  const por = Object.fromEntries((await obter()).pendencias.map((p) => [p.id, p]));
  assert.deepEqual(por.p1.acesso, { ativo: true, pausado: false, pausaEm: somarDias(venceu, 4) }, 'venceu há 2 dias, tolerância 3: ainda não pausou');
  assert.deepEqual(por.p2.acesso, { ativo: false }, 'o bloqueio está desligado para o Beto');
  assert.equal(por.p3.acesso.pausado, true, 'venceu há 10 dias: já está pausado');
});

test('cobrado há N dias vem do contato de pagamento que o personal registra', async () => {
  const t = preparar();
  t.pagamentos.push(pend('p1', 'a1', somarDias(hoje(), -5)), pend('p2', 'a3', somarDias(hoje(), -5)));
  t.contatos.push(
    { id: 'c1', treinador_id: 't1', aluno_id: 'a1', canal: 'whatsapp', motivo: 'pagamento', created_at: new Date(Date.now() - 2 * 86400000 - 3600000).toISOString() },
    { id: 'c2', treinador_id: 't1', aluno_id: 'a3', canal: 'whatsapp', motivo: 'faltas', created_at: new Date().toISOString() }, // outro motivo: não é cobrança
  );
  estado.usuario = treinador();
  const por = Object.fromEntries((await obter()).pendencias.map((p) => [p.id, p]));
  assert.equal(por.p1.cobradoHa, 2);
  assert.equal(por.p2.cobradoHa, null);
});

test('prorrogar: empurra o vencimento, avisa o aluno e só vale para cobrança pendente do próprio personal', async () => {
  const t = preparar();
  t.pagamentos.push(pend('p1', 'a1', somarDias(hoje(), -5)), pend('p2', 'a1', somarDias(hoje(), 4)), pend('p3', 'x1', somarDias(hoje(), -5)), { ...pend('p4', 'a3', '2020-01-01'), status: 'pago' });
  estado.usuario = treinador();
  // atrasada: o prazo novo conta a partir de hoje
  let r = await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p1', dias: 7 });
  assert.equal(r.codigo, 200);
  assert.equal(t.pagamentos.find((p) => p.id === 'p1').data, somarDias(hoje(), 7));
  // a vencer: soma ao vencimento que já existia
  r = await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p2', dias: 3 });
  assert.equal(t.pagamentos.find((p) => p.id === 'p2').data, somarDias(hoje(), 7));
  assert.equal(t.notificacoes.filter((n) => n.aluno_id === 'a1' && /Mais prazo/.test(n.titulo)).length, 2);
  assert.match(t.notificacoes[0].corpo, /agora vence em \d{2}\/\d{2}\/\d{4}/);
  // erros
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p3', dias: 7 })).codigo, 404, 'de outro personal');
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p4', dias: 7 })).codigo, 404, 'já paga');
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p1', dias: 0 })).codigo, 400);
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p1', dias: 61 })).codigo, 400);
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p1', dias: 2.5 })).codigo, 400);
  // o aluno não prorroga a própria cobrança
  estado.usuario = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' };
  assert.equal((await chamar(pagamentos, 'POST', { acao: 'prorrogar' }, { id: 'p1', dias: 7 })).codigo, 403);
});
