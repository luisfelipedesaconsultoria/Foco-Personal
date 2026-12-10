// Job diário das automações de comunicação (9h de Brasília). Para cada treinador com teste ou plano
// válido, e conforme o que ele ligou em Automações:
//   - cobrança recorrente: cria a cobrança 5 dias antes do vencimento (alunos com cobrança automática); planos de
//     vários meses (trimestral, semestral...) criam uma cobrança a cada período;
//   - lembretes de pagamento: 3 dias antes, no dia, 1 e 7 dias depois, enquanto estiver pendente;
//   - lembrete do treino: aluno que ainda não treinou hoje nem bateu a meta (no máximo 3 por semana);
//   - check-in de bem-estar e resumo da semana: segundas-feiras;
//   - avaliação periódica: no intervalo definido na ficha do aluno.
// Nada é enviado duas vezes: cada envio fica em automacao_envios (regra + chave única por aluno).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { notificarAluno, pushTreinador } = require('../lib/notificar');
const { trialVencido } = require('../lib/auth-server');
const { configuracao, montar } = require('../lib/automacoes');
const { registrarEvento } = require('../lib/eventos');
const { automacaoDoAluno } = require('../lib/regras');
const { emLotes } = require('../lib/atividade');

const TZ = 'America/Sao_Paulo';
const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const diaBR = (ms) => fmtDia.format(new Date(ms));
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const somarDias = (dia, n) => {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const diferencaDias = (a, b) => Math.round((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86400000);
const inicioSemana = (dia) => {
  const d = new Date(`${dia}T12:00:00Z`);
  return somarDias(dia, -((d.getUTCDay() + 6) % 7));
};
const diaDaSemana = (dia) => new Date(`${dia}T12:00:00Z`).getUTCDay(); // 0 = domingo, 1 = segunda

// Próximo vencimento (AAAA-MM-DD) para o dia do mês escolhido: neste mês, ou no próximo se já passou.
function proximoVencimento(hoje, dia) {
  const [a, m] = hoje.split('-').map(Number);
  const nesteMes = `${a}-${String(m).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  if (nesteMes >= hoje) return nesteMes;
  const prox = m === 12 ? [a + 1, 1] : [a, m + 1];
  return `${prox[0]}-${String(prox[1]).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}
// Mesmo dia do mês, `meses` meses depois (dia 1 a 28, então nunca cai num mês sem esse dia).
function somarMeses(dia, meses, diaVenc) {
  const [a, m] = dia.split('-').map(Number);
  const total = a * 12 + (m - 1) + meses;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-${String(diaVenc).padStart(2, '0')}`;
}
const referenciaDe = (venc) => `${MESES[Number(venc.slice(5, 7)) - 1]}/${venc.slice(0, 4)}`;

// "Março/2026" no mensal; "Trimestral · Março/2026" nos planos de vários meses (o nome do plano que o personal criou).
function referenciaPlano(venc, meses, aluno, treinador) {
  if (meses <= 1) return referenciaDe(venc);
  const plano = (Array.isArray(treinador.planos_pagamento) ? treinador.planos_pagamento : []).find((p) => p.id === aluno.plano_pagamento_id);
  return `${plano ? plano.nome : `A cada ${meses} meses`} · ${referenciaDe(venc)}`;
}

async function jaEnviou(supabase, alunoId, regra, chave) {
  const { data } = await supabase.from('automacao_envios').select('id').eq('aluno_id', alunoId).eq('regra', regra).eq('chave', chave).limit(1);
  return !!(data && data.length);
}
const registrarEnvio = (supabase, treinadorId, alunoId, regra, chave, quando) => supabase.from('automacao_envios').insert({ treinador_id: treinadorId, aluno_id: alunoId, regra, chave, enviado_em: new Date(quando).toISOString() });

async function rodarAutomacoes({ supabase = getSupabaseAdmin(), agora = Date.now() } = {}) {
  if (!supabase) return { motivo: 'Supabase não configurado' };
  const hoje = diaBR(agora);
  const segunda = diaDaSemana(hoje) === 1;
  const semana = inicioSemana(hoje);
  const total = { cobrancasCriadas: 0, lembretesPagamento: 0, lembretesTreino: 0, bemestar: 0, resumos: 0, avaliacoes: 0 };

  const { data: treinadores } = await supabase.from('treinadores').select('id, nome, plano, trial_termina_em, plano_ate, mensalidade, automacoes, planos_pagamento');
  for (const t of treinadores || []) {
    if (trialVencido(t)) continue;
    const cfg = configuracao(t.automacoes);
    const { data: todos } = await supabase.from('alunos').select('id, nome, status, push_token, mensalidade_valor, dia_vencimento, cobranca_auto, plano_pagamento_id, intervalo_meses, meta_semanal, avaliacao_modelo_id, avaliacao_intervalo_dias, regras').eq('treinador_id', t.id);
    const alunos = (todos || []).filter((a) => a.status === 'ativo');
    if (!alunos.length) continue;
    const ids = alunos.map((a) => a.id);
    const avisadosHoje = new Set();
    // Cada aviso vale para o aluno se o personal deixou ligado para ele (exceção do aluno) ou, sem exceção, ligado para todos.
    const liga = (a, id) => automacaoDoAluno(a, id, cfg.ativo[id]);

    // 1) Cobrança recorrente: cria a do próximo vencimento quando faltam 5 dias ou menos.
    for (const a of alunos) {
      if (!a.cobranca_auto || a.mensalidade_valor == null || !a.dia_vencimento) continue;
      let venc = proximoVencimento(hoje, a.dia_vencimento);
      const meses = a.intervalo_meses || 1;
      if (meses > 1) {
        // Plano de vários meses: o próximo vencimento é `meses` meses depois da última cobrança.
        const { data: ult } = await supabase.from('pagamentos').select('data').eq('aluno_id', a.id).order('data', { ascending: false }).limit(1);
        if (ult && ult.length) {
          const prox = somarMeses(String(ult[0].data).slice(0, 10), meses, a.dia_vencimento);
          if (prox > venc) venc = prox;
        }
      }
      if (somarDias(venc, -5) > hoje) continue;
      const { data: existe } = await supabase.from('pagamentos').select('id').eq('aluno_id', a.id).eq('data', venc).limit(1);
      if (existe && existe.length) continue;
      const { error } = await supabase.from('pagamentos').insert({ aluno_id: a.id, referencia: referenciaPlano(venc, meses, a, t), data: venc, status: 'pendente', valor: a.mensalidade_valor, origem: 'auto' });
      if (!error) {
        total.cobrancasCriadas += 1;
        await registrarEvento(supabase, 'cobranca_criada', { treinadorId: t.id });
      }
    }

    // 2) Lembretes de pagamento.
    if (alunos.some((a) => liga(a, 'pagamento'))) {
      const pend = await emLotes(ids, (lote) => supabase.from('pagamentos').select('id, aluno_id, data, valor, referencia, status').in('aluno_id', lote).eq('status', 'pendente'));
      for (const p of pend) {
        const dif = diferencaDias(hoje, String(p.data).slice(0, 10)); // negativo = ainda vai vencer
        const gatilho = dif === -3 ? ['pagamento_antes', -3] : dif === 0 ? ['pagamento_hoje', 0] : dif === 1 ? ['pagamento_atraso', 1] : dif === 7 ? ['pagamento_atraso', 7] : null;
        if (!gatilho) continue;
        const aluno = alunos.find((x) => x.id === p.aluno_id);
        if (!aluno || !liga(aluno, 'pagamento')) continue;
        const chave = `${p.id}:${gatilho[1]}`;
        if (await jaEnviou(supabase, aluno.id, 'pagamento', chave)) continue;
        const msg = montar(cfg.textos[gatilho[0]], { nome: aluno.nome, valor: p.valor, data: p.data });
        await notificarAluno(supabase, { treinadorId: t.id, alunoId: aluno.id, titulo: msg.titulo, corpo: msg.corpo, tipo: 'cobranca', caminho: '/aluno/pagamentos' });
        await registrarEnvio(supabase, t.id, aluno.id, 'pagamento', chave, agora);
        avisadosHoje.add(aluno.id);
        total.lembretesPagamento += 1;
      }
    }

    // 3) Avaliação periódica: pede quando passou o intervalo desde a última avaliação (ou desde que a rotina começou).
    if (alunos.some((a) => liga(a, 'avaliacao'))) {
      for (const a of alunos) {
        const dias = a.avaliacao_intervalo_dias;
        if (!dias || !liga(a, 'avaliacao')) continue;
        const { data: ult } = await supabase.from('avaliacoes').select('data').eq('aluno_id', a.id).order('data', { ascending: false }).limit(1);
        const ref = ult && ult[0] ? String(ult[0].data).slice(0, 10) : null;
        if (ref && diferencaDias(hoje, ref) < dias) continue;
        const chave = `ciclo:${ref || 'inicio'}`;
        if (await jaEnviou(supabase, a.id, 'avaliacao', chave)) continue;
        const msg = montar(cfg.textos.avaliacao, { nome: a.nome });
        const modelo = a.avaliacao_modelo_id ? `&nova=${encodeURIComponent(a.avaliacao_modelo_id)}` : '';
        await notificarAluno(supabase, { treinadorId: t.id, alunoId: a.id, titulo: msg.titulo, corpo: msg.corpo, tipo: 'avaliacao_pedida', caminho: `/aluno/avaliacao?aba=avaliacoes${modelo}` });
        await registrarEnvio(supabase, t.id, a.id, 'avaliacao', chave, agora);
        avisadosHoje.add(a.id);
        total.avaliacoes += 1;
      }
    }

    // Treinos da semana (para o lembrete do treino e o resumo de segunda).
    let porAluno = {};
    if (alunos.some((a) => liga(a, 'treino')) || (segunda && alunos.some((a) => liga(a, 'resumo')))) {
      const desde = new Date(Date.parse(`${somarDias(semana, -7)}T00:00:00Z`) - 3 * 3600000).toISOString();
      // Uma linha por série registrada: passa de 1000 com poucos alunos, então lê por páginas.
      const regs = await emLotes(ids, (lote) => supabase.from('treino_registros').select('aluno_id, created_at').in('aluno_id', lote).gte('created_at', desde));
      for (const r of regs) {
        const dia = diaBR(Date.parse(r.created_at));
        (porAluno[r.aluno_id] = porAluno[r.aluno_id] || new Set()).add(dia);
      }
    }
    const diasNaSemana = (id, ini) => [...(porAluno[id] || [])].filter((d) => d >= ini && d < somarDias(ini, 7)).length;

    // 4) Lembrete do treino.
    if (alunos.some((a) => liga(a, 'treino')) && diaDaSemana(hoje) !== 0) {
      const atribuidos = await emLotes(ids, (lote) => supabase.from('treinos_atribuidos').select('aluno_id, treino_hoje').in('aluno_id', lote));
      for (const a of alunos) {
        const at = (atribuidos || []).find((x) => x.aluno_id === a.id);
        if (!at || !a.push_token || avisadosHoje.has(a.id) || !liga(a, 'treino')) continue;
        if ((porAluno[a.id] || new Set()).has(hoje)) continue;
        const meta = a.meta_semanal || 3;
        if (diasNaSemana(a.id, semana) >= meta) continue;
        const { data: enviados } = await supabase.from('automacao_envios').select('id').eq('aluno_id', a.id).eq('regra', 'treino').gte('enviado_em', `${semana}T00:00:00Z`);
        if ((enviados || []).length >= 3 || (await jaEnviou(supabase, a.id, 'treino', hoje))) continue;
        const msg = montar(cfg.textos.treino, { nome: a.nome, treino: at.treino_hoje?.title });
        await notificarAluno(supabase, { treinadorId: t.id, alunoId: a.id, titulo: msg.titulo, corpo: msg.corpo, caminho: '/aluno' });
        await registrarEnvio(supabase, t.id, a.id, 'treino', hoje, agora);
        total.lembretesTreino += 1;
      }
    }

    // 5) Segunda-feira: check-in de bem-estar e resumo da semana.
    if (segunda) {
      const semanaPassada = somarDias(semana, -7);
      if (alunos.some((a) => liga(a, 'bemestar'))) {
        for (const a of alunos) {
          if (!liga(a, 'bemestar') || !a.push_token || (await jaEnviou(supabase, a.id, 'bemestar', semana))) continue;
          const msg = montar(cfg.textos.bemestar, { nome: a.nome });
          await notificarAluno(supabase, { treinadorId: t.id, alunoId: a.id, titulo: msg.titulo, corpo: msg.corpo, tipo: 'checkin', caminho: '/aluno/checkin' });
          await registrarEnvio(supabase, t.id, a.id, 'bemestar', semana, agora);
          total.bemestar += 1;
        }
      }
      if (cfg.ativo.resumo || alunos.some((a) => liga(a, 'resumo'))) {
        let treinaram = 0;
        for (const a of alunos) {
          const feitos = diasNaSemana(a.id, semanaPassada);
          if (feitos > 0) treinaram += 1;
          if (!liga(a, 'resumo') || !a.push_token || (await jaEnviou(supabase, a.id, 'resumo', semana))) continue;
          const msg = montar(cfg.textos.resumo, { nome: a.nome, treinos: feitos, meta: a.meta_semanal || 3 });
          await notificarAluno(supabase, { treinadorId: t.id, alunoId: a.id, titulo: msg.titulo, corpo: msg.corpo, caminho: '/aluno/avaliacao?aba=treinos' });
          await registrarEnvio(supabase, t.id, a.id, 'resumo', semana, agora);
          total.resumos += 1;
        }
        const titulo = 'Resumo da semana dos seus alunos';
        const corpo = `${treinaram} de ${alunos.length} alunos treinaram na semana passada.`;
        await supabase.from('notificacoes').insert({ treinador_id: t.id, aluno_id: null, titulo, corpo, tipo: 'resumo_semana' });
        await pushTreinador(supabase, t.id, { titulo, corpo, caminho: '/treinador' });
      }
    }
  }
  return total;
}

module.exports = { rodarAutomacoes, proximoVencimento, referenciaDe };
