// Ficha de saúde do aluno: validação, sugestão pela dor dos treinos, trava de periodização e sinal na lista Atenção.
require('./_ambiente');
const test = require('node:test');
const assert = require('node:assert/strict');
const { lerGuardada, aplicar, sugerirRegioes, situacao, fichaDoAluno, salvarFicha, exigirLiberacao } = require('../lib/saude');
const { efetivas, validarDoPersonal } = require('../lib/regras');
const { sinaisDoRadar } = require('../lib/radar');

// Banco de mentira: cada tabela é uma lista de linhas; filtra por eq/in e guarda o que foi gravado em update.
function banco(tabelas) {
  const gravados = [];
  const from = (nome) => {
    const filtros = [];
    let alteracao = null;
    const q = {
      select: () => q,
      update: (v) => { alteracao = v; return q; },
      eq: (c, v) => { filtros.push((l) => l[c] === v); return q; },
      in: (c, vs) => { filtros.push((l) => vs.includes(l[c])); return q; },
      gte: () => q, not: () => q, order: () => q, range: () => q, limit: () => q,
      maybeSingle: async () => ({ data: (tabelas[nome] || []).filter((l) => filtros.every((f) => f(l)))[0] || null, error: null }),
      then: (ok, erro) => {
        const linhas = (tabelas[nome] || []).filter((l) => filtros.every((f) => f(l)));
        if (alteracao) { for (const l of linhas) Object.assign(l, alteracao); gravados.push({ tabela: nome, valor: alteracao }); }
        return Promise.resolve({ data: alteracao ? null : linhas, error: null }).then(ok, erro);
      },
    };
    return q;
  };
  return { from, gravados };
}

const ALUNO = { id: 'a1', treinador_id: 't1', nome: 'Ana Souza', status: 'ativo', regras: {}, saude: null, created_at: '2026-01-01T00:00:00Z' };
const TREINADOR = { id: 't1', regras: {}, automacoes: {} };

test('ficha: regiões inválidas são recusadas, repetidas são juntadas e nada além do vocabulário do app entra', () => {
  assert.deepEqual(aplicar(null, { regioes: ['joelho', 'joelho', 'lombar'] }).ficha.regioes, ['joelho', 'lombar']);
  assert.match(aplicar(null, { regioes: ['cotovelo-direito'] }).erro, /inválida/);
  assert.match(aplicar(null, { regioes: 'joelho' }).erro, /inválida/);
  assert.match(aplicar(null, { dispensar: 'dedo' }).erro, /inválida/);
  assert.deepEqual(lerGuardada({ regioes: ['joelho', 'x'], liberacao: { em: 'ontem' }, dispensadas: 5 }), { regioes: ['joelho'], liberacao: null, dispensadas: [] });
});

test('ficha: liberação médica guarda a data da primeira vez e pode ser apagada', () => {
  const a = aplicar(null, { liberacao: { registrada: true } }, '2026-12-17').ficha;
  assert.deepEqual(a.liberacao, { em: '2026-12-17' });
  const b = aplicar(a, { liberacao: { registrada: true } }, '2026-12-30').ficha;
  assert.equal(b.liberacao.em, '2026-12-17', 'registrar de novo não muda a data');
  assert.equal(aplicar(b, { liberacao: { registrada: false } }).ficha.liberacao, null);
  assert.match(aplicar(null, { liberacao: true }).erro, /Informe/);
});

test('ficha: marcar uma região volta a permitir a sugestão dela; dispensar impede que volte', () => {
  const dor = [{ dor_local: 'Joelho direito' }, { dor_local: 'dor no joelho' }, { dor_local: 'ombro' }];
  assert.deepEqual(sugerirRegioes(dor, lerGuardada(null)).map((s) => [s.regiao, s.vezes]), [['joelho', 2]], 'ombro só apareceu 1 vez: ainda não sugere');
  const dispensada = aplicar(null, { dispensar: 'joelho' }).ficha;
  assert.deepEqual(sugerirRegioes(dor, dispensada), []);
  const marcada = aplicar(dispensada, { regioes: ['joelho'] }).ficha;
  assert.deepEqual(marcada.dispensadas, [], 'na ficha, deixa de estar dispensada');
  assert.deepEqual(sugerirRegioes(dor, marcada), [], 'e já está na ficha, então não é sugerida');
});

test('situação: só exige liberação quando o PAR-Q tem alerta; a regra decide se isso trava', () => {
  const ficha = lerGuardada(null);
  const sem = situacao({ ficha, anamnese: null, regras: efetivas(TREINADOR, ALUNO) });
  assert.equal(sem.parq, 'sem_resposta');
  assert.equal(sem.exigeLiberacao, false);
  const alerta = { termo_aceito: true, alerta: true };
  const padrao = situacao({ ficha, anamnese: alerta, regras: efetivas(TREINADOR, ALUNO) });
  assert.deepEqual([padrao.parq, padrao.exigeLiberacao, padrao.travado], ['alerta', true, false], 'por padrão a regra vem desligada: só avisa');
  const ligada = situacao({ ficha, anamnese: alerta, regras: efetivas({ regras: { saude: { travar: true } } }, ALUNO) });
  assert.equal(ligada.travado, true);
  const liberado = situacao({ ficha: aplicar(null, { liberacao: { registrada: true } }).ficha, anamnese: alerta, regras: efetivas({ regras: { saude: { travar: true } } }, ALUNO) });
  assert.deepEqual([liberado.exigeLiberacao, liberado.travado], [false, false]);
  assert.equal(situacao({ ficha, anamnese: { termo_aceito: true, alerta: false }, regras: efetivas(TREINADOR, ALUNO) }).parq, 'sem_alerta');
});

test('regra saude.travar: o personal liga no padrão e abre exceção por aluno', () => {
  const r = validarDoPersonal({}, { saude: { travar: true } });
  assert.equal(efetivas({ regras: r.valor }, ALUNO).saude.travar, true);
  assert.equal(efetivas({ regras: r.valor }, { ...ALUNO, regras: { saude: { travar: false } } }).saude.travar, false);
  assert.match(validarDoPersonal({}, { saude: { travar: 'sim' } }).erro, /ligado ou desligado/);
});

test('exigirLiberacao: com a regra ligada, PAR-Q com alerta e sem liberação trava com 409; liberando, passa', async () => {
  const tabelas = {
    alunos: [{ ...ALUNO }],
    treinadores: [{ ...TREINADOR, regras: { saude: { travar: true } } }],
    anamneses: [{ aluno_id: 'a1', termo_aceito: true, alerta: true }],
    treino_feedbacks: [],
  };
  const db = banco(tabelas);
  await assert.rejects(exigirLiberacao(db, { alunoId: 'a1', treinadorId: 't1' }), (e) => e.status === 409 && /liberação médica/.test(e.message));
  await salvarFicha(db, { alunoId: 'a1', treinadorId: 't1', corpo: { liberacao: { registrada: true } } });
  await exigirLiberacao(db, { alunoId: 'a1', treinadorId: 't1' });
  await assert.rejects(salvarFicha(db, { alunoId: 'a1', treinadorId: 'outro', corpo: { regioes: ['joelho'] } }), (e) => e.status === 404, 'aluno de outro personal não existe para ele');
});

test('fichaDoAluno: devolve a situação e sugere a região onde a dor se repetiu', async () => {
  const db = banco({
    alunos: [{ ...ALUNO, saude: { regioes: ['lombar'] } }],
    treinadores: [TREINADOR],
    anamneses: [],
    treino_feedbacks: [{ aluno_id: 'a1', dor: true, dor_local: 'joelho' }, { aluno_id: 'a1', dor: true, dor_local: 'Joelho esquerdo' }, { aluno_id: 'a1', dor: true, dor_local: 'lombar' }, { aluno_id: 'outro', dor: true, dor_local: 'ombro' }],
  });
  const f = await fichaDoAluno(db, { alunoId: 'a1', treinadorId: 't1' });
  assert.deepEqual(f.regioes, ['lombar']);
  assert.deepEqual(f.sugestoes, [{ regiao: 'joelho', rotulo: 'joelho', vezes: 2 }]);
  assert.equal(f.parq, 'sem_resposta');
  const depois = await salvarFicha(db, { alunoId: 'a1', treinadorId: 't1', corpo: { dispensar: 'joelho' } });
  assert.deepEqual(depois.sugestoes, []);
  await assert.rejects(salvarFicha(db, { alunoId: 'a1', treinadorId: 't1', corpo: { regioes: ['x'] } }), (e) => e.status === 400);
});

test('radar: o sinal "saude" só aparece com a regra ligada, PAR-Q com alerta e sem liberação', async () => {
  const outro = { ...ALUNO, id: 'a2', nome: 'Bia Lima', saude: { liberacao: { em: '2026-12-01', nota: '' } } };
  const semAlerta = { ...ALUNO, id: 'a3', nome: 'Caio Reis' };
  const tabelas = {
    alunos: [ALUNO, outro, semAlerta],
    anamneses: [{ aluno_id: 'a1', termo_aceito: true, alerta: true }, { aluno_id: 'a2', termo_aceito: true, alerta: true }, { aluno_id: 'a3', termo_aceito: true, alerta: false }],
    contatos: [], notificacoes: [], automacao_envios: [], agenda_faltas: [], treino_sessoes: [],
  };
  const desligado = await sinaisDoRadar(banco(tabelas), { treinador: TREINADOR, alunos: tabelas.alunos });
  assert.equal(desligado.alertas.filter((a) => a.tipo === 'saude').length, 0, 'desligado por padrão');
  const ligado = await sinaisDoRadar(banco(tabelas), { treinador: { ...TREINADOR, regras: { atencao: { saude: true } } }, alunos: tabelas.alunos });
  assert.deepEqual(ligado.alertas.filter((a) => a.tipo === 'saude').map((a) => a.alunoId), ['a1'], 'a2 tem liberação e a3 não tem alerta');
});
