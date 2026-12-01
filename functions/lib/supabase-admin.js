// Cliente Supabase server-side, usado só dentro de api/*.js (nunca no navegador).
// Usa a service_role key — ignora RLS por definição, então é isso que dá às
// nossas funções serverless acesso real às tabelas (o navegador não recebe
// nenhuma chave Supabase).

const { createClient } = require('@supabase/supabase-js');

let client = null;

function getSupabaseAdmin() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  if (!client) {
    client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }
  return client;
}

module.exports = { getSupabaseAdmin };
