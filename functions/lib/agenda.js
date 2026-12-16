// Agenda e presença: tudo que acontece com os alunos, reunido por dia.
//  - presencasDoDia: quem treinou no dia (marcado pelo personal OU puxado sozinho do treino, cardio, aula e atendimento).
//  - eventosDoPeriodo: o calendário (treinos, cardio, avaliações, cobranças, relatórios, correções, recados, aulas,
//    presenças e atendimentos agendados), cada um com a tela de destino.
// O dia é o de Brasília (UTC-3, sem horário de verão).

const { emLotes } = require('./atividade');
const { estadoDaFalta } = require('./faltas');

const { FUSO_MS, hojeBR } = require('./tempo');
const DIA_MS = 24 * 60 * 60 * 1000;
const LIMITE_LINHAS = 1500;

const dataValida = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
const diaDe = (iso) => new Date(Date.parse(iso) - FUSO_MS).toISOString().slice(0, 10);
const inicioDoDia = (dia) => new Date(Date.parse(`${dia}T00:00:00Z`) + FUSO_MS).toISOString();
const somarDias = (dia, n) => new Date(Date.parse(`${dia}T00:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);
const diasEntre = (de, ate) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / DIA_MS);

// ---------------- presença ----------------

const ORDEM_ORIGEM = ['atendimento', 'treino', 'aula', 'cardio', 'chegada', 'manual'];

// Retorna { [alunoId]: { origem, origens[], manual, quando } } só de quem esteve presente no dia.
async function presencasDoDia(supabase, treinadorId, dia, alunoIds) {
  const ini = inicioDoDia(dia);
  const fim = inicioDoDia(somarDias(dia, 1));
  const achados = {};
  const marcar = (alunoId, origem, quando) => {
    if (!alunoId) return;
    const p = achados[alunoId] || (achados[alunoId] = { origens: new Set(), quando: null });
    p.origens.add(origem);
    if (quando && (!p.quando || quando < p.quando)) p.quando = quando;
  };

  const [sessoes, registros, cardio, manuais] = await Promise.all([
    emLotes(alunoIds, (lote) => supabase.from('treino_sessoes').select('aluno_id, iniciada_em, registrada_por').in('aluno_id', lote).gte('iniciada_em', ini).lt('iniciada_em', fim)),
    emLotes(alunoIds, (lote) => supabase.from('treino_registros').select('aluno_id, created_at').in('aluno_id', lote).gte('created_at', ini).lt('created_at', fim)),
    emLotes(alunoIds, (lote) => supabase.from('foco_hr_sessions').select('aluno_id, created_at, aula_id, treino_sessao_id').in('aluno_id', lote).gte('created_at', ini).lt('created_at', fim)),
    supabase.from('presencas').select('aluno_id, created_at, origem').eq('treinador_id', treinadorId).eq('dia', dia),
  ]);
  if (manuais.error) throw manuais.error;
  for (const s of sessoes) marcar(s.aluno_id, s.registrada_por === 'treinador' ? 'atendimento' : 'treino', s.iniciada_em);
  for (const r of registros) marcar(r.aluno_id, 'treino', r.created_at);
  // Bracelete ligado a um treino faz parte dele (conta uma coisa só): não vira presença de cardio à parte.
  for (const c of cardio) if (!c.treino_sessao_id) marcar(c.aluno_id, c.aula_id ? 'aula' : 'cardio', c.created_at);
  const meus = new Set(alunoIds);
  for (const m of manuais.data || []) if (meus.has(m.aluno_id)) marcar(m.aluno_id, m.origem === 'aluno' ? 'chegada' : 'manual', m.created_at);

  const saida = {};
  for (const [id, p] of Object.entries(achados)) {
    const origens = ORDEM_ORIGEM.filter((o) => p.origens.has(o));
    // `manual`: existe uma linha em presencas (marcada pelo personal ou pelo aluno) que o personal pode desmarcar.
    saida[id] = { origem: origens[0], origens, manual: p.origens.has('manual') || p.origens.has('chegada'), quando: p.quando };
  }
  return saida;
}

// ---------------- calendário ----------------

const DESTINO = {
  treinador: {
    treino: (e) => `/treinador/alunos/${e.alunoId}?aba=treino`,
    cardio: (e) => `/treinador/alunos/${e.alunoId}?aba=cardio`,
    avaliacao: (e) => `/treinador/alunos/${e.alunoId}?aba=avaliacoes`,
    pagamento: () => '/treinador/financeiro',
    relatorio: (e) => `/treinador/alunos/${e.alunoId}/relatorio`,
    correcao: () => '/treinador/videos',
    recado: () => '/treinador/recados',
    aula: () => '/treinador/cardio',
    presenca: (e) => `/treinador/alunos/${e.alunoId}`,
    agendado: (e) => (e.categoria === 'aula_grupo' ? '/treinador/cardio' : e.categoria === 'avaliacao' && e.alunoId ? `/treinador/alunos/${e.alunoId}?aba=avaliacoes` : e.alunoId ? `/treinador/atendimento/${e.alunoId}` : '/treinador/agenda'),
    evento: () => '/treinador/agenda',
  },
  aluno: {
    treino: () => '/aluno/treino',
    cardio: () => '/aluno/cardio',
    avaliacao: () => '/aluno/avaliacao?aba=avaliacoes',
    pagamento: () => '/aluno/pagamentos',
    relatorio: () => '/aluno/avaliacao',
    correcao: () => '/aluno/treino',
    recado: () => '/aluno',
    aula: () => '/aluno/cardio',
    presenca: () => '/aluno/agenda',
    agendado: (e) => (e.categoria === 'aula_grupo' ? '/aluno/cardio' : e.categoria === 'avaliacao' ? '/aluno/avaliacao?aba=avaliacoes' : '/aluno/agenda'),
    evento: () => '/aluno/agenda',
  },
};

// Itens da agenda dentro do período; os repetidos toda semana viram uma ocorrência por semana.
function expandirAgenda(itens, de, ate) {
  const ini = Date.parse(inicioDoDia(de));
  const fim = Date.parse(inicioDoDia(somarDias(ate, 1)));
  const saida = [];
  for (const it of itens) {
    const base = Date.parse(it.inicio);
    if (Number.isNaN(base)) continue;
    if (it.repete !== 'semanal') {
      if (base >= ini && base < fim) saida.push({ item: it, quando: new Date(base).toISOString(), serie: false });
      continue;
    }
    const limite = it.ate ? Date.parse(inicioDoDia(somarDias(it.ate, 1))) : Infinity;
    const semana = 7 * DIA_MS;
    let k = base >= ini ? 0 : Math.ceil((ini - base) / semana);
    for (let n = 0; n < 20; n += 1, k += 1) {
      const t = base + k * semana;
      if (t >= fim || t >= limite) break;
      saida.push({ item: it, quando: new Date(t).toISOString(), serie: true });
    }
  }
  return saida;
}

const minutos = (seg) => (seg ? `${Math.max(1, Math.round(seg / 60))} min` : null);

// papel: 'treinador' (todos os alunos dele, ou um só em `alunoId`) | 'aluno' (só o próprio).
async function eventosDoPeriodo(supabase, { papel, treinadorId, alunoId = null, de, ate }) {
  const ini = inicioDoDia(de);
  const fim = inicioDoDia(somarDias(ate, 1));
  const diaFim = somarDias(ate, 1);

  let alunos;
  if (papel === 'treinador') {
    let q = supabase.from('alunos').select('id, nome, foto_url, treinador_id').eq('treinador_id', treinadorId);
    if (alunoId) q = q.eq('id', alunoId);
    const r = await q;
    if (r.error) throw r.error;
    alunos = r.data || [];
  } else {
    const r = await supabase.from('alunos').select('id, nome, foto_url, treinador_id').eq('id', alunoId);
    if (r.error) throw r.error;
    alunos = r.data || [];
  }
  const ids = alunos.map((a) => a.id);
  const treinadorDe = papel === 'treinador' ? treinadorId : alunos[0]?.treinador_id || null;
  const quem = Object.fromEntries(alunos.map((a) => [a.id, { nome: a.nome, fotoUrl: a.foto_url || null }]));
  const eventos = [];
  const destinos = DESTINO[papel];
  const juntar = (tipo, id, quando, alunoDe, titulo, detalhe, extra = {}) => {
    if (!quando) return;
    const e = { id: `${tipo}:${id}`, tipo, quando, dia: extra.dia || diaDe(quando), alunoId: alunoDe || null, nome: alunoDe ? quem[alunoDe]?.nome || null : null, fotoUrl: alunoDe ? quem[alunoDe]?.fotoUrl || null : null, titulo, detalhe: detalhe || null, ...extra };
    e.destino = destinos[tipo](e);
    delete e.serie;
    eventos.push(e);
  };

  const [sessoes, cardio, avaliacoes, pagamentos, periodos, videos, manuais, agendaR, aulasR, recadosR, faltasR, paraTodosR] = await Promise.all([
    emLotes(ids, (l) => supabase.from('treino_sessoes').select('id, aluno_id, titulo, iniciada_em, status, series_feitas, series_previstas, duracao_seg, registrada_por').in('aluno_id', l).gte('iniciada_em', ini).lt('iniciada_em', fim).order('iniciada_em', { ascending: true }).limit(LIMITE_LINHAS)),
    emLotes(ids, (l) => supabase.from('foco_hr_sessions').select('id, aluno_id, modo, created_at, duracao_seg, avg_bpm, aula_id, treino_sessao_id').in('aluno_id', l).gte('created_at', ini).lt('created_at', fim).limit(LIMITE_LINHAS)),
    emLotes(ids, (l) => supabase.from('avaliacoes').select('id, aluno_id, tipo, data, nome_modelo').in('aluno_id', l).gte('data', de).lt('data', diaFim).limit(LIMITE_LINHAS)),
    emLotes(ids, (l) => supabase.from('pagamentos').select('id, aluno_id, referencia, status, data, valor, pago_em').in('aluno_id', l).gte('data', de).lt('data', diaFim).limit(LIMITE_LINHAS)),
    emLotes(ids, (l) => supabase.from('periodos').select('id, aluno_id, label, created_at, origem').in('aluno_id', l).neq('origem', 'aluno').gte('created_at', ini).lt('created_at', fim).limit(LIMITE_LINHAS)),
    emLotes(ids, (l) => supabase.from('revisoes_video').select('id, aluno_id, exercicio_nome, status, enviado_em').in('aluno_id', l).gte('enviado_em', ini).lt('enviado_em', fim).limit(LIMITE_LINHAS)),
    papel === 'treinador' && !alunoId
      ? supabase.from('presencas').select('id, aluno_id, dia, created_at, origem').eq('treinador_id', treinadorId).gte('dia', de).lt('dia', diaFim)
      : supabase.from('presencas').select('id, aluno_id, dia, created_at, origem').eq('aluno_id', alunoId).gte('dia', de).lt('dia', diaFim),
    papel === 'treinador' && !alunoId
      ? supabase.from('agenda').select('id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, obs, tipo, local, para_todos, vagas').eq('treinador_id', treinadorId).neq('status', 'cancelado')
      : supabase.from('agenda').select('id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, obs, tipo, local, para_todos, vagas').eq('aluno_id', alunoId).neq('status', 'cancelado'),
    papel === 'treinador' && !alunoId ? supabase.from('aulas').select('id, titulo, iniciada_em, encerrada_em').eq('treinador_id', treinadorId).gte('iniciada_em', ini).lt('iniciada_em', fim) : Promise.resolve({ data: [] }),
    papel === 'treinador'
      ? supabase.from('recados_video').select('id, aluno_id, titulo, created_at').eq('treinador_id', treinadorId).gte('created_at', ini).lt('created_at', fim)
      : supabase.from('recados_video').select('id, aluno_id, titulo, created_at').eq('treinador_id', treinadorId).gte('created_at', ini).lt('created_at', fim),
    // Aulas desmarcadas ou perdidas no período (falta e reposição).
    papel === 'treinador' && !alunoId
      ? supabase.from('agenda_faltas').select('id, agenda_id, ocorrencia, tipo, reposicao_ate, reposicao_agenda_id, dispensada').eq('treinador_id', treinadorId).gte('ocorrencia', ini).lt('ocorrencia', fim)
      : supabase.from('agenda_faltas').select('id, agenda_id, ocorrencia, tipo, reposicao_ate, reposicao_agenda_id, dispensada').eq('aluno_id', alunoId).gte('ocorrencia', ini).lt('ocorrencia', fim),
    // O que vale para todos os alunos do personal (eventos, aulas em grupo): entra na agenda de cada aluno, e na de um aluno só visto pelo personal.
    papel === 'treinador' && !alunoId
      ? Promise.resolve({ data: [] })
      : supabase.from('agenda').select('id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, obs, tipo, local, para_todos, vagas').eq('treinador_id', treinadorDe).eq('para_todos', true).neq('status', 'cancelado'),
  ]);
  for (const r of [manuais, agendaR, aulasR, recadosR, faltasR, paraTodosR]) if (r.error) throw r.error;
  const faltaDe = new Map((faltasR.data || []).map((f) => [`${f.agenda_id}@${new Date(f.ocorrencia).toISOString()}`, f]));

  for (const s of sessoes) {
    const partes = [s.series_previstas ? `${s.series_feitas}/${s.series_previstas} séries` : null, minutos(s.duracao_seg), s.registrada_por === 'treinador' ? 'com o personal' : null].filter(Boolean);
    juntar('treino', s.id, s.iniciada_em, s.aluno_id, s.titulo || 'Treino', partes.join(' · ') + (s.status === 'parcial' ? ' · parcial' : ''));
  }
  for (const c of cardio) {
    if (c.treino_sessao_id) continue; // as métricas do bracelete já aparecem dentro do treino
    const partes = [minutos(c.duracao_seg), c.avg_bpm ? `média ${c.avg_bpm} bpm` : null].filter(Boolean);
    juntar('cardio', c.id, c.created_at, c.aluno_id, c.aula_id ? 'Aula ao vivo' : 'Cardio', partes.join(' · '));
  }
  const diasComAvaliacao = new Set();
  for (const a of avaliacoes) {
    diasComAvaliacao.add(`${a.aluno_id}:${a.data}`);
    juntar('avaliacao', a.id, `${String(a.data).slice(0, 10)}T12:00:00-03:00`, a.aluno_id, 'Avaliação', a.nome_modelo || a.tipo || null, { dia: String(a.data).slice(0, 10) });
  }
  for (const p of periodos) {
    if (diasComAvaliacao.has(`${p.aluno_id}:${diaDe(p.created_at)}`)) continue; // o registro de uma avaliação já aparece como avaliação
    juntar('relatorio', p.id, p.created_at, p.aluno_id, 'Relatório', p.label || null);
  }
  for (const g of pagamentos) {
    const hoje = hojeBR();
    const dia = String(g.data).slice(0, 10);
    const estado = g.status === 'pago' ? 'pago' : dia < hoje ? 'em atraso' : 'a vencer';
    const valor = g.valor ? ` · ${(g.valor / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : '';
    juntar('pagamento', g.id, `${dia}T09:00:00-03:00`, g.aluno_id, g.status === 'pago' ? 'Mensalidade paga' : 'Mensalidade', `${g.referencia ? `${g.referencia} · ` : ''}${estado}${valor}`, { dia, estado });
  }
  for (const v of videos) juntar('correcao', v.id, v.enviado_em, v.aluno_id, 'Vídeo para correção', v.exercicio_nome || null);
  for (const m of manuais.data || []) juntar('presenca', m.id, `${m.dia}T12:00:00-03:00`, m.aluno_id, m.origem === 'aluno' ? 'Chegou para o treino' : 'Presença marcada', null, { dia: m.dia });
  for (const a of aulasR.data || []) juntar('aula', a.id, a.iniciada_em, null, a.titulo || 'Aula ao vivo', a.encerrada_em ? null : 'em andamento');
  for (const r of recadosR.data || []) {
    // O aluno vê os recados dele e os feitos para todos; o calendário de um aluno só (visto pelo personal) mostra só os dele.
    const paraTodos = !r.aluno_id;
    if (alunoId && !paraTodos && r.aluno_id !== alunoId) continue;
    if (alunoId && paraTodos && papel === 'treinador') continue;
    juntar('recado', r.id, r.created_at, r.aluno_id, 'Recado em vídeo', r.titulo || null);
  }
  const jaNaAgenda = new Set((agendaR.data || []).map((i) => i.id));
  const itensDaAgenda = [...(agendaR.data || []), ...(paraTodosR.data || []).filter((i) => !jaNaAgenda.has(i.id))];
  for (const o of expandirAgenda(itensDaAgenda, de, ate)) {
    const it = o.item;
    const f = faltaDe.get(`${it.id}@${new Date(o.quando).toISOString()}`);
    const estadoFalta = f ? estadoDaFalta(f, hojeBR()) : null;
    const marca = f ? (f.tipo === 'avisada' ? 'desmarcou' : 'faltou') : null;
    const detalhe = [marca === 'desmarcou' ? 'aluno desmarcou' : marca === 'faltou' ? 'faltou' : null, estadoFalta === 'aberta' ? `repor até ${String(f.reposicao_ate).slice(8, 10)}/${String(f.reposicao_ate).slice(5, 7)}` : estadoFalta === 'reposta' ? 'já reposta' : null, it.repete === 'semanal' ? 'toda semana' : null, it.obs].filter(Boolean).join(' · ');
    const categoria = it.tipo || 'atendimento';
    juntar(categoria === 'evento' ? 'evento' : 'agendado', `${it.id}@${o.quando}`, o.quando, it.aluno_id && quem[it.aluno_id] ? it.aluno_id : null, it.titulo, [detalhe, it.local].filter(Boolean).join(' · ') || null, { agendaId: it.id, duracaoMin: it.duracao_min, repete: it.repete, status: it.status, categoria, local: it.local || null, obs: it.obs || null, paraTodos: !!it.para_todos, vagas: it.vagas || null, ...(f ? { falta: { id: f.id, marca, estado: estadoFalta, reposicaoAte: f.reposicao_ate ? String(f.reposicao_ate).slice(0, 10) : null } } : {}) });
  }

  eventos.sort((a, b) => (a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0));
  return eventos;
}

// O que o personal pode marcar na agenda. Cada tipo diz se pede aluno ('sim' obrigatório, 'opcional') e se pode valer para todos.
const TIPOS_AGENDA = {
  atendimento: { rotulo: 'Atendimento', aluno: 'opcional', paraTodos: false },
  aula: { rotulo: 'Aula avulsa', aluno: 'opcional', paraTodos: false },
  aula_grupo: { rotulo: 'Aula em grupo', aluno: 'opcional', paraTodos: true },
  avaliacao: { rotulo: 'Avaliação física', aluno: 'sim', paraTodos: false },
  evento: { rotulo: 'Evento', aluno: 'opcional', paraTodos: true },
  outro: { rotulo: 'Compromisso', aluno: 'opcional', paraTodos: true },
};

// Só os eventos que vêm pela frente (tela de início do personal e do aluno): bem mais leve que o calendário completo.
// papel 'treinador': todos os eventos dele · 'aluno': os do próprio aluno e os feitos para todos.
async function proximosEventos(supabase, { papel, treinadorId, alunoId = null, de, ate }) {
  const colunas = 'id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, obs, tipo, local, para_todos, vagas';
  let itens = [];
  let quem = {};
  if (papel === 'treinador') {
    const r = await supabase.from('agenda').select(colunas).eq('treinador_id', treinadorId).eq('tipo', 'evento').neq('status', 'cancelado');
    if (r.error) throw r.error;
    itens = r.data || [];
    const ids = [...new Set(itens.map((i) => i.aluno_id).filter(Boolean))];
    if (ids.length) {
      const nomes = await supabase.from('alunos').select('id, nome').in('id', ids);
      if (nomes.error) throw nomes.error;
      quem = Object.fromEntries((nomes.data || []).map((a) => [a.id, a.nome]));
    }
  } else {
    const al = await supabase.from('alunos').select('id, treinador_id').eq('id', alunoId).maybeSingle();
    if (al.error) throw al.error;
    if (!al.data) return [];
    const [meus, todos] = await Promise.all([
      supabase.from('agenda').select(colunas).eq('aluno_id', alunoId).eq('tipo', 'evento').neq('status', 'cancelado'),
      supabase.from('agenda').select(colunas).eq('treinador_id', al.data.treinador_id).eq('tipo', 'evento').eq('para_todos', true).neq('status', 'cancelado'),
    ]);
    if (meus.error) throw meus.error;
    if (todos.error) throw todos.error;
    const vistos = new Set();
    itens = [...(meus.data || []), ...(todos.data || [])].filter((i) => (vistos.has(i.id) ? false : vistos.add(i.id)));
  }
  const destino = papel === 'treinador' ? '/treinador/agenda' : '/aluno/agenda';
  return expandirAgenda(itens, de, ate)
    .map(({ item: it, quando }) => ({
      id: `evento:${it.id}@${quando}`,
      tipo: 'evento',
      quando,
      dia: diaDe(quando),
      alunoId: it.aluno_id || null,
      nome: it.aluno_id ? quem[it.aluno_id] || null : null,
      titulo: it.titulo,
      detalhe: it.local || null,
      local: it.local || null,
      obs: it.obs || null,
      agendaId: it.id,
      duracaoMin: it.duracao_min,
      repete: it.repete,
      categoria: 'evento',
      paraTodos: !!it.para_todos,
      vagas: it.vagas || null,
      destino,
    }))
    .sort((a, b) => (a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0));
}

module.exports = { dataValida, hojeBR, diaDe, inicioDoDia, somarDias, diasEntre, presencasDoDia, eventosDoPeriodo, expandirAgenda, proximosEventos, TIPOS_AGENDA };
