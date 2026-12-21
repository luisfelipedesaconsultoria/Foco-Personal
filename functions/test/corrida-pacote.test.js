// Corrida: estímulos com interruptor, modelos de periodização, explicação da semana, sugestão pela anamnese, rascunho e publicação,
// edição da semana e do treino, calendário e strikes.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/corrida-plano');
const E = require('../lib/corrida-estimulos');
const { editarSemana, editarSessao, preservarEditadas } = require('../lib/corrida-edicao');
const { sugerirPlano } = require('../lib/corrida-sugestao');
const D = require('../lib/diagnostico');
const { criarBanco, estado, chamar: chamarBase } = require('./_ambiente');
const api = require('../api/corrida');
const resumoApi = require('../api/resumo');
const agendaApi = require('../api/agenda');
const C = require('../lib/corrida');

const HOJE = '2026-12-21'; // segunda-feira
const par = (extra = {}) => {
  const r = P.lerParametros({ prova: '10k', dias: [2, 4, 6, 7], nivel: 'intermediario', kmAtuais: 25, semanas: 12, ...extra }, { hoje: HOJE, vamKmh: 15 });
  assert.ok(!r.erro, r.erro);
  return r.valor;
};
const plano = (extra) => P.gerarPlano(par(extra));
const tipos = (p) => new Set(p.semanas.flatMap((s) => s.sessoes.map((x) => x.tipo)));

test('estímulos: sem escolha o plano é o de sempre; com escolha, o que está desligado não aparece e o núcleo nunca sai', () => {
  const antigo = tipos(plano({ nivel: 'avancado' }));
  assert.ok(!antigo.has('cruise') && !antigo.has('piramide') && !antigo.has('progressivo') && !antigo.has('ladeira'), 'os estímulos novos só entram quando o personal escolhe');
  const tudo = tipos(plano({ nivel: 'avancado', estimulos: {}, semanas: 20 }));
  assert.ok(tudo.has('cruise') || tudo.has('progressivo') || tudo.has('piramide') || tudo.has('ladeira'), 'com os interruptores, a variedade entra');
  const sem = tipos(plano({ nivel: 'avancado', semanas: 20, estimulos: { intervalado: false, piramide: false, tiros: false, ladeira: false, subidas: false, fartlek: false, leve: false, longao: false } }));
  for (const t of ['intervalado', 'piramide', 'repeticao', 'ladeira', 'subidas', 'fartlek']) assert.ok(!sem.has(t), `${t} desligado não pode aparecer`);
  assert.ok(sem.has('leve') && sem.has('longao'), 'rodagem leve e longão são o núcleo e não saem');
});

test('estímulos: id desconhecido ou valor que não é ligado/desligado é recusado', () => {
  const l = (estimulos) => P.lerParametros({ prova: '10k', dias: [2, 4, 6], estimulos }, { hoje: HOJE });
  assert.match(l({ bobagem: true }).erro, /desconhecido/);
  assert.match(l({ limiar: 'sim' }).erro, /ligado ou desligado/);
  assert.match(l([]).erro, /lista/);
  assert.ok(!l({ limiar: false }).erro);
});

test('longão parcelado: em dois dias seguidos nas provas longas quando o personal liga; 10 km nunca', () => {
  const dois = (p) => p.semanas.some((s) => s.sessoes.some((x) => /dia 2/.test(x.nome)));
  assert.equal(dois(plano({ prova: '42k', semanas: 20, estimulos: { longao_parcelado: true }, dias: [2, 4, 6, 7] })), true);
  assert.equal(dois(plano({ prova: '42k', semanas: 20, estimulos: { longao_parcelado: false }, dias: [2, 4, 6, 7] })), false);
  assert.equal(dois(plano({ prova: '10k', estimulos: { longao_parcelado: true } })), false);
  assert.equal(dois(plano({ prova: 'ultra', semanas: 24 })), true, 'a ultra continua parcelando como antes');
});

test('qualidades por semana, alívio e polimento são escolha do personal', () => {
  const p = plano({ nivel: 'avancado', dias: [1, 2, 4, 6, 7], semanas: 16, qualidades: 1, aliviar: 3, taper: 3, prova: '21k' });
  const fortes = (s) => s.sessoes.filter((x) => !['leve', 'recuperacao', 'longao', 'longao2', 'teste', 'ritmo', 'ativacao', 'shakeout', 'prova'].includes(x.tipo)).length;
  assert.ok(p.semanas.every((s) => fortes(s) <= 1), 'no máximo 1 treino forte por semana');
  assert.equal(p.semanas.filter((s) => s.tipo === 'polimento').length, 2, 'polimento de 3 semanas = 2 de polimento + a semana da prova');
  assert.equal(p.semanas[p.semanas.length - 1].tipo, 'prova');
  assert.ok(p.semanas.filter((s) => s.tipo === 'leve').length >= 3, 'alívio a cada 3 semanas');
  assert.match(P.lerParametros({ prova: '10k', dias: [2, 4, 6], qualidades: 3 }, { hoje: HOJE }).erro, /0 a 2/);
  assert.match(P.lerParametros({ prova: '10k', dias: [2, 4, 6], aliviar: 5 }, { hoje: HOJE }).erro, /3 ou 4/);
  assert.match(P.lerParametros({ prova: '10k', dias: [2, 4, 6], taper: 4 }, { hoje: HOJE }).erro, /1 a 3/);
});

test('modelos de periodização: cada um monta plano válido em todas as provas, com as fases e os nomes do modelo', () => {
  for (const modelo of E.MODELOS_IDS) {
    for (const prova of ['5k', '10k', '15k', '21k', '30k', '42k', '55k', 'ultra']) {
      const p = plano({ prova, modelo, semanas: 18, estimulos: {}, dias: [2, 4, 6, 7] });
      assert.equal(p.semanas.length, 18, `${modelo}/${prova}`);
      for (const s of p.semanas) {
        assert.ok(s.volumeKm > 0 && Number.isFinite(s.duracaoMin), `${modelo}/${prova} semana ${s.n}`);
        assert.ok(s.sessoes.every((x) => x.distanciaKm > 0), `${modelo}/${prova} semana ${s.n} sessão sem distância`);
        assert.ok(s.faseNome && s.nota && s.explicacao, `${modelo}/${prova} semana ${s.n} sem nome, nota ou explicação`);
      }
      assert.equal(p.semanas[p.semanas.length - 1].tipo, 'prova');
    }
  }
  assert.ok(plano({ modelo: 'lydiard' }).semanas.some((s) => s.faseNome === 'Subidas'));
  assert.ok(plano({ modelo: 'blocos' }).semanas.some((s) => s.faseNome === 'Acumulação'));
  assert.equal(plano({ modelo: 'reversa', semanas: 16 }).semanas[0].fase, 'desenvolvimento', 'a reversa começa pela intensidade');
  const lyd = plano({ modelo: 'lydiard', semanas: 16 });
  assert.ok(lyd.semanas.filter((s) => s.fase === 'base').every((s) => s.sessoes.every((x) => ['leve', 'recuperacao', 'longao', 'teste'].includes(x.tipo))), 'a base de Lydiard não tem qualidade');
  assert.match(P.lerParametros({ prova: '10k', dias: [2, 4, 6], modelo: 'inventado' }, { hoje: HOJE }).erro, /modelo/);
});

test('cada semana traz uma explicação em primeira pessoa, com o volume, o longão e o motivo dos treinos fortes', () => {
  const p = plano({ semanas: 12 });
  for (const s of p.semanas) assert.ok(s.explicacao.length > 60, `semana ${s.n}`);
  assert.match(p.semanas[0].explicacao, /Semana 1 de 12/);
  assert.match(p.semanas[0].explicacao, /eu quero|Eu quero|eu coloco|Começamos com/i);
  const comLimiar = p.semanas.find((s) => s.sessoes.some((x) => x.tipo === 'limiar'));
  assert.match(comLimiar.explicacao, /limiar/i);
  assert.match(p.semanas.find((s) => s.tipo === 'leve').explicacao, /alívio/);
  assert.match(p.semanas[p.semanas.length - 1].explicacao, /semana da prova/i);
  assert.equal(plano({ semanas: 12 }).semanas[3].explicacao, p.semanas[3].explicacao, 'mesma semana, mesma explicação');
});

test('edição da semana: o personal reescreve o texto; vazio volta ao texto do sistema; semana fica marcada', () => {
  const p = plano();
  const novo = editarSemana(p, { semana: 3, explicacao: 'Hoje vamos com calma, pessoal.' });
  assert.equal(novo.semanas[2].explicacao, 'Hoje vamos com calma, pessoal.');
  assert.equal(novo.semanas[2].editada, true);
  assert.equal(novo.semanas[0].editada, undefined);
  const volta = editarSemana(novo, { semana: 3, explicacao: '   ' });
  assert.equal(volta.semanas[2].explicacao, p.semanas[2].explicacao);
  assert.throws(() => editarSemana(p, { semana: 99, explicacao: 'x' }), /não encontrada/);
  assert.throws(() => editarSemana(p, { semana: 1 }), /Nada para mudar/);
});

test('edição do treino: trocar o estímulo, a distância, o dia e os blocos com as contas refeitas', () => {
  const p = plano({ semanas: 14 });
  const sem = p.semanas[5];
  const leve = sem.sessoes.find((x) => x.tipo === 'leve');
  const trocado = editarSessao(p, { semana: sem.n, id: leve.id, trocarPara: 'cruise' });
  const novaSemana = trocado.semanas[5];
  const s2 = novaSemana.sessoes.find((x) => x.id === leve.id);
  assert.equal(s2.tipo, 'cruise');
  assert.equal(s2.dia, leve.dia);
  assert.equal(s2.data, leve.data);
  assert.equal(s2.editada, true);
  assert.equal(novaSemana.editada, true);
  assert.ok(Math.abs(novaSemana.volumeKm - novaSemana.sessoes.reduce((t, x) => t + x.distanciaKm, 0)) < 0.3, 'o volume da semana é refeito');
  assert.ok(novaSemana.zonasMin.some((m) => m > 0));

  const longao = sem.sessoes.find((x) => x.tipo === 'longao');
  const maior = editarSessao(p, { semana: sem.n, id: longao.id, distanciaKm: longao.distanciaKm + 3 }).semanas[5];
  assert.ok(Math.abs(maior.sessoes.find((x) => x.id === longao.id).distanciaKm - (longao.distanciaKm + 3)) < 0.2);
  assert.ok(maior.longaoKm > sem.longaoKm);
  assert.throws(() => editarSessao(p, { semana: sem.n, id: longao.id, distanciaKm: 500 }), /Distância/);

  const outroDia = [1, 3, 5].find((d) => !sem.sessoes.some((x) => x.dia === d));
  const movido = editarSessao(p, { semana: sem.n, id: leve.id, dia: outroDia }).semanas[5].sessoes.find((x) => x.id === leve.id);
  assert.equal(movido.dia, outroDia);
  assert.equal(movido.data, P.somar(sem.inicio, outroDia - 1));
  const trocaDeDias = editarSessao(p, { semana: sem.n, id: leve.id, dia: longao.dia }).semanas[5];
  assert.equal(trocaDeDias.sessoes.find((x) => x.id === longao.id).dia, leve.dia, 'o dia ocupado troca de lugar');

  const blocos = editarSessao(p, { semana: sem.n, id: leve.id, blocos: [{ papel: 'aquecimento', zona: 2, km: 2 }, { papel: 'principal', zona: 4, reps: 5, metros: 1000, pausa: { zona: 1, min: 2 } }, { papel: 'volta', zona: 1, km: 1.5 }] }).semanas[5].sessoes.find((x) => x.id === leve.id);
  assert.ok(blocos.distanciaKm > 8 && blocos.zonasMin[3] > 0, 'tiros de 1.000 m em Z4 contam na zona 4');
  assert.throws(() => editarSessao(p, { semana: sem.n, id: leve.id, blocos: [{ zona: 9, km: 3 }] }), /Zona/);
  assert.throws(() => editarSessao(p, { semana: sem.n, id: leve.id, blocos: [] }), /1 a 12 blocos/);
  assert.throws(() => editarSessao(p, { semana: sem.n, id: leve.id, trocarPara: 'xyz' }), /não existe/);
  const prova = p.semanas[p.semanas.length - 1].sessoes.find((x) => x.tipo === 'prova');
  assert.throws(() => editarSessao(p, { semana: p.semanas.length, id: prova.id, trocarPara: 'leve' }), /não pode ser trocado/);
});

test('plano vivo respeita a semana que o personal editou', () => {
  const p = plano({ semanas: 14 });
  const editado = editarSemana(p, { semana: 6, explicacao: 'Semana do meu jeito.' });
  const regenerado = P.gerarPlano({ ...par({ semanas: 14 }), fatores: { 6: 0.5, 7: 0.5 } });
  const final = preservarEditadas(regenerado, editado);
  assert.equal(final.semanas[5].explicacao, 'Semana do meu jeito.');
  assert.equal(final.semanas[5].volumeKm, p.semanas[5].volumeKm, 'a semana editada não segue o fator');
  assert.ok(final.semanas[6].volumeKm < p.semanas[6].volumeKm, 'as outras semanas seguem o reajuste');
});

test('sugestão: sem anamnese usa a ficha e avisa; com anamnese justifica cada escolha', () => {
  const vazia = sugerirPlano({ diagnostico: null, aluno: { nivel: 'intermediario' }, kmRecentes: null, hoje: HOJE });
  assert.equal(vazia.respondeu, false);
  assert.ok(vazia.avisos.length === 1);
  assert.equal(vazia.corpo.prova, '10k');
  assert.equal(vazia.corpo.origem, 'sugerido');

  const ini = sugerirPlano({ diagnostico: { respostas: { corridaTempo: 'ate6m', corridaKm: 'ate10', corridaProva: '10k', corridaDias: 3, corridaLongao: 'sabado', corridaLesao: ['joelho'] } }, aluno: { nivel: 'avancado', idade: 55 }, kmRecentes: null, hoje: HOJE });
  assert.equal(ini.corpo.nivel, 'iniciante');
  assert.equal(ini.corpo.prova, '10k');
  assert.deepEqual(ini.corpo.dias, [2, 4, 7]);
  assert.equal(ini.corpo.diaLongao, 7, 'sem sábado nos 3 dias, o longão vai para o domingo');
  assert.equal(ini.corpo.progressao, undefined, 'a progressão fica no automático: o sistema sobe o volume pelo que a prova pede');
  assert.equal(ini.corpo.aliviar, 3);
  assert.equal(ini.corpo.entrada, 'regular', 'já corre 8 km por semana: não começa do zero');
  assert.equal(ini.corpo.estimulos.tiros, false);
  assert.equal(ini.corpo.estimulos.subidas, false, 'lesão de joelho desliga o impacto alto');
  assert.ok(ini.motivos.every((m) => m.texto.length > 20));
  assert.ok(ini.motivos.some((m) => m.id === 'progressao' && /joelho/.test(m.texto)));

  const veterano = sugerirPlano({ diagnostico: { respostas: { corridaTempo: 'mais2a', corridaKm: 'mais45', corridaProva: '42k', corridaDias: 3 } }, aluno: {}, kmRecentes: 52.5, hoje: HOJE });
  assert.equal(veterano.corpo.nivel, 'avancado');
  assert.equal(veterano.corpo.dias.length, 4, 'a maratona pede ao menos 4 dias, mesmo que ele tenha dito 3');
  assert.equal(veterano.corpo.kmAtuais, 52.5, 'o que ele correu de verdade vale mais que o que ele disse');
  assert.equal(veterano.corpo.entrada, 'regular');
  // o corpo sugerido é aceito pelo motor
  for (const s of [ini, veterano, vazia]) assert.ok(!P.lerParametros(s.corpo, { hoje: HOJE }).erro, JSON.stringify(P.lerParametros(s.corpo, { hoje: HOJE })));
});

test('anamnese de corrida: o servidor aceita as respostas novas e recusa as inválidas', () => {
  const ok = D.validar({ corridaTempo: '6m_2a', corridaKm: '10a25', corridaProva: '21k', corridaDias: 4, corridaMelhor5k: '25a30', corridaLongao: 'domingo', corridaLesao: ['joelho', 'pe'] });
  assert.ok(!ok.erro, ok.erro);
  assert.equal(ok.valor.corridaDias, 4);
  assert.match(D.validar({ corridaDias: 9 }).erro, /3 a 6/);
  assert.match(D.validar({ corridaProva: '3k' }).erro, /inválido/);
  assert.match(D.validar({ corridaLesao: ['cabeca'] }).erro, /inválida/);
});

// ---------- rascunho, publicação, calendário e strikes ----------
const treinador = { role: 'treinador', treinadorId: 't1', uid: 'u-t1' };
const alunoU = { role: 'aluno', treinadorId: 't1', alunoId: 'a1' };
async function chamar(handler, metodo, query, body, usuario) {
  estado.usuario = usuario;
  const r = await chamarBase(handler, metodo, query, body);
  return { status: r.codigo, body: r.corpo };
}
function preparar(extra = {}) {
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Rafa', regras: {} }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', idade: 30, nivel: 'intermediario', regras: {} }],
    planos_corrida: [], corridas_registradas: [], revisoes_sessao: [], corrida_referencia: [{ aluno_id: 'a1', treinador_id: 't1', vam_kmh: 15, vo2_max: null, fc_repouso: null }],
    treino_sessoes: [], treino_registros: [], treino_feedbacks: [], treinos_atribuidos: [], notificacoes: [], diagnosticos_aluno: [], foco_hr_sessions: [], periodos: [], checkins_diarios: [],
    ...extra,
  });
  return estado.banco.tabelas;
}
const CORPO = { prova: '10k', nivel: 'intermediario', dias: [2, 4, 6, 7], kmAtuais: 25, semanas: 12 };

test('rascunho: o personal monta e guarda, o aluno não vê nem é avisado, o plano ativo continua valendo até publicar', async () => {
  const t = preparar();
  let r = await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO }, treinador);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const avisosAntes = t.notificacoes.length;
  r = await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO, prova: '21k', semanas: 16, rascunho: true, origem: 'manual', modelo: 'lydiard' }, treinador);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.rascunho, true);
  assert.equal(t.planos_corrida.filter((p) => p.status === 'ativo').length, 1, 'o plano ativo não é encerrado');
  assert.equal(t.planos_corrida.filter((p) => p.status === 'rascunho').length, 1);
  assert.equal(t.notificacoes.length, avisosAntes, 'rascunho não avisa o aluno');

  const doAluno = await chamar(api, 'GET', {}, undefined, alunoU);
  assert.equal(doAluno.body.prova, '10k', 'o aluno continua vendo o plano publicado');
  assert.ok(!doAluno.body.rascunho);
  const doPersonal = await chamar(api, 'GET', { alunoId: 'a1' }, undefined, treinador);
  assert.equal(doPersonal.body.rascunho.prova, '21k');
  assert.equal(doPersonal.body.rascunho.semanasTotal, 16);
  const ver = await chamar(api, 'GET', { alunoId: 'a1', rascunho: '1' }, undefined, treinador);
  assert.equal(ver.body.prova, '21k');
  assert.equal(ver.body.plano.parametros.modelo, 'lydiard');
  assert.equal(ver.body.plano.parametros.origem, 'manual');

  // editar o rascunho não mexe no plano ativo
  const semana = ver.body.plano.semanas[0];
  const ed = await chamar(api, 'POST', {}, { acao: 'editar_semana', alunoId: 'a1', semana: 1, explicacao: 'Rascunho ajustado.', rascunho: true }, treinador);
  assert.equal(ed.status, 200, JSON.stringify(ed.body));
  assert.equal(ed.body.plano.semanas[0].explicacao, 'Rascunho ajustado.');
  assert.ok(semana.explicacao !== 'Rascunho ajustado.');
  const ativo = t.planos_corrida.find((p) => p.status === 'ativo');
  assert.notEqual(ativo.plano.semanas[0].explicacao, 'Rascunho ajustado.');

  r = await chamar(api, 'POST', {}, { acao: 'publicar', alunoId: 'a1' }, treinador);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.prova, '21k');
  assert.equal(t.planos_corrida.filter((p) => p.status === 'ativo').length, 1);
  assert.equal(t.planos_corrida.filter((p) => p.status === 'rascunho').length, 0);
  assert.ok(t.notificacoes.length > avisosAntes, 'publicar avisa o aluno');
  const depois = await chamar(api, 'GET', {}, undefined, alunoU);
  assert.equal(depois.body.prova, '21k');
  assert.equal((await chamar(api, 'POST', {}, { acao: 'publicar', alunoId: 'a1' }, treinador)).status, 404);
});

test('rascunho antigo anda para a semana atual ao publicar e pode ser descartado', async () => {
  const t = preparar();
  await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO, rascunho: true }, treinador);
  const linha = t.planos_corrida[0];
  const adiante = C.deslocarPlano(linha.plano, 2);
  assert.equal(adiante.inicio, P.somar(linha.plano.inicio, 14));
  assert.equal(adiante.dataProva, P.somar(linha.plano.dataProva, 14));
  assert.equal(adiante.semanas[0].sessoes[0].data, P.somar(linha.plano.semanas[0].sessoes[0].data, 14));
  assert.equal(C.deslocarPlano(linha.plano, 0), linha.plano);
  const r = await chamar(api, 'POST', {}, { acao: 'descartar', alunoId: 'a1' }, treinador);
  assert.equal(r.status, 200);
  assert.equal(t.planos_corrida.filter((p) => p.status === 'rascunho').length, 0);
  assert.equal((await chamar(api, 'POST', {}, { acao: 'descartar', alunoId: 'a1' }, treinador)).status, 404);
});

test('aluno vê os treinos da semana liberada, com o texto do personal e os ritmos de cada bloco', async () => {
  preparar();
  await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO, modo: 'sistema' }, treinador);
  const r = await chamar(api, 'GET', {}, undefined, alunoU);
  assert.equal(r.status, 200);
  assert.ok(r.body.semanaAtual === null || r.body.semanaAtual.sessoes.length >= 3);
  const edit = await chamar(api, 'POST', {}, { acao: 'editar_semana', alunoId: 'a1', semana: 1, explicacao: 'Bem-vinda, Ana! Vamos começar leve.' }, treinador);
  assert.equal(edit.status, 200, JSON.stringify(edit.body));
  const dp = await chamar(api, 'GET', {}, undefined, alunoU);
  const s1 = dp.body.semanaAtual || null;
  if (s1) assert.equal(s1.explicacao, 'Bem-vinda, Ana! Vamos começar leve.');
  const personal = await chamar(api, 'GET', { alunoId: 'a1' }, undefined, treinador);
  assert.equal(personal.body.plano.semanas[0].explicacao, 'Bem-vinda, Ana! Vamos começar leve.');
});

test('sugestão: o personal lê a sugestão da anamnese; o aluno não', async () => {
  preparar({ diagnosticos_aluno: [{ aluno_id: 'a1', respostas: { corridaTempo: 'mais2a', corridaKm: '25a45', corridaProva: '21k', corridaDias: 4 } }] });
  let r = await chamar(api, 'GET', { alunoId: 'a1', acao: 'sugestao' }, undefined, treinador);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.respondeu, true);
  assert.equal(r.body.corpo.prova, '21k');
  assert.ok(r.body.motivos.length >= 5);
  r = await chamar(api, 'GET', { acao: 'sugestao' }, undefined, alunoU);
  assert.notEqual(r.body.corpo && r.body.corpo.origem, 'sugerido', 'o aluno recebe o plano dele (ou nada), não a sugestão do personal');
});

test('gamificação: a corrida conta como dia de treino, na sequência da semana e no XP', async () => {
  const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
  preparar({ corridas_registradas: [{ id: 'c1', aluno_id: 'a1', treinador_id: 't1', data: hoje, distancia_m: 8000, duracao_seg: 2700, esforco: 6 }] });
  const r = await chamar(resumoApi, 'GET', {}, undefined, alunoU);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.semana.diasTreinados, 1);
  assert.deepEqual(r.body.semana.datasTreinadas, [hoje]);
  assert.deepEqual(r.body.semana.corrida, { km: 8, corridas: 1 });
  assert.equal(r.body.semanasSeguidas, 1);
  assert.equal(r.body.totalSessoes, 1);
  assert.equal(r.body.corridaXp, 80);
});

test('calendário: o aluno vê as corridas feitas e o treino da semana liberada; o personal vê o plano do aluno', async () => {
  const t = preparar();
  const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
  const inicio = P.somar(hoje, -7);
  const fim = P.somar(hoje, 60);
  await chamar(api, 'POST', {}, { acao: 'atribuir', alunoId: 'a1', ...CORPO, modo: 'sistema' }, treinador);
  t.corridas_registradas.push({ id: 'c1', aluno_id: 'a1', treinador_id: 't1', data: hoje, distancia_m: 5000, duracao_seg: 1800, esforco: 5 });
  const a = await chamar(agendaApi, 'GET', { de: inicio, ate: fim }, undefined, alunoU);
  assert.equal(a.status, 200, JSON.stringify(a.body));
  const feitas = a.body.eventos.filter((e) => e.tipo === 'corrida' && e.feita);
  assert.equal(feitas.length, 1);
  assert.equal(feitas[0].destino, '/aluno/corrida');
  const planejadas = a.body.eventos.filter((e) => e.tipo === 'corrida' && e.planejada);
  const semanasVistas = new Set(planejadas.map((e) => e.detalhe.split(' · ').pop()));
  assert.ok(semanasVistas.size <= 1, 'o aluno só vê a semana liberada');
  const p = await chamar(agendaApi, 'GET', { de: inicio, ate: fim, alunoId: 'a1' }, undefined, treinador);
  const planoTodo = p.body.eventos.filter((e) => e.tipo === 'corrida' && e.planejada);
  assert.ok(planoTodo.length >= planejadas.length);
  assert.match(planoTodo[0].destino || feitas[0].destino, /aba=cardio|\/aluno\/corrida/);
});

test('catálogo do front: mesmos estímulos e modelos do servidor, todos com o "por quê" e a fonte', async () => {
  const path = require('node:path');
  const { pathToFileURL } = require('node:url');
  const F = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'lib', 'corridaCatalogo.js')).href);
  assert.deepEqual(F.ESTIMULOS.map((e) => e.id).sort(), [...E.IDS].sort());
  assert.deepEqual(F.ESTIMULOS.filter((e) => e.nucleo).map((e) => e.id).sort(), [...E.NUCLEO].sort());
  assert.deepEqual(F.MODELOS.map((m) => m.id).sort(), [...E.MODELOS_IDS].sort());
  const familias = new Set(F.FAMILIAS.map((f) => f.id));
  for (const x of [...F.ESTIMULOS, ...F.MODELOS, ...Object.values(F.FILTROS)]) {
    assert.ok(x.porque && x.porque.length > 80 && x.fonte, `${x.id || x.titulo} precisa de explicação e fonte`);
  }
  for (const e of F.ESTIMULOS) assert.ok(familias.has(e.familia) && e.resumo, e.id);
  assert.deepEqual(F.ORIGENS.map((o) => o.id), P.ORIGENS);
});

test('catálogo do front: os treinos trocáveis são os mesmos da edição do servidor', async () => {
  const path = require('node:path');
  const { pathToFileURL } = require('node:url');
  const F = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'lib', 'corridaCatalogo.js')).href);
  const { TROCAVEIS } = require('../lib/corrida-edicao');
  assert.deepEqual([...F.TROCAVEIS].sort(), [...TROCAVEIS].sort());
  assert.ok(TROCAVEIS.every((id) => E.IDS.includes(id)), 'todo treino trocável é um estímulo do catálogo');
});
