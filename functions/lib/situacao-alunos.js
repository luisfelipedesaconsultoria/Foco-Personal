// Resumo de uma linha por aluno para a lista do personal: como está o pagamento e a avaliação.
// Duas consultas em lote para todos os alunos (sem uma consulta por aluno).

const { hojeBR, somarDias } = require('./agenda');

const dia = (v) => String(v || '').slice(0, 10);
const diasEntre = (de, ate) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86400000);

// Função pura: recebe os alunos, as cobranças pendentes e as avaliações (a mais recente de cada) e devolve o resumo por id.
function montarResumo(alunos, pendentes, ultimaAvaliacao, hoje) {
  const porAluno = {};
  for (const p of pendentes || []) (porAluno[p.aluno_id] = porAluno[p.aluno_id] || []).push(p);
  const out = {};
  for (const a of alunos) {
    const pend = (porAluno[a.id] || []).slice().sort((x, y) => (dia(x.data) < dia(y.data) ? -1 : 1));
    let pagamento;
    if (pend.length) {
      const maisAntiga = dia(pend[0].data);
      const atraso = diasEntre(maisAntiga, hoje);
      pagamento = atraso > 0
        ? { estado: 'atrasado', atrasoDias: atraso, pendentes: pend.length, avisou: pend.some((p) => !!p.aviso_pagamento_em) }
        : { estado: 'a_vencer', venceEmDias: -atraso, pendentes: pend.length, avisou: pend.some((p) => !!p.aviso_pagamento_em) };
    } else if (a.tipo === 'avulso') {
      pagamento = { estado: 'nao_se_aplica' }; // paga por aula ou pacote, não tem mensalidade
    } else if (a.mensalidade_valor != null || a.cobranca_auto) {
      pagamento = { estado: 'em_dia' };
    } else {
      pagamento = { estado: 'sem_mensalidade' };
    }
    const ult = ultimaAvaliacao[a.id] || null;
    const intervalo = a.avaliacao_intervalo_dias || null;
    const dias = ult ? diasEntre(ult, hoje) : null;
    out[a.id] = {
      pagamento,
      avaliacao: { feita: !!ult, ultimaEm: ult, dias, intervaloDias: intervalo, vencida: !!(intervalo && (dias == null || dias >= intervalo)) },
    };
  }
  return out;
}

async function situacaoDosAlunos(supabase, alunos, hoje = hojeBR()) {
  if (!alunos.length) return {};
  const ids = alunos.map((a) => a.id);
  const [{ data: pend, error: e1 }, { data: avs, error: e2 }] = await Promise.all([
    supabase.from('pagamentos').select('aluno_id, data, status, aviso_pagamento_em').in('aluno_id', ids).eq('status', 'pendente'),
    supabase.from('avaliacoes').select('aluno_id, data').in('aluno_id', ids).order('data', { ascending: false }).limit(5000),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const ultima = {};
  for (const r of avs || []) if (!ultima[r.aluno_id]) ultima[r.aluno_id] = dia(r.data);
  return montarResumo(alunos, pend || [], ultima, hoje);
}

module.exports = { situacaoDosAlunos, montarResumo };
