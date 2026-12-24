// TEMPORÁRIO (trust proxy): mede quantos saltos de proxy existem entre o visitante e a função, para fixar `trust proxy` no número certo
// em vez de `true` (que deixa o IP forjável por X-Forwarded-For quando se chama a URL direta da função).
// Como usar (só o administrador, logado): chame GET /api/diagnostico-rede pelo endereço do Hosting e depois pela URL direta da função
// (https://api-<hash>-rj.a.run.app/api/diagnostico-rede), anote `saltos` e `xForwardedFor` de cada uma e leia o log "[diagnostico-rede]".
// Quando o valor estiver decidido: fixar em functions/index.js (`app.set('trust proxy', N)`) e APAGAR este arquivo, a rota em index.js e
// o teste test/diagnostico-rede.test.js. Não guarda nada, só loga e responde.
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      res.status(500).json({ error: 'Supabase não configurado' });
      return;
    }
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'admin');
    const xff = String(req.headers['x-forwarded-for'] || '');
    const saltos = xff ? xff.split(',').length : 0;
    const info = { xForwardedFor: xff, saltos, ipUsadoPelaFuncao: req.ip, hostRecebido: req.headers.host || null, viaHosting: !!req.headers['x-forwarded-host'] };
    console.log('[diagnostico-rede]', JSON.stringify(info));
    res.status(200).json(info);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
