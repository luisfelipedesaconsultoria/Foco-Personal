# Teste de login ponta a ponta

Cobre também o cadastro do treinador sem convite em `/comecar` (plano, aceite, conta, trial de 7 dias, e-mail repetido).

Cobre o que o teste em modo demonstração não alcança: entrar com e-mail e senha (inclusive com
preenchimento automático), primeiro acesso por link, criar senha, recarregar a página, entrar em outro
aparelho, senha errada e falha passageira do servidor.

Usa de verdade: o navegador (Edge), o Firebase Auth (**emulador local**, nunca o projeto real) e a rota
`/api/me` do servidor. O banco é de mentira (em memória).

```powershell
# 1) emulador de login (deixe rodando; precisa de um firebase.json só com o emulador "auth" na porta 9099)
npx firebase-tools emulators:start --only auth --project demo-foco

# 2) app apontando para o emulador (a variável VITE_AUTH_EMULATOR só existe neste build de teste)
$env:VITE_FIREBASE_API_KEY="fake-key"; $env:VITE_FIREBASE_AUTH_DOMAIN="localhost"; $env:VITE_FIREBASE_PROJECT_ID="demo-foco"; $env:VITE_AUTH_EMULATOR="http://127.0.0.1:9099"
npx vite build --outDir dist-e2e --emptyOutDir

# 3) servidor de teste (porta 5199) e o teste
node scripts/e2e-login/servidor.cjs C:/caminho/completo/para/dist-e2e   # caminho absoluto
node scripts/e2e-login/teste.mjs
```

Dica: um `firebase.json` mínimo para o emulador é
`{"emulators":{"auth":{"port":9099,"host":"127.0.0.1"},"ui":{"enabled":false}}}` (use `--config`).
