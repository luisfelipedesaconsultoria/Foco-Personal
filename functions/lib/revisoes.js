// Treino revisado: o aluno treina, a sessão aparece para o personal e, em um toque, ele abre a sessão ou só marca que viu.
// Vale para a musculação (treino_sessoes) e para a corrida (corridas_registradas). Uma linha em revisoes_sessao por sessão.
//
// A fila do personal mostra o que o aluno fez sozinho (o que o personal registrou no atendimento já passou pelos olhos dele) dentro da
// janela escolhida (regra revisao.janelaDias). Passada a janela, a sessão sai da fila sozinha: a fila nunca vira uma dívida.

const { efetivas } = require('./regras');

const DIA_MS = 24 * 60 * 60 * 1000;
const TIPOS = ['treino', 'corrida'];
const LIMITE_FILA = 60;
const ESFORCO_ALTO = 9;

const arred = (n) => Math.round(Number(n) || 0);

// Sinais que colocam a sessão na frente da fila (o que o personal precisa ver primeiro).
function sinaisDoTreino(s, comDor) {
  const sinais = [];
  if (comDor) sinais.push('dor');
  if (s.status === 'parcial') sinais.push('parcial');
  if (Number(s.esforco) >= ESFORCO_ALTO) sinais.push('esforco');
  return sinais;
}

function sinaisDaCorrida(c) {
  const sinais = [];
  if (c.dor) sinais.push('dor');
  if (Number(c.esforco) >= ESFORCO_ALTO) sinais.push('esforco');
  return sinais;
}

const PESO_SINAL = { dor: 3, esforco: 2, parcial: 1 };
const peso = (sinais) => sinais.reduce((t, s) => t + (PESO_SINAL[s] || 0), 0);

// A fila de sessões ainda sem revisão dos alunos deste personal, da mais urgente para a mais recente.
async function filaDeRevisao(supabase, treinadorId, { janelaDias = 7, agora = Date.now() } = {}) {
  const { data: alunos, error: eAlunos } = await supabase.from('alunos').select('id, nome').eq('treinador_id', treinadorId);
  if (eAlunos) throw eAlunos;
  const nomes = new Map((alunos || []).map((a) => [a.id, a.nome]));
  if (!nomes.size) return { itens: [], total: 0 };
  const ids = [...nomes.keys()];
  const desde = new Date(agora - janelaDias * DIA_MS).toISOString();

  const [{ data: sessoes, error: eS }, { data: corridas, error: eC }, { data: revisoes, error: eR }] = await Promise.all([
    supabase.from('treino_sessoes').select('id, aluno_id, titulo, encerrada_em, status, series_feitas, series_previstas, esforco, duracao_seg, registrada_por').in('aluno_id', ids).not('encerrada_em', 'is', null).gte('encerrada_em', desde).order('encerrada_em', { ascending: false }).limit(300),
    supabase.from('corridas_registradas').select('id, aluno_id, data, distancia_m, duracao_seg, esforco, dor, sessao_ref, criado_em').in('aluno_id', ids).gte('criado_em', desde).order('criado_em', { ascending: false }).limit(300),
    supabase.from('revisoes_sessao').select('tipo, sessao_id').eq('treinador_id', treinadorId).gte('revisado_em', new Date(agora - 60 * DIA_MS).toISOString()),
  ]);
  if (eS) throw eS;
  if (eC) throw eC;
  if (eR) throw eR;
  const vistas = new Set((revisoes || []).map((r) => `${r.tipo}:${r.sessao_id}`));

  const doAluno = (sessoes || []).filter((s) => s.registrada_por !== 'treinador' && s.titulo !== 'Testes físicos' && !vistas.has(`treino:${s.id}`));
  let comDor = new Set();
  if (doAluno.length) {
    const { data: fb, error: eF } = await supabase.from('treino_feedbacks').select('sessao_id, dor').in('sessao_id', doAluno.map((s) => s.id)).eq('dor', true);
    if (eF) throw eF;
    comDor = new Set((fb || []).map((f) => f.sessao_id));
  }

  const itens = [];
  for (const s of doAluno) {
    const sinais = sinaisDoTreino(s, comDor.has(s.id));
    itens.push({
      tipo: 'treino',
      id: s.id,
      alunoId: s.aluno_id,
      nome: nomes.get(s.aluno_id) || 'Aluno',
      titulo: s.titulo || 'Treino',
      quando: s.encerrada_em,
      resumo: { series: s.series_feitas, previstas: s.series_previstas, esforco: s.esforco, minutos: s.duracao_seg ? Math.round(s.duracao_seg / 60) : null },
      sinais,
    });
  }
  for (const c of (corridas || []).filter((x) => !vistas.has(`corrida:${x.id}`))) {
    const sinais = sinaisDaCorrida(c);
    const km = (c.distancia_m || 0) / 1000;
    itens.push({
      tipo: 'corrida',
      id: c.id,
      alunoId: c.aluno_id,
      nome: nomes.get(c.aluno_id) || 'Aluno',
      titulo: 'Corrida',
      quando: c.criado_em,
      resumo: { km: Math.round(km * 10) / 10, minutos: arred((c.duracao_seg || 0) / 60), esforco: c.esforco, ritmoSegKm: km > 0 ? arred((c.duracao_seg || 0) / km) : null },
      sinais,
    });
  }
  itens.sort((a, b) => peso(b.sinais) - peso(a.sinais) || String(b.quando).localeCompare(String(a.quando)));
  return { itens: itens.slice(0, LIMITE_FILA), total: itens.length };
}

// Marca como revisadas. `itens`: [{ tipo, id }]. Só vale para sessão de aluno deste personal; o que não for dele é ignorado.
async function marcarRevisadas(supabase, treinadorId, itens, como = 'revisado') {
  const lista = (Array.isArray(itens) ? itens : []).filter((i) => i && TIPOS.includes(i.tipo) && typeof i.id === 'string').slice(0, 200);
  if (!lista.length) return { revisadas: 0 };
  const { data: alunos, error } = await supabase.from('alunos').select('id').eq('treinador_id', treinadorId);
  if (error) throw error;
  const meus = new Set((alunos || []).map((a) => a.id));
  const linhas = [];
  for (const tipo of TIPOS) {
    const ids = lista.filter((i) => i.tipo === tipo).map((i) => i.id);
    if (!ids.length) continue;
    const tabela = tipo === 'treino' ? 'treino_sessoes' : 'corridas_registradas';
    const { data: donas, error: e2 } = await supabase.from(tabela).select('id, aluno_id').in('id', ids);
    if (e2) throw e2;
    for (const d of donas || []) if (meus.has(d.aluno_id)) linhas.push({ treinador_id: treinadorId, aluno_id: d.aluno_id, tipo, sessao_id: d.id, como: como === 'aberto' ? 'aberto' : 'revisado', revisado_em: new Date().toISOString() });
  }
  if (!linhas.length) return { revisadas: 0 };
  const { error: e3 } = await supabase.from('revisoes_sessao').upsert(linhas, { onConflict: 'tipo,sessao_id' });
  if (e3) throw e3;
  return { revisadas: linhas.length };
}

// Quando cada sessão foi revisada: { [sessaoId]: ISO }. Serve ao "Visto pelo seu personal" do aluno e ao selo na ficha.
async function revisoesDe(supabase, tipo, ids) {
  const lista = [...new Set((ids || []).filter(Boolean))];
  if (!lista.length) return {};
  const { data, error } = await supabase.from('revisoes_sessao').select('sessao_id, revisado_em').eq('tipo', tipo).in('sessao_id', lista);
  if (error) throw error;
  return Object.fromEntries((data || []).map((r) => [r.sessao_id, r.revisado_em]));
}

// A revisão vale para o aluno? (regra do personal, com exceção por aluno): `ativa` liga a fila; `aluno` mostra o "Visto" ao aluno.
const regrasDeRevisao = (treinador, aluno) => efetivas(treinador || {}, aluno || {}).revisao;

module.exports = { TIPOS, filaDeRevisao, marcarRevisadas, revisoesDe, regrasDeRevisao };
