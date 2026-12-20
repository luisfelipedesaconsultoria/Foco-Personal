// Service worker que recebe o push mesmo com o app fechado/em segundo plano.
// Precisa ficar na RAIZ do domínio publicado (não dentro de /app ou /static).

// Tocar no aviso abre o assunto certo. Se o app já está aberto, foca a janela e pede para o app navegar
// (sem recarregar); senão abre uma janela no destino. Fica antes do Firebase para ter a primeira palavra.
self.addEventListener('notificationclick', (event) => {
  const dados = event.notification.data || {};
  const fcm = dados.FCM_MSG || {};
  const bruto = (fcm.fcmOptions && fcm.fcmOptions.link) || dados.link || (fcm.data && fcm.data.destino) || dados.destino;
  if (!bruto) return;
  let destino = null;
  try {
    const u = new URL(bruto, self.location.origin);
    if (u.origin === self.location.origin) destino = u.pathname + u.search;
  } catch (e) {
    destino = null;
  }
  if (!destino) return;
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (janelas) => {
      const aberta = janelas.find((j) => j.url.startsWith(self.location.origin));
      if (aberta) {
        // Pede para o app navegar. Se o aparelho não deixar focar a janela (iPhone), segue assim mesmo.
        try {
          aberta.postMessage({ type: 'abrir-destino', destino });
          await aberta.focus();
          return undefined;
        } catch (e) {
          /* sem foco: tenta abrir direto no destino abaixo */
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});

// O Firebase vem do próprio domínio (public/vendor/firebase-13.5.1, arquivos idênticos aos do CDN do Google, versão do pacote
// "firebase" do projeto): a política de segurança do site (CSP) não precisa liberar scripts de terceiros. Ao atualizar o pacote,
// copie de novo node_modules/firebase/firebase-app-compat.js e firebase-messaging-compat.js e ajuste a pasta.
importScripts('/vendor/firebase-13.5.1/firebase-app-compat.js');
importScripts('/vendor/firebase-13.5.1/firebase-messaging-compat.js');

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
  const { title, body, destino } = payload.data || {};
  self.registration.showNotification(title || "Novo aviso", {
    body: body || "",
    data: { destino: destino || null },
    icon: "/icon-192.png",
    badge: "/badge-96.png",
  });
});

// ---- Casca do app: abre sem rede (treino no subsolo da academia) ----
// Só páginas e arquivos fixos do próprio site. NUNCA a API (/api/): dado de treino, pagamento e perfil vêm sempre do servidor.
//  - Página (navegação): rede primeiro, para o app novo chegar logo depois de cada publicação. Sem rede (ou rede travada por
//    mais de 4 s), abre a última página guardada. A página é a mesma para todas as rotas do app (index.html).
//  - Arquivos de /assets/: o nome muda a cada publicação (hash), então o guardado nunca fica velho: guardado primeiro.
// Para desligar tudo: publicar este arquivo sem os blocos abaixo e com uma limpeza dos caches "foco-casca-".
const CACHE_CASCA = 'foco-casca-v1';
const MAX_ARQUIVOS = 120;

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('foco-casca-') && n !== CACHE_CASCA).map((n) => caches.delete(n))))
  );
});

async function paginaDoApp(req) {
  const cache = await caches.open(CACHE_CASCA);
  const rede = fetch(req).then((res) => {
    // Só a página do app (HTML) vira a cópia guardada: um arquivo aberto direto numa aba (imagem, PDF, texto) não pode ocupar o lugar dela.
    if (res.ok && /text\/html/i.test(res.headers.get('content-type') || '')) cache.put('/index.html', res.clone());
    return res;
  });
  rede.catch(() => {});
  try {
    if (!(await cache.match('/index.html'))) return await rede;
    return await Promise.race([rede, new Promise((_, rejeitar) => setTimeout(rejeitar, 4000))]);
  } catch (e) {
    return (await cache.match('/index.html')) || Response.error();
  }
}

async function arquivoFixo(req) {
  const cache = await caches.open(CACHE_CASCA);
  const guardado = await cache.match(req);
  if (guardado) return guardado;
  const res = await fetch(req);
  // Arquivo que sumiu numa publicação nova volta como a página do app (HTML, status 200): isso não é o arquivo, não guarda.
  if (res.ok && !/text\/html/i.test(res.headers.get('content-type') || '')) {
    cache.put(req, res.clone());
    // Publicações antigas deixam arquivos para trás: passou do limite, os mais antigos saem.
    const chaves = (await cache.keys()).filter((k) => new URL(k.url).pathname.startsWith('/assets/'));
    await Promise.all(chaves.slice(0, Math.max(0, chaves.length - MAX_ARQUIVOS)).map((k) => cache.delete(k)));
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') event.respondWith(paginaDoApp(req));
  else if (url.pathname.startsWith('/assets/')) event.respondWith(arquivoFixo(req));
});
