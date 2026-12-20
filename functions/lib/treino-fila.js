// Fila do programa e semana da periodização: tudo que o treino atribuído precisa saber do histórico do aluno.
// Nada é guardado à parte: sai das sessões e dos feedbacks que o aluno já registra.

const { sessaoAberta } = require('./sessoes');
const { treinoDoDia } = require('./programa');
const { hojeBR, diaDe } = require('./agenda');
const periodizacao = require('./periodizacao');
const { efetivas } = require('./regras');

// Última sessão registrada de cada exercício: { [nome]: { quando, series: [{serie, reps, carga}], melhor } }.
// `ignorarSessao`: a sessão que está aberta agora não conta (senão, no meio do treino, "última vez" mostraria
// as séries de hoje em vez das do treino anterior).
async function ultimaSessaoPorExercicio(supabase, alunoId, ignorarSessao = null) {
  const { data: todos, error } = await supabase
    .from('treino_registros')
    .select('exercicio_nome, serie_index, reps, carga, created_at, sessao_id')
    .eq('aluno_id', alunoId)
    .order('created_at', { ascending: false })
    .limit(400);
  if (error) throw error;
  const data = ignorarSessao ? (todos || []).filter((r) => r.sessao_id !== ignorarSessao) : todos;
  // Registros vêm do mais novo para o mais antigo. A "última sessão" de um
  // exercício são as séries feitas em até 4 horas do registro mais recente
  // (agrupar por dia UTC partia treinos noturnos ao meio).
  const JANELA_MS = 4 * 60 * 60 * 1000;
  const resultado = {};
  const maisNovo = {};
  const ultimoRegistro = {}; // para contar quantos treinos distintos o exercício já teve (mesma janela de 4 horas)
  for (const r of data || []) {
    const quando = new Date(r.created_at).getTime();
    const atual = resultado[r.exercicio_nome];
    const anterior = ultimoRegistro[r.exercicio_nome];
    ultimoRegistro[r.exercicio_nome] = quando;
    if (atual && anterior - quando > JANELA_MS) atual.sessoes += 1;
    if (!atual) {
      resultado[r.exercicio_nome] = { quando: r.created_at, sessoes: 1, series: [{ serie: r.serie_index, reps: r.reps, carga: r.carga }] };
      maisNovo[r.exercicio_nome] = quando;
    } else if (maisNovo[r.exercicio_nome] - quando <= JANELA_MS) {
      atual.series.push({ serie: r.serie_index, reps: r.reps, carga: r.carga });
    }
  }
  for (const k of Object.keys(resultado)) {
    resultado[k].series.sort((a, b) => a.serie - b.serie);
    // Maior carga da última sessão, para o aluno ter a referência de cabeça.
    const comCarga = resultado[k].series.filter((s) => Number(s.carga) > 0);
    if (comCarga.length) {
      const m = comCarga.reduce((a, b) => (Number(b.carga) > Number(a.carga) ? b : a));
      resultado[k].melhor = { carga: Number(m.carga), reps: m.reps };
    }
  }
  return resultado;
}

// Travas do aumento de carga que valem para um aluno: o que ele tem de exceção, senão o padrão do personal (lib/regras.js).
async function travasDeCarga(supabase, treinadorId, alunoId) {
  const [{ data: treinador }, { data: aluno }] = await Promise.all([
    supabase.from('treinadores').select('regras').eq('id', treinadorId).maybeSingle(),
    supabase.from('alunos').select('regras').eq('id', alunoId).maybeSingle(),
  ]);
  return efetivas(treinador || {}, aluno || {}).carga;
}

// Feedbacks dos últimos 60 dias por exercício, do mais novo para o mais antigo (só os 3 últimos de cada).
async function feedbacksRecentes(supabase, alunoId, ignorarSessao = null) {
  const desde = new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString();
  const { data, error } = await supabase
    .from('treino_feedbacks')
    .select('exercicio_nome, dificuldade, dor, dor_local, parcial, sessao_id, created_at')
    .eq('aluno_id', alunoId)
    .gte('created_at', desde)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  const por = {};
  for (const f of data || []) {
    if (ignorarSessao && f.sessao_id === ignorarSessao) continue;
    const l = por[f.exercicio_nome] || (por[f.exercicio_nome] = []);
    if (l.length < 3) l.push(f);
  }
  return por;
}

// O treino do dia está todo feito (cada exercício encerrado ou com todas as séries marcadas).
function treinoTodoFeito(hoje) {
  const exs = (hoje && hoje.exercicios) || [];
  return exs.length > 0 && exs.every((e) => e.concluido || ((e.series || []).length > 0 && e.series.every((s) => s.feita)));
}

// Nada começado: nenhum exercício encerrado e nenhuma série marcada.
function treinoIntacto(hoje) {
  const exs = (hoje && hoje.exercicios) || [];
  return exs.every((e) => !e.concluido && !e.parcial && !(e.series || []).some((s) => s.feita));
}

// Sessões fechadas do aluno neste programa, da mais antiga para a mais nova.
async function sessoesDoPrograma(supabase, alunoId, t) {
  try {
    const { data } = await supabase
      .from('treino_sessoes')
      .select('id, treino_id, dia_index, iniciada_em, encerrada_em, esforco')
      .eq('aluno_id', alunoId)
      .not('encerrada_em', 'is', null)
      .order('iniciada_em', { ascending: false })
      .limit(300);
    const doPrograma = (data || []).filter((s) => !(s.treino_id && t.id && s.treino_id !== t.id)).reverse();
    // Liberação com travas: os dois últimos treinos dizem se a semana deve ser segurada (dor relatada, ou esforço 9 e 10 duas vezes seguidas).
    const lib = t && t.programa && t.programa.periodizacao && t.programa.periodizacao.liberacao;
    if (lib && lib.modo === 'travas' && doPrograma.length) {
      const ultimos = doPrograma.slice(-2);
      const { data: fb } = await supabase.from('treino_feedbacks').select('sessao_id').in('sessao_id', ultimos.map((s) => s.id)).eq('dor', true);
      const comDor = new Set((fb || []).map((f) => f.sessao_id));
      for (const s of ultimos) {
        s.dor = comDor.has(s.id);
        s.pesado = Number(s.esforco) >= 9;
      }
    }
    return doPrograma;
  } catch (err) {
    console.error('Falha ao ler as sessões do programa:', err.message);
    return [];
  }
}

// Semana do ciclo em que o aluno está (null se o programa não tem periodização).
function estadoDaSemana(t, sessoes, agora = Date.now()) {
  const per = t && t.programa && t.programa.periodizacao;
  if (!per || !per.semanas || !per.semanas.length) return null;
  const nDias = (t.programa.dias || []).length || 3;
  return periodizacao.calcularSemana(per, sessoes, { agora, dias: nDias });
}

// Treino do dia `indice` do programa, já com a prescrição da semana (se houver periodização).
function treinoDoDiaComSemana(programa, indice, estado) {
  const base = treinoDoDia(programa.dias[indice], indice);
  const per = programa.periodizacao;
  return per && estado ? periodizacao.aplicarPrescricao(base, per, estado, indice) : base;
}

// Fila do programa: o treino NÃO depende do dia da semana. O sugerido é o próximo depois do último que o aluno
// fez; quem faltou continua de onde parou. Devolve, por dia, quando foi feito pela última vez, o sugerido, a
// semana da periodização e se o treino de hoje precisa ser renovado (novo dia da fila ou nova semana).
async function filaDoPrograma(supabase, alunoId, t) {
  const dias = (t && t.programa && Array.isArray(t.programa.dias) && t.programa.dias) || [];
  if (!dias.length) return null;
  const n = dias.length;
  const sessoes = await sessoesDoPrograma(supabase, alunoId, t);
  const feitoEm = dias.map(() => null);
  let ultimo = null;
  for (const s of [...sessoes].reverse()) {
    if (!Number.isInteger(s.dia_index) || s.dia_index < 0 || s.dia_index >= n) continue;
    if (!ultimo) ultimo = s;
    if (!feitoEm[s.dia_index]) feitoEm[s.dia_index] = s.encerrada_em;
  }
  const atual = Math.min((t.treino_hoje && t.treino_hoje.diaIndex) || 0, n - 1);
  const sugerido = ultimo ? (ultimo.dia_index + 1) % n : atual;
  const estado = estadoDaSemana(t, sessoes);
  const hoje = t.treino_hoje || {};
  // Treino de hoje parado num dia que já foi feito em outro dia: hoje é dia de começar o próximo da fila.
  let avancarPara = null;
  let aberta = null;
  let abertaLida = false;
  const sessaoAbertaAgora = async () => {
    if (!abertaLida) {
      aberta = await sessaoAberta(supabase, alunoId).catch(() => null);
      abertaLida = true;
    }
    return aberta;
  };
  if (n > 1 && ultimo && treinoTodoFeito(hoje) && diaDe(ultimo.encerrada_em) < hojeBR()) {
    if (!(await sessaoAbertaAgora())) avancarPara = (atual + 1) % n;
  }
  // Nova semana (ou volta de uma pausa) com o treino ainda intacto: a prescrição precisa ser refeita.
  let semanaVelha = false;
  if (estado && treinoIntacto(hoje) && (hoje.semanaPeriodizacao !== estado.indice + 1 || !!hoje.retornoPeriodizacao !== !!estado.retorno)) {
    semanaVelha = !(await sessaoAbertaAgora());
  }
  return { feitoEm, sugerido, avancarPara, semanaVelha, sincronizar: avancarPara != null || semanaVelha, estado, atual };
}

module.exports = { travasDeCarga, ultimaSessaoPorExercicio, feedbacksRecentes, treinoTodoFeito, treinoIntacto, sessoesDoPrograma, estadoDaSemana, treinoDoDiaComSemana, filaDoPrograma };
