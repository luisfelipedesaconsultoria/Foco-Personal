// Aula ao vivo e XP do cardio.
//   XP da sessão = pontos de esforço (minutos x zona) + 20 de presença (aula de 5 min ou mais)
//                  + 15 se passou 5 min ou mais nas zonas 4 e 5.
//   Ranking da aula: soma do XP de cada aluno; empate divide a posição.
// Os totais da aula nunca ficam guardados: saem das sessões, então não desincronizam.

const { esforco } = require('./cardio');
const { lerPaginas } = require('./atividade');
const { META_XP } = require('./metas');

const PRESENCA_XP = 20;
const PRESENCA_MIN_SEG = 300;
const INTENSA_XP = 15;
const INTENSA_MIN_SEG = 300;
const MEDIDO_XP = 15; // treino de musculação medido pelo bracelete (10 min ou mais ligados ao treino)
const MEDIDO_MIN_SEG = 600;
const AULA_MAX_HORAS = 8; // aula esquecida aberta fecha sozinha
const GRACA_HORAS = 12; // depois de encerrada, a aula ainda aceita a sessão de quem estava offline
const HORA_MS = 60 * 60 * 1000;

function xpDaSessao({ zonasSeg, esforcoPts, duracaoSeg, naAula, metaAtingida = false, treinoMedido = false }) {
  const zonas = Array.isArray(zonasSeg) && zonasSeg.length === 5 ? zonasSeg : null;
  let xp = Number.isFinite(esforcoPts) ? esforcoPts : zonas ? esforco(zonas) : Math.round((duracaoSeg || 0) / 60);
  if (naAula && (duracaoSeg || 0) >= PRESENCA_MIN_SEG) xp += PRESENCA_XP;
  if (zonas && zonas[3] + zonas[4] >= INTENSA_MIN_SEG) xp += INTENSA_XP;
  if (metaAtingida) xp += META_XP;
  if (treinoMedido && (duracaoSeg || 0) >= MEDIDO_MIN_SEG) xp += MEDIDO_XP;
  return Math.max(0, Math.round(xp));
}

// XP de uma linha de foco_hr_sessions (usa o gravado; sessões antigas sem XP caem no cálculo).
const xpDaLinha = (s) => (Number.isFinite(s.xp) ? s.xp : xpDaSessao({ zonasSeg: s.zonas_seg, esforcoPts: s.esforco, duracaoSeg: s.duracao_seg, naAula: !!s.aula_id, metaAtingida: !!s.meta_atingida, treinoMedido: !!s.treino_sessao_id }));

// Junta as sessões de cada aluno (quem saiu e voltou tem mais de uma) e ordena do maior XP para o menor.
function ranking(linhas) {
  const por = new Map();
  for (const s of linhas || []) {
    const a = por.get(s.aluno_id) || { alunoId: s.aluno_id, metaAtingida: false, xp: 0, esforco: 0, calorias: 0, duracaoSeg: 0, maxBpm: null, somaBpm: 0, pesoBpm: 0, zonasSeg: [0, 0, 0, 0, 0] };
    a.xp += xpDaLinha(s);
    if (s.meta_atingida) a.metaAtingida = true;
    a.esforco += s.esforco || 0;
    a.calorias += s.calorias || 0;
    a.duracaoSeg += s.duracao_seg || 0;
    if (s.max_bpm != null) a.maxBpm = Math.max(a.maxBpm || 0, s.max_bpm);
    if (s.avg_bpm != null && s.duracao_seg) {
      a.somaBpm += s.avg_bpm * s.duracao_seg;
      a.pesoBpm += s.duracao_seg;
    }
    if (Array.isArray(s.zonas_seg) && s.zonas_seg.length === 5) s.zonas_seg.forEach((v, i) => (a.zonasSeg[i] += v || 0));
    por.set(s.aluno_id, a);
  }
  const lista = [...por.values()]
    .map(({ somaBpm, pesoBpm, ...a }) => ({ ...a, mediaBpm: pesoBpm ? Math.round(somaBpm / pesoBpm) : null }))
    .sort((x, y) => y.xp - x.xp || y.calorias - x.calorias);
  lista.forEach((a, i) => {
    a.posicao = i > 0 && a.xp === lista[i - 1].xp && a.calorias === lista[i - 1].calorias ? lista[i - 1].posicao : i + 1;
  });
  return lista;
}

const totais = (lista) => ({
  participantes: lista.length,
  calorias: lista.reduce((t, a) => t + a.calorias, 0),
  esforco: lista.reduce((t, a) => t + a.esforco, 0),
  xp: lista.reduce((t, a) => t + a.xp, 0),
});

// Fecha as aulas abertas há mais de AULA_MAX_HORAS (celular do personal sem bateria, aba esquecida...).
async function encerrarVencidas(supabase, treinadorId) {
  const limite = new Date(Date.now() - AULA_MAX_HORAS * HORA_MS).toISOString();
  const { data } = await supabase.from('aulas').select('id, iniciada_em').eq('treinador_id', treinadorId).is('encerrada_em', null);
  for (const a of data || []) {
    if (a.iniciada_em < limite) {
      const fim = new Date(new Date(a.iniciada_em).getTime() + AULA_MAX_HORAS * HORA_MS).toISOString();
      await supabase.from('aulas').update({ encerrada_em: fim }).eq('id', a.id).is('encerrada_em', null);
    }
  }
}

// A aula aceita sessões se for do treinador do aluno e estiver aberta ou tiver fechado há pouco.
async function aulaValidaParaSessao(supabase, aulaId, treinadorId) {
  if (typeof aulaId !== 'string' || !/^[\w-]{1,64}$/.test(aulaId)) return null;
  let { data, error } = await supabase.from('aulas').select('id, treinador_id, encerrada_em, meta').eq('id', aulaId).maybeSingle();
  // Se a coluna da meta ainda não existe (migração 0035 por aplicar), a aula continua valendo: sem meta, mas sem perder a sessão.
  if (error) ({ data } = await supabase.from('aulas').select('id, treinador_id, encerrada_em').eq('id', aulaId).maybeSingle());
  if (!data || data.treinador_id !== treinadorId) return null;
  if (data.encerrada_em && Date.now() - new Date(data.encerrada_em).getTime() > GRACA_HORAS * HORA_MS) return null;
  return data;
}

// Aula que existia e foi descartada pelo personal (a linha não existe mais): a sessão que o aluno ainda tentar gravar
// com esse id não deve ser salva, nem como individual.
async function aulaDescartada(supabase, aulaId) {
  if (typeof aulaId !== 'string' || !/^[\w-]{1,64}$/.test(aulaId)) return false;
  const { data } = await supabase.from('aulas').select('id').eq('id', aulaId).maybeSingle();
  return !data;
}

// Visão do aluno: XP total, aulas, pódios e a posição dele em cada aula.
async function perfilCardio(supabase, alunoId) {
  // Todas as sessões do aluno (o XP total precisa de todas; o banco corta em 1000 por consulta).
  const minhas = await lerPaginas(() =>
    supabase
      .from('foco_hr_sessions')
      .select('aula_id, xp, esforco, zonas_seg, duracao_seg, created_at')
      .eq('aluno_id', alunoId)
      .order('created_at', { ascending: false })
  );
  const xpTotal = (minhas || []).reduce((t, s) => t + xpDaLinha(s), 0);
  const aulaIds = [...new Set((minhas || []).map((s) => s.aula_id).filter(Boolean))].slice(0, 30);
  const posicoes = {};
  if (aulaIds.length) {
    // 30 aulas x a turma de cada uma passam de 1000 linhas: lê por páginas para a posição do aluno não sair errada.
    const todas = await lerPaginas(() =>
      supabase.from('foco_hr_sessions').select('aula_id, aluno_id, xp, esforco, calorias, duracao_seg, avg_bpm, max_bpm, zonas_seg').in('aula_id', aulaIds)
    );
    for (const id of aulaIds) {
      const lista = ranking((todas || []).filter((s) => s.aula_id === id));
      const eu = lista.find((a) => a.alunoId === alunoId);
      if (eu) posicoes[id] = { posicao: eu.posicao, participantes: lista.length, xp: eu.xp };
    }
  }
  const comPodio = Object.values(posicoes).filter((p) => p.participantes >= 3);
  return {
    xpTotal,
    aulas: aulaIds.length,
    podios: comPodio.filter((p) => p.posicao <= 3).length,
    vitorias: comPodio.filter((p) => p.posicao === 1).length,
    posicoes,
  };
}

module.exports = { PRESENCA_XP, INTENSA_XP, MEDIDO_XP, MEDIDO_MIN_SEG, AULA_MAX_HORAS, xpDaSessao, xpDaLinha, ranking, totais, encerrarVencidas, aulaValidaParaSessao, aulaDescartada, perfilCardio };
