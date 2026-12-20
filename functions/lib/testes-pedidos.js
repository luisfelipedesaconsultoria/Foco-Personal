// Pedidos de teste: o que o app (pela anamnese) ou o personal pedem ao aluno de consultoria online fazer sozinho, e a sugestão de testes
// que o personal vê para qualquer aluno. A regra de QUAIS testes está em testes-sugeridos.js; aqui ficam a leitura do aluno, o pedido
// (tabela testes_pedidos, migração 0055), o aviso e o registro do resultado no mesmo lugar dos testes do atendimento.

const { efetivas } = require('./regras');
const { idadeAtual } = require('./idade');
const { lerGuardada } = require('./saude');
const { perfilDePrescricao, lerGuardado } = require('./diagnostico');
const { sugerirTestes, decidirPedido, INFO } = require('./testes-sugeridos');
const { historicoTestes, registrarTestes } = require('./sessoes');
const { notificarAluno, avisarTreinador } = require('./notificar');
const { hojeBR } = require('./agenda');

const CAMPOS_ALUNO = 'id, treinador_id, nome, nivel, objetivo, modalidade, tipo, idade, data_nascimento, genero, rotina, meta_semanal, saude, regras, status';
const erro = (status, msg) => Object.assign(new Error(msg), { status });
const ABERTOS = ['aguardando_aprovacao', 'pendente'];

// Só testes que o aluno pode fazer sozinho em segurança podem ser pedidos a ele.
const feitoSozinho = (nome) => !!(INFO[nome] && INFO[nome].auto && INFO[nome].medida);
const medidaDe = (nome) => (INFO[nome] ? { medida: INFO[nome].medida, unidade: INFO[nome].unidade } : { medida: null, unidade: null });

async function lerAluno(supabase, alunoId, treinadorId = null) {
  let q = supabase.from('alunos').select(CAMPOS_ALUNO).eq('id', alunoId);
  if (treinadorId) q = q.eq('treinador_id', treinadorId);
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  return data;
}

async function lerTreinador(supabase, treinadorId) {
  const { data } = await supabase.from('treinadores').select('id, regras').eq('id', treinadorId).maybeSingle();
  return data || { id: treinadorId, regras: {} };
}

// Os testes mais recentes de cada tipo, para não sugerir de novo o que acabou de ser feito.
async function ultimosTestes(supabase, alunoId) {
  const { testes } = await historicoTestes(supabase, alunoId);
  return testes.map((t) => ({ nome: t.nome, data: t.pontos[t.pontos.length - 1].data })).filter((t) => t.data);
}

// A sugestão para um aluno: diagnóstico lido + ficha + o que ele já testou.
async function sugestaoDoAluno(supabase, aluno, { hoje = hojeBR() } = {}) {
  const [{ data: d }, { data: anamnese }, feitos] = await Promise.all([
    supabase.from('diagnosticos_aluno').select('respostas, respondido_em').eq('aluno_id', aluno.id).maybeSingle(),
    supabase.from('anamneses').select('termo_aceito, alerta').eq('aluno_id', aluno.id).maybeSingle(),
    ultimosTestes(supabase, aluno.id),
  ]);
  const idade = idadeAtual(aluno) || aluno.idade;
  const leitura = perfilDePrescricao({
    diagnostico: d ? { respostas: d.respostas, respondidoEm: d.respondido_em } : null,
    aluno: { ...aluno, idade, metaSemanal: aluno.meta_semanal },
    ficha: lerGuardada(aluno.saude),
    anamnese,
    hoje,
  });
  const respostas = d ? lerGuardado(d.respostas) : {};
  const sugestao = sugerirTestes({ perfil: leitura.perfil, respostas, aluno, triagem: leitura.triagem }, { hoje, feitos });
  return { ...sugestao, respondido: !!d, menor: idade !== null && idade !== undefined && idade < 18 };
}

async function pedidoAberto(supabase, alunoId) {
  const { data, error } = await supabase.from('testes_pedidos').select('*').eq('aluno_id', alunoId).in('status', ABERTOS).maybeSingle();
  if (error) throw error;
  return data || null;
}

// O que o aluno e o personal veem de um pedido: cada teste com o jeito de lançar o resultado.
const formatar = (p) => (p ? {
  id: p.id, status: p.status, origem: p.origem, criadoEm: p.criado_em, enviadoEm: p.enviado_em,
  testes: (p.testes || []).map((t) => ({ ...t, ...medidaDe(t.nome) })),
} : null);

async function avisarPedido(supabase, aluno, pedido) {
  const n = pedido.testes.length;
  await notificarAluno(supabase, {
    treinadorId: aluno.treinador_id,
    alunoId: aluno.id,
    titulo: 'Seus testes de entrada',
    corpo: `${n === 1 ? 'Um teste rápido' : `${n} testes rápidos`} para o seu personal ajustar o treino. Dá para fazer em casa, em cerca de ${Math.max(5, pedido.testes.reduce((m, t) => m + (INFO[t.nome] ? INFO[t.nome].min : 5), 0))} minutos.`,
    tipo: 'testes_pedido',
    caminho: '/aluno/testes',
    regra: 'testes_pedido',
  });
  await supabase.from('testes_pedidos').update({ status: 'pendente', enviado_em: new Date().toISOString() }).eq('id', pedido.id);
}

// Cria o pedido (e avisa o aluno, se for para enviar). Um pedido aberto por aluno.
async function criarPedido(supabase, aluno, { nomes, motivos = {}, prioridades = {}, origem, enviar }) {
  const testes = nomes.map((nome) => ({ nome, motivo: motivos[nome] || 'Pedido pelo seu personal.', prioridade: prioridades[nome] || 'recomendado', estado: 'pendente' }));
  const { data, error } = await supabase.from('testes_pedidos').insert({ aluno_id: aluno.id, treinador_id: aluno.treinador_id, origem, status: 'aguardando_aprovacao', testes, lembretes: 0 }).select('*').single();
  if (error) throw error;
  if (enviar) await avisarPedido(supabase, aluno, data);
  return data;
}

// Chamado quando o aluno responde a anamnese pela primeira vez: se ele é de consultoria online e há testes que faz sozinho em segurança,
// o pedido já nasce (e sai para o aluno, se o personal deixou o envio automático ligado). Nunca derruba a gravação da anamnese.
async function aposAnamnese(supabase, alunoId) {
  const aluno = await lerAluno(supabase, alunoId);
  if (!aluno || aluno.status !== 'ativo') return { criado: false, motivo: 'aluno' };
  const trein = await lerTreinador(supabase, aluno.treinador_id);
  const { testes: regra } = efetivas(trein, aluno);
  if (!regra.sugerir) return { criado: false, motivo: 'desligado' };
  if (await pedidoAberto(supabase, alunoId)) return { criado: false, motivo: 'ja-existe' };
  const sug = await sugestaoDoAluno(supabase, aluno);
  const d = decidirPedido(sug, { tipo: aluno.tipo, automatico: regra.pedirAuto, menor: sug.menor });
  if (!d.criar) return { criado: false, motivo: d.motivo };
  const motivos = Object.fromEntries(sug.sugestoes.map((s) => [s.nome, s.motivo]));
  const prioridades = Object.fromEntries(sug.sugestoes.map((s) => [s.nome, s.prioridade]));
  await criarPedido(supabase, aluno, { nomes: d.testes, motivos, prioridades, origem: 'automatico', enviar: d.enviar });
  if (!d.enviar) {
    await avisarTreinador(supabase, aluno.treinador_id, {
      regra: 't_diagnostico',
      alunoId,
      titulo: 'Testes de entrada esperam o seu OK',
      corpo: `${aluno.nome} respondeu a anamnese. Escolhi ${d.testes.length} ${d.testes.length === 1 ? 'teste' : 'testes'} para ele fazer em casa: confira e envie.`,
      tipo: 'testes_feitos',
      caminho: `/treinador/alunos/${alunoId}?aba=evolucao`,
    });
  }
  return { criado: true, enviado: !!d.enviar, testes: d.testes };
}

// O aluno manda os resultados (e/ou pula testes). Tudo vira uma sessão de testes no mesmo histórico do atendimento.
async function registrarDoAluno(supabase, aluno, pedidoId, { resultados = [], pulados = [] }) {
  const pedido = await pedidoAberto(supabase, aluno.id);
  if (!pedido || pedido.id !== pedidoId || pedido.status !== 'pendente') throw erro(404, 'Não há testes pedidos para fazer agora.');
  const pendentes = new Set(pedido.testes.filter((t) => t.estado === 'pendente').map((t) => t.nome));
  const exercicios = [];
  for (const r of Array.isArray(resultados) ? resultados.slice(0, 12) : []) {
    if (!r || !pendentes.has(r.nome)) throw erro(400, 'Esse teste não está no seu pedido.');
    const valor = Number(String(r.valor).replace(',', '.'));
    if (!Number.isFinite(valor) || valor <= 0 || valor > 100000) throw erro(400, `Resultado inválido em "${r.nome}".`);
    const m = medidaDe(r.nome);
    const serie = m.medida === 'valor' ? { carga: 0, reps: Math.max(1, Math.round(valor)), valor } : { carga: 0, reps: Math.round(valor) };
    if (serie.reps < 1) throw erro(400, `Resultado inválido em "${r.nome}".`);
    exercicios.push({ nome: r.nome, ...(m.medida === 'valor' ? { unidade: m.unidade } : {}), series: [serie] });
  }
  const pular = (Array.isArray(pulados) ? pulados : []).filter((n) => pendentes.has(n) && !exercicios.some((e) => e.nome === n));
  if (!exercicios.length && !pular.length) throw erro(400, 'Preencha pelo menos um resultado ou pule um teste.');
  if (exercicios.length) await registrarTestes(supabase, aluno.id, { exercicios, observacao: 'Feito pelo aluno em casa, a pedido dos testes de entrada.', registradaPor: 'aluno' });
  const feitos = new Set(exercicios.map((e) => e.nome));
  const testes = pedido.testes.map((t) => (feitos.has(t.nome) ? { ...t, estado: 'feito' } : pular.includes(t.nome) ? { ...t, estado: 'pulado' } : t));
  const fim = testes.every((t) => t.estado !== 'pendente');
  const { error } = await supabase.from('testes_pedidos').update({ testes, ...(fim ? { status: 'concluido', concluido_em: new Date().toISOString() } : {}) }).eq('id', pedido.id);
  if (error) throw error;
  if (feitos.size) {
    await avisarTreinador(supabase, aluno.treinador_id, {
      regra: 't_testes_feitos',
      alunoId: aluno.id,
      titulo: 'Testes de entrada feitos',
      corpo: `${aluno.nome} registrou ${feitos.size} ${feitos.size === 1 ? 'teste' : 'testes'}${fim ? '' : ' (ainda faltam alguns)'}. Veja a evolução dele.`,
      tipo: 'testes_feitos',
      caminho: `/treinador/alunos/${aluno.id}?aba=evolucao`,
    }).catch(() => {});
  }
  return { concluido: fim, feitos: feitos.size, pulados: pular.length };
}

module.exports = { sugestaoDoAluno, pedidoAberto, formatar, criarPedido, avisarPedido, aposAnamnese, registrarDoAluno, lerAluno, lerTreinador, feitoSozinho, medidaDe, ABERTOS, CAMPOS_ALUNO, erro };
