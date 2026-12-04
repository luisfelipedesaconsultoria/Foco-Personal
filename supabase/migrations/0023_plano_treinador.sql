-- Plano fixo do treinador: R$ 29,90 por mês (valor definido em functions/lib/planos.js).
-- plano_ate = até quando o mês pago vale. Nulo em plano 'ativo' = sem vencimento (cortesia).

alter table treinadores add column if not exists plano_ate timestamptz;

-- Histórico de pagamentos da assinatura do treinador (quem registra é o admin, ou o provedor de pagamento no futuro).
create table if not exists assinatura_pagamentos (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  valor integer not null check (valor >= 0),
  referencia text not null check (char_length(referencia) between 1 and 40),
  periodo_ate timestamptz not null,
  origem text not null default 'manual' check (origem in ('manual', 'provedor')),
  pago_em timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists assinatura_pagamentos_treinador_idx on assinatura_pagamentos(treinador_id, pago_em desc);
alter table assinatura_pagamentos enable row level security;
revoke all on table assinatura_pagamentos from anon, authenticated;

-- O plano é único: quem ainda está no teste passa a ver R$ 29,90 como valor da assinatura.
update treinadores set mensalidade = 2990 where plano = 'trial' and mensalidade is distinct from 2990;
