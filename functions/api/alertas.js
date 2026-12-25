// GET /api/alertas — alunos do treinador que precisam de atenção (retenção).
// Calcula a última atividade de cada aluno a partir do que ele já gera:
// treino marcado, sessão de cardio e check-in/registro de peso. Sem migração.
//
// Regras (dias sem atividade):
//   - convite pendente há 3+ dias           -> "convite_parado"
//   - ativo sem treino atribuído            -> "sem_treino"
//   - ativo sem atividade há 7+ dias        -> "sumiu"
//   - aula desmarcada ou perdida que ainda dá direito a reposição (prazo em aberto) -> "reposicao"
//   - faltas seguidas, queda de frequência, check-in parado, sem contato (lib/radar.js; o personal escolhe quais valem)
//   - saldo de aulas acabando ou pacote vencendo/acabado (lib/aula-contratada.js; só quem comprou pacote)
//   - cada tipo de aluno (presencial, consultoria, avulso) só recebe os sinais que fazem sentido para ele (lib/tipo-aluno.js, SINAIS)
//   - ciclo fechado (lib/retorno.js): quem o personal já chamou fica "aguardando" por alguns dias, e quem voltou depois do contato vem em `retornos`
// Alunos inativos não geram alerta.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { ultimaAtividade } = require('../lib/atividade');
const { hojeBR, diasEntre } = require('../lib/agenda');
const { sinaisDoRadar } = require('../lib/radar');
const { ultimosChamados, marcarEspera, retornosDe } = require('../lib/retorno');
const { tipoDe, sinalDoTipo } = require('../lib/tipo-aluno');
const { saldosDosAlunos, alertaDeSaldo } = require('../lib/aula-contratada');

const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_SUMIDO = 7;
const DIAS_CONVITE = 3;

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');

    const { data: alunos, error } = await supabase
      .from('alunos')
      .select('id, nome, telefone, status, tipo, created_at, regras')
      .eq('treinador_id', auth.treinadorId)
      .not('status', 'in', '(inativo,aguardando)');
    if (error) throw error;
    if (!alunos?.length) {
      res.status(200).json({ alertas: [], retornos: [] });
      return;
    }

    const { data: treinador } = await supabase.from('treinadores').select('id, regras, automacoes, tolerancia_atraso_dias, gamificacao').eq('id', auth.treinadorId).maybeSingle();
    const { ultima, comTreino } = await ultimaAtividade(supabase, alunos.map((a) => a.id));

    const agora = Date.now();
    const alertas = [];
    for (const a of alunos) {
      if (a.status === 'convite_enviado') {
        const dias = Math.floor((agora - new Date(a.created_at).getTime()) / DIA_MS);
        if (dias >= DIAS_CONVITE) alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'convite_parado', dias });
        continue;
      }
      if (!comTreino.has(a.id)) {
        alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'sem_treino', dias: null });
        continue;
      }
      const ref = ultima[a.id] || new Date(a.created_at).getTime();
      const dias = Math.floor((agora - ref) / DIA_MS);
      if (dias >= DIAS_SUMIDO) alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'sumiu', dias });
    }

    // Reposições em aberto (aula desmarcada ou perdida, ainda dentro do prazo e sem data marcada): uma por aluno.
    const hoje = hojeBR();
    const { data: creditos, error: errCred } = await supabase.from('agenda_faltas').select('aluno_id, reposicao_ate').eq('treinador_id', auth.treinadorId).is('reposicao_agenda_id', null).neq('dispensada', true);
    if (errCred) throw errCred;
    const porAluno = new Map();
    for (const c of creditos || []) {
      const ate = c.reposicao_ate ? String(c.reposicao_ate).slice(0, 10) : null;
      if (!ate || ate < hoje) continue;
      const atual = porAluno.get(c.aluno_id) || { creditos: 0, venceEm: Infinity };
      atual.creditos += 1;
      atual.venceEm = Math.min(atual.venceEm, diasEntre(hoje, ate));
      porAluno.set(c.aluno_id, atual);
    }
    for (const a of alunos) {
      const r = porAluno.get(a.id);
      if (r) alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'reposicao', dias: r.venceEm, creditos: r.creditos });
    }

    // Sinais do radar (faltas, queda de frequência, check-in parado, sem contato) e o último contato de cada aluno.
    const radar = await sinaisDoRadar(supabase, { treinador: treinador || { id: auth.treinadorId }, alunos, agora });
    alertas.push(...radar.alertas);

    // Saldo de aulas (pacote acabando, vencendo ou que acabou há pouco): quem comprou pacote, qualquer que seja o tipo.
    const ativosIds = alunos.filter((a) => a.status === 'ativo').map((a) => a.id);
    const saldos = await saldosDosAlunos(supabase, { treinadorId: auth.treinadorId, alunoIds: ativosIds, hoje });
    for (const a of alunos) {
      const s = alertaDeSaldo(saldos.get(a.id));
      if (s) alertas.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone, tipo: 'saldo', dias: s.dias, saldo: s.saldo, situacao: s.situacao });
    }

    // Cada tipo de aluno só recebe os sinais que fazem sentido para ele (sem "faltou" para quem não tem aula fixa, sem "sumiu" para quem compra aula avulsa).
    const tiposPorId = new Map(alunos.map((a) => [a.id, tipoDe(a)]));
    for (let i = alertas.length - 1; i >= 0; i -= 1) if (!sinalDoTipo(tiposPorId.get(alertas[i].alunoId), alertas[i].tipo)) alertas.splice(i, 1);
    for (const al of alertas) al.tipoAluno = tiposPorId.get(al.alunoId);
    for (const al of alertas) {
      const t = radar.contato.get(al.alunoId);
      al.contatoDias = t ? Math.floor((agora - t) / DIA_MS) : null;
    }

    // Ciclo fechado: quem já foi chamado espera a resposta e quem voltou depois do contato aparece como retorno.
    const chamados = await ultimosChamados(supabase, auth.treinadorId, agora);
    marcarEspera(alertas, { chamados, treinador: treinador || { id: auth.treinadorId }, alunos, agora });
    const retornos = retornosDe({ chamados, ultima, alertas, alunos, agora });

    // Aluno sem treino: diz se ele já respondeu o diagnóstico (aí a periodização sai em um toque) ou se ainda falta pedir.
    const semTreino = alertas.filter((al) => al.tipo === 'sem_treino').map((al) => al.alunoId);
    if (semTreino.length) {
      const { data: respondidos } = await supabase.from('diagnosticos_aluno').select('aluno_id').in('aluno_id', semTreino);
      const jaResponderam = new Set((respondidos || []).map((d) => d.aluno_id));
      for (const al of alertas) if (al.tipo === 'sem_treino') al.diagnostico = jaResponderam.has(al.alunoId);
    }

    // Quem sumiu há mais tempo primeiro.
    const peso = { sumiu: 0, faltas: 1, queda: 2, reposicao: 3, saldo: 3.5, sem_checkin: 4, sem_contato: 5, convite_parado: 6, sem_treino: 7 };
    // (reposição: a que vence primeiro vem antes; os demais: há mais tempo parado primeiro)
    alertas.sort((x, y) => peso[x.tipo] - peso[y.tipo] || (x.tipo === 'reposicao' || x.tipo === 'saldo' ? (x.dias ?? 999) - (y.dias ?? 999) : (y.dias || 0) - (x.dias || 0)));

    res.status(200).json({ alertas, retornos });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
