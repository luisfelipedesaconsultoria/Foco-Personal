-- Sessão de treino da musculação: o aluno inicia, treina (série a série, com feedback de cada exercício,
-- inclusive exercício encerrado pela metade) e finaliza. Tudo fica gravado para as estatísticas e para o
-- treinador acompanhar a evolução. Também: método de treino por exercício (vai dentro do programa),
-- objetivo dos modelos e controle da versão do catálogo da plataforma (exercícios, vídeos e programas).

create table if not exists treino_sessoes (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  treino_id uuid references treinos_atribuidos(id) on delete set null,
  titulo text not null default 'Treino' check (char_length(titulo) between 1 and 120),
  dia_index smallint,
  iniciada_em timestamptz not null default now(),
  encerrada_em timestamptz,
  status text not null default 'em_andamento' check (status in ('em_andamento', 'concluida', 'parcial')),
  series_feitas integer not null default 0 check (series_feitas >= 0),
  series_previstas integer not null default 0 check (series_previstas >= 0),
  exercicios_feitos integer not null default 0 check (exercicios_feitos >= 0),
  exercicios_previstos integer not null default 0 check (exercicios_previstos >= 0),
  volume_kg numeric not null default 0 check (volume_kg >= 0),
  duracao_seg integer check (duracao_seg is null or duracao_seg >= 0),
  esforco smallint check (esforco is null or esforco between 1 and 10),
  comentario text check (comentario is null or char_length(comentario) <= 500),
  xp integer not null default 0 check (xp >= 0),
  created_at timestamptz not null default now()
);
create index if not exists treino_sessoes_aluno_idx on treino_sessoes(aluno_id, iniciada_em desc);
-- Só uma sessão aberta por aluno (duas abas não criam duas sessões).
create unique index if not exists treino_sessoes_aberta_unica on treino_sessoes(aluno_id) where encerrada_em is null;
alter table treino_sessoes enable row level security;
revoke all on table treino_sessoes from anon, authenticated;

-- Feedback de cada exercício da sessão (um por exercício).
create table if not exists treino_feedbacks (
  id uuid primary key default gen_random_uuid(),
  sessao_id uuid not null references treino_sessoes(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  exercicio_id text not null check (char_length(exercicio_id) <= 60),
  exercicio_nome text not null check (char_length(exercicio_nome) <= 120),
  metodo text check (metodo is null or char_length(metodo) <= 30),
  series_feitas smallint not null default 0 check (series_feitas >= 0),
  series_previstas smallint not null default 0 check (series_previstas >= 0),
  parcial boolean not null default false,
  motivo text check (motivo is null or motivo in ('cansaco', 'dor', 'equipamento', 'tempo', 'tecnica', 'outro')),
  dificuldade smallint check (dificuldade is null or dificuldade between 1 and 5),
  dor boolean not null default false,
  dor_local text check (dor_local is null or char_length(dor_local) <= 60),
  comentario text check (comentario is null or char_length(comentario) <= 400),
  volume_kg numeric not null default 0 check (volume_kg >= 0),
  created_at timestamptz not null default now(),
  unique (sessao_id, exercicio_id)
);
create index if not exists treino_feedbacks_aluno_idx on treino_feedbacks(aluno_id, created_at desc);
alter table treino_feedbacks enable row level security;
revoke all on table treino_feedbacks from anon, authenticated;

-- Cada série e cada vídeo de técnica enviado ficam ligados à sessão.
alter table treino_registros add column if not exists sessao_id uuid references treino_sessoes(id) on delete set null;
create index if not exists treino_registros_sessao_idx on treino_registros(sessao_id) where sessao_id is not null;
alter table revisoes_video add column if not exists sessao_id uuid references treino_sessoes(id) on delete set null;

-- Catálogo da plataforma: os exercícios e os programas prontos são mantidos pelo código (functions/lib/catalogo)
-- e sincronizados sozinhos; a versão evita refazer o trabalho e respeita o que o admin editou à mão.
alter table exercicios add column if not exists catalogo_versao smallint;
alter table treinos_templates add column if not exists objetivo text;
alter table treinos_templates add column if not exists catalogo_chave text;
create unique index if not exists treinos_templates_catalogo_idx on treinos_templates(catalogo_chave) where catalogo_chave is not null;
