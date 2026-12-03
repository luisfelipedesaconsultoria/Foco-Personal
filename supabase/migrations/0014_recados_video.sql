-- Recado em vídeo do treinador: aparece como card na tela inicial do aluno.
-- aluno_id nulo = vale para todos os alunos do treinador; preenchido = só para aquele aluno.
-- O vídeo pode ser um link do YouTube ou um arquivo gravado/enviado ao Storage (video_path).
-- RLS ligado e sem policy: o acesso é só pela API (service_role), como nas demais tabelas.

create table if not exists recados_video (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid references alunos(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 120),
  mensagem text check (mensagem is null or char_length(mensagem) <= 600),
  youtube_url text check (youtube_url is null or char_length(youtube_url) <= 300),
  video_path text check (video_path is null or char_length(video_path) <= 300),
  video_bytes bigint,
  created_at timestamptz not null default now(),
  constraint recados_video_tem_video check (youtube_url is not null or video_path is not null)
);
create index if not exists recados_video_treinador_idx on recados_video(treinador_id, created_at desc);
create index if not exists recados_video_aluno_idx on recados_video(aluno_id) where aluno_id is not null;

create table if not exists recados_vistos (
  recado_id uuid not null references recados_video(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  visto_em timestamptz not null default now(),
  primary key (recado_id, aluno_id)
);
create index if not exists recados_vistos_aluno_idx on recados_vistos(aluno_id);

alter table recados_video enable row level security;
alter table recados_vistos enable row level security;
