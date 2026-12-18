// O feed do aluno nunca mostra o que o sistema avisa ao personal (ex.: "Diagnóstico respondido", "aluno faltou").
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { criarBanco, estado, chamar } = require('./_ambiente');
const feed = require('../api/notificacoes');

const raiz = path.join(__dirname, '..');
const arquivosJs = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name === 'test' ? [] : e.isDirectory() ? arquivosJs(path.join(dir, e.name)) : e.name.endsWith('.js') ? [path.join(dir, e.name)] : []));

test('feed do aluno: avisos feitos para o personal não aparecem, os do aluno sim; o personal vê os dele', async () => {
  const agora = new Date().toISOString();
  const n = (id, tipo, aluno_id = 'a1') => ({ id, treinador_id: 't1', aluno_id, tipo, titulo: tipo, corpo: 'x', enviado_em: agora, lido: false });
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Personal', plano: 'ativo' }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', status: 'ativo' }],
    notificacoes: [n('9', 'combinados_aceitos'), n('1', 'diagnostico_respondido'), n('2', 'diagnostico_atualizado'), n('3', 'aluno_faltou'), n('4', 'interessado', null), n('5', 'cardio_extra'), n('6', 'aluno_cadastrou'), n('7', 'cuidado'), n('8', 'aviso', null)],
    notificacao_curtidas: [],
  });
  estado.usuario = { role: 'aluno', treinadorId: 't1', alunoId: 'a1', uid: 'u-a1' };
  const doAluno = await chamar(feed, 'GET');
  assert.deepEqual(doAluno.corpo.notificacoes.map((x) => x.id).sort(), ['7', '8']);
  estado.usuario = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };
  assert.equal((await chamar(feed, 'GET')).corpo.notificacoes.length, 9);
});

// Avisos gravados direto em notificacoes que SÃO para o aluno (o resto das inserções diretas é aviso ao personal).
const PARA_O_ALUNO = new Set(['lembrete_auto']);

test('todo tipo enviado ao personal (avisarTreinador ou inserção direta) está na lista que o feed do aluno esconde', () => {
  const lista = new Set(feed.SO_DO_TREINADOR_LISTA);
  const tipos = new Set();
  for (const arq of arquivosJs(raiz)) {
    const s = fs.readFileSync(arq, 'utf8');
    let i = -1;
    while ((i = s.indexOf('avisarTreinador(', i + 1)) >= 0) {
      if (/function\s+$/.test(s.slice(Math.max(0, i - 12), i))) continue;
      const bloco = s.slice(i, i + 900);
      const m = bloco.match(/tipo:\s*([^\n]+)/);
      assert.ok(m, `avisarTreinador sem tipo em ${path.relative(raiz, arq)}`);
      for (const t of m[1].match(/'[a-z_]+'/g) || []) tipos.add(t.slice(1, -1));
    }
  }
  for (const arq of arquivosJs(raiz)) {
    const s = fs.readFileSync(arq, 'utf8');
    let i = -1;
    while ((i = s.indexOf("from('notificacoes').insert({", i + 1)) >= 0) {
      const bloco = s.slice(i, s.indexOf('})', i));
      const m = bloco.match(/tipo:\s*'([a-z_]+)'/);
      if (m && !PARA_O_ALUNO.has(m[1])) tipos.add(m[1]);
    }
  }
  assert.ok(tipos.size >= 12, 'achou os tipos usados');
  for (const t of tipos) assert.ok(lista.has(t), `o tipo "${t}" é um aviso ao personal e precisa entrar em SO_DO_TREINADOR_LISTA (api/notificacoes/index.js)`);
});
