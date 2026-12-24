import { firebaseApp, FIREBASE_CONFIGURED, VAPID_KEY } from "./firebase";
import { apiPost } from "./api";
import { plataformaDe } from "./ambienteApp";

// Pede permissão, registra o aparelho no FCM e salva o token do aluno.
// Lança Error com mensagem pronta para mostrar.
export async function ativarPush() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") {
    throw new Error("Este navegador não suporta avisos. No iPhone, instale o app na tela inicial primeiro.");
  }
  if (!FIREBASE_CONFIGURED) throw new Error("Avisos indisponíveis: Firebase não configurado.");
  const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") throw new Error("Permissão negada. Libere os avisos nas configurações do navegador.");
  // O módulo de mensagens só é baixado aqui, quando alguém ativa os avisos (fora do pacote de abertura).
  const { getMessaging, getToken } = await import("firebase/messaging");
  const token = await getToken(getMessaging(firebaseApp), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  await apiPost("/api/save-push-token", { token, plataforma: plataformaDe(window) });
}
