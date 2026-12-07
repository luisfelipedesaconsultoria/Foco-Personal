// GET  /api/treinos-atribuidos?alunoId=<id>  — treino atual do aluno (o
//      aluno não precisa passar alunoId, usa o próprio). Inclui o programa
//      (dias A/B/C) quando houver.
// POST /api/treinos-atribuidos                — treinador atribui um programa
//      (um ou vários dias, tudo editável) a um aluno.
// POST /api/treinos-atribuidos?acao=atualizar-programa — treinador edita o
//      programa já atribuído.
// POST /api/treinos-atribuidos?acao=marcar-serie     — aluno atualiza uma série.
// POST /api/treinos-atribuidos?acao=concluir-exercicio — aluno encerra o exercício (inteiro ou pela metade:
//      { exercicioId, parcial, feedback: { dificuldade, dor, dorLocal, comentario, motivo } }).
//      O feedback fica gravado na sessão de treino (ver treino-sessoes.js e lib/sessoes.js).
// POST /api/treinos-atribuidos?acao=reiniciar        — aluno refaz o dia atual.
// POST /api/treinos-atribuidos?acao=trocar-exercicio  — atendimento presencial: o personal troca um exercício do dia de hoje
//      ({ exercicioId, nome, videoUrl?, dica? }) enquanto nada foi feito nele. Vale só para o dia atual (o programa não muda).
// POST /api/treinos-atribuidos?acao=trocar-dia       — aluno escolhe o dia do programa.
// POST /api/treinos-atribuidos?acao=proximo-dia      — aluno avança para o próximo dia.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, comoAluno, requireRole } = require('../lib/auth-server');
const { notificarAluno } = require('../lib/notificar');
const { sanitizarDias, treinoDoDia, semanaAtual, linkSeguro } = require('../lib/programa');
const { registrarEvento } = require('../lib/eventos');
const { abrirSessao, sessaoAberta, fecharSessao, gravarFeedback } = require('../lib/sessoes');
const { hojeBR, diaDe } = require('../lib/agenda');

// Vídeos que a primeira versão da biblioteca usava (longos, com explicação): quem tem a biblioteca
// atualizada passa a ver o vídeo curto novo, mesmo em treinos atribuídos antes da troca.
const VIDEOS_ANTIGOS = new Set(require('../lib/catalogo/videos-antigos.json'));
const idDoVideo = (u) => {
  const m = String(u || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
};
const videoAntigo = (u) => VIDEOS_ANTIGOS.has(idDoVideo(u));

// Fecha a sessão aberta (troca de dia, treino reiniciado...) sem perder o que já foi feito.
async function fecharAberta(supabase, alunoId, treinoHoje) {
  try {
    const aberta = await sessaoAberta(supabase, alunoId);
    if (aberta) await fecharSessao(supabase, aberta, { treinoHoje });
  } catch (err) {
    console.error('Falha ao fechar a sessão de treino:', err.message);
  }
}

async function getLatest(supabase, alunoId) {
  const { data, error } = await supabase
    .from('treinos_atribuidos')
    .select('*')
    .eq('aluno_id', alunoId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// undefined = não informado; null = informado mas inválido; número = ok.
function numeroOuUndefined(v, max) {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
}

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
  for (const r of data || []) {
    const quando = new Date(r.created_at).getTime();
    const atual = resultado[r.exercicio_nome];
    if (!atual) {
      resultado[r.exercicio_nome] = { quando: r.created_at, series: [{ serie: r.serie_index, reps: r.reps, carga: r.carga }] };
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

// Sugestão de carga: se na última sessão o aluno fechou TODAS as séries
// prescritas (reps iguais ou acima), sugere subir ~5% (no mínimo +1 kg),
// arredondado para 0,5 kg. É uma sugestão para o treinador/aluno avaliarem,
// não uma prescrição.
function sugerirCargas(treino, ultimas) {
  const sugestoes = {};
  for (const ex of (treino && treino.treino_hoje && treino.treino_hoje.exercicios) || []) {
    const ultima = ultimas[ex.nome];
    const prescritas = ex.series || [];
    if (!ultima || !prescritas.length || ultima.series.length < prescritas.length) continue;
    const completou = prescritas.every((s, i) => ultima.series[i] && ultima.series[i].reps >= (s.reps || 0));
    const cargas = ultima.series.map((s) => Number(s.carga)).filter((c) => Number.isFinite(c) && c > 0);
    if (!completou || !cargas.length) continue;
    const atual = Math.max(...cargas);
    const sugerida = Math.ceil(Math.max(atual + 1, atual * 1.05) * 2) / 2;
    sugestoes[ex.nome] = { cargaAtual: atual, cargaSugerida: sugerida };
  }
  return sugestoes;
}

// Completa, só na resposta, o link de vídeo e a explicação de exercícios que
// foram atribuídos antes de existirem (ou sem vídeo): busca pelo nome no banco
// compartilhado e no do treinador.
async function enriquecer(supabase, t, treinadorId) {
  const listas = [(t && t.treino_hoje && t.treino_hoje.exercicios) || [], ...(((t && t.programa && t.programa.dias) || []).map((d) => d.exercicios || []))];
  const exs = listas.flat();
  const nomes = [...new Set(exs.filter((e) => !e.videoUrl || !e.dica || videoAntigo(e.videoUrl)).map((e) => e.nome))];
  if (!nomes.length) return;
  const { data } = await supabase.from('exercicios').select('nome, video_url, explicacao, treinador_id, compartilhado').in('nome', nomes);
  const mapa = {};
  for (const r of data || []) {
    if (!r.compartilhado && r.treinador_id !== treinadorId) continue;
    if (!mapa[r.nome] || r.treinador_id === treinadorId) mapa[r.nome] = r;
  }
  for (const e of exs) {
    const r = mapa[e.nome];
    if (!r) continue;
    e.videoUrl = (e.videoUrl && !videoAntigo(e.videoUrl) ? e.videoUrl : r.video_url || e.videoUrl) || undefined;
    e.dica = r.explicacao || undefined;
  }
}

// O treino do dia está todo feito (cada exercício encerrado ou com todas as séries marcadas).
function treinoTodoFeito(hoje) {
  const exs = (hoje && hoje.exercicios) || [];
  return exs.length > 0 && exs.every((e) => e.concluido || ((e.series || []).length > 0 && e.series.every((s) => s.feita)));
}

// Fila do programa: o treino NÃO depende do dia da semana. O sugerido é o próximo depois do último que o aluno
// fez; quem faltou continua de onde parou. Devolve, por dia, quando foi feito pela última vez, o sugerido e,
// se o treino de hoje ficou parado num dia já feito em outro dia, para onde avançar.
async function filaDoPrograma(supabase, alunoId, t) {
  const dias = (t && t.programa && Array.isArray(t.programa.dias) && t.programa.dias) || [];
  if (!dias.length) return null;
  const n = dias.length;
  const feitoEm = dias.map(() => null);
  let ultimo = null;
  try {
    const { data } = await supabase
      .from('treino_sessoes')
      .select('treino_id, dia_index, iniciada_em, encerrada_em')
      .eq('aluno_id', alunoId)
      .not('encerrada_em', 'is', null)
      .order('iniciada_em', { ascending: false })
      .limit(60);
    for (const s of data || []) {
      // Sessões de um programa antigo (outro treino atribuído) não contam para este.
      if (s.treino_id && t.id && s.treino_id !== t.id) continue;
      if (!Number.isInteger(s.dia_index) || s.dia_index < 0 || s.dia_index >= n) continue;
      if (!ultimo) ultimo = s;
      if (!feitoEm[s.dia_index]) feitoEm[s.dia_index] = s.encerrada_em;
    }
  } catch (err) {
    console.error('Falha ao ler a fila do programa:', err.message);
  }
  const atual = Math.min((t.treino_hoje && t.treino_hoje.diaIndex) || 0, n - 1);
  const sugerido = ultimo ? (ultimo.dia_index + 1) % n : atual;
  // Treino de hoje parado num dia que já foi feito em outro dia: hoje é dia de começar o próximo da fila.
  let avancarPara = null;
  if (n > 1 && ultimo && treinoTodoFeito(t.treino_hoje) && diaDe(ultimo.encerrada_em) < hojeBR()) {
    const aberta = await sessaoAberta(supabase, alunoId).catch(() => null);
    if (!aberta) avancarPara = (atual + 1) % n;
  }
  return { feitoEm, sugerido, avancarPara };
}

function toClient(t, { completo = false, fila = null } = {}) {
  if (!t) return null;
  const prog = t.programa && Array.isArray(t.programa.dias) ? t.programa : null;
  const diaAtual = (t.treino_hoje && t.treino_hoje.diaIndex) || 0;
  return {
    id: t.id,
    blocoNome: t.bloco_nome,
    semanaNumero: prog ? semanaAtual(t) : t.semana_numero,
    semanasTotais: t.semanas_totais,
    planoSemana: t.plano_semana || [],
    treinoHoje: t.treino_hoje || {},
    programa: prog
      ? {
          descricao: prog.descricao || null,
          diaAtual,
          sugerido: fila ? fila.sugerido : null,
          avancarPara: fila ? fila.avancarPara : null,
          dias: prog.dias.map((d, i) => {
            const feitoEm = fila ? fila.feitoEm[i] || null : null;
            return completo
              ? { ...d, feitoEm }
              : { id: d.id, nome: d.nome, qtd: d.exercicios.length, exercicios: d.exercicios.map((e) => e.nome), feitoEm };
          }),
        }
      : null,
  };
}

function semanasOuNulo(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 1 && n <= 52 ? n : null;
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    let auth = await verifyRequestAuth(req, supabase);
    // Atendimento presencial: nas ações do aluno, o treinador age em nome do aluno dele (cabeçalho X-Aluno-Id).
    if (req.method === 'GET' || (req.method === 'POST' && ['reiniciar', 'trocar-dia', 'proximo-dia', 'marcar-serie', 'concluir-exercicio', 'trocar-exercicio'].includes(req.query.acao))) {
      auth = await comoAluno(supabase, auth, req);
    }

    if (req.method === 'GET') {
      let alunoId = auth.role === 'aluno' ? auth.alunoId : req.query.alunoId;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      let treinadorId = auth.treinadorId;
      if (auth.role === 'treinador') await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      if (auth.role === 'aluno') {
        const { data: a } = await supabase.from('alunos').select('treinador_id').eq('id', alunoId).maybeSingle();
        treinadorId = a && a.treinador_id;
      }
      if (req.query.acao === 'historico') {
        const { data: aberta } = await supabase.from('treino_sessoes').select('id').eq('aluno_id', alunoId).is('encerrada_em', null).maybeSingle();
        const ultimas = await ultimaSessaoPorExercicio(supabase, alunoId, aberta && aberta.id);
        const treinoAtual = await getLatest(supabase, alunoId);
        res.status(200).json({ ultimas, sugestoes: sugerirCargas(treinoAtual, ultimas) });
        return;
      }
      const latest = await getLatest(supabase, alunoId);
      if (latest) await enriquecer(supabase, latest, treinadorId);
      const fila = latest ? await filaDoPrograma(supabase, alunoId, latest) : null;
      res.status(200).json({ treino: toClient(latest, { completo: auth.role === 'treinador', fila }) });
      return;
    }

    if (req.method === 'POST') {
      const acao = req.query.acao;

      if (acao === 'reiniciar') {
        requireRole(auth, 'aluno');
        const atual = await getLatest(supabase, auth.alunoId);
        if (!atual) {
          res.status(404).json({ error: 'Nenhum treino atribuído' });
          return;
        }
        // Nova sessão do mesmo treino: zera o progresso do dia. O histórico de
        // cargas continua guardado em treino_registros.
        const treino = atual.treino_hoje || {};
        await fecharAberta(supabase, auth.alunoId, treino);
        treino.exercicios = (treino.exercicios || []).map((e, i) => ({
          ...e,
          concluido: false,
          parcial: false,
          atual: i === 0,
          series: (e.series || []).map((s) => ({ ...s, feita: false })),
        }));
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: treino, updated_at: new Date().toISOString() }).eq('id', atual.id);
        if (error) throw error;
        res.status(200).json({ success: true, treino: toClient({ ...atual, treino_hoje: treino }) });
        return;
      }

      if (acao === 'trocar-dia' || acao === 'proximo-dia') {
        requireRole(auth, 'aluno');
        const atual = await getLatest(supabase, auth.alunoId);
        const dias = atual && atual.programa && atual.programa.dias;
        if (!atual || !Array.isArray(dias) || !dias.length) {
          res.status(400).json({ error: 'Este treino não tem vários dias.' });
          return;
        }
        const diaAtual = (atual.treino_hoje && atual.treino_hoje.diaIndex) || 0;
        const alvo = acao === 'proximo-dia' ? (diaAtual + 1) % dias.length : Number((req.body || {}).diaIndex);
        if (!Number.isInteger(alvo) || alvo < 0 || alvo >= dias.length) {
          res.status(400).json({ error: 'Dia inválido.' });
          return;
        }
        await fecharAberta(supabase, auth.alunoId, atual.treino_hoje);
        const treino = treinoDoDia(dias[alvo], alvo);
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: treino, updated_at: new Date().toISOString() }).eq('id', atual.id);
        if (error) throw error;
        res.status(200).json({ success: true, treino: toClient({ ...atual, treino_hoje: treino }) });
        return;
      }

      if (acao === 'trocar-exercicio') {
        requireRole(auth, 'aluno');
        // Quem prescreve é o personal: o aluno comum não troca o exercício sozinho.
        if (auth.registradoPor !== 'treinador') {
          res.status(403).json({ error: 'Só o seu personal troca um exercício.' });
          return;
        }
        const atualTreino = await getLatest(supabase, auth.alunoId);
        if (!atualTreino) {
          res.status(404).json({ error: 'Nenhum treino atribuído' });
          return;
        }
        const hoje = atualTreino.treino_hoje || {};
        const lista = hoje.exercicios || [];
        const corpo = req.body || {};
        const i = lista.findIndex((e) => e.id === corpo.exercicioId);
        if (i === -1) {
          res.status(404).json({ error: 'Exercício não encontrado no treino de hoje' });
          return;
        }
        const nome = String(corpo.nome || '').trim().slice(0, 120);
        if (!nome) {
          res.status(400).json({ error: 'Escolha o exercício que entra no lugar.' });
          return;
        }
        if (lista[i].concluido || (lista[i].series || []).some((s) => s.feita)) {
          res.status(400).json({ error: 'Esse exercício já foi começado. Encerre-o antes de trocar.' });
          return;
        }
        lista[i] = { ...lista[i], nome, videoUrl: linkSeguro(corpo.videoUrl) || undefined, dica: corpo.dica ? String(corpo.dica).trim().slice(0, 600) : undefined, trocadoDe: lista[i].trocadoDe || lista[i].nome };
        hoje.exercicios = lista;
        const { error: errTroca } = await supabase.from('treinos_atribuidos').update({ treino_hoje: hoje, updated_at: new Date().toISOString() }).eq('id', atualTreino.id);
        if (errTroca) throw errTroca;
        res.status(200).json({ success: true, treino: toClient({ ...atualTreino, treino_hoje: hoje }) });
        return;
      }

      if (acao === 'marcar-serie' || acao === 'concluir-exercicio') {
        requireRole(auth, 'aluno');
        const latest = await getLatest(supabase, auth.alunoId);
        if (!latest) {
          res.status(404).json({ error: 'Nenhum treino atribuído' });
          return;
        }
        const treinoHoje = latest.treino_hoje || {};
        const exercicios = treinoHoje.exercicios || [];
        const { exercicioId } = req.body || {};
        const idx = exercicios.findIndex((e) => e.id === exercicioId);
        if (idx === -1) {
          res.status(404).json({ error: 'Exercício não encontrado no treino de hoje' });
          return;
        }

        if (acao === 'marcar-serie') {
          const { serieIndex } = req.body || {};
          // Reps e carga reais que o aluno fez (podem diferir do prescrito).
          const repsFeitas = numeroOuUndefined((req.body || {}).reps, 5000);
          const cargaFeita = numeroOuUndefined((req.body || {}).carga, 999);
          if (repsFeitas === null || cargaFeita === null) {
            res.status(400).json({ error: 'Repetições e carga devem ser números válidos.' });
            return;
          }
          const series = exercicios[idx].series || [];
          const serie = series[serieIndex];
          if (serie && !serie.feita) {
            series[serieIndex] = { ...serie, reps: repsFeitas ?? serie.reps, carga: cargaFeita ?? serie.carga, feita: true };
            // A série fica ligada à sessão de treino aberta (aberta agora, se for a primeira).
            let sessaoId = null;
            try {
              sessaoId = (await abrirSessao(supabase, auth.alunoId, latest)).sessao.id;
            } catch (err) {
              console.error('Falha ao abrir a sessão de treino:', err.message);
            }
            // Histórico para "última vez" e evolução de carga (best-effort).
            await supabase.from('treino_registros').insert({
              sessao_id: sessaoId,
              aluno_id: auth.alunoId,
              exercicio_nome: String(exercicios[idx].nome || '').slice(0, 120),
              serie_index: serieIndex,
              reps: series[serieIndex].reps ?? null,
              carga: series[serieIndex].carga ?? null,
            });
            await registrarEvento(supabase, 'primeiro_treino', { treinadorId: auth.treinadorId, alunoId: auth.alunoId, unico: true });
          }
          exercicios[idx].series = series;
        } else {
          const { parcial, feedback } = req.body || {};
          exercicios[idx].concluido = true;
          exercicios[idx].parcial = !!parcial && (exercicios[idx].series || []).some((s) => !s.feita);
          try {
            const { sessao } = await abrirSessao(supabase, auth.alunoId, latest);
            await gravarFeedback(supabase, { sessao, alunoId: auth.alunoId, exercicio: exercicios[idx], parcial: !!parcial, feedback });
          } catch (err) {
            console.error('Falha ao gravar o feedback do exercício:', err.message);
          }
          const proximoIdx = exercicios.findIndex((e, i) => i > idx && !e.concluido);
          exercicios.forEach((e, i) => (e.atual = i === proximoIdx));
        }

        treinoHoje.exercicios = exercicios;
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: treinoHoje, updated_at: new Date().toISOString() }).eq('id', latest.id);
        if (error) throw error;
        res.status(200).json({ success: true, treino: toClient({ ...latest, treino_hoje: treinoHoje }) });
        return;
      }

      requireRole(auth, 'treinador');
      const body = req.body || {};
      const { alunoId, blocoNome, semanasTotais, templateId } = body;
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);

      // O corpo traz os dias do programa. Um treino só (formato antigo, treinoHoje)
      // vira um programa de um dia.
      let dias = sanitizarDias(body.dias);
      if (!dias.length && body.treinoHoje) dias = sanitizarDias([{ nome: body.treinoHoje.title, exercicios: body.treinoHoje.exercicios }]);
      if (!dias.length) {
        res.status(400).json({ error: 'Inclua pelo menos um exercício no treino.' });
        return;
      }
      const programa = { descricao: body.descricao ? String(body.descricao).slice(0, 300) : null, dias };
      const nomeBloco = String(blocoNome || dias[0].nome).trim().slice(0, 120);

      if (acao === 'atualizar-programa') {
        const atual = await getLatest(supabase, alunoId);
        if (!atual) {
          res.status(404).json({ error: 'Esse aluno ainda não tem treino atribuído.' });
          return;
        }
        const diaAtual = Math.min((atual.treino_hoje && atual.treino_hoje.diaIndex) || 0, dias.length - 1);
        const treino = treinoDoDia(dias[diaAtual], diaAtual);
        const { data, error } = await supabase
          .from('treinos_atribuidos')
          .update({ bloco_nome: nomeBloco, semanas_totais: semanasOuNulo(semanasTotais), programa, treino_hoje: treino, updated_at: new Date().toISOString() })
          .eq('id', atual.id)
          .select()
          .single();
        if (error) throw error;
        // O aluno fica sabendo (feed e push) e o toque abre o treino. Falhar aqui não desfaz a edição.
        await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Seu treino foi ajustado', corpo: `${nomeBloco}: confira as mudanças antes do próximo treino.`, tipo: 'treino', caminho: '/aluno/treino', regra: 'treino_novo' }).catch(() => {});
        res.status(200).json({ success: true, treino: toClient(data, { completo: true }) });
        return;
      }

      const { data, error } = await supabase
        .from('treinos_atribuidos')
        .insert({
          aluno_id: alunoId,
          bloco_nome: nomeBloco,
          semana_numero: 1,
          semanas_totais: semanasOuNulo(semanasTotais),
          plano_semana: [],
          programa,
          treino_hoje: treinoDoDia(dias[0], 0),
        })
        .select()
        .single();
      if (error) throw error;

      // Conta o uso do template (best-effort: falhar aqui não desfaz a atribuição).
      if (templateId) {
        const { data: tpl } = await supabase.from('treinos_templates').select('id, usos, treinador_id, compartilhado').eq('id', templateId).maybeSingle();
        if (tpl && (tpl.treinador_id === auth.treinadorId || tpl.compartilhado)) {
          await supabase.from('treinos_templates').update({ usos: (tpl.usos || 0) + 1 }).eq('id', tpl.id);
        }
      }

      await registrarEvento(supabase, 'treino_atribuido', { treinadorId: auth.treinadorId, alunoId });
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Treino novo no seu app', corpo: `${nomeBloco}: ${dias.length === 1 ? '1 treino montado' : `${dias.length} treinos montados`}. Toque para ver.`, tipo: 'treino', caminho: '/aluno/treino', regra: 'treino_novo' }).catch(() => {});
      res.status(200).json({ success: true, treino: toClient(data, { completo: true }) });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
