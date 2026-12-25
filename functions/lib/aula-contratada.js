// Aula contratada: o que dá ao aluno de consultoria ou avulso o direito de ter presença, falta e reposição (a lógica presencial só vale
// para a aula que ele comprou). Uma aula está contratada no dia quando existe: uma aula avulsa marcada na agenda para aquele dia, uma
// aula avulsa vendida com a data do dia, ou um pacote aberto (com saldo e dentro da validade). Também calcula os alertas de saldo.

const { emLotes } = require('./atividade');
const { expandirAgenda, diasEntre } = require('./agenda');
const { saldoDosPacotes, diasDeAula } = require('./vendas');

const CAMPOS_VENDA = 'id, aluno_id, tipo, titulo, quantidade, data, validade_em, status, ajuste_aulas, created_at';

// Aula avulsa marcada na agenda do aluno para esse dia (série ou uma vez).
async function aulaNaAgenda(supabase, treinadorId, alunoId, dia) {
  const { data, error } = await supabase.from('agenda').select('id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, tipo').eq('treinador_id', treinadorId).eq('aluno_id', alunoId).eq('tipo', 'aula').eq('status', 'agendado');
  if (error) throw error;
  return expandirAgenda(data || [], dia, dia).length > 0;
}

// { contratada, motivo }. `motivo` diz o que valeu: 'agenda' | 'venda' | 'pacote' | null.
async function aulaContratadaNoDia(supabase, { treinadorId, alunoId, dia }) {
  if (await aulaNaAgenda(supabase, treinadorId, alunoId, dia)) return { contratada: true, motivo: 'agenda' };
  const { data: vendas, error } = await supabase.from('vendas_avulsas').select(CAMPOS_VENDA).eq('treinador_id', treinadorId).eq('aluno_id', alunoId).in('tipo', ['aula', 'pacote']);
  if (error) throw error;
  const lista = vendas || [];
  if (lista.some((v) => v.tipo === 'aula' && String(v.data).slice(0, 10) === dia)) return { contratada: true, motivo: 'venda' };
  const pacotes = lista.filter((v) => v.tipo === 'pacote' && String(v.data).slice(0, 10) <= dia);
  if (pacotes.length) {
    const desde = pacotes.reduce((m, p) => (String(p.data).slice(0, 10) < m ? String(p.data).slice(0, 10) : m), dia);
    const dias = (await diasDeAula(supabase, [alunoId], desde))[alunoId] || [];
    // O dia que está sendo marcado ainda não conta: o pacote precisa ter saldo ANTES dele.
    const saldos = saldoDosPacotes(pacotes.map((p) => ({ ...p, data: String(p.data).slice(0, 10), validade_em: p.validade_em ? String(p.validade_em).slice(0, 10) : null })), dias.filter((d) => d !== dia), dia);
    if (Object.values(saldos).some((s) => s.saldo > 0 && s.situacao === 'aberto')) return { contratada: true, motivo: 'pacote' };
  }
  return { contratada: false, motivo: null };
}

// Saldo de aulas dos alunos (só os que têm pacote): { saldo, venceEm (dias até o pacote mais próximo de vencer, ou null), acabouHa (dias desde o último pacote que acabou, ou null) }.
async function saldosDosAlunos(supabase, { treinadorId, alunoIds, hoje }) {
  const resultado = new Map();
  if (!alunoIds.length) return resultado;
  const vendas = await emLotes(alunoIds, (lote) => supabase.from('vendas_avulsas').select(CAMPOS_VENDA).eq('treinador_id', treinadorId).eq('tipo', 'pacote').in('aluno_id', lote));
  const porAluno = new Map();
  for (const v of vendas) {
    const lista = porAluno.get(v.aluno_id) || [];
    lista.push({ ...v, data: String(v.data).slice(0, 10), validade_em: v.validade_em ? String(v.validade_em).slice(0, 10) : null });
    porAluno.set(v.aluno_id, lista);
  }
  if (!porAluno.size) return resultado;
  const desde = vendas.reduce((m, v) => (String(v.data).slice(0, 10) < m ? String(v.data).slice(0, 10) : m), hoje);
  const dias = await diasDeAula(supabase, [...porAluno.keys()], desde);
  for (const [id, pacotes] of porAluno) {
    const s = saldoDosPacotes(pacotes, dias[id] || [], hoje);
    const abertos = pacotes.filter((p) => s[p.id].situacao === 'aberto');
    const saldo = abertos.reduce((t, p) => t + s[p.id].saldo, 0);
    const venc = abertos.filter((p) => p.validade_em).map((p) => diasEntre(hoje, p.validade_em));
    const ultimoDia = (dias[id] || []).slice(-1)[0] || null;
    const fechados = pacotes.filter((p) => s[p.id].situacao !== 'aberto');
    const fim = fechados.map((p) => (s[p.id].situacao === 'vencido' && p.validade_em ? p.validade_em : ultimoDia)).filter(Boolean).sort().slice(-1)[0] || null;
    resultado.set(id, { saldo, venceEm: venc.length ? Math.min(...venc) : null, acabouHa: !abertos.length && fim ? diasEntre(fim, hoje) : null });
  }
  return resultado;
}

// Quem (dos alunos dados) tem aula contratada hoje, em lote: aula avulsa na agenda, aula vendida para hoje ou pacote com saldo.
// Devolve { comAula: Set de alunoId, saldos: Map de alunoId -> { saldo, venceEm, acabouHa } } (saldos só de quem comprou pacote).
async function aulasDeHoje(supabase, { treinadorId, alunoIds, hoje }) {
  const comAula = new Set();
  if (!alunoIds.length) return { comAula, saldos: new Map() };
  const [agendados, vendidas, saldos] = await Promise.all([
    emLotes(alunoIds, (lote) => supabase.from('agenda').select('id, aluno_id, titulo, inicio, duracao_min, repete, ate, status, tipo').eq('treinador_id', treinadorId).eq('tipo', 'aula').eq('status', 'agendado').in('aluno_id', lote)),
    emLotes(alunoIds, (lote) => supabase.from('vendas_avulsas').select('aluno_id, data').eq('treinador_id', treinadorId).eq('tipo', 'aula').eq('data', hoje).in('aluno_id', lote)),
    saldosDosAlunos(supabase, { treinadorId, alunoIds, hoje }),
  ]);
  for (const item of agendados) if (expandirAgenda([item], hoje, hoje).length) comAula.add(item.aluno_id);
  for (const v of vendidas) comAula.add(v.aluno_id);
  for (const [id, s] of saldos) if (s.saldo > 0) comAula.add(id);
  return { comAula, saldos };
}

const SALDO_BAIXO = 1; // aulas
const VENCE_EM_DIAS = 7;
const JANELA_ACABOU_DIAS = 30;

// O alerta de saldo, ou null quando não há o que dizer. `info` vem de saldosDosAlunos.
function alertaDeSaldo(info) {
  if (!info) return null;
  if (info.saldo > 0 && (info.saldo <= SALDO_BAIXO || (info.venceEm !== null && info.venceEm <= VENCE_EM_DIAS))) {
    return { situacao: 'acabando', saldo: info.saldo, dias: info.venceEm };
  }
  if (info.saldo === 0 && info.acabouHa !== null && info.acabouHa >= 0 && info.acabouHa <= JANELA_ACABOU_DIAS) {
    return { situacao: 'acabou', saldo: 0, dias: info.acabouHa };
  }
  return null;
}

module.exports = { aulaNaAgenda, aulaContratadaNoDia, aulasDeHoje, saldosDosAlunos, alertaDeSaldo, SALDO_BAIXO, VENCE_EM_DIAS, JANELA_ACABOU_DIAS };
