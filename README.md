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
api/                     Vercel Serverless Functions — toda leitura/escrita de
                        dados passa por aqui (service_role key, nunca exposta
                        ao navegador), com o Firebase ID token do usuário logado
                        verificado em cada chamada (lib/auth-server.js).
                        api/admin/* é só pro admin; o resto resolve treinador/aluno
                        pelo próprio token (nunca um treinadorId vindo do cliente)
lib/                     supabase-admin.js, auth-server.js (server-side, resolve
                        admin/treinador/aluno — sem bootstrap singleton)
supabase/migrations/     0001_init.sql .. 0004_treinador_singleton.sql (fase 1,
                        um treinador só) + 0005_unificacao.sql (multi-tenant real:
                        treinadores ganha email/firebase_uid/plano, mais as tabelas
                        de prescrição em português pra não colidir com as do GO-ON
                        no mesmo projeto Supabase: exercicios, treinos_templates,
                        treinos_atribuidos, revisoes_video, propostas_periodizacao)
```

O app roda em **modo demonstração** sem nenhuma credencial configurada — login mostra "Continuar como admin/treinador/aluno (demo)", com dados de exemplo, sem nenhuma chamada de API.

**Fora do escopo desta unificação** (decisão explícita, não esquecimento): chat treinador↔aluno, contabilidade própria do treinador (`financial_entries` do GO-ON), geração de plano por IA real (o motor de periodização é baseado em regras, igual era no GO-ON), migração dos dados reais já existentes nas tabelas do GO-ON, e aposentar o GO-ON (continua no ar como estava).

## Setup para sair do modo demonstração

Nenhuma chave vai em arquivo versionado nem em chat — tudo via variáveis de ambiente do Vercel (Project Settings → Environment Variables).

### 1. Firebase (login + push)
- Criar projeto em https://console.firebase.google.com, ativar **Authentication → Email link** e **Cloud Messaging**.
- Env vars do front-end (Vite): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_VAPID_KEY` (Project Settings → Cloud Messaging → Web Push certificates) — repetir as mesmas chaves em `public/firebase-messaging-sw.js`.
- Gerar a conta de serviço (Project Settings → Service Accounts → Generate new private key) e colar o JSON inteiro (uma linha) em `FIREBASE_SERVICE_ACCOUNT`.
- `ADMIN_EMAIL` — o e-mail de quem loga como dono da plataforma (admin). Treinadores não usam mais e-mail fixo: cada um tem a própria linha em `treinadores`, cadastrado pelo admin em `/admin/treinadores` (gera o link mágico, igual o treinador já fazia pra cadastrar aluno).

### 2. Supabase (dados)
- Criar projeto em https://supabase.com, rodar as migrations em `supabase/migrations/` **nessa ordem** no SQL Editor (0001 → 0005).
- `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API) — usadas só no servidor.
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

## Deploy

Conectado ao Vercel (build automático a cada push na branch `main`, framework Vite detectado automaticamente).
