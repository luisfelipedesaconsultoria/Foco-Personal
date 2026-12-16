-- Vagas e lista de espera nos eventos da agenda. Só acrescenta; nada aqui apaga ou muda dado existente.
--  * agenda.vagas: limite de participantes de um evento (corrida, workshop...). Nulo = sem inscrição pelo app (tudo igual a antes).
--  * agenda_inscricoes: quem pediu para participar de UMA ocorrência do evento (eventos semanais têm uma por semana).
--    situacao 'confirmada' ocupa vaga; 'espera' aguarda, na ordem de chegada (criada_em). Quando alguém desiste, o primeiro
--    da espera é promovido pelo servidor.
-- Só o servidor (service_role) lê e grava, como no resto da agenda.

alter table agenda add column if not exists vagas smallint;
do $$ begin
  alter table agenda add constraint agenda_vagas_check check (vagas is null or (vagas between 1 and 500));
exception when duplicate_object then null; end $$;
-- Vagas só valem para o que é de todos (sem aluno específico).
do $$ begin
  alter table agenda add constraint agenda_vagas_sem_aluno_check check (vagas is null or aluno_id is null);
exception when duplicate_object then null; end $$;

create table if not exists agenda_inscricoes (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  agenda_id uuid not null references agenda(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  ocorrencia timestamptz not null,
  situacao text not null check (situacao in ('confirmada', 'espera')),
  criada_em timestamptz not null default now(),
  unique (agenda_id, ocorrencia, aluno_id)
);
create index if not exists agenda_inscricoes_ocorrencia_idx on agenda_inscricoes(agenda_id, ocorrencia, situacao, criada_em);
create index if not exists agenda_inscricoes_aluno_idx on agenda_inscricoes(aluno_id);
alter table agenda_inscricoes enable row level security;
revoke all on table agenda_inscricoes from anon, authenticated;
