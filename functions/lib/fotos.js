// Link para ver uma foto de avaliação (usado pelas avaliações e pela prova de progresso).

const crypto = require('crypto');
const admin = require('./firebase-admin');

const BUCKET = process.env.STORAGE_BUCKET || undefined;
const bucket = () => admin.storage().bucket(BUCKET);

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

module.exports = { urlFoto };
