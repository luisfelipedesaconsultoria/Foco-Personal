const test = require('node:test');
const assert = require('node:assert/strict');
const { painelAdmin } = require('../lib/admin-painel');

const AGORA = Date.parse('2026-12-11T12:00:00Z');
const dias = (n) => new Date(AGORA - n * 86400000).toISOString();
const t = (id, extra) => ({ id, nome: `T${id}`, estado: 'trial', plano: 'trial', diasRestantes: 10, totalAlunos: 0, alunosAtivos: 0, createdAt: dias(1), ...extra });

test('o painel do admin lista quem pede ação, do mais urgente ao menos', () => {
  const lista = [
    t(1, { estado: 'trial', diasRestantes: 2, totalAlunos: 4, alunosAtivos: 4 }),
    t(2, { estado: 'ativo', plano: 'ativo', assinaturaSolicitadaEm: dias(0), alunosAtivos: 3, totalAlunos: 3 }),
    t(3, { estado: 'vencido', plano: 'ativo', alunosAtivos: 1, totalAlunos: 1 }),
    t(4, { estado: 'trial', createdAt: dias(9) }),
    t(5, { estado: 'ativo', plano: 'ativo', alunosAtivos: 5, totalAlunos: 5, createdAt: dias(100) }),
  ];
  const r = painelAdmin(lista, AGORA);
  assert.deepEqual(r.atencao.map((a) => a.tipo), ['pedido', 'vencido', 'trial_acaba', 'parado']);
  assert.equal(r.trialsExpirando, 1);
  assert.equal(r.pagantes, 2);
  assert.equal(r.novos7, 3);
  assert.equal(r.semAlunos, 1);
  assert.equal(r.conversaoPct, 100, 'quem já testou e virou plano: 3 de 3 ativos/vencidos... só conta plano ativo sobre os que passaram do teste');
});
