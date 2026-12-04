// Avaliações físicas.
// GET  /api/avaliacoes[?alunoId=] — o aluno vê as dele; o treinador, as de um aluno seu.
// POST /api/avaliacoes — registra { tipo, data?, medidas, observacoes? }. O aluno registra a própria;
//      o treinador passa { alunoId } e registra a de um aluno seu. Quem não registrou é avisado
//      (treinador: caixa de entrada + push; aluno: feed + push).
// POST /api/avaliacoes?acao=comentar — treinador comenta uma avaliação ({ id, comentario }); o aluno é avisado.
// POST /api/avaliacoes?acao=pedir — treinador pede ao aluno uma avaliação ({ alunoId, tipo? }).
// POST /api/avaliacoes?acao=excluir — apaga um registro ({ id }): o aluno, os dele; o treinador, os que ele registrou.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { notificarAluno, pushTreinador } = require('../lib/notificar');
const { registrarEvento } = require('../lib/eventos');
const { porId, validarMedidas, calcular, paraPeriodo } = require('../lib/avaliacoes');

const DIA_MS = 24 * 60 * 60 * 1000;

function mapAvaliacao(a) {
  return {
    id: a.id,
    alunoId: a.aluno_id,
    tipo: a.tipo,
    data: a.data,
    medidas: a.medidas || {},
    resultado: a.resultado || {},
    observacoes: a.observacoes || null,
    origem: a.origem,
    comentarioTreinador: a.comentario_treinador || null,
    comentadoEm: a.comentado_em || null,
    criadoEm: a.created_at,
  };
}

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const dataBR = (iso) => String(iso).split('-').reverse().join('/');

// AAAA-MM-DD válido, não no futuro e de até 5 anos atrás. Sem data: hoje (fuso de Brasília).
function dataValida(texto) {
  const hoje = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (texto === undefined || texto === null || texto === '') return hoje;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || Number.isNaN(Date.parse(texto))) return null;
  if (texto > hoje) return null;
  if (Date.parse(hoje) - Date.parse(texto) > 5 * 365 * DIA_MS) return null;
  return texto;
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');
    const souAluno = auth.role === 'aluno';

    if (req.method === 'GET') {
      const alunoId = souAluno ? auth.alunoId : req.query.alunoId;
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      if (!souAluno) await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const { data, error } = await supabase.from('avaliacoes').select('*').eq('aluno_id', alunoId).order('data', { ascending: false }).order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      res.status(200).json({ avaliacoes: (data || []).map(mapAvaliacao) });
      return;
    }

    if (req.method !== 'POST') throw erro(405, 'Method not allowed');
    const body = req.body || {};
    const acao = req.query.acao;
    const alunoId = souAluno ? auth.alunoId : body.alunoId;

    if (acao === 'comentar') {
      requireRole(auth, 'treinador');
      const comentario = String(body.comentario || '').trim().slice(0, 600);
      if (!body.id || !comentario) throw erro(400, 'Escreva o comentário.');
      const { data: av } = await supabase.from('avaliacoes').select('id, aluno_id, tipo').eq('id', String(body.id)).maybeSingle();
      if (!av) throw erro(404, 'Avaliação não encontrada');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, av.aluno_id);
      const { error } = await supabase.from('avaliacoes').update({ comentario_treinador: comentario, comentado_em: new Date().toISOString() }).eq('id', av.id);
      if (error) throw error;
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: av.aluno_id, titulo: 'Seu treinador comentou sua avaliação', corpo: comentario.slice(0, 140), caminho: '/aluno/avaliacao?aba=avaliacoes' });
      res.status(200).json({ success: true });
      return;
    }

    if (acao === 'pedir') {
      requireRole(auth, 'treinador');
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const modelo = body.tipo ? porId[body.tipo] : null;
      if (body.tipo && !modelo) throw erro(400, 'Tipo de avaliação inválido.');
      // Um pedido a cada 12 horas por aluno (evita encher o celular dele de avisos).
      const desde = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
      const { data: recentes } = await supabase.from('notificacoes').select('id').eq('treinador_id', auth.treinadorId).eq('aluno_id', alunoId).eq('tipo', 'avaliacao_pedida').gte('enviado_em', desde).limit(1);
      if (recentes && recentes.length) throw erro(429, 'Você já pediu uma avaliação a este aluno há pouco. Espere algumas horas.');
      await notificarAluno(supabase, {
        treinadorId: auth.treinadorId,
        alunoId,
        titulo: 'Hora de registrar sua avaliação',
        corpo: modelo ? `Seu treinador pediu: ${modelo.nome}. Leva ${modelo.tempo}.` : 'Seu treinador pediu uma nova avaliação física para acompanhar sua evolução.',
        tipo: 'avaliacao_pedida',
        caminho: `/aluno/avaliacao?aba=avaliacoes${modelo ? `&nova=${modelo.id}` : ''}`,
      });
      res.status(200).json({ success: true });
      return;
    }

    if (acao === 'excluir') {
      if (!body.id) throw erro(400, 'id é obrigatório');
      const { data: av } = await supabase.from('avaliacoes').select('*').eq('id', String(body.id)).maybeSingle();
      if (!av) throw erro(404, 'Avaliação não encontrada');
      if (souAluno) {
        if (av.aluno_id !== auth.alunoId || av.origem !== 'aluno') throw erro(404, 'Avaliação não encontrada');
      } else {
        await assertAlunoDoTreinador(supabase, auth.treinadorId, av.aluno_id);
        if (av.origem !== 'treinador') throw erro(403, 'Só o aluno pode apagar o que ele mesmo registrou.');
      }
      const { error } = await supabase.from('avaliacoes').delete().eq('id', av.id);
      if (error) throw error;
      if (av.periodo_id) await supabase.from('periodos').delete().eq('id', av.periodo_id);
      res.status(200).json({ success: true });
      return;
    }

    if (acao) throw erro(400, 'Ação inválida.');

    // Registrar uma avaliação nova.
    if (!alunoId) throw erro(400, 'alunoId é obrigatório');
    if (!souAluno) await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
    const data = dataValida(body.data);
    if (!data) throw erro(400, 'Data inválida: use uma data de até 5 anos atrás, que não seja futura.');
    const { medidas, erro: msg } = validarMedidas(body.tipo, body.medidas);
    if (msg) throw erro(400, msg);

    const { data: aluno } = await supabase.from('alunos').select('id, nome, genero, idade, treinador_id').eq('id', alunoId).maybeSingle();
    if (!aluno) throw erro(404, 'Aluno não encontrado');
    const resultado = calcular(body.tipo, medidas, { genero: aluno.genero, idade: aluno.idade });

    // Ponto na evolução do corpo (peso, cintura, % de gordura), quando houver algum desses números.
    let periodoId = null;
    const ponto = paraPeriodo(medidas, resultado);
    if (ponto) {
      const { data: p, error: pErro } = await supabase
        .from('periodos')
        .insert({ aluno_id: alunoId, label: dataBR(data), ...ponto, origem: souAluno ? 'aluno' : 'treinador' })
        .select('id')
        .single();
      if (pErro) throw pErro;
      periodoId = p.id;
      // O peso mais recente alimenta o cálculo de calorias do cardio.
      if (ponto.peso !== null) await supabase.from('alunos').update({ peso_kg: ponto.peso }).eq('id', alunoId);
    }

    const { data: nova, error } = await supabase
      .from('avaliacoes')
      .insert({
        aluno_id: alunoId,
        tipo: body.tipo,
        data,
        medidas,
        resultado,
        observacoes: body.observacoes ? String(body.observacoes).trim().slice(0, 500) || null : null,
        origem: souAluno ? 'aluno' : 'treinador',
        periodo_id: periodoId,
      })
      .select('*')
      .single();
    if (error) throw error;
    await registrarEvento(supabase, 'avaliacao_registrada', { treinadorId: aluno.treinador_id, alunoId });

    const modelo = porId[body.tipo];
    if (souAluno) {
      await supabase.from('notificacoes').insert({
        treinador_id: auth.treinadorId,
        aluno_id: alunoId,
        titulo: 'Avaliação nova',
        corpo: `${aluno.nome} registrou: ${modelo.nome}. Veja e comente.`,
        tipo: 'avaliacao_recebida',
      });
      await pushTreinador(supabase, auth.treinadorId, { titulo: 'Avaliação nova', corpo: `${aluno.nome} registrou: ${modelo.nome}.`, caminho: `/treinador/alunos/${alunoId}` });
    } else {
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Nova avaliação registrada', corpo: `Seu treinador registrou: ${modelo.nome}. Veja sua evolução.`, caminho: '/aluno/avaliacao?aba=avaliacoes' });
    }

    res.status(200).json({ avaliacao: mapAvaliacao(nova) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
