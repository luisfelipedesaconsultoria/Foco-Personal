-- Check-in diário: como o aluno está hoje (energia, sono, humor, dor). Um por aluno por dia.
-- Quem preenche: o próprio aluno (check-in rápido no Início) ou o personal no atendimento presencial.
-- O mesmo dado alimenta o gráfico "Rotina" do aluno, o cartão de rotina da ficha do personal e o sinal "rotina" da lista Atenção.
-- Só acrescenta uma tabela; as sessões de treino continuam guardando o check-in de chegada como sempre (o app lê as duas fontes).

create table if not exists public.checkins_diarios (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  dia date not null,
  energia smallint check (energia is null or energia between 1 and 5),
  sono smallint check (sono is null or sono between 1 and 5),
  humor smallint check (humor is null or humor between 1 and 5),
  dor boolean not null default false,
  dor_local text check (dor_local is null or char_length(dor_local) <= 60),
  obs text check (obs is null or char_length(obs) <= 300),
  habitos jsonb,
  origem text not null default 'aluno' check (origem in ('aluno', 'treinador')),
  created_at timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (aluno_id, dia)
);
create index if not exists checkins_diarios_aluno_idx on public.checkins_diarios (aluno_id, dia desc);

-- Só o servidor (service_role) acessa, como as demais tabelas.
alter table public.checkins_diarios enable row level security;
revoke all on public.checkins_diarios from anon, authenticated;
