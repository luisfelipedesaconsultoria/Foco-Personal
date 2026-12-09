-- Página pública do personal (/t/nome) e os contatos de quem pede para treinar.
--  - treinadores.pagina: o que o personal publica (título, apresentação, serviços, contato). Desligada até ele ligar.
--  - treinadores.pagina_slug: o endereço escolhido (/t/<slug>); único.
--  - interessados: quem preencheu o formulário "Quero treinar". Só o personal dono vê. Apagados em 90 dias.
alter table public.treinadores add column if not exists pagina jsonb;
alter table public.treinadores add column if not exists pagina_slug text;
create unique index if not exists treinadores_pagina_slug_idx on public.treinadores (pagina_slug) where pagina_slug is not null;

create table if not exists public.interessados (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references public.treinadores(id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 80),
  telefone text not null,
  email text,
  servico text,
  mensagem text,
  status text not null default 'novo' check (status in ('novo', 'contatado', 'aluno', 'descartado')),
  ip_hash text,
  contatado_em timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists interessados_treinador_idx on public.interessados (treinador_id, created_at desc);
create index if not exists interessados_ip_idx on public.interessados (ip_hash, created_at desc);

-- Só o servidor (service_role) acessa, como as demais tabelas.
alter table public.interessados enable row level security;
revoke all on public.interessados from anon, authenticated;
