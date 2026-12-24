// Limpeza diária: só avisos lidos antigos e registros de envio antigos; nada do histórico do aluno.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado } = require('./_ambiente');
const { limparAntigos } = require('../jobs/retencao');

const DIA = 24 * 3600 * 1000;
const AGORA = Date.parse('2026-12-10T12:00:00Z');
const ha = (dias) => new Date(AGORA - dias * DIA).toISOString();

function preparar(extra = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Rebeca', status: 'ativo' }],
    notificacoes: [
      { id: 'n-velha-lida', treinador_id: 't1', aluno_id: 'a1', titulo: 'a', tipo: 'aviso', enviado_em: ha(200), lido: true },
      { id: 'n-velha-nao-lida', treinador_id: 't1', aluno_id: 'a1', titulo: 'b', tipo: 'aviso', enviado_em: ha(200), lido: false },
      { id: 'n-recente-lida', treinador_id: 't1', aluno_id: 'a1', titulo: 'c', tipo: 'aviso', enviado_em: ha(10), lido: true },
      { id: 'n-limite', treinador_id: 't1', aluno_id: 'a1', titulo: 'd', tipo: 'aviso', enviado_em: ha(179), lido: true },
    ],
    automacao_envios: [
      { id: 1, treinador_id: 't1', aluno_id: 'a1', regra: 'cuidado_aniversario', chave: '2024', enviado_em: ha(600) },
      { id: 2, treinador_id: 't1', aluno_id: 'a1', regra: 'cuidado_aniversario', chave: '2026', enviado_em: ha(100) },
      { id: 3, treinador_id: 't1', aluno_id: 'a1', regra: 'pagamento', chave: 'p1:atraso', enviado_em: ha(499) },
    ],
    treino_registros: [{ id: 1, aluno_id: 'a1', treinador_id: 't1', created_at: ha(900) }],
    ...extra,
  });
  return estado.banco.tabelas;
}

test('apaga só aviso LIDO com mais de 180 dias e envio com mais de 500', async () => {
  const t = preparar();
  const r = await limparAntigos({ supabase: estado.banco, agora: AGORA });
  assert.deepEqual(r, { avisos: 1, envios: 1, erros: [], acumulando: [] });
  assert.deepEqual(t.notificacoes.map((n) => n.id).sort(), ['n-limite', 'n-recente-lida', 'n-velha-nao-lida']);
  assert.deepEqual(t.automacao_envios.map((e) => e.id).sort(), [2, 3]);
});

test('não toca no histórico do aluno (séries de treino)', async () => {
  const t = preparar();
  await limparAntigos({ supabase: estado.banco, agora: AGORA });
  assert.equal(t.treino_registros.length, 1);
});

test('rodar de novo não apaga mais nada', async () => {
  preparar();
  await limparAntigos({ supabase: estado.banco, agora: AGORA });
  assert.deepEqual(await limparAntigos({ supabase: estado.banco, agora: AGORA }), { avisos: 0, envios: 0, erros: [], acumulando: [] });
});

test('muito volume: apaga em lotes até o limite por rodada e continua no dia seguinte', async () => {
  const muitos = Array.from({ length: 1200 }, (_, i) => ({ id: 1000 + i, treinador_id: 't1', aluno_id: 'a1', regra: 'x', chave: String(i), enviado_em: ha(700) }));
  const t = preparar({ automacao_envios: muitos });
  const r = await limparAntigos({ supabase: estado.banco, agora: AGORA });
  assert.equal(r.envios, 1200);
  assert.equal(t.automacao_envios.length, 0);
});

test('uma tabela que falha não pula a outra: a limpeza segue e a falha volta em `erros`', async () => {
  const t = preparar();
  const base = estado.banco;
  const quebrado = {
    from: (tabela) =>
      tabela === 'notificacoes'
        ? { select: () => ({ eq: () => ({ lt: () => ({ limit: async () => ({ data: null, error: new Error('banco fora') }) }) }) }) }
        : base.from(tabela),
  };
  const r = await limparAntigos({ supabase: quebrado, agora: AGORA });
  assert.deepEqual(r.erros, ['notificacoes']);
  assert.equal(r.avisos, 0);
  assert.equal(r.envios, 1, 'os envios antigos foram apagados mesmo com a outra tabela fora');
  assert.equal(t.automacao_envios.length, 2);
});
