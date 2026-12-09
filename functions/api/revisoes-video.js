// GET  /api/revisoes-video — treinador vê a fila de revisão; aluno vê os próprios envios.
// GET  /api/revisoes-video?acao=url&id=<id> — link para assistir o vídeo (treinador dono ou o próprio aluno).
// POST /api/revisoes-video — aluno registra um vídeo já enviado ao Storage
//      ({ exercicioNome, videoPath }).
// POST /api/revisoes-video?acao=resolver — treinador aprova/pede repetição, com comentário.
//
// O arquivo vai do celular direto para o Firebase Storage (regras em
// storage.rules limitam cada aluno à própria pasta). Aqui a API confere que o
// arquivo existe, é vídeo e tem tamanho aceitável antes de aceitar o registro.

const crypto = require('crypto');
const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { notificarAluno, pushTreinador } = require('../lib/notificar');

const MAX_BYTES = 60 * 1024 * 1024;
const BUCKET = process.env.STORAGE_BUCKET || undefined;

function bucket() {
  return admin.storage().bucket(BUCKET);
}

// Link para assistir. Tenta URL assinada (30 min); se a conta de serviço não
// puder assinar, cai para um link com token que é trocado a cada abertura
// (o link anterior para de funcionar).
async function linkParaAssistir(path) {
  const file = bucket().file(path);
  try {
    const [url] = await file.getSignedUrl({ version: 'v4', action: 'read', expires: Date.now() + 30 * 60 * 1000 });
    return url;
  } catch (err) {
    const token = crypto.randomUUID();
    await file.setMetadata({ metadata: { firebaseStorageDownloadTokens: token } });
    return `https://firebasestorage.googleapis.com/v0/b/${bucket().name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
  }
}

// O vídeo só fica ligado à sessão de treino se ela for do próprio aluno.
async function sessaoDoAluno(supabase, sessaoId, alunoId) {
  if (typeof sessaoId !== 'string' || !/^[\w-]{1,64}$/.test(sessaoId)) return null;
  const { data } = await supabase.from('treino_sessoes').select('id').eq('id', sessaoId).eq('aluno_id', alunoId).maybeSingle();
  return data ? data.id : null;
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador', 'aluno');

    if (req.method === 'GET') {
      if (req.query.acao === 'url') {
        let q = supabase.from('revisoes_video').select('id, video_path, aluno_id, treinador_id').eq('id', req.query.id || '');
        q = auth.role === 'treinador' ? q.eq('treinador_id', auth.treinadorId) : q.eq('aluno_id', auth.alunoId);
        const { data: r, error } = await q.maybeSingle();
        if (error) throw error;
        if (!r || !r.video_path) {
          res.status(404).json({ error: 'Vídeo não encontrado' });
          return;
        }
        res.status(200).json({ url: await linkParaAssistir(r.video_path) });
        return;
      }

      let query = supabase.from('revisoes_video').select('*, alunos(nome)');
      query = auth.role === 'treinador' ? query.eq('treinador_id', auth.treinadorId) : query.eq('aluno_id', auth.alunoId);
      const { data, error } = await query.order('enviado_em', { ascending: false });
      if (error) throw error;
      res.status(200).json({
        revisoes: (data || []).map((r) => ({
          id: r.id,
          alunoId: r.aluno_id,
          alunoNome: r.alunos?.nome || null,
          exercicioNome: r.exercicio_nome,
          status: r.status,
          analiseIA: r.analise_ia,
          temVideo: !!r.video_path,
          // O arquivo é apagado depois do prazo de guarda (o tamanho fica registrado, o caminho não).
          videoApagado: !r.video_path && !!r.video_bytes,
          comentario: r.comentario,
          enviadoEm: r.enviado_em,
          resolvidoEm: r.resolvido_em,
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      if (req.query.acao === 'resolver') {
        requireRole(auth, 'treinador');
        const { id, status } = req.body || {};
        const comentario = req.body && req.body.comentario ? String(req.body.comentario).trim().slice(0, 500) : null;
        if (!id || !['aprovado', 'repetir'].includes(status)) {
          res.status(400).json({ error: 'id e status (aprovado|repetir) são obrigatórios' });
          return;
        }
        const { data: r, error } = await supabase
          .from('revisoes_video')
          .update({ status, comentario, resolvido_em: new Date().toISOString() })
          .eq('id', id)
          .eq('treinador_id', auth.treinadorId)
          .select('aluno_id, exercicio_nome')
          .maybeSingle();
        if (error) throw error;
        if (!r) {
          res.status(404).json({ error: 'Revisão não encontrada' });
          return;
        }
        // Avisa o aluno do resultado (feed + push).
        const exercicio = r.exercicio_nome || 'seu exercício';
        await notificarAluno(supabase, {
          treinadorId: auth.treinadorId,
          alunoId: r.aluno_id,
          titulo: status === 'aprovado' ? 'Técnica aprovada ✅' : 'Vamos ajustar a técnica',
          corpo: comentario || (status === 'aprovado' ? `Seu vídeo de ${exercicio} foi aprovado.` : `Seu treinador pediu para repetir ${exercicio}. Grave outro vídeo.`),
          tipo: 'aviso',
          caminho: '/aluno/treino',
          regra: 'correcao_respondida',
        });
        res.status(200).json({ success: true });
        return;
      }

      requireRole(auth, 'aluno');
      const { exercicioNome, videoPath, sessaoId } = req.body || {};
      const path = typeof videoPath === 'string' ? videoPath : '';
      // Só aceita arquivo da própria pasta do aluno, sem truques de caminho.
      if (!path.startsWith(`videos/${auth.uid}/`) || path.includes('..') || path.split('/').length !== 3) {
        res.status(400).json({ error: 'Vídeo inválido. Envie o arquivo de novo.' });
        return;
      }
      const [existe] = await bucket().file(path).exists();
      if (!existe) {
        res.status(400).json({ error: 'O vídeo não chegou ao servidor. Tente enviar de novo.' });
        return;
      }
      const [meta] = await bucket().file(path).getMetadata();
      const bytes = Number(meta.size || 0);
      if (!String(meta.contentType || '').startsWith('video/') || bytes <= 0 || bytes > MAX_BYTES) {
        await bucket().file(path).delete().catch(() => {});
        res.status(400).json({ error: 'O arquivo precisa ser um vídeo de até 60 MB.' });
        return;
      }

      const { error } = await supabase.from('revisoes_video').insert({
        aluno_id: auth.alunoId,
        treinador_id: auth.treinadorId,
        exercicio_nome: exercicioNome ? String(exercicioNome).slice(0, 120) : null,
        status: 'pendente',
        analise_ia: null,
        video_path: path,
        video_bytes: bytes,
        sessao_id: await sessaoDoAluno(supabase, sessaoId, auth.alunoId),
      });
      if (error) throw error;
      const { data: quem } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
      const corpoVideo = `${quem?.nome || 'Um aluno'} enviou um vídeo${exercicioNome ? ' de ' + String(exercicioNome).slice(0, 60) : ''}.`;
      await supabase.from('notificacoes').insert({ treinador_id: auth.treinadorId, aluno_id: auth.alunoId, audience: quem?.nome || null, titulo: 'Vídeo para correção', corpo: corpoVideo, tipo: 'video_correcao', destino: '/treinador/videos' });
      await pushTreinador(supabase, auth.treinadorId, { titulo: 'Vídeo para correção', corpo: corpoVideo, caminho: '/treinador/videos', regra: 't_video' });
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
