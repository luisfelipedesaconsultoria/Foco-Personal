-- Suporte entre o personal e a administração: um chamado por assunto, com conversa dos dois lados.
-- Só o servidor (service_role) acessa: RLS ligado sem policy, como o resto do banco. Mudança só aditiva.

create table if not exists suporte_chamados (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  categoria text not null check (char_length(categoria) between 1 and 30),
  titulo text not null check (char_length(titulo) between 1 and 120),
  status text not null default 'aberto' check (status in ('aberto', 'resolvido')),
  ultima_msg_por text not null check (ultima_msg_por in ('treinador', 'admin')),
  ultima_previa text not null default '' check (char_length(ultima_previa) <= 160),
  nao_lido_admin boolean not null default true,
  nao_lido_treinador boolean not null default false,
  contexto jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  resolvido_em timestamptz
);
create index if not exists suporte_chamados_treinador_idx on suporte_chamados(treinador_id, atualizado_em desc);
create index if not exists suporte_chamados_status_idx on suporte_chamados(status, atualizado_em desc);

create table if not exists suporte_mensagens (
  id uuid primary key default gen_random_uuid(),
  chamado_id uuid not null references suporte_chamados(id) on delete cascade,
  autor text not null check (autor in ('treinador', 'admin')),
  texto text not null check (char_length(texto) between 1 and 2000),
  criado_em timestamptz not null default now()
);
create index if not exists suporte_mensagens_chamado_idx on suporte_mensagens(chamado_id, criado_em);

-- Aparelhos da administração que recebem o aviso de chamado novo ou respondido (o admin não tem linha própria no banco).
create table if not exists admin_aparelhos (
  token text primary key check (char_length(token) between 1 and 4096),
  atualizado_em timestamptz not null default now()
);

alter table suporte_chamados enable row level security;
alter table suporte_mensagens enable row level security;
alter table admin_aparelhos enable row level security;
revoke all on table suporte_chamados from anon, authenticated;
revoke all on table suporte_mensagens from anon, authenticated;
revoke all on table admin_aparelhos from anon, authenticated;
