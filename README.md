# Foco Personal

App PWA de treino com três papéis: **aluno**, **personal (treinador)** e **administrador**. React 18 + Vite 5 + Tailwind 3.4 no navegador; Firebase Hosting e Functions (login, avisos, API); Supabase só no servidor.

Endereço do app: **https://sistemafocopersonal.web.app** (único; todo link gerado pelo app usa `origemDoApp()`).

## Onde está a verdade

| Assunto | Arquivo |
|---|---|
| Regras do projeto, arquitetura, comandos, padrão visual | [`CLAUDE.md`](CLAUDE.md) |
| Padrão visual (Foco v3), receita de tela nova e checklist | [`docs/design-system.md`](docs/design-system.md) |
| Segurança: o que foi conferido, decisões e pendências, com data | [`SEGURANCA.md`](SEGURANCA.md) |
| Publicar e desfazer | [`docs/runbook-deploy-e-rollback.md`](docs/runbook-deploy-e-rollback.md) |
| Banco: o que está aplicado e o que aguarda | [`supabase/MIGRACOES.md`](supabase/MIGRACOES.md) |
| App nativo (Capacitor) e CORS | [`docs/capacitor.md`](docs/capacitor.md) |
| Homologação | [`docs/homologacao.md`](docs/homologacao.md) |
| Auditorias e análises antigas (só história, cada uma com data) | [`docs/historico/`](docs/historico/) |

## Rodar

```bash
npm install
npm run dev            # http://localhost:5173
```

Com `VITE_ENABLE_DEMO=true` o app abre em **modo demonstração**, sem nenhuma credencial: `?demo=aluno|treinador|admin&tema=escuro|claro&ir=/rota`.

Antes de dizer que algo está pronto: `npm run lint`, `npm run travas`, `npm run test:front`, `cd functions && node --test test/` e `npx vite build`. Os fluxos de ponta a ponta ficam em `scripts/fluxos-*.mjs` e a auditoria de telas em `scripts/auditoria-telas.mjs` (detalhes no `CLAUDE.md`).

## Configuração (sem segredo em arquivo versionado)

- **Navegador** (`.env` local, ver `.env.example`): as chaves públicas do Firebase (`VITE_FIREBASE_*`, `VITE_FIREBASE_VAPID_KEY`). Nenhuma chave do Supabase vai ao navegador.
- **Servidor** (`functions/.env`, ver `functions/.env.example`): `ADMIN_EMAIL`, `SUPABASE_URL`, `APP_URL`. A chave de serviço do Supabase é segredo do Firebase: `firebase functions:secrets:set SUPABASE_SERVICE_ROLE_KEY`.
- **Publicar**: `FUNCTIONS_DISCOVERY_TIMEOUT=60 npm run deploy` (só quando o dono pedir; passo a passo no runbook).

## Estrutura

```
src/            pages/ (telas) → hooks/useData.js (leitura e escrita) → lib/api.js → /api/**
functions/      api/ (um arquivo por rota, fino) → lib/ (regra de negócio e cálculo, com teste em functions/test)
supabase/       migrations/ (só aditivas, numeradas, sem buraco) e aguardando-autorizacao/
scripts/        fluxos de ponta a ponta, auditoria, travas do padrão visual, conferência das migrações
docs/           decisões e histórico
```

Cálculo e regra moram no servidor; a tela só mostra. Tudo que é regra ou contrato é escolha do personal (liga e desliga). Detalhes e exceções no `CLAUDE.md`.
