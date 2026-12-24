// Última atividade de cada aluno, calculada do que ele já gera: série de treino
// marcada, sessão de cardio e check-in/registro de peso. Usado pelos alertas
// de retenção (painel) e pelos lembretes automáticos (job diário).

// Listas de ids vão na URL da consulta (PostgREST). Com centenas de alunos a URL
// estourava o limite, então a consulta roda em lotes e os resultados são juntados.
const LOTE = 100;

// O Supabase devolve no máximo 1000 linhas por consulta, sem avisar. Por isso cada lote é lido em páginas (range) até
// acabar, com o id como desempate para a ordem ficar estável entre uma página e outra. Quem chama pode ter o próprio
// order; o id entra depois dele.
const PAGINA = 1000;
const MAX_PAGINAS = 50; // trava de segurança: 50 mil linhas por lote

// Lê uma consulta inteira, página por página. `montar()` devolve a consulta (de uma tabela com coluna id; em tabela sem id,
// `ordem` diz a coluna que dá a ordem estável).
async function lerPaginas(montar, { ordem = 'id' } = {}) {
  const linhas = [];
  for (let p = 0; p < MAX_PAGINAS; p += 1) {
    const r = await montar().order(ordem, { ascending: true }).range(p * PAGINA, (p + 1) * PAGINA - 1);
    if (r.error) throw r.error;
    const dados = r.data || [];
    linhas.push(...dados);
    if (dados.length < PAGINA) break;
  }
  return linhas;
}

async function emLotes(ids, consulta) {
  const partes = [];
  for (let i = 0; i < ids.length; i += LOTE) partes.push(ids.slice(i, i + LOTE));
  const respostas = await Promise.all(partes.map((lote) => lerPaginas(() => consulta(lote))));
  return respostas.flat();
}

function maisRecente(mapa, id, iso) {
  if (!iso) return;
  const t = new Date(iso).getTime();
  if (!mapa[id] || t > mapa[id]) mapa[id] = t;
}

// Retorna { ultima: { [alunoId]: timestampMs }, comTreino: Set<alunoId> }.
async function ultimaAtividade(supabase, alunoIds) {
  const ultima = {};
  const comTreino = new Set();
  if (!alunoIds.length) return { ultima, comTreino };

  const [treinos, cardio, periodos, registros] = await Promise.all([
    emLotes(alunoIds, (lote) => supabase.from('treinos_atribuidos').select('aluno_id, updated_at').in('aluno_id', lote)),
    emLotes(alunoIds, (lote) => supabase.from('foco_hr_sessions').select('aluno_id, created_at').in('aluno_id', lote)),
    emLotes(alunoIds, (lote) => supabase.from('periodos').select('aluno_id, created_at').eq('origem', 'aluno').in('aluno_id', lote)),
    emLotes(alunoIds, (lote) => supabase.from('treino_registros').select('aluno_id, created_at').in('aluno_id', lote).order('created_at', { ascending: false }).limit(2000)),
  ]);

  // updated_at de um treino recém-atribuído é do treinador, não do aluno: só
  // conta como atividade do aluno quando há séries registradas (abaixo).
  for (const t of treinos) comTreino.add(t.aluno_id);
  for (const c of cardio) maisRecente(ultima, c.aluno_id, c.created_at);
  for (const p of periodos) maisRecente(ultima, p.aluno_id, p.created_at);
  for (const r of registros) maisRecente(ultima, r.aluno_id, r.created_at);

  return { ultima, comTreino };
}

module.exports = { ultimaAtividade, emLotes, lerPaginas };
