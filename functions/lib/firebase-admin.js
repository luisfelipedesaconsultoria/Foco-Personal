// Centraliza a inicialização do Admin SDK. Dentro do Cloud Functions as
// credenciais vêm automaticamente do ambiente (Application Default
// Credentials) — diferente da Vercel, não precisa mais de um JSON de conta
// de serviço em variável de ambiente (FIREBASE_SERVICE_ACCOUNT).

const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}

module.exports = admin;
