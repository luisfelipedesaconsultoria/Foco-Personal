// Modelos por foco (feminino, glúteos, abdômen, peito, costas, implementos, Hyrox, endurance) sobem na lista de sugestões.
const test = require('node:test');
const assert = require('node:assert/strict');
const { programas } = require('../lib/catalogo');
const P = require('../lib/periodizacao');

const templates = programas().map((p, i) => ({ id: `t${i}`, nome: p.nome, nivel: p.nivel, objetivo: p.objetivo, modalidade: p.modalidade, dias: p.dias }));
const perfil = { objetivo: 'hipertrofia', nivel: 'intermediario', dias: 4, local: 'academia', modalidade: 'musculacao' };

test('o foco do personal faz os modelos daquele foco subirem na lista', () => {
  const semFoco = P.rankearTreinos(templates, perfil);
  const peito = P.rankearTreinos(templates, { ...perfil, foco: 'peito' });
  assert.ok(peito.some((t) => /Peitoral em foco|PHUL/.test(t.nome)), 'peito aparece entre os 6');
  assert.ok(peito[0].porque.some((x) => /foco: peitoral/.test(x)));
  assert.notDeepEqual(semFoco.map((t) => t.id), peito.map((t) => t.id));

  const gluteo = P.rankearTreinos(templates, { ...perfil, foco: 'gluteo' });
  assert.ok(gluteo.slice(0, 3).some((t) => /Glúteos|Feminino/.test(t.nome)));
});

test('Hyrox, endurance e implementos aparecem para a modalidade funcional', () => {
  const base = { objetivo: 'condicionamento', nivel: 'intermediario', dias: 4, local: 'academia', modalidade: 'funcional' };
  for (const [foco, re] of [['hyrox', /Hyrox/], ['endurance', /Endurance/], ['implementos', /implementos|Suspensão/]]) {
    const r = P.rankearTreinos(templates, { ...base, foco });
    assert.ok(r.some((t) => re.test(t.nome)), `${foco}: ${r.map((t) => t.nome).join(' | ')}`);
  }
});

test('para aluna, modelos femininos ganham um pequeno impulso; foco inválido é ignorado', () => {
  const base = { ...perfil, dias: 3 };
  const mulher = P.rankearTreinos(templates, { ...base, genero: 'feminino' });
  const homem = P.rankearTreinos(templates, { ...base, genero: 'masculino' });
  const fem = (lista) => lista.filter((t) => /Feminino/.test(t.nome)).length;
  assert.ok(fem(mulher) >= fem(homem));
  const lixo = P.rankearTreinos(templates, { ...base, foco: 'constructor' });
  assert.deepEqual(lixo.map((t) => t.id), P.rankearTreinos(templates, base).map((t) => t.id));
});
