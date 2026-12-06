-- Agenda e presença do personal.
--  * agenda: atendimentos marcados (com aluno ou livres), opcionalmente repetidos toda semana.
--  * presencas: o personal marca com um toque quem treinou no dia. A presença automática (treino, cardio, aula,
--    atendimento) não é gravada aqui: sai das tabelas que já existem, no momento da consulta.
-- Só o servidor (service_role) lê e grava; anon e authenticated ficam sem acesso.

create table if not exists agenda (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid references alunos(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 80),
  inicio timestamptz not null,
  duracao_min smallint not null default 60 check (duracao_min between 5 and 600),
  repete text not null default 'nenhuma' check (repete in ('nenhuma', 'semanal')),
  ate date,
  status text not null default 'agendado' check (status in ('agendado', 'feito', 'cancelado')),
  obs text check (obs is null or char_length(obs) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists agenda_treinador_inicio_idx on agenda(treinador_id, inicio);
create index if not exists agenda_aluno_idx on agenda(aluno_id);
alter table agenda enable row level security;
revoke all on table agenda from anon, authenticated;

create table if not exists presencas (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  dia date not null,
  created_at timestamptz not null default now(),
  unique (aluno_id, dia)
);
create index if not exists presencas_treinador_dia_idx on presencas(treinador_id, dia);
alter table presencas enable row level security;
revoke all on table presencas from anon, authenticated;
