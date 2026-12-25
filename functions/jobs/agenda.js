// Job a cada 15 minutos:
//  - lembrete do atendimento: o aluno recebe o aviso `antecedencia` minutos antes do horário (padrão 1 hora; o personal
//    escolhe 30 min, 1 h ou 2 h e pode desligar em "Avisos e automações"). Cada atendimento (e cada semana de um
//    atendimento repetido) avisa uma vez só: o registro fica em automacao_envios.
//  - resumo da manhã do personal (7h, Brasília): atendimentos do dia e cobranças que vencem hoje.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { trialVencido } = require('../lib/auth-server');
const { expandirAgenda, hojeBR, somarDias, diaDe } = require('../lib/agenda');
const { regraAtiva, antecedenciaMin } = require('../lib/automacoes');
const { automacaoDoAluno } = require('../lib/regras');
const { modoDoCompromisso } = require('../lib/tipo-aluno');
const { notificarAluno, pushTreinador } = require('../lib/notificar');
const { emLotes, lerPaginas } = require('../lib/atividade');

const MIN_MS = 60 * 1000;
const hhmm = (iso) => new Date(Date.parse(iso) - 3 * 60 * MIN_MS).toISOString().slice(11, 16);
// Como o lembrete chama o que está marcado.
const SEU = { atendimento: 'Seu atendimento', sessao: 'Sua sessão', aula: 'Sua aula', aula_grupo: 'Sua aula', avaliacao: 'Sua avaliação física', evento: 'O evento', outro: 'Seu compromisso' };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

async function lembretes(supabase, treinadores, agora) {
  let enviados = 0;
  const hoje = hojeBR(agora);
  const ate = somarDias(hoje, 1);
  // Todos os personais juntos passam fácil de 1000 atendimentos (corte do banco) e a lista de ids ficaria longa demais: lê em lotes e por páginas.
  const itens = await emLotes(treinadores.map((t) => t.id), (lote) => supabase.from('agenda').select('id, treinador_id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, tipo').in('treinador_id', lote).eq('status', 'agendado'));
  const porTreinador = new Map(treinadores.map((t) => [t.id, t]));
  const comAluno = (itens || []).filter((i) => i.aluno_id);
  // Exceções por aluno (o personal pode desligar este aviso só para alguns) e aulas que o aluno desmarcou ou perdeu.
  const idsAluno = [...new Set(comAluno.map((i) => i.aluno_id))];
  const regrasAluno = new Map();
  const desmarcadas = new Set();
  if (idsAluno.length) {
    const als = await emLotes(idsAluno, (lote) => supabase.from('alunos').select('id, regras, tipo').in('id', lote));
    for (const a of als) regrasAluno.set(a.id, a);
    const fs = await emLotes(idsAluno, (lote) => supabase.from('agenda_faltas').select('agenda_id, ocorrencia').in('aluno_id', lote));
    for (const f of fs) desmarcadas.add(`${f.agenda_id}@${new Date(f.ocorrencia).toISOString()}`);
  }
  for (const o of expandirAgenda(comAluno, hoje, ate)) {
    const it = o.item;
    const t = porTreinador.get(it.treinador_id);
    if (!t || trialVencido(t) || desmarcadas.has(`${it.id}@${new Date(o.quando).toISOString()}`)) continue;
    if (!automacaoDoAluno(regrasAluno.get(it.aluno_id), 'agenda_lembrete', regraAtiva(t.automacoes, 'agenda_lembrete'), t.regras)) continue;
    const falta = Date.parse(o.quando) - agora;
    if (falta <= 0 || falta > antecedenciaMin(t.automacoes) * MIN_MS) continue; // ainda não é hora, ou já passou
    const chave = `${it.id}@${o.quando}`;
    const { data: jaAvisado } = await supabase.from('automacao_envios').select('id').eq('aluno_id', it.aluno_id).eq('regra', 'agenda_lembrete').eq('chave', chave).limit(1);
    if (jaAvisado && jaAvisado.length) continue;
    const { error: e1 } = await supabase.from('automacao_envios').insert({ treinador_id: t.id, aluno_id: it.aluno_id, regra: 'agenda_lembrete', chave });
    if (e1) continue; // já avisado (ou falha ao registrar: melhor não repetir aviso)
    await notificarAluno(supabase, { treinadorId: t.id, alunoId: it.aluno_id, titulo: `${it.titulo} às ${hhmm(o.quando)}`, corpo: `${(modoDoCompromisso((regrasAluno.get(it.aluno_id) || {}).tipo, it.tipo) === 'sessao' ? SEU.sessao : SEU[it.tipo]) || SEU.atendimento} começa em ${Math.max(1, Math.round(falta / MIN_MS))} min. Até já!`, tipo: 'aula', caminho: '/aluno/agenda' });
    enviados += 1;
  }
  return enviados;
}

async function resumoDaManha(supabase, treinadores, agora) {
  const brasilia = new Date(agora - 3 * 60 * MIN_MS);
  if (brasilia.getUTCHours() !== 7 || brasilia.getUTCMinutes() >= 15) return 0;
  const hoje = hojeBR(agora);
  let enviados = 0;
  for (const t of treinadores) {
    if (!t.push_token || trialVencido(t) || !regraAtiva(t.automacoes, 't_resumo_dia')) continue;
    const { data: ja } = await supabase.from('automacao_envios').select('id').eq('treinador_id', t.id).eq('regra', 't_resumo_dia').eq('chave', hoje).limit(1);
    if (ja && ja.length) continue;
    const { data: itens } = await supabase.from('agenda').select('id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, tipo').eq('treinador_id', t.id).eq('status', 'agendado');
    const doDia = expandirAgenda(itens || [], hoje, hoje).sort((a, b) => (a.quando < b.quando ? -1 : 1));
    // Só as cobranças dos alunos deste personal (antes vinha a plataforma inteira, uma vez por personal, e o banco corta em 1000).
    const cobr = await lerPaginas(() => supabase.from('pagamentos').select('id, aluno_id, status, data, alunos!inner(treinador_id)').eq('alunos.treinador_id', t.id).eq('status', 'pendente').eq('data', hoje));
    const vencem = cobr.length;
    if (!doDia.length && !vencem) continue;
    const partes = [];
    const compromissos = doDia.filter((o) => o.item.tipo !== 'evento');
    const eventos = doDia.filter((o) => o.item.tipo === 'evento');
    if (compromissos.length) partes.push(`${plural(compromissos.length, 'atendimento', 'atendimentos')} (primeiro às ${hhmm(compromissos[0].quando)})`);
    if (eventos.length) partes.push(`${plural(eventos.length, 'evento', 'eventos')} (${eventos.map((o) => `${o.item.titulo} às ${hhmm(o.quando)}`).join(', ')})`);
    if (vencem) partes.push(`${plural(vencem, 'cobrança vence', 'cobranças vencem')} hoje`);
    const { error } = await supabase.from('automacao_envios').insert({ treinador_id: t.id, aluno_id: null, regra: 't_resumo_dia', chave: hoje });
    if (error) continue;
    await pushTreinador(supabase, t.id, { titulo: 'Seu dia', corpo: partes.join(' · '), caminho: '/treinador/agenda' });
    enviados += 1;
  }
  return enviados;
}

async function rodarAgenda({ agora = Date.now() } = {}) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { lembretes: 0, resumos: 0, motivo: 'Supabase não configurado' };
  const treinadores = await lerPaginas(() => supabase.from('treinadores').select('id, nome, plano, trial_termina_em, plano_ate, mensalidade, push_token, automacoes, regras'));
  if (!(treinadores || []).length) return { lembretes: 0, resumos: 0 };
  return { lembretes: await lembretes(supabase, treinadores, agora), resumos: await resumoDaManha(supabase, treinadores, agora) };
}

module.exports = { rodarAgenda };
