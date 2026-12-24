// Destino de cada aviso (sino e push abrem a mesma tela) e vitrine do personal.
// Rodar: cd functions && node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, estado, chamar } = require('./_ambiente');
const { destinoPadrao, destinoSeguro, resolverDestino } = require('../lib/destinos');
const { limparVitrine, vitrineDoAluno } = require('../lib/vitrine');
const notificacoes = require('../api/notificacoes');
const caixa = require('../api/caixa');
const config = require('../api/config-treinador');
const me = require('../api/me');

const aluno = { role: 'aluno', alunoId: 'a1', treinadorId: 't1', uid: 'uid-a1' };
const treinador = { role: 'treinador', treinadorId: 't1', uid: 'uid-t1' };
const agora = new Date().toISOString();

function preparar(extra = {}) {
  estado.falharConta = false;
  estado.contas = { 'uid-a1': { uid: 'uid-a1', customClaims: { senhaDefinida: true }, photoURL: null }, 'uid-t1': { uid: 'uid-t1', customClaims: { senhaDefinida: true }, photoURL: null } };
  estado.banco = criarBanco({
    treinadores: [{ id: 't1', nome: 'Luís', marca: 'Foco', plano: 'ativo', foto_url: null, marca_cor: null, vitrine: null }],
    alunos: [{ id: 'a1', treinador_id: 't1', nome: 'Ana', tipo: 'consultoria', status: 'ativo', push_token: null }],
    anamneses: [],
    notificacoes: [],
    notificacao_curtidas: [],
    ...extra,
  });
  return estado.banco.tabelas;
}

test('destino padrão por tipo e papel', () => {
  assert.equal(destinoPadrao('aluno', 'cobranca'), '/aluno/pagamentos');
  assert.equal(destinoPadrao('aluno', 'avaliacao_pedida'), '/aluno/avaliacao?aba=avaliacoes');
  assert.equal(destinoPadrao('aluno', 'aviso'), '/aluno');
  assert.equal(destinoPadrao('treinador', 'dor_relatada', 'a9'), '/treinador/alunos/a9');
  assert.equal(destinoPadrao('treinador', 'video_correcao'), '/treinador/videos');
  assert.equal(destinoPadrao('treinador', 'pagamento_recebido'), '/treinador/financeiro');
});

test('destino só aceita caminho interno do papel certo', () => {
  assert.equal(destinoSeguro('aluno', '/aluno/checkin'), '/aluno/checkin');
  assert.equal(destinoSeguro('aluno', '/aluno?x=1'), '/aluno?x=1');
  assert.equal(destinoSeguro('aluno', '/treinador/caixa'), null);
  assert.equal(destinoSeguro('aluno', 'https://golpe.com'), null);
  assert.equal(destinoSeguro('aluno', '//golpe.com'), null);
  assert.equal(destinoSeguro('aluno', '/aluno/../treinador'), null);
  assert.equal(destinoSeguro('aluno', '/aluno/<x>'), null);
  assert.equal(resolverDestino('aluno', { destino: 'https://golpe.com', tipo: 'cobranca' }), '/aluno/pagamentos', 'destino inválido cai no padrão do tipo');
});

test('o feed do aluno traz o destino, esconde avisos do treinador e permite marcar como lido', async () => {
  const t = preparar();
  t.notificacoes.push(
    { id: 'n1', treinador_id: 't1', aluno_id: 'a1', titulo: 'Pague', corpo: 'x', tipo: 'cobranca', enviado_em: agora, lido: false, destino: '/aluno/pagamentos' },
    { id: 'n2', treinador_id: 't1', aluno_id: 'a1', titulo: 'Antigo', corpo: 'x', tipo: 'checkin', enviado_em: agora, lido: false, destino: null },
    { id: 'n3', treinador_id: 't1', aluno_id: 'a1', titulo: 'Dor', corpo: 'x', tipo: 'dor_relatada', enviado_em: agora, lido: false },
    { id: 'n4', treinador_id: 't1', aluno_id: 'a1', titulo: 'Vídeo', corpo: 'x', tipo: 'video_correcao', enviado_em: agora, lido: false },
  );
  estado.usuario = aluno;
  const r = await chamar(notificacoes, 'GET');
  const ids = r.corpo.notificacoes.map((n) => n.id).sort();
  assert.deepEqual(ids, ['n1', 'n2'], 'avisos do treinador não aparecem para o aluno');
  assert.equal(r.corpo.notificacoes.find((n) => n.id === 'n1').destino, '/aluno/pagamentos');
  assert.equal(r.corpo.notificacoes.find((n) => n.id === 'n2').destino, '/aluno/checkin', 'aviso antigo ganha o destino do tipo');

  const lida = await chamar(notificacoes, 'POST', { acao: 'lidas' }, { ids: ['n1'] });
  assert.equal(lida.codigo, 200);
  assert.equal(t.notificacoes.find((n) => n.id === 'n1').lido, true);
  assert.equal(t.notificacoes.find((n) => n.id === 'n2').lido, false);
  estado.usuario = treinador;
  assert.equal((await chamar(notificacoes, 'POST', { acao: 'lidas' }, {})).codigo, 400, 'treinador usa a caixa');
});

test('a caixa do treinador traz o destino e inclui vídeos para corrigir', async () => {
  const t = preparar();
  t.notificacoes.push(
    { id: 'c1', treinador_id: 't1', aluno_id: 'a1', titulo: 'Vídeo', corpo: 'x', tipo: 'video_correcao', enviado_em: agora, lido: false },
    { id: 'c2', treinador_id: 't1', aluno_id: 'a1', titulo: 'Pagou', corpo: 'x', tipo: 'pagamento_recebido', enviado_em: agora, lido: false },
    { id: 'c3', treinador_id: 't1', aluno_id: 'a1', titulo: 'Dor', corpo: 'x', tipo: 'dor_relatada', enviado_em: agora, lido: false },
  );
  estado.usuario = treinador;
  const r = await chamar(caixa, 'GET');
  const por = Object.fromEntries(r.corpo.itens.map((i) => [i.id, i.destino]));
  assert.equal(por.c1, '/treinador/videos');
  assert.equal(por.c2, '/treinador/financeiro');
  assert.equal(por.c3, '/treinador/alunos/a1');
});

test('vitrine: valida, limpa e só mostra ao aluno o que está ativo', () => {
  const ok = limparVitrine({
    frase: '  Treino   com método  ',
    cref: 'CREF 1',
    whatsapp: '(11) 91234-5678',
    destaques: [
      { tipo: 'recado' },
      { tipo: 'aviso', titulo: 'Semana de teste', texto: 'Traga a garrafa', ativo: false },
      { tipo: 'link', titulo: 'Agenda', url: 'agenda.exemplo.com/luis', rotulo: 'Marcar' },
    ],
    painel: { ocultos: ['fila'] },
  });
  assert.equal(ok.vitrine.frase, 'Treino com método');
  assert.equal(ok.vitrine.whatsapp, '11912345678');
  assert.equal(ok.vitrine.destaques[2].url, 'https://agenda.exemplo.com/luis');
  assert.equal(ok.vitrine.painel, undefined, 'não existe mais escolha de blocos do painel');
  assert.equal(vitrineDoAluno(ok.vitrine).destaques.length, 2, 'destaque desligado não vai para o aluno');
  assert.equal(vitrineDoAluno(ok.vitrine).painel, undefined, 'o painel é só do personal');

  assert.ok(limparVitrine({ destaques: [{ tipo: 'link', titulo: 'x', url: 'http://inseguro.com' }] }).erro, 'só https');
  assert.ok(limparVitrine({ destaques: [{ tipo: 'link', titulo: 'x', url: 'javascript:alert(1)' }] }).erro);
  assert.ok(limparVitrine({ destaques: [{ tipo: 'aviso' }] }).erro, 'aviso sem título');
  assert.ok(limparVitrine({ destaques: [{ tipo: 'x' }] }).erro);
  assert.ok(limparVitrine({ whatsapp: '123' }).erro);
  assert.ok(limparVitrine({ destaques: Array.from({ length: 6 }, () => ({ tipo: 'recado' })) }).erro, 'no máximo 5');
});

test('o personal salva a vitrine e o aluno a recebe em /api/me', async () => {
  const t = preparar();
  estado.usuario = treinador;
  const r = await chamar(config, 'POST', {}, { vitrine: { frase: 'Constância vence intensidade', destaques: [{ tipo: 'aviso', titulo: 'Feriado', texto: 'Sem aula na segunda' }, { tipo: 'recado', ativo: false }] } });
  assert.equal(r.codigo, 200);
  assert.equal(t.treinadores[0].vitrine.frase, 'Constância vence intensidade');
  assert.equal((await chamar(config, 'POST', {}, { vitrine: { destaques: [{ tipo: 'link', titulo: 'x', url: 'http://x.com' }] } })).codigo, 400);

  estado.usuario = aluno;
  const m = await chamar(me, 'GET');
  assert.equal(m.corpo.aluno.vitrine.frase, 'Constância vence intensidade');
  assert.equal(m.corpo.aluno.vitrine.destaques.length, 1, 'recado desligado não chega ao aluno');

  estado.usuario = treinador;
  const mt = await chamar(me, 'GET');
  assert.equal(mt.corpo.treinador.vitrine.destaques.length, 2, 'o personal vê todos para editar');
});

test('o push e o feed levam ao mesmo destino', async () => {
  const t = preparar();
  t.alunos[0].push_token = 'tok-aluno';
  t.treinadores[0].push_token = 'tok-trein';
  const { arquivos } = require('./_ambiente');
  arquivos.pushes.length = 0;
  const { notificarAluno, notificarVarios, pushTreinador } = require('../lib/notificar');
  const db = estado.banco;

  await notificarAluno(db, { treinadorId: 't1', alunoId: 'a1', titulo: 'Pague', corpo: 'x', tipo: 'cobranca' });
  await notificarAluno(db, { treinadorId: 't1', alunoId: 'a1', titulo: 'Fotos', corpo: 'x', tipo: 'avaliacao_pedida', caminho: 'https://golpe.com' });
  assert.equal(t.notificacoes[0].destino, '/aluno/pagamentos', 'sem caminho vale o padrão do tipo');
  assert.equal(t.notificacoes[1].destino, '/aluno/avaliacao?aba=avaliacoes', 'caminho externo é ignorado');
  assert.equal(arquivos.pushes[0].data.destino, '/aluno/pagamentos');
  assert.match(arquivos.pushes[0].webpush.fcmOptions.link, /\/aluno\/pagamentos\?para=aluno$/);

  await notificarVarios(db, { treinadorId: 't1', alunos: [{ id: 'a1', nome: 'Ana', push_token: 'tok-aluno' }], titulo: 'Recado', corpo: 'x', caminho: '/aluno/checkin' });
  const ultimo = arquivos.pushes[arquivos.pushes.length - 1];
  assert.equal(ultimo.data.destino, '/aluno/checkin');
  assert.equal(t.notificacoes[t.notificacoes.length - 1].destino, '/aluno/checkin');

  await pushTreinador(db, 't1', { titulo: 'Vídeo', corpo: 'x', caminho: '/treinador/videos' });
  const doTreinador = arquivos.pushes[arquivos.pushes.length - 1];
  assert.equal(doTreinador.data.destino, '/treinador/videos');
  await pushTreinador(db, 't1', { titulo: 'Vídeo', corpo: 'x', caminho: '/aluno/pagamentos' });
  assert.equal(arquivos.pushes[arquivos.pushes.length - 1].data.destino, '/treinador', 'destino de outra área cai no início do personal');
});

test('vitrine: o personal desliga o que ainda é opcional para o aluno e só valem os conhecidos', () => {
  const ok = limparVitrine({ frase: 'x', aluno: { ocultos: ['aneis', 'respostas', 'respostas', 'inventado'] } });
  assert.deepEqual(ok.vitrine.aluno.ocultos, ['respostas'], 'os anéis deixaram de ser opcionais');
  assert.deepEqual(vitrineDoAluno(ok.vitrine).ocultos, ['respostas']);
  assert.deepEqual(limparVitrine({ frase: 'x' }).vitrine.aluno.ocultos, [], 'sem escolha, tudo aparece');
  assert.deepEqual(vitrineDoAluno(null).ocultos, []);
  assert.deepEqual(vitrineDoAluno({ frase: 'x' }).ocultos, [], 'vitrine antiga, sem o campo, mostra tudo');
});
