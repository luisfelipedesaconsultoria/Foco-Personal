-- Unificação com o GO-ON: treinadores deixa de ser singleton (um treinador
-- fixo) e passa a ser multi-tenant de verdade, com um admin de plataforma
-- por cima. Também traz as tabelas de prescrição de treino (exercícios,
-- templates, treino atribuído, revisão de vídeo, periodização), portadas
-- do GO-ON em português pra não colidir com as tabelas em inglês que já
-- existem no mesmo projeto Supabase (exercises, workout_templates,
-- assigned_workouts, video_review_queue, periodization_proposals).
--
-- Dados reais do GO-ON NÃO são migrados aqui — essas tabelas nascem vazias.
-- RLS habilitado em todas, sem policy (mesmo padrão de 0001/0002/0003):
-- acesso real só pelas Vercel Functions, com a service_role key.

alter table treinadores add column if not exists email text unique;
alter table treinadores add column if not exists firebase_uid text unique;
alter table treinadores add column if not exists plano text not null default 'trial' check (plano in ('trial', 'ativo'));
alter table treinadores add column if not exists trial_termina_em timestamptz;
alter table treinadores add column if not exists mensalidade integer;
alter table treinadores add column if not exists alunos_ativos integer not null default 0;

alter table alunos add column if not exists modalidade text check (modalidade in ('musculacao', 'corrida', 'ambos'));
alter table alunos add column if not exists nivel text;
alter table alunos add column if not exists fase text;

create table if not exists exercicios (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid references treinadores(id) on delete cascade,
  compartilhado boolean not null default false,
  nome text not null,
  categoria text,
  grupo_muscular text,
  video_url text,
  explicacao text,
  created_at timestamptz not null default now()
);
create index if not exists exercicios_treinador_id_idx on exercicios(treinador_id);

create table if not exists treinos_templates (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid references treinadores(id) on delete cascade,
  compartilhado boolean not null default false,
  modalidade text,
  nome text not null,
  nivel text,
  usos integer not null default 0,
  exercicios jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists treinos_templates_treinador_id_idx on treinos_templates(treinador_id);

create table if not exists treinos_atribuidos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  bloco_nome text,
  semana_numero integer,
  semanas_totais integer,
  plano_semana jsonb not null default '[]'::jsonb,
  treino_hoje jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists treinos_atribuidos_aluno_id_idx on treinos_atribuidos(aluno_id);

create table if not exists revisoes_video (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  exercicio_nome text,
  status text not null default 'pendente' check (status in ('pendente', 'aprovado', 'repetir')),
  analise_ia text,
  enviado_em timestamptz not null default now()
);
create index if not exists revisoes_video_treinador_id_idx on revisoes_video(treinador_id);
create index if not exists revisoes_video_aluno_id_idx on revisoes_video(aluno_id);

create table if not exists propostas_periodizacao (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  blocos jsonb,
  motivo text,
  status text not null default 'pendente' check (status in ('pendente', 'aprovado')),
  created_at timestamptz not null default now()
);
create index if not exists propostas_periodizacao_treinador_id_idx on propostas_periodizacao(treinador_id);
create index if not exists propostas_periodizacao_aluno_id_idx on propostas_periodizacao(aluno_id);

alter table exercicios enable row level security;
alter table treinos_templates enable row level security;
alter table treinos_atribuidos enable row level security;
alter table revisoes_video enable row level security;
alter table propostas_periodizacao enable row level security;

-- Unicidade agora é por tenant (treinador_id em cada linha filha), não mais
-- da tabela `treinadores` inteira.
drop index if exists treinadores_singleton_idx;
