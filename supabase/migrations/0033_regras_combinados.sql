-- Regras e combinados: o personal decide quais regras valem para cada aluno.
--  * treinadores.regras: o padrão do personal ({ bloqueio: { ativo }, falta: { ativo, avisoHoras, reporDias, semAviso } }).
--  * alunos.regras: exceções por aluno. Chave ausente = o aluno segue o padrão do personal.
--  * agenda_faltas: aula desmarcada ou perdida (uma linha por ocorrência, também nas séries semanais) e o crédito de reposição.
-- Só o servidor (service_role) lê e grava.

alter table treinadores add column if not exists regras jsonb not null default '{}'::jsonb;
alter table alunos add column if not exists regras jsonb not null default '{}'::jsonb;

create table if not exists agenda_faltas (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  agenda_id uuid not null references agenda(id) on delete cascade,
  ocorrencia timestamptz not null,
  tipo text not null check (tipo in ('avisada', 'sem_aviso')),
  origem text not null default 'aluno' check (origem in ('aluno', 'treinador')),
  avisou_em timestamptz not null default now(),
  motivo text check (motivo is null or char_length(motivo) <= 200),
  reposicao_ate date,
  reposicao_agenda_id uuid references agenda(id) on delete set null,
  dispensada boolean not null default false,
  created_at timestamptz not null default now(),
  unique (agenda_id, ocorrencia)
);
create index if not exists agenda_faltas_treinador_idx on agenda_faltas(treinador_id, ocorrencia);
create index if not exists agenda_faltas_aluno_idx on agenda_faltas(aluno_id, ocorrencia);
alter table agenda_faltas enable row level security;
revoke all on table agenda_faltas from anon, authenticated;
