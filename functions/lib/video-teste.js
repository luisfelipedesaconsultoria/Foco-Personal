// Vídeo da execução de um teste físico, gravado pelo personal para comparar com os testes futuros do mesmo aluno.
// O arquivo vai do celular do personal direto ao Firebase Storage, na pasta dele (recados/<uid>/..., a mesma regra do
// recado em vídeo: só o personal grava, até 100 MB, só vídeo, e ninguém lê direto). Aqui a API confere o arquivo antes de
// aceitar o caminho e gera um link temporário para assistir. O aluno não recebe esse link.

const crypto = require('crypto');

const MAX_BYTES = 100 * 1024 * 1024;

// Forma do caminho aceita: recados/<uid>/<arquivo>, sem truques de pasta.
function caminhoValido(caminho, uid) {
  const p = typeof caminho === 'string' ? caminho : '';
  return !!uid && p.startsWith(`recados/${uid}/`) && !p.includes('..') && p.split('/').length === 3 && p.length <= 200;
}

function erro(status, mensagem) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

// `bucket` é o do Firebase Storage (entra de fora para os testes). Lança 400 se o arquivo não serve.
async function conferirVideo(bucket, caminho, uid) {
  if (!caminhoValido(caminho, uid)) throw erro(400, 'Vídeo da execução inválido. Grave de novo.');
  const arquivo = bucket.file(caminho);
  const [existe] = await arquivo.exists();
  if (!existe) throw erro(400, 'O vídeo da execução não chegou ao servidor. Tente enviar de novo.');
  const [meta] = await arquivo.getMetadata();
  const bytes = Number(meta.size || 0);
  if (!String(meta.contentType || '').startsWith('video/') || bytes <= 0 || bytes > MAX_BYTES) {
    await arquivo.delete().catch(() => {});
    throw erro(400, 'O arquivo da execução precisa ser um vídeo de até 100 MB.');
  }
  return { bytes };
}

// Link para assistir: URL assinada de 30 min; se a conta de serviço não puder assinar, link com token trocado a cada abertura.
async function linkParaAssistir(bucket, caminho) {
  const arquivo = bucket.file(caminho);
  try {
    const [url] = await arquivo.getSignedUrl({ version: 'v4', action: 'read', expires: Date.now() + 30 * 60 * 1000 });
    return url;
  } catch (err) {
    const token = crypto.randomUUID();
    await arquivo.setMetadata({ metadata: { firebaseStorageDownloadTokens: token } });
    return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(caminho)}?alt=media&token=${token}`;
  }
}

module.exports = { caminhoValido, conferirVideo, linkParaAssistir, MAX_BYTES };
