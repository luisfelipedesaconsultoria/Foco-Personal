-- Motor de prescrição de corrida de rua + revisão de treinos pelo personal.
-- Só o servidor (service_role) acessa: RLS ligado sem policy, como o resto do banco. Mudança só aditiva.
--
-- planos_corrida:      o plano de um aluno para uma prova (5 km a ultra): parâmetros, semanas, quais semanas o personal liberou e
--                      o que o motor propôs ajustar. Um plano ativo por aluno (o anterior é encerrado ao criar outro).
-- corridas_registradas: cada corrida do aluno (digitada, ou importada de arquivo FIT/GPX/TCX ou de um app como o Strava, no futuro).
-- revisoes_sessao:     "treino revisado": o personal abriu a sessão ou marcou que viu, em um toque (musculação ou corrida).

create table if not exists planos_corrida (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  prova text not null check (prova in ('5k', '10k', '15k', '21k', '30k', '42k', '55k', 'ultra')),
  data_prova date,
  inicio date not null,
  status text not null default 'ativo' check (status in ('ativo', 'encerrado')),
  modo_liberacao text not null default 'travas' check (modo_liberacao in ('sistema', 'personal', 'travas')),
  ajuste text not null default 'aprovar' check (ajuste in ('automatico', 'aprovar')),
  plano jsonb not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists planos_corrida_aluno_idx on planos_corrida(aluno_id, status);
create index if not exists planos_corrida_treinador_idx on planos_corrida(treinador_id);

create table if not exists corridas_registradas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  plano_id uuid references planos_corrida(id) on delete set null,
  semana integer check (semana is null or semana between 1 and 60),
  sessao_ref text,
  data date not null default current_date,
  distancia_m integer not null check (distancia_m between 0 and 400000),
  duracao_seg integer not null check (duracao_seg between 1 and 259200),
  esforco smallint check (esforco is null or esforco between 1 and 10),
  fc_media smallint check (fc_media is null or fc_media between 30 and 240),
  fc_max smallint check (fc_max is null or fc_max between 30 and 250),
  desnivel_m integer check (desnivel_m is null or desnivel_m between 0 and 20000),
  origem text not null default 'manual' check (origem in ('manual', 'fit', 'gpx', 'tcx', 'strava')),
  externo_id text,
  dor boolean not null default false,
  comentario text check (comentario is null or char_length(comentario) <= 600),
  voltas jsonb,
  criado_em timestamptz not null default now()
);
create index if not exists corridas_registradas_aluno_idx on corridas_registradas(aluno_id, data desc);
create unique index if not exists corridas_registradas_externo_idx on corridas_registradas(aluno_id, externo_id) where externo_id is not null;

create table if not exists revisoes_sessao (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  tipo text not null check (tipo in ('treino', 'corrida')),
  sessao_id uuid not null,
  como text not null default 'revisado' check (como in ('revisado', 'aberto')),
  revisado_em timestamptz not null default now(),
  unique (tipo, sessao_id)
);
create index if not exists revisoes_sessao_treinador_idx on revisoes_sessao(treinador_id, revisado_em desc);
create index if not exists revisoes_sessao_aluno_idx on revisoes_sessao(aluno_id);

alter table planos_corrida enable row level security;
alter table corridas_registradas enable row level security;
alter table revisoes_sessao enable row level security;
revoke all on table planos_corrida from anon, authenticated;
revoke all on table corridas_registradas from anon, authenticated;
revoke all on table revisoes_sessao from anon, authenticated;
