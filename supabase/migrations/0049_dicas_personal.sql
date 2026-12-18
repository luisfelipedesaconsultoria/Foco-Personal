-- Dicas do personal: mensagens curtas que o personal escreve e o app entrega aos alunos nos dias que ele escolher,
-- conforme o nível e o objetivo de cada aluno. O aluno relê todas em "Dicas do seu personal".
-- Só acrescenta: uma coluna nova em alunos (objetivo) e uma tabela nova. Nada que já existe muda.

alter table public.alunos add column if not exists objetivo text
  check (objetivo is null or objetivo in ('saude', 'hipertrofia', 'emagrecimento', 'forca', 'condicionamento'));

create table if not exists public.dicas_personal (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references public.treinadores(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 80),
  corpo text not null check (char_length(corpo) between 1 and 600),
  categoria text not null default 'treino' check (categoria in ('treino', 'alimentacao', 'recuperacao', 'motivacao', 'saude')),
  niveis text[] not null default '{}',
  objetivos text[] not null default '{}',
  ativa boolean not null default true,
  created_at timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists dicas_personal_treinador_idx on public.dicas_personal (treinador_id, created_at desc);

-- Só o servidor (service_role) acessa, como as demais tabelas.
alter table public.dicas_personal enable row level security;
revoke all on public.dicas_personal from anon, authenticated;
