-- Administração: estorno de pagamento da assinatura e registro de tudo que o admin faz. Só tabelas novas (nada muda nas antigas).

-- Um estorno por pagamento. O pagamento original continua no histórico; o estorno só o marca como desfeito e guarda
-- o motivo e o vencimento do plano antes e depois, para a conferência.
create table if not exists assinatura_estornos (
  id uuid primary key default gen_random_uuid(),
  pagamento_id uuid not null unique references assinatura_pagamentos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  valor integer not null check (valor >= 0),
  motivo text not null check (char_length(motivo) between 3 and 140),
  plano_ate_antes timestamptz,
  plano_ate_depois timestamptz,
  criado_em timestamptz not null default now()
);
create index if not exists assinatura_estornos_treinador_idx on assinatura_estornos(treinador_id, criado_em desc);
alter table assinatura_estornos enable row level security;
revoke all on table assinatura_estornos from anon, authenticated;

-- Registro de ações da administração (quem mexeu em quê e quando). Só o servidor lê e grava.
create table if not exists admin_auditoria (
  id uuid primary key default gen_random_uuid(),
  acao text not null check (char_length(acao) between 1 and 40),
  alvo_id uuid,
  alvo_nome text check (alvo_nome is null or char_length(alvo_nome) <= 120),
  resumo text not null check (char_length(resumo) between 1 and 300),
  detalhes jsonb,
  por text check (por is null or char_length(por) <= 200),
  criado_em timestamptz not null default now()
);
create index if not exists admin_auditoria_criado_idx on admin_auditoria(criado_em desc);
create index if not exists admin_auditoria_alvo_idx on admin_auditoria(alvo_id, criado_em desc);
alter table admin_auditoria enable row level security;
revoke all on table admin_auditoria from anon, authenticated;
