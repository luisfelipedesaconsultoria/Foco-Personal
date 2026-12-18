// Check-in diário do aluno: como ele está hoje (energia, sono e humor de 1 a 5, dor), feito por ele sozinho ou registrado pelo personal na chegada.
// Um por aluno por dia, na tabela checkins_diarios; o check-in de chegada que já existia dentro das sessões de treino continua valendo
// (lerCheckins junta as duas fontes, e se a tabela ainda não existir devolve só as sessões).
// O mesmo cálculo alimenta o gráfico do aluno, o cartão da ficha do personal e o sinal "check-in diário" da lista Atenção.

const { sanitizarCheckin } = require('./sessoes');
const { hojeBR } = require('./tempo');
const { emLotes } = require('./atividade');

const DIA_MS = 24 * 60 * 60 * 1000;
const JANELA_DIAS = 28;
const METRICAS = ['energia', 'sono', 'humor'];
const MIN_RESPOSTAS = 3; // para falar de média ou de mudança é preciso pelo menos 3 respostas na janela
const LIMITE_BAIXO = 2.5;
const SALTO = 0.8; // mudança de média (de uma janela de 7 dias para a anterior) que já conta como melhora ou queda

const diaDe = (iso) => hojeBR(Date.parse(iso));
const somarDias = (dia, n) => new Date(Date.parse(`${dia}T00:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);
const media = (valores) => {
  const v = valores.filter((x) => Number.isFinite(x));
  return v.length ? Math.round((v.reduce((t, x) => t + x, 0) / v.length) * 10) / 10 : null;
};

// Quem registra: o próprio aluno só manda o que cabe no check-in rápido (as três notas, dor e uma observação).
function checkinRapido(corpo) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  return sanitizarCheckin({ energia: c.energia, sono: c.sono, humor: c.humor, dor: c.dor, dorLocal: c.dorLocal, obs: c.obs });
}

const HABITOS = ['dieta', 'refeicao', 'alcool', 'agua'];

// Grava (ou atualiza) o check-in de um dia. O que vier em branco não apaga o que já estava; dor vale a última resposta.
// Devolve { dia, jaTinhaDor } para quem quiser avisar o personal só na primeira vez que a dor aparece no dia.
async function salvarCheckinDiario(supabase, alunoId, checkin, { origem = 'aluno', agora = Date.now() } = {}) {
  const c = sanitizarCheckin(checkin);
  if (!c) return null;
  const dia = hojeBR(agora);
  const { data: atual, error: erroLeitura } = await supabase.from('checkins_diarios').select('*').eq('aluno_id', alunoId).eq('dia', dia).maybeSingle();
  if (erroLeitura) throw erroLeitura;
  const habitos = {};
  for (const h of HABITOS) {
    const v = c[h] || (atual && atual.habitos && atual.habitos[h]);
    if (v) habitos[h] = v;
  }
  const linha = {
    energia: c.energia || (atual && atual.energia) || null,
    sono: c.sono || (atual && atual.sono) || null,
    humor: c.humor || (atual && atual.humor) || null,
    dor: c.dor === true,
    dor_local: c.dor ? c.dorLocal || (atual && atual.dor_local) || null : null,
    obs: c.obs || (atual && atual.obs) || null,
    habitos: Object.keys(habitos).length ? habitos : null,
    origem,
    atualizado_em: new Date(agora).toISOString(),
  };
  const { error } = atual
    ? await supabase.from('checkins_diarios').update(linha).eq('id', atual.id)
    : await supabase.from('checkins_diarios').insert({ aluno_id: alunoId, dia, ...linha });
  if (error) throw error;
  return { dia, jaTinhaDor: !!(atual && atual.dor) };
}

// Um dia só: o da tabela vale sobre o da sessão naquilo que tiver; o resto vem da sessão (check-in de chegada antigo).
function juntarDia(data, daSessao, daTabela) {
  const s = daSessao || {};
  const t = daTabela || {};
  const habitos = {};
  for (const h of HABITOS) {
    const v = (t.habitos && t.habitos[h]) || s[h];
    if (v) habitos[h] = v;
  }
  const dor = daTabela ? t.dor === true : s.dor === true;
  return {
    data,
    energia: t.energia || s.energia || null,
    sono: t.sono || s.sono || null,
    humor: t.humor || s.humor || null,
    dor,
    dorLocal: dor ? t.dor_local || s.dorLocal || null : null,
    obs: t.obs || s.obs || null,
    habitos: Object.keys(habitos).length ? habitos : null,
    origem: daTabela ? t.origem : 'treinador',
  };
}

// Junta as linhas (sessões e tabela) de vários alunos: Map<alunoId, dias[]> em ordem de data.
function agruparCheckins(sessoes, tabela) {
  const porAluno = new Map();
  const pegar = (id) => {
    if (!porAluno.has(id)) porAluno.set(id, { sessoes: new Map(), tabela: new Map() });
    return porAluno.get(id);
  };
  const ordenadas = (sessoes || []).filter((l) => l && l.checkin && typeof l.checkin === 'object' && l.iniciada_em).sort((a, b) => String(a.iniciada_em).localeCompare(String(b.iniciada_em)));
  for (const l of ordenadas) pegar(l.aluno_id).sessoes.set(diaDe(l.iniciada_em), l.checkin);
  for (const l of tabela || []) if (l && l.dia) pegar(l.aluno_id).tabela.set(String(l.dia).slice(0, 10), l);
  const saida = new Map();
  for (const [id, fontes] of porAluno) {
    const datas = [...new Set([...fontes.sessoes.keys(), ...fontes.tabela.keys()])].sort();
    saida.set(id, datas.map((d) => juntarDia(d, fontes.sessoes.get(d), fontes.tabela.get(d))));
  }
  return saida;
}

// Lê os últimos `dias` dias de vários alunos nas duas fontes. A tabela nova que falhar (ainda não criada) não derruba a leitura.
async function checkinsDeVarios(supabase, alunoIds, { dias = JANELA_DIAS, agora = Date.now() } = {}) {
  if (!alunoIds.length) return new Map();
  const de = somarDias(hojeBR(agora), -(dias - 1));
  const desdeISO = new Date(Date.parse(`${de}T00:00:00Z`) + 3 * 60 * 60 * 1000).toISOString();
  const [sessoes, tabela] = await Promise.all([
    emLotes(alunoIds, (lote) => supabase.from('treino_sessoes').select('aluno_id, iniciada_em, checkin').in('aluno_id', lote).gte('iniciada_em', desdeISO)),
    emLotes(alunoIds, (lote) => supabase.from('checkins_diarios').select('*').in('aluno_id', lote).gte('dia', de)).catch(() => []),
  ]);
  return agruparCheckins(sessoes, tabela);
}

async function lerCheckins(supabase, alunoId, opcoes = {}) {
  const mapa = await checkinsDeVarios(supabase, [alunoId], opcoes);
  return mapa.get(alunoId) || [];
}

// O que os últimos 7 dias dizem, em comparação com os 7 anteriores. Só fala do que tem respostas suficientes.
// nivel: 'atencao' (vale olhar) ou 'bom' (melhorou). Os textos ficam no app; aqui só os fatos.
function leiturasDosCheckins(dias, hoje) {
  const de7 = somarDias(hoje, -6);
  const de14 = somarDias(hoje, -13);
  const recentes = dias.filter((d) => d.data >= de7 && d.data <= hoje);
  const anteriores = dias.filter((d) => d.data >= de14 && d.data < de7);
  const lista = [];
  const valores = (arr, m) => arr.map((d) => d[m]).filter((x) => Number.isFinite(x));
  for (const m of METRICAS) {
    const agora = valores(recentes, m);
    const antes = valores(anteriores, m);
    const mAgora = media(agora);
    const mAntes = media(antes);
    if (agora.length >= MIN_RESPOSTAS && mAgora <= LIMITE_BAIXO) lista.push({ id: `${m}_baixo`, metrica: m, nivel: 'atencao', valor: mAgora, dias: agora.length });
    else if (agora.length >= MIN_RESPOSTAS && antes.length >= MIN_RESPOSTAS) {
      if (mAgora - mAntes <= -SALTO) lista.push({ id: `${m}_queda`, metrica: m, nivel: 'atencao', valor: mAgora, anterior: mAntes, dias: agora.length });
      else if (mAgora - mAntes >= SALTO) lista.push({ id: `${m}_melhora`, metrica: m, nivel: 'bom', valor: mAgora, anterior: mAntes, dias: agora.length });
    }
  }
  const comDor = recentes.filter((d) => d.dor);
  if (comDor.length >= 2) lista.push({ id: 'dor_repetida', metrica: 'dor', nivel: 'atencao', dias: comDor.length, locais: [...new Set(comDor.map((d) => d.dorLocal).filter(Boolean))].slice(0, 3) });
  return lista.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === 'atencao' ? -1 : 1)).slice(0, 4);
}

// Tudo que o app mostra do check-in diário de um aluno. `inicioSemana` (AAAA-MM-DD, opcional) define a semana do gráfico do Início.
//   dias         check-ins dos últimos 28 dias, em ordem de data
//   hoje         já respondeu hoje?
//   semana       médias da semana de `inicioSemana` até hoje (ou null)
//   medias       médias dos últimos 7 dias; anteriores: dos 7 dias antes desses
//   leituras     o que merece atenção ou melhorou (ver leiturasDosCheckins)
function resumoCheckins(dias, { agora = Date.now(), inicioSemana = null } = {}) {
  const hoje = hojeBR(agora);
  const lista = (dias || []).filter((d) => d && d.data <= hoje);
  const janela = (de, ate) => lista.filter((d) => d.data >= de && d.data <= ate);
  const mediasDe = (arr) => Object.fromEntries(METRICAS.map((m) => [m, media(arr.map((d) => d[m]))]));
  const de7 = somarDias(hoje, -6);
  return {
    dias: lista,
    hoje: lista.some((d) => d.data === hoje),
    semana: inicioSemana ? mediasDe(janela(inicioSemana, hoje)) : null,
    medias: mediasDe(janela(de7, hoje)),
    anteriores: mediasDe(janela(somarDias(hoje, -13), somarDias(hoje, -7))),
    leituras: leiturasDosCheckins(lista, hoje),
  };
}

module.exports = { checkinRapido, salvarCheckinDiario, lerCheckins, checkinsDeVarios, agruparCheckins, resumoCheckins, leiturasDosCheckins, JANELA_DIAS };
