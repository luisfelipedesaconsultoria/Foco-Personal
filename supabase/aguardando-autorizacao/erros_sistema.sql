-- NÃO APLICAR SEM AUTORIZAÇÃO DO DONO. Para ativar: mover para supabase/migrations/ com o próximo número livre e registrar em supabase/MIGRACOES.md.
-- Captura de erros do app e dos jobs (A6, decisão do dono: endpoint próprio, sem Sentry por enquanto).
-- Uma linha por "impressão" (mesmo erro na mesma rota): conta as repetições em vez de guardar cada ocorrência.
-- Sem dado pessoal: o servidor tira e-mail, telefone, token e query string antes de gravar; nunca guarda dado de saúde ou pagamento.
-- Só aditivo: tabela nova, RLS ligado e nenhum privilégio para anon/authenticated (só a API, com service_role, lê e escreve).

create table if not exists erros_sistema (
  id uuid primary key default gen_random_uuid(),
  impressao text not null unique,
  origem text not null check (origem in ('cliente', 'job')),
  area text,
  mensagem text not null,
  pilha text,
  rota text,
  papel text,
  versao text,
  ocorrencias integer not null default 1,
  primeira_vez timestamptz not null default now(),
  ultima_vez timestamptz not null default now(),
  avisado_em timestamptz
);
create index if not exists erros_sistema_ultima_idx on erros_sistema(ultima_vez desc);
alter table erros_sistema enable row level security;
revoke all on table erros_sistema from anon, authenticated;
