-- Diagnóstico do aluno: o formulário de treino (objetivo, experiência, rotina, dores, condições, sono e estresse) que o aluno responde
-- e que o sistema usa para sugerir a periodização e os treinos. Uma linha por aluno; refazer atualiza a mesma linha.
-- Só acrescenta: uma tabela nova. Nada que já existe muda.

create table if not exists public.diagnosticos_aluno (
  aluno_id uuid primary key references public.alunos(id) on delete cascade,
  respostas jsonb not null default '{}'::jsonb,
  respondido_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Só o servidor (service_role) acessa, como as demais tabelas.
alter table public.diagnosticos_aluno enable row level security;
revoke all on public.diagnosticos_aluno from anon, authenticated;
