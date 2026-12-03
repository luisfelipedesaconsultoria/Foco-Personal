-- Anamnese (PAR-Q) e termo de consentimento LGPD do aluno. Dado de saúde:
-- RLS ligado e sem policy (acesso só pela API com a service_role key).
create table if not exists anamneses (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null unique references alunos(id) on delete cascade,
  respostas jsonb not null default '{}'::jsonb,
  observacoes text,
  alerta boolean not null default false,
  termo_aceito boolean not null default false,
  termo_versao integer not null default 1,
  assinatura_nome text,
  respondido_em timestamptz not null default now()
);

alter table anamneses enable row level security;
