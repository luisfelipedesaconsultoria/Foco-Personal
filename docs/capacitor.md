# Preparação para o app nativo (Capacitor)

**Decisão (24/12/2026): web primeiro, app nativo depois.** Nada do Capacitor está instalado. O que existe são costuras baratas, que não mudam nada na web, para que o app nativo seja um empacotamento e não uma reescrita.

## Costuras que já estão no código

| Costura | Onde | Na web | No app nativo |
|---|---|---|---|
| Endereço da API | `apiBase()` e `urlDaApi()` em `src/lib/ambienteApp.js`, usados por `api.js`, `erros.js` e a página pública | `VITE_API_BASE` vazio: caminho relativo `/api/...` (como sempre) | `VITE_API_BASE=https://sistemafocopersonal.web.app` no build do app |
| Plataforma | `plataformaDe(window)` em `src/lib/ambienteApp.js` | `"web"` | `"ios"` ou `"android"` (vem do `window.Capacitor`) |
| Registro do aparelho para avisos | `POST /api/save-push-token` aceita `plataforma: 'web' \| 'ios' \| 'android'` (ausente = web); outro valor dá 400 | `push.js` manda `web` | o app nativo manda a sua; o token passa a ser o do FCM/APNs |
| Sensor de frequência cardíaca | `src/lib/sensorFC.js`: `suportaSensorFC()`, `criarSensorFC()`, `aoReceberFC(sensor, fn)`. Os hooks `useHeartRateMonitor` e `useHRSlots` só falam com ele | delega ao Web Bluetooth (`bluetoothHeartRate.js`) | troca-se só `sensorFC.js` por um plugin BLE |

Testes: `src/lib/ambienteApp.test.js` (front) e `functions/test/save-push-token.test.js` (servidor).

## Desenho de CORS para origens nativas (registrado, ainda não aplicado)

Hoje a API e o site estão na mesma origem (Firebase Hosting reescreve `/api/**`), então **não há CORS**. Um app nativo carrega o pacote de `capacitor://localhost` (iOS) ou `https://localhost` (Android) e chama a API em outra origem. Quando o app nativo existir:

1. Liberar **só** estas origens, com lista fixa (nunca `*`): `capacitor://localhost`, `https://localhost`, `ionic://localhost`. Responder `Access-Control-Allow-Origin` com a origem recebida se ela estiver na lista, e `Vary: Origin`.
2. Métodos `GET, POST, PUT, DELETE, OPTIONS`; cabeçalhos `Authorization, Content-Type, X-Aluno-Id`. A API usa o token no cabeçalho `Authorization`, **não cookie**: não ligar `Allow-Credentials`.
3. Responder o `OPTIONS` (pré-voo) antes da verificação de token e do limite de requisições.
4. Teste no servidor: origem da lista passa; qualquer outra não recebe cabeçalho CORS; `OPTIONS` não exige login.
5. Itens do app que não são CORS e precisam de decisão na hora: login por link mágico (precisa de link universal/App Link para voltar ao app), push nativo (FCM/APNs), ícone e tela de abertura, política das lojas (privacidade, exclusão de conta no app).

## Ordem

1. Web em produção e estável (janeiro).
2. Aplicar o CORS acima e testar `VITE_API_BASE` num build de homologação.
3. Instalar o Capacitor, trocar `sensorFC.js` pelo plugin BLE, publicar nas lojas.
