-- Configurações da plataforma que o admin edita pelo app (por enquanto: a chave Pix que recebe a assinatura dos treinadores).
create table if not exists plataforma_config (
  chave text primary key check (char_length(chave) between 1 and 60),
  valor text not null check (char_length(valor) <= 200),
  atualizado_em timestamptz not null default now()
);
alter table plataforma_config enable row level security;
revoke all on table plataforma_config from anon, authenticated;
