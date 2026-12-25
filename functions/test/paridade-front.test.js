// Regras espelhadas entre a tela (src/lib) e o servidor (functions/lib): se uma mudar sem a outra, o CI quebra.
// A tela só mostra e pré-calcula; quem decide é o servidor. Aqui conferimos os casos críticos dos dois lados.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const front = (arquivo) => import(pathToFileURL(path.join(__dirname, '../../src/lib', arquivo)).href);

test('idade: a mesma data de nascimento dá a mesma idade (inclusive no dia do aniversário e em data inválida)', async () => {
  const f = await front('idade.js');
  const s = require('../lib/idade');
  const hoje = '2026-12-24';
  const casos = ['1990-12-24', '1990-12-25', '1990-12-23', '2000-02-29', '1920-01-01', '1919-12-31', '2026-12-25', '2026-12-24', '1990-02-30', '1990-13-01', '', null, 'abc', '1980-6-5'];
  for (const n of casos) assert.equal(f.idadeDe(n, hoje), s.idadeDe(n, hoje), `nascimento ${JSON.stringify(n)}`);
});

test('idade: FC máxima (Tanaka) igual na tela e no servidor para todas as idades', async () => {
  const f = await front('idade.js');
  const s = require('../lib/idade');
  for (let i = 10; i <= 100; i += 1) assert.equal(f.fcMaxPorIdade(i), s.fcMaxPorIdade(i), `idade ${i}`);
  for (const ruim of [null, undefined, 0, -3, 'x']) assert.equal(f.fcMaxPorIdade(ruim), s.fcMaxPorIdade(ruim), `idade ${ruim}`);
});

test('regras: opções que o personal escolhe são as mesmas nos dois lados', async () => {
  const f = await front('regras.js');
  const s = require('../lib/regras');
  for (const nome of ['FALTAS_QTD', 'CHECKIN_DIAS', 'GUARDA_DIAS', 'AVISO_HORAS', 'REPOR_DIAS']) assert.deepEqual(f[nome], s[nome], nome);
  assert.equal(Math.max(...f.TOLERANCIAS), s.TOLERANCIA_MAX);
});

// Campos que só existem na tela, e por quê (qualquer outra diferença quebra o teste).
const SO_NA_TELA = {
  bloqueio: ['toleranciaDias'], // o prazo de tolerância vem da coluna tolerancia_atraso_dias do personal, não do grupo
};

test('regras: os padrões da tela são os padrões do servidor (grupo por grupo)', async () => {
  const f = await front('regras.js');
  const s = require('../lib/regras');
  const servidor = { ...s.PADRAO_GRUPOS, ...(s.PADRAO || {}) };
  const sem = [];
  for (const [grupo, padrao] of Object.entries(f.PADRAO_REGRAS)) {
    if (!(grupo in servidor)) { sem.push(grupo); continue; }
    const tela = Object.fromEntries(Object.entries(padrao).filter(([campo]) => !(SO_NA_TELA[grupo] || []).includes(campo)));
    assert.deepEqual(tela, servidor[grupo], `padrão do grupo "${grupo}" difere entre tela e servidor`);
  }
  assert.deepEqual(sem, [], `grupos que a tela tem e o servidor não conhece: ${sem.join(', ')}`);
});

test('métodos: todo método que o servidor aceita tem guia na tela, e os extras somam o mesmo volume', async () => {
  const f = await front('metodos.js');
  const s = require('../lib/metodos');
  const semGuia = s.CHAVES_METODO.filter((k) => k !== 'normal' && !f.METODOS[k]);
  assert.deepEqual(semGuia, [], `métodos aceitos pelo servidor sem guia na tela: ${semGuia.join(', ')}`);
  for (const k of Object.keys(f.METODOS)) if (k !== 'normal') assert.ok(s.metodoValido(k), `a tela oferece "${k}", mas o servidor recusa`);
  const extras = [
    ['dropset', { drop1_carga: 40, drop1_reps: 8, drop2_carga: 30, drop2_reps: 6 }, 10, 60],
    ['restpause', { mini1_reps: 4, mini2_reps: 3 }, 8, 80],
    ['unilateral', { lado2_reps: 10, lado2_carga: 20 }, 10, 20],
  ];
  for (const [metodo, e, reps, carga] of extras) {
    assert.equal(f.volumeDosExtras(metodo, e, reps, carga), s.volumeDosExtras(metodo, e, reps, carga), `volume de ${metodo}`);
  }
});

test('saúde: as regiões de cuidado são as mesmas', async () => {
  const f = await front('saude.js');
  const s = require('../lib/saude');
  const ids = (x) => (Array.isArray(x) ? x.map((r) => r.id || r[0] || r.chave) : Object.keys(x)).sort();
  assert.deepEqual(ids(f.REGIOES_CUIDADO), ids(s.REGIOES));
});

test('tipo do aluno: a tabela da tela é a mesma do servidor (tipos, sinais, avisos, ações e compromissos)', async () => {
  const f = await front('tipoAluno.js');
  const s = require('../lib/tipo-aluno');
  for (const nome of ['TIPOS', 'TIPO_PADRAO', 'ROTULOS', 'MODOS', 'COMPROMISSOS_DO_TIPO', 'SINAIS', 'AUTOMACOES_QUE_NAO_SE_APLICAM', 'PLANO_PARA', 'ACOES_DO_TIPO', 'RAZOES']) assert.deepEqual(f[nome], s[nome], nome);
  for (const tipo of [...s.TIPOS, 'x', null, undefined]) {
    assert.equal(f.tipoDe({ tipo }), s.tipoDe({ tipo }));
    assert.equal(f.presencaLivre(tipo), s.presencaLivre(tipo));
    assert.equal(f.temMensalidade(tipo), s.temMensalidade(tipo));
    for (const ag of ['atendimento', 'sessao', 'aula', 'aula_grupo', 'evento', undefined]) assert.equal(f.modoDoCompromisso(tipo, ag), s.modoDoCompromisso(tipo, ag), `${tipo}/${ag}`);
    for (const ac of Object.keys(s.ACOES_DO_TIPO)) assert.equal(f.acaoDoTipo(ac, tipo), s.acaoDoTipo(ac, tipo));
  }
});
