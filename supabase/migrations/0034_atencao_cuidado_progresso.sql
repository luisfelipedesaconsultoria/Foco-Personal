-- Bloco 2 e 3: sinais de atenção, avisos de cuidado, último contato e aceite dos combinados.
--  - alunos.data_nascimento: o aviso de aniversário (sem a data, o aluno simplesmente não entra nessa sugestão).
--  - alunos.combinados_aceite: o aceite formal dos combinados ({ em, hash, itens }), quando o personal pede.
--  - contatos: cada vez que o personal fala com o aluno fora do app (WhatsApp, ligação) ou por um aviso de cuidado.
alter table public.alunos add column if not exists data_nascimento date;
alter table public.alunos add column if not exists combinados_aceite jsonb;

create table if not exists public.contatos (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references public.treinadores(id) on delete cascade,
  aluno_id uuid not null references public.alunos(id) on delete cascade,
  canal text not null default 'whatsapp' check (canal in ('whatsapp', 'ligacao', 'presencial', 'app')),
  motivo text,
  created_at timestamptz not null default now()
);
create index if not exists contatos_aluno_idx on public.contatos (aluno_id, created_at desc);
create index if not exists contatos_treinador_idx on public.contatos (treinador_id, created_at desc);

-- Só o servidor (service_role) acessa, como as demais tabelas.
alter table public.contatos enable row level security;
revoke all on public.contatos from anon, authenticated;
