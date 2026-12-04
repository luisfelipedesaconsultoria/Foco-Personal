-- Cobrança recorrente (valor e dia de vencimento por aluno), data de pagamento (recibos e relatórios)
-- e automações de comunicação do personal (configuração e registro do que já foi enviado).

alter table alunos add column if not exists mensalidade_valor integer check (mensalidade_valor is null or mensalidade_valor between 0 and 100000000);
alter table alunos add column if not exists dia_vencimento smallint check (dia_vencimento is null or dia_vencimento between 1 and 28);
alter table alunos add column if not exists cobranca_auto boolean not null default false;

alter table pagamentos add column if not exists origem text not null default 'manual' check (origem in ('manual', 'auto'));
alter table pagamentos add column if not exists pago_em timestamptz;
update pagamentos set pago_em = coalesce(pago_em, data::timestamptz) where status = 'pago' and pago_em is null;
create index if not exists pagamentos_aluno_data_idx on pagamentos(aluno_id, data);

alter table treinadores add column if not exists automacoes jsonb not null default '{}'::jsonb;

-- Registro do que as automações já enviaram (evita mandar duas vezes o mesmo aviso).
create table if not exists automacao_envios (
  id bigint generated always as identity primary key,
  treinador_id uuid references treinadores(id) on delete cascade,
  aluno_id uuid references alunos(id) on delete cascade,
  regra text not null check (char_length(regra) between 1 and 40),
  chave text not null check (char_length(chave) between 1 and 80),
  enviado_em timestamptz not null default now(),
  unique (aluno_id, regra, chave)
);
create index if not exists automacao_envios_treinador_idx on automacao_envios(treinador_id, enviado_em);
alter table automacao_envios enable row level security;
revoke all on table automacao_envios from anon, authenticated;
