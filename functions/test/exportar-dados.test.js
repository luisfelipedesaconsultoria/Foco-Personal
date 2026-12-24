// "Baixar meus dados" (LGPD) traz tudo, paginado e sem calar falhas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, cortarEm, estado, chamar } = require('./_ambiente');
const conta = require('../api/conta');
const ESQUEMA = require('./schema-real.json');

const { TABELAS, EXCLUIDAS } = conta;

test('toda tabela com aluno_id está na exportação ou excluída com motivo (nada novo some em silêncio)', () => {
  const comAluno = Object.keys(ESQUEMA).filter((t) => ESQUEMA[t].includes('aluno_id'));
  for (const t of comAluno) assert.ok(TABELAS[t] || EXCLUIDAS[t], `a tabela "${t}" tem aluno_id e não está em TABELAS nem em EXCLUIDAS (api/conta.js)`);
  for (const [t, ordem] of Object.entries(TABELAS)) assert.ok(ESQUEMA[t].includes(ordem), `"${ordem}" não existe em ${t}`);
  for (const t of Object.keys(EXCLUIDAS)) assert.ok(EXCLUIDAS[t].length > 10, `${t}: diga o motivo`);
});

function preparar(extra = {}) {
  estado.usuario = { role: 'aluno', uid: 'u-a1', alunoId: 'a1', treinadorId: 't1' };
  const base = Object.fromEntries(Object.keys(TABELAS).map((t) => [t, []]));
  estado.banco = cortarEm(criarBanco({ treinadores: [{ id: 't1', nome: 'Ana' }], alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Bia', status: 'ativo', push_token: 'secreto', firebase_uid: 'u-a1' }], eventos: [], ...base, ...extra }));
  return estado.banco.tabelas;
}

test('exportação com mais de 1000 registros vem completa e sem o token interno', async () => {
  const mensagens = Array.from({ length: 1250 }, (_, i) => ({ id: `m${i}`, treinador_id: 't1', aluno_id: 'a1', remetente: 'aluno', texto: `oi ${i}`, enviado_em: '2026-12-01T10:00:00Z' }));
  preparar({ mensagens, avaliacoes: [{ id: 'v1', aluno_id: 'a1', fotos: [{ path: 'avaliacoes/a1/frente.jpg' }] }], recados_video: [{ id: 'r1', treinador_id: 't1', aluno_id: 'a1', video_path: 'recados/u-t1/r1.mp4' }] });
  const r = await chamar(conta, 'GET', { acao: 'exportar' });
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.mensagens.length, 1250);
  assert.equal(r.corpo.aluno.push_token, undefined);
  assert.equal(r.corpo.incompleto, undefined);
  assert.deepEqual(r.corpo.arquivos.sort(), ['avaliacoes/a1/frente.jpg', 'recados/u-t1/r1.mp4']);
  assert.match(r.corpo.arquivosForaDoJson, /não vêm neste JSON/);
  for (const t of Object.keys(TABELAS)) assert.ok(Array.isArray(r.corpo[t]), `${t} presente`);
});

test('tabela que falha aparece em "incompleto" em vez de uma lista vazia calada', async () => {
  const t = preparar();
  const original = estado.banco.from;
  estado.banco.from = (nome) => {
    if (nome === 'contatos') throw new Error('banco fora do ar');
    return original(nome);
  };
  const r = await chamar(conta, 'GET', { acao: 'exportar' });
  assert.equal(r.codigo, 200);
  assert.deepEqual(r.corpo.incompleto, ['contatos']);
  assert.equal(r.corpo.contatos, undefined);
  void t;
});
