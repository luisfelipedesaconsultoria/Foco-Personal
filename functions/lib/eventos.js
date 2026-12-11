// Eventos do funil (convite, primeiro acesso, primeiro treino, cobrança paga...), gravados na
// tabela `eventos`. Nunca atrapalha a ação principal: qualquer falha só vai para o log.
//
// registrarEvento(supabase, 'primeiro_treino', { treinadorId, alunoId, unico: true })
//   unico: grava só uma vez por aluno (ou por treinador, quando não há aluno).

const TIPOS = new Set([
  'treinador_cadastrado',
  'treinador_convidado',
  'convite_aluno_enviado',
  'aluno_cadastrado_sozinho',
  'primeiro_acesso_aluno',
  'treino_atribuido',
  'primeiro_treino',
  'cobranca_criada',
  'cobranca_paga',
  'recado_publicado',
  'conta_excluida',
  'dados_exportados',
  'avaliacao_registrada',
]);

async function registrarEvento(supabase, tipo, { treinadorId = null, alunoId = null, unico = false } = {}) {
  try {
    if (!TIPOS.has(tipo)) return;
    if (unico) {
      let q = supabase.from('eventos').select('id').eq('tipo', tipo).limit(1);
      if (alunoId) q = q.eq('aluno_id', alunoId);
      else if (treinadorId) q = q.eq('treinador_id', treinadorId);
      const { data } = await q;
      if (data && data.length) return;
    }
    const { error } = await supabase.from('eventos').insert({ tipo, treinador_id: treinadorId, aluno_id: alunoId });
    if (error) console.warn('Evento não gravado:', tipo, error.message);
  } catch (err) {
    console.warn('Evento não gravado:', tipo, err.message);
  }
}

// Funil do administrador: quantas pessoas chegaram em cada etapa (todas as datas e nos últimos 30 dias).
const ETAPAS = [
  ['treinador_cadastrado', 'Treinadores que se cadastraram sozinhos'],
  ['treinador_convidado', 'Treinadores convidados'],
  ['convite_aluno_enviado', 'Convites de aluno enviados'],
  ['primeiro_acesso_aluno', 'Alunos que entraram'],
  ['treino_atribuido', 'Treinos atribuídos'],
  ['primeiro_treino', 'Alunos que fizeram o 1º treino'],
  ['cobranca_criada', 'Cobranças criadas'],
  ['cobranca_paga', 'Cobranças pagas'],
];

async function funil(supabase) {
  const desde = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const etapas = [];
  for (const [tipo, rotulo] of ETAPAS) {
    const [todos, recentes] = await Promise.all([
      supabase.from('eventos').select('id', { count: 'exact', head: true }).eq('tipo', tipo),
      supabase.from('eventos').select('id', { count: 'exact', head: true }).eq('tipo', tipo).gte('criado_em', desde),
    ]);
    etapas.push({ tipo, rotulo, total: todos.count || 0, ultimos30: recentes.count || 0 });
  }
  return etapas;
}

module.exports = { registrarEvento, funil, TIPOS };
