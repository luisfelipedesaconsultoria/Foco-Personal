// Ajustes da semana: o que o treinador precisa olhar nos treinos dos alunos, num lugar só.
//   - carga: sugestão de subir, manter, reduzir ou trocar, calculada dos feedbacks do aluno (dificuldade, dor, parou antes);
//   - ciclo: periodização acabou, aluno voltou de uma pausa ou está atrasado.
// GET  /api/ajustes                          — todos os itens (?resumo=1 devolve só as contagens)
// GET  /api/ajustes?acao=alternativas&nome=  — exercícios equivalentes (mesmo grupo muscular) para trocar por dor
// POST /api/ajustes?acao=aprovar             — { alunoId, exercicio, carga, quando }: libera a carga para o aluno
// POST /api/ajustes?acao=aprovar-tudo        — { alunoId? }: aprova todos os aumentos pendentes
// POST /api/ajustes?acao=dispensar           — { alunoId, chave }: tira o item da lista
// POST /api/ajustes?acao=trocar              — { alunoId, de, por: { nome, videoUrl } }: troca o exercício no programa inteiro

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole, assertAlunoDoTreinador } = require('../lib/auth-server');
const { notificarAluno } = require('../lib/notificar');
const { linkSeguro } = require('../lib/programa');
const P = require('../lib/periodizacao');
const { ultimaSessaoPorExercicio, feedbacksRecentes, filaDoPrograma, treinoDoDiaComSemana, treinoIntacto } = require('../lib/treino-fila');

const GUARDAR_MAX = 80;

// O resumo (usado no início do personal) varre todos os alunos: guarda o último por alguns minutos.
// Qualquer ação do próprio personal (aprovar, dispensar, trocar) limpa o guardado.
const RESUMO_TTL_MS = 5 * 60 * 1000;
const resumos = new Map();
const limparResumo = (treinadorId) => resumos.delete(treinadorId);

async function treinoAtual(supabase, alunoId) {
  const { data, error } = await supabase.from('treinos_atribuidos').select('*').eq('aluno_id', alunoId).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data;
}

const chaveDoItem = (nome, quando) => `${nome}|${quando || ''}`;

// Itens de um aluno. `per` pode não existir: aí só aparecem os avisos de carga (sempre automáticos para o aluno).
async function itensDoAluno(supabase, aluno, t) {
  const programa = t.programa;
  if (!programa || !Array.isArray(programa.dias) || !programa.dias.length) return [];
  const per = programa.periodizacao || null;
  const fila = await filaDoPrograma(supabase, aluno.id, t);
  const estado = fila && fila.estado;
  const itens = [];
  const base = { alunoId: aluno.id, alunoNome: aluno.nome };

  if (per && estado) {
    const dispensado = (k) => per.dispensados && per.dispensados[k];
    if (estado.fim && !dispensado(`ciclo|fim|${per.inicio}`)) {
      itens.push({ ...base, tipo: 'ciclo', acao: 'fim', chave: `ciclo|fim|${per.inicio}`, motivo: `O ciclo de ${estado.total} semanas terminou. Hora de renovar a periodização.`, status: 'pendente' });
    }
    if (estado.retorno) {
      itens.push({ ...base, tipo: 'ciclo', acao: 'retorno', chave: `ciclo|retorno|${estado.diasParado}`, motivo: `Voltando de uma pausa (${estado.diasParado} dias sem treinar): o app já deixou o treino mais leve.`, status: 'aviso' });
    } else if (estado.atrasado && !dispensado(`ciclo|atrasado|${Math.floor(estado.diasParado / 7)}`)) {
      itens.push({ ...base, tipo: 'ciclo', acao: 'atrasado', chave: `ciclo|atrasado|${Math.floor(estado.diasParado / 7)}`, motivo: `${estado.diasParado} dias sem treinar. A semana do ciclo está parada esperando o aluno.`, status: 'pendente' });
    }
  }

  const [ultimas, fbs] = await Promise.all([ultimaSessaoPorExercicio(supabase, aluno.id), feedbacksRecentes(supabase, aluno.id)]);
  const vistos = new Set();
  const exercicios = [];
  programa.dias.forEach((_, i) => {
    for (const e of treinoDoDiaComSemana(programa, i, estado).exercicios) {
      if (!vistos.has(e.nome)) {
        vistos.add(e.nome);
        exercicios.push(e);
      }
    }
  });
  const semana = per && estado ? per.semanas[Math.min(estado.indice, per.semanas.length - 1)] : null;
  const sug = P.sugerirCargas({ exercicios, ultimas, feedbacks: fbs, leve: !!(semana && (semana.tipo === 'leve' || estado.retorno)) });
  for (const nome of Object.keys(sug)) {
    const s = sug[nome];
    if (s.acao === 'manter') continue;
    const chave = chaveDoItem(nome, s.quando);
    if (per && per.dispensados && per.dispensados[chave]) continue;
    let status = 'aviso';
    if (s.acao === 'subir') {
      const ap = per && per.aprovados && per.aprovados[nome];
      status = per && per.ajuste === 'aprovar' ? (ap && ap.quando === s.quando ? 'aprovado' : 'pendente') : 'automatico';
    } else if (s.acao === 'trocar') status = 'pendente';
    itens.push({ ...base, tipo: s.acao === 'trocar' ? 'dor' : 'carga', acao: s.acao, exercicio: nome, de: s.cargaAtual, para: s.cargaSugerida, motivo: s.motivo, quando: s.quando, chave, status });
  }
  return itens;
}

async function todosOsItens(supabase, treinadorId, soAluno = null) {
  let consulta = supabase.from('alunos').select('id, nome, status').eq('treinador_id', treinadorId);
  if (soAluno) consulta = consulta.eq('id', soAluno);
  const { data: alunos, error } = await consulta;
  if (error) throw error;
  const ativos = (alunos || []).filter((a) => a.status !== 'inativo' && a.status !== 'aguardando');
  const itens = [];
  for (let i = 0; i < ativos.length; i += 6) {
    const lote = await Promise.all(
      ativos.slice(i, i + 6).map(async (a) => {
        try {
          const t = await treinoAtual(supabase, a.id);
          return t ? await itensDoAluno(supabase, a, t) : [];
        } catch (err) {
          console.error('Falha ao analisar o aluno para os ajustes:', err.message);
          return [];
        }
      })
    );
    itens.push(...lote.flat());
  }
  const peso = { pendente: 0, aviso: 1, aprovado: 2, automatico: 3 };
  const ordemAcao = { trocar: 0, fim: 1, atrasado: 2, reduzir: 3, subir: 4, retorno: 5 };
  return itens.sort((a, b) => (peso[a.status] - peso[b.status]) || ((ordemAcao[a.acao] ?? 9) - (ordemAcao[b.acao] ?? 9)) || a.alunoNome.localeCompare(b.alunoNome));
}

// Guarda só as últimas entradas de um mapa { chave: algo com `em` } para o programa não crescer sem fim.
function enxugar(mapa) {
  const entradas = Object.entries(mapa || {});
  if (entradas.length <= GUARDAR_MAX) return mapa || {};
  return Object.fromEntries(entradas.sort((a, b) => String((b[1] && b[1].em) || b[1]).localeCompare(String((a[1] && a[1].em) || a[1]))).slice(0, GUARDAR_MAX));
}

async function gravarPeriodizacao(supabase, t, per) {
  const programa = { ...t.programa, periodizacao: per };
  const { error } = await supabase.from('treinos_atribuidos').update({ programa, updated_at: new Date().toISOString() }).eq('id', t.id);
  if (error) throw error;
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');
    const q = req.query || {};

    if (req.method === 'GET') {
      if (q.acao === 'alternativas') {
        const nome = String(q.nome || '').trim().slice(0, 120);
        if (!nome) {
          res.status(400).json({ error: 'nome é obrigatório' });
          return;
        }
        const { data: origem } = await supabase.from('exercicios').select('nome, grupo_muscular, categoria').eq('nome', nome).limit(1).maybeSingle();
        if (!origem || !origem.grupo_muscular) {
          res.status(200).json({ alternativas: [] });
          return;
        }
        const { data, error } = await supabase
          .from('exercicios')
          .select('nome, grupo_muscular, categoria, equipamento, video_url, explicacao, treinador_id, compartilhado')
          .eq('grupo_muscular', origem.grupo_muscular)
          .neq('nome', nome)
          .or(`treinador_id.eq.${auth.treinadorId},compartilhado.eq.true`)
          .order('nome')
          .limit(60);
        if (error) throw error;
        // Mesma categoria primeiro (um composto troca melhor com outro composto).
        const lista = (data || []).sort((a, b) => Number(b.categoria === origem.categoria) - Number(a.categoria === origem.categoria)).slice(0, 12);
        res.status(200).json({ alternativas: lista.map((e) => ({ nome: e.nome, grupo: e.grupo_muscular, categoria: e.categoria, equipamento: e.equipamento || null, videoUrl: e.video_url || null })) });
        return;
      }
      if (q.alunoId) await assertAlunoDoTreinador(supabase, auth.treinadorId, q.alunoId);
      const guardado = q.resumo && !q.alunoId ? resumos.get(auth.treinadorId) : null;
      if (guardado && Date.now() - guardado.em < RESUMO_TTL_MS) {
        res.status(200).json(guardado.valor);
        return;
      }
      const itens = await todosOsItens(supabase, auth.treinadorId, q.alunoId || null);
      const pendentes = itens.filter((i) => i.status === 'pendente').length;
      const avisos = itens.filter((i) => i.status === 'aviso').length;
      const valor = q.resumo ? { pendentes, avisos, total: itens.length } : { itens, pendentes, avisos, total: itens.length };
      if (q.resumo && !q.alunoId) resumos.set(auth.treinadorId, { em: Date.now(), valor });
      res.status(200).json(valor);
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }
    const body = req.body || {};
    const acao = q.acao;
    limparResumo(auth.treinadorId);

    if (acao === 'aprovar-tudo') {
      const itens = (await todosOsItens(supabase, auth.treinadorId, body.alunoId || null)).filter((i) => i.acao === 'subir' && i.status === 'pendente');
      const porAluno = new Map();
      for (const i of itens) porAluno.set(i.alunoId, [...(porAluno.get(i.alunoId) || []), i]);
      for (const [alunoId, lista] of porAluno) {
        const t = await treinoAtual(supabase, alunoId);
        const per = t && t.programa && t.programa.periodizacao;
        if (!per) continue;
        const aprovados = { ...(per.aprovados || {}) };
        for (const i of lista) aprovados[i.exercicio] = { carga: i.para, quando: i.quando, em: new Date().toISOString() };
        await gravarPeriodizacao(supabase, t, { ...per, aprovados: enxugar(aprovados) });
      }
      res.status(200).json({ success: true, aprovados: itens.length });
      return;
    }

    if (!body.alunoId) {
      res.status(400).json({ error: 'alunoId é obrigatório' });
      return;
    }
    await assertAlunoDoTreinador(supabase, auth.treinadorId, body.alunoId);
    const t = await treinoAtual(supabase, body.alunoId);
    if (!t || !t.programa) {
      res.status(404).json({ error: 'Esse aluno ainda não tem treino atribuído.' });
      return;
    }
    const per = t.programa.periodizacao || null;

    if (acao === 'aprovar') {
      const carga = Number(body.carga);
      const nome = String(body.exercicio || '').trim().slice(0, 120);
      if (!per) {
        res.status(400).json({ error: 'Este aluno não tem periodização.' });
        return;
      }
      if (!nome || !Number.isFinite(carga) || carga <= 0 || carga > 999) {
        res.status(400).json({ error: 'Exercício e carga são obrigatórios.' });
        return;
      }
      const aprovados = { ...(per.aprovados || {}), [nome]: { carga: Math.round(carga * 2) / 2, quando: body.quando || null, em: new Date().toISOString() } };
      await gravarPeriodizacao(supabase, t, { ...per, aprovados: enxugar(aprovados) });
      res.status(200).json({ success: true });
      return;
    }

    if (acao === 'dispensar') {
      const chave = String(body.chave || '').slice(0, 200);
      if (!chave) {
        res.status(400).json({ error: 'chave é obrigatória' });
        return;
      }
      if (!per) {
        res.status(200).json({ success: true });
        return;
      }
      await gravarPeriodizacao(supabase, t, { ...per, dispensados: enxugar({ ...(per.dispensados || {}), [chave]: new Date().toISOString() }) });
      res.status(200).json({ success: true });
      return;
    }

    if (acao === 'trocar') {
      const de = String(body.de || '').trim().slice(0, 120);
      const por = body.por || {};
      const nomeNovo = String(por.nome || '').trim().slice(0, 120);
      if (!de || !nomeNovo) {
        res.status(400).json({ error: 'Informe o exercício que sai e o que entra.' });
        return;
      }
      const video = linkSeguro(por.videoUrl) || undefined;
      let trocados = 0;
      const dias = t.programa.dias.map((d) => ({
        ...d,
        exercicios: d.exercicios.map((e) => {
          if (e.nome !== de) return e;
          trocados += 1;
          return { ...e, nome: nomeNovo, videoUrl: video, exercicioId: undefined, trocadoDe: e.trocadoDe || de };
        }),
      }));
      if (!trocados) {
        res.status(404).json({ error: 'Esse exercício não está no programa do aluno.' });
        return;
      }
      const programa = { ...t.programa, dias };
      // O treino de hoje acompanha, se o aluno ainda não começou ele.
      let hoje = t.treino_hoje;
      if (hoje && treinoIntacto(hoje)) hoje = { ...hoje, exercicios: (hoje.exercicios || []).map((e) => (e.nome === de ? { ...e, nome: nomeNovo, videoUrl: video, dica: undefined, trocadoDe: e.trocadoDe || de } : e)) };
      const { error } = await supabase.from('treinos_atribuidos').update({ programa, treino_hoje: hoje, updated_at: new Date().toISOString() }).eq('id', t.id);
      if (error) throw error;
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: body.alunoId, titulo: 'Seu treino foi ajustado', corpo: `${de} foi trocado por ${nomeNovo}.`, tipo: 'treino', caminho: '/aluno/treino', regra: 'treino_novo' }).catch(() => {});
      res.status(200).json({ success: true, trocados });
      return;
    }

    res.status(400).json({ error: 'Ação desconhecida.' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
