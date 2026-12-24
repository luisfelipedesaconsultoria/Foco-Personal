# Publicar e voltar atrás (uma página)

Endereço oficial: `https://sistemafocopersonal.web.app`. Três peças sobem separadas e têm relógios próprios: **banco (Supabase)**, **servidor (Cloud Functions)** e **app (Hosting)**. Por isso a ordem é fixa.

## Como saber o que está no ar

- No app: **Perfil → rodapé** mostra `versão <commit> · <data>` (treinador e aluno).
- Sem abrir o app: `https://sistemafocopersonal.web.app/versao.json` devolve `{ "commit": "...", "data": "..." }`.
- Compare com `git log -1 --format=%h` do commit que você quis publicar. Se forem diferentes, o deploy não chegou.

## Checklist de publicação (sempre nesta ordem)

1. **Testes**: `cd functions && node --test test/` (todos verdes) e `npx vite build` (compila).
2. **Migração aditiva primeiro** (`npm run deploy` roda `scripts/migracoes.mjs --deploy` antes e para se o livro `supabase/MIGRACOES.md` ainda tiver migração `aguardando`), se o commit trouxer arquivo novo em `supabase/migrations/`. Aplique no Supabase (SQL Editor ou MCP), uma por vez, e anote em `supabase/README.md` (data e quem aplicou). O código novo pode depender da coluna; o código antigo nunca depende de coluna que ainda não existe — por isso a migração vai antes.
3. **Servidor + app**: `FUNCTIONS_DISCOVERY_TIMEOUT=60 npm run deploy` (compila e publica `hosting` e `functions`).
4. **Teste rápido depois de publicar**: `node scripts/smoke-pos-deploy.mjs <commit-esperado>` (no primeiro deploy com carimbo a ausência de `/versao.json` é só aviso; a partir do seguinte use `--exigir-versao`, e o deploy automático já exige; confere `/versao.json`, `/` e que `/api/me` sem login responde 401 em JSON). Depois abra no celular: login, Hoje/Início e uma ação de escrita (ex.: registrar uma série).
5. Se algo falhar, **volte atrás** (abaixo) antes de investigar.

## Voltar atrás

| Peça | Como voltar | Observação |
|---|---|---|
| **App (Hosting)** | Console Firebase → Hosting → site `sistemafocopersonal` → histórico de versões → **Reverter** na versão anterior (ou `firebase hosting:clone sistemafocopersonal:<canal-anterior> sistemafocopersonal:live`). | Imediato, sem recompilar. Confira `/versao.json`. |
| **Servidor (Functions)** | `git checkout <commit-anterior>` e `FUNCTIONS_DISCOVERY_TIMEOUT=60 npx firebase deploy --only functions --force`. | O Firebase não guarda versão anterior de função: é um novo deploy do commit bom. |
| **Banco (Supabase)** | **Não se desfaz.** Migração é só aditiva (tabela/coluna nova). Se uma migração causou problema, corrija com outra migração (forward-fix). | Por isso o código antigo precisa continuar funcionando sem a coluna nova. |

Se o problema é só o app novo falando com um servidor antigo (ou o contrário), publique a peça que ficou para trás em vez de voltar tudo.

## Quando uma migração e o código discordam

- Código novo sem a migração aplicada: as telas que usam a coluna nova falham. Aplique a migração (item 2) — não precisa reverter o app.
- Migração aplicada e código antigo no ar: nada quebra (só aditiva).
- Nunca publique `functions` antes da migração que ele usa.

## Deploy automático (opcional)

O arquivo `.github/workflows/deploy.yml` publica sozinho depois do CI verde na `main`, com teste pós-deploy. Ele nasce **desligado** (só roda manualmente): para ligar, siga os comentários no próprio arquivo e cadastre os segredos no GitHub (conta de serviço do Firebase com permissão mínima).
