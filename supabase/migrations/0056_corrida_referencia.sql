-- Referência de corrida do aluno: o que o personal digita à mão para as zonas de ritmo e para o VO2 máx. (VAM, VO2 máx. medido, FC de repouso).
-- Os testes de campo (Cooper, 2 km, 5 km, Yo-Yo) não ficam aqui: o app lê o resultado mais recente do histórico de testes.
-- Só o servidor (service_role) acessa: RLS ligado sem policy, como o resto do banco. Mudança só aditiva.

create table if not exists corrida_referencia (
  aluno_id uuid primary key references alunos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  vam_kmh numeric(4, 1) check (vam_kmh is null or vam_kmh between 6 and 30),
  vo2_max numeric(4, 1) check (vo2_max is null or vo2_max between 15 and 95),
  fc_repouso integer check (fc_repouso is null or fc_repouso between 30 and 120),
  atualizado_em timestamptz not null default now()
);
create index if not exists corrida_referencia_treinador_idx on corrida_referencia(treinador_id);

alter table corrida_referencia enable row level security;
revoke all on table corrida_referencia from anon, authenticated;
