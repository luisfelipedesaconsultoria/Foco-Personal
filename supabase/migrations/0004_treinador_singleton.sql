-- Garante no máximo uma linha em `treinadores` (fase 1 é um único treinador
-- interno). Fecha a condição de corrida em getOrCreateDefaultTreinador: se
-- duas requisições concorrentes tentarem criar a linha ao mesmo tempo (ex.:
-- dois cold starts da Vercel no primeiríssimo uso), a segunda falha com
-- unique_violation em vez de criar uma segunda linha silenciosamente — o
-- código em lib/supabase-admin.js já trata esse erro.
create unique index if not exists treinadores_singleton_idx on treinadores ((true));
