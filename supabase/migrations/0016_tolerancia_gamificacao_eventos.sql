-- Avaliação executiva: tolerância de atraso escolhida pelo treinador, níveis/conquistas opcionais
-- e registro de eventos do funil (convite, primeiro acesso, primeiro treino, cobrança paga...).

-- Dias de tolerância depois do vencimento antes de o aluno ser bloqueado (0 = bloqueia no dia seguinte).
alter table treinadores add column if not exists tolerancia_atraso_dias integer not null default 0
  check (tolerancia_atraso_dias between 0 and 30);

-- O treinador pode desligar níveis, XP e conquistas no app dos alunos dele.
alter table treinadores add column if not exists gamificacao boolean not null default true;

-- Eventos do funil. Só a API (service_role) escreve e lê.
create table if not exists eventos (
  id bigint generated always as identity primary key,
  tipo text not null check (char_length(tipo) between 1 and 60),
  treinador_id uuid references treinadores(id) on delete set null,
  aluno_id uuid references alunos(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists eventos_tipo_data_idx on eventos(tipo, criado_em);
create index if not exists eventos_aluno_tipo_idx on eventos(aluno_id, tipo);
create index if not exists eventos_treinador_idx on eventos(treinador_id);
alter table eventos enable row level security;
revoke all on table eventos from anon, authenticated;
