// Chaves públicas do Firebase — seguras por design (o controle de acesso vive
// nas regras do próprio Firebase, não no sigilo dessas chaves). Vêm de env
// vars do Vite (VITE_FIREBASE_*), configuradas no provedor de deploy.
// Sem elas configuradas, o app inteiro roda em modo demonstração.

import { initializeApp, getApps } from "firebase/app";
import { getAuth, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const FIREBASE_CONFIGURED = !!firebaseConfig.apiKey;

export const firebaseApp = FIREBASE_CONFIGURED
  ? getApps().length
    ? getApps()[0]
    : initializeApp(firebaseConfig)
  : null;

// A sessão fica salva no aparelho (IndexedDB, com localStorage de reserva): a pessoa continua
// conectada ao fechar e reabrir o app, inclusive no iPhone, onde o IndexedDB às vezes falha.
function iniciarAuth() {
  try {
    return initializeAuth(firebaseApp, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  } catch {
    return getAuth(firebaseApp); // já iniciado (recarga a quente em desenvolvimento)
  }
}
export const auth = FIREBASE_CONFIGURED ? iniciarAuth() : null;
// Só em teste automático: com VITE_AUTH_EMULATOR definido no build, o login fala com o emulador local
// do Firebase (nunca com o projeto real). Em produção a variável não existe e esta linha não faz nada.
if (auth && import.meta.env.VITE_AUTH_EMULATOR) connectAuthEmulator(auth, import.meta.env.VITE_AUTH_EMULATOR, { disableWarnings: true });
// E-mails do Firebase (redefinir senha, link de acesso) saem em português.
if (auth) auth.languageCode = "pt";
export const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;
export { firebaseConfig };
