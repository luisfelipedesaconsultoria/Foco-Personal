// Centraliza a inicialização do Admin SDK. Dentro do Cloud Functions as
// credenciais vêm automaticamente do ambiente (Application Default
// Credentials) — diferente da Vercel, não precisa mais de um JSON de conta
// de serviço em variável de ambiente (FIREBASE_SERVICE_ACCOUNT).
//
// O firebase-admin 14 removeu a forma antiga (admin.auth(), admin.messaging()...) e só tem a modular. Para não mexer nas
// dezenas de chamadas pelo código, este arquivo expõe a mesma interface de antes em cima da modular.

const { initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getMessaging } = require('firebase-admin/messaging');
const { getStorage } = require('firebase-admin/storage');

if (!getApps().length) {
  initializeApp();
}

module.exports = {
  initializeApp,
  get apps() {
    return getApps();
  },
  auth: () => getAuth(),
  messaging: () => getMessaging(),
  storage: () => getStorage(),
};
