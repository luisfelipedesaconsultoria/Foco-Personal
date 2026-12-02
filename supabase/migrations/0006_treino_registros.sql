-- Histórico de séries feitas pelo aluno (reps e carga reais), para mostrar
-- "última vez" no treino e para o treinador acompanhar a evolução de carga.
-- Mesmo padrão das outras tabelas: RLS ligado e sem policy, acesso só pela
-- API com a service_role key.

create table if not exists treino_registros (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  exercicio_nome text not null,
  serie_index integer not null,
  reps integer,
  carga numeric,
  created_at timestamptz not null default now()
);
create index if not exists treino_registros_aluno_exercicio_idx on treino_registros(aluno_id, exercicio_nome, created_at desc);

alter table treino_registros enable row level security;
