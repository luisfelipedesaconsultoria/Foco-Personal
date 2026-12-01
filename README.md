# Foco Personal

App unificado para a plataforma (ex-GO-ON) + Foco Personal: 3 papéis — **admin** (dono da plataforma, multi-tenant), **treinador** (feed social, avaliação física + relatórios, pagamentos, check-in mensal, cardio via Bluetooth, **e agora também prescrição de treino**: templates, banco de exercícios, treino atribuído, revisão de vídeo, periodização) e **aluno**.

React + Vite + Tailwind, com Supabase (dados) e Firebase (login por link mágico + push notifications). Layout inspirado no Strava/Netflix: cada função principal tem seu próprio botão dedicado nos hubs de Início, em vez de ficar escondida num menu genérico. Ícone set próprio (nada de biblioteca genérica).

O GO-ON (repositório/deploy original) continua no ar, intocado — este app é o resultado de unificar as duas bases num produto só, por decisão explícita do usuário.

## Estrutura

```
src/
  App.jsx              rotas (react-router-dom) — /admin, /treinador, /aluno
  icons/index.jsx       ícone set próprio, um componente por ícone
  hooks/                useAuth (Firebase, 3 papéis), useData (fetch + fallback demo),
                        useHeartRateMonitor / useHRSlots (Bluetooth)
  lib/                  bluetoothHeartRate.js (Web Bluetooth GATT), liveHRSession.js
                        (Supabase Realtime), calorieCalc.js, colorUtils.js, api.js
  components/           ui.jsx (design system, inclui FeatureTile/FeatureGrid — os
                        botões dedicados do hub), HeartRateWidget.jsx, BottomNav.jsx
  pages/admin/          Início, Treinadores (cadastro + lista), Faturamento,
                        Biblioteca (exercícios compartilhados), Configurações
  pages/treinador/      Início (hub), Comunidade, Treinos (templates + exercícios),
                        AlunoDetalhe, GerarPlano (periodização por regras), Videos
                        (revisão), Cardio (monitor ao vivo), Financeiro, Notificação,
                        Publicar relatório, Perfil
  pages/aluno/          Feed (hub), Treino + TreinoExercicio, Avaliação, Relatório,
                        Check-in, Cardio, Pagamentos, Perfil
functions/               Cloud Functions (2ª geração) — toda a API roda aqui,
                        atrás de UMA function Express (index.js) que o
                        Firebase Hosting reescreve a partir de /api/**
  functions/api/         endpoints, um arquivo por rota — service_role key
                        nunca exposta ao navegador, Firebase ID token do
                        usuário logado verificado em cada chamada
                        (functions/lib/auth-server.js). functions/api/admin/*
                        é só pro admin; o resto resolve treinador/aluno pelo
                        próprio token (nunca um treinadorId vindo do cliente)
  functions/lib/         supabase-admin.js, auth-server.js (resolve
                        admin/treinador/aluno — sem bootstrap singleton),
                        firebase-admin.js (Admin SDK, credenciais automáticas
                        — Application Default Credentials do próprio Cloud
                        Functions, não precisa mais de JSON de conta de serviço)
supabase/migrations/     0001_init.sql .. 0004_treinador_singleton.sql (fase 1,
                        um treinador só) + 0005_unificacao.sql (multi-tenant real:
                        treinadores ganha email/firebase_uid/plano, mais as tabelas
                        de prescrição em português pra não colidir com as do GO-ON
                        no mesmo projeto Supabase: exercicios, treinos_templates,
                        treinos_atribuidos, revisoes_video, propostas_periodizacao)
firebase.json            Hosting (serve dist/, SPA fallback) + Functions
```

O app roda em **modo demonstração** sem nenhuma credencial configurada — login mostra "Continuar como admin/treinador/aluno (demo)", com dados de exemplo, sem nenhuma chamada de API.

**Fora do escopo desta unificação** (decisão explícita, não esquecimento): chat treinador↔aluno, contabilidade própria do treinador (`financial_entries` do GO-ON), geração de plano por IA real (o motor de periodização é baseado em regras, igual era no GO-ON), migração dos dados reais já existentes nas tabelas do GO-ON, e aposentar o GO-ON (continua no ar como estava).

## Setup para sair do modo demonstração

Nenhuma chave secreta vai em arquivo versionado nem em chat.

### 1. Firebase (projeto único: Hosting + Functions + Auth + push)
- Criar (ou reaproveitar) o projeto em https://console.firebase.google.com, ativar **Authentication → Email link** e **Cloud Messaging**. É o mesmo projeto usado pra Hosting e Functions — não precisa de mais de um.
- Env vars do front-end (Vite, arquivo `.env` local ou configuradas no seu CI de build): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_VAPID_KEY` (Project Settings → Cloud Messaging → Web Push certificates) — repetir as mesmas chaves em `public/firebase-messaging-sw.js`.
- **Não precisa mais de conta de serviço (`FIREBASE_SERVICE_ACCOUNT`)** — rodando em Cloud Functions, o Admin SDK (`functions/lib/firebase-admin.js`) pega as credenciais automaticamente do próprio ambiente.
- `ADMIN_EMAIL` — o e-mail de quem loga como dono da plataforma (admin). Vai no `functions/.env` (não secreto, mas não versionado — ver `functions/.env.example`). Treinadores não usam mais e-mail fixo: cada um tem a própria linha em `treinadores`, cadastrado pelo admin em `/admin/treinadores` (gera o link mágico, igual o treinador já fazia pra cadastrar aluno).

### 2. Supabase (dados)
- Criar projeto em https://supabase.com, rodar as migrations em `supabase/migrations/` **nessa ordem** no SQL Editor (0001 → 0005).
- `SUPABASE_URL` vai no `functions/.env`. `SUPABASE_SERVICE_ROLE_KEY` é secreto — configurar via Secret Manager (`firebase functions:secrets:set SUPABASE_SERVICE_ROLE_KEY`, ver seção Deploy). Nenhuma das duas é exposta ao navegador.
- `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` — únicas chaves Supabase que vão pro navegador, usadas só pra abrir canais Realtime da sala remota de frequência cardíaca (RLS sem policy em nenhuma tabela, então a anon key não dá acesso a dado nenhum).

### 3. Asaas
- API key pra status de pagamento real e geração de link de cobrança/Pix — ainda não integrado nesta versão (tabela `pagamentos` existe, falta ligar à API do Asaas).

### 4. LGPD
- Tela de consentimento como gate do primeiro acesso — ainda não implementada (rascunho de termo no brief de produto, precisa de revisão jurídica).

## Frequência cardíaca via Bluetooth

Web Bluetooth API + GATT Heart Rate Service padrão — funciona com qualquer bracelete BLE (COOSPO, Polar, Garmin...), sem SDK de fabricante. Só Chrome/Edge (computador ou Android); no iPhone use o app **Bluefy – Web BLE Browser**.

Dois modos na tela "Cardio" do treinador:
- **Neste aparelho** — conecta vários braceletes direto na tela do treinador, um por aluno (inclusive perfis avulsos, só daquela sessão).
- **Sala remota** — cada aluno conecta o próprio bracelete pelo app dele, sincronizado via Supabase Realtime.

## Deploy (Firebase Hosting + Cloud Functions — sem depender da Vercel)

Um projeto Firebase só, com tudo dentro: front-end estático (Hosting) e API (Cloud Functions), por trás do mesmo domínio — `src/lib/api.js` continua chamando `/api/...` sem nenhuma mudança, o `firebase.json` reescreve pra function.

Instalação única (uma vez por máquina):
```bash
npm install -g firebase-tools
firebase login
```

Ligar este diretório ao seu projeto Firebase (troque `SEU_PROJECT_ID` pelo ID real, em Project Settings no console):
```bash
firebase use --add
# escolha o projeto e dê um apelido, ex.: default
```

Configurar o que o front-end precisa (local, pra build) em `.env`:
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_VAPID_KEY=...
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Configurar o que a API (Cloud Functions) precisa — não secreto, em `functions/.env`:
```
ADMIN_EMAIL=seu-email@dominio.com
SUPABASE_URL=https://xxxx.supabase.co
APP_URL=https://SEU_PROJECT_ID.web.app
```

E o que é secreto, via Secret Manager (uma vez só, fica guardado no Google Cloud, nunca em arquivo):
```bash
firebase functions:secrets:set SUPABASE_SERVICE_ROLE_KEY
```

Deploy (builda o front-end e sobe Hosting + Functions juntos):
```bash
pnpm install && pnpm build
firebase deploy --only hosting,functions
```

O app fica em `https://SEU_PROJECT_ID.web.app` (ou um domínio customizado configurado em Hosting → Add custom domain).
