-- Avaliação física avulsa: o personal avalia quem ainda não é aluno (ficha em `avaliados`), escolhe as avaliações e os testes e entrega o relatório em PDF.
-- Só aditivo: tabela nova, sem mexer em `avaliacoes` (que é do aluno cadastrado). O valor cobrado vira uma venda (`vendas_avulsas`, tipo 'avaliacao') e segue para o Financeiro e a Contabilidade.

create table if not exists avaliacoes_avulsas (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  avaliado_id uuid not null references avaliados(id) on delete cascade,
  data date not null default current_date,
  avaliacoes jsonb not null default '[]'::jsonb,
  testes jsonb not null default '[]'::jsonb,
  observacoes text check (observacoes is null or char_length(observacoes) <= 500),
  valor integer not null default 0 check (valor between 0 and 100000000),
  venda_id uuid references vendas_avulsas(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists avaliacoes_avulsas_treinador_idx on avaliacoes_avulsas(treinador_id, data desc, created_at desc);
create index if not exists avaliacoes_avulsas_avaliado_idx on avaliacoes_avulsas(avaliado_id, data desc);
alter table avaliacoes_avulsas enable row level security;
revoke all on table avaliacoes_avulsas from anon, authenticated;
