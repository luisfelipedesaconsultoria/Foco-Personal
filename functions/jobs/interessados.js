// Contatos de quem pediu para treinar pela página pública: guardados por 90 dias e apagados depois.
// Quem virou aluno já está no cadastro de alunos; o contato original não precisa ficar.

const { getSupabaseAdmin } = require('../lib/supabase-admin');

const DIA_MS = 24 * 3600 * 1000;
const PRAZO_DIAS = 90;
const LOTE = 500;

async function apagarInteressadosAntigos({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { apagados: 0 };
  const limite = new Date(agora - PRAZO_DIAS * DIA_MS).toISOString();
  const { data, error } = await supabase.from('interessados').select('id').lt('created_at', limite).limit(LOTE);
  if (error) throw error;
  const ids = (data || []).map((i) => i.id);
  if (!ids.length) return { apagados: 0 };
  const { error: e2 } = await supabase.from('interessados').delete().in('id', ids);
  if (e2) throw e2;
  return { apagados: ids.length, acumulando: ids.length >= LOTE ? ['interessados'] : [] };
}

module.exports = { apagarInteressadosAntigos, PRAZO_DIAS };
