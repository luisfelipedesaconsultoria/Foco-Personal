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
// POST /api/treinos-atribuidos?acao=trocar-exercicio  — o personal (atendimento presencial) ou o aluno, se o personal liberou
//      (regra treino.trocaExercicio), troca um exercício do dia de hoje enquanto nada foi feito nele. O personal manda
//      { exercicioId, nome, videoUrl?, dica? }; o aluno manda { exercicioId, substitutoId } (nome, vídeo e dica vêm da
//      biblioteca). Vale só para o dia atual (o programa não muda).
// GET  /api/treinos-atribuidos?acao=biblioteca-troca — aluno com a troca liberada: a biblioteca do personal para escolher o substituto.
// POST /api/treinos-atribuidos?acao=trocar-dia       — aluno escolhe o dia do programa.
// POST /api/treinos-atribuidos?acao=proximo-dia      — aluno avança para o próximo dia.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, comoAluno, requireRole } = require('../lib/auth-server');
const { notificarAluno, avisarTreinador } = require('../lib/notificar');
const { exigirAcesso, estaBloqueado } = require('../lib/bloqueio');
const { sanitizarDias, treinoDoDia, semanaAtual, semanaExibida, linkSeguro } = require('../lib/programa');
const { registrarEvento } = require('../lib/eventos');
const { abrirSessao, sessaoAberta, fecharSessao, gravarFeedback } = require('../lib/sessoes');
const P = require('../lib/periodizacao');
const { exigirLiberacao } = require('../lib/saude');
const { aplicarComplementos, bibliotecaDoTreinador } = require('../lib/complementos');
const { aplicarMetodos } = require('../lib/metodos-auto');
const { sanitizarExtras } = require('../lib/metodos');
const { efetivas } = require('../lib/regras');
const { MODOS: MODOS_LIBERACAO, semanaLiberavel, ROTULO_MOTIVO } = require('../lib/liberacao');
const { circuitoDeMobilidade } = require('../lib/circuito');
const { travasDeCarga, ultimaSessaoPorExercicio, feedbacksRecentes, treinoIntacto, sessoesDoPrograma, estadoDaSemana, treinoDoDiaComSemana, filaDoPrograma } = require('../lib/treino-fila');

// Vídeos que a primeira versão da biblioteca usava (longos, com explicação): quem tem a biblioteca
// atualizada passa a ver o vídeo curto novo, mesmo em treinos atribuídos antes da troca.
const VIDEOS_ANTIGOS = new Set(require('../lib/catalogo/videos-antigos.json'));
const idDoVideo = (u) => {
  const m = String(u || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
};
const videoAntigo = (u) => VIDEOS_ANTIGOS.has(idDoVideo(u));

// O aluno só troca exercício se o personal liberou (padrão dele ou exceção deste aluno). O personal em atendimento sempre pode.
async function trocaLiberada(supabase, auth) {
  if (auth.registradoPor === 'treinador') return true;
  const [{ data: trein }, { data: alu }] = await Promise.all([
    supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', auth.treinadorId).maybeSingle(),
    supabase.from('alunos').select('regras').eq('id', auth.alunoId).maybeSingle(),
  ]);
  return !!efetivas(trein || {}, alu || {}).treino.trocaExercicio;
}

// Mobilidade e alongamento seguidos viram um circuito, também quando o personal os incluiu à mão (a categoria vem da
// biblioteca, pelo id do exercício; sem ela vale o nome). Quem já tem método próprio é respeitado.
async function mobilidadeEmCircuito(supabase, dias) {
  const categorias = new Map();
  try {
    const ids = [...new Set(dias.flatMap((d) => d.exercicios.map((e) => e.exercicioId).filter(Boolean)))];
    if (ids.length) {
      const { data } = await supabase.from('exercicios').select('id, categoria').in('id', ids);
      for (const e of data || []) categorias.set(e.id, e.categoria);
    }
  } catch (_) {
    // sem a categoria, o nome basta
  }
  return dias.map((d) => ({
    ...d,
    exercicios: circuitoDeMobilidade(d.exercicios.map((e) => ({ ...e, categoria: categorias.get(e.exercicioId) }))).map(({ categoria, ...resto }) => resto),
  }));
}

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

// A periodização do programa para a tela: o aluno recebe só o resumo da semana; o treinador, o ciclo inteiro.
function infoPeriodizacao(per, estado, diaAtual, completo) {
  if (!per || !per.semanas || !per.semanas.length) return null;
  const modelo = P.MODELOS[per.modelo] || null;
  const saida = {
    modelo: per.modelo,
    nome: per.nome,
    ajuste: per.ajuste,
    total: per.semanas.length,
    resumo: estado ? P.resumoParaAluno(per, estado, diaAtual) : null,
    explicacao: modelo ? modelo.paraAluno || modelo.resumo : null,
    porque: per.porque || null,
    orientacao: per.orientacao || null,
    ciclo: estado ? P.resumoCiclo(per, estado) : null,
    fase: estado ? P.faseDoAluno(per, estado) : null,
  };
  if (completo) {
    Object.assign(saida, {
      liberacao: per.liberacao || { modo: 'sistema', liberadas: [] },
      aguardando: !!(estado && estado.aguardando),
      motivoAguardo: estado ? estado.motivoAguardo || null : null,
      proximaSemana: estado ? estado.proximaSemana || null : null,
      inicio: per.inicio,
      sessoesPorSemana: per.sessoesPorSemana,
      semanas: per.semanas,
      semanaAtual: estado ? estado.indice + 1 : 1,
      retorno: !!(estado && estado.retorno),
      diasParado: estado ? estado.diasParado : 0,
      fim: !!(estado && estado.fim),
      variaveis: per.variaveis || null,
      evidencia: modelo ? modelo.evidencia : null,
      paraQuem: modelo ? modelo.paraQuem : null,
    });
  }
  return saida;
}

function toClient(t, { completo = false, fila = null } = {}) {
  if (!t) return null;
  const prog = t.programa && Array.isArray(t.programa.dias) ? t.programa : null;
  const diaAtual = (t.treino_hoje && t.treino_hoje.diaIndex) || 0;
  return {
    id: t.id,
    blocoNome: t.bloco_nome,
    // Com periodização, a semana é a do ciclo (avança por treino feito); sem ela, conta o calendário desde a atribuição.
    ...semanaExibida(
      prog ? (prog.periodizacao && fila && fila.estado ? Math.min(fila.estado.indice + 1, fila.estado.total) : semanaAtual(t)) : t.semana_numero,
      prog && prog.periodizacao && prog.periodizacao.semanas ? prog.periodizacao.semanas.length : t.semanas_totais,
    ),
    planoSemana: t.plano_semana || [],
    treinoHoje: t.treino_hoje || {},
    programa: prog
      ? {
          descricao: prog.descricao || null,
          diaAtual,
          sugerido: fila ? fila.sugerido : null,
          avancarPara: fila ? fila.avancarPara : null,
          sincronizar: fila ? !!fila.sincronizar : false,
          periodizacao: infoPeriodizacao(prog.periodizacao, fila && fila.estado, diaAtual, completo),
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

// A semana ficou segurada à espera do personal (modo "personal" ou "travas")? Avisa uma vez por semana, com o motivo; o toque abre o aluno.
async function avisarSemanaSegurada(supabase, treino, fila, treinadorId) {
  const per = treino && treino.programa && treino.programa.periodizacao;
  const estado = fila && fila.estado;
  if (!per || !per.liberacao || !estado || !estado.aguardando || (per.liberacao.avisoSemana || null) === estado.proximaSemana) return;
  try {
    const programa = { ...treino.programa, periodizacao: { ...per, liberacao: { ...per.liberacao, avisoSemana: estado.proximaSemana } } };
    await supabase.from('treinos_atribuidos').update({ programa }).eq('id', treino.id);
    const { data: aluno } = await supabase.from('alunos').select('nome').eq('id', treino.aluno_id).maybeSingle();
    const texto = (ROTULO_MOTIVO[estado.motivoAguardo] || '').replace('Você relatou', 'Relatou').replace('Os dois últimos treinos foram', 'Os dois últimos foram').replace('Aguardando o seu personal liberar a próxima semana.', 'A próxima semana espera a sua liberação.');
    await avisarTreinador(supabase, treinadorId, { regra: 't_semana', alunoId: treino.aluno_id, titulo: `Liberar a semana ${estado.proximaSemana}?`, corpo: `${(aluno && aluno.nome) || 'Aluno'}: ${texto}`.slice(0, 200), tipo: 'semana_aguardando', caminho: `/treinador/alunos/${treino.aluno_id}` });
  } catch (err) {
    console.error('Falha ao avisar a semana segurada:', err.message); // o aviso é extra: não derruba o treino do aluno
  }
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
    if (req.method === 'GET' || (req.method === 'POST' && ['reiniciar', 'trocar-dia', 'proximo-dia', 'marcar-serie', 'concluir-exercicio', 'trocar-exercicio', 'sincronizar', 'versao-curta'].includes(req.query.acao))) {
      auth = await comoAluno(supabase, auth, req);
    }

    // Mensalidade vencida além da tolerância (se o personal usa o bloqueio para este aluno): o treino fica pausado.
    // Leitura devolve "nada" em vez de erro; gravação recusa (402). O personal em atendimento presencial nunca é barrado.
    if (auth.role === 'aluno') {
      if (req.method === 'GET') {
        if (await estaBloqueado(supabase, auth)) {
          res.status(200).json(req.query.acao === 'historico' ? { ultimas: {}, sugestoes: {}, bloqueado: true } : { treino: null, bloqueado: true });
          return;
        }
      } else {
        await exigirAcesso(supabase, auth);
      }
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
      if (req.query.acao === 'biblioteca-troca') {
        if (auth.role !== 'aluno' || !(await trocaLiberada(supabase, { ...auth, treinadorId }))) {
          res.status(403).json({ error: 'A troca de exercício não está liberada para você.' });
          return;
        }
        const lista = await bibliotecaDoTreinador(supabase, treinadorId);
        res.status(200).json({ exercicios: lista.map((e) => ({ id: e.id, nome: e.nome, categoria: e.categoria, grupoMuscular: e.grupo_muscular, equipamento: e.equipamento || null, videoUrl: e.video_url })) });
        return;
      }
      if (req.query.acao === 'historico') {
        const { data: aberta } = await supabase.from('treino_sessoes').select('id').eq('aluno_id', alunoId).is('encerrada_em', null).maybeSingle();
        const ultimas = await ultimaSessaoPorExercicio(supabase, alunoId, aberta && aberta.id);
        const treinoAtual = await getLatest(supabase, alunoId);
        const fila = treinoAtual ? await filaDoPrograma(supabase, alunoId, treinoAtual) : null;
        const feedbacks = await feedbacksRecentes(supabase, alunoId, aberta && aberta.id);
        const per = treinoAtual && treinoAtual.programa && treinoAtual.programa.periodizacao;
        const semana = per && fila && fila.estado ? per.semanas[Math.min(fila.estado.indice, per.semanas.length - 1)] : null;
        const sugestoes = P.sugerirCargas({ exercicios: treinoAtual && treinoAtual.treino_hoje && treinoAtual.treino_hoje.exercicios, ultimas, feedbacks, leve: !!(semana && (semana.tipo === 'leve' || fila.estado.retorno)), travas: await travasDeCarga(supabase, treinadorId, alunoId) });
        // Modo "aprovar": aumento de carga só aparece para o aluno depois que o personal aprovar. Manter, reduzir e trocar
        // são conservadores e aparecem sempre.
        if (per && per.ajuste === 'aprovar') {
          for (const nome of Object.keys(sugestoes)) {
            if (sugestoes[nome].acao !== 'subir') continue;
            const ap = (per.aprovados || {})[nome];
            if (ap && ap.quando === sugestoes[nome].quando) sugestoes[nome].cargaSugerida = ap.carga;
            else delete sugestoes[nome];
          }
        }
        res.status(200).json({ ultimas, sugestoes });
        return;
      }
      const latest = await getLatest(supabase, alunoId);
      if (latest) await enriquecer(supabase, latest, treinadorId);
      const fila = latest ? await filaDoPrograma(supabase, alunoId, latest) : null;
      if (auth.role === 'aluno') await avisarSemanaSegurada(supabase, latest, fila, auth.treinadorId);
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
        let treino = atual.treino_hoje || {};
        await fecharAberta(supabase, auth.alunoId, treino);
        const dias0 = (atual.programa && atual.programa.dias) || [];
        const idx0 = Math.min(treino.diaIndex || 0, dias0.length - 1);
        if (atual.programa && atual.programa.periodizacao && idx0 >= 0 && dias0[idx0]) {
          treino = treinoDoDiaComSemana(atual.programa, idx0, estadoDaSemana(atual, await sessoesDoPrograma(supabase, auth.alunoId, atual)));
        } else {
          treino.exercicios = (treino.exercicios || []).map((e, i) => ({
            ...e,
            concluido: false,
            parcial: false,
            atual: i === 0,
            series: (e.series || []).map((s) => ({ ...s, feita: false })),
          }));
        }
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
        const treino = treinoDoDiaComSemana(atual.programa, alvo, estadoDaSemana(atual, await sessoesDoPrograma(supabase, auth.alunoId, atual)));
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: treino, updated_at: new Date().toISOString() }).eq('id', atual.id);
        if (error) throw error;
        res.status(200).json({ success: true, treino: toClient({ ...atual, treino_hoje: treino }) });
        return;
      }

      // Renova o treino de hoje: novo dia da fila (o de ontem já foi feito) e/ou nova semana da periodização.
      // Só mexe em treino intocado e sem sessão aberta.
      if (acao === 'sincronizar') {
        requireRole(auth, 'aluno');
        const atual = await getLatest(supabase, auth.alunoId);
        if (!atual || !atual.programa || !Array.isArray(atual.programa.dias) || !atual.programa.dias.length) {
          res.status(200).json({ success: true, mudou: false });
          return;
        }
        const fila = await filaDoPrograma(supabase, auth.alunoId, atual);
        if (!fila || !fila.sincronizar) {
          res.status(200).json({ success: true, mudou: false });
          return;
        }
        const alvo = fila.avancarPara != null ? fila.avancarPara : fila.atual;
        const treino = treinoDoDiaComSemana(atual.programa, alvo, fila.estado);
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: treino, updated_at: new Date().toISOString() }).eq('id', atual.id);
        if (error) throw error;
        res.status(200).json({ success: true, mudou: true, treino: toClient({ ...atual, treino_hoje: treino }) });
        return;
      }

      // Versão curta (cerca de 20 minutos) do treino de hoje, para os dias corridos. Só vale para hoje e antes de começar.
      if (acao === 'versao-curta') {
        requireRole(auth, 'aluno');
        const atual = await getLatest(supabase, auth.alunoId);
        if (!atual || !atual.treino_hoje || !(atual.treino_hoje.exercicios || []).length) {
          res.status(404).json({ error: 'Nenhum treino atribuído' });
          return;
        }
        if (!treinoIntacto(atual.treino_hoje) || (await sessaoAberta(supabase, auth.alunoId))) {
          res.status(400).json({ error: 'A versão curta só pode ser escolhida antes de começar o treino.' });
          return;
        }
        const treino = P.versaoCurta(atual.treino_hoje);
        const { error } = await supabase.from('treinos_atribuidos').update({ treino_hoje: treino, updated_at: new Date().toISOString() }).eq('id', atual.id);
        if (error) throw error;
        res.status(200).json({ success: true, treino: toClient({ ...atual, treino_hoje: treino }) });
        return;
      }

      if (acao === 'trocar-exercicio') {
        requireRole(auth, 'aluno');
        // Quem prescreve é o personal: o aluno só troca se o personal liberou essa função para ele.
        const porAluno = auth.registradoPor !== 'treinador';
        if (!(await trocaLiberada(supabase, auth))) {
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
        let escolhido = corpo;
        if (porAluno) {
          // O aluno escolhe da biblioteca do personal: nome, vídeo e dica vêm de lá, não do que o aparelho mandar.
          const { data: sub } = await supabase.from('exercicios').select('id, nome, video_url, explicacao, treinador_id, compartilhado').eq('id', String(corpo.substitutoId || '')).maybeSingle();
          if (!sub || !(sub.compartilhado || sub.treinador_id === auth.treinadorId)) {
            res.status(404).json({ error: 'Esse exercício não está na biblioteca do seu personal.' });
            return;
          }
          escolhido = { nome: sub.nome, videoUrl: sub.video_url, dica: sub.explicacao };
        }
        const nome = String(escolhido.nome || '').trim().slice(0, 120);
        if (!nome) {
          res.status(400).json({ error: 'Escolha o exercício que entra no lugar.' });
          return;
        }
        if (lista[i].concluido || (lista[i].series || []).some((s) => s.feita)) {
          res.status(400).json({ error: 'Esse exercício já foi começado. Encerre-o antes de trocar.' });
          return;
        }
        lista[i] = { ...lista[i], nome, videoUrl: linkSeguro(escolhido.videoUrl) || undefined, dica: escolhido.dica ? String(escolhido.dica).trim().slice(0, 600) : undefined, trocadoDe: lista[i].trocadoDe || lista[i].nome };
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
          // O que o método prescrito pediu além de repetições e carga (drops, mini-séries, se foi à falha...). Só campos conhecidos.
          const extras = sanitizarExtras((req.body || {}).extras);
          const series = exercicios[idx].series || [];
          const serie = series[serieIndex];
          if (serie && !serie.feita) {
            series[serieIndex] = { ...serie, reps: repsFeitas ?? serie.reps, carga: cargaFeita ?? serie.carga, feita: true, ...(extras ? { extras } : {}) };
            // A série fica ligada à sessão de treino aberta (aberta agora, se for a primeira).
            let sessaoId = null;
            try {
              sessaoId = (await abrirSessao(supabase, auth.alunoId, latest)).sessao.id;
            } catch (err) {
              console.error('Falha ao abrir a sessão de treino:', err.message);
            }
            // Histórico para "última vez" e evolução de carga (best-effort).
            const registro = {
              sessao_id: sessaoId,
              aluno_id: auth.alunoId,
              exercicio_nome: String(exercicios[idx].nome || '').slice(0, 120),
              serie_index: serieIndex,
              reps: series[serieIndex].reps ?? null,
              carga: series[serieIndex].carga ?? null,
            };
            // Se a coluna extras ainda não existir no banco, a série entra sem ela (o histórico principal nunca se perde).
            const gravado = await supabase.from('treino_registros').insert(extras ? { ...registro, extras } : registro);
            if (gravado.error && extras) await supabase.from('treino_registros').insert(registro);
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

      // Liberação das semanas da periodização: o personal libera a próxima semana (um toque) ou escolhe quem libera neste plano.
      if (acao === 'liberar-semana' || acao === 'modo-liberacao') {
        const atual = await getLatest(supabase, alunoId);
        const per = atual && atual.programa && atual.programa.periodizacao;
        if (!per) {
          res.status(404).json({ error: 'Esse aluno não tem periodização para liberar.' });
          return;
        }
        let lib = per.liberacao || { modo: 'sistema', liberadas: [] };
        if (acao === 'liberar-semana') {
          const n = Number(body.semana);
          if (!semanaLiberavel(n, per.semanas.length)) {
            res.status(400).json({ error: 'Semana inválida.' });
            return;
          }
          lib = { ...lib, liberadas: [...new Set([...(lib.liberadas || []), n])].sort((a, b) => a - b) };
        } else {
          if (!MODOS_LIBERACAO.includes(body.modo)) {
            res.status(400).json({ error: 'Escolha quem libera as semanas: sistema, personal ou travas.' });
            return;
          }
          lib = { ...lib, modo: body.modo };
        }
        const programa = { ...atual.programa, periodizacao: { ...per, liberacao: lib } };
        // O treino de hoje se renova quando o aluno abre o app (sincronizar): liberar não mexe no treino que ele já está fazendo.
        const { data, error } = await supabase.from('treinos_atribuidos').update({ programa, updated_at: new Date().toISOString() }).eq('id', atual.id).select().single();
        if (error) throw error;
        if (acao === 'liberar-semana') await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Semana nova liberada', corpo: `Seu personal liberou a semana ${Number(body.semana)} do seu treino.`, tipo: 'treino', caminho: '/aluno/treino', regra: 'treino_novo' }).catch(() => {});
        res.status(200).json({ success: true, treino: toClient(data, { completo: true, fila: await filaDoPrograma(supabase, alunoId, data) }) });
        return;
      }

      // Periodizar com alerta no PAR-Q e sem liberação médica registrada só vale se o personal deixou a regra de saúde desligada.
      if (body.periodizacao) await exigirLiberacao(supabase, { alunoId, treinadorId: auth.treinadorId });

      // O corpo traz os dias do programa. Um treino só (formato antigo, treinoHoje)
      // vira um programa de um dia.
      let dias = sanitizarDias(body.dias);
      if (!dias.length && body.treinoHoje) dias = sanitizarDias([{ nome: body.treinoHoje.title, exercicios: body.treinoHoje.exercicios }]);
      if (!dias.length) {
        res.status(400).json({ error: 'Inclua pelo menos um exercício no treino.' });
        return;
      }
      // Mobilidade, alongamento e cardio escolhidos pelo personal entram em cada dia (e saem se ele desmarcar).
      if (body.complementos !== undefined) dias = sanitizarDias(aplicarComplementos(dias, body.complementos, await bibliotecaDoTreinador(supabase, auth.treinadorId)));
      // Métodos avançados (dropset, super-set, rest-pause...): só entram se o personal escolheu; { metodos: [], intensidade } vazio tira os que o sistema pôs.
      if (body.metodos !== undefined) dias = sanitizarDias(aplicarMetodos(dias, body.metodos));
      dias = await mobilidadeEmCircuito(supabase, dias);
      const programa = { descricao: body.descricao ? String(body.descricao).slice(0, 300) : null, dias };
      const periodizacaoDoCorpo = (existente) => (body.periodizacao === undefined ? existente || null : P.sanitizarPeriodizacao(body.periodizacao, existente));
      const nomeBloco = String(blocoNome || dias[0].nome).trim().slice(0, 120);

      if (acao === 'atualizar-programa') {
        const atual = await getLatest(supabase, alunoId);
        if (!atual) {
          res.status(404).json({ error: 'Esse aluno ainda não tem treino atribuído.' });
          return;
        }
        const diaAtual = Math.min((atual.treino_hoje && atual.treino_hoje.diaIndex) || 0, dias.length - 1);
        // Editar os exercícios não derruba a periodização; o treino de hoje é refeito com a semana em que o aluno está.
        const per = periodizacaoDoCorpo(atual.programa && atual.programa.periodizacao);
        if (per) programa.periodizacao = per;
        const estado = per ? estadoDaSemana({ ...atual, programa }, await sessoesDoPrograma(supabase, alunoId, atual)) : null;
        const treino = treinoDoDiaComSemana(programa, diaAtual, estado);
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

      const perNova = periodizacaoDoCorpo(null);
      if (perNova) {
        // Quem libera as semanas: o que o personal escolheu para este plano, senão a regra dele (padrão + exceção do aluno).
        if (!perNova.liberacao || !(body.periodizacao && body.periodizacao.liberacao && body.periodizacao.liberacao.modo)) {
          const [{ data: trein }, { data: alu }] = await Promise.all([supabase.from('treinadores').select('regras').eq('id', auth.treinadorId).maybeSingle(), supabase.from('alunos').select('regras').eq('id', alunoId).maybeSingle()]);
          perNova.liberacao = { modo: efetivas(trein || {}, alu || {}).liberacao.musculacao, liberadas: [] };
        }
        programa.periodizacao = { ...perNova, inicio: new Date().toISOString() };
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
          treino_hoje: treinoDoDiaComSemana(programa, 0, perNova ? { indice: 0, total: perNova.semanas.length, retorno: false } : null),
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
