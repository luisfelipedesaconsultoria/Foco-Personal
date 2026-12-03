// Service worker que recebe o push mesmo com o app fechado/em segundo plano.
// Precisa ficar na RAIZ do domínio publicado (não dentro de /app ou /static).

importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js');

// Repetir aqui as mesmas chaves públicas das VITE_FIREBASE_* (ver README)
// — o service worker roda isolado e não tem acesso às env vars do build.
firebase.initializeApp({
  apiKey: "AIzaSyDpZLcw16X-mX2rkIzv-JQYtOx-wgQ_7j4",
  authDomain: "foco-personal-app.firebaseapp.com",
  projectId: "foco-personal-app",
  storageBucket: "foco-personal-app.firebasestorage.app",
  messagingSenderId: "364000930145",
  appId: "1:364000930145:web:e7d9fbe492d23e492fbd20",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  // Mensagem com "notification": o próprio Firebase já exibe o aviso. Exibir de novo aqui fazia cada
  // aviso aparecer DUAS vezes. Só mostramos à mão as mensagens que chegam apenas com dados.
  if (payload.notification) return;
  const { title, body } = payload.data || {};
  self.registration.showNotification(title || "Novo aviso", {
    body: body || "",
    icon: "/icon-192.png",
    badge: "/badge-96.png",
  });
});
