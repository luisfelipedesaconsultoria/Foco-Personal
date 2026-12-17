// Fim de ciclo da periodização: quando termina, o app calcula a aderência e já diz se o próximo ciclo pode progredir ou
// deve recomeçar mais leve. O personal só revisa e atribui (GerarPlano); nada muda no treino do aluno sozinho.
//   aderência = sessões fechadas no programa ÷ (sessões por semana × semanas do ciclo), no máximo 100%
//   mínimo    escolha do personal (padrão 70%): `atencao.cicloAderencia` em lib/regras.js
//   progredir    aderência a partir do mínimo
//   reconstruir  abaixo do mínimo: recomeçar mais leve para reconstruir a constância antes de subir a carga
// O ciclo "terminou" quando o aluno cumpriu todas as semanas (a semana só avança com treino) ou quando o calendário já passou
// do fim previsto: quem sumiu no meio do ciclo também precisa de uma decisão. Depois de 4 semanas além do fim, o app deixa de
// lembrar (os sinais de sumiço e de queda de frequência cuidam do resto).

const { estadoDaSemana, sessoesDoPrograma } = require('./treino-fila');
const { efetivas } = require('./regras');
const { emLotes } = require('./atividade');

const DIA_MS = 24 * 60 * 60 * 1000;
const SEMANA_MS = 7 * DIA_MS;
const SEMANAS_DE_FOLGA = 4;

function textoDecisao({ aderencia, feitas, previstas, minimo, decisao }) {
  const base = `Aderência de ${aderencia}% (${feitas} de ${previstas} sessões)`;
  return decisao === 'progredir'
    ? `${base}, acima do mínimo de ${minimo}%. O próximo ciclo pode progredir.`
    : `${base}, abaixo do mínimo de ${minimo}%. Sugiro recomeçar mais leve para reconstruir a constância antes de subir a carga.`;
}

// `t`: o treino atribuído (programa e created_at). `sessoes`: sessões fechadas deste programa. Devolve null sem periodização.
function situacaoDoCiclo(t, sessoes, { minimo = 70, agora = Date.now() } = {}) {
  const per = t && t.programa && t.programa.periodizacao;
  if (!per || !Array.isArray(per.semanas) || !per.semanas.length) return null;
  const total = per.semanas.length;
  const nDias = (t.programa.dias || []).length || 3;
  const inicio = Date.parse(per.inicio) || Date.parse(t.created_at) || agora;
  const doCiclo = (sessoes || []).filter((s) => Date.parse(s.iniciada_em) >= inicio - DIA_MS);
  const estado = estadoDaSemana(t, doCiclo, agora);
  const previstas = (per.sessoesPorSemana || nDias || 3) * total;
  const feitas = doCiclo.length;
  const aderencia = Math.min(100, Math.round((feitas / previstas) * 100));
  const semanasCorridas = Math.max(0, Math.floor((agora - inicio) / SEMANA_MS));
  const decisao = aderencia >= minimo ? 'progredir' : 'reconstruir';
  const base = { semanasTotais: total, semanasCorridas, semanasDepois: Math.max(0, semanasCorridas - total), feitas, previstas, aderencia, minimo, decisao, retorno: !!estado.retorno };
  return { ...base, encerrado: estado.fim || semanasCorridas >= total, texto: textoDecisao(base) };
}

// Um aluno: o ciclo do treino mais recente dele. { temPeriodizacao: false } quando não há ciclo para avaliar.
async function cicloDoAluno(supabase, { alunoId, treinadorId, agora = Date.now() }) {
  const [{ data: aluno }, { data: treinador }, { data: t, error }] = await Promise.all([
    supabase.from('alunos').select('id, regras').eq('id', alunoId).eq('treinador_id', treinadorId).maybeSingle(),
    supabase.from('treinadores').select('id, regras').eq('id', treinadorId).maybeSingle(),
    supabase.from('treinos_atribuidos').select('*').eq('aluno_id', alunoId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (error) throw error;
  if (!aluno) {
    const err = new Error('Aluno não encontrado');
    err.status = 404;
    throw err;
  }
  if (!t) return { temPeriodizacao: false };
  const situacao = situacaoDoCiclo(t, await sessoesDoPrograma(supabase, alunoId, t), { minimo: efetivas(treinador, aluno).atencao.cicloAderencia, agora });
  return situacao ? { temPeriodizacao: true, nome: t.bloco_nome || null, ...situacao } : { temPeriodizacao: false };
}

// Vários alunos de uma vez (lista Atenção): só olha os que estão perto do fim ou depois dele e lê o programa completo só desses.
// `alunos`: [{ id, minimo }]. Devolve [{ alunoId, ...situacao }] dos ciclos que terminaram há no máximo 4 semanas.
async function ciclosEncerrados(supabase, { alunos, agora = Date.now() }) {
  if (!alunos.length) return [];
  const minimoDe = new Map(alunos.map((a) => [a.id, a.minimo]));
  const leves = await emLotes(alunos.map((a) => a.id), (lote) => supabase.from('treinos_atribuidos').select('id, aluno_id, created_at, semanas_totais').in('aluno_id', lote));
  const maisNovo = new Map();
  for (const r of leves) if (!maisNovo.has(r.aluno_id) || Date.parse(r.created_at) > Date.parse(maisNovo.get(r.aluno_id).created_at)) maisNovo.set(r.aluno_id, r);
  const perto = [...maisNovo.values()].filter((r) => {
    const semanas = Number(r.semanas_totais);
    if (!(semanas >= 1)) return false;
    const idade = agora - Date.parse(r.created_at);
    return idade >= (semanas - 1) * SEMANA_MS && idade <= (semanas + SEMANAS_DE_FOLGA) * SEMANA_MS;
  });
  if (!perto.length) return [];
  const programas = await emLotes(perto.map((r) => r.id), (lote) => supabase.from('treinos_atribuidos').select('id, aluno_id, created_at, programa').in('id', lote));
  const desde = new Date(Math.min(...programas.map((p) => Date.parse(p.created_at))) - DIA_MS).toISOString();
  const sessoes = await emLotes(programas.map((p) => p.aluno_id), (lote) =>
    supabase.from('treino_sessoes').select('aluno_id, treino_id, iniciada_em, encerrada_em').not('encerrada_em', 'is', null).gte('iniciada_em', desde).in('aluno_id', lote)
  );
  const saida = [];
  for (const p of programas) {
    const doPrograma = sessoes.filter((s) => s.aluno_id === p.aluno_id && (!s.treino_id || s.treino_id === p.id));
    const s = situacaoDoCiclo(p, doPrograma, { minimo: minimoDe.get(p.aluno_id), agora });
    if (s && s.encerrado && s.semanasDepois <= SEMANAS_DE_FOLGA) saida.push({ alunoId: p.aluno_id, ...s });
  }
  return saida;
}

module.exports = { situacaoDoCiclo, textoDecisao, cicloDoAluno, ciclosEncerrados, SEMANAS_DE_FOLGA };
