// Sessões de treino da musculação: o aluno inicia, treina e finaliza; cada série e o feedback de cada
// exercício (inclusive o encerrado pela metade) ficam gravados para as estatísticas e para o treinador.
// Os totais da sessão são calculados das séries gravadas na hora de fechar, nunca dos números do app.

const { metodoValido, volumeDosExtras } = require('./metodos');
const { metaGravada } = require('./metas');
const { diasComCardio } = require('./cardio');

const SESSAO_MAX_HORAS = 8; // sessão esquecida aberta fecha sozinha
const HORA_MS = 60 * 60 * 1000;
const DIA_MS = 24 * HORA_MS;
const MOTIVOS = ['cansaco', 'dor', 'equipamento', 'tempo', 'tecnica', 'outro'];

const arred = (n, c = 0) => Math.round(n * 10 ** c) / 10 ** c;
const numero = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

// XP da sessão: 20 por começar, 3 por série feita e 40 de bônus por fechar o treino inteiro (máx. 250).
function xpDaSessao({ seriesFeitas, concluida }) {
  return Math.min(250, 20 + 3 * Math.max(0, seriesFeitas | 0) + (concluida ? 40 : 0));
}

const formatarSessao = (s) => ({
  id: s.id,
  titulo: s.titulo,
  diaIndex: s.dia_index ?? null,
  iniciadaEm: s.iniciada_em,
  encerradaEm: s.encerrada_em || null,
  status: s.status,
  seriesFeitas: s.series_feitas,
  seriesPrevistas: s.series_previstas,
  exerciciosFeitos: s.exercicios_feitos,
  exerciciosPrevistos: s.exercicios_previstos,
  volumeKg: arred(numero(s.volume_kg)),
  duracaoSeg: s.duracao_seg ?? Math.max(0, Math.round((Date.now() - new Date(s.iniciada_em).getTime()) / 1000)),
  esforco: s.esforco ?? null,
  comentario: s.comentario || null,
  xp: s.xp || 0,
  registradaPor: s.registrada_por || 'aluno',
  checkin: s.checkin || null,
});

// Perguntas de escolha do check-in de chegada (valores aceitos de cada uma). O app mostra os rótulos.
//   dieta    seguiu a dieta?            sim | parte | nao | sem (não faz dieta)
//   refeicao comeu antes do treino?     sim | leve | nao
//   alcool   bebida alcoólica (24 h)    nao | pouco | muito
//   agua     hidratação do dia          pouca | ok | boa
const ESCOLHAS_CHECKIN = {
  dieta: ['sim', 'parte', 'nao', 'sem'],
  refeicao: ['sim', 'leve', 'nao'],
  alcool: ['nao', 'pouco', 'muito'],
  agua: ['pouca', 'ok', 'boa'],
};

// Check-in de quem chega para treinar: energia, sono e humor de 1 a 5, dor (com o local), dieta, refeição, álcool,
// hidratação e uma observação. Tudo opcional; o que vier fora do combinado é descartado.
function sanitizarCheckin(c) {
  if (!c || typeof c !== 'object') return null;
  const nota = (v) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
  };
  const dor = c.dor === true;
  const saida = {
    energia: nota(c.energia),
    sono: nota(c.sono),
    dor,
    dorLocal: dor && c.dorLocal ? String(c.dorLocal).trim().slice(0, 60) || null : null,
    obs: c.obs ? String(c.obs).trim().slice(0, 300) || null : null,
  };
  // Humor e as perguntas de escolha só entram quando respondidas (os check-ins antigos continuam com o mesmo formato).
  if (nota(c.humor)) saida.humor = nota(c.humor);
  for (const [campo, validos] of Object.entries(ESCOLHAS_CHECKIN)) if (validos.includes(c[campo])) saida[campo] = c[campo];
  const algum = saida.energia || saida.sono || saida.humor || saida.dor || saida.obs || Object.keys(ESCOLHAS_CHECKIN).some((k) => saida[k]);
  return algum ? saida : null;
}

const previstosDoTreino = (treinoHoje) => {
  const exs = (treinoHoje && treinoHoje.exercicios) || [];
  return { exercicios: exs.length, series: exs.reduce((t, e) => t + ((e.series && e.series.length) || 0), 0) };
};

// Feedback de um exercício. Valida tudo o que vem do app; qualquer campo inválido é descartado.
function sanitizarFeedback(f) {
  if (!f || typeof f !== 'object') return {};
  const dificuldade = Math.round(Number(f.dificuldade));
  const dor = f.dor === true;
  return {
    dificuldade: Number.isFinite(dificuldade) && dificuldade >= 1 && dificuldade <= 5 ? dificuldade : null,
    dor,
    dor_local: dor && f.dorLocal ? String(f.dorLocal).trim().slice(0, 60) || null : null,
    comentario: f.comentario ? String(f.comentario).trim().slice(0, 400) || null : null,
    motivo: MOTIVOS.includes(f.motivo) ? f.motivo : null,
  };
}

// Sessão aberta do aluno (a mais recente). Quem passou de SESSAO_MAX_HORAS é fechada como parcial.
async function sessaoAberta(supabase, alunoId) {
  const { data, error } = await supabase.from('treino_sessoes').select('*').eq('aluno_id', alunoId).is('encerrada_em', null).maybeSingle();
  if (error) throw error;
  return data || null;
}

// Abre (ou devolve a que já está aberta) a sessão do aluno para o treino de hoje.
// `extras`: { registradaPor: 'aluno' | 'treinador', checkin } (atendimento presencial).
async function abrirSessao(supabase, alunoId, treino, extras = {}) {
  const checkin = sanitizarCheckin(extras.checkin);
  let aberta = await sessaoAberta(supabase, alunoId);
  if (aberta && Date.now() - new Date(aberta.iniciada_em).getTime() > SESSAO_MAX_HORAS * HORA_MS) {
    await fecharSessao(supabase, aberta, { treinoHoje: null, auto: true });
    aberta = null;
  }
  if (aberta) {
    // Sessão já aberta: o check-in chegou depois (ex.: o personal abriu o treino e só então perguntou como o aluno está).
    if (checkin && !aberta.checkin) {
      const { data: atualizada } = await supabase.from('treino_sessoes').update({ checkin }).eq('id', aberta.id).select().maybeSingle();
      if (atualizada) aberta = atualizada;
    }
    return { sessao: aberta, nova: false };
  }
  const hoje = (treino && treino.treino_hoje) || {};
  const prev = previstosDoTreino(hoje);
  const { data, error } = await supabase
    .from('treino_sessoes')
    .insert({
      aluno_id: alunoId,
      iniciada_em: new Date().toISOString(),
      treino_id: (treino && treino.id) || null,
      titulo: String(hoje.title || (treino && treino.bloco_nome) || 'Treino').slice(0, 120),
      dia_index: Number.isInteger(hoje.diaIndex) ? hoje.diaIndex : null,
      exercicios_previstos: prev.exercicios,
      series_previstas: prev.series,
      registrada_por: extras.registradaPor === 'treinador' ? 'treinador' : 'aluno',
      checkin,
    })
    .select()
    .single();
  if (error) {
    // Duas abas abrindo juntas: a segunda esbarra no índice único e pega a que já existe.
    const jaAberta = await sessaoAberta(supabase, alunoId);
    if (jaAberta) return { sessao: jaAberta, nova: false };
    throw error;
  }
  return { sessao: data, nova: true };
}

// Fecha a sessão calculando os totais das séries e dos feedbacks gravados. Sem nada feito, apaga a sessão.
async function fecharSessao(supabase, sessao, { treinoHoje, esforco, comentario, auto = false } = {}) {
  const [{ data: regs, error: e1 }, { data: fbs, error: e2 }] = await Promise.all([
    supabase.from('treino_registros').select('reps, carga, extras').eq('sessao_id', sessao.id),
    supabase.from('treino_feedbacks').select('*').eq('sessao_id', sessao.id),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const series = (regs || []).length;
  if (!series) {
    await supabase.from('treino_sessoes').delete().eq('id', sessao.id);
    return null;
  }
  const volume = (regs || []).reduce((t, r) => t + numero(r.reps) * numero(r.carga) + volumeDosExtras(r.extras, r.carga), 0);
  const prev = treinoHoje ? previstosDoTreino(treinoHoje) : { exercicios: sessao.exercicios_previstos, series: sessao.series_previstas };
  // Exercício feito = ao menos uma série gravada nele; completo = todas as séries previstas.
  const feitos = (fbs || []).filter((f) => f.series_feitas > 0).length;
  const completos = (fbs || []).filter((f) => !f.parcial && f.series_feitas >= f.series_previstas && f.series_previstas > 0).length;
  const concluida = !auto && prev.exercicios > 0 && completos >= prev.exercicios;
  const encerrada = new Date().toISOString();
  const esforcoNum = Math.round(Number(esforco));
  const campos = {
    encerrada_em: encerrada,
    status: concluida ? 'concluida' : 'parcial',
    series_feitas: series,
    series_previstas: prev.series,
    exercicios_feitos: feitos,
    exercicios_previstos: prev.exercicios,
    volume_kg: arred(volume, 1),
    duracao_seg: Math.min(SESSAO_MAX_HORAS * 3600, Math.max(0, Math.round((new Date(encerrada).getTime() - new Date(sessao.iniciada_em).getTime()) / 1000))),
    esforco: Number.isFinite(esforcoNum) && esforcoNum >= 1 && esforcoNum <= 10 ? esforcoNum : null,
    comentario: comentario ? String(comentario).trim().slice(0, 500) || null : null,
    xp: xpDaSessao({ seriesFeitas: series, concluida }),
  };
  const { data, error } = await supabase.from('treino_sessoes').update(campos).eq('id', sessao.id).select().single();
  if (error) throw error;
  return data || { ...sessao, ...campos };
}

// Grava (ou atualiza) o feedback de um exercício na sessão aberta.
async function gravarFeedback(supabase, { sessao, alunoId, exercicio, parcial, feedback }) {
  const nome = String(exercicio.nome || '').slice(0, 120);
  const { data: regs, error } = await supabase.from('treino_registros').select('reps, carga, extras, exercicio_nome').eq('sessao_id', sessao.id).eq('exercicio_nome', nome);
  if (error) throw error;
  const feitas = (exercicio.series || []).filter((s) => s.feita).length;
  const f = sanitizarFeedback(feedback);
  const linha = {
    sessao_id: sessao.id,
    aluno_id: alunoId,
    exercicio_id: String(exercicio.id).slice(0, 60),
    exercicio_nome: nome,
    metodo: metodoValido(exercicio.metodo),
    series_feitas: Math.max(feitas, (regs || []).length),
    series_previstas: (exercicio.series || []).length,
    parcial: !!parcial && feitas < (exercicio.series || []).length,
    volume_kg: arred((regs || []).reduce((t, r) => t + numero(r.reps) * numero(r.carga) + volumeDosExtras(r.extras, r.carga), 0), 1),
    ...f,
  };
  // Um feedback por exercício: reenviar atualiza o que já existe.
  const { data: existente, error: e2 } = await supabase.from('treino_feedbacks').select('id').eq('sessao_id', sessao.id).eq('exercicio_id', linha.exercicio_id).maybeSingle();
  if (e2) throw e2;
  if (existente) {
    const { error: e3 } = await supabase.from('treino_feedbacks').update(linha).eq('id', existente.id);
    if (e3) throw e3;
  } else {
    const { error: e3 } = await supabase.from('treino_feedbacks').insert(linha);
    if (e3) throw e3;
  }
  return linha;
}

// ---------------- testes de carga (atendimento presencial) ----------------

// Normaliza o que o app manda: até 12 exercícios, cada um com até 10 séries { carga, reps }. Exercício sem série válida só fica quando
// tem algo anotado (nota de execução, observação ou tentativas que ficaram pela metade): vira um teste PARCIAL (series vazias),
// para o que foi preenchido não se perder quando o personal encerra os testes antes de o aluno fazer todos. Sem nada, sai.
function sanitizarTestes(lista) {
  const saida = [];
  for (const e of Array.isArray(lista) ? lista.slice(0, 12) : []) {
    const nome = String((e && e.nome) || '').trim().slice(0, 120);
    if (!nome) continue;
    const series = [];
    for (const s of Array.isArray(e.series) ? e.series.slice(0, 10) : []) {
      const reps = Math.round(Number(s && s.reps));
      const carga = Number(s && s.carga);
      if (!Number.isFinite(reps) || reps < 1 || reps > 100000) continue;
      if (!Number.isFinite(carga) || carga < 0 || carga > 999) continue;
      const linha = { reps, carga: arred(carga, 2) };
      // Teste medido em segundos, metros, centímetros, watts...: o número exato (com decimais) vai junto; reps guarda o arredondado.
      const valor = s && s.valor !== undefined && s.valor !== null && s.valor !== '' ? Number(s.valor) : null;
      if (valor !== null && Number.isFinite(valor) && valor > 0 && valor <= 1000000) linha.valor = arred(valor, 2);
      series.push(linha);
    }
    const execucao = Math.round(Number(e.execucao));
    const texto = e.comentario ? String(e.comentario).trim().slice(0, 300) : '';
    const unidade = e.unidade ? String(e.unidade).replace(/[^\p{L}\p{N}\/% ·.-]/gu, '').trim().slice(0, 12) : '';
    // Tentativas pela metade (só a carga, só as repetições ou só o valor): não viram série, mas o que foi anotado fica no comentário.
    const soltas = [];
    for (const s of Array.isArray(e.incompletas) ? e.incompletas.slice(0, 10) : []) {
      const carga = Number(s && s.carga);
      const reps = Math.round(Number(s && s.reps));
      const valor = Number(s && s.valor);
      const partesS = [
        Number.isFinite(valor) && valor > 0 && valor <= 1000000 ? `${arred(valor, 2)}${unidade ? ` ${unidade}` : ''}` : null,
        Number.isFinite(carga) && carga > 0 && carga <= 999 ? `${arred(carga, 2)} kg` : null,
        Number.isFinite(reps) && reps >= 1 && reps <= 100000 ? `${reps} rep.` : null,
      ].filter(Boolean);
      if (partesS.length) soltas.push(partesS.join(' · '));
    }
    const partes = [
      Number.isFinite(execucao) && execucao >= 1 && execucao <= 5 ? `Execução ${execucao}/5` : null,
      texto || null,
      soltas.length ? `Tentativa sem fechar: ${soltas.join('; ')}` : null,
    ].filter(Boolean);
    // Vídeo da execução (gravado pelo personal): só o caminho, e só junto de um resultado (ele fica ligado à primeira série); a API confere o arquivo antes de registrar.
    const video = series.length && typeof e.videoPath === 'string' && /^recados\/[\w-]{1,64}\/[\w.-]{1,100}$/.test(e.videoPath) ? e.videoPath : '';
    if (!series.length && !partes.length) continue;
    saida.push({ nome, ...(unidade ? { unidade } : {}), ...(video ? { video } : {}), series, dificuldade: sanitizarFeedback({ dificuldade: e.dificuldade }).dificuldade, comentario: partes.length ? partes.join(' · ').slice(0, 400) : null });
  }
  return saida;
}

// Registra uma rodada de testes (exercícios-base para comparar ao longo do tempo) como uma sessão já encerrada:
// as séries entram em treino_registros, o mesmo banco da progressão de carga, então aparecem em "última vez", recordes e relatórios.
// Não mexe no treino do aluno nem em uma sessão que esteja aberta.
// `previstos`: quantos testes o personal tinha escolhido. Encerrando antes de todos, a sessão fica como "parcial" (feitos de previstos) e
// o que foi preenchido nos testes sem resultado completo (nota, observação, tentativa pela metade) fica guardado no feedback do teste.
async function registrarTestes(supabase, alunoId, { exercicios, observacao, registradaPor, previstos } = {}) {
  const lista = sanitizarTestes(exercicios);
  if (!lista.length) {
    const err = new Error('Registre pelo menos um resultado, ou anote algo de um dos testes.');
    err.status = 400;
    throw err;
  }
  const feitos = lista.filter((e) => e.series.length).length;
  const escolhidos = Math.min(12, Math.max(lista.length, Math.round(Number(previstos)) || 0));
  const series = lista.reduce((t, e) => t + e.series.length, 0);
  const volume = lista.reduce((t, e) => t + e.series.reduce((v, s) => v + s.reps * s.carga, 0), 0);
  const agora = new Date().toISOString();
  const { data: sessao, error } = await supabase
    .from('treino_sessoes')
    .insert({
      aluno_id: alunoId,
      titulo: 'Testes físicos',
      iniciada_em: agora,
      encerrada_em: agora,
      status: feitos < escolhidos ? 'parcial' : 'concluida',
      series_feitas: series,
      series_previstas: series,
      exercicios_feitos: feitos,
      exercicios_previstos: escolhidos,
      volume_kg: arred(volume, 1),
      duracao_seg: 0,
      comentario: observacao ? String(observacao).trim().slice(0, 500) || null : null,
      xp: 0,
      registrada_por: registradaPor === 'treinador' ? 'treinador' : 'aluno',
    })
    .select()
    .single();
  if (error) throw error;
  try {
    const registros = [];
    lista.forEach((e) => e.series.forEach((s, i) => {
      const extras = { ...(s.valor !== undefined ? { valor: s.valor, ...(e.unidade ? { unidade: e.unidade } : {}) } : {}), ...(i === 0 && e.video ? { video: e.video } : {}) };
      registros.push({ sessao_id: sessao.id, aluno_id: alunoId, exercicio_nome: e.nome, serie_index: i, reps: s.reps, carga: s.carga, ...(Object.keys(extras).length ? { extras } : {}) });
    }));
    if (registros.length) {
      const r1 = await supabase.from('treino_registros').insert(registros);
      if (r1.error) throw r1.error;
    }
    const feedbacks = lista.map((e, i) => ({
      sessao_id: sessao.id,
      aluno_id: alunoId,
      exercicio_id: `teste-${i + 1}`,
      exercicio_nome: e.nome,
      series_feitas: e.series.length,
      series_previstas: e.series.length,
      parcial: !e.series.length,
      dificuldade: e.dificuldade,
      comentario: e.comentario,
      volume_kg: arred(e.series.reduce((v, s) => v + s.reps * s.carga, 0), 1),
    }));
    const r2 = await supabase.from('treino_feedbacks').insert(feedbacks);
    if (r2.error) throw r2.error;
  } catch (err) {
    await supabase.from('treino_sessoes').delete().eq('id', sessao.id); // não deixa uma sessão vazia para trás
    throw err;
  }
  return sessao;
}

// Nomes de exercício de teste que NÃO estão na biblioteca de quem aplica (a do personal + a da plataforma). O teste só vale com exercício
// da biblioteca: assim ele tem vídeo, explicação e o mesmo nome em toda a evolução. Se a consulta falhar, não trava o registro.
async function foraDaBiblioteca(supabase, treinadorId, nomes) {
  const lista = [...new Set((nomes || []).filter(Boolean))];
  if (!lista.length) return [];
  try {
    const { data, error } = await supabase.from('exercicios').select('nome').in('nome', lista).or(`treinador_id.eq.${treinadorId},compartilhado.eq.true`);
    if (error) throw error;
    const tem = new Set((data || []).map((e) => e.nome));
    return lista.filter((n) => !tem.has(n));
  } catch (err) {
    console.warn('Conferência da biblioteca nos testes indisponível:', err.message);
    return [];
  }
}

// Histórico dos testes do aluno, por teste (exercício), do mais antigo ao mais novo: cada ponto é uma data com as séries
// ({ reps, carga, valor? }), a nota de execução (1 a 5) e a observação. Os testes são as sessões marcadas com exercicio_id "teste-N".
// `comVideo`: só o personal fica sabendo de quais testes têm vídeo da execução (o aluno não vê).
async function historicoTestes(supabase, alunoId, { comVideo = false } = {}) {
  const { data: fbs, error } = await supabase.from('treino_feedbacks').select('sessao_id, exercicio_id, exercicio_nome, comentario, created_at').eq('aluno_id', alunoId).like('exercicio_id', 'teste-%').order('created_at', { ascending: false }).limit(400);
  if (error) throw error;
  const sessaoIds = [...new Set((fbs || []).map((f) => f.sessao_id))].slice(0, 80);
  if (!sessaoIds.length) return { testes: [], sessoes: [] };
  const { data: regs, error: e2 } = await supabase.from('treino_registros').select('sessao_id, exercicio_nome, serie_index, reps, carga, extras').eq('aluno_id', alunoId).in('sessao_id', sessaoIds).order('serie_index');
  if (e2) throw e2;
  const porSessao = new Map(sessaoIds.map((id) => [id, []]));
  const mapa = new Map();
  const sessoes = new Map();
  for (const f of (fbs || []).filter((x) => porSessao.has(x.sessao_id)).reverse()) {
    const series = (regs || []).filter((r) => r.sessao_id === f.sessao_id && r.exercicio_nome === f.exercicio_nome).map((r) => ({ reps: r.reps, carga: numero(r.carga), ...(r.extras && r.extras.valor != null ? { valor: Number(r.extras.valor), unidade: r.extras.unidade || null } : {}) }));
    if (!series.length) continue;
    const texto = String(f.comentario || '');
    const m = texto.match(/Execução (\d)\/5/);
    const obs = texto.replace(/Execução \d\/5( · )?/, '').trim();
    const ponto = { sessaoId: f.sessao_id, data: f.created_at, series, execucao: m ? Number(m[1]) : null, comentario: obs || null };
    if (comVideo && (regs || []).some((r) => r.sessao_id === f.sessao_id && r.exercicio_nome === f.exercicio_nome && r.extras && r.extras.video)) ponto.temVideo = true;
    if (!mapa.has(f.exercicio_nome)) mapa.set(f.exercicio_nome, []);
    mapa.get(f.exercicio_nome).push(ponto);
    const s = sessoes.get(f.sessao_id) || { id: f.sessao_id, data: f.created_at, exercicios: [] };
    s.exercicios.push(f.exercicio_nome);
    sessoes.set(f.sessao_id, s);
  }
  return {
    testes: [...mapa.entries()].map(([nome, pontos]) => ({ nome, pontos })),
    sessoes: [...sessoes.values()].sort((a, b) => String(b.data).localeCompare(String(a.data))),
  };
}

// Caminho do vídeo da execução de um teste (sessão + exercício) de um aluno, ou null.
async function videoDoTeste(supabase, alunoId, sessaoId, nome) {
  if (typeof sessaoId !== 'string' || !/^[\w-]{1,64}$/.test(sessaoId) || !nome) return null;
  const { data, error } = await supabase.from('treino_registros').select('extras').eq('aluno_id', alunoId).eq('sessao_id', sessaoId).eq('exercicio_nome', String(nome).slice(0, 120)).order('serie_index');
  if (error) throw error;
  const r = (data || []).find((x) => x.extras && x.extras.video);
  return r ? r.extras.video : null;
}

// ---------------- cardio ligado ao treino ----------------

// Os dados do bracelete que o aluno mediu durante o treino (foco_hr_sessions.treino_sessao_id), por sessão de treino.
// É um complemento: se não der para ler (ou ainda não houver a coluna), o treino aparece normalmente, sem o bracelete.
async function cardiosDasSessoes(supabase, ids) {
  if (!ids.length) return {};
  try {
    const { data, error } = await supabase.from('foco_hr_sessions').select('treino_sessao_id, calorias, avg_bpm, max_bpm, min_bpm, duracao_seg, zonas_seg, xp, meta, meta_atingida').in('treino_sessao_id', ids);
    if (error) throw error;
    const por = {};
    for (const c of data || []) {
      if (!c.treino_sessao_id || por[c.treino_sessao_id]) continue;
      const meta = metaGravada(c.meta);
      por[c.treino_sessao_id] = {
        calorias: c.calorias ?? null,
        avgBpm: c.avg_bpm ?? null,
        maxBpm: c.max_bpm ?? null,
        minBpm: c.min_bpm ?? null,
        duracaoSeg: c.duracao_seg ?? null,
        zonasSeg: Array.isArray(c.zonas_seg) ? c.zonas_seg : null,
        xp: c.xp ?? 0,
        meta: meta ? { ...meta, atingida: !!c.meta_atingida } : null,
      };
    }
    return por;
  } catch (err) {
    console.warn('Cardio dos treinos indisponível:', err.message);
    return {};
  }
}

// ---------------- estatísticas ----------------

const TZ = 'America/Sao_Paulo';
const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const diaBR = (v) => fmtDia.format(new Date(v));
const somarDias = (dia, n) => {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const inicioSemana = (dia) => {
  const d = new Date(`${dia}T12:00:00Z`);
  return somarDias(dia, -((d.getUTCDay() + 6) % 7));
};

// Resumo para o aluno e para o treinador: sessões, volume, esforço, conclusão, semanas, dor e exercícios que travam.
async function estatisticas(supabase, alunoId) {
  const desde = new Date(Date.now() - 120 * DIA_MS).toISOString();
  const { data: linhas, error } = await supabase.from('treino_sessoes').select('*').eq('aluno_id', alunoId).gte('iniciada_em', desde).order('iniciada_em', { ascending: false }).limit(300);
  if (error) throw error;
  const sessoes = (linhas || []).filter((s) => s.encerrada_em);
  const { data: fbs, error: e2 } = await supabase.from('treino_feedbacks').select('*').eq('aluno_id', alunoId).gte('created_at', desde).order('created_at', { ascending: false }).limit(1500);
  if (e2) throw e2;

  const agora = Date.now();
  const em = (s, dias, ate = 0) => {
    const t = new Date(s.iniciada_em).getTime();
    return t >= agora - dias * DIA_MS && t < agora - ate * DIA_MS;
  };
  const ult30 = sessoes.filter((s) => em(s, 30));
  const ant30 = sessoes.filter((s) => em(s, 60, 30));
  const soma = (l, c) => l.reduce((t, s) => t + numero(s[c]), 0);
  const comEsforco = ult30.filter((s) => s.esforco);

  // 12 semanas, da mais antiga para a atual.
  const porSemana = new Map();
  for (const s of sessoes) {
    const sem = inicioSemana(diaBR(s.iniciada_em));
    const x = porSemana.get(sem) || { inicio: sem, sessoes: 0, series: 0, volumeKg: 0, duracaoSeg: 0 };
    x.sessoes += 1;
    x.series += s.series_feitas;
    x.volumeKg += numero(s.volume_kg);
    x.duracaoSeg += s.duracao_seg || 0;
    porSemana.set(sem, x);
  }
  const semAtual = inicioSemana(diaBR(Date.now()));
  const semanas = [];
  for (let i = 11; i >= 0; i--) {
    const ini = somarDias(semAtual, -7 * i);
    const x = porSemana.get(ini);
    semanas.push({ inicio: ini, sessoes: x ? x.sessoes : 0, series: x ? x.series : 0, volumeKg: x ? Math.round(x.volumeKg) : 0, duracaoSeg: x ? x.duracaoSeg : 0 });
  }

  // Dias seguidos com treino ou cardio de 10 minutos ou mais (a sequência vale até ontem: quem ainda não treinou hoje não perde).
  const dias = new Set(sessoes.map((s) => diaBR(s.iniciada_em)));
  const { data: cardiosDias, error: e3 } = await supabase.from('foco_hr_sessions').select('created_at, duracao_seg').eq('aluno_id', alunoId).gte('created_at', desde).limit(500);
  if (e3) throw e3;
  for (const d of diasComCardio(cardiosDias, diaBR)) dias.add(d);
  let sequencia = 0;
  let cursor = diaBR(Date.now());
  if (!dias.has(cursor)) cursor = somarDias(cursor, -1);
  while (dias.has(cursor)) {
    sequencia += 1;
    cursor = somarDias(cursor, -1);
  }

  const cardios = await cardiosDasSessoes(supabase, sessoes.slice(0, 40).map((s) => s.id));

  // Exercícios: dificuldade média, quantas vezes parou antes do fim e dor relatada.
  const porExercicio = new Map();
  for (const f of fbs || []) {
    const x = porExercicio.get(f.exercicio_nome) || { nome: f.exercicio_nome, vezes: 0, parciais: 0, dor: 0, somaDif: 0, nDif: 0 };
    x.vezes += 1;
    if (f.parcial) x.parciais += 1;
    if (f.dor) x.dor += 1;
    if (f.dificuldade) {
      x.somaDif += f.dificuldade;
      x.nDif += 1;
    }
    porExercicio.set(f.exercicio_nome, x);
  }
  const exercicios = [...porExercicio.values()].map((x) => ({ nome: x.nome, vezes: x.vezes, parciais: x.parciais, dor: x.dor, dificuldade: x.nDif ? arred(x.somaDif / x.nDif, 1) : null }));
  const alertasDor = (fbs || [])
    .filter((f) => f.dor && new Date(f.created_at).getTime() >= agora - 30 * DIA_MS)
    .slice(0, 8)
    .map((f) => ({ exercicio: f.exercicio_nome, local: f.dor_local || null, quando: f.created_at, comentario: f.comentario || null }));

  return {
    resumo: {
      sessoes: sessoes.length,
      sessoes30: ult30.length,
      sessoesAnteriores30: ant30.length,
      series30: soma(ult30, 'series_feitas'),
      volume30Kg: Math.round(soma(ult30, 'volume_kg')),
      volumeAnterior30Kg: Math.round(soma(ant30, 'volume_kg')),
      duracaoMediaSeg: ult30.length ? Math.round(soma(ult30, 'duracao_seg') / ult30.length) : 0,
      esforcoMedio: comEsforco.length ? arred(comEsforco.reduce((t, s) => t + s.esforco, 0) / comEsforco.length, 1) : null,
      concluidasPct: ult30.length ? Math.round((ult30.filter((s) => s.status === 'concluida').length / ult30.length) * 100) : null,
      xp: soma(sessoes, 'xp'),
      sequenciaDias: sequencia,
    },
    semanas,
    sessoes: sessoes.slice(0, 40).map((s) => ({ ...formatarSessao(s), cardio: cardios[s.id] || null })),
    exercicios: exercicios.sort((a, b) => b.vezes - a.vezes).slice(0, 30),
    maisPesados: exercicios.filter((e) => e.dificuldade != null && e.vezes >= 2).sort((a, b) => b.dificuldade - a.dificuldade).slice(0, 5),
    maisParciais: exercicios.filter((e) => e.parciais >= 2).sort((a, b) => b.parciais - a.parciais).slice(0, 5),
    alertasDor,
  };
}

// Detalhe de uma sessão: exercícios com o feedback e as séries feitas.
async function detalheSessao(supabase, sessao) {
  const [{ data: fbs, error: e1 }, { data: regs, error: e2 }, { data: videos, error: e3 }] = await Promise.all([
    supabase.from('treino_feedbacks').select('*').eq('sessao_id', sessao.id).order('created_at'),
    supabase.from('treino_registros').select('exercicio_nome, serie_index, reps, carga, extras').eq('sessao_id', sessao.id).order('created_at'),
    supabase.from('revisoes_video').select('exercicio_nome, status').eq('sessao_id', sessao.id),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  if (e3) throw e3;
  const cardio = (await cardiosDasSessoes(supabase, [sessao.id]))[sessao.id] || null;
  return {
    sessao: { ...formatarSessao(sessao), cardio },
    exercicios: (fbs || []).map((f) => ({
      id: f.exercicio_id,
      nome: f.exercicio_nome,
      metodo: f.metodo || null,
      parcial: f.parcial,
      motivo: f.motivo || null,
      dificuldade: f.dificuldade ?? null,
      dor: f.dor,
      dorLocal: f.dor_local || null,
      comentario: f.comentario || null,
      seriesFeitas: f.series_feitas,
      seriesPrevistas: f.series_previstas,
      volumeKg: arred(numero(f.volume_kg)),
      series: (regs || []).filter((r) => r.exercicio_nome === f.exercicio_nome).map((r) => ({ reps: r.reps, carga: r.carga, ...(r.extras ? { extras: r.extras } : {}) })),
      videos: (videos || []).filter((v) => v.exercicio_nome === f.exercicio_nome).length,
    })),
  };
}

module.exports = { videoDoTeste, sanitizarTestes, registrarTestes, foraDaBiblioteca, historicoTestes, xpDaSessao, formatarSessao, sanitizarCheckin, ESCOLHAS_CHECKIN, sanitizarFeedback, sessaoAberta, abrirSessao, fecharSessao, gravarFeedback, estatisticas, detalheSessao, cardiosDasSessoes, SESSAO_MAX_HORAS, MOTIVOS };
