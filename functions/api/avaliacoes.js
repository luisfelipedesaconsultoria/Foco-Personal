// Avaliações físicas.
// GET  /api/avaliacoes[?alunoId=] — o aluno vê as dele; o treinador, as de um aluno seu.
// POST /api/avaliacoes — registra { tipo, data?, medidas, fotos?, consentimentoFotos?, observacoes? }. `tipo` é um modelo
//      pronto (basica, circunferencias...) ou o id de um modelo personalizado do treinador. Fotos: [{ campo, path }]
//      já enviadas ao Storage (fotos/<uid>/...); exigem o consentimento do aluno. O aluno registra a própria;
//      o treinador passa { alunoId } e registra a de um aluno seu. Quem não registrou é avisado
//      (treinador: caixa de entrada + push; aluno: feed + push).
// POST /api/avaliacoes?acao=comentar — treinador comenta uma avaliação ({ id, comentario }); o aluno é avisado.
// POST /api/avaliacoes?acao=pedir — treinador pede ao aluno uma avaliação ({ alunoId, tipo? }).
// POST /api/avaliacoes?acao=excluir — apaga um registro ({ id }): o aluno, os dele; o treinador, os que ele registrou.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const crypto = require('crypto');
const admin = require('../lib/firebase-admin');
const { notificarAluno, pushTreinador } = require('../lib/notificar');
const { registrarEvento } = require('../lib/eventos');
const { porId, validarMedidas, validarMedidasCampos, calcular, paraPeriodo } = require('../lib/avaliacoes');

const DIA_MS = 24 * 60 * 60 * 1000;
const BUCKET = process.env.STORAGE_BUCKET || undefined;
const bucket = () => admin.storage().bucket(BUCKET);
const MAX_FOTO_BYTES = 10 * 1024 * 1024;
const MAX_FOTOS = 6;

// Link para ver uma foto: ninguém lê o Storage direto, só quem a API autoriza e entrega o link.
// 1) URL assinada de 30 min (precisa de permissão da conta de serviço para assinar).
// 2) Sem essa permissão (era o motivo de as fotos salvas não aparecerem), usa o link com token do Firebase Storage:
//    o token é criado uma vez por foto e reaproveitado, para um link já entregue não quebrar quando outro é pedido.
async function urlFoto(path) {
  const file = bucket().file(path);
  try {
    const [url] = await file.getSignedUrl({ version: 'v4', action: 'read', expires: Date.now() + 30 * 60 * 1000 });
    return url;
  } catch (err) {
    console.warn('Foto sem URL assinada, usando link com token:', err.message);
  }
  try {
    const [meta] = await file.getMetadata();
    let token = String((meta.metadata && meta.metadata.firebaseStorageDownloadTokens) || '').split(',')[0];
    if (!token) {
      token = crypto.randomUUID();
      await file.setMetadata({ metadata: { firebaseStorageDownloadTokens: token } });
    }
    return `https://firebasestorage.googleapis.com/v0/b/${bucket().name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
  } catch (err) {
    console.error('Não foi possível gerar o link da foto:', err.message);
    return null;
  }
}

async function mapAvaliacao(a) {
  const fotos = Array.isArray(a.fotos) ? a.fotos : [];
  const rotulos = Object.fromEntries(((a.esquema || []).filter((c) => c.tipo === 'foto')).map((c) => [c.key, c.label]));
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
    nomeModelo: a.nome_modelo || (porId[a.tipo] && porId[a.tipo].nome) || 'Avaliação',
    esquema: Array.isArray(a.esquema) ? a.esquema : null,
    fotos: await Promise.all(fotos.map(async (f) => ({ campo: f.campo, rotulo: rotulos[f.campo] || f.campo, url: await urlFoto(f.path) }))),
  };
}

// Modelo de avaliação: pronto (do app) ou personalizado do treinador do aluno.
async function resolverModelo(supabase, treinadorId, tipo) {
  if (porId[tipo]) return { nome: porId[tipo].nome, tempo: porId[tipo].tempo, esquema: null };
  if (!/^[0-9a-f-]{36}$/.test(String(tipo))) return null;
  const { data: m } = await supabase.from('avaliacao_modelos').select('id, nome, campos').eq('id', tipo).eq('treinador_id', treinadorId).maybeSingle();
  return m ? { nome: m.nome, tempo: null, esquema: m.campos || [] } : null;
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
      res.status(200).json({ avaliacoes: await Promise.all((data || []).map(mapAvaliacao)) });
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
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId: av.aluno_id, titulo: 'Seu treinador comentou sua avaliação', corpo: comentario.slice(0, 140), caminho: '/aluno/avaliacao?aba=avaliacoes', regra: 'avaliacao_evento' });
      res.status(200).json({ success: true });
      return;
    }

    if (acao === 'pedir') {
      requireRole(auth, 'treinador');
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const modelo = body.tipo ? await resolverModelo(supabase, auth.treinadorId, body.tipo) : null;
      if (body.tipo && !modelo) throw erro(400, 'Tipo de avaliação inválido.');
      // Um pedido a cada 12 horas por aluno (evita encher o celular dele de avisos).
      const desde = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
      const { data: recentes } = await supabase.from('notificacoes').select('id').eq('treinador_id', auth.treinadorId).eq('aluno_id', alunoId).eq('tipo', 'avaliacao_pedida').gte('enviado_em', desde).limit(1);
      if (recentes && recentes.length) throw erro(429, 'Você já pediu uma avaliação a este aluno há pouco. Espere algumas horas.');
      await notificarAluno(supabase, {
        treinadorId: auth.treinadorId,
        alunoId,
        titulo: 'Hora de registrar sua avaliação',
        corpo: modelo ? `Seu treinador pediu: ${modelo.nome}.${modelo.tempo ? ` Leva ${modelo.tempo}.` : ''}` : 'Seu treinador pediu uma nova avaliação física para acompanhar sua evolução.',
        tipo: 'avaliacao_pedida',
        caminho: `/aluno/avaliacao?aba=avaliacoes${body.tipo ? `&nova=${body.tipo}` : ''}`,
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
      for (const foto of Array.isArray(av.fotos) ? av.fotos : []) await bucket().file(foto.path).delete().catch(() => {});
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
    const { data: aluno } = await supabase.from('alunos').select('id, nome, genero, idade, treinador_id, consentimento_fotos_em').eq('id', alunoId).maybeSingle();
    if (!aluno) throw erro(404, 'Aluno não encontrado');
    const modelo = await resolverModelo(supabase, aluno.treinador_id, body.tipo);
    if (!modelo) throw erro(400, 'Tipo de avaliação inválido.');

    // Fotos: só de campos de foto do modelo, da pasta de quem está enviando, imagens de até 10 MB.
    const fotosEntrada = Array.isArray(body.fotos) ? body.fotos : [];
    const camposFoto = new Set((modelo.esquema || []).filter((c) => c.tipo === 'foto').map((c) => c.key));
    if (fotosEntrada.length > MAX_FOTOS) throw erro(400, `No máximo ${MAX_FOTOS} fotos por avaliação.`);
    const fotos = [];
    for (const f of fotosEntrada) {
      const path = String((f && f.path) || '');
      if (!camposFoto.has(f && f.campo)) throw erro(400, 'Foto inválida para este modelo.');
      if (!path.startsWith(`fotos/${auth.uid}/`) || path.includes('..') || path.split('/').length !== 3) throw erro(400, 'Foto inválida. Envie de novo.');
      const [existe] = await bucket().file(path).exists();
      if (!existe) throw erro(400, 'A foto não chegou ao servidor. Tente enviar de novo.');
      const [meta] = await bucket().file(path).getMetadata();
      if (!String(meta.contentType || '').startsWith('image/') || Number(meta.size || 0) <= 0 || Number(meta.size) > MAX_FOTO_BYTES) {
        await bucket().file(path).delete().catch(() => {});
        throw erro(400, 'A foto precisa ser uma imagem de até 10 MB.');
      }
      fotos.push({ campo: f.campo, path });
    }
    if (fotos.length && !aluno.consentimento_fotos_em) {
      if (body.consentimentoFotos !== true) throw erro(400, 'Para enviar fotos, é preciso o consentimento do aluno para o uso delas.');
      await supabase.from('alunos').update({ consentimento_fotos_em: new Date().toISOString(), consentimento_fotos_origem: souAluno ? 'aluno' : 'treinador' }).eq('id', alunoId);
    }

    const { medidas, erro: msg } = modelo.esquema ? validarMedidasCampos(modelo.esquema, body.medidas) : validarMedidas(body.tipo, body.medidas);
    if (msg) throw erro(400, msg);
    if (!Object.keys(medidas).length && !fotos.length) throw erro(400, 'Preencha pelo menos um item ou envie uma foto.');
    const resultado = calcular(modelo.esquema ? 'personalizado' : body.tipo, medidas, { genero: aluno.genero, idade: aluno.idade });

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
        nome_modelo: modelo.nome,
        esquema: modelo.esquema,
        fotos,
      })
      .select('*')
      .single();
    if (error) throw error;
    await registrarEvento(supabase, 'avaliacao_registrada', { treinadorId: aluno.treinador_id, alunoId });

    if (souAluno) {
      await supabase.from('notificacoes').insert({
        treinador_id: auth.treinadorId,
        aluno_id: alunoId,
        titulo: 'Avaliação nova',
        corpo: `${aluno.nome} registrou: ${modelo.nome}. Veja e comente.`,
        tipo: 'avaliacao_recebida',
      });
      await pushTreinador(supabase, auth.treinadorId, { titulo: 'Avaliação nova', corpo: `${aluno.nome} registrou: ${modelo.nome}.`, caminho: `/treinador/alunos/${alunoId}`, regra: 't_avaliacao' });
    } else {
      await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Nova avaliação registrada', corpo: `Seu treinador registrou: ${modelo.nome}. Veja sua evolução.`, caminho: '/aluno/avaliacao?aba=avaliacoes', regra: 'avaliacao_evento' });
    }

    res.status(200).json({ avaliacao: await mapAvaliacao(nova) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
