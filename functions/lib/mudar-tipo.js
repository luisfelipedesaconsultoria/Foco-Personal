// Mudança do tipo do aluno (presencial, consultoria, avulso): o personal reclassifica um aluno ou vários de uma vez.
// Nada se perde: o histórico de tipos fica em aluno_tipo_historico, as presenças, faltas, vendas e treinos continuam como estavam,
// e a agenda fixa do presencial (gerada pela rotina) sai quando o aluno deixa de ser presencial e volta se ele voltar.

const { tipoValido, ROTULOS } = require('./tipo-aluno');
const { sincronizarRotina } = require('./rotina');

const LOTE_MAX = 200;
const ORIGENS = ['cadastro', 'personal', 'lote', 'sistema'];

const motivoLimpo = (m) => {
  const t = String(m == null ? '' : m).replace(/\s+/g, ' ').trim().slice(0, 200);
  return t || null;
};

// Grava uma linha no histórico (erro aqui não derruba a mudança: o tipo já foi trocado).
async function registrarTipo(supabase, { treinadorId, alunoId, anterior = null, novo, origem = 'personal', motivo = null }) {
  const { error } = await supabase.from('aluno_tipo_historico').insert({
    treinador_id: treinadorId,
    aluno_id: alunoId,
    tipo_anterior: tipoValido(anterior) ? anterior : null,
    tipo_novo: novo,
    origem: ORIGENS.includes(origem) ? origem : 'personal',
    motivo: motivoLimpo(motivo),
  });
  if (error) console.warn('Histórico de tipo não gravado:', error.message);
}

// Muda o tipo de um ou mais alunos do personal. `alunoIds` é validado contra o dono. Devolve { alterados, iguais, naoEncontrados }.
async function mudarTipo(supabase, { treinadorId, alunoIds, tipo, motivo = null, origem = null }) {
  if (!tipoValido(tipo)) return { erro: 'Tipo de aluno inválido.' };
  const ids = [...new Set((Array.isArray(alunoIds) ? alunoIds : []).map(String))];
  if (!ids.length) return { erro: 'Escolha ao menos um aluno.' };
  if (ids.length > LOTE_MAX) return { erro: `Reclassifique no máximo ${LOTE_MAX} alunos por vez.` };
  const { data: alunos, error } = await supabase.from('alunos').select('id, nome, tipo, rotina').eq('treinador_id', treinadorId).in('id', ids);
  if (error) throw error;
  const achados = new Map((alunos || []).map((a) => [a.id, a]));
  const resultado = { alterados: [], iguais: [], naoEncontrados: ids.filter((id) => !achados.has(id)) };
  const lote = ids.length > 1;
  for (const a of alunos || []) {
    if (a.tipo === tipo) {
      resultado.iguais.push(a.id);
      continue;
    }
    // Quem vira presencial com uma rotina sem horário (era online) precisa de horário: o personal ajusta na ficha.
    const semHorario = tipo === 'presencial' && (Array.isArray(a.rotina) ? a.rotina : []).some((r) => !r.hora);
    const { error: e1 } = await supabase.from('alunos').update({ tipo }).eq('id', a.id).eq('treinador_id', treinadorId);
    if (e1) throw e1;
    await registrarTipo(supabase, { treinadorId, alunoId: a.id, anterior: a.tipo, novo: tipo, origem: origem || (lote ? 'lote' : 'personal'), motivo });
    await sincronizarRotina(supabase, { treinadorId, alunoId: a.id, nome: a.nome, tipo, rotina: Array.isArray(a.rotina) ? a.rotina : [] }).catch((err) => console.warn('Rotina não sincronizada:', err.message));
    resultado.alterados.push({ id: a.id, nome: a.nome, de: a.tipo, para: tipo, semHorario });
  }
  return resultado;
}

// Linha do tempo de um aluno, da mais nova para a mais antiga.
async function historicoDeTipos(supabase, { treinadorId, alunoId }) {
  const { data, error } = await supabase.from('aluno_tipo_historico').select('tipo_anterior, tipo_novo, origem, motivo, em').eq('treinador_id', treinadorId).eq('aluno_id', alunoId).order('em', { ascending: false }).limit(50);
  if (error) throw error;
  return (data || []).map((h) => ({ de: h.tipo_anterior, para: h.tipo_novo, deRotulo: h.tipo_anterior ? ROTULOS[h.tipo_anterior] : null, paraRotulo: ROTULOS[h.tipo_novo], origem: h.origem, motivo: h.motivo || null, em: h.em }));
}

module.exports = { LOTE_MAX, registrarTipo, mudarTipo, historicoDeTipos };
