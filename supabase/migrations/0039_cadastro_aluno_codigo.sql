-- RASCUNHO: NÃO APLICADA. Cadastro do aluno pela tela de login, com código do personal ou convite individual.
-- Ver docs/cadastro-aluno-autonomo.md. Só entra no banco quando o dono do projeto pedir.
--
--  - treinadores.codigo_aluno: código geral do personal (ex.: ANA7K4Q). Único. Ele pode trocar ou pausar (regra cadastro.codigoAtivo).
--  - convites_aluno: convite individual, de uso único, com validade; guarda quem foi convidado e, depois, qual aluno usou.
--  - alunos.status ganha 'aguardando' (cadastrou sozinho e espera a aprovação do personal).
--  - alunos.cadastro_origem / cadastro_consentimento_em: de onde veio o aluno e quando aceitou a política de privacidade.
--  - tentativas_codigo: freio contra adivinhação de código (por IP), limpo por data.
-- Tabelas antigas intocadas. A restrição de modalidade não muda.

alter table public.treinadores add column if not exists codigo_aluno text;
create unique index if not exists treinadores_codigo_aluno_idx on public.treinadores (codigo_aluno) where codigo_aluno is not null;

create table if not exists public.convites_aluno (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references public.treinadores(id) on delete cascade,
  codigo text not null,
  nome text check (nome is null or char_length(nome) between 2 and 80),
  telefone text,
  email text,
  interessado_id uuid references public.interessados(id) on delete set null,
  expira_em timestamptz not null,
  usado_em timestamptz,
  aluno_id uuid references public.alunos(id) on delete set null,
  revogado_em timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists convites_aluno_codigo_idx on public.convites_aluno (codigo);
create index if not exists convites_aluno_treinador_idx on public.convites_aluno (treinador_id, created_at desc);

alter table public.alunos drop constraint if exists alunos_status_check;
alter table public.alunos add constraint alunos_status_check check (status in ('ativo', 'convite_enviado', 'inativo', 'aguardando'));
alter table public.alunos add column if not exists cadastro_origem text check (cadastro_origem is null or cadastro_origem in ('personal', 'codigo', 'convite', 'pagina'));
alter table public.alunos add column if not exists cadastro_consentimento_em timestamptz;

create table if not exists public.tentativas_codigo (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  ok boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists tentativas_codigo_ip_idx on public.tentativas_codigo (ip_hash, created_at desc);

-- Só o servidor (service_role) acessa, como as demais tabelas.
alter table public.convites_aluno enable row level security;
alter table public.tentativas_codigo enable row level security;
revoke all on public.convites_aluno from anon, authenticated;
revoke all on public.tentativas_codigo from anon, authenticated;
