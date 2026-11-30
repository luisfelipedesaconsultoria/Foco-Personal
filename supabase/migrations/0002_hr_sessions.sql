-- Sessões de frequência cardíaca (monitor Bluetooth) + campos de perfil do
-- aluno necessários pro cálculo de calorias/zona de FC (idade, peso, gênero).
--
-- Nome da tabela prefixado com `foco_` de propósito: este projeto Supabase é
-- compartilhado com o GO-ON, que já tem sua própria tabela `hr_sessions`
-- (schema tenant_id/student_id, nada a ver com este) — sem o prefixo, o
-- `create table if not exists` vira um no-op em cima da tabela errada.

alter table alunos add column if not exists idade integer;
alter table alunos add column if not exists peso_kg numeric;
alter table alunos add column if not exists genero text check (genero in ('masculino', 'feminino'));

create table if not exists foco_hr_sessions (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  modo text not null default 'individual' check (modo in ('individual', 'turma')),
  room_code text,
  device_name text,
  avg_bpm integer,
  max_bpm integer,
  min_bpm integer,
  calorias integer,
  duracao_seg integer,
  created_at timestamptz not null default now()
);
create index if not exists foco_hr_sessions_aluno_id_idx on foco_hr_sessions(aluno_id);
create index if not exists foco_hr_sessions_treinador_id_idx on foco_hr_sessions(treinador_id);

alter table foco_hr_sessions enable row level security;
