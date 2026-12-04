-- Aula ao vivo: o personal inicia e finaliza a aula, e cada aluno que participa fica com a sessão registrada
-- (XP, pontos de esforço, posição). Os totais da aula são calculados das sessões, não ficam guardados.

create table if not exists aulas (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 80),
  room_code text check (room_code is null or char_length(room_code) between 4 and 12),
  iniciada_em timestamptz not null default now(),
  encerrada_em timestamptz,
  created_at timestamptz not null default now()
);
-- Só uma aula aberta por personal (evita duas abas iniciando ao mesmo tempo).
create unique index if not exists aulas_ativa_unica on aulas(treinador_id) where encerrada_em is null;
create index if not exists aulas_treinador_idx on aulas(treinador_id, iniciada_em desc);
alter table aulas enable row level security;
revoke all on table aulas from anon, authenticated;

-- Cada sessão de cardio pode pertencer a uma aula e guarda o XP que rendeu.
alter table foco_hr_sessions add column if not exists aula_id uuid references aulas(id) on delete set null;
alter table foco_hr_sessions add column if not exists xp integer check (xp is null or xp >= 0);
create index if not exists foco_hr_sessions_aula_idx on foco_hr_sessions(aula_id) where aula_id is not null;

-- Sessões antigas: o XP vale os pontos de esforço que já tinham.
update foco_hr_sessions set xp = esforco where xp is null and esforco is not null;
