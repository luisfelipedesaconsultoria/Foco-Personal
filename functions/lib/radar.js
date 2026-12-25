// Radar da lista Atenção: os sinais além de "sumiu", "convite parado" e "sem treino".
//   faltas       aluno com N faltas nas últimas 3 semanas (usa a regra de falta e reposição; sem ela não há faltas registradas)
//   queda        frequência das últimas 2 semanas caiu pela metade (ou mais) em relação às 2 anteriores
//   sem_checkin  aluno que deveria responder o check-in da semana e não responde há N dias
//   sem_contato  nenhum aviso, mensagem ou conversa registrada há N dias (opcional, vem desligado)
//   ciclo        o ciclo da periodização terminou: aderência e se o próximo progride ou recomeça mais leve (lib/ciclo.js; ligado por padrão)
//   saude        PAR-Q com alerta (ou condição que pede o aval do médico, informada no diagnóstico) e nenhuma liberação médica registrada na ficha de saúde (opcional, vem desligado)
//   checkin_diario  o check-in do dia (energia, sono, humor, dor) dos últimos 7 dias com sinal de alerta (lib/checkin-diario.js; ligado por padrão)
// Cada sinal é uma escolha do personal (padrão dele e exceção por aluno): ver `atencao` em lib/regras.js.
// Também calcula o último contato com cada aluno, que aparece no cartão da lista.

const { emLotes, lerPaginas } = require('./atividade');
const { efetivas, automacaoDoAluno } = require('./regras');
const { configuracao } = require('./automacoes');
const { hojeBR, diaDe, somarDias } = require('./agenda');
const { lerGuardada } = require('./saude');
const { lerGuardado, VERMELHAS } = require('./diagnostico');
const { ciclosEncerrados } = require('./ciclo');
const { checkinsDeVarios, leiturasDosCheckins } = require('./checkin-diario');

const DIA_MS = 24 * 60 * 60 * 1000;
const JANELA_FALTAS_DIAS = 21;
const JANELA_CONTATO_DIAS = 60;

// Último contato de cada aluno (timestamp em ms): conversa registrada pelo personal, aviso que o app mandou
// (push, lembrete, check-in da semana) e mensagens. Só olha os últimos 60 dias.
async function ultimoContato(supabase, treinadorId, agora) {
  const desde = new Date(agora - JANELA_CONTATO_DIAS * DIA_MS).toISOString();
  const mapa = new Map();
  const marcar = (id, iso) => {
    const t = Date.parse(iso);
    if (!id || Number.isNaN(t)) return;
    if (!mapa.has(id) || t > mapa.get(id)) mapa.set(id, t);
  };
  // Lidos por páginas: o banco corta em 1000 linhas e, com muitos alunos, 60 dias de avisos passam disso.
  const [contatos, avisos, envios] = await Promise.all([
    lerPaginas(() => supabase.from('contatos').select('aluno_id, created_at').eq('treinador_id', treinadorId).gte('created_at', desde)),
    lerPaginas(() => supabase.from('notificacoes').select('aluno_id, enviado_em, audience').eq('treinador_id', treinadorId).gte('enviado_em', desde)),
    lerPaginas(() => supabase.from('automacao_envios').select('aluno_id, enviado_em').eq('treinador_id', treinadorId).gte('enviado_em', desde)),
  ]);
  for (const c of contatos) marcar(c.aluno_id, c.created_at);
  // Aviso para o aluno tem "audience" (nome dele); os que chegam para o personal não têm.
  for (const n of avisos) if (n.audience) marcar(n.aluno_id, n.enviado_em);
  for (const e of envios) marcar(e.aluno_id, e.enviado_em);
  return mapa;
}

// Dias em que o aluno treinou (sessão com série feita) nas últimas semanas (padrão: 4).
async function diasDeTreino(supabase, alunoIds, agora, janela = 28) {
  const desde = new Date(agora - janela * DIA_MS).toISOString();
  const linhas = await emLotes(alunoIds, (lote) => supabase.from('treino_sessoes').select('aluno_id, iniciada_em, series_feitas').in('aluno_id', lote).gte('iniciada_em', desde));
  const dias = new Map();
  for (const s of linhas) {
    if (!(Number(s.series_feitas) > 0) || !s.iniciada_em) continue;
    const set = dias.get(s.aluno_id) || new Set();
    set.add(diaDe(s.iniciada_em));
    dias.set(s.aluno_id, set);
  }
  return dias;
}

// alunos: ativos do treinador (com `regras`, `created_at`). Devolve { alertas, contato: Map<alunoId, ms> }.
async function sinaisDoRadar(supabase, { treinador, alunos, agora = Date.now() }) {
  const alertas = [];
  const contato = await ultimoContato(supabase, treinador.id, agora);
  const ativos = alunos.filter((a) => a.status === 'ativo');
  if (!ativos.length) return { alertas, contato };
  const hoje = hojeBR(agora);
  const cfg = configuracao(treinador.automacoes);
  const ef = new Map(ativos.map((a) => [a.id, efetivas(treinador, a)]));
  const base = (a) => ({ alunoId: a.id, nome: a.nome, telefone: a.telefone });

  // Faltas: quantas nas últimas 3 semanas.
  if (ativos.some((a) => ef.get(a.id).atencao.faltas)) {
    const desde = new Date(agora - JANELA_FALTAS_DIAS * DIA_MS).toISOString();
    const { data: faltas } = await supabase.from('agenda_faltas').select('aluno_id, ocorrencia').eq('treinador_id', treinador.id).gte('ocorrencia', desde);
    const contagem = new Map();
    for (const f of faltas || []) {
      if (Date.parse(f.ocorrencia) > agora) continue; // aula desmarcada para o futuro ainda não é falta
      contagem.set(f.aluno_id, (contagem.get(f.aluno_id) || 0) + 1);
    }
    for (const a of ativos) {
      const regra = ef.get(a.id).atencao;
      const qtd = contagem.get(a.id) || 0;
      if (regra.faltas && qtd >= regra.faltasQtd) alertas.push({ ...base(a), tipo: 'faltas', dias: JANELA_FALTAS_DIAS, qtd });
    }
  }

  // Queda de frequência: dias treinados nas 2 últimas semanas contra as 2 anteriores.
  if (ativos.some((a) => ef.get(a.id).atencao.queda)) {
    const dias = await diasDeTreino(supabase, ativos.map((a) => a.id), agora);
    const corte = somarDias(hoje, -13); // últimos 14 dias: de `corte` até hoje
    for (const a of ativos) {
      if (!ef.get(a.id).atencao.queda) continue;
      const set = dias.get(a.id) || new Set();
      let recentes = 0;
      let anteriores = 0;
      for (const d of set) (d >= corte ? recentes++ : anteriores++);
      // Parou de vez já aparece como "sumiu"; aqui é o aluno que ainda vem, mas bem menos.
      if (anteriores >= 4 && recentes >= 1 && recentes * 2 <= anteriores) alertas.push({ ...base(a), tipo: 'queda', dias: 14, antes: anteriores, agora: recentes });
    }
  }

  // Check-in da semana: só cobra de quem recebe o pedido (aviso ligado para ele).
  const cobraCheckin = ativos.filter((a) => ef.get(a.id).atencao.checkin && automacaoDoAluno(a, 'bemestar', cfg.ativo.bemestar, treinador.regras));
  if (cobraCheckin.length) {
    const desde = new Date(agora - 90 * DIA_MS).toISOString();
    const { data: recebidos } = await supabase.from('notificacoes').select('aluno_id, enviado_em').eq('treinador_id', treinador.id).eq('tipo', 'checkin_recebido').gte('enviado_em', desde);
    const ultimo = new Map();
    for (const n of recebidos || []) {
      const t = Date.parse(n.enviado_em);
      if (!ultimo.has(n.aluno_id) || t > ultimo.get(n.aluno_id)) ultimo.set(n.aluno_id, t);
    }
    for (const a of cobraCheckin) {
      const ref = ultimo.get(a.id) || Date.parse(a.created_at) || agora;
      const dias = Math.floor((agora - ref) / DIA_MS);
      if (dias >= ef.get(a.id).atencao.checkinDias) alertas.push({ ...base(a), tipo: 'sem_checkin', dias });
    }
  }

  // Sem contato: opcional.
  for (const a of ativos) {
    const regra = ef.get(a.id).atencao;
    if (!regra.contato) continue;
    const ref = contato.get(a.id) || Date.parse(a.created_at) || agora;
    const dias = Math.floor((agora - ref) / DIA_MS);
    if (dias >= regra.contatoDias) alertas.push({ ...base(a), tipo: 'sem_contato', dias });
  }

  // Ciclo terminou: a periodização acabou e falta decidir o próximo. A aderência mínima para progredir é escolha do personal.
  const comCiclo = ativos.filter((a) => ef.get(a.id).atencao.ciclo);
  if (comCiclo.length) {
    const encerrados = await ciclosEncerrados(supabase, { alunos: comCiclo.map((a) => ({ id: a.id, minimo: ef.get(a.id).atencao.cicloAderencia })), agora });
    const porId = new Map(comCiclo.map((a) => [a.id, a]));
    for (const c of encerrados) alertas.push({ ...base(porId.get(c.alunoId)), tipo: 'ciclo', dias: c.semanasDepois, aderencia: c.aderencia, feitas: c.feitas, previstas: c.previstas, semanas: c.semanasTotais, decisao: c.decisao });
  }

  // Check-in diário: só os últimos 7 dias, e só o que pede atenção (a melhora aparece na ficha, não na lista).
  const comCheckin = ativos.filter((a) => ef.get(a.id).atencao.checkinDiario);
  if (comCheckin.length) {
    const porAluno = await checkinsDeVarios(supabase, comCheckin.map((a) => a.id), { dias: 14, agora });
    for (const a of comCheckin) {
      const leituras = leiturasDosCheckins(porAluno.get(a.id) || [], hoje).filter((l) => l.nivel === 'atencao');
      if (leituras.length) alertas.push({ ...base(a), tipo: 'checkin_diario', dias: 7, leituras });
    }
  }

  // Saúde pendente: o aluno respondeu "sim" em alguma pergunta do PAR-Q (ou informou, no diagnóstico, coração, gestação ou cirurgia recente)
  // e o personal ainda não registrou a liberação médica.
  const cobraSaude = ativos.filter((a) => ef.get(a.id).atencao.saude);
  if (cobraSaude.length) {
    const ids = cobraSaude.map((a) => a.id);
    const [comAlerta, fichas, diagnosticos] = await Promise.all([
      emLotes(ids, (lote) => supabase.from('anamneses').select('aluno_id').eq('termo_aceito', true).eq('alerta', true).in('aluno_id', lote)),
      emLotes(ids, (lote) => supabase.from('alunos').select('id, saude').in('id', lote)),
      emLotes(ids, (lote) => supabase.from('diagnosticos_aluno').select('aluno_id, respostas').in('aluno_id', lote)).catch(() => []),
    ]);
    const comParq = new Set(comAlerta.map((x) => x.aluno_id));
    for (const d of diagnosticos) if ((lerGuardado(d.respostas).condicoes || []).some((c) => VERMELHAS.includes(c))) comParq.add(d.aluno_id);
    const liberados = new Set(fichas.filter((f) => lerGuardada(f.saude).liberacao).map((f) => f.id));
    for (const a of cobraSaude) if (comParq.has(a.id) && !liberados.has(a.id)) alertas.push({ ...base(a), tipo: 'saude', dias: null });
  }

  return { alertas, contato };
}

module.exports = { sinaisDoRadar, ultimoContato, diasDeTreino, DIA_MS };
