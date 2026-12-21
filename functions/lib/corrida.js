// Plano de corrida de um aluno: guardar, montar a visão de cada papel, registrar corridas e reajustar o plano (plano vivo).
// O cálculo do plano está em lib/corrida-plano.js, a carga em lib/corrida-carga.js, a liberação das semanas em lib/liberacao.js,
// os arquivos de relógio em lib/corrida-arquivos.js e as zonas em lib/zonas-do-aluno.js. Aqui fica só a cola e o banco.
//
// Tabelas: planos_corrida (o plano inteiro em `plano`, jsonb) e corridas_registradas (o que o aluno correu).
// Status: ativo (o aluno vê), rascunho (o personal monta e só publica quando quiser; o aluno não vê nem é avisado) e encerrado.
// Dentro de `plano` (além do que o gerador devolve) moram: liberadas (semanas que o personal abriu), proposta (reajuste esperando o OK),
// dispensadas (reajustes que o personal recusou) e avisoSemana (a semana que já gerou aviso de "aguardando liberação").

const { lerParametros, gerarPlano, somar, segundaDe, NOME_COOPER } = require('./corrida-plano');
const { preservarEditadas } = require('./corrida-edicao');
const { sugerirPlano, completarComSugestao } = require('./corrida-sugestao');
const { indiceDaData, reavaliar, sinalParaSegurar, resumoDaSemana } = require('./corrida-carga');
const { aplicarLiberacao, ROTULO_MOTIVO } = require('./liberacao');
const { montarZonasDoAluno } = require('./zonas-do-aluno');
const { registrarTestes } = require('./sessoes');
const { efetivas } = require('./regras');
const { avisarTreinador, notificarAluno } = require('./notificar');
const { revisoesDe } = require('./revisoes');
const { hojeBR } = require('./tempo');
const { idadeAtual } = require('./idade');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;

// ---------- leitura ----------
async function lerAluno(supabase, alunoId) {
  const { data, error } = await supabase.from('alunos').select('id, nome, treinador_id, tipo, nivel, fc_max, idade, data_nascimento, regras').eq('id', alunoId).maybeSingle();
  if (error) throw error;
  if (!data) throw erro(404, 'Aluno não encontrado');
  const { data: trein } = await supabase.from('treinadores').select('id, regras').eq('id', data.treinador_id).maybeSingle();
  return { aluno: data, regras: efetivas(trein || {}, data) };
}

async function planoAtivo(supabase, alunoId) {
  const { data, error } = await supabase.from('planos_corrida').select('*').eq('aluno_id', alunoId).eq('status', 'ativo').order('criado_em', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

async function planoRascunho(supabase, alunoId) {
  const { data, error } = await supabase.from('planos_corrida').select('*').eq('aluno_id', alunoId).eq('status', 'rascunho').order('criado_em', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

async function diagnosticoDe(supabase, alunoId) {
  const { data, error } = await supabase.from('diagnosticos_aluno').select('respostas').eq('aluno_id', alunoId).maybeSingle();
  if (error) throw error;
  return data;
}

async function corridasDoAluno(supabase, alunoId, desde) {
  let q = supabase.from('corridas_registradas').select('*').eq('aluno_id', alunoId);
  if (desde) q = q.gte('data', desde);
  const { data, error } = await q.order('data', { ascending: false }).limit(400);
  if (error) throw error;
  return data || [];
}

// Média de km por semana nas últimas 4 semanas (null se não correu): o ponto de partida sugerido ao montar o plano.
function kmRecentes(registros, hoje) {
  const desde = somar(hoje, -27);
  const total = registros.filter((r) => r.data >= desde && r.data <= hoje).reduce((t, r) => t + Number(r.distancia_m) / 1000, 0);
  return total > 0 ? arred(total / 4) : null;
}

// ---------- montar o plano ----------
// `corpo`: o que o personal escolheu (prova, semanas, dias...). Tudo que faltar vem preenchido: regras do personal, zonas e km atuais do aluno.
async function montarPlano(supabase, { aluno, regras }, corpo, { hoje = hojeBR() } = {}) {
  const [zonas, registros, diagnostico] = await Promise.all([montarZonasDoAluno(supabase, aluno), corridasDoAluno(supabase, aluno.id, somar(hoje, -27)), diagnosticoDe(supabase, aluno.id)]);
  const vamKmh = zonas.vam ? zonas.vam.kmh : null;
  // O sistema lê o perfil do aluno (anamnese de corrida, corridas e nível): completa o que o personal não escolheu e define como ele entra no plano.
  const km = kmRecentes(registros, hoje);
  const sugestao = sugerirPlano({ diagnostico, aluno: { nivel: aluno.nivel, idade: idadeAtual(aluno) }, kmRecentes: km, hoje });
  const lido = lerParametros(completarComSugestao(corpo, sugestao), { hoje, padroes: regras.corrida, vamKmh, idade: idadeAtual(aluno), kmAtuaisSugerido: km !== null ? km : sugestao.respondeu && sugestao.corpo.kmAtuais !== undefined ? sugestao.corpo.kmAtuais : null, perfil: sugestao.respondeu ? sugestao.perfil : {} });
  if (lido.erro) throw erro(400, lido.erro);
  return { plano: gerarPlano(lido.valor), zonas };
}

// `corpo.rascunho`: grava como rascunho (o aluno não vê e nada é encerrado); o personal publica depois. Um rascunho por aluno: o novo substitui o anterior.
async function atribuirPlano(supabase, { aluno, regras }, corpo, { treinadorId, hoje = hojeBR() }) {
  const { plano } = await montarPlano(supabase, { aluno, regras }, corpo, { hoje });
  const modo = ['sistema', 'personal', 'travas'].includes(corpo.modo) ? corpo.modo : regras.liberacao.corrida;
  const ajuste = ['automatico', 'aprovar'].includes(corpo.ajuste) ? corpo.ajuste : regras.corrida.ajuste;
  const rascunho = corpo.rascunho === true;
  const agora = new Date().toISOString();
  const { error: e1 } = await supabase.from('planos_corrida').update({ status: 'encerrado', atualizado_em: agora }).eq('aluno_id', aluno.id).eq('status', rascunho ? 'rascunho' : 'ativo');
  if (e1) throw e1;
  const { data, error } = await supabase
    .from('planos_corrida')
    .insert({ aluno_id: aluno.id, treinador_id: treinadorId, prova: plano.prova, data_prova: plano.dataProva, inicio: plano.inicio, status: rascunho ? 'rascunho' : 'ativo', modo_liberacao: modo, ajuste, plano: { ...plano, liberadas: [], proposta: null, dispensadas: [], avisoSemana: null } })
    .select()
    .single();
  if (error) throw error;
  if (!rascunho) await avisarPlanoNovo(supabase, treinadorId, aluno.id, plano);
  return data;
}

const avisarPlanoNovo = (supabase, treinadorId, alunoId, plano) => notificarAluno(supabase, { treinadorId, alunoId, titulo: 'Plano de corrida novo', corpo: `${plano.provaNome}: ${plano.semanasTotal} semanas montadas pelo seu personal. Abra para ver a semana.`, tipo: 'treino', caminho: '/aluno/corrida', regra: 'treino_novo' }).catch(() => {});

// Move o plano inteiro algumas semanas para a frente (datas das semanas, dos treinos e da prova), sem mexer em mais nada.
function deslocarPlano(plano, semanas) {
  if (!semanas) return plano;
  const d = semanas * 7;
  return {
    ...plano,
    inicio: somar(plano.inicio, d),
    dataProva: somar(plano.dataProva, d),
    deslocadoSemanas: (plano.deslocadoSemanas || 0) + semanas,
    parametros: { ...plano.parametros, dataProva: plano.parametros.dataProva ? somar(plano.parametros.dataProva, d) : plano.parametros.dataProva },
    semanas: plano.semanas.map((s) => ({ ...s, inicio: somar(s.inicio, d), sessoes: s.sessoes.map((x) => ({ ...x, data: somar(x.data, d) })) })),
  };
}

// Publica o rascunho: o plano ativo anterior é encerrado e o aluno é avisado. Se o rascunho já começaria no passado, as datas andam para a semana atual.
async function publicarRascunho(supabase, linha, { aluno }, { treinadorId, hoje = hojeBR() }) {
  const semanasAtras = Math.max(0, Math.round((Date.parse(`${segundaDe(hoje)}T00:00:00Z`) - Date.parse(`${linha.plano.inicio}T00:00:00Z`)) / (7 * 86400000)));
  const plano = deslocarPlano(linha.plano, semanasAtras);
  const agora = new Date().toISOString();
  const { error: e1 } = await supabase.from('planos_corrida').update({ status: 'encerrado', atualizado_em: agora }).eq('aluno_id', aluno.id).eq('status', 'ativo');
  if (e1) throw e1;
  const { data, error } = await supabase.from('planos_corrida').update({ status: 'ativo', inicio: plano.inicio, data_prova: plano.dataProva, plano, atualizado_em: agora }).eq('id', linha.id).select().single();
  if (error) throw error;
  await avisarPlanoNovo(supabase, treinadorId, aluno.id, plano);
  return data;
}

async function gravarPlano(supabase, linha, plano, extra = {}) {
  const { data, error } = await supabase.from('planos_corrida').update({ ...extra, plano, atualizado_em: new Date().toISOString() }).eq('id', linha.id).select().single();
  if (error) throw error;
  return data;
}

// ---------- visão ----------
// Cada bloco do treino ganha o ritmo e a FC da zona dele (as zonas do aluno, calculadas por lib/zonas-corrida.js).
function comAlvos(sessao, zonas) {
  if (!sessao) return sessao;
  const porZona = Object.fromEntries((zonas || []).map((z) => [z.zona, z]));
  const alvo = (n) => {
    const z = porZona[n];
    if (!z) return null;
    return { ritmoRapido: z.ritmo ? z.ritmo.maisRapido : null, ritmoLento: z.ritmo ? z.ritmo.maisLento : null, fcMin: z.fc ? z.fc.min : null, fcMax: z.fc ? z.fc.max : null };
  };
  return { ...sessao, blocos: (sessao.blocos || []).map((b) => ({ ...b, alvo: alvo(b.zona), pausa: b.pausa ? { ...b.pausa, alvo: alvo(b.pausa.zona) } : b.pausa })) };
}

const resumoCorrida = (r, vistas) => ({
  id: r.id,
  data: r.data,
  distanciaKm: arred(Number(r.distancia_m) / 1000, 2),
  duracaoSeg: r.duracao_seg,
  esforco: r.esforco,
  fcMedia: r.fc_media,
  desnivelM: r.desnivel_m,
  origem: r.origem,
  dor: !!r.dor,
  comentario: r.comentario,
  semana: r.semana,
  ...(vistas && vistas[r.id] ? { revisadaEm: vistas[r.id] } : {}),
});

// `papel`: 'aluno' (só a semana liberada) ou 'treinador' (o plano inteiro, a carga e as propostas).
async function visaoDoPlano(supabase, linha, { aluno, regras }, { papel, hoje = hojeBR(), mostrarVisto = true }) {
  const p = linha.plano;
  const total = p.semanas.length;
  const registros = await corridasDoAluno(supabase, aluno.id, p.inicio);
  const zonasAluno = papel === 'treinador' || regras.cardio.zonasAluno ? await montarZonasDoAluno(supabase, aluno) : null;
  const zonas = zonasAluno ? zonasAluno.zonas : null;

  const bruto = indiceDaData(p, hoje);
  const natural = Math.min(Math.max(bruto, 0), total - 1);
  const segurar = linha.modo_liberacao === 'travas' ? sinalParaSegurar(p, registros) : null;
  const trava = aplicarLiberacao({ modo: linha.modo_liberacao, natural, tipos: p.semanas.map((s) => s.tipo), liberadas: p.liberadas || [], segurar });
  const atual = trava.indice;

  const feitaNoDia = new Set(registros.map((r) => r.data));
  const detalhar = (s, i) => ({
    ...s,
    sessoes: s.sessoes.map((x) => comAlvos({ ...x, feita: feitaNoDia.has(x.data) }, zonas)),
    ...(i <= atual ? { feitoKm: resumoDaSemana(p, i, registros).feitoKm } : {}),
  });
  const estadoDa = (i) => (i < atual ? 'feita' : i === atual ? 'atual' : trava.aguardando && i === atual + 1 ? 'aguardando' : 'bloqueada');
  const lista = p.semanas.map((s, i) => ({ n: s.n, inicio: s.inicio, fase: s.fase, faseNome: s.faseNome, tipo: s.tipo, nome: s.nome, volumeKm: s.volumeKm, longaoKm: s.longaoKm, estado: bruto < 0 ? 'bloqueada' : estadoDa(i) }));

  const semanaAtual = bruto < 0 ? null : detalhar(p.semanas[atual], atual);
  const sessaoHoje = semanaAtual ? semanaAtual.sessoes.find((s) => s.data === hoje) || null : null;
  let proxima = semanaAtual ? semanaAtual.sessoes.find((s) => s.data >= hoje && !s.feita) || null : p.semanas[0].sessoes[0] || null;
  // Semana nova esperando liberação e nada mais a correr na atual: o aluno repete um treino dela (o que ainda não fez; senão o último) em vez de ficar sem nada.
  if (semanaAtual && !proxima && !sessaoHoje && trava.aguardando) {
    const repete = semanaAtual.sessoes.find((s) => !s.feita) || semanaAtual.sessoes[semanaAtual.sessoes.length - 1] || null;
    proxima = repete ? { ...repete, repetida: true } : null;
  }
  const vistas = mostrarVisto && registros.length ? await revisoesDe(supabase, 'corrida', registros.slice(0, 20).map((r) => r.id)) : {};

  const saida = {
    ativo: true,
    rascunho: linha.status === 'rascunho',
    id: linha.id,
    prova: p.prova,
    provaNome: p.provaNome,
    distanciaKm: p.distanciaKm,
    dataProva: p.dataProva,
    diasParaProva: Math.round((Date.parse(`${p.dataProva}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 86400000),
    inicio: p.inicio,
    comecaEm: bruto < 0 ? p.inicio : null,
    encerrado: bruto >= total,
    semanasTotal: total,
    modo: linha.modo_liberacao,
    ajuste: linha.ajuste,
    liberacao: { aguardando: trava.aguardando, motivo: trava.motivo, texto: trava.aguardando ? ROTULO_MOTIVO[trava.motivo] || null : null, proxima: trava.proxima },
    semanaAtual,
    hoje: sessaoHoje,
    proxima,
    semanas: lista,
    zonas,
    historico: registros.slice(0, 20).map((r) => resumoCorrida(r, vistas)),
  };
  if (papel === 'treinador') {
    const r = reavaliar(p, registros, { hoje, progressao: p.parametros.progressao });
    Object.assign(saida, {
      plano: { ...p, semanas: p.semanas.map((s) => ({ ...s, sessoes: s.sessoes.map((x) => comAlvos({ ...x, feita: feitaNoDia.has(x.data) }, zonas)) })) },
      viabilidade: p.viabilidade,
      avisos: p.avisos,
      resumo: p.resumo,
      liberadas: p.liberadas || [],
      proposta: p.proposta || null,
      ajustes: p.ajustes || [],
      carga: r.carga,
      alertas: r.alertas,
      resumoSemanas: r.resumoSemanas,
    });
  }
  return saida;
}

// ---------- plano vivo ----------
const chaveDaProposta = (pr) => `${pr.tipo}:${pr.semanaDe}`;

function aplicarProposta(plano, proposta, hoje, origem) {
  // Os fatores da proposta são sobre o volume que a semana tem agora: somam-se aos reajustes anteriores multiplicando.
  const fatores = { ...(plano.parametros.fatores || {}) };
  for (const [n, f] of Object.entries(proposta.fatores)) fatores[n] = arred((fatores[n] || 1) * f, 3);
  const par = { ...plano.parametros, fatores };
  const ajustes = [...(plano.ajustes || []), { em: hoje, origem, tipo: proposta.tipo, semanaDe: proposta.semanaDe, motivo: proposta.motivo, deKm: proposta.deKm, paraKm: proposta.paraKm }];
  const novo = preservarEditadas(gerarPlano(par, { ajustes }), plano); // semanas que o personal editou não mudam
  return { ...novo, liberadas: plano.liberadas || [], proposta: null, dispensadas: plano.dispensadas || [], avisoSemana: plano.avisoSemana || null };
}

// Depois de cada corrida registrada: reavalia o plano. Com ajuste automático, aplica; senão guarda a proposta e avisa o personal.
async function reavaliarPlano(supabase, linha, { aluno, regras }, { hoje = hojeBR() } = {}) {
  const p = linha.plano;
  const registros = await corridasDoAluno(supabase, aluno.id, p.inicio);
  const r = reavaliar(p, registros, { hoje, progressao: p.parametros.progressao });
  const pr = r.proposta;
  if (!pr || (p.dispensadas || []).includes(chaveDaProposta(pr))) return { linha, mudou: false };
  if (p.proposta && chaveDaProposta(p.proposta) === chaveDaProposta(pr)) return { linha, mudou: false };
  if (linha.ajuste === 'automatico') {
    const novo = await gravarPlano(supabase, linha, aplicarProposta(p, pr, hoje, 'automatico'));
    await avisarTreinador(supabase, aluno.treinador_id, { regra: 't_semana', alunoId: aluno.id, titulo: 'Plano de corrida ajustado', corpo: `${aluno.nome}: semana ${pr.semanaDe} de ${pr.deKm} para ${pr.paraKm} km. ${pr.motivo}`, tipo: 'semana_aguardando', caminho: `/treinador/alunos/${aluno.id}?aba=cardio` }).catch(() => {});
    return { linha: novo, mudou: true };
  }
  const novo = await gravarPlano(supabase, linha, { ...p, proposta: { ...pr, em: hoje } });
  await avisarTreinador(supabase, aluno.treinador_id, { regra: 't_semana', alunoId: aluno.id, titulo: 'Reajuste do plano de corrida', corpo: `${aluno.nome}: sugiro mudar a semana ${pr.semanaDe} de ${pr.deKm} para ${pr.paraKm} km. ${pr.motivo}`, tipo: 'semana_aguardando', caminho: `/treinador/alunos/${aluno.id}?aba=cardio` }).catch(() => {});
  return { linha: novo, mudou: true };
}

// Responde à proposta do plano vivo (o personal aprova ou dispensa).
async function decidirProposta(supabase, linha, decisao, { hoje = hojeBR() } = {}) {
  const p = linha.plano;
  if (!p.proposta) throw erro(404, 'Não há reajuste esperando.');
  if (decisao === 'aprovar') return gravarPlano(supabase, linha, aplicarProposta(p, p.proposta, hoje, 'personal'));
  return gravarPlano(supabase, linha, { ...p, proposta: null, dispensadas: [...(p.dispensadas || []), chaveDaProposta(p.proposta)] });
}

// A semana está segurada à espera do personal? Avisa uma vez por semana (best-effort, sem repetir).
async function avisarSeAguardando(supabase, linha, aluno, visao) {
  const lib = visao.liberacao;
  if (!lib.aguardando || !lib.proxima || (linha.plano.avisoSemana || null) === lib.proxima) return;
  await gravarPlano(supabase, linha, { ...linha.plano, avisoSemana: lib.proxima });
  await avisarTreinador(supabase, aluno.treinador_id, { regra: 't_semana', alunoId: aluno.id, titulo: `Liberar a semana ${lib.proxima}?`, corpo: `${aluno.nome}: ${(lib.texto || '').replace('Você relatou', 'Relatou').replace('Os dois últimos treinos foram', 'Os dois últimos foram')}`.slice(0, 200), tipo: 'semana_aguardando', caminho: `/treinador/alunos/${aluno.id}?aba=cardio` }).catch(() => {});
}

// ---------- registrar corridas ----------
function lerCorrida(corpo, { hoje = hojeBR() } = {}) {
  const c = corpo || {};
  const num = (v) => (v === undefined || v === null || v === '' ? null : Number(String(v).replace(',', '.')));
  const data = String(c.data || hoje).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(`${data}T12:00:00Z`))) throw erro(400, 'Data inválida.');
  if (data > hoje) throw erro(400, 'A data da corrida não pode ser no futuro.');
  if (data < somar(hoje, -120)) throw erro(400, 'Só dá para registrar corridas dos últimos 120 dias.');
  const km = num(c.distanciaKm);
  const distanciaM = km != null ? Math.round(km * 1000) : num(c.distanciaM);
  if (!Number.isFinite(distanciaM) || distanciaM < 200 || distanciaM > 400000) throw erro(400, 'A distância precisa ter entre 0,2 e 400 km.');
  const min = num(c.duracaoMin);
  const duracaoSeg = min != null ? Math.round(min * 60) : num(c.duracaoSeg);
  if (!Number.isFinite(duracaoSeg) || duracaoSeg < 60 || duracaoSeg > 172800) throw erro(400, 'O tempo precisa ter entre 1 minuto e 48 horas.');
  if ((distanciaM / duracaoSeg) * 3.6 > 30) throw erro(400, 'Distância e tempo não combinam: isso passaria de 30 km/h.');
  const esforco = num(c.esforco);
  if (esforco !== null && (!Number.isInteger(esforco) || esforco < 1 || esforco > 10)) throw erro(400, 'O esforço vai de 1 a 10.');
  const fc = (v, nome) => {
    const n = num(v);
    if (n === null) return null;
    if (!Number.isFinite(n) || n < 30 || n > 230) throw erro(400, `${nome} precisa ficar entre 30 e 230.`);
    return Math.round(n);
  };
  const desnivel = num(c.desnivelM);
  if (desnivel !== null && (!Number.isFinite(desnivel) || desnivel < 0 || desnivel > 10000)) throw erro(400, 'Desnível inválido.');
  const voltas = Array.isArray(c.voltas) ? c.voltas.slice(0, 120).map((v) => ({ km: Number(v.km) || 0, seg: Math.round(Number(v.seg)) || 0, fc: v.fc ? Math.round(Number(v.fc)) : null })).filter((v) => v.seg > 0) : null;
  return {
    data,
    distancia_m: Math.round(distanciaM),
    duracao_seg: Math.round(duracaoSeg),
    esforco,
    fc_media: fc(c.fcMedia, 'A FC média'),
    fc_max: fc(c.fcMax, 'A FC máxima'),
    desnivel_m: desnivel === null ? null : Math.round(desnivel),
    dor: !!c.dor,
    comentario: c.comentario ? String(c.comentario).trim().slice(0, 600) || null : null,
    voltas: voltas && voltas.length ? voltas : null,
  };
}

async function registrarCorrida(supabase, { aluno, regras }, corpo, { origem = 'manual', externoId = null, hoje = hojeBR() } = {}) {
  const dados = lerCorrida(corpo, { hoje });
  if (externoId) {
    const { data: ja } = await supabase.from('corridas_registradas').select('id').eq('aluno_id', aluno.id).eq('externo_id', externoId).maybeSingle();
    if (ja) throw erro(409, 'Essa corrida já foi importada.');
  }
  let linha = await planoAtivo(supabase, aluno.id);
  const i = linha ? indiceDaData(linha.plano, dados.data) : -1;
  const semana = linha && i >= 0 && i < linha.plano.semanas.length ? i + 1 : null;
  const planejada = semana ? linha.plano.semanas[i].sessoes.find((s) => s.data === dados.data) : null;
  const { data, error } = await supabase
    .from('corridas_registradas')
    .insert({ aluno_id: aluno.id, treinador_id: aluno.treinador_id, plano_id: semana ? linha.id : null, semana, sessao_ref: planejada ? `${semana}:${planejada.data}` : null, origem, externo_id: externoId, ...dados })
    .select()
    .single();
  if (error) throw error;

  // Dia do teste de Cooper no plano: os 12 minutos viram resultado de teste e atualizam as zonas do aluno.
  if (planejada && planejada.tipo === 'teste' && dados.duracao_seg >= 660 && dados.duracao_seg <= 780) {
    await registrarTestes(supabase, aluno.id, { exercicios: [{ nome: NOME_COOPER, unidade: 'm', series: [{ carga: 0, reps: Math.max(1, dados.distancia_m), valor: dados.distancia_m }] }], observacao: 'Veio do plano de corrida.', registradaPor: 'aluno' }).catch((e) => console.error('Falha ao lançar o teste de Cooper:', e.message));
  }

  await avisarTreinador(supabase, aluno.treinador_id, { regra: 't_treinou', alunoId: aluno.id, titulo: 'Aluno correu', corpo: `${aluno.nome}: ${arred(dados.distancia_m / 1000, 1)} km${dados.dor ? ', com dor' : ''}.`, tipo: 'aluno_treinou', caminho: `/treinador/alunos/${aluno.id}?aba=cardio` }).catch(() => {});
  if (dados.dor) await avisarTreinador(supabase, aluno.treinador_id, { regra: 't_dor', alunoId: aluno.id, titulo: 'Dor na corrida', corpo: `${aluno.nome} marcou dor na corrida de ${dados.data}.`, tipo: 'dor_relatada', caminho: `/treinador/alunos/${aluno.id}?aba=cardio` }).catch(() => {});

  if (linha) {
    try {
      const r = await reavaliarPlano(supabase, linha, { aluno, regras }, { hoje });
      linha = r.linha;
      const v = await visaoDoPlano(supabase, linha, { aluno, regras }, { papel: 'aluno', hoje, mostrarVisto: false });
      await avisarSeAguardando(supabase, linha, aluno, v);
    } catch (e) {
      console.error('Falha ao reavaliar o plano de corrida:', e.message); // a corrida já está salva: o plano é reavaliado na próxima
    }
  }
  return data;
}

module.exports = { montarPlano, atribuirPlano, publicarRascunho, deslocarPlano, planoRascunho, planoAtivo, corridasDoAluno, lerAluno, visaoDoPlano, reavaliarPlano, decidirProposta, avisarSeAguardando, registrarCorrida, lerCorrida, gravarPlano, resumoCorrida, comAlvos, kmRecentes };
