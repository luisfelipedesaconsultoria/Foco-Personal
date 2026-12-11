// Recado em vídeo do treinador, mostrado como card na tela inicial do aluno.
//
// GET  /api/recados                 — aluno: recados que valem para ele (todos + só dele), do mais novo
//                                     para o mais antigo, com "visto". Treinador: os que ele publicou,
//                                     com quantos alunos já viram.
// GET  /api/recados?acao=url&id=<id> — link para assistir o arquivo (treinador dono ou aluno destinatário).
// POST /api/recados                 — treinador publica ({ titulo, mensagem, youtubeUrl | videoPath, alunoId? }).
// POST /api/recados?acao=visto&id=<id>   — aluno marca como visto.
// POST /api/recados?acao=excluir&id=<id> — treinador apaga o próprio recado (e o arquivo).
//
// O arquivo vai do celular direto para o Firebase Storage (recados/<uid>/..., ver storage.rules).
// Aqui a API confere que o arquivo existe, é vídeo e tem tamanho aceitável, e só entrega
// um link temporário a quem pode ver o recado.

const crypto = require('crypto');
const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { notificarAluno, notificarVarios } = require('../lib/notificar');
const { youtubeId } = require('../lib/youtube');

const MAX_BYTES = 100 * 1024 * 1024;
const BUCKET = process.env.STORAGE_BUCKET || undefined;
const bucket = () => admin.storage().bucket(BUCKET);

function erro(status, mensagem) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

// Link para assistir (30 min). Se a conta de serviço não puder assinar, cai para um
// link com token trocado a cada abertura (o anterior deixa de funcionar).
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

// O aluno pode ver este recado? (do treinador dele, para todos ou só para ele)
async function recadoDoAluno(supabase, auth, id) {
  const { data } = await supabase.from('recados_video').select('*').eq('id', id).eq('treinador_id', auth.treinadorId).maybeSingle();
  if (!data || (data.aluno_id && data.aluno_id !== auth.alunoId)) return null;
  return data;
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
    const acao = req.query.acao;
    const id = typeof req.query.id === 'string' ? req.query.id : '';

    if (req.method === 'GET') {
      if (acao === 'url') {
        let r = null;
        if (auth.role === 'aluno') r = await recadoDoAluno(supabase, auth, id);
        else {
          const { data } = await supabase.from('recados_video').select('*').eq('id', id).eq('treinador_id', auth.treinadorId).maybeSingle();
          r = data;
        }
        if (!r || !r.video_path) throw erro(404, 'Vídeo não encontrado');
        res.status(200).json({ url: await linkParaAssistir(r.video_path) });
        return;
      }

      if (auth.role === 'aluno') {
        const { data, error } = await supabase
          .from('recados_video')
          .select('id, titulo, mensagem, youtube_url, video_path, aluno_id, created_at')
          .eq('treinador_id', auth.treinadorId)
          .or(`aluno_id.is.null,aluno_id.eq.${auth.alunoId}`)
          .order('created_at', { ascending: false })
          .limit(10);
        if (error) throw error;
        const ids = (data || []).map((r) => r.id);
        const { data: vistos } = ids.length ? await supabase.from('recados_vistos').select('recado_id').eq('aluno_id', auth.alunoId).in('recado_id', ids) : { data: [] };
        const jaViu = new Set((vistos || []).map((v) => v.recado_id));
        res.status(200).json({
          recados: (data || []).map((r) => ({
            id: r.id,
            titulo: r.titulo,
            mensagem: r.mensagem,
            youtubeUrl: r.youtube_url,
            temArquivo: !!r.video_path,
            pessoal: !!r.aluno_id,
            criadoEm: r.created_at,
            visto: jaViu.has(r.id),
          })),
        });
        return;
      }

      const { data, error } = await supabase
        .from('recados_video')
        // recados_vistos liga recados e alunos por outro caminho: sem indicar a chave, a consulta fica ambígua.
        .select('id, titulo, mensagem, youtube_url, video_path, aluno_id, created_at, alunos!recados_video_aluno_id_fkey(nome)')
        .eq('treinador_id', auth.treinadorId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      const ids = (data || []).map((r) => r.id);
      const { data: vistos } = ids.length ? await supabase.from('recados_vistos').select('recado_id').in('recado_id', ids) : { data: [] };
      const contagem = {};
      for (const v of vistos || []) contagem[v.recado_id] = (contagem[v.recado_id] || 0) + 1;
      const { count: totalAlunos } = await supabase.from('alunos').select('id', { count: 'exact', head: true }).eq('treinador_id', auth.treinadorId).not('status', 'in', '(inativo,aguardando)');
      res.status(200).json({
        totalAlunos: totalAlunos || 0,
        recados: (data || []).map((r) => ({
          id: r.id,
          titulo: r.titulo,
          mensagem: r.mensagem,
          youtubeUrl: r.youtube_url,
          temArquivo: !!r.video_path,
          alunoId: r.aluno_id,
          alunoNome: r.alunos ? r.alunos.nome : null,
          criadoEm: r.created_at,
          vistos: contagem[r.id] || 0,
        })),
      });
      return;
    }

    if (req.method === 'POST') {
      if (acao === 'visto') {
        requireRole(auth, 'aluno');
        const r = await recadoDoAluno(supabase, auth, id);
        if (!r) throw erro(404, 'Recado não encontrado');
        const { error } = await supabase.from('recados_vistos').upsert({ recado_id: id, aluno_id: auth.alunoId }, { onConflict: 'recado_id,aluno_id', ignoreDuplicates: true });
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      requireRole(auth, 'treinador');

      if (acao === 'excluir') {
        const { data: r } = await supabase.from('recados_video').select('id, video_path').eq('id', id).eq('treinador_id', auth.treinadorId).maybeSingle();
        if (!r) throw erro(404, 'Recado não encontrado');
        const { error } = await supabase.from('recados_video').delete().eq('id', id).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        if (r.video_path) await bucket().file(r.video_path).delete().catch(() => {});
        res.status(200).json({ success: true });
        return;
      }

      const body = req.body || {};
      const titulo = String(body.titulo || '').trim().slice(0, 120);
      const mensagem = body.mensagem ? String(body.mensagem).trim().slice(0, 600) || null : null;
      if (!titulo) throw erro(400, 'Dê um título ao recado.');

      let youtubeUrl = null;
      let videoPath = null;
      let videoBytes = null;
      if (body.youtubeUrl) {
        const codigo = youtubeId(body.youtubeUrl);
        if (!codigo) throw erro(400, 'Cole um link do YouTube (youtube.com ou youtu.be).');
        youtubeUrl = `https://www.youtube.com/watch?v=${codigo}`;
      } else if (body.videoPath) {
        const path = String(body.videoPath);
        // Só aceita arquivo da própria pasta do treinador, sem truques de caminho.
        if (!path.startsWith(`recados/${auth.uid}/`) || path.includes('..') || path.split('/').length !== 3) throw erro(400, 'Vídeo inválido. Envie o arquivo de novo.');
        const [existe] = await bucket().file(path).exists();
        if (!existe) throw erro(400, 'O vídeo não chegou ao servidor. Tente enviar de novo.');
        const [meta] = await bucket().file(path).getMetadata();
        const bytes = Number(meta.size || 0);
        if (!String(meta.contentType || '').startsWith('video/') || bytes <= 0 || bytes > MAX_BYTES) {
          await bucket().file(path).delete().catch(() => {});
          throw erro(400, 'O arquivo precisa ser um vídeo de até 100 MB.');
        }
        videoPath = path;
        videoBytes = bytes;
      } else {
        throw erro(400, 'Grave um vídeo, envie um arquivo ou cole um link do YouTube.');
      }

      let alunoId = null;
      if (body.alunoId) {
        alunoId = String(body.alunoId);
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      }

      const { data, error } = await supabase
        .from('recados_video')
        .insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, titulo, mensagem, youtube_url: youtubeUrl, video_path: videoPath, video_bytes: videoBytes })
        .select('id')
        .single();
      if (error) throw error;

      // Avisa no feed e por push (best-effort: o recado já está publicado). O aviso leva o nome de quem
      // enviou: o remetente que o celular mostra é sempre o app, então o treinador precisa estar no texto.
      const { data: remetente } = await supabase.from('treinadores').select('nome').eq('id', auth.treinadorId).maybeSingle();
      const quem = remetente && remetente.nome ? String(remetente.nome).trim() : 'Seu treinador';
      const aviso = { treinadorId: auth.treinadorId, titulo: `${quem} deixou um recado em vídeo 🎬`, corpo: titulo, tipo: 'aviso', caminho: '/aluno', regra: 'recado' };
      try {
        if (alunoId) await notificarAluno(supabase, { ...aviso, alunoId });
        else if (body.avisar !== false) {
          const { data: alunos } = await supabase.from('alunos').select('id, nome, push_token').eq('treinador_id', auth.treinadorId).in('status', ['ativo', 'convite_enviado']);
          await notificarVarios(supabase, { ...aviso, alunos: alunos || [] });
        }
      } catch (err) {
        console.error('Falha ao avisar sobre o recado', err.message);
      }

      res.status(200).json({ success: true, id: data.id });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
