-- Avaliação personalizada: o personal monta o próprio modelo (só fotos, só peso, perguntas de bem-estar...),
-- define o modelo e o intervalo de cada aluno e recebe fotos de progresso (com consentimento do aluno).

alter table alunos add column if not exists avaliacao_modelo_id text check (avaliacao_modelo_id is null or char_length(avaliacao_modelo_id) <= 40);
alter table alunos add column if not exists avaliacao_intervalo_dias smallint check (avaliacao_intervalo_dias is null or avaliacao_intervalo_dias in (7, 15, 30, 60, 90));
alter table alunos add column if not exists consentimento_fotos_em timestamptz;
alter table alunos add column if not exists consentimento_fotos_origem text check (consentimento_fotos_origem is null or consentimento_fotos_origem in ('aluno', 'treinador'));

create table if not exists avaliacao_modelos (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  campos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists avaliacao_modelos_treinador_idx on avaliacao_modelos(treinador_id);
alter table avaliacao_modelos enable row level security;
revoke all on table avaliacao_modelos from anon, authenticated;

-- A avaliação guarda o nome e os campos do modelo da época (o modelo pode mudar ou ser apagado depois)
-- e as fotos (caminhos no Storage; quem vê recebe link temporário da API).
alter table avaliacoes add column if not exists nome_modelo text;
alter table avaliacoes add column if not exists esquema jsonb;
alter table avaliacoes add column if not exists fotos jsonb not null default '[]'::jsonb;
